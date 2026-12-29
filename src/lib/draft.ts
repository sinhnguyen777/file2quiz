import type { Draft } from './types'

const KEY = 'file2quiz:draft:v1'

export const loadDraft = (): Draft | null => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}
export const saveDraft = (d: Draft) => localStorage.setItem(KEY, JSON.stringify(d))
export const clearDraft = () => localStorage.removeItem(KEY)
