import { expect, test } from 'bun:test'
import { conferirPausas } from './conferir-pausas'

test('Pega três estrelas · detecta o começo de Olha que vazou para a pausa', () => {
  const pcm = Buffer.alloc(5 * 96000)
  const pausa = [{ start: 1, end: 4 }]
  // Na versão com erro, 80 ms da vogal ficaram antes do corte e o resto depois.
  pcm.fill(17, Math.round(1.33 * 96000), Math.round(1.41 * 96000))
  pcm.fill(17, Math.round(3.59 * 96000), 4 * 96000)
  const antes = Buffer.from(pcm)
  const avisos = conferirPausas(pcm, pausa)
  expect(avisos).toHaveLength(1)
  expect(avisos[0]).toContain('1.00 a 4.00')
  expect(pcm.equals(antes)).toBe(true)
})

test('preserva as bordas, pausas curtas e sons isolados sem acusar uma palavra', () => {
  const pcm = Buffer.alloc(5 * 96000)
  pcm.fill(17, 0, Math.round(1.11 * 96000))
  pcm.fill(17, Math.round(3.84 * 96000))
  pcm.fill(17, 2 * 96000, Math.round(2.02 * 96000))
  expect(
    conferirPausas(pcm, [
      { start: 0, end: 0.2 },
      { start: 1, end: 4 },
    ]),
  ).toEqual([])
})
