import { useState } from 'react'
import { LETTERS, type Letter, type Quiz } from '../lib/types'

type Props = { quiz: Quiz; onStart: (q: Quiz, minutes: number) => void; onBack: () => void }

export default function Review({ quiz: initial, onStart, onBack }: Props) {
  const [quiz, setQuiz] = useState<Quiz>(structuredClone(initial))
  const [minutes, setMinutes] = useState(Math.max(5, initial.questions.length))
  const needCheck = quiz.questions.filter((q) => q.flags.length).length
  const noKey = quiz.questions.filter((q) => !q.answer).length

  const patch = (i: number, fn: (q: Quiz['questions'][number]) => void) =>
    setQuiz((cur) => {
      const next = structuredClone(cur)
      fn(next.questions[i])
      return next
    })

  return (
    <section className="card">
      <div className="row">
        <h2>Xem lại và sửa</h2>
        <span className="sp" />
        <button onClick={onBack}>Quay lại</button>
      </div>
      <input className="title" value={quiz.title} onChange={(e) => setQuiz({ ...quiz, title: e.target.value })} />
      <p className="muted">
        {quiz.questions.length} câu{needCheck ? `, ${needCheck} câu cần xem` : ''}
        {noKey ? `, ${noKey} câu chưa có đáp án (sẽ không được chấm)` : ''}.
      </p>
      {quiz.questions.map((q, i) => (
        <div key={i} className="q">
          <b>Câu {q.number}</b>{' '}
          {q.flags.map((f) => <span key={f} className="flag">⚠ {f}</span>)}
          <textarea value={q.text} rows={2} onChange={(e) => patch(i, (x) => { x.text = e.target.value })} />
          {LETTERS.map((l) => (
            <div className="row" key={l}>
              <b className="letter">{l}</b>
              <input value={q.options[l]} onChange={(e) => patch(i, (x) => { x.options[l] = e.target.value })} />
            </div>
          ))}
          <label>
            Đáp án đúng:{' '}
            <select value={q.answer ?? ''} onChange={(e) => patch(i, (x) => { x.answer = (e.target.value || undefined) as Letter | undefined })}>
              <option value="">(chưa có)</option>
              {LETTERS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </div>
      ))}
      <div className="row sticky">
        <label>
          Thời gian (phút):{' '}
          <input className="num" type="number" min={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 1)} />
        </label>
        <span className="sp" />
        <button className="primary" onClick={() => onStart(quiz, minutes)}>Bắt đầu làm bài</button>
      </div>
    </section>
  )
}
