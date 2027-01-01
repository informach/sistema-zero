// Converte apenas as funções de ilustração, sem embutir cenas pré-renderizadas.
import { readFileSync, writeFileSync } from 'node:fs'
import { minify } from 'terser'
import ts from 'typescript'
import { boxesRuntime } from '../src/official-extensions/training-game/visual/boxes'
import { classicRuntime } from '../src/official-extensions/training-game/visual/classic'
import { pathRuntime } from '../src/official-extensions/training-game/visual/path'
import { questionRuntime } from '../src/official-extensions/training-game/visual/question'
import { stageRuntime } from '../src/official-extensions/training-game/visual/stage'
import { storyRuntime } from '../src/official-extensions/training-game/visual/story'

const root = new URL('../src/official-extensions/training-game/visual/', import.meta.url)
const input = readFileSync(new URL('illustrations.mjs', root), 'utf8').replace(
  'export const illustrations',
  'const illustrations',
)
const code = ts.transpile(input, {
  target: ts.ScriptTarget.ES5,
  removeComments: true,
  newLine: ts.NewLineKind.LineFeed,
})
// Preserva as chaves públicas usadas pelos tabuleiros. Só compacta as funções de arte.
const result = await minify('var art=(function(){' + code + 'return illustrations;})()', {
  ecma: 5,
  compress: { passes: 2 },
  format: { comments: false },
})
if (!result.code?.startsWith('var art=')) throw Error('Expressão de arte ausente')
// Só os nomes locais das funções de apresentação são encurtados. As entradas
// chamadas pelo motor e pelo código do aluno conservam os nomes públicos.
const view = await minify(
  [stageRuntime, classicRuntime, questionRuntime, storyRuntime, boxesRuntime, pathRuntime].join(
    '\n',
  ),
  { ecma: 5, compress: false, format: { comments: false } },
)
if (!view.code) throw Error('Funções de apresentação ausentes')
const viewFile = new URL('view.generated.json', root)
const viewText = JSON.stringify(view.code) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(viewFile, 'utf8') !== viewText) throw Error('Rode gen:training-visual')
} else writeFileSync(viewFile, viewText)
const text = JSON.stringify('(' + result.code.slice(8).replace(/;$/, '') + ')') + '\n'
const file = new URL('illustrations.generated.json', root)
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== text) throw Error('Rode gen:training-visual')
} else writeFileSync(file, text)
