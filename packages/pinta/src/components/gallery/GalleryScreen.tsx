import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { desde } from '@sistemazero/ui/kids'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { perfMeasure } from '../../core/perf'
import type { PintaInitialIntent } from '../../core/types'
import { usePintaDrawingMarks } from '../../state/drawingMarks'
import { usePintaApp, usePintaGallery } from '../appContext'
import { GaleriaDeDesenhos } from './galeria-de-desenhos'

/**
 * Lê a galeria do Pinta e aplica as marcas do host (os desenhos tirados somem por 30 dias, os nomes
 * novos entram). O desenho e o que cada toque faz moram em `galeria-de-desenhos.tsx`, com a galeria
 * comum das quatro ferramentas. Sem faixa (a Família, a Escola), vale a do Realizador.
 */
export function GalleryScreen(): JSX.Element {
  const { adapter, gallery, persistence, takeInitialIntent, initialIntentVersion } = usePintaApp()
  useEffect(() => persistence.watchGallery?.(), [persistence])
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const completos = usePintaGallery((state) => state.assets)
  const regionCards = usePintaGallery((state) => state.regionCards)
  const loaded = usePintaGallery((state) => state.loaded)
  const syncing = usePintaGallery((state) => state.syncing)
  const falhou = usePintaGallery((state) => state.loadError !== null)
  const formatoNovo = usePintaGallery((state) => state.readIssues.length > 0)
  const temMudancas = usePintaGallery((state) => state.needsRetainedRecovery)
  const todos = useMemo(
    () =>
      regionCards.length
        ? [...completos, ...regionCards].sort((a, b) => b.updatedAt - a.updatedAt)
        : completos,
    [completos, regionCards],
  )
  const marcas = usePintaDrawingMarks(
    adapter.drawingMarks,
    loaded,
    {
      drawings: () => {
        const { assets, regionCards: cards } = gallery.getState()
        return [...assets, ...cards]
      },
      remove: (id) => gallery.getState().remove(id),
      // Até o Explorador o nome é livre: o do responsável entra com acento e espaço.
      rename: (id, name, title) =>
        desde(faixa, 'construtor')
          ? gallery.getState().rename(id, name)
          : gallery.getState().retitle(id, title),
    },
    !syncing && !falhou,
  )
  const { hidden } = marcas
  const assets = useMemo(
    () => (hidden.size ? todos.filter((entry) => !hidden.has(entry.id)) : todos),
    [todos, hidden],
  )
  useEffect(() => {
    if (loaded) perfMeasure('pinta:gallery:rendered', 'pinta:gallery:load:start')
  }, [loaded])

  // O pedido do jogo é tomado no efeito: na montagem dupla do modo estrito, a segunda vez recebe nada.
  const [pedido, setPedido] = useState<PintaInitialIntent | null>(null)
  useEffect(() => {
    void initialIntentVersion
    const novo = takeInitialIntent()
    if (novo) setPedido(novo)
  }, [takeInitialIntent, initialIntentVersion])

  return (
    <div data-pin-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
      <GaleriaDeDesenhos
        faixa={faixa}
        assets={assets}
        todos={todos}
        // Só a primeira leitura da conta pode confirmar que ainda não há criações.
        pronta={loaded && !falhou && (!syncing || assets.length > 0)}
        falhou={falhou}
        buscando={syncing}
        marcas={marcas}
        formatoNovo={formatoNovo}
        temMudancas={temMudancas}
        pedido={pedido}
        aoTerminarOPedido={() => setPedido(null)}
        apoios={<CreatorPresentationControls so="apoios" />}
      />
    </div>
  )
}
