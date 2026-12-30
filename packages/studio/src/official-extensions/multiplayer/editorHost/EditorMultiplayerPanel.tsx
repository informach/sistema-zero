/**
 * A aba "Quatro jogadores" da gaveta do clássico (laboratório da equipe, Etapa 2): explica o teste,
 * abre a janela com as quatro telas do projeto salvo e segura a sessão enquanto a janela está
 * aberta. Fechar a janela (botão, Esc ou fundo) encerra a partida e revoga as quatro execuções.
 *
 * Só aparece quando o host liga `multiplayerLab` e o projeto tem o Multiplayer instalado; o
 * módulo é baixado só quando a aba abre.
 */
import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import { type JSX, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Modal } from '#ui'
import type { PreviewFrameSource } from '../../../state/previewDocumentFactory'
import { useProjectStore } from '../../../state/projectStore'
import { StudioStoresContext } from '../../../state/storesContext'
import { useStudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { useStudioExecution } from '../../../studio/observation'
import { useStudioRuntimeEnvironment } from '../../../studio/runtime-environment'
import {
  createLocalMultiplayerExecution,
  type LocalMultiplayerExecution,
} from '../bridge/localExecution'
import { bindLoadedMultiplayerFrame } from '../bridge/window'
import { PlayerBadge } from '../simulator/PlayerWindow'
import { simulatorCopy } from '../simulator/panelCopy'
import { openLocalRoom } from '../simulator/roomClient'
import type { PlayerSlot } from '../simulator/types'
import { loadGameIntoFrame } from './frameSource'
import { LabRoomState } from './LabRoomState'
import { compileForLab } from './labCompile'
import { type LabProblem, labSupport, loadCommittedKernel } from './labInputs'
import { pythonReleaseOpensMultiplayer } from './labPython'
import {
  createLabSession,
  LAB_SLOTS,
  type LabPythonHost,
  type LabSession,
  type LabState,
} from './labSession'
import { createHiddenWorldFrame } from './labWorldCapture'
import { OnlineRoomSection } from './OnlineRoomSection'
import { createPythonMultiplayerScreen } from './pythonScreen'

const t = simulatorCopy('pt-BR')

// MP-51: os exemplos de referência só baixam quando a seção aparece (e o catálogo, no clique).
const LazyReferenceExamples = lazy(() => import('./ReferenceExamplesSection'))

function problemText(problem: LabProblem) {
  return t(`lab.problem.${problem.code}`, problem.params)
}

export function EditorMultiplayerPanel(): JSX.Element {
  const stores = useContext(StudioStoresContext)
  // Primitivo no seletor: um objeto novo a cada leitura faria o painel renderizar sem parar.
  const support = useProjectStore((s) => {
    if (!s.project) return null
    const result = labSupport(s.project)
    return result.ok ? 'ok' : result.code
  })
  const engineId = useProjectStore((s) => {
    if (!s.project) return null
    const result = labSupport(s.project)
    return result.ok ? result.engineId : null
  })
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<LabState>({ phase: 'idle', problem: null, snapshot: null })
  const session = useRef<LabSession | null>(null)
  const screens = useRef(new Map<PlayerSlot, HTMLDivElement>())
  // Quem só observa (aula ao vivo) não roda o jogo: perder a autoria no meio encerra a partida.
  const execution = useStudioExecution()
  const author = execution.editingAccess === 'author'
  // Os motores Python rodam cada tela pelo ambiente Python do editor, lido na hora (não no render).
  const environment = useStudioRuntimeEnvironment()
  const host = useRef({ environment, execution })
  host.current = { environment, execution }
  const pythonRuns = useRef(new Map<PlayerSlot, { dispose(): Promise<void> }>())
  // A sala online (Etapa 6.4) só existe quando o host passou o adaptador (só a equipe).
  const online = useStudioMultiplayerOnline()

  // A sessão vive enquanto o painel existe; sair do painel encerra a partida.
  useEffect(
    () => () => {
      void session.current?.stop()
      session.current = null
    },
    [],
  )

  const deps = useMemo(() => {
    if (!stores) return null
    return {
      factory: () => stores.previewDocument.get(),
      subscribeFactory: (listener: () => void) => stores.previewDocument.subscribe(listener),
      currentProject: () => stores.project.getState().project,
      subscribeProject: (listener: () => void) => stores.project.subscribe(listener),
      loadKernel: (signal: AbortSignal) => loadCommittedKernel(undefined, signal),
      compile: compileForLab,
      openRoom: openLocalRoom,
      createExecution: createLocalMultiplayerExecution,
      parentOrigin: window.location.origin,
      async mount(
        slot: PlayerSlot,
        document: string,
        execution: LocalMultiplayerExecution,
        source?: PreviewFrameSource,
      ) {
        const screen = screens.current.get(slot)
        if (!screen) throw new Error('A tela do jogador não está aberta.')
        const frame = window.document.createElement('iframe')
        frame.title = t('lab.screen', { n: slot })
        frame.dataset.player = String(slot)
        // Sem `allow-same-origin`: o jogo da criança fica numa origem opaca, como na prévia.
        frame.sandbox.add('allow-scripts')
        frame.className =
          'sz-mp-lab-frame block aspect-[4/3] w-full rounded-xl border-2 border-sz-border bg-black'
        const bound = new Promise<void>((resolve, reject) => {
          // Revogada antes do `load` (janela fechada, recomeço): a montagem termina com o motivo,
          // em vez de ficar pendente para sempre.
          const revoked = () => reject(execution.signal.reason ?? new Error('Execução revogada.'))
          if (execution.signal.aborted) return revoked()
          execution.signal.addEventListener('abort', revoked, { once: true })
          frame.addEventListener(
            'load',
            () => {
              execution.signal.removeEventListener('abort', revoked)
              void bindLoadedMultiplayerFrame({
                frame,
                owner: window,
                context: execution.context,
                rules: execution.rules,
                sink: execution.sink,
                signal: execution.signal,
              })
                .then((bridge) => execution.attach(bridge))
                .then(resolve, reject)
            },
            { once: true },
          )
        })
        loadGameIntoFrame(frame, document, source)
        screen.replaceChildren(frame)
        await bound
      },
      captureFrame: createHiddenWorldFrame,
      python: pythonHost(),
      unmount() {
        const runs = [...pythonRuns.current.values()]
        pythonRuns.current.clear()
        for (const run of runs)
          void run.dispose().catch((error) => console.error('[multiplayer]', error))
        for (const screen of screens.current.values()) screen.replaceChildren()
      },
      onChange: setState,
    }

    /** As telas Python: uma execução protegida por vaga, com a admissão da partida. */
    function pythonHost(): LabPythonHost | undefined {
      if (!stores) return undefined
      return {
        supports(project, engineId) {
          return pythonReleaseOpensMultiplayer(
            host.current.environment?.catalog,
            (project as { runtime?: StudioRuntimeSelection }).runtime,
            engineId,
          )
        },
        async revision(project, signal) {
          const { preparePythonExecutionSnapshot } = await import(
            '../../../runtime/python/snapshot'
          )
          return (await preparePythonExecutionSnapshot(project, { signal })).revision
        },
        async parser(project, revision, signal) {
          const { openPythonAnalysisParser } = await import('./analysisParserHost')
          return openPythonAnalysisParser({
            environment: host.current.environment,
            project,
            revision,
            signal,
            title: t('lab.analysis'),
            instanceId: 'multiplayer-lab',
            document: window.document,
          })
        },
        mount(slot, admission, report, compiled) {
          void (async () => {
            const screen = screens.current.get(slot)
            if (!screen) throw new Error('A tela do jogador não está aberta.')
            const controller = await createPythonMultiplayerScreen({
              screen,
              instanceId: `multiplayer-lab-${slot}`,
              title: t('lab.screen', { n: slot }),
              dataset: { player: String(slot) },
              // O projeto que o laboratório compilou e mediu.
              project: compiled,
              environment: () => host.current.environment,
              canExecute: () => host.current.execution.editingAccess === 'author',
              writerEpoch: () => host.current.execution.writerEpoch ?? null,
              admission,
              onFailed: report,
            })
            if (!controller) return
            void pythonRuns.current.get(slot)?.dispose()
            pythonRuns.current.set(slot, controller)
            await controller.run()
          })().catch(report)
        },
      }
    }
  }, [stores])

  useEffect(() => {
    if (!author && session.current) void close()
  })

  function begin() {
    if (!deps || !author) return
    setOpen(true)
    const next = createLabSession(deps)
    session.current = next
    // As telas já estão no DOM quando a primeira participação fica pronta: a preparação espera o
    // kernel, a gravação e a compilação antes de montar.
    void next.start()
  }

  async function close() {
    await session.current?.stop()
    session.current = null
    setOpen(false)
  }

  const phase = state.phase
  const status =
    phase === 'preparing'
      ? t('lab.preparing')
      : phase === 'restarting'
        ? t('lab.restarting')
        : phase === 'paused' || phase === 'pausing'
          ? t('paused')
          : phase === 'playing' || phase === 'resuming'
            ? t('running')
            : phase === 'stopped'
              ? t('lab.stopped')
              : null

  return (
    <div className="flex flex-col gap-3 text-sm" data-multiplayer-lab="">
      <h2 className="m-0 text-base font-bold text-sz-fg">{t('lab.title')}</h2>
      <p className="m-0 leading-snug">{t('lab.intro')}</p>
      <p className="m-0 text-xs text-sz-fg-soft">{t('lab.team')}</p>
      {support && support !== 'ok' ? (
        <p role="status" className="m-0 font-bold text-sz-warn">
          {t(`lab.problem.${support}`)}
        </p>
      ) : null}
      <div>
        <Button size="sm" disabled={support !== 'ok' || !deps || !author} onClick={begin}>
          {t('lab.open')}
        </Button>
      </div>
      {online ? <OnlineRoomSection online={online} supported={support === 'ok'} /> : null}
      {engineId ? (
        <Suspense fallback={null}>
          <LazyReferenceExamples engineId={engineId} />
        </Suspense>
      ) : null}
      <Modal
        open={open}
        onClose={() => void close()}
        title={t('lab.title')}
        className="w-[1100px] max-w-[96vw]"
        footer={
          <>
            {phase === 'paused' ? (
              <Button size="sm" variant="ghost" onClick={() => void session.current?.resume()}>
                {t('resume')}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                disabled={phase !== 'playing'}
                onClick={() => void session.current?.pause()}
              >
                {t('pause')}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={phase !== 'playing' && phase !== 'paused'}
              onClick={() => void session.current?.restart()}
            >
              {t('restart')}
            </Button>
            <Button size="sm" onClick={() => void close()}>
              {t('close')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-xs">{t('banner')}</p>
          <p role="status" data-phase={phase} className="m-0 font-bold text-sz-fg">
            {state.problem ? problemText(state.problem) : status}
          </p>
          {state.problem?.detail ? (
            <details className="text-xs">
              <summary className="cursor-pointer">{t('lab.details')}</summary>
              <pre className="m-0 whitespace-pre-wrap break-words">{state.problem.detail}</pre>
            </details>
          ) : null}
          {state.notice && !state.problem ? (
            <div role="note" data-lab-notice={state.notice.code} className="flex flex-col gap-1">
              <p className="m-0 text-sm text-sz-fg">
                {t(`lab.notice.${state.notice.code}`, state.notice.params)}
              </p>
              <details className="text-xs">
                <summary className="cursor-pointer">{t('lab.details')}</summary>
                <pre className="m-0 whitespace-pre-wrap break-words">{state.notice.detail}</pre>
              </details>
            </div>
          ) : null}
          <LabRoomState snapshot={state.snapshot} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {LAB_SLOTS.map((slot) => (
              <section
                key={slot}
                className="flex flex-col gap-2 rounded-2xl border-2 border-sz-border p-3"
                aria-label={t('lab.screen', { n: slot })}
              >
                <h3 className="m-0 text-sm">
                  <PlayerBadge slot={slot} t={t} />
                </h3>
                <div
                  data-lab-screen={slot}
                  ref={(element) => {
                    if (element) screens.current.set(slot, element)
                    else screens.current.delete(slot)
                  }}
                />
              </section>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default EditorMultiplayerPanel
