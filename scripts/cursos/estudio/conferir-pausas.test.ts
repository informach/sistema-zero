import { expect, test } from 'bun:test'
import { conferirPausas, conferirRecortes, conferirRetomadas } from './conferir-pausas'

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

const espera = [{ start: 1, end: 4 }]
test('Robô · pausa com miolo silencioso pode partir agora em duas sílabas', () => {
  const pcm = Buffer.alloc(5 * 96000)
  pcm.fill(17, 0, 96000)
  pcm.fill(17, 4 * 96000)
  expect(conferirPausas(pcm, espera)).toEqual([])
  expect(conferirRecortes(pcm, espera).falhas).toHaveLength(1)
})
for (const [palavra, inicio, fim] of [
  ['solto', 4.04, 4.12],
  ['verde', 4.02, 4.18],
] as const) {
  test(
    'Robô · destaca o final isolado de ' + palavra + ' mesmo com uma consoante silenciosa',
    () => {
      const pcm = Buffer.alloc(5 * 96000)
      // Ruído de fundo muito fraco antes e depois da inserção.
      for (let i = 0; i < pcm.length; i += 2) if (i < 96000 || i >= 384000) pcm.writeInt16LE(2, i)
      pcm.fill(17, 0, 0.95 * 96000)
      pcm.fill(17, Math.round(inicio * 96000), Math.round(fim * 96000))
      pcm.fill(17, 4.5 * 96000)
      expect(conferirRecortes(pcm, espera).avisos).toHaveLength(1)
      const inverso = Buffer.from(pcm).swap16().reverse()
      expect(conferirRecortes(inverso, espera).avisos).toHaveLength(1)
    },
  )
}
test('a fala termina e recomeça no respiro, sem cortar palavras', () => {
  const pcm = Buffer.alloc(5 * 96000)
  pcm.fill(17, 0, 0.92 * 96000)
  pcm.fill(17, 4.08 * 96000)
  expect(conferirRecortes(pcm, espera)).toEqual({ falhas: [], avisos: [] })
})

test('Resgate • indica um resto fraco de palco e preserva a retomada contínua', () => {
  const pcm = Buffer.alloc(5 * 96000)
  for (let i = 4 * 96000; i < 4 * 96000 + 1920; i += 2) pcm.writeInt16LE(180, i)
  const anterior = Buffer.from(pcm)
  expect(conferirRetomadas(pcm, espera)).toHaveLength(1)
  expect(pcm.equals(anterior)).toBe(true)
  pcm.fill(17, 4 * 96000 + 1920)
  expect(conferirRetomadas(pcm, espera)).toEqual([])
  expect(conferirRetomadas(pcm, [{ start: 4, end: 5 }])).toEqual([])
})
