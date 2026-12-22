import { expect, test } from 'bun:test'
import { sparkModel } from './faisca'
import { read } from './kit'
import { catalog, inspect, recipe } from './receita'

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
