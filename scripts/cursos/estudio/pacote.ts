/** Kit do trecho para Arquivo > Importar kit de design, sem copiar arquivos de voz. */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { EDISVG_APP } from '../lib/edisvg'
import { read, sha } from './kit'
import { catalog, type Entry, inspect, pathSVG, recipe } from './receita'

const { zipSync } = createRequire(join(EDISVG_APP, 'package.json'))('fflate')

export function kitFor(e: Entry) {
  const spec = recipe.parse(JSON.parse(read(e.file)))
  const { profile } = inspect(e, spec)
  const files: Record<string, Buffer> = {}
  const add = (path: string, text: string) => {
    files[path] = Buffer.from(text)
  }
  const render = (name: string) => read(pathSVG(name)).replaceAll('#1b5cf3', profile.colors.action)
  add('cenario/' + spec.cenario + '.svg', render(spec.cenario))
  if (spec.retomada) add('ilustracoes/' + spec.retomada.arte + '.svg', render(spec.retomada.arte))
  for (const p of spec.pecas) add('ilustracoes/' + p.arte + '.svg', render(p.arte))
  for (const a of spec.atores) add('elenco/' + a.id + '.svg', read(pathSVG(a.id, true)))
  const labels = profile.fonts.map(
    (font, i) =>
      `<text x="28" y="${70 + i * 86}" font-family="${font}" font-size="48" font-weight="700" fill="${profile.colors.action}">${font} · Maçã 123</text>`,
  )
  add(
    'identidade/tipografia.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="190" viewBox="0 0 720 190">' +
      labels.join('') +
      '</svg>',
  )
  const pieces = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, sha(v)]))
  const manifest = JSON.stringify({ version: 1, course: e.curso, profile, pieces })
  add('aula.edisvg.json', manifest)
  const bytes = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
  const dir = join(homedir(), 'Videos', 'Sistema Zero - Estudio SVG', 'Kits', e.curso)
  mkdirSync(dir, { recursive: true })
  const path = join(dir, e.c.clipe + '-' + sha(manifest).slice(0, 12) + '.zip')
  if (!existsSync(path)) writeFileSync(path, bytes, { flag: 'wx' })
  if (!readFileSync(path).equals(bytes))
    throw Error('O kit local foi alterado. Preserve uma cópia antes de exportar.')
  return path
}
if (import.meta.main) for (const e of catalog()) if (existsSync(e.file)) console.log(kitFor(e))
