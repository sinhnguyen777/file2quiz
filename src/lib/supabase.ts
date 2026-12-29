import { createClient } from '@supabase/supabase-js'
import type { Letter, Quiz } from './types'

// Vercel Supabase integration tạo biến NEXT_PUBLIC_*, nên nhận cả hai tên.
const env = import.meta.env
const url = (env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL) as string | undefined
const key = (env.VITE_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) as string | undefined

export const configured = Boolean(url && key)
const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')

async function ensureSession() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw error
}

export type SavedQuiz = { id: string; shareToken: string; expiresAt: string }

export async function saveQuiz(quiz: Quiz): Promise<SavedQuiz> {
  await ensureSession()
  const shareToken = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')
  const { data, error } = await supabase
    .from('quizzes')
    .insert({ title: quiz.title, data: quiz, share_token: shareToken })
    .select('id, expires_at')
    .single()
  if (error) throw error
  return { id: data.id, shareToken, expiresAt: data.expires_at }
}

export async function loadSharedQuiz(token: string): Promise<{ quiz: Quiz; expiresAt: string } | null> {
  await ensureSession()
  const { data, error } = await supabase.rpc('get_quiz_by_token', { token })
  if (error) throw error
  return data ? { quiz: data.data as Quiz, expiresAt: data.expires_at as string } : null
}

export async function saveAttempt(
  quizId: string,
  a: { picked: Record<number, Letter>; score: number; wrong: number[]; durationSec: number },
) {
  await ensureSession()
  const { error } = await supabase.from('attempts').insert({
    quiz_id: quizId,
    picked: a.picked,
    score: a.score,
    wrong: a.wrong,
    duration_sec: a.durationSec,
  })
  if (error) throw error
}

export type HistoryItem = {
  id: string
  title: string
  shareToken: string
  expiresAt: string
  quiz: Quiz
  attempts: { score: number | null; createdAt: string }[]
}

// RLS chỉ trả đề của phiên ẩn danh hiện tại và chưa hết hạn.
export async function listHistory(): Promise<HistoryItem[]> {
  await ensureSession()
  const { data, error } = await supabase
    .from('quizzes')
    .select('id, title, share_token, expires_at, data, attempts(score, created_at)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    shareToken: r.share_token,
    expiresAt: r.expires_at,
    quiz: r.data as Quiz,
    attempts: (r.attempts ?? []).map((a: { score: number | null; created_at: string }) => ({ score: a.score, createdAt: a.created_at })),
  }))
}
