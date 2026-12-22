/** Exporta a arte oficial com o renderer do EdiSVG; não redesenha o mascote.
 * Execute com Bun, com o checkout informach-apps ao lado do sistema-zero.
 */

import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dir,
  root = resolve(here, '../../..')
const informach = process.env.INFORMACH_APPS_DIR ?? resolve(root, '../informach-apps')
const relative = 'art/edisvg/exports/zappy-falando-b1-a1.676fc8cf754f.edi-animation.json'
const bytes = readFileSync(join(root, relative))
const input = JSON.parse(bytes.toString('utf8'))
const { describeVisualDocument } = await import(
  pathToFileURL(join(informach, 'packages/edi-motion/src/visual/document.ts')).href
)
const tree = describeVisualDocument(input.document)
const esc = (v: unknown) =>
  String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
function xml(n: any): string {
  const attrs = { ...n.attrs }
  if (n.style)
    attrs.style = Object.entries(n.style)
      .map(([k, v]) => k.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase()) + ':' + v)
      .join(';')
  return `<${n.tag}${Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${esc(v)}"`)
    .join('')}>${n.text ? esc(n.text) : ''}${(n.children ?? []).map(xml).join('')}</${n.tag}>`
}
const svg = xml(tree)
if (/<image\b/.test(svg)) throw new Error('Exportação contém raster inesperado')
writeFileSync(join(here, 'zappy-oficial.svg'), svg + '\n')
writeFileSync(
  join(here, 'zappy-oficial.proveniencia.json'),
  JSON.stringify(
    {
      status: 'arte-oficial-existente; exportacao-estatica-sem-redesenho',
      source: relative,
      sourceSha256: createHash('sha256').update(bytes).digest('hex'),
      project: 'art/edisvg/derived/zappy-falando.edisvg',
      renderer: 'informach-apps/packages/edi-motion/src/visual/document.ts::describeVisualDocument',
      svg: 'art/aulas/flat-2d/zappy-oficial.svg',
      svgSha256: createHash('sha256')
        .update(svg + '\n')
        .digest('hex'),
      note: 'Geometria, cores, hierarquia e gradientes do documento oficial. Estado base estático; controles de fala/voo continuam no projeto original.',
    },
    null,
    2,
  ) + '\n',
)
console.log('Zappy oficial exportado com o renderer original; sem redesenho.')
