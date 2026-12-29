import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts/catalogue-page'
import { carregarEdicao } from '@sistemazero/core/activity-games/edicoes-financas'
import type { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import dynamic from 'next/dynamic'
import { type ReactNode, Suspense, useEffect, useMemo } from 'react'
import { BibliotecaSemMapa } from '@/components/kids/bibliotecas/biblioteca-sem-mapa'
import { ordemDaPratica } from '@/components/kids/bibliotecas/catalogo-praticas'
import type { PropsDoMapaDasBibliotecas } from '@/components/kids/bibliotecas/mapa-das-bibliotecas'
import type { DaBiblioteca } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { MapaDaPratica, MapaDasMissoes } from '@/components/kids/bibliotecas/mapa-das-missoes'
import { financeLibrary, financeSize } from '@/components/kids/construtor/financeira-progress'
import {
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '@/components/kids/construtor/matematica/niveis'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { enderecoDaAtividade } from '@/components/kids/explorador/volta-ao-mapa'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

const MapaDaVila = dynamic(
  () => import('@/components/kids/bibliotecas/mapa-da-vila').then((m) => m.MapaDaVila),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

const MapaDasFinancas = dynamic(
  () => import('@/components/kids/bibliotecas/mapa-das-financas').then((m) => m.MapaDasFinancas),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

const ConstructorMap = dynamic(
  () => import('@/components/kids/construtor/matematica/mapa').then((m) => m.ConstructorMap),
  { loading: () => <EsperaDaFaixa ferramenta="mapa" /> },
)

type Item = ActivityCataloguePage['items'][number]
export function OutrasBibliotecas({
  daBiblioteca,
  catalog,
  subjectKey,
  items,
  origem,
  niveisDaTrilha,
  jogo,
  semMapa,
  completar,
}: {
  daBiblioteca: DaBiblioteca
  catalog: ReturnType<typeof useCataloguePage<Item>>
  subjectKey: string
  items: Item[] | undefined
  origem?: string
  niveisDaTrilha?: PropsDoMapaDasBibliotecas['niveis']
  jogo: number | null
  semMapa?: ReactNode
  completar: boolean
}) {
  // Os mapas especializados só abrem quando o catálogo completo corresponde ao roteiro.
  const all = catalog.page?.items
  const { libraryId, voltar: saida, avaliacoes } = daBiblioteca
  const trilha = useMemo(() => (items ? faiscaTrilhaDaBiblioteca(items) : null), [items])
  const pratica = useMemo(() => (all ? ordemDaPratica(all) : null), [all])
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
    (!!finance || !!vila || construtor || !!trilha || completar) &&
    catalog.page?.hasMore &&
    !catalog.error
  useEffect(() => {
    if (pending && !catalog.loading) void catalog.more()
  }, [pending, catalog])
  if (pratica && !catalog.page?.hasMore)
    return (
      <MapaDaPratica
        {...daBiblioteca}
        {...pratica}
        origem={origem}
        niveisDaTrilha={niveisDaTrilha}
      />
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
      </Suspense>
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
        key={subjectKey + libraryId}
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
