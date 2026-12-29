import type { Draft } from './types'

export function grade(d: Pick<Draft, 'quiz' | 'picked'>) {
  const wrong: number[] = []
  let correct = 0
  let graded = 0
  d.quiz.questions.forEach((q, i) => {
    if (!q.answer) return
    graded++
    if (d.picked[i] === q.answer) correct++
    else wrong.push(i)
  })
  return { correct, graded, wrong, score10: graded ? (correct / graded) * 10 : 0 }
}
