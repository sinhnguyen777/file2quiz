"""Prototype parse đề trắc nghiệm PDF (có lớp chữ) -> JSON. Dùng để kiểm tra logic regex trước khi port sang JS."""
import json
import re
import sys
import unicodedata

import pypdf


def extract_text(path):
    if path.lower().endswith((".doc", ".docx")):
        # Prototype: macOS textutil đọc được cả .doc cũ lẫn .docx. Bản web sẽ dùng mammoth.js (chỉ .docx).
        import subprocess
        return subprocess.run(["textutil", "-convert", "txt", "-encoding", "UTF-8", "-stdout", path],
                              capture_output=True, text=True, check=True).stdout
    r = pypdf.PdfReader(path)
    return "\n".join((p.extract_text() or "") for p in r.pages)


def clean(text):
    text = unicodedata.normalize("NFC", text)
    # dấu thanh bị tách khỏi chữ: "hô ̣i" -> "hội" (ký tự dấu rời đứng sau khoảng trắng)
    text = re.sub(r"\s+([\u0300-\u036f\u0323])", r"\1", text)
    text = unicodedata.normalize("NFC", text)
    lines = []
    for ln in text.split("\n"):
        s = ln.strip()
        if not s:
            continue
        if re.search(r"www\.\S+\.com", s) or re.fullmatch(r"-+\s*H[EẾ]+T\s*-+", s, re.I):
            continue
        lines.append(s)
    return "\n".join(lines)


def split_answer_key(text):
    m = re.search(r"ĐÁP\s*ÁN", text)
    if not m:
        return text, {}
    body, key = text[: m.start()], text[m.start():]
    answers = {int(n): a for n, a in re.findall(r"(\d+)\s*[.:)]\s*([A-D])\b", key)}
    return body, answers


def parse_questions(body):
    # Tiêu đề câu: "Câu 1." hoặc lỗi font "Caâu 1."
    parts = re.split(r"(?m)^\s*Ca[âa]u\s*(\d+)\s*[.:]?\s*", body)
    questions = []
    for i in range(1, len(parts), 2):
        num, chunk = int(parts[i]), parts[i + 1]
        chunk = re.sub(r"\s*\n\s*", " ", chunk)
        # tách theo vị trí A. B. C. D. liên tiếp (chịu được các lựa chọn cùng 1 dòng)
        pos = []
        start = 0
        for letter in "ABCD":
            m = re.compile(r"(?:(?<=\s)|^)" + letter + r"\s*\.\s*").search(chunk, start)
            if not m:
                break
            pos.append((letter, m.start(), m.end()))
            start = m.end()
        if len(pos) < 4:
            questions.append({"number": num, "text": chunk.strip(), "options": None, "warn": "không tách đủ 4 lựa chọn"})
            continue
        text = chunk[: pos[0][1]].strip()
        opts = {}
        for j, (letter, _s, e) in enumerate(pos):
            end = pos[j + 1][1] if j + 1 < len(pos) else len(chunk)
            opts[letter] = chunk[e:end].strip()
        questions.append({"number": num, "text": text, "options": opts})
    return questions


def main(path):
    body, answers = split_answer_key(clean(extract_text(path)))
    qs = parse_questions(body)
    for q in qs:
        q["answer"] = answers.get(q["number"])
    report = {
        "total_questions": len(qs),
        "answers_found": len(answers),
        "without_answer": [q["number"] for q in qs if not q["answer"]],
        "bad_options": [q["number"] for q in qs if not q["options"]],
        "empty_option": [q["number"] for q in qs if q["options"] and any(not v for v in q["options"].values())],
        "numbers_sequential": [q["number"] for q in qs] == list(range(1, len(qs) + 1)),
    }
    out = {"report": report, "questions": qs}
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main(sys.argv[1])
