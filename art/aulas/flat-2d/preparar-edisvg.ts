/** Autoria pelo importador/validador real do EdiSVG. Não altera o aplicativo. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Cena, EDISVG_APP } from '../../../scripts/cursos/lib/edisvg'

const here = import.meta.dir,
  root = resolve(here, '../../..'),
  out = join(here, 'edisvg')
mkdirSync(out, { recursive: true })
const cast = JSON.parse(readFileSync(join(here, 'prototipos.json'), 'utf8')).assets
const { compileArtboard, renderEditorComposition } = await import(
  pathToFileURL(join(EDISVG_APP, 'src/shared/components.ts')).href
)
const report: any[] = []
for (const asset of cast) {
  if (asset.kind === 'official-existing') {
    report.push({
      id: asset.id,
      status: 'fonte-oficial-preservada',
      project: 'art/edisvg/derived/zappy-falando.edisvg',
    })
    continue
  }
  const cena = new Cena({
    chave: asset.kind === 'guest' ? `convidada-${asset.id}` : `familia-${asset.id}`,
    titulo: `${asset.nome} · flat 2D`,
    largura: 480,
    altura: 760,
    quadros: 1,
  })
  let svg = readFileSync(join(root, asset.path), 'utf8'),
    part = 0
  // Metadados data-* pertencem ao laboratório web. Conservar a hierarquia,
  // nomear os grupos e retirar apenas anotações que o importador não aceita.
  svg = svg
    .replace(/<g([^>]*)>/g, (full, attrs) => {
      const role = attrs.match(/data-(?:part|viseme|hand|eye|pupil)="([^"]+)"/)
      return role && !/\bid=/.test(attrs)
        ? `<g${attrs} id="${asset.id}-${role[1]}-${++part}">`
        : full
    })
    .replace(/\sdata-[a-z0-9-]+="[^"]*"/g, '')
  cena.svg(asset.nome, svg, { x: 0, y: 0, ancora: [0, 0] })
  const text = await cena.projeto(),
    file = `${asset.id}.edisvg`
  writeFileSync(join(out, file), text)
  const project = JSON.parse(text)
  const compiled = compileArtboard(project, project.artboards[0].id, { spatial: true })
  const preview = renderEditorComposition(compiled)
  writeFileSync(join(out, `${asset.id}-preview.svg`), preview + '\n')
  report.push({
    id: asset.id,
    status: 'importado-validado-e-descrito-pelo-renderer-EdiSVG',
    project: `art/aulas/flat-2d/edisvg/${file}`,
    preview: `art/aulas/flat-2d/edisvg/${asset.id}-preview.svg`,
    version: project.version,
    artboards: project.artboards.length,
    animation: 'estatico; sem-sincronia-de-voz',
  })
}
writeFileSync(
  join(here, 'importacao-edisvg.json'),
  JSON.stringify(
    {
      method: 'Cena.svg → inspectSvgImport → parseProject → serializeProject',
      scope: 'Importação e validação estática do projeto no EdiSVG.',
      assets: report,
    },
    null,
    2,
  ) + '\n',
)
console.log(
  '12 projetos da família e Vivi importados e validados; Zappy aponta para sua fonte oficial.',
)
