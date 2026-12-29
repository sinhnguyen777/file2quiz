import { useEffect, useState } from 'react'
import { LETTERS, type Draft, type Letter } from '../lib/types'

type Props = { draft: Draft; onChange: (d: Draft) => void; onSubmit: (d: Draft) => void }

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function QuizView({ draft, onChange, onSubmit }: Props) {
  const [now, setNow] = useState(Date.now())
  const { quiz, index, picked, marked } = draft
  const q = quiz.questions[index]
  const left = Math.max(0, Math.round((draft.endsAt - now) / 1000))
  const answered = Object.keys(picked).length

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (left === 0) onSubmit(draft)
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (l: Letter) => onChange({ ...draft, picked: { ...picked, [index]: l } })
  const go = (i: number) => onChange({ ...draft, index: Math.min(Math.max(i, 0), quiz.questions.length - 1) })
  const toggleMark = () =>
    onChange({ ...draft, marked: marked.includes(index) ? marked.filter((m) => m !== index) : [...marked, index] })
  const submit = () => {
    const rest = quiz.questions.length - answered
    if (rest && !confirm(`Còn ${rest} câu chưa làm. Nộp bài?`)) return
    onSubmit(draft)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      const k = e.key.toUpperCase()
      if (k.length === 1 && 'ABCD'.includes(k)) pick(k as Letter)
      else if (e.key === 'ArrowRight') go(index + 1)
      else if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      <section className="card row">
        <b className={'timer' + (left < 60 ? ' low' : '')}>⏱ {fmt(left)}</b>
        <span className="sp" />
        <span className="muted">Đã làm {answered}/{quiz.questions.length}</span>
        <button className="primary" onClick={submit}>Nộp bài</button>
      </section>
      <section className="card">
        <div className="prog"><div style={{ width: `${(answered / quiz.questions.length) * 100}%` }} /></div>
        <div className="muted small">Câu {index + 1}/{quiz.questions.length}</div>
        <h3>{q.text}</h3>
        {LETTERS.map((l) => (
          <button key={l} className={'opt' + (picked[index] === l ? ' sel' : '')} onClick={() => pick(l)}>
            <span className="badge">{l}</span><span>{q.options[l]}</span>
          </button>
        ))}
        <div className="row">
          <button disabled={index === 0} onClick={() => go(index - 1)}>← Trước</button>
          <button disabled={index === quiz.questions.length - 1} onClick={() => go(index + 1)}>Sau →</button>
          <button onClick={toggleMark}>{marked.includes(index) ? '🚩 Bỏ đánh dấu' : '🚩 Đánh dấu'}</button>
        </div>
      </section>
      <section className="card grid">
        {quiz.questions.map((_, i) => (
          <button key={i} onClick={() => go(i)}
            className={(picked[i] ? 'done ' : '') + (i === index ? 'cur ' : '') + (marked.includes(i) ? 'mk' : '')}>
            {i + 1}
          </button>
        ))}
      </section>
    </>
  )
}
