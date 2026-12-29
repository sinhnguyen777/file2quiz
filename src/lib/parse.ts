import { LETTERS, type Letter, type Question } from './types'

/** Chuẩn hóa Unicode, nối dấu bị tách rời, bỏ rác đầu/cuối trang. */
export function clean(text: string): string {
  let t = text.normalize('NFC')
  t = t.replace(/\s+([\u0300-\u036f\u0323])/g, '$1').normalize('NFC')
  t = t.replace(/ĐỀ\s*CHÍNH\s*THỨC\s*MÃ\s*ĐỀ\s*:?\s*\d*/gi, ' ')
  return t
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/www\.\S+\.com/i.test(l) && !/^-*\s*H[EẾ]+T\s*-*$/i.test(l))
    .join('\n')
}

export function splitAnswerKey(text: string): { body: string; answers: Record<number, Letter> } {
  const m = /ĐÁP\s*ÁN/i.exec(text)
  if (!m) return { body: text, answers: {} }
  const answers: Record<number, Letter> = {}
  for (const [, n, a] of text.slice(m.index).matchAll(/(\d+)\s*[.:)\-]\s*([A-D])\b/g)) {
    answers[Number(n)] = a as Letter
  }
  return { body: text.slice(0, m.index), answers }
}

export function parseQuestions(body: string): Question[] {
  // Tiêu đề câu: "Câu 1." hoặc lỗi font "Caâu 1."
  const parts = body.split(/^\s*C(?:aâ|â|a)u\s*(\d+)\s*[.:]?\s*/im)
  const out: Question[] = []
  for (let i = 1; i < parts.length; i += 2) {
    const number = Number(parts[i])
    const chunk = parts[i + 1].replace(/\s*\n\s*/g, ' ')
    // Tách theo vị trí A. B. C. D. liên tiếp, chịu được nhiều lựa chọn trên một dòng.
    const pos: { start: number; end: number }[] = []
    let from = 0
    for (const letter of LETTERS) {
      const re = new RegExp(`(?:(?<=\\s)|^)${letter}\\s*[.)]\\s*`, 'g')
      re.lastIndex = from
      const m = re.exec(chunk)
      if (!m) break
      pos.push({ start: m.index, end: m.index + m[0].length })
      from = re.lastIndex
    }
    if (pos.length < 4) {
      out.push({ number, text: chunk.trim(), options: { A: '', B: '', C: '', D: '' }, flags: ['không tách đủ 4 lựa chọn'] })
      continue
    }
    const options = {} as Record<Letter, string>
    LETTERS.forEach((l, j) => {
      options[l] = chunk.slice(pos[j].end, pos[j + 1]?.start ?? chunk.length).trim()
    })
    const flags: string[] = []
    if (LETTERS.some((l) => !options[l])) flags.push('có lựa chọn rỗng')
    if (/(?:\S\s){3,}\S/.test(chunk.slice(0, pos[0].start))) flags.push('chữ có thể bị vỡ khoảng trắng')
    out.push({ number, text: chunk.slice(0, pos[0].start).trim(), options, flags })
  }
  return out
}

export function parseExam(raw: string): Question[] {
  const { body, answers } = splitAnswerKey(clean(raw))
  const qs = parseQuestions(body)
  const hasKey = Object.keys(answers).length > 0
  for (const q of qs) {
    q.answer = answers[q.number]
    if (!q.answer) q.flags.push(hasKey ? 'thiếu đáp án' : 'đề không có bảng đáp án')
  }
  return qs
}
