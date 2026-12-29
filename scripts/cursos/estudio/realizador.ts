import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { Cena, EDISVG_APP } from '../lib/edisvg'
import { art, read, work } from './kit'

const load = (s: string) => import(pathToFileURL(join(EDISVG_APP, 'src/shared/' + s + '.ts')).href)
const { compileArtboard, renderEditorComposition } = await load('components')
const { parseProject } = await load('project')
const scene = new Cena({
  chave: 'realizador',
  titulo: 'Organizar o mês',
  largura: 1920,
  altura: 1080,
  quadros: 30,
  fps: 30,
})
scene.svg('Cartela', read(join(art, '../estudio/realizador.svg')), { x: 0, y: 0, ancora: [0, 0] })
for (const [i, person] of ['andre', 'debora'].entries()) {
  const svg = read(join(art, 'prototipos', person + '.svg'))
    .replace(/\sdata-[a-z0-9-]+="[^"]*"/g, '')
    .replaceAll(' style="display:none"', ' opacity="0"')
  scene.svg(person, svg, {
    x: i ? 1630 : 290,
    y: i ? 156 : 120,
    escala: i ? 1.15 : 1.2,
    ancora: [240, 0],
  })
}
const text = await scene.projeto()
const p = parseProject(JSON.parse(text))
writeFileSync(join(work, 'realizador.edisvg'), text)
const svg = renderEditorComposition(compileArtboard(p, p.artboards[0].id))
await sharp(Buffer.from(svg)).png().toFile(join(work, 'realizador.png'))
await sharp(Buffer.from(svg)).resize(512).png().toFile(join(work, 'amostra.png'))
