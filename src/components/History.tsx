import { useEffect, useState } from 'react'
import { configured, listHistory, type HistoryItem } from '../lib/supabase'
import type { Quiz } from '../lib/types'

export default function History({ onOpen }: { onOpen: (q: Quiz) => void }) {
  const [history, setHistory] = useState<HistoryItem[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!configured) { setHistory([]); return }
    listHistory().then(setHistory).catch((e) => { setError(String(e.message ?? e)); setHistory([]) })
  }, [])

  return (
    <section className="card">
      <h1>Lịch sử</h1>
      <p className="muted">Các đề bạn đã lưu trên trình duyệt này. Tự xóa sau 7 ngày.</p>
      {error && <p className="error">{error}</p>}
      {history === null && <p className="muted">Đang tải...</p>}
      {history?.length === 0 && !error && <p className="muted">Chưa có đề nào được lưu.</p>}
      {history?.map((h) => {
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
            <button className="primary" onClick={() => onOpen(h.quiz)}>Làm lại</button>
          </div>
        )
      })}
    </section>
  )
}
