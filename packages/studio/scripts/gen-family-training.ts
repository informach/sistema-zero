import { readFileSync, writeFileSync } from 'node:fs'
import { minify } from 'terser'
import { FONTE } from '../src/official-extensions/gameUiFonts/baloo2'
import { familyBoards } from '../src/official-extensions/training-game/familyBoards'
import { familyruntime } from '../src/official-extensions/training-game/familyRuntime'
import { cssGame } from '../src/official-extensions/training-game/familyStyle'
import { trainingEngine } from '../src/official-extensions/training-game/runtime'

// A arte é da extensão. Somente as regras dos jogos de família ficam no documento isolado.
const source = trainingEngine(true)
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
const face =
  "@font-face{font-family:'Baloo 2';font-weight:400 800;src:url(data:font/woff2;base64," +
  FONTE.base64 +
  ") format('woff2')}"
for (const id of ['lexicon', 'drawings', 'scenes']) {
  const data = readFileSync(
    new URL('../src/official-extensions/training-game/' + id + '.json', import.meta.url),
    'utf8',
  ).replace(/\r\n/g, '\n')
  const dest = new URL(
    '../../familia/src/components/familia/course-tools/' + id + '.json',
    import.meta.url,
  )
  if (process.argv.includes('--check')) {
    if (readFileSync(dest, 'utf8').replace(/\r\n/g, '\n') !== data)
      throw Error('Atualize a arte compartilhada: ' + id)
  } else writeFileSync(dest, data)
}
const output = JSON.stringify({ code, css: face + cssGame.trim() }, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output) throw Error('Rode gen:family-training')
} else writeFileSync(file, output)
