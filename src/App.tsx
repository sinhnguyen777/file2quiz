import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import Home from './components/Home'
import History from './components/History'
import Review from './components/Review'
import QuizView from './components/Quiz'
import Result from './components/Result'
import { clearDraft, loadDraft, saveDraft } from './lib/draft'
import { loadSharedQuiz, type SavedQuiz } from './lib/supabase'
import type { Draft, Quiz } from './lib/types'

const newDraft = (quiz: Quiz, minutes: number): Draft => ({
  quiz, index: 0, picked: {}, marked: [], endsAt: Date.now() + minutes * 60_000,
})

export default function App() {
  const navigate = useNavigate()
  const [parsed, setParsed] = useState<Quiz | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [minutes, setMinutes] = useState(0)
  const [durationSec, setDurationSec] = useState(0)
  const [saved, setSaved] = useState<SavedQuiz | null>(null)
  const [hasDraft, setHasDraft] = useState(Boolean(loadDraft()))
  const [error, setError] = useState('')

  const update = (d: Draft) => { setDraft(d); saveDraft(d) }
  const review = (q: Quiz) => { setError(''); setParsed(q); navigate('/review') }
  const start = (quiz: Quiz, mins: number) => {
    setMinutes(mins)
    setSaved(null)
    update(newDraft(quiz, mins))
    navigate('/quiz')
  }
  const submit = (d: Draft) => {
    setDurationSec(Math.max(0, Math.round((minutes * 60_000 - (d.endsAt - Date.now())) / 1000)) || 0)
    clearDraft(); setHasDraft(false); setDraft(d); navigate('/result')
  }
  const resume = () => {
    const d = loadDraft()
    if (!d) return
    setMinutes(Math.round((d.endsAt - Date.now()) / 60_000) || 1)
    setDraft(d); navigate('/quiz')
  }
  const home = () => { clearDraft(); setHasDraft(false); navigate('/') }

  return (
    <main>
      <header>
        <Link to="/" className="logo"><i>✦</i>file2quiz</Link>
        <span className="sp" />
        <Link to="/history" className="pill">Lịch sử</Link>
        <span className="pill">Không cần đăng nhập</span>
      </header>
      {error && <p className="error">{error}</p>}
      <Routes>
        <Route path="/" element={
          <Home
            hasDraft={hasDraft}
            onResume={resume}
            onDropDraft={() => { clearDraft(); setHasDraft(false) }}
            onParsed={review}
          />
        } />
        <Route path="/history" element={<History onOpen={review} />} />
        <Route path="/s/:token" element={<Shared onLoaded={review} onError={setError} />} />
        <Route path="/review" element={parsed ? <Review quiz={parsed} onStart={start} onBack={home} /> : <Navigate to="/" replace />} />
        <Route path="/quiz" element={<QuizRoute draft={draft} onResume={resume} onChange={update} onSubmit={submit} />} />
        <Route path="/result" element={
          draft ? (
            <Result
              draft={draft} durationSec={durationSec} saved={saved} onSaved={setSaved}
              onRetry={() => start(draft.quiz, minutes || 10)} onHome={home}
            />
          ) : <Navigate to="/" replace />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

// Mở /quiz bằng F5 hoặc link: nếu chưa có bài trong bộ nhớ thì lấy lại từ bản nháp.
function QuizRoute({ draft, onResume, onChange, onSubmit }: {
  draft: Draft | null; onResume: () => void; onChange: (d: Draft) => void; onSubmit: (d: Draft) => void
}) {
  const stored = !draft && loadDraft()
  useEffect(() => { if (stored) onResume() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (draft) return <QuizView draft={draft} onChange={onChange} onSubmit={onSubmit} />
  return stored ? <section className="card">Đang tải bài...</section> : <Navigate to="/" replace />
}

function Shared({ onLoaded, onError }: { onLoaded: (q: Quiz) => void; onError: (m: string) => void }) {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  useEffect(() => {
    loadSharedQuiz(token)
      .then((r) => {
        if (!r) { onError('Link không tồn tại hoặc đề đã hết hạn.'); navigate('/', { replace: true }); return }
        onLoaded(r.quiz)
      })
      .catch((e) => { onError(String(e.message ?? e)); navigate('/', { replace: true }) })
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps
  return <section className="card">Đang tải đề...</section>
}
