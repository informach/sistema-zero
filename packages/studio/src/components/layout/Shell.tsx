import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { LugarDoPainel } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { lazy, Suspense, useId, useRef, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { useShallow } from 'zustand/react/shallow'
import { ErrorBoundary } from '#ui'
import type { EditableStudioProject as Project } from '../../core/editableProject'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { StudioLayoutProvider, useStudioWidth } from '../../studio/layoutContext'
import { LegacyAIEntryPoints } from '../../studio/legacy-ai'
import { useStudioRecordedSpeech } from '../../studio/recorded-speech'
import { StudioSheetProvider } from '../../studio/sheet-context'
import { DrawingSyncWatcher } from '../assets/DrawingSyncWatcher'
import { SpeechRecorderDialog } from '../assets/SpeechRecorderDialog'
import { useAssetsPanelWiring } from '../assets/useAssetsPanel'
import { ZappyPanelBoundary } from '../tutor/ZappyPanelBoundary'
import { BottomPanel } from './BottomPanel'
import { useVisibleBottomTabs } from './bottomTabs'
import { ClassicDock } from './ClassicDock'
import { ConvertLegacyPrompt } from './ConvertLegacyPrompt'
import { SectionErrorFallback } from './ErrorViews'
import { FaiscaTabletNotice } from './FaiscaTabletNotice'
import { FirstStepsTour } from './FirstStepsTour'
import { StudioFrameFooter } from './frame/StudioFrameFooter'
import { useStudioFrame } from './frame/useStudioFrame'
import { proLayoutTier } from './layoutBreakpoints'
import { ModeArea } from './ModeArea'
import { NarrowLayout } from './NarrowLayout'
import { ProTutorDockContext } from './proTutorDock'
import { Topbar } from './Topbar'

const ExtensionsPanel = lazy(() =>
  import('../extensions/ExtensionsPanel').then((m) => ({ default: m.ExtensionsPanel })),
)
const AssetsPanel = lazy(() =>
  import('../assets/AssetsPanel').then((m) => ({ default: m.AssetsPanel })),
)

export interface ShellProps {
  /** Sai do editor (ex.: volta à lista de projetos do host). Sem ela, a Topbar esconde a navegação. */
  onExit?: () => void
  /** Executado após a promoção já ter sido salva no adapter. */
  onPromoteToPro?: (project: Project) => void | Promise<void>
  /** Mostra o toggle claro/escuro na Topbar (false quando o host fixa o tema via prop). */
  canToggleTheme?: boolean
  /** Telemetria de erro de RENDER contido por uma boundary de seção (ex.: o tutor). */
  onRenderError?: (area: string, error: Error) => void
}

export function Shell({
  onExit,
  onPromoteToPro,
  canToggleTheme,
  onRenderError,
}: ShellProps): JSX.Element {
  const presentation = useCreatorPresentation()
  const { hasProject, projectId, projectMode, isPro } = useProjectStore(
    useShallow((s) => ({
      hasProject: Boolean(s.project),
      projectId: s.project?.id,
      projectMode: s.project?.mode ?? 'blocks',
      isPro: s.project?.kind === 'pro',
    })),
  )
  const showExtensions = useUIStore((s) => s.showExtensions)
  const setShowExtensions = useUIStore((s) => s.setShowExtensions)
  const showAssets = useUIStore((s) => s.showAssets)
  // A fiação da janela dos materiais mora num lugar só (ver `useAssetsPanelWiring`).
  const assetsPanel = useAssetsPanelWiring()
  const config = useStudioConfig()
  // A moldura do Família (17/12/2026): o rodapé com as vistas e "Testar jogo". `null` fora dela.
  const frame = useStudioFrame()
  // O gravador das falas da Cena Viva (só com a autorização dos responsáveis).
  const speechRecorder = useUIStore((s) => s.speechRecorder)
  const recordedSpeech = useStudioRecordedSpeech()
  const uiApi = useUIStoreApi()
  // A barra inferior (wide) só existe quando há ALGUMA aba inferior visível — as
  // features do host cruzadas com o contexto de modo e com as preferências de
  // mostrar/esconder do aluno. Some por completo quando o aluno esconde tudo.
  const hasBottomPanel = useVisibleBottomTabs().length > 0
  // Blocos e Ponte do clássico (JavaScript e Python) têm a gaveta nova, sempre à vista embaixo
  // (redesenho de 11/2026, D4); o modo Código clássico segue com o painel de baixo de sempre.
  const classicDock = !isPro && projectMode !== 'code'
  // `autoSaveId` POR INSTÂNCIA: o react-resizable-panels persiste o layout no
  // localStorage com essa chave; um id fixo fazia instâncias no mesmo origin
  // sobrescreverem o layout uma da outra. `useId` é estável e único por
  // instância montada.
  const instanceId = useId()
  const verticalAutoSaveId = `sz-shell-vertical:${instanceId}`

  // Mede a largura do PRÓPRIO Studio (embarcado em largura variável) e expõe os
  // tiers de layout (isNarrow/isCompact) para a Topbar e o branch wide/narrow.
  const rootRef = useRef<HTMLDivElement>(null)
  const layout = useStudioWidth(rootRef)
  // "Mais opções" (`BarraDaFaixa`) e a ajuda da plataforma abrem aqui, no lugar do jogo.
  const [lugarDoPainel, setLugarDoPainel] = useState<HTMLElement | null>(null)
  const painelAoLado = (
    <div ref={setLugarDoPainel} className="sz-lugar-do-painel">
      <LugarDoPainel />
    </div>
  )

  if (!hasProject) return <div />

  return (
    <StudioLayoutProvider value={layout}>
      {/* No Pro do celular os menus e as janelas viram folhas que sobem de baixo. O provider fica
          sempre montado: trocar de tamanho só troca o valor, nada remonta (regra 12). */}
      <StudioSheetProvider value={isPro && proLayoutTier(layout.width) === 'phone'}>
        <LegacyAIEntryPoints />
        <div
          data-creator-reduced-motion={presentation?.supports.reducedMotion || undefined}
          ref={rootRef}
          className="relative flex h-full flex-col bg-sz-bg text-sz-fg"
          // Só com a moldura: no estreito o cabeçalho marinho quebra linha (`studio.css`).
          data-sz-frame={frame ? (layout.isNarrow ? 'narrow' : 'wide') : undefined}
        >
          {/* Só monta o layout DEPOIS de medir a largura. `width` começa em 0 (que
            cai no branch wide); pintar o wide e trocar para o narrow no frame
            seguinte REMONTARIA os editores pesados (Blockly/Monaco) e abria
            corrida na injeção do Blockly ("Can't change mode"). A medição é
            síncrona (useLayoutEffect, antes do paint), então este estado
            não-medido nunca chega à tela; o ResizeObserver cobre o caso de o
            Studio só ganhar tamanho depois (ex.: montado oculto). */}
          {layout.width > 0 && (
            <>
              {speechRecorder && recordedSpeech ? (
                <SpeechRecorderDialog
                  onClose={() => uiApi.setState({ speechRecorder: null })}
                  onSaved={speechRecorder.onSaved}
                />
              ) : null}
              <Topbar
                onExit={onExit}
                onPromoteToPro={onPromoteToPro}
                canToggleTheme={canToggleTheme}
                lugarDoPainel={lugarDoPainel}
              />
              {isPro ? (
                <ProTutorDockContext.Provider
                  value={
                    <ZappyPanelBoundary
                      embedded
                      onError={(error) => onRenderError?.('zappy', error)}
                    />
                  }
                >
                  <main className="flex min-h-0 flex-1 flex-col">
                    <div key={projectId} className="h-full min-h-0 w-full">
                      <ModeArea projectMode={projectMode} projectId={projectId} />
                    </div>
                  </main>
                </ProTutorDockContext.Provider>
              ) : layout.isNarrow ? (
                <NarrowLayout
                  projectMode={projectMode}
                  projectId={projectId}
                  aoLado={
                    <>
                      {config.faisca ? <FaiscaTabletNotice /> : null}
                      {painelAoLado}
                    </>
                  }
                />
              ) : classicDock ? (
                <main className="relative flex min-h-0 flex-1 flex-col">
                  <div key={projectId} className="min-h-0 w-full flex-1">
                    <ModeArea projectMode={projectMode} projectId={projectId} />
                  </div>
                  {/* Some sozinha onde não tem aba (Faísca e, nos blocos, Explorador). */}
                  <ClassicDock />
                  {painelAoLado}
                </main>
              ) : (
                <main className="relative flex min-h-0 flex-1 flex-col">
                  {painelAoLado}
                  <PanelGroup
                    direction="vertical"
                    className="h-full w-full"
                    autoSaveId={verticalAutoSaveId}
                  >
                    {/* `key` por projeto: ao trocar de projeto, remonta a subárvore do
                  modo (e, dentro dela, Monaco e Preview) — assim os valores
                  debounced e refs começam já com o conteúdo do novo projeto, sem
                  mostrar/renderizar o projeto anterior no primeiro instante. */}
                    <Panel
                      id="sz-editor"
                      order={1}
                      defaultSize={hasBottomPanel ? 70 : 100}
                      minSize={30}
                    >
                      <div key={projectId} className="h-full min-h-0 w-full">
                        <ModeArea projectMode={projectMode} projectId={projectId} />
                      </div>
                    </Panel>
                    {hasBottomPanel && (
                      <>
                        <PanelResizeHandle className="sz-resize-handle sz-resize-handle--horizontal" />
                        <Panel id="sz-bottom" order={2} defaultSize={30} minSize={10} maxSize={70}>
                          <BottomPanel />
                        </Panel>
                      </>
                    )}
                  </PanelGroup>
                </main>
              )}
              {frame ? <StudioFrameFooter frame={frame} /> : null}
              {showExtensions && config.extensions && (
                <ErrorBoundary
                  label="extensões"
                  resetKeys={[showExtensions]}
                  fallback={(p) => (
                    <SectionErrorFallback {...p} title="Não foi possível abrir as extensões" />
                  )}
                >
                  <Suspense fallback={null}>
                    <ExtensionsPanel
                      open={showExtensions}
                      onClose={() => setShowExtensions(false)}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}
              {showAssets && (
                <ErrorBoundary
                  label="materiais"
                  resetKeys={[showAssets]}
                  fallback={(p) => (
                    <SectionErrorFallback {...p} title="Não foi possível abrir os materiais" />
                  )}
                >
                  <Suspense fallback={null}>
                    <AssetsPanel {...assetsPanel} />
                  </Suspense>
                </ErrorBoundary>
              )}
              <ConvertLegacyPrompt onPromoteToPro={onPromoteToPro} />
              {/* O passeio de primeiros passos (D6): só no Estúdio livre, no clássico. */}
              {!isPro ? <FirstStepsTour /> : null}
              <DrawingSyncWatcher />
              {/* ⚠️ O tutor vai SEMPRE embrulhado: um erro do Zappy não pode
                derrubar o Estúdio (ver ZappyPanelBoundary.tsx). */}
              {!isPro && (
                <ZappyPanelBoundary
                  lugar={lugarDoPainel}
                  onError={(error) => onRenderError?.('zappy', error)}
                />
              )}
            </>
          )}
        </div>
      </StudioSheetProvider>
    </StudioLayoutProvider>
  )
}
