import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { situacao } from '../../../docs/propostas/vilao-em-aliado-2026-12-30/gen/arte-situacoes.mjs'
import { des } from '../../../docs/propostas/vilao-em-aliado-2026-12-30/gen/base.mjs'
import { leSituacoes } from '../../../docs/propostas/vilao-em-aliado-2026-12-30/gen/situacoes.mjs'
import { topicIds } from '../../core/src/course-tools/topics.ts'

const items = leSituacoes()
if (items.length !== 26) throw Error('Esperava 26 situações')
const file = (path) => new URL('../' + path, import.meta.url)
function save(path, data) {
  const content = data.replaceAll('\r', '') + '\n'
  if (process.argv.includes('--check')) {
    const actual = readFileSync(file(path), 'utf8').replaceAll('\r', '')
    if (
      path.endsWith('.json')
        ? JSON.stringify(JSON.parse(actual), null, 2) !== data
        : actual !== content
    )
      throw Error('Regere ' + path)
  } else writeFileSync(file(path), content)
}
const folder = 'public/dizer/'
if (!process.argv.includes('--check')) mkdirSync(file(folder), { recursive: true })
function svg(name, xml) {
  save(folder + name + '.svg', xml.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
}
// Cada pedido de imagem é do uso inteiro, com os dois pronomes.
// O navegador lê os símbolos do grupo em memória e decodifica as imagens localmente.
for (const use of new Set(items.map((item) => item.uso))) {
  const symbols = items
    .filter((item) => item.uso === use)
    .flatMap((item, index) =>
      ['ele', 'ela'].map((sex) => {
        const xml = situacao(item.id, 122, sex === 'ela')
        return xml
          .replace(/^<svg [^>]*>/, '<symbol id="' + sex + index + '" viewBox="0 0 122 88">')
          .replace(/<\/svg>$/, '</symbol>')
      }),
    )
  svg('grupo-' + use, '<svg viewBox="0 0 122 88">' + symbols.join('\n') + '</svg>')
}
for (const icon of ['filme', 'jogar', 'fala', 'busca', 'desenhotela', 'escudo'])
  svg(icon, des(icon, 108))
const themes = JSON.parse(
  readFileSync(file('src/components/familia/course-tools/themes.json'), 'utf8'),
)
const topics = topicIds.map((key) => {
  if (!key || key === 'coracao') return null
  const theme = themes.find((t) => t.key === key)
  if (!theme) throw Error(key)
  return theme.name[0].toLowerCase() + theme.name.slice(1)
})
const path = 'src/components/familia/course-tools/dizer/situacoes.json'
save(path, JSON.stringify({ topics, items }, null, 2))
