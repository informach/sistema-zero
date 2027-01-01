import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { minify } from 'terser'
import ts from 'typescript'
import { FONTE } from '../src/official-extensions/gameUiFonts/baloo2'
import { familyBoards } from '../src/official-extensions/training-game/familyBoards'
import { familyPeople } from '../src/official-extensions/training-game/familyPeople.mjs'
import { familyruntime } from '../src/official-extensions/training-game/familyRuntime'
import { cssGame } from '../src/official-extensions/training-game/familyStyle'
import { trainingEngine } from '../src/official-extensions/training-game/runtime'
import { illustrations as V } from '../src/official-extensions/training-game/visual/illustrations.mjs'

// A Família reutiliza o motor e a arte do Estúdio. Elenco, assuntos e tabuleiros da Família ficam só aqui.
const folder = new URL('../src/official-extensions/training-game/', import.meta.url)
const peopleCode = ts.transpile(
  readFileSync(new URL('familyPeople.mjs', folder), 'utf8').replace(
    'export function familyPeople',
    'function familyPeople',
  ),
  { target: ts.ScriptTarget.ES5, removeComments: true, newLine: ts.NewLineKind.LineFeed },
)
const source = trainingEngine(true)
  .replace('function render() {', 'function render() { if(S.game.familia)return familyRender();')
  .replace(
    '    var c = S.current;\n    if (c.sortItems',
    '    var c = S.current; if(S.game.familia)return familyRound(c);\n    if (c.sortItems',
  )
  .replace(
    '  window.SZTreino = api;',
    () =>
      peopleCode +
      '\nvar cast=familyPeople(V);\n' +
      familyruntime +
      '\n' +
      familyBoards +
      '\n  window.SZTreino = api;',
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
const check = process.argv.includes('--check')
const deliver = (file: URL, data: string) => {
  if (check) {
    if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== data)
      throw Error('Atualize a arte compartilhada: ' + file.pathname)
  } else writeFileSync(file, data)
}
const directory = new URL('../../familia/public/treino/', import.meta.url)
if (!check) mkdirSync(directory, { recursive: true })
const scenes: Record<string, string> = {}
for (const [key, place] of Object.entries(V.LUGAR)) {
  scenes[key] = '/treino/' + key + '.svg'
  // A última casa de Math.sin varia entre plataformas. Não grave essa diferença na miniatura.
  const scene = V.CENARIO[key]!(406, 278, (place[5] * 278) / 720).replace(
    /-?\d+\.\d{5,}(?:e[-+]?\d+)?/gi,
    (value) => String(Number(Number(value).toFixed(4))),
  )
  deliver(
    new URL(key + '.svg', directory),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 406 278">' +
      scene.replace(/\s+$/gm, '') +
      '</svg>\n',
  )
}
const drawings: Record<string, string> = JSON.parse(
  readFileSync(new URL('drawings.json', folder), 'utf8'),
)
const vocabulary = readFileSync(new URL('lexicon.json', folder), 'utf8')
  .replace(/\r\n/g, '\n')
  .trimEnd()
const portraits: string[] = []
const cast = familyPeople(V)
for (const [id, name] of Object.entries({
  bia: 'a Bia',
  beto: 'o Beto',
  leo: 'o Léo',
  lia: 'a Lia',
  tito: 'o Tito',
  luna: 'a Luna',
  nina: 'a Nina',
  bento: 'o Bento',
})) {
  const key = 'retrato' + id[0]!.toUpperCase() + id.slice(1)
  drawings[key] =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">' +
    cast.retrato(cast.draw(id, 'alegre'), id) +
    '</svg>'
  const clues = [name.slice(2), 'rosto', 'sorriso', 'olhos', 'orelha'].map((x) => JSON.stringify(x))
  portraits.push(
    '  "' +
      key +
      '": {\n    "name": ' +
      JSON.stringify(name) +
      ',\n    "traits": [],\n    "clues": [' +
      clues.join(', ') +
      ']\n  }',
  )
}
deliver(
  new URL('lexicon.json', file),
  vocabulary.slice(0, -2) + ',\n' + portraits.join(',\n') + '\n}\n',
)
for (const [id, values] of Object.entries({ drawings, scenes })) {
  deliver(new URL(id + '.json', file), JSON.stringify(values, null, 2) + '\n')
}
const output = JSON.stringify({ code, css: face + cssGame.trim() }, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output) throw Error('Rode gen:family-training')
} else writeFileSync(file, output)
