import { useEffect, useRef, useState } from 'react'
import { extractText } from '../lib/extract'
import { parseExam } from '../lib/parse'
import { configured, listHistory, type HistoryItem } from '../lib/supabase'
import type { Quiz } from '../lib/types'

type Props = { onParsed: (q: Quiz) => void; hasDraft: boolean; onResume: () => void; onDropDraft: () => void }

export default function Home({ onParsed, hasDraft, onResume, onDropDraft }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    if (configured) listHistory().then(setHistory).catch(() => {})
  }, [])

  async function handle(file: File | undefined) {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const questions = parseExam(await extractText(file))
      if (!questions.length) throw new Error('Không tìm thấy câu hỏi nào. Đề cần có dạng "Câu 1." và các lựa chọn A. B. C. D.')
      onParsed({ title: file.name.replace(/\.[^.]+$/, ''), questions })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
    <section className="card">
      <h1>Từ file đề thành <span className="grad">bài trắc nghiệm</span></h1>
      <p className="muted">Tải PDF (có chữ) hoặc Word .docx. File chỉ được đọc trên máy bạn, không gửi lên server.</p>
      {hasDraft && (
        <div className="notice">
          Bạn có một bài đang làm dở. <button className="primary" onClick={onResume}>Làm tiếp</button>{' '}
          <button onClick={onDropDraft}>Bỏ bản nháp</button>
        </div>
      )}
      <div
        className={'drop' + (over ? ' over' : '')}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void handle(e.dataTransfer.files[0]) }}
      >
        <span className="ico">{busy ? '⏳' : '📄'}</span>{busy ? 'Đang đọc file...' : <><b>Kéo thả file vào đây</b>, hoặc bấm để chọn<div className="small">PDF · DOCX · TXT</div></>}
        <input ref={input} type="file" accept=".pdf,.docx,.txt" hidden onChange={(e) => void handle(e.target.files?.[0])} />
      </div>
      {error && <p className="error">{error}</p>}
      <p className="muted small">Phase 1: trắc nghiệm 4 lựa chọn, môn chữ thuần (Lịch sử, Địa lý, GDCD...). Chưa hỗ trợ file scan, hình, công thức.</p>
    </section>
      {history.length > 0 && (
        <section className="card">
          <h2>Lịch sử <span className="muted small">(tự xóa sau 7 ngày)</span></h2>
          {history.map((h) => {
            const days = Math.max(0, Math.ceil((new Date(h.expiresAt).getTime() - Date.now()) / 864e5))
            const best = Math.max(-1, ...h.attempts.map((a) => a.score ?? -1))
            return (
              <div className="q row" key={h.id}>
                <div>
                  <b>{h.title}</b>
                  <div className="muted small">
                    {h.quiz.questions.length} câu · {h.attempts.length} lần làm
                    {best >= 0 ? ` · cao nhất ${best} câu đúng` : ''} · còn {days} ngày
                  </div>
                </div>
                <span className="sp" />
                <button className="primary" onClick={() => onParsed(h.quiz)}>Làm lại</button>
              </div>
            )
          })}
        </section>
      )}
    </>
  )
}
