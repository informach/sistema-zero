import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog } from './catalogo'
import { isSpark, sparkModel } from './faisca'
import { read } from './kit'
import { inspect, prepare, recipe } from './receita'

const clips = catalog().filter(isSpark)

test('Faísca • elenco, intervenções e alvos dos três cursos', () => {
  expect(clips).toHaveLength(54)
  for (const e of clips) {
    const model = recipe.parse(sparkModel(e))
    inspect(e, model)
    expect(model.gestos.every((g) => g.ator !== 'zappy' && g.pose !== 'falando')).toBe(true)
    expect(model.dialogos.map((d) => [d.ator, d.fala])).toEqual(
      e.c.eventos
        .filter((v: { pose: string }) => v.pose === 'falando')
        .map((v: { alvo: string; ancora: string }) => [v.alvo, v.ancora]),
    )
  }
})

test('Faísca • cada parte inclui as pausas uma vez e reserva 45 quadros em cada ponta', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ensaio-faisca-'))
  try {
    for (const e of clips) {
      const saved = existsSync(e.file)
      const spec = recipe.parse(saved ? JSON.parse(read(e.file)) : sparkModel(e))
      const plan = prepare(e, spec, dir, true)
      const v = plan.voice
      expect(v.duration).toBeCloseTo(e.c.duracaoEstimadaS + 3, 3)
      expect(v.words[0]!.start).toBeCloseTo(1.5)
      expect(v.duration - v.words.at(-1)!.end).toBeGreaterThanOrEqual(1.5)
      const pauses = JSON.parse(read(join(dir, 'pausas.json')))
      const events = e.c.eventos.filter((s: { pausaS?: number }) => s.pausaS)
      expect(pauses).toHaveLength(events.length)
      for (const s of events) {
        const t = v.at(s.ancora, s.ocorrencia, true)
        expect(
          pauses.some(
            (p: { start: number; end: number }) =>
              Math.abs(p.start - t) < 0.001 && Math.abs(p.end - t - s.pausaS) < 0.001,
          ),
        ).toBe(true)
      }
      plan.compose({
        gesture() {},
        draw(id) {
          return id
        },
        actor(id) {
          return id
        },
        key() {},
        wings() {},
        shots: [],
      })
      if (!saved) expect(plan.warnings.some((w) => w.includes('situação'))).toBe(true)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 90000)
