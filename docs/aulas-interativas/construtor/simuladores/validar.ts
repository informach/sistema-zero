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
const rodadas = new Map<string, unknown>()
function test(input: unknown) {
  const r = ActivityInteractionDefinitionSchema.safeParse(input)
  if (!r.success) throw Error(JSON.stringify(r.error.issues).slice(-700))
  const t = r.data
  if (t.kind !== 'faisca_game' || t.solution.mechanic !== 'simulador') return
  const { id, example } = t.solution
  assert(!rodadas.has(id))
  rodadas.set(id, input)
  const check = (steps: typeof example) =>
    evaluateActivityInteraction(t, {
      kind: 'faisca_game',
      play: { mechanic: 'simulador', id, steps },
    })
  assert.equal(check(example).result, 'passed', id)
  assert.equal(check([]).result, 'not_yet', id)
  assert.throws(() => check([['ganhou', 'sim']]))
  const config = t.config
  if (config.mechanic !== 'simulador') throw Error(id)
  if (config.model === 'temperatura') assert.equal(check(example.slice(-1)).result, 'not_yet', id)
  if (config.model === 'geometria') {
    const cell = (Number(example[1]?.[1]) - 1) * 10 + Number(example[0]?.[1]) - 1
    assert.equal(check([['canteiro', String(cell)], ...example.slice(2)]).result, 'passed', id)
    for (const x of ['-1', '100', '1.5', '']) assert.throws(() => check([['canteiro', x]]))
  } else assert.throws(() => check([['canteiro', '0']]))
  if (config.model === 'tabela') {
    assert.equal(
      check(example.map(([k, v]) => [k, k.startsWith('cel:') ? `${v}.0` : v])).result,
      'passed',
      id,
    )
    assert.equal(check(example.filter(([k]) => k !== 'cel:0')).result, 'not_yet', id)
  }
  if (config.model === 'bolsa') assert.equal(check(example.slice(2)).result, 'not_yet', id)
  if (config.model === 'pesquisa') {
    assert.equal(
      check(example.map(([k, v]) => [k, v === 'guarda' ? 'copia' : v])).result,
      'not_yet',
      id,
    )
  }
  if (id === 'ct-0-8-1') assert.equal(check([...example, ['excluir', 'novo-1']]).result, 'not_yet')
  if (id === 'ct-0-8-2') {
    assert.equal(check([...example, ['excluir', 'novo-2']]).result, 'not_yet')
    assert.throws(() => check([['traco', 'ff1']]))
  }
  if (id === 'ct-0-9-2') assert.equal(check([...example, ['excluir', 'novo-1']]).result, 'not_yet')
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
const catalogo = JSON.parse(
  readFileSync(
    resolve(import.meta.dir, '../../../../packages/admin/src/lib/modelos-laboratorio.json'),
    'utf8',
  ),
)
assert.equal(catalogo.length, 23)
const titulos = new Set<string>()
for (const modelo of catalogo) {
  const { title, id } = modelo.config
  assert(!titulos.has(title), title)
  titulos.add(title)
  assert.deepEqual(modelo, rodadas.get(id), `Modelo do Admin desatualizado ${id}`)
}
console.log({ aulas: a, missoes: l, rodadas: n, modelos: titulos.size })
