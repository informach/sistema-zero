'use client'

import {
  type ActivityAttemptCard,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import type { FaiscaGameMechanic } from '@sistemazero/core/activity-games'
import { nomeDoLaboratorio } from '@sistemazero/core/activity-library/activity-title'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import {
  type FaiscaParada,
  faiscaParadaDoJogo,
  faiscaTrilhaDaBiblioteca,
} from '@/lib/faisca-biblioteca'
import { jogosDoAno, NIVEIS_COM_JOGOS_DO_ANO } from '../construtor/matematica/jogos-do-ano'
import { ordemDaPratica } from './catalogo-praticas'
import { tentativas } from './estrelas'
import { separarLaboratorios } from './etapa-com-mapa'

const FEITA = new Set<string>(['completed', 'closed_pending_validation'])
/** Os jogos que o Baú da Faísca espera: dois em cada uma das oito paradas. */
const ANTES_DO_BAU = 16

/** O acervo inteiro da biblioteca, página a página. */
async function acervoInteiro(libraryId: string, sinal: AbortSignal) {
  const itens: ActivityCataloguePage['items'] = []
  let cursor: ActivityCatalogueCursor | null = null
  do {
    const resposta = await sessionFetch(
      `/api/bibliotecas/acervo/${encodeURIComponent(libraryId)}?${libraryItemsPageQuery(cursor)}`,
      { cache: 'no-store', signal: sinal },
    )
    if (!resposta.ok) return []
    const pagina: ActivityCataloguePage = ActivityCataloguePageSchema.parse(await resposta.json())
    itens.push(...pagina.items)
    // Uma página vazia não avança: para em vez de repetir o pedido.
    cursor = pagina.items.length ? pagina.nextCursor : null
  } while (cursor)
  return itens
}

/** As paradas da trilha; no Construtor, só os jogos do ano (os do quadro abrem pelo mapa). */
export function paradasDaBiblioteca(
  itens: readonly FaiscaParada['item'][],
): readonly FaiscaParada[] {
  const daTrilha = faiscaTrilhaDaBiblioteca(itens)
  if (daTrilha) return daTrilha
  for (const nivel of NIVEIS_COM_JOGOS_DO_ANO) {
    const doAno = faiscaTrilhaDaBiblioteca(jogosDoAno(nivel, itens))
    if (doAno) return doAno
  }
  return []
}

export type ProximaParada =
  | { nome: string; item: FaiscaParada['item'] }
  /** Era a última, e o caminho todo está pronto. */
  | 'fim'
  /** A parada seguinte ainda não abre (o baú): o caminho passa pelo mapa. */
  | 'mapa'

/** O Baú da Faísca, que é sempre a última parada do mapa. */
const bauDe = (paradas: readonly FaiscaParada[]) =>
  paradas.find(
    ({ desafio, level, perfil }) => desafio && perfil === 'faisca' && level.startsWith('financas-'),
  )

/**
 * A parada depois desta no caminho do mapa. As missões do computador vêm depois dos jogos, e o baú
 * da Faísca vem depois delas.
 */
export function paradaDepois(
  paradas: readonly FaiscaParada[],
  cartoes: readonly Pick<ActivityAttemptCard, 'activityId' | 'state' | 'sharedSessionId'>[],
  { titulo, mecanica }: { titulo: string; mecanica: FaiscaGameMechanic },
  missoes: readonly FaiscaParada['item'][] = [],
): ProximaParada | null {
  const prontas = new Set(
    cartoes.filter((c) => !c.sharedSessionId && FEITA.has(c.state)).map((c) => c.activityId),
  )
  const feitas = paradas.filter(
    ({ title, item }) => title === titulo || item.done || prontas.has(item.activityId),
  ).length
  const bau = bauDe(paradas)
  const abrir = (parada: FaiscaParada): ProximaParada =>
    parada === bau && paradas.length > ANTES_DO_BAU && feitas < ANTES_DO_BAU
      ? 'mapa'
      : { nome: parada.title, item: parada.item }
  const missao = (i: number): ProximaParada | null => {
    const item = missoes[i]
    return item ? { nome: item.title, item } : null
  }
  if (nomeDoLaboratorio(titulo))
    return (
      missao(missoes.findIndex(({ title }) => title === titulo) + 1) ?? (bau ? abrir(bau) : 'mapa')
    )
  const atual = faiscaParadaDoJogo(titulo, mecanica)
  if (!atual || !paradas.length) return null
  const proxima = paradas.find(({ number }) => number === atual.stop.number + 1)
  if (proxima && proxima !== bau) return abrir(proxima)
  if (!proxima && bau) return feitas === paradas.length ? 'fim' : 'mapa'
  return missao(0) ?? (proxima ? abrir(proxima) : 'fim')
}

/** Digitação e Oficina de Ideias: as três paradas do nível, na ordem do mapa. */
export function praticaDepois(
  itens: readonly FaiscaParada['item'][],
  cartoes: readonly Pick<ActivityAttemptCard, 'activityId' | 'state' | 'sharedSessionId'>[],
  titulo: string,
): ProximaParada | null {
  const paradas = ordemDaPratica(itens)?.items
  const atual = paradas?.findIndex(({ title }) => title === titulo) ?? -1
  if (!paradas || atual < 0) return null
  const proxima = paradas[atual + 1]
  if (proxima) return { nome: proxima.title, item: proxima }
  const prontas = new Set(
    cartoes.filter((c) => !c.sharedSessionId && FEITA.has(c.state)).map((c) => c.activityId),
  )
  return paradas.every((p) => p.title === titulo || p.done || prontas.has(p.activityId))
    ? 'fim'
    : 'mapa'
}

/** `null` enquanto não vem; se não vier, o fim do jogo leva ao mapa. */
export function useProximaParada(
  libraryId: string,
  titulo: string,
  mecanica: FaiscaGameMechanic,
): ProximaParada | null {
  const [proxima, setProxima] = useState<ProximaParada | null>(null)
  useEffect(() => {
    const pedido = new AbortController()
    void Promise.all([
      acervoInteiro(libraryId, pedido.signal),
      tentativas(libraryId, pedido.signal).catch(() => []),
    ])
      .then(([itens, cartoes]) => {
        const pratica = praticaDepois(itens, cartoes, titulo)
        if (pratica) return pratica
        const { paradas, laboratorios } = separarLaboratorios(itens)
        return paradaDepois(
          paradasDaBiblioteca(paradas),
          cartoes,
          { titulo, mecanica },
          laboratorios.map(({ atividade }) => atividade),
        )
      })
      .catch(() => null)
      .then((achada) => {
        if (!pedido.signal.aborted) setProxima(achada ?? 'mapa')
      })
    return () => pedido.abort()
  }, [libraryId, titulo, mecanica])
  return proxima
}
