export type Letter = 'A' | 'B' | 'C' | 'D'
export const LETTERS: Letter[] = ['A', 'B', 'C', 'D']

export type Question = {
  number: number
  text: string
  options: Record<Letter, string>
  answer?: Letter
  flags: string[]
}

export type Quiz = {
  title: string
  questions: Question[]
}

export type Draft = {
  quiz: Quiz
  index: number
  picked: Record<number, Letter>
  marked: number[]
  endsAt: number
}
