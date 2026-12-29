/** Executável isolado: a prova de bundle não herda o carregamento das demais suítes. */
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const built = await Bun.build({
  entrypoints: [
    fileURLToPath(new URL('../../src/activity-interactions/pilot.ts', import.meta.url)),
    fileURLToPath(new URL('../../src/activity-library/learner.ts', import.meta.url)),
  ],
  target: 'browser',
  minify: true,
})
assert.equal(built.success, true, built.logs.map(String).join('\n'))
assert.equal(built.outputs.length, 2)
const pilot = built.outputs.find((output) => output.path.endsWith('/pilot.js'))
const learner = built.outputs.find((output) => output.path.endsWith('/learner.js'))
assert.ok(pilot, 'O bundle de autoria do piloto não foi gerado.')
assert.ok(learner, 'O bundle de projeção do aluno não foi gerado.')

const editorialBundle = await pilot.text()
assert.equal(editorialBundle.includes('missao-saber-explorador-bloco-repete'), true)
assert.equal(editorialBundle.includes('informach.missao-saber.acervo'), false)
assert.equal(editorialBundle.includes('informach.missao-saber.laboratorios'), false)
assert.equal(editorialBundle.includes('bank.diagnostic.canguru-s-3'), false)
const learnerBundle = await learner.text()
assert.equal(learnerBundle.includes('missao-saber-explorador-bloco-repete'), false)
assert.equal(learnerBundle.includes('bank.diagnostic.canguru-s-3'), false)
assert.equal(learnerBundle.includes('reviewedContentSha256'), false)

console.log(
  JSON.stringify({
    pilotBytes: Buffer.byteLength(editorialBundle),
    learnerBytes: Buffer.byteLength(learnerBundle),
  }),
)
