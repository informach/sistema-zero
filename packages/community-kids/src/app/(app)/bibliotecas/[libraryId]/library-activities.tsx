'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts/catalogue-page'
import { carregarEdicao } from '@sistemazero/core/activity-games/edicoes-financas'
import { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { pageSessionId } from '@sistemazero/member-shell/lib/session-fetch'
import dynamic from 'next/dynamic'
import { type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { adiantar, lerAcervo, lerMapa } from '@/components/kids/bibliotecas/adiantado'
import { verificarAvaliacoes } from '@/components/kids/bibliotecas/avaliacoes'
import { BibliotecaSemMapa } from '@/components/kids/bibliotecas/biblioteca-sem-mapa'
import { ordemDaDigitacao } from '@/components/kids/bibliotecas/catalogo-digitacao'
import {
  consumirDocumento,
  type MapaInicial,
} from '@/components/kids/bibliotecas/documento-inicial'
import type { DesenhoDaEtapa } from '@/components/kids/bibliotecas/etapa-com-mapa'
import { separarLaboratorios } from '@/components/kids/bibliotecas/etapa-com-mapa'
import { Laboratorios } from '@/components/kids/bibliotecas/ilha-do-laboratorio'
import type { PropsDoMapaDasBibliotecas } from '@/components/kids/bibliotecas/mapa-das-bibliotecas'
import { MapaDasMissoes, MapaDigitacao } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { prepararMapa } from '@/components/kids/bibliotecas/preparar-mapa'
import { ordemDosJogos } from '@/components/kids/computacao/catalogo'
import { financeLibrary, financeSize } from '@/components/kids/construtor/financeira-progress'

import {
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '@/components/kids/construtor/matematica/niveis'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { enderecoDaAtividade, origemDoMapa } from '@/components/kids/explorador/volta-ao-mapa'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

const MapaDaVila = dynamic(
  () => import('@/components/kids/bibliotecas/mapa-da-vila').then((m) => m.MapaDaVila),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

const MapaDasFinancas = dynamic(
  () => import('@/components/kids/bibliotecas/mapa-das-financas').then((m) => m.MapaDasFinancas),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

// O Next precisa ver o import aqui para antecipar o JS no HTML da etapa.
const MapaComputacao = dynamic(
  () => import('@/components/kids/computacao/mapa').then((m) => m.MapaComputacao),
  {
    loading: () => <EsperaDaFaixa ferramenta="mapa" />,
  },
)

const ConstructorMap = dynamic(
  () => import('@/components/kids/construtor/matematica/mapa').then((m) => m.ConstructorMap),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

const activityKey = (item: { activityId: string }) => item.activityId
export function LibraryActivities({
  libraryId,
  subjectKey,
  comAvaliacoes = false,
  primeiraLeitura,
  desenho,
  jogo = null,
  trilhaId,
  niveisDaTrilha,
  final,
  semMapa,
}: {
  libraryId: string
  subjectKey: string
  /** Procurar os simulados: o botão fica embaixo do mapa ou, sem mapa, ao lado do título. */
  comAvaliacoes?: boolean
  primeiraLeitura?: MapaInicial
  desenho?: DesenhoDaEtapa
  /** O mapa abre direto neste jogo (`?jogo=NN`, o Treinar do simulado): Matemática do Construtor em diante, Educação financeira e Computação. */
  jogo?: number | null
  /** O mapa aberto por dentro de uma trilha: a saída é a trilha e cada jogo volta para o mapa. */
  trilhaId?: string
  niveisDaTrilha?: PropsDoMapaDasBibliotecas['niveis']
  /** A prova que vem depois desta etapa na trilha. */
  final?: PropsDoMapaDasBibliotecas['final']
  /** O que mostrar se a biblioteca não abrir mapa nenhum; sem isto, a lista das atividades. */
  semMapa?: ReactNode
}) {
  // No acesso direto, deixar o JavaScript inicial carregar antes dos arquivos do jogo.
  // Depois da montagem, a arte e os recursos vêm em paralelo com a conferência do acervo.
  useEffect(() => {
    if (desenho) prepararMapa(desenho)
  }, [desenho])
  const entry = useLearningEntry()
  const origem = trilhaId ? origemDoMapa(trilhaId) : undefined
  const saida = trilhaId
    ? { href: `/trilhas/${trilhaId}`, label: 'Voltar para a trilha' }
    : { href: '/bibliotecas', label: 'Voltar para as bibliotecas' }
  const [comProvas, setComProvas] = useState<string | null>(null)
  const avaliacoes =
    comAvaliacoes && comProvas === libraryId ? `/bibliotecas/${libraryId}/avaliacoes` : null
  const daBiblioteca = { libraryId, voltar: saida, final, avaliacoes }
  // Recolher as duas leituras antes de useCataloguePage. A paginação troca o sinal
  // do acervo, mas não deve interromper o histórico enquanto o mapa está aberto.
  // Uma hidratação lenta pode vencer o documento. Mesmo no link avulso,
  // renovar catálogo e progresso juntos, sem reaproveitar a leitura vencida.
  const combinar = !!primeiraLeitura || (!!trilhaId && !!desenho)
  const primeira = useRef<Promise<Response> | undefined>(undefined)
  useEffect(() => {
    const saida = new AbortController()
    const documento = consumirDocumento(
      primeiraLeitura,
      libraryId,
      subjectKey,
      pageSessionId(),
      performance.now(),
    )
    const clique = trilhaId ? entry?.library(libraryId, subjectKey, saida.signal) : undefined
    const mapa =
      !clique && combinar ? lerMapa(libraryId, saida.signal, documento, comAvaliacoes) : undefined
    const inicial = clique ?? mapa
    if (comAvaliacoes) {
      void verificarAvaliacoes(libraryId, saida.signal, mapa?.simulados())
        .then((tem) => {
          if (!saida.signal.aborted) setComProvas(tem ? libraryId : null)
        })
        .catch(() => undefined)
    }
    inicial?.data.catch(() => undefined)
    primeira.current = inicial?.data
    const liberar = adiantar(libraryId, inicial?.history)
    return () => {
      primeira.current = undefined
      liberar()
      saida.abort()
    }
  }, [comAvaliacoes, combinar, entry, libraryId, primeiraLeitura, subjectKey, trilhaId])
  const load = useCallback(
    async (cursor: ActivityCatalogueCursor | null, signal: AbortSignal) => {
      const inicial = !cursor ? primeira.current : undefined
      primeira.current = undefined
      const response = await (inicial ?? lerAcervo(libraryId, cursor, signal))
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
  const all = catalog.page?.items
  const { items, labs } = useMemo(() => {
    if (!all) return { items: undefined, labs: [] }
    const { paradas, laboratorios } = separarLaboratorios(all)
    const labs = laboratorios.map(({ nome, atividade }) => ({
      title: nome,
      activityId: atividade.activityId,
      revisionId: atividade.revisionId,
      href: enderecoDaAtividade(libraryId, atividade, origem),
    }))
    return { items: paradas, labs }
  }, [all, libraryId, origem])
  const map = (node: ReactNode) => (
    <Laboratorios.Provider value={labs}>{node}</Laboratorios.Provider>
  )
  // Os mapas especializados só abrem quando o catálogo completo corresponde ao roteiro.
  const trilha = useMemo(() => (items ? faiscaTrilhaDaBiblioteca(items) : null), [items])
  const digitacao = useMemo(() => (all ? ordemDaDigitacao(all) : null), [all])
  const computacao = useMemo(() => (items ? ordemDosJogos(items) : null), [items])
  const vila = items && vilaTier(items)
  const construtor = items && possibleConstructorLibrary(items)
  const finance = items && financeLibrary(items)
  // Inicie também o conteúdo da edição reconhecida enquanto o mapa carrega.
  // A leitura no mapa usa a mesma promessa e trata a falha.
  useEffect(() => {
    if (finance && items?.length === financeSize(finance) && !catalog.page?.hasMore)
      void carregarEdicao(finance).catch(() => undefined)
  }, [finance, items?.length, catalog.page?.hasMore])
  // Mapas maiores que uma página precisam do catálogo completo.
  const pending =
    (!!finance || !!vila || construtor || !!trilha || !!labs.length || !!computacao) &&
    catalog.page?.hasMore &&
    !catalog.error
  useEffect(() => {
    if (pending && !catalog.loading) void catalog.more()
  }, [pending, catalog])
  if (desenho?.materia === 'computacao' && !catalog.page && !catalog.error)
    return <MapaComputacao espera />
  if (digitacao && !catalog.page?.hasMore)
    return map(
      <MapaDigitacao
        {...daBiblioteca}
        {...digitacao}
        origem={origem}
        niveisDaTrilha={niveisDaTrilha}
      />,
    )
  if (computacao && !catalog.page?.hasMore)
    return map(
      <MapaComputacao
        {...daBiblioteca}
        items={computacao}
        subject={subjectKey}
        jogo={jogo}
        niveisDaTrilha={niveisDaTrilha}
      />,
    )
  if (pending) return <EsperaDaFaixa ferramenta="mapa" />
  if (
    finance &&
    items &&
    !catalog.page?.hasMore &&
    items.length === financeSize(finance) &&
    new Set(items.map((i) => i.title)).size === items.length
  )
    return map(
      <Suspense fallback={<EsperaDaFaixa ferramenta="mapa" />}>
        <MapaDasFinancas
          key={subjectKey + libraryId}
          {...daBiblioteca}
          tier={finance}
          subjectKey={subjectKey}
          items={items}
          jogo={jogo}
          origin={origem}
        />
      </Suspense>,
    )
  if (items && !catalog.page?.hasMore && isConstructorLibrary(items))
    return map(
      <ConstructorMap
        {...daBiblioteca}
        subject={subjectKey}
        items={items}
        jogo={jogo}
        origin={origem}
      />,
    )
  if (
    vila &&
    items &&
    !catalog.page?.hasMore &&
    items.length === 44 &&
    new Set(items.map((i) => i.title)).size === 44
  )
    return map(
      <MapaDaVila {...daBiblioteca} tier={vila} items={items} jogo={jogo} origin={origem} />,
    )
  if (trilha && !catalog.page?.hasMore)
    return map(
      <MapaDasMissoes
        key={subjectKey + libraryId}
        {...daBiblioteca}
        paradas={trilha}
        href={(item) => enderecoDaAtividade(libraryId, item, origem)}
      />,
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
