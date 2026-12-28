'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
} from '@sistemazero/core/activity-attempts/card'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import { oQueJaFez, pedir } from './adiantado'
import type { ParadaDoJogo } from './dados'
import { useEdicaoDoMapa } from './edicao-do-mapa'

/** Uma missão que abre pelo endereço dela (Matemática até o Explorador e Educação financeira). */
export interface Missao {
  activityId: string
  revisionId?: string
  title: string
  done?: boolean
}
type Andamento = Pick<ParadaDoJogo, 'estrelas' | 'rodada'>

const FEITA = new Set<string>(['completed', 'closed_pending_validation'])
const ABERTA = new Set<string>(['created', 'in_progress', 'paused', 'ready_for_review'])

/** Três rodadas e, em algumas, o desafio final. */
const ETAPAS_DE_UM_JOGO = 4

/**
 * As estrelas e a rodada aberta de uma tentativa em andamento: cada etapa pronta é uma estrela. Quem
 * tem muitas etapas (uma prova) ganha uma estrela a cada terço.
 */
export function andamentoDaTentativa(
  view: Pick<ActivityPlayerView, 'content' | 'steps' | 'interactions'>,
): Andamento {
  const prontas = view.content.steps.map(({ id }) =>
    view.steps.some((passo) => passo.stepId === id && passo.done),
  )
  const mexida = [...(view.interactions ?? [])]
    .filter((i) => i.state)
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt))
    .map((i) => view.content.steps.findIndex((passo) => passo.id === i.stepId))
    .find((i) => i >= 0 && !prontas[i])
  const falta = prontas.indexOf(false)
  const rodada = mexida ?? falta
  return {
    estrelas:
      prontas.length > ETAPAS_DE_UM_JOGO
        ? Math.floor((prontas.filter(Boolean).length * 3) / prontas.length)
        : Math.min(3, prontas.filter(Boolean).length),
    rodada: rodada < 0 ? null : rodada + 1,
  }
}

/** As tentativas desta biblioteca, sem as que são de uma turma. */
export async function tentativas(
  libraryId: string,
  sinal: AbortSignal,
  onde: keyof typeof oQueJaFez = 'tentativas',
) {
  const resposta = await pedir(oQueJaFez[onde](libraryId), {
    cache: 'no-store',
    signal: sinal,
  })
  if (!resposta.ok) throw new Error('Leitura indisponível.')
  return ActivityAttemptCardSchema.array()
    .parse(await resposta.json())
    .filter((a) => a.libraryId === libraryId && !a.sharedSessionId)
}

export interface EstrelasDaBiblioteca {
  jogos: readonly ParadaDoJogo[]
  /** O último jogo aberto, a partir de 1. */
  ultimo: number | null
  /** A última partida da biblioteca foi num destes jogos (e não num dos que rodam no quadro). */
  recente?: boolean
}

export const semNada = (
  missoes: readonly Missao[],
  estrelas: number | null,
): EstrelasDaBiblioteca => ({
  jogos: missoes.map(({ title }) => ({ nome: activityLearnerTitle(title), estrelas })),
  ultimo: null,
})

/**
 * As estrelas de cada missão, na ordem do catálogo. `mesma` diz se a tentativa é desta edição: as
 * antigas continuam no histórico, sem dar estrela na edição nova. Uma tentativa que não veio fica
 * sem estrelas (`null`), e as outras continuam.
 */
export async function lerEstrelas(
  libraryId: string,
  missoes: readonly Missao[],
  sinal: AbortSignal,
  mesma?: (tentativa: ActivityAttemptCard, missao: Missao) => boolean,
  onde?: keyof typeof oQueJaFez,
): Promise<EstrelasDaBiblioteca> {
  return estrelasDosCartoes(await tentativas(libraryId, sinal, onde), missoes, sinal, mesma)
}

/** As mesmas estrelas, para quem já leu as tentativas da biblioteca. */
export async function estrelasDosCartoes(
  cartoes: readonly ActivityAttemptCard[],
  missoes: readonly Missao[],
  sinal: AbortSignal,
  mesma: (tentativa: ActivityAttemptCard, missao: Missao) => boolean = () => true,
): Promise<EstrelasDaBiblioteca> {
  let ultimo: number | null = null
  let quando = 0
  const jogos = await Promise.all(
    missoes.map(async (missao, i): Promise<ParadaDoJogo> => {
      const minhas = cartoes
        .filter((t) => t.activityId === missao.activityId && mesma(t, missao))
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      const recente = minhas[0] ? Date.parse(minhas[0].updatedAt) : 0
      if (recente > quando) {
        quando = recente
        ultimo = i + 1
      }
      const nome = activityLearnerTitle(missao.title)
      if (missao.done || minhas.some((t) => FEITA.has(t.state))) return { nome, estrelas: 3 }
      const aberta = minhas.find((t) => ABERTA.has(t.state))
      if (!aberta) return { nome, estrelas: 0 }
      const resposta = await sessionFetch(`/api/bibliotecas/tentativas/${aberta.attemptId}`, {
        cache: 'no-store',
        signal: sinal,
      }).catch(() => null)
      if (!resposta?.ok) return { nome, estrelas: null }
      return { nome, ...andamentoDaTentativa((await resposta.json()) as ActivityPlayerView) }
    }),
  )
  return { jogos, ultimo, recente: cartoes.every((t) => Date.parse(t.updatedAt) <= quando) }
}

/** `null` enquanto não chegam. Se não vierem, o mapa abre sem as estrelas, e nunca zerado. */
export function useEstrelas(
  /** `null` não busca nada: o mapa não tem estas missões. */
  libraryId: string | null,
  missoes: readonly Missao[],
  mesma?: (tentativa: ActivityAttemptCard, missao: Missao) => boolean,
  onde?: keyof typeof oQueJaFez,
): EstrelasDaBiblioteca | null {
  const [estrelas, setEstrelas] = useState<EstrelasDaBiblioteca | null>(null)
  const edicao = useEdicaoDoMapa(missoes)
  // biome-ignore lint/correctness/useExhaustiveDependencies: edicao representa os campos de missoes usados pela leitura, na mesma ordem.
  useEffect(() => {
    if (!libraryId) return
    const pedido = new AbortController()
    void lerEstrelas(libraryId, missoes, pedido.signal, mesma, onde)
      .catch(() => semNada(missoes, null))
      .then((lidas) => {
        if (!pedido.signal.aborted) setEstrelas(lidas)
      })
    return () => pedido.abort()
  }, [libraryId, edicao, mesma, onde])
  return estrelas
}
