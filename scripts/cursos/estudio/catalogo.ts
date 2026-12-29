import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { z } from 'zod'
import { art, read, sha, work } from './kit'

export const clipId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,75}$/)
export type Entry = {
  id: string
  texto: string
  hash: string
  arquivo: string
  curso: string
  area: 'kids' | 'familia' | 'escola'
  faixa: string
  papel: string
  c: any
  key: string
  file: string
  take: string
}
export function catalog(): Entry[] {
  const map = new Map()
  const entries: Entry[] = []
  const file =
    process.env.EDISVG_SOMENTE_REALIZADOR === '1'
      ? 'catalogo-realizador.json'
      : process.env.EDISVG_SOMENTE_VISIONARIO === '1'
        ? 'catalogo-visionario.json'
        : process.env.EDISVG_SOMENTE_ARQUITETO === '1'
          ? 'catalogo-arquiteto.json'
          : process.env.EDISVG_SOMENTE_INVENTOR === '1'
            ? 'catalogo-inventor.json'
            : process.env.EDISVG_SOMENTE_CONSTRUTOR === '1'
              ? 'catalogo-construtor.json'
              : process.env.EDISVG_SOMENTE_EXPLORADOR === '1'
                ? 'catalogo-explorador.json'
                : process.env.EDISVG_SOMENTE_FAISCA === '1'
                  ? 'catalogo-faisca.json'
                  : process.env.EDISVG_CURSO_PAIS
                    ? 'catalogo-pais-' + clipId.parse(process.env.EDISVG_CURSO_PAIS) + '.json'
                    : 'catalogo.json'
  for (const raw of JSON.parse(read(join(work, file)))) {
    const [curso, clip] = raw.id.split('/').map((s: string) => clipId.parse(s))
    if (raw.id !== curso + '/' + clip || sha(raw.texto) !== raw.hash)
      throw Error('Fonte inválida ' + raw.id)
    if (!raw.extra && !map.has(curso))
      map.set(curso, JSON.parse(read(join(art, '../direcao', curso + '.json'))))
    const doc = raw.extra ?? map.get(curso),
      c = doc.clipes.find((x: any) => x.clipe === clip)
    if (!c || doc.curso !== curso || !c.elenco.includes(c.locutor))
      throw Error('Verifique o elenco ' + raw.id)
    const take = 'voz-' + sha(c.locutor + '\n' + raw.texto).slice(0, 24)
    entries.push({
      ...raw,
      c,
      curso,
      area: doc.area,
      faixa: doc.faixa,
      papel: doc.papel,
      key: curso + '--' + clip,
      file: join(art, '../receitas', curso, clip + '.json'),
      take,
    })
  }
  return entries
}
export function refresh() {
  execFileSync('python', ['-B', join(import.meta.dir, 'revisar.py')], {
    windowsHide: true,
    env: { ...process.env },
  })
  return catalog()
}
