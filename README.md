# file2quiz

Tải file đề (PDF có chữ, Word `.docx`) lên, tự tạo bài trắc nghiệm làm ngay trên web. Không cần đăng nhập.

Kế hoạch: [docs/PLAN.md](docs/PLAN.md). Demo tĩnh: mở `docs/demo.html`.

## Chạy local

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # test bộ parse trên đề mẫu
npm run build
```

File được đọc ngay trên trình duyệt (`pdf.js`, `mammoth`), không gửi lên server. Bài đang làm dở lưu ở `localStorage`.

## Bật lưu và chia sẻ (tùy chọn)

1. Tạo project Supabase, bật Authentication > Providers > Anonymous sign-ins.
2. Chạy `supabase/schema.sql` trong SQL Editor (bảng `quizzes`, `attempts`, RLS, hàm `get_quiz_by_token`, job xóa sau 7 ngày).
3. Copy `.env.example` thành `.env`, điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.

Không cấu hình Supabase thì app vẫn làm bài bình thường, chỉ ẩn nút Lưu/Chia sẻ.

## Cấu trúc

- `src/lib/parse.ts`: tách câu hỏi và đáp án (regex), có test với `fixtures/`.
- `src/lib/extract.ts`: đọc PDF và `.docx` trên trình duyệt.
- `src/components/`: Home, Review, Quiz, Result.
- `parser/`: bản prototype Python ban đầu.
