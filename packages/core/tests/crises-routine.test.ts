import { expect, test } from 'bun:test'
import {
  ABRACO,
  benefits,
  caregiver,
  dots,
  FIGURAS,
  guidance,
  invite,
  methods,
  OUTRO_JEITO,
  PARADA_LIVRE,
  sizeAfter,
  stopping,
  TAMANHOS,
  timing,
  variants,
} from '../src/course-tools/crises'

test('troca de figura, seleção por idade e quatro grupos', () => {
  for (const f of Object.values(FIGURAS)) {
    expect(stopping(f, 100)).toEqual(f.paradas[0] ?? PARADA_LIVRE)
    expect(benefits(f, 11)).toEqual(f.boas)
    expect(benefits(f, 12).some((b) => b.pequeno)).toBe(false)
  }
  expect(
    [variants(11, false), variants(11, true), variants(12, false), variants(12, true)].flat(),
  ).toEqual('m1 m2 m3 f1 f2 f3 t1 t2 t3 u1 u2 u3'.split(' '))
})
test('espera de 1 a 60 segundos, sem progressão automática', () => {
  for (const [i, s] of TAMANHOS.entries()) {
    expect(sizeAfter(s, 'easy')).toBe(TAMANHOS[i + 1] ?? s)
    expect(sizeAfter(s, 'same')).toBe(s)
    expect(sizeAfter(s, 'hard')).toBe(TAMANHOS[i - 1] ?? s)
    const result = dots(s, 0)
    expect(result.length).toBe(Math.min(10, s))
    expect(result.every((x) => x.fill === 1)).toBe(true)
    expect(result[0]?.number).toBe(s <= 10 ? 1 : null)
  }
})
test('prazo fixo independe da hora local, inclusive após recarregar e voltar depois do fim', () => {
  const start = Date.parse('2027-01-01T12:00Z')
  const end = start + 300000
  const before = timing(5, end, start, 30, 240030)
  expect(before.remaining).toBe(60000)
  expect(before.warning).toBe(true)
  expect(timing(5, end, start + 240000, 0, 0)).toEqual(before)
  expect(timing(5, end, end + 1, 0, 0).done).toBe(true)
  expect(timing(2, end, end - 30001, 30, 30).warning).toBe(false)
  expect(timing(2, end, end - 30001, 30, 31).warning).toBe(true)
})
test('combinado vazio, parcial e completo, em casa e na rua', () => {
  for (const street of [false, true]) {
    expect(guidance({}, street, 12)).toEqual({
      request: '',
      help: '',
      hug: ABRACO.vazio,
      after: OUTRO_JEITO.naoTeen(),
    })
    expect(guidance({ help: ['quarto', 'apertar'] }, street, 8).help).toBe(
      street ? '' : 'Ir pro quarto e apertar a almofada.',
    )
    for (const method of [...(Object.keys(methods) as (keyof typeof methods)[]), 'nao'] as const) {
      const result = guidance(
        { method, detail: 'pausa', help: ['quarto', 'fone'], hug: 'vier' },
        street,
        8,
      )
      expect(result.request.length).toBeGreaterThan(0)
      expect(result.hug).toBe(ABRACO.vier)
      expect(result.help).toBe(street ? 'Usar o fone.' : 'Ir pro quarto e usar o fone.')
    }
  }
  expect(invite('quieto', 2)).toBeNull()
  expect(invite('quieto', 3)).toBe('quarto')
  for (const k of ['tempo', 'pouco']) expect(invite(k, 5)).toBeNull()
})
test('página de quem cuida não inclui o diário nem campos extras dos contatos', () => {
  const data = {
    entries: [{ note: 'segredo' }],
    contacts: [{ name: 'Ana', phone: '123', primary: true, note: 'segredo' }],
  }
  expect(JSON.stringify(caregiver('Theo', data))).not.toContain('segredo')
})
