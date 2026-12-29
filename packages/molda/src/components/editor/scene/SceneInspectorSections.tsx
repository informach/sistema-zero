import { creatorBandLayout } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { AbasDaTela } from '@sistemazero/ui/kids'
import { Clapperboard, Layers, Paintbrush, SlidersHorizontal } from 'lucide-react'
import { type ReactNode, useEffect, useId, useState } from 'react'
import { useMediaQuery } from '../../ui/useMediaQuery'

/** The hierarchy stays first in every mode; compact screens expose separate named tabs. */
export function SceneInspectorSections({
  mode,
  overview,
  activeTool,
  pieces,
  children,
}: {
  mode: 'model' | 'paint' | 'animation'
  overview?: ReactNode
  activeTool?: string
  pieces: ReactNode
  children: ReactNode
}) {
  const band = useCreatorPresentation()?.band
  const simple = mode === 'model' && creatorBandLayout(band) !== null
  const compact = useMediaQuery('(max-width: 1100px)') || simple
  const id = useId()
  const [tab, setTab] = useState<'pieces' | 'details' | 'overview'>(
    mode === 'paint' ? 'overview' : mode === 'animation' ? 'pieces' : 'details',
  )
  useEffect(
    () => setTab(mode === 'paint' ? 'overview' : mode === 'animation' ? 'pieces' : 'details'),
    [mode],
  )
  // Se a criança mudar de ferramenta enquanto procura uma peça, mostre o ajuste novo.
  useEffect(() => {
    if (simple && activeTool) setTab('details')
  }, [simple, activeTool])
  const piecesSection = (
    <section
      id={`${id}-pieces`}
      role={compact ? 'tabpanel' : 'region'}
      aria-label={compact ? undefined : 'Lista de peças'}
      aria-labelledby={compact ? `${id}-tab-pieces` : undefined}
      hidden={compact && tab !== 'pieces'}
      className={`mld-inspector-pieces mld-scroll-y overflow-y-auto border-b border-mld-border px-1.5 pb-2 ${compact ? 'min-h-0 flex-1' : ''}`}
    >
      {pieces}
    </section>
  )
  const overviewSection = overview && (
    <section
      id={`${id}-overview`}
      role={compact ? 'tabpanel' : 'region'}
      aria-label={
        compact
          ? undefined
          : mode === 'animation'
            ? 'Movimentos e atalhos'
            : 'Peça e ajustes de pintura'
      }
      aria-labelledby={compact ? `${id}-tab-overview` : undefined}
      hidden={compact && tab !== 'overview'}
      className={`mld-inspector-overview min-h-0 border-b border-mld-border px-1.5 pb-2 ${mode === 'paint' ? 'flex flex-col overflow-hidden' : 'mld-scroll-y overflow-y-auto'}`}
    >
      {mode === 'paint' ? (
        // O cartão da peça vem primeiro (onde estou pintando e com quê); os ajustes avançados
        // (fundo transparente, gradiente, mais jeitos) rolam embaixo dele. As cores do pincel
        // moram na barra do pé do palco.
        <>
          <div className="mld-scroll-y max-h-[60%] shrink-0 overflow-y-auto">{overview}</div>
          <div className="mld-scroll-y min-h-0 flex-1 space-y-2 overflow-y-auto pt-2">
            {children}
          </div>
        </>
      ) : (
        overview
      )}
    </section>
  )
  const detailsSection = mode !== 'paint' && (
    <section
      id={`${id}-details`}
      role={compact ? 'tabpanel' : 'region'}
      aria-label={compact ? undefined : 'Ajustes do contexto'}
      aria-labelledby={compact ? `${id}-tab-details` : undefined}
      hidden={compact && tab !== 'details'}
      className="mld-inspector-properties mld-scroll-y min-h-0 flex-1 space-y-2 overflow-y-auto px-1.5"
    >
      {children}
    </section>
  )
  return (
    <div
      className="mld-inspector-sections flex min-h-0 flex-1 flex-col gap-2 overflow-hidden px-1.5 pt-3 pb-2"
      data-activity={mode}
    >
      {compact && (
        <AbasDaTela
          rotulo="Painel da criação"
          abas={[
            { id: 'pieces' as const, nome: 'Peças', icone: Layers },
            ...(mode === 'model'
              ? []
              : [
                  mode === 'paint'
                    ? { id: 'overview' as const, nome: 'Pintura', icone: Paintbrush }
                    : { id: 'overview' as const, nome: 'Movimentos', icone: Clapperboard },
                ]),
            ...(mode === 'paint'
              ? []
              : [
                  {
                    id: 'details' as const,
                    nome: mode === 'animation' ? 'Pose' : 'Ajustar',
                    icone: SlidersHorizontal,
                  },
                ]),
          ]}
          aberta={tab}
          onAbrir={setTab}
          ids={(qual) => ({ aba: `${id}-tab-${qual}`, painel: `${id}-${qual}` })}
        />
      )}
      <div className="contents">
        {piecesSection}
        {overviewSection}
        {detailsSection}
      </div>
    </div>
  )
}
