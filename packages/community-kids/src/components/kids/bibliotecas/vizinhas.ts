'use client'

import {
  type ActivityCatalogueCursor,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { LIBRARY_LEVELS } from '@sistemazero/core/activity-library/learner-names'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { NOME_DO_NIVEL } from './dados'
import type { NivelDoMapa } from './mapas'

export interface NivelAberto {
  id: NivelDoMapa
  nome: string
  href: string
}

/** O que a pessoa tem em volta desta biblioteca: os outros níveis e a prova do fim. */
export interface Vizinhas {
  niveis: readonly NivelAberto[]
  final: { nome: string; href: string } | null
}
type Biblioteca = { libraryId: string; slug?: string }

const NENHUMA: Vizinhas = { niveis: [], final: null }
/** A pessoa tem poucas bibliotecas; o teto só evita um laço sem fim. */
const PAGINAS = 5
const daBiblioteca = (libraryId: string) => `/bibliotecas/${libraryId}`

/** Quem é irmã de quem está escrito no endereço fixo: `matematica-construtor-basico`. */
export function vizinhasDaBiblioteca(
  bibliotecas: readonly Biblioteca[],
  libraryId: string,
): Vizinhas {
  const atual = bibliotecas.find((b) => b.libraryId === libraryId)
  const [, familia, materia, faixa] =
    /^(([a-z-]+)-([a-z]+))-(?:basico|intermediario|avancado)$/.exec(atual?.slug ?? '') ?? []
  if (!familia) return NENHUMA
  const comSlug = (slug: string) => bibliotecas.find((b) => b.slug === slug)
  const niveis = LIBRARY_LEVELS.flatMap((id) => {
    const irma = comSlug(`${familia}-${id}`)
    return irma ? [{ id, nome: NOME_DO_NIVEL[id], href: daBiblioteca(irma.libraryId) }] : []
  })
  const prova =
    materia === 'computacao'
      ? comSlug(`${familia}-simulado-final`)
      : materia === 'educacao-financeira'
        ? comSlug(`${familia}-avaliacao`)
        : bibliotecas.find((b) => b.slug?.startsWith('avaliacao-') && b.slug.endsWith(`-${faixa}`))
  return {
    niveis: niveis.length > 1 ? niveis : [],
    final: prova
      ? {
          nome: materia === 'educacao-financeira' ? 'Revisão final' : 'Simulado final',
          href: daBiblioteca(prova.libraryId),
        }
      : null,
  }
}

const PaginaSchema = z.object({ libraries: LearnerLibraryPageSchema })

/** Enquanto não vem, ou se não vier, o mapa abre sem a troca de nível e sem a última ilha. */
export function useVizinhas(libraryId: string): Vizinhas {
  const [vizinhas, setVizinhas] = useState(NENHUMA)
  useEffect(() => {
    const pedido = new AbortController()
    void (async () => {
      const todas: Biblioteca[] = []
      let cursor: ActivityCatalogueCursor | null = null
      for (let i = 0; i < PAGINAS; i++) {
        const resposta = await sessionFetch(
          `/api/bibliotecas${cursor ? `?${cataloguePageQuery(cursor)}` : ''}`,
          { cache: 'no-store', signal: pedido.signal },
        )
        if (!resposta.ok) break
        const { libraries } = PaginaSchema.parse(await resposta.json())
        todas.push(...libraries.items)
        cursor = libraries.nextCursor
        if (!cursor) break
      }
      if (!pedido.signal.aborted) setVizinhas(vizinhasDaBiblioteca(todas, libraryId))
    })().catch(() => undefined)
    return () => pedido.abort()
  }, [libraryId])
  return vizinhas
}
