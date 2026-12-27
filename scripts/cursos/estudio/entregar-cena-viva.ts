/** Uma entrega editável e um MP4 por manifesto, mesmo com vários no mesmo curso. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as explorador from '../../../docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva-videos'
import * as faisca from '../../../docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva-videos'
import { type Entry, refresh } from './catalogo'
import { assemble } from './unidade'

const FAIXAS = { faisca, explorador }

export function separarAulas(slug: string, entries: Entry[]) {
  const faixa = (Object.keys(FAIXAS) as (keyof typeof FAIXAS)[]).find((f) =>
    FAIXAS[f].CLIPES.some((c) => c.slug === slug),
  )
  if (!faixa) throw Error('Curso sem vídeos da Cena Viva: ' + slug)
  const { CURSO_DOS_VIDEOS, clipesDoCurso } = FAIXAS[faixa]
  const clipes = clipesDoCurso(slug)
  const pasta = resolve(
    import.meta.dir,
    '../../../docs/aulas-interativas',
    faixa,
    'criacao-de-jogos',
    slug,
  )
  const aulas: Entry[][] = []
  let i = 0
  while (i < clipes.length) {
    const nome = `aula-${aulas.length + 1}`
    const m = JSON.parse(readFileSync(resolve(pasta, `${nome}.manifesto.json`), 'utf8'))
    if (m.lessonSlug !== nome || m.courseSlug !== slug || !m.sections.length)
      throw Error(`Manifesto inválido ${nome}`)
    const partes: Entry[] = []
    for (const secao of m.sections) {
      // Uma parte só de perguntas não tem vídeo.
      if (!secao.blockKeys.some((k: string) => k.startsWith('video-parte-'))) continue
      const clipe = clipes[i++]
      const e = entries.find((e) => e.id === `${CURSO_DOS_VIDEOS}/${clipe?.id}`)
      if (
        !e ||
        !clipe ||
        secao.title !== clipe.titulo ||
        !secao.blockKeys.includes(`video-parte-${clipe.parte}`)
      )
        throw Error(`Revise a ordem dos vídeos de ${nome} · ${secao.title}`)
      partes.push(e)
    }
    if (!partes.length) throw Error(`${nome} está sem vídeo`)
    aulas.push(partes)
  }
  return aulas
}

// No catálogo da trilha, "aula" identifica o jogo. Dentro do jogo, o manifesto
// separa as aulas. A revisão deve abrir a mesma seleção que foi para o ZIP.
export function partesDaRevisao(entries: Entry[], curso: string, aula: number) {
  if (entries.some((e) => e.curso === curso))
    return entries.filter((e) => e.curso === curso && e.c.aula === aula)
  return separarAulas(curso, entries)[aula - 1] ?? []
}

if (import.meta.main) {
  const [slug, numero] = process.argv.slice(2)
  if (!slug) throw Error('Informe o curso da Cena Viva e, se quiser, o número da aula')
  const aulas = separarAulas(slug, refresh())
  if (numero && !aulas[Number(numero) - 1]) throw Error('Aula inexistente')
  for (const [i, partes] of aulas.entries()) {
    if (numero && i + 1 !== Number(numero)) continue
    const entrega = await assemble(partes, partes[0]!)
    console.log(entrega.pasta)
  }
}
