import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { evaluateActivityInteraction } from '../../../../../packages/core/src/activity-interactions/evaluate'

const app = resolve('packages/community-kids')
const cssPath = resolve(app, 'src/app/globals.css')
const tail = Bun.resolveSync('@tailwindcss/postcss', app)
const postcss = createRequire(tail)('postcss')
const tailwind = (await import(tail)).default
const bundle = await Bun.build({
  entrypoints: [`${import.meta.dir}/player.jsx`],
  target: 'browser',
  plugins: [
    {
      name: 'react',
      setup(build) {
        build.onResolve({ filter: /^react\// }, (args) => ({
          path: Bun.resolveSync(args.path, app),
        }))
      },
    },
  ],
  minify: true,
  define: { 'process.env': '{"NODE_ENV":"production"}' },
})
if (!bundle.success) throw Error(bundle.logs.join('\n'))
const styles = await postcss([tailwind({ base: app })]).process(
  (await Bun.file(cssPath).text()).replace(
    '@import "tailwindcss";',
    '@import "tailwindcss" source(none); @source "../../../member-shell/src/components/activity-library";',
  ),
  { from: cssPath },
)
const dir = 'docs/aulas-interativas/construtor/simuladores/'
const data = []
for (const f of fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.json'))) {
  const a = JSON.parse(fs.readFileSync(dir + f))
  if (a.kind === 'library')
    for (const entry of a.activities)
      for (const x of entry.content.variants[0].steps) data.push(x.workspace.interaction)
  else
    for (const x of a.blocks.find((b) => b.key === 'faca-voce').content.activity.momentos)
      if (x.interaction.config.mechanic === 'simulador') data.push(x.interaction)
}

// No Windows o transporte de depuração do Chrome precisa dos pipes do Node.
const child = spawnSync('node', [resolve(import.meta.dir, 'jogar.mjs')], {
  input: JSON.stringify({ data, css: styles.css, js: await bundle.outputs[0].text() }),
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
