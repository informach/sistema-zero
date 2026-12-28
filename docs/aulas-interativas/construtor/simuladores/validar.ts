import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { evaluateActivityInteraction } from '../../../../packages/core/src/activity-interactions/evaluate'
import { ActivityInteractionDefinitionSchema } from '../../../../packages/core/src/activity-interactions/schemas'
import { ActivityManifestSchema } from '../../../../packages/core/src/activity-manifests'
import { publicFaiscaGameActivity } from '../../../../packages/core/src/learning/faisca-game-activity'
import { isFaiscaGameActivityCompleta } from '../../../../packages/core/src/learning/faisca-game-server'

let n = 0,
  l = 0,
  a = 0
const ids = new Set<string>()
function test(input: unknown) {
  const r = ActivityInteractionDefinitionSchema.safeParse(input)
  if (!r.success) throw Error(JSON.stringify(r.error.issues).slice(-700))
  const t = r.data
  if (t.kind !== 'faisca_game' || t.solution.mechanic !== 'simulador') return
  const { id, example } = t.solution
  assert(!ids.has(id))
  ids.add(id)
  const check = (steps: typeof example) =>
    evaluateActivityInteraction(t, {
      kind: 'faisca_game',
      play: { mechanic: 'simulador', id, steps },
    })
  assert.equal(check(example).result, 'passed', id)
  assert.equal(check([]).result, 'not_yet', id)
  assert.throws(() => check([['ganhou', 'sim']]))
  n++
}
for (const f of new Bun.Glob('**/*.json').scanSync(import.meta.dir)) {
  const obj = JSON.parse(readFileSync(resolve(import.meta.dir, f), 'utf8'))
  if (obj.kind === 'library') {
    const result = ActivityManifestSchema.safeParse(obj)
    if (!result.success)
      throw Error(`${f} ${JSON.stringify(result.error.issues.slice(0, 2)).slice(0, 900)}`)
    for (const x of obj.activities) {
      l++
      for (const st of x.content.variants[0].steps) test(st.workspace.interaction)
    }
  } else {
    const b = obj.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
    assert(b.required)
    for (const m of b.activity.momentos) test(m.interaction)
    assert(isFaiscaGameActivityCompleta(b.activity), f)
    for (const m of publicFaiscaGameActivity(b.activity).momentos)
      assert(!('solution' in m.interaction))
    a++
  }
}
assert.equal(l, 27)
assert.equal(a, 16)
assert.equal(n, 100)
console.log({ aulas: a, missoes: l, rodadas: n })
