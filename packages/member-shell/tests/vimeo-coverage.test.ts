import { expect, test } from 'bun:test'
import {
  VIDEO_WATCH_THRESHOLD,
  videoCoverageAnswers,
  videoWatchedFraction,
} from '@sistemazero/core/learning'
import { vimeoCoverage } from '../src/lib/vimeo-coverage'

const fraction = (played: unknown[]) =>
  videoWatchedFraction(videoCoverageAnswers(vimeoCoverage(2, played)))

test('o último intervalo do Vimeo sobrevive ao arredondamento da duração', () => {
  expect(fraction([[0, 2.005333]])).toBe(1)
  expect(fraction([{ start: 0, end: 2.005333 }])).toBe(1)
  expect(
    fraction([
      [0, 1.239636],
      [0, 2.005333],
    ]),
  ).toBe(1)
})

test('chegar ao fim sem ver o meio e rever o mesmo trecho não liberam a aula', () => {
  expect(
    fraction([
      [0, 0.5],
      [1.5, 2.005333],
      [1.5, 2.005333],
    ]),
  ).toBe(0.5)
  expect(fraction([[2, 2.005333]])).toBe(0)
  expect(fraction([[0, 1.79]])).toBeLessThan(VIDEO_WATCH_THRESHOLD)
})

test('não aceita duração inválida nem trechos incompatíveis com o vídeo', () => {
  expect(() => vimeoCoverage(Number.NaN, [])).toThrow()
  for (const range of [[0, Infinity], [0, 7], [-1, 0.5], [1, 0.2], {}, null])
    expect(() => fraction([range])).toThrow()
})
