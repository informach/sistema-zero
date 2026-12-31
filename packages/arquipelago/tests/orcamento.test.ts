import { expect, test } from 'bun:test'
import { controleVisual } from '../src/aventura/apresentacao/resolucao'
import { teclado } from '../src/aventura/fisica/comandos'
import { relogio } from '../src/aventura/simulacao'
import { distribuicao } from '../src/engine/medidas'
import { orcamentoMs } from '../src/engine/orcamento'

test('o limite de tempo e o de subpassos têm contadores separados', () => {
  const r = relogio()
  r.quadro(0)
  r.avancar(r.quadro(1000), () => {})
  expect(r.segundosCortados).toBeCloseTo(0.875, 9)
  expect(r.perdidos).toBe(2)
  expect(r.tick).toBe(5)
  r.pausar()
  expect(r.quadro(31000)).toBe(0)
  expect(r.segundosCortados).toBeCloseTo(0.875, 9)
})
test('borda curta e tecla mantida são estados diferentes', () => {
  const e = teclado()
  e.receber('w', true)
  e.receber('w', false)
  expect(e.mantida).toBe(false)
  e.consumir()
  expect(e.mantida).toBe(true)
  e.consumir()
  expect(e.mantida).toBe(false)
})
for (const meta of [30, 60] as const)
  test('ajusta em tempo real na meta ' + meta, () => {
    const q = controleVisual(1, meta)
    const dt = orcamentoMs(meta) / 1000
    let escala = 1.6
    const avancar = (n: number, delta: number) => {
      for (let i = 0; i < n; i++) escala = q.atualizar(delta, escala, 1.6)
    }
    avancar(300, dt)
    expect(escala).toBe(1.6)
    avancar(25, 0.04)
    avancar(1, 1)
    avancar(26, 0.04)
    expect(escala).toBe(1.6)
    avancar(30, 0.04)
    expect(escala).toBeLessThan(1.6)
    avancar(600, 1 / 60)
    expect(escala).toBe(1.6)
  })
test('25 ms por quadro só ultrapassa a meta de 60 Hz', () => {
  const medir = (meta: 30 | 60) => {
    const q = controleVisual(1, meta)
    let dpr = 1.6
    for (let i = 0; i < 100; i++) dpr = q.atualizar(0.025, dpr, 1.6)
    return dpr
  }
  expect(medir(30)).toBe(1.6)
  expect(medir(60)).toBeLessThan(1.6)
})
test('a distribuição ignora valores inválidos e separa a cauda do tempo típico', () => {
  const h = distribuicao()
  for (const n of [NaN, Infinity, -3, 0]) h.adicionar(n)
  for (let i = 1; i <= 100; i++) h.adicionar(i)
  expect(h.resumo()).toMatchObject({ n: 100, p50: 50, p95: 95, p99: 99 })
})
