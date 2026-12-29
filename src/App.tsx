import { useEffect, useState } from 'react'
import Home from './components/Home'
import Review from './components/Review'
import QuizView from './components/Quiz'
import Result from './components/Result'
import { clearDraft, loadDraft, saveDraft } from './lib/draft'
import { loadSharedQuiz, type SavedQuiz } from './lib/supabase'
import type { Draft, Quiz } from './lib/types'

type Screen = 'home' | 'review' | 'quiz' | 'result' | 'loading'

const newDraft = (quiz: Quiz, minutes: number): Draft => ({
  quiz, index: 0, picked: {}, marked: [], endsAt: Date.now() + minutes * 60_000,
})

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [parsed, setParsed] = useState<Quiz | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [minutes, setMinutes] = useState(0)
  const [durationSec, setDurationSec] = useState(0)
  const [saved, setSaved] = useState<SavedQuiz | null>(null)
  const [hasDraft, setHasDraft] = useState(Boolean(loadDraft()))
  const [error, setError] = useState('')

  useEffect(() => {
    const m = location.pathname.match(/^\/s\/([a-z0-9]+)$/i)
    if (!m) return
    setScreen('loading')
    loadSharedQuiz(m[1])
      .then((r) => {
        if (!r) { setError('Link không tồn tại hoặc đề đã hết hạn.'); setScreen('home'); return }
        setParsed(r.quiz)
        setScreen('review')
      })
      .catch((e) => { setError(String(e.message ?? e)); setScreen('home') })
  }, [])

  const update = (d: Draft) => { setDraft(d); saveDraft(d) }
  const start = (quiz: Quiz, mins: number) => {
    setMinutes(mins)
    setSaved(null)
    update(newDraft(quiz, mins))
    setScreen('quiz')
  }
  const submit = (d: Draft) => {
    setDurationSec(Math.max(0, Math.round((minutes * 60_000 - (d.endsAt - Date.now())) / 1000)) || 0)
    clearDraft(); setHasDraft(false); setDraft(d); setScreen('result')
  }
  const resume = () => {
    const d = loadDraft()
    if (!d) return
    setMinutes(Math.round((d.endsAt - Date.now()) / 60_000) || 1)
    setDraft(d); setScreen('quiz')
  }
  const home = () => { clearDraft(); setHasDraft(false); history.replaceState(null, '', '/'); setScreen('home') }

  return (
    <main>
      <header><span className="logo"><i>✦</i>file2quiz</span><span className="sp" /><span className="pill">Không cần đăng nhập</span></header>
      {error && <p className="error">{error}</p>}
      {screen === 'loading' && <section className="card">Đang tải đề...</section>}
      {screen === 'home' && (
        <Home
          hasDraft={hasDraft}
          onResume={resume}
          onDropDraft={() => { clearDraft(); setHasDraft(false) }}
          onParsed={(q) => { setError(''); setParsed(q); setScreen('review') }}
        />
      )}
      {screen === 'review' && parsed && <Review quiz={parsed} onStart={start} onBack={home} />}
      {screen === 'quiz' && draft && <QuizView draft={draft} onChange={update} onSubmit={submit} />}
      {screen === 'result' && draft && (
        <Result
          draft={draft} durationSec={durationSec} saved={saved} onSaved={setSaved}
          onRetry={() => start(draft.quiz, minutes || 10)} onHome={home}
        />
      )}
    </main>
  )
}
