# Web làm trắc nghiệm từ file đề: Tổng hợp và kế hoạch triển khai

Ngày lập: 2026-12-29. Tác giả: Sinh Nguyen + Kiro.

## 1. Ý tưởng

Thầy cô gửi đề cương hoặc đề test dạng file PDF hoặc Word. Sinh viên thường phải in và photo để làm. Web này cho người dùng tải file lên, tự đọc nội dung và tạo bài trắc nghiệm làm ngay trên trình duyệt: đếm giờ, đánh dấu câu, chấm điểm, xem câu sai.

Nguồn gốc: tìm ý tưởng app độc lạ, sau đó chọn ý "tải đề lên, tự tạo bài trắc nghiệm" vì có nhu cầu thật và làm được MVP nhỏ.

## 2. Các quyết định đã chốt

| # | Chủ đề | Quyết định |
|---|---|---|
| 1 | Loại file phase 1 | PDF in từ máy (có lớp chữ) và Word `.docx`. Không làm scan/OCR. |
| 2 | Môn học phase 1 | Môn chữ thuần có đáp án sẵn: Lịch sử, Địa lý (không atlas), GDCD, Sinh lý thuyết. Chưa làm TOEIC, công thức, hình. |
| 3 | Dạng câu | 4 lựa chọn A/B/C/D, một đáp án đúng. Đúng/Sai và điền khuyết để phase 2. |
| 4 | Đọc file | Trên trình duyệt: `pdf.js` cho PDF, `mammoth.js` cho `.docx`. 0đ, không gửi file lên server. |
| 5 | Tách câu hỏi | Regex và quy tắc trước. Nút "Tách bằng AI" là tùy chọn phase 1.5, có giới hạn lượt mỗi ngày. |
| 6 | File `.doc` cũ | Phase 1 báo người dùng lưu lại thành `.docx`. Thử `word-extractor` sau nếu có phàn nàn. |
| 7 | Bài đang làm dở | Lưu ở trình duyệt (`localStorage` hoặc IndexedDB). Nộp xong thì xóa bản nháp. |
| 8 | Lưu lên Supabase | Chỉ khi người dùng bấm **Lưu** hoặc **Chia sẻ**. Lưu đầy đủ: đề, đáp án đã chọn, điểm, câu sai. Tự xóa sau 7 ngày. Có dòng thông báo cho người dùng. |
| 9 | Đăng nhập | Không. Supabase anonymous session theo từng trình duyệt, RLS giữ dữ liệu riêng tư, link chia sẻ dùng token dài ngẫu nhiên. |
| 10 | Không lưu file gốc | Chỉ lưu JSON đã tách, tránh giữ tài liệu có bản quyền. |
| 11 | Hosting | Vercel free, giống markdown-preview. |
| 12 | Thầy cô xem điểm cả lớp | Chưa làm ở phase 1. Mỗi người chỉ xem điểm của mình. |

## 3. Kết quả thử nghiệm bộ parse (Python)

Thử trên đề Lịch sử 12 HK1 Quảng Nam 2017-2018 (`/Users/sinhnguyen/Documents/sinhnguyen/idea/quiz-parser/parse.py`).

| Chỉ số | PDF | Word `.doc` |
|---|---|---|
| Câu tách được | 30/30 | 30/30 |
| Đáp án đọc được | 30/30 | 30/30 |
| Câu thiếu lựa chọn | 0 | 0 |
| Đáp án khác nhau giữa hai bản | 0 | |

Lỗi gặp trong file thật và cách xử lý:

1. Tiêu đề `Caâu 1.` (lỗi font): regex `Ca[âa]?u`.
2. Dấu tiếng Việt tổ hợp tách rời: chuẩn hóa Unicode NFC.
3. Nhiều lựa chọn trên một dòng (câu 4, 10, 12...): tách theo vị trí `A.` `B.` `C.` `D.` trong cả đoạn, không tách theo dòng.
4. Bảng đáp án hai cột (1, 16, 2, 17...): quét cả bảng bằng `(\d+)\s*[.\-:]\s*([A-D])`, rồi sắp theo số câu.
5. Rác đầu/cuối trang (`www... Trang N`, `HẾT`, `MÃ ĐỀ`): lọc bằng danh sách mẫu.
6. Câu 19 trong PDF bị vỡ khoảng trắng (lỗi của file): người dùng sửa ở màn hình xem lại. Bản Word không bị.

