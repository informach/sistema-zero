import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  BRAND_SYSTEMS,
  type BrandSystem,
  brandLogoFile,
} from '../../../packages/ui/src/lib/system-brand'
import { derivePaletteTokens } from '../../../packages/ui/src/tokens/derive'
import { PALETTE_RECIPES } from '../../../packages/ui/src/tokens/palettes'

export const root = resolve(import.meta.dir, '../../..'),
  work = join(root, '.cache/estudio-aulas')
export const art = join(root, 'art/aulas/flat-2d')
export const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r', '')
export const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
export const save = (file: string, value: unknown) =>
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
const css = read(join(root, 'packages/community-kids/src/app/faixa-tokens.css'))
export function kit(
  band: string,
  role: string,
  area: BrandSystem = 'kids',
  palette: Parameters<typeof derivePaletteTokens>[0] = 'blue',
) {
  const raw = css.split('[data-band="' + band + '"] {')[1]?.split('}')[0]
  if (!raw) throw Error('Faixa sem identidade: ' + band)
  const scale = Object.fromEntries(
    [...raw.matchAll(/--fx-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
  )
  const colors = { ...derivePaletteTokens(palette), ...scale }
  const logo = read(
    join(root, 'packages/ui/assets/marca', brandLogoFile(area, 'horizontal', 'claro')),
  )
  const fonts = ['realizador', 'visionario'].includes(band) ? ['Nunito'] : ['Baloo 2', 'Nunito']
  return {
    profile: {
      area,
      band,
      role,
      palette,
      revision: sha(JSON.stringify({ colors, fonts, logo })),
      colors,
      fonts,
    },
    logo,
  }
}
export function scenes(folder: string) {
  const doc = JSON.parse(read(join(folder, 'producao-flat2d/cenas.json')))
  if (doc.versao !== 1 || !Array.isArray(doc.clipes)) throw Error('Contrato de cenas incompatível')
  const cast = JSON.parse(read(join(art, 'prototipos.json'))).assets.map(
    (a: { id: string }) => a.id,
  )
  const uniques = new Set()
  return doc.clipes.map((item: any) => {
    if (uniques.has(item.clipe) || !Number.isInteger(item.aula) || !item.terminaEm)
      throw Error(item.clipe)
    uniques.add(item.clipe)
    const script = read(join(folder, 'roteiros/aula-' + item.aula + '.md'))
    const paragraph = script.split('\n' + item.clipe + '\n\n')[1]?.split('\n\n**Na tela.**')[0]
    if (!paragraph) throw Error('Sem roteiro ' + item.clipe)
    const speech = paragraph.replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ')
    const missing = [...item.planos, ...item.eventos].filter((c) => !speech.includes(c.ancora))
    if (missing.length || item.elenco.some((n: string) => !cast.includes(n)))
      throw Error('Revisar ' + item.clipe)
    return {
      ...item,
      voz: paragraph,
      hashVoz: sha(paragraph),
      revisao: sha(JSON.stringify(item) + paragraph),
    }
  })
}
if (import.meta.main) {
  mkdirSync(work, { recursive: true })
  const profiles = []
  for (const area of BRAND_SYSTEMS)
    for (const band of [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ])
      for (const { id } of PALETTE_RECIPES)
        for (const role of band === 'realizador' ? ['aluno', 'pais', 'educador'] : ['aluno'])
          profiles.push(kit(band, role, area, id).profile)
  save(join(work, 'perfis.json'), profiles)
  const clips = scenes(join(root, 'docs/aulas-interativas/faisca/computacao'))
  save(join(work, 'lote.json'), clips)
  console.log(
    profiles.length,
    'perfis',
    clips.length,
    'clipes',
    clips.flatMap((c: any) => c.eventos).length,
    'eventos',
  )
}
