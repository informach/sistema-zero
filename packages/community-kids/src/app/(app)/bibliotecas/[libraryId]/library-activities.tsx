'use client'

import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts/catalogue-page'
import { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Botao, Recado } from '@sistemazero/member-shell/components/kids'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { pageSessionId } from '@sistemazero/member-shell/lib/session-fetch'
import dynamic from 'next/dynamic'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { adiantar, lerAcervo, lerMapa } from '@/components/kids/bibliotecas/adiantado'
import { prepararMapa } from '@/components/kids/bibliotecas/antecipar-desenho'
import { verificarAvaliacoes } from '@/components/kids/bibliotecas/avaliacoes'
import {
  consumirDocumento,
  type MapaInicial,
} from '@/components/kids/bibliotecas/documento-inicial'
import type { DesenhoDaEtapa } from '@/components/kids/bibliotecas/etapa-com-mapa'
import { Laboratorios } from '@/components/kids/bibliotecas/ilha-do-laboratorio'
import type { PropsDoMapaDasBibliotecas } from '@/components/kids/bibliotecas/mapa-das-bibliotecas'
import { separarLaboratorios } from '@/components/kids/bibliotecas/separar-laboratorios'
import { ordemDosJogos } from '@/components/kids/computacao/catalogo'
import type { RoteiroDoMapa } from '@/components/kids/computacao/primeiras-paradas'
import { enderecoDaAtividade, origemDoMapa } from '@/components/kids/explorador/volta-ao-mapa'
import { PedirAjuda } from '@/components/kids/moldura/pedir-ajuda'

// No acesso direto, enviar a referência deste módulo no primeiro trecho do
// HTML, enquanto o servidor ainda confere o acervo. Não iniciar outra leitura.
export function AberturaDaBiblioteca() {
  return <EsperaDaFaixa ferramenta="mapa" />
}

// A lista de reserva da trilha só precisa dos cartões e das estrelas se
// realmente aparecer. O Next também a renderiza no servidor quando não há mapa.
export const ListaDaEtapa = dynamic(
  () => import('@/components/kids/band-tracks/library-step').then((m) => m.LibraryStep),
  { loading: AberturaDaBiblioteca },
)

// O Next precisa ver o import aqui para antecipar o JS no HTML da etapa.
const MapaComputacao = dynamic(
  () => import('@/components/kids/computacao/mapa').then((m) => m.MapaComputacao),
  {
    loading: AberturaDaBiblioteca,
  },
)

// Os roteiros e as edições de Matemática e Finanças não fazem parte da entrada
// de Computação. Nas demais bibliotecas o Next antecipa este módulo já no HTML.
const OutrasBibliotecas = dynamic(
  () => import('./outras-bibliotecas').then((m) => m.OutrasBibliotecas),
  { loading: AberturaDaBiblioteca },
)

const activityKey = (item: { activityId: string }) => item.activityId
export function LibraryActivities({
  libraryId,
  subjectKey,
  comAvaliacoes = false,
  primeiraLeitura,
  roteiro,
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
  roteiro?: RoteiroDoMapa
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
    // Com o roteiro no documento, as paradas só precisam da arte e do progresso.
    if (desenho) prepararMapa(desenho, roteiro && jogo === null ? 'janela' : 'abrir')
  }, [desenho, roteiro, jogo])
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
      if (response.status === 403) throw new Error('Acesso à biblioteca indisponível')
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
  const computacao = useMemo(() => (items ? ordemDosJogos(items) : null), [items])
  if (!catalog.page && catalog.error === 'Acesso à biblioteca indisponível')
    return (
      <Recado
        daPagina
        titulo="Esta biblioteca não está disponível agora"
        ouvir={['Esta biblioteca não está disponível agora. Você pode voltar às trilhas.']}
        acoes={
          <>
            <PedirAjuda topic="library" />
            <Botao papel="outro" como="a" href="/trilhas">
              Voltar às trilhas
            </Botao>
          </>
        }
      >
        Você pode escolher outra atividade nas trilhas.
      </Recado>
    )
  if (desenho?.materia === 'computacao' && !catalog.page && !catalog.error)
    return <MapaComputacao espera />
  // Só o catálogo completo confirma o mapa. Se o roteiro mudou, conservar a lista,
  // a paginação e o progresso desta mesma leitura.
  return (
    <Laboratorios.Provider value={labs}>
      {computacao && !catalog.page?.hasMore ? (
        <MapaComputacao
          {...daBiblioteca}
          roteiro={roteiro}
          items={computacao}
          subject={subjectKey}
          jogo={jogo}
          niveisDaTrilha={niveisDaTrilha}
        />
      ) : (
        <OutrasBibliotecas
          {...{ daBiblioteca, catalog, subjectKey, items, origem, niveisDaTrilha, jogo, semMapa }}
          completar={!!labs.length || !!computacao}
        />
      )}
    </Laboratorios.Provider>
  )
}
