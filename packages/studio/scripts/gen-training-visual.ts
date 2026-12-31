// Converte apenas as funções de ilustração, sem embutir cenas pré-renderizadas.
import { readFileSync, writeFileSync } from 'node:fs'
import ts from 'typescript'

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
const text = JSON.stringify('(function(){' + code + 'return illustrations;})()') + '\n'
const file = new URL('illustrations.generated.json', root)
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== text) throw Error('Rode gen:training-visual')
} else writeFileSync(file, text)
