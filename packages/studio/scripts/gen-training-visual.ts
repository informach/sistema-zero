// Converte apenas as funções de ilustração, sem embutir cenas pré-renderizadas.
import { readFileSync, writeFileSync } from 'node:fs'
import { minify } from 'terser'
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
// Preserva as chaves públicas usadas pelos tabuleiros. Só compacta as funções de arte.
const result = await minify('var art=(function(){' + code + 'return illustrations;})()', {
  ecma: 5,
  compress: { passes: 2 },
  format: { comments: false },
})
if (!result.code?.startsWith('var art=')) throw Error('Expressão de arte ausente')
const text = JSON.stringify('(' + result.code.slice(8).replace(/;$/, '') + ')') + '\n'
const file = new URL('illustrations.generated.json', root)
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== text) throw Error('Rode gen:training-visual')
} else writeFileSync(file, text)
