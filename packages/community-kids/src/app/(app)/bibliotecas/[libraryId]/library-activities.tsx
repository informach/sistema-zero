'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  libraryItemsPageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { type ReactNode, useCallback, useEffect, useMemo } from 'react'
import { adiantar } from '@/components/kids/bibliotecas/adiantado'
import { useAvaliacoes } from '@/components/kids/bibliotecas/avaliacoes'
import { BibliotecaSemMapa } from '@/components/kids/bibliotecas/biblioteca-sem-mapa'
import { MapaDaVila } from '@/components/kids/bibliotecas/mapa-da-vila'
import type { PropsDoMapaDasBibliotecas } from '@/components/kids/bibliotecas/mapa-das-bibliotecas'
import { MapaDasFinancas } from '@/components/kids/bibliotecas/mapa-das-financas'
import { MapaDasMissoes } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { ordemDosJogos } from '@/components/kids/computacao/catalogo'
import { MapaComputacao } from '@/components/kids/computacao/mapa'
import { financeLibrary, financeSize } from '@/components/kids/construtor/financeira-progress'
import { ConstructorMap } from '@/components/kids/construtor/matematica/mapa'
import {
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '@/components/kids/construtor/matematica/tentativas'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { enderecoDaAtividade, origemDoMapa } from '@/components/kids/explorador/volta-ao-mapa'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

const activityKey = (item: { activityId: string }) => item.activityId
export function LibraryActivities({
  libraryId,
  subjectKey,
  comAvaliacoes = false,
  jogo = null,
  trilhaId,
  final,
  semMapa,
}: {
  libraryId: string
  subjectKey: string
  /** Procurar os simulados: o botão fica embaixo do mapa ou, sem mapa, ao lado do título. */
  comAvaliacoes?: boolean
  /** O mapa abre direto neste jogo (`?jogo=NN`, o Treinar do simulado): Matemática do Construtor em diante, Educação financeira e Computação. */
  jogo?: number | null
  /** O mapa aberto por dentro de uma trilha: a saída é a trilha e cada jogo volta para o mapa. */
  trilhaId?: string
  /** A prova que vem depois desta etapa na trilha. */
  final?: PropsDoMapaDasBibliotecas['final']
  /** O que mostrar se a biblioteca não abrir mapa nenhum; sem isto, a lista das atividades. */
  semMapa?: ReactNode
}) {
  const origem = trilhaId ? origemDoMapa(trilhaId) : undefined
  const saida = trilhaId
    ? { href: `/trilhas/${trilhaId}`, label: 'Voltar para a trilha' }
    : { href: '/bibliotecas', label: 'Voltar para as bibliotecas' }
  const avaliacoes = useAvaliacoes(libraryId, comAvaliacoes)
  const daBiblioteca = { libraryId, voltar: saida, final, avaliacoes }
  // Antes do acervo, para os três pedidos saírem juntos.
  useEffect(() => adiantar(libraryId), [libraryId])
  const load = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const response = await fetch(
        `/api/bibliotecas/acervo/${libraryId}?${libraryItemsPageQuery(cursor)}`,
        { cache: 'no-store', signal },
      )
      if (!response.ok) throw new Error('Não deu para abrir a biblioteca agora.')
      return ActivityCataloguePageSchema.parse(await response.json())
    },
    [libraryId],
  )
  const catalog = useCataloguePage<ActivityCataloguePage['items'][number]>(
    `${subjectKey}:${libraryId}`,
    load,
    activityKey,
  )
  const items = catalog.page?.items
  // Os mapas especializados só abrem quando o catálogo completo corresponde ao roteiro.
  const trilha = useMemo(() => (items ? faiscaTrilhaDaBiblioteca(items) : null), [items])
  const computacao = useMemo(() => (items ? ordemDosJogos(items) : null), [items])
  const vila = items && vilaTier(items)
  const construtor = items && possibleConstructorLibrary(items)
  const finance = items && financeLibrary(items)
  // O acervo vem de 20 em 20: a trilha de Matemática do Explorador tem 32 paradas.
  const pending =
    (!!finance || !!vila || construtor || !!trilha) && catalog.page?.hasMore && !catalog.error
  useEffect(() => {
    if (pending && !catalog.loading) void catalog.more()
  }, [pending, catalog])
  if (computacao && !catalog.page?.hasMore)
    return <MapaComputacao {...daBiblioteca} items={computacao} subject={subjectKey} jogo={jogo} />
  if (pending) return <EsperaDaFaixa ferramenta="mapa" />
  if (
    finance &&
    items &&
    !catalog.page?.hasMore &&
    items.length === financeSize(finance) &&
    new Set(items.map((i) => i.title)).size === items.length
  )
    return (
      <MapaDasFinancas
        key={subjectKey + libraryId}
        {...daBiblioteca}
        tier={finance}
        subjectKey={subjectKey}
        items={items}
        jogo={jogo}
        origin={origem}
      />
    )
  if (items && !catalog.page?.hasMore && isConstructorLibrary(items))
    return (
      <ConstructorMap
        {...daBiblioteca}
        subject={subjectKey}
        items={items}
        jogo={jogo}
        origin={origem}
      />
    )
  if (
    vila &&
    items &&
    !catalog.page?.hasMore &&
    items.length === 44 &&
    new Set(items.map((i) => i.title)).size === 44
  )
    return <MapaDaVila {...daBiblioteca} tier={vila} items={items} jogo={jogo} origin={origem} />
  if (trilha && !catalog.page?.hasMore)
    return (
      <MapaDasMissoes
        {...daBiblioteca}
        paradas={trilha}
        href={(item) => enderecoDaAtividade(libraryId, item, origem)}
      />
    )
  if (semMapa && items) return semMapa
  return (
    <BibliotecaSemMapa
      libraryId={libraryId}
      acervo={catalog}
      voltar={saida}
      avaliacoes={avaliacoes}
    />
  )
}
