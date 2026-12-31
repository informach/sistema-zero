import { readFileSync, writeFileSync } from 'node:fs'
import { minify } from 'terser'
import { familyBoards } from '../src/official-extensions/training-game/familyBoards'
import { familyruntime } from '../src/official-extensions/training-game/familyRuntime'
import { cssGame } from '../src/official-extensions/training-game/familyStyle'
import { trainingEngine } from '../src/official-extensions/training-game/runtime'

// Compõe o mesmo ciclo de vida só no documento isolado. Projetos do Estúdio não recebem a arte da Família.
const source = trainingEngine()
  .replace('function render() {', 'function render() { if(S.game.familia)return familyRender();')
  .replace(
    '    var c = S.current;\n    if (c.sortItems',
    '    var c = S.current; if(S.game.familia)return familyRound(c);\n    if (c.sortItems',
  )
  .replace(
    '  window.SZTreino = api;',
    () => familyruntime + '\n' + familyBoards + '\n  window.SZTreino = api;',
  )
if (!source.includes('return familyRound(c)') || !source.includes('api.familia='))
  throw Error('Confira a integração do Jogo de Treino.')
const { code } = await minify(source, {
  ecma: 5,
  compress: false,
  mangle: false,
  format: { comments: false, inline_script: true },
})
if (!code) throw Error('Motor vazio')
const file = new URL(
  '../../familia/src/components/familia/course-tools/engine.generated.json',
  import.meta.url,
)
const font = readFileSync(
  new URL('../../community-kids/public/fonts/nunito-latin-800-normal.woff2', import.meta.url),
).toString('base64')
const face =
  '@font-face{font-family:Nunito;font-weight:800;src:url(data:font/woff2;base64,' +
  font +
  ") format('woff2')}"
const output = JSON.stringify({ code, css: face + cssGame.trim() }, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output) throw Error('Rode gen:family-training')
} else writeFileSync(file, output)
