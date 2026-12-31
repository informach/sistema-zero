'use client'
import {
  LIBRARY_LEVELS,
  relatedLearnerLibraries,
} from '@sistemazero/core/activity-library/learner-names'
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
const Resposta = z.strictObject({
  niveis: z.array(z.strictObject({ id: z.enum(LIBRARY_LEVELS), libraryId: z.uuid() })).max(3),
  final: z.strictObject({ libraryId: z.uuid(), revisao: z.boolean() }).nullable(),
})

function paraMapa({ niveis, final }: z.infer<typeof Resposta>): Vizinhas {
  return {
    niveis: niveis.map(({ id, libraryId }) => ({
      id,
      nome: NOME_DO_NIVEL[id],
      href: `/bibliotecas/${libraryId}`,
    })),
    final: final
      ? {
          nome: final.revisao ? 'Revisão final' : 'Simulado final',
          href: `/bibliotecas/${final.libraryId}`,
        }
      : null,
  }
}
export function vizinhasDaBiblioteca(bibliotecas: readonly Biblioteca[], libraryId: string) {
  return paraMapa(relatedLearnerLibraries(bibliotecas, libraryId))
}

/** Só os atalhos deste mapa. A falha opcional não impede jogar. */
export function useVizinhas(libraryId: string | null): Vizinhas {
  const [lidas, guardar] = useState<{ libraryId: string; dados: Vizinhas } | null>(null)
  useEffect(() => {
    if (!libraryId) return
    const pedido = new AbortController()
    // Os atalhos exigem uma decisão auditada por nível. Ao passar rapidamente
    // por um mapa, cancelar antes de consultar o catálogo opcional.
    const consultar = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', consultar)
      void sessionFetch(`/api/bibliotecas/vizinhas/${libraryId}`, {
        cache: 'no-store',
        signal: pedido.signal,
      })
        .then(async (resposta) => {
          if (!resposta.ok) return
          const dados = paraMapa(Resposta.parse(await resposta.json()))
          if (!pedido.signal.aborted) guardar({ libraryId, dados })
        })
        .catch(() => undefined)
    }
    // Uma aba aberta em segundo plano não precisa auditar os outros níveis.
    const inicio = setTimeout(() => {
      if (document.hidden) document.addEventListener('visibilitychange', consultar)
      else consultar()
    }, 350)
    return () => {
      clearTimeout(inicio)
      document.removeEventListener('visibilitychange', consultar)
      pedido.abort()
    }
  }, [libraryId])
  return lidas?.libraryId === libraryId ? lidas.dados : NENHUMA
}