Giới hạn: mới thử 1 đề. Chưa đối chiếu từng câu bằng mắt, chỉ kiểm tra cấu trúc và vài câu mẫu. Cần thêm 3 đến 5 đề khác kiểu trước khi tin.

## 4. Phạm vi

### Phase 1 (MVP)
- Tải PDF/`.docx`, tách câu, màn hình xem lại và sửa.
- Nhập đáp án tay nếu đề không có bảng đáp án.
- Làm bài: đếm giờ, đánh dấu câu, bảng điều hướng, nộp bài, chấm điểm, danh sách câu sai.
- Bản nháp tự lưu ở trình duyệt.
- Lưu/Chia sẻ lên Supabase, tự xóa sau 7 ngày.

### Phase 1.5
- Nút "Tách bằng AI" (Gemini Flash) cho đề regex đọc sai, giới hạn lượt/ngày.
- Đọc đáp án in đậm/gạch chân/đổi màu trong `.docx`.
- Hỗ trợ `.doc` qua `word-extractor`.

### Phase 2
- Scan ảnh, OCR hoặc AI vision (có chi phí).
- Đúng/Sai, điền khuyết, câu có hình.
- Audio và đoạn văn dài (TOEIC).
- Thống kê cho thầy cô, flashcard câu sai, AI giải thích đáp án.

## 5. Kiến trúc

```
Trình duyệt
  File (PDF/.docx)
    -> extractText (pdf.js | mammoth.js)
    -> normalize (NFC, lọc rác)
    -> parseQuestions + parseAnswerKey (regex)
    -> Màn hình xem lại/sửa
    -> Làm bài (state + localStorage)
    -> Chấm điểm
    -> [Lưu/Chia sẻ] -> Supabase (anonymous auth + RLS)
Supabase: bảng quizzes, attempts; pg_cron xóa bản ghi hết hạn
Vercel: host frontend tĩnh
```

Stack đề xuất: Vite, React, TypeScript, `pdfjs-dist`, `mammoth`, `@supabase/supabase-js`. Giống markdown-preview để tái dùng cách làm anonymous session.

## 6. Mô hình dữ liệu

```ts
type Question = {
  number: number
  text: string
  options: { A: string; B: string; C: string; D: string }
  answer?: 'A' | 'B' | 'C' | 'D'
  flags?: string[]        // vd: "thiếu đáp án", "nghi ngờ lỗi chữ"
}
type Quiz = {
  id: string; title: string; questions: Question[]
  createdAt: string; expiresAt: string
}
type Attempt = {
  quizId: string; picked: Record<number, string>
  marked: number[]; score: number; wrong: number[]; durationSec: number
}
```

### Schema Supabase

```sql
create table quizzes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  share_token text unique,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create table attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references quizzes(id) on delete cascade,
  owner uuid not null default auth.uid(),
  picked jsonb not null, score int, wrong int[], duration_sec int,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table quizzes enable row level security;
alter table attempts enable row level security;
create policy quizzes_owner on quizzes for all using (owner = auth.uid() and expires_at > now());
create policy attempts_owner on attempts for all using (owner = auth.uid() and expires_at > now());
-- đọc qua link chia sẻ: dùng function security definer get_quiz_by_token(token)
select cron.schedule('purge-expired', '0 3 * * *',
  $$delete from quizzes where expires_at < now(); delete from attempts where expires_at < now();$$);
```

Lưu ý: không dùng policy "public read" tổng quát. Lỗi này từng xảy ra ở markdown-preview (đọc được dữ liệu người khác). Đọc qua link chia sẻ phải đi qua function kiểm tra token.

## 7. Kế hoạch từng bước

