import { expect, test } from 'bun:test'
import { cameraKeys, type Shot } from './camera'
import { sparkModel } from './faisca'
import { read } from './kit'
import { catalog, inspect, recipe } from './receita'

const shot: Shot = {
  de: 0,
  ate: 2,
  entrada: 0,
  saida: 0,
  x: 900,
  y: 310,
  zoom: 2,
  alvo: 'helena',
  plano: 'medio',
  compor: [{ ids: ['helena'], dx: 675, dy: -78, escala: 1, ocultar: false }],
}
test('Corte direto preserva o último quadro, sem piscar o geral entre planos', () => {
  const list = [shot, { ...shot, de: 2, ate: 3, zoom: 1.5, compor: [] }]
  const keys = cameraKeys(list, 30, 90)
  expect(keys.get('sx')).toEqual([
    [0, 2],
    [59 / 30, 2],
    [2, 1.5],
    [89 / 30, 1.5],
  ])
  expect(keys.get('sy')).toEqual(keys.get('sx'))
  expect(cameraKeys(list, 30, 90, 'helena').get('x')).toEqual([
    [0, 675],
    [59 / 30, 675],
    [2, 0],
    [89 / 30, 0],
  ])
  expect(() => cameraKeys([shot, { ...shot, de: 2, ate: 3, entrada: 0.5 }], 30, 90)).toThrow(
    /sobrepostas/,
  )
})
test('Enquadramento suave mantém a leitura estável e devolve o conjunto', () => {
  const keys = cameraKeys([{ ...shot, de: 1, entrada: 0.5, saida: 0.4 }], 30, 90)
  expect(keys.get('sx')).toEqual([
    [0.5, 1],
    [1, 2],
    [2, 2],
    [2.4, 1],
  ])
})
const entries = catalog().filter((e) => e.curso === 'computacao-faisca' && e.c.aula === 1)
test('Aula 1 acolhe no centro, destaca tablet e comparação e não esconde o alvo', () => {
  const [a, b] = entries.map((e) => recipe.parse(JSON.parse(read(e.file))))
  const start = a!.camera[0]!
  const h = a!.atores.find((x) => x.id === 'helena')!
  const move = start.compor!.find((x) => x.ids.includes(h.id))!
  expect(start.de).toBeUndefined()
  expect(start.zoom).toBeGreaterThan(2)
  expect(h.x * move.escala + move.dx).toBe(start.centroX!)
  expect(a!.camera.some((c) => c.alvo === 'jogo')).toBe(true)
  expect(a!.pecas.some((p) => p.arte === 'abelha' && p.mover.length)).toBe(true)
  expect(b!.camera.some((c) => c.plano === 'comparacao')).toBe(true)
  expect(b!.pecas.filter((p) => p.id.startsWith('lembranca-'))).toHaveLength(6)
  move.ocultar = true
  expect(() => inspect(entries[0]!, a!)).toThrow(/esconder/)
})
test('A apresentação do curso começa em plano médio e libera o grupo na fala seguinte', () => {
  const openers = catalog().filter(
    (e) => e.faixa === 'faisca' && e.c.aula === 1 && /^Oi!/i.test(e.c.planos?.[0]?.ancora ?? ''),
  )
  expect(openers.length).toBeGreaterThanOrEqual(3)
  for (const e of openers) {
    const r = recipe.parse(sparkModel(e))
    inspect(e, r)
    expect(r.camera[0]?.plano).toBe('medio-da-professora')
    expect(r.camera[0]?.ate).toMatchObject({ fala: e.c.planos[1].ancora })
  }
})
