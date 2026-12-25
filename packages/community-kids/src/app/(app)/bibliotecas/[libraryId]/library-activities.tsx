'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { ActivityAssessmentList } from '@sistemazero/member-shell/components/activity-library/activity-assessment-list'
import {
  libraryItemsPageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Button } from '@sistemazero/ui/button'
import { Puzzle } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useMemo } from 'react'
import type { PropsDoMapaDasBibliotecas } from '@/components/kids/bibliotecas/mapa-das-bibliotecas'
import { MapaDasMissoes } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { ordemDosJogos } from '@/components/kids/computacao/catalogo'
import { MapaComputacao } from '@/components/kids/computacao/mapa'
import { FinanceMap } from '@/components/kids/construtor/financeira'
import { financeLibrary, financeSize } from '@/components/kids/construtor/financeira-progress'
import { ConstructorMap } from '@/components/kids/construtor/matematica/mapa'
import {
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '@/components/kids/construtor/matematica/tentativas'
import { VilaMap } from '@/components/kids/explorador/vila'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { origemDoMapa } from '@/components/kids/explorador/volta-ao-mapa'
import {
  FAISCA_ATIVIDADES_ABRINDO,
  FAISCA_ATIVIDADES_NAO_VIERAM,
  FaiscaPedacoNaoVeio,
  FaiscaVazio,
  FaiscaVerMais,
} from '@/components/kids/faisca/faisca-estados'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { useFaixaVisual } from '@/components/kids/moldura/faixa'
import { NaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { PedagogicalDifficultyBadges } from '@/components/kids/pedagogical-difficulty-badges'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

const activityKey = (item: { activityId: string }) => item.activityId
const activityHref =
  (libraryId: string, origem?: string) => (item: { activityId: string; revisionId: string }) =>
    `/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${libraryId}${origem ? `&de=${origem}` : ''}`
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
  /** Mostrar os diagnósticos e simulados: um botão embaixo do mapa ou, na lista, antes dela. */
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
  const voltar = saida.href
  const avaliacoes = comAvaliacoes ? (
    <ActivityAssessmentList libraryId={libraryId} subjectKey={subjectKey} />
  ) : null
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
    return (
      <>
        <MapaComputacao
          items={computacao}
          library={libraryId}
          subject={subjectKey}
          jogo={jogo}
          voltar={voltar}
        />
        {avaliacoes}
      </>
    )
  if (pending) return <EsperaDaFaixa ferramenta="mapa" />
  if (
    finance &&
    items &&
    !catalog.page?.hasMore &&
    items.length === financeSize(finance) &&
    new Set(items.map((i) => i.title)).size === items.length
  )
    return (
      <FinanceMap
        subjectKey={subjectKey}
        key={subjectKey + libraryId}
        library={libraryId}
        items={items}
        extra={avaliacoes}
        jogo={jogo}
        voltar={trilhaId ? voltar : undefined}
        origin={origem}
      />
    )
  if (items && !catalog.page?.hasMore && isConstructorLibrary(items))
    return (
      <ConstructorMap
        library={libraryId}
        subject={subjectKey}
        items={items}
        voltar={voltar}
        extra={avaliacoes}
        jogo={jogo}
        naTrilha={!!trilhaId}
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
    return (
      <VilaMap
        tier={vila}
        library={libraryId}
        items={items}
        extra={avaliacoes}
        jogo={jogo}
        voltar={trilhaId ? voltar : undefined}
        origin={origem}
      />
    )
  if (trilha && !catalog.page?.hasMore)
    return (
      <MapaDasMissoes
        paradas={trilha}
        libraryId={libraryId}
        href={activityHref(libraryId, origem)}
        voltar={saida}
        final={final}
        comAvaliacoes={comAvaliacoes}
      />
    )
  if (semMapa && items) return semMapa
  return (
    <>
      <KidsBand tone="creme">
        <AltoDaPagina
          titulo="Atividades"
          frase="Cada atividade tem construir, testar, jogar e contar como foi."
          fala={['Atividades', 'Cada atividade tem construir, testar, jogar e contar como foi.']}
          voltar={{ href: '/bibliotecas', label: 'Voltar para as bibliotecas' }}
        />
      </KidsBand>
      <KidsBand tone="ceu">
        {avaliacoes}
        <Lista catalog={catalog} libraryId={libraryId} />
      </KidsBand>
    </>
  )
}

function Lista({
  catalog,
  libraryId,
}: {
  catalog: ReturnType<typeof useCataloguePage<ActivityCataloguePage['items'][number]>>
  libraryId: string
}) {
  const faisca = useFaixaVisual() === 'faisca'
  if (catalog.error && !catalog.page)
    return (
      <NaoAbriu
        titulo="A biblioteca não veio agora"
        frase="Suas estrelas estão guardadas."
        saida="aprender"
        tentarDeNovo={() => void catalog.reload()}
      />
    )
  if (!catalog.page) return <EsperaDaFaixa ferramenta="mapa" frase={FAISCA_ATIVIDADES_ABRINDO} />
  return (
    <div className="flex flex-col gap-4">
      {catalog.page.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.page.items.map((item) => (
            <li key={item.activityId}>
              <Link
                prefetch={false}
                href={activityHref(libraryId)(item)}
                className="kids-carta flex min-h-11 flex-col gap-1 p-4"
              >
                <PedagogicalDifficultyBadges
                  classifications={item.pedagogicalClassifications}
                  ageBand={item.ageBand}
                />
                <span className="font-semibold">{activityLearnerTitle(item.title)}</span>
                <span className="text-sm">Ver a atividade</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : catalog.page.hasMore ? (
        faisca ? null : (
          <p role="status">Ainda há atividades para conferir.</p>
        )
      ) : faisca ? (
        <FaiscaVazio frase="Ainda não tem atividade aqui." adulto />
      ) : (
        <KidsEmptyState
          icon={Puzzle}
          title="Nenhuma atividade publicada ainda"
          description="Volte depois: a biblioteca recebe atividades novas."
          tone="pausa"
        />
      )}
      {catalog.error ? (
        faisca ? (
          <FaiscaPedacoNaoVeio
            titulo={FAISCA_ATIVIDADES_NAO_VIERAM}
            tentarDeNovo={() => void catalog.more()}
            ouvir
          />
        ) : (
          <p role="alert">{catalog.error}</p>
        )
      ) : null}
      {catalog.page.hasMore ? (
        faisca ? (
          <FaiscaVerMais carregando={catalog.loading} onClick={() => void catalog.more()} />
        ) : (
          <Button disabled={catalog.loading} onClick={() => void catalog.more()}>
            Ver mais atividades
          </Button>
        )
      ) : null}
    </div>
  )
}