| Bước | Việc | Kết quả kiểm tra được |
|---|---|---|
| 0 | Thu 3 đến 5 đề thật (PDF và Word, nhiều kiểu). Làm bộ test. | Thư mục `fixtures/` |
| 1 | Port parse sang TypeScript, có unit test. | Đạt 30/30 trên đề mẫu, và các đề còn lại |
| 2 | `extractText` cho PDF (`pdf.js`) và `.docx` (`mammoth`). | Cùng kết quả như bản Python |
| 3 | Dựng khung Vite + React, trang tải file. | Kéo thả file ra danh sách câu |
| 4 | Màn hình xem lại: sửa câu, sửa đáp án, nhập đáp án tay, gắn cờ câu nghi ngờ. | Sửa được mọi trường |
| 5 | Chế độ làm bài: đếm giờ, đánh dấu, bảng điều hướng, phím tắt. | Làm hết đề không lỗi |
| 6 | Bản nháp localStorage, khôi phục khi F5. | F5 giữa bài vẫn còn |
| 7 | Chấm điểm, trang kết quả, danh sách câu sai. | Điểm khớp tính tay |
| 8 | Supabase: schema, anonymous auth, RLS, `pg_cron`. | Test hai trình duyệt, không thấy dữ liệu nhau |
| 9 | Lưu/Chia sẻ, link token, dòng "tự xóa sau 7 ngày", "Còn X ngày". | Link mở được, hết hạn thì mất |
| 10 | Deploy Vercel, kiểm tra điện thoại. | Chạy trên máy thật |
| 11 | Phase 1.5: nút AI, `.doc`, đáp án in đậm. | Theo mục 4 |

Ước lượng: bước 0 đến 7 khoảng 3 đến 4 ngày làm, bước 8 đến 10 khoảng 1 đến 2 ngày. Đây là ước lượng thô.

## 8. Giao diện

- **Trang chủ**: vùng kéo thả file, dòng "File chỉ được đọc trên máy bạn, không tải lên server".
- **Xem lại**: danh sách câu, ô sửa, huy hiệu cảnh báo, nút "Bắt đầu làm bài".
- **Làm bài**: một câu mỗi màn hình, đồng hồ, lưới số câu (đã làm, đã đánh dấu), nút trước/sau.
- **Kết quả**: điểm, thời gian, danh sách câu sai kèm đáp án đúng, nút Lưu/Chia sẻ.
- Có bản demo HTML: `/Users/sinhnguyen/Documents/sinhnguyen/idea/quiz-parser/demo.html`.

## 9. Chi phí

| Hạng mục | Phase 1 | Ghi chú |
|---|---|---|
| Đọc file, tách câu, làm bài | 0đ | Chạy trên trình duyệt |
| Supabase | 0đ (gói free) | Dữ liệu nhỏ, xóa sau 7 ngày |
| Vercel | 0đ (gói free) | Site tĩnh |
| AI tách câu (1.5) | Vài trăm đến vài nghìn đồng mỗi đề | Ước lượng, kiểm tra bảng giá hiện hành |
| OCR scan (phase 2) | Tốn theo trang | Cần giới hạn lượt hoặc gói trả phí |

## 10. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Regex không chịu được nhiều kiểu đề | Thử đủ đề thật ở bước 0, có màn hình sửa tay, có nút AI ở 1.5 |
| PDF bị lỗi chữ hoặc font | Chuẩn hóa NFC, gắn cờ câu nghi ngờ |
| Đề thiếu bảng đáp án | Cho nhập tay, hoặc đọc in đậm trong `.docx` |
| Bản quyền đề | Không lưu file gốc, riêng tư theo trình duyệt, tự xóa 7 ngày, có thông báo |
| Lộ dữ liệu giữa người dùng | RLS chặt, token dài, không có policy đọc công khai |
| Người dùng tưởng dữ liệu lưu mãi | Dòng thông báo và "Còn X ngày" |
| Người dùng đưa `.doc` cũ | Thông báo rõ cách lưu lại thành `.docx` |
| Lạm dụng nút AI | Giới hạn lượt theo phiên ẩn danh |

## 11. Tiêu chí hoàn thành phase 1

- Tách đúng 100% số câu và đáp án trên ít nhất 3 đề thật khác nhau (sau khi sửa tay tối đa 2 chỗ mỗi đề).
- F5 giữa bài không mất đáp án.
- Hai trình duyệt khác nhau không thấy dữ liệu của nhau.
- Bản ghi quá 7 ngày bị xóa.
- Dùng được trên điện thoại.

## 12. Câu hỏi còn mở

- Có muốn lưu tự động mọi đề lên Supabase, hay chỉ khi bấm Lưu/Chia sẻ (đang chọn cách sau)?
- Khi chia sẻ cho cả lớp, có cần lưu điểm từng học sinh cho thầy cô xem? (Đang hoãn sang phase 2.)
- Tên sản phẩm và tên miền.
