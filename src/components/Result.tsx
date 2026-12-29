import { useState } from 'react'
import { configured, saveAttempt, saveQuiz, type SavedQuiz } from '../lib/supabase'
import { grade } from '../lib/grade'
import type { Draft } from '../lib/types'

type Props = {
  draft: Draft
  durationSec: number
  saved: SavedQuiz | null
  onSaved: (s: SavedQuiz) => void
  onRetry: () => void
  onHome: () => void
}

export default function Result({ draft, durationSec, saved, onSaved, onRetry, onHome }: Props) {
  const { quiz, picked } = draft
  const g = grade(draft)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const shareUrl = saved ? `${location.origin}/s/${saved.shareToken}` : ''
  const daysLeft = saved ? Math.max(0, Math.ceil((new Date(saved.expiresAt).getTime() - Date.now()) / 864e5)) : 0

  async function save() {
    setBusy(true)
    setMsg('')
    try {
      const s = saved ?? (await saveQuiz(quiz))
      onSaved(s)
      await saveAttempt(s.id, { picked, score: g.correct, wrong: g.wrong, durationSec })
    } catch (e) {
      setMsg('Lưu thất bại: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="muted">Kết quả</div>
      <div className="score">
        <div className="ring" style={{ background: `conic-gradient(var(--ok) ${g.graded ? (g.correct / g.graded) * 360 : 0}deg, var(--bad-soft) 0)` }}>
          <div>{g.score10.toFixed(1)}</div>
        </div>
        <div className="big">{g.correct}/{g.graded} <span className="muted small">câu đúng</span></div>
      </div>
      <p className="muted">
        Đúng {g.correct}, sai {g.wrong.length}
        {quiz.questions.length > g.graded ? `, ${quiz.questions.length - g.graded} câu không có đáp án nên không chấm` : ''}.
        Thời gian: {Math.floor(durationSec / 60)} phút {durationSec % 60} giây.
      </p>
      <div className="notice">Đề và kết quả được lưu trên máy chủ sẽ tự động xóa sau 7 ngày.</div>
      <div className="row">
        {configured ? (
          <button className="primary" disabled={busy} onClick={() => void save()}>
            {saved ? 'Lưu kết quả lần này' : 'Lưu và tạo link chia sẻ'}
          </button>
        ) : (
          <span className="muted small">Chưa cấu hình Supabase nên chưa lưu/chia sẻ được.</span>
        )}
        <button onClick={onRetry}>Làm lại</button>
        <button onClick={onHome}>Đề khác</button>
      </div>
      {saved && (
        <p className="share">
          Đã lưu, còn {daysLeft} ngày. Link chia sẻ: <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
        </p>
      )}
      {msg && <p className="error">{msg}</p>}
      <h3>Câu sai</h3>
      {g.wrong.length === 0 && <p>Không có câu sai 🎉</p>}
      {g.wrong.map((i) => {
        const q = quiz.questions[i]
        const p = picked[i]
        return (
          <div className="q" key={i}>
            <b>Câu {q.number}.</b> {q.text}
            <div className="ans bad">Bạn chọn: {p ? `${p}. ${q.options[p]}` : '(bỏ trống)'}</div>
            <div className="ans good">Đúng: {q.answer}. {q.answer && q.options[q.answer]}</div>
          </div>
        )
      })}
    </section>
  )
}
