import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseExam } from './parse'

const expected = JSON.parse(readFileSync('fixtures/su12-quangnam.expected.json', 'utf8')).questions as {
  number: number
  answer: string
  options: Record<string, string>
}[]

describe.each(['doc', 'pdf'])('đề Lịch sử 12 Quảng Nam (%s)', (kind) => {
  const qs = parseExam(readFileSync(`fixtures/su12-quangnam.${kind}.txt`, 'utf8'))

  it('tách đủ 30 câu liên tục', () => {
    expect(qs.map((q) => q.number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
  })
  it('đủ đáp án và 4 lựa chọn không rỗng', () => {
    for (const q of qs) {
      expect(q.answer, `câu ${q.number}`).toBeDefined()
      for (const v of Object.values(q.options)) expect(v, `câu ${q.number}`).not.toBe('')
    }
  })
  it('đáp án khớp bản Python đã kiểm tra', () => {
    expect(qs.map((q) => q.answer)).toEqual(expected.map((q) => q.answer))
  })
})

it('chịu được lựa chọn cùng một dòng và đáp án dạng 1-A', () => {
  const qs = parseExam('Câu 1. Thủ đô?\nA. Huế B. Hà Nội C. Đà Nẵng D. Cần Thơ\nĐÁP ÁN\n1-B')
  expect(qs[0].options.B).toBe('Hà Nội')
  expect(qs[0].answer).toBe('B')
})
