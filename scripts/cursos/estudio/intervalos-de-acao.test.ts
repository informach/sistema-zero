import { expect, test } from 'bun:test'
import { tratarTomada } from './tomada'

function teste() {
  const raw = Buffer.alloc(96000)
  raw.writeInt16LE(1234, 48000)
  const words = [
    { text: 'uma', start: 0, end: 0.15 },
    { text: 'duas', start: 0.4, end: 0.56 },
    { text: 'três', start: 0.8, end: 0.96 },
  ]
  const phones = words.map((t) => ({ ...t }))
  return { raw, words, phones }
}
test('a contagem acompanha os pontos no palco, sem alterar sílabas ou perder a sincronia', () => {
  const t = teste()
  const audio = tratarTomada(t, 'voz', {
    sha256: 'voz',
    intervalosDeAcao: [
      [0.22, 0.75],
      [0.67, 1.25],
    ],
  })
  expect(audio.length).toBe(3 * 96000)
  expect(audio.readInt16LE(48000 + 72000)).toBe(1234)
  expect(t.words.map((w) => w.start)).toEqual([0, 1.15, 2.8])
  expect(t.phones).toEqual(t.words)
})
test('recusa espaço dentro da palavra, na presença de som ou em ordem inválida', () => {
  const t = teste()
  for (const intervalo of [
    [[0.09, 1]],
    [
      [0.7, 1],
      [0.3, 1],
    ],
    [[0.21, -1]],
  ] as [number, number][][])
    expect(() =>
      tratarTomada(teste(), 'voz', { sha256: 'voz', intervalosDeAcao: intervalo }),
    ).toThrow()
  t.raw.writeInt16LE(6000, 19200)
  expect(() => tratarTomada(t, 'voz', { sha256: 'voz', intervalosDeAcao: [[0.2, 1]] })).toThrow(
    'Há voz',
  )
})
