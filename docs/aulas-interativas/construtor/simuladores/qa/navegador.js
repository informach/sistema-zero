import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { evaluateActivityInteraction } from '../../../../../packages/core/src/activity-interactions/evaluate'

import { montar } from './montar'

const { data, css, js } = await montar('player.jsx')
// No Windows o transporte de depuração do Chrome precisa dos pipes do Node.
const child = spawnSync('node', [resolve(import.meta.dir, 'jogar.mjs'), ...process.argv.slice(2)], {
  input: JSON.stringify({ data, css, js }),
  stdio: ['pipe', 'pipe', 'inherit'],
  encoding: 'utf8',
  maxBuffer: 10_000_000,
  timeout: 300000,
})
if (child.error) throw child.error
assert.equal(child.status, 0)
const states = JSON.parse(child.stdout)
assert.equal(states.length, data.length)
for (const [i, state] of states.entries()) {
  const r = evaluateActivityInteraction(data[i], state)
  assert.equal(r.result, 'passed', `${data[i].config.id} ${r.feedback}`)
}
console.log('Aprovadas no avaliador', states.length)
