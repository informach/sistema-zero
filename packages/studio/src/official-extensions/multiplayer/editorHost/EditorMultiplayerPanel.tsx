/**
 * A aba "Quatro jogadores" da gaveta do clássico (laboratório da equipe, Etapa 2): explica o teste,
 * abre a janela com as quatro telas do projeto salvo e segura a sessão enquanto a janela está
 * aberta. Fechar a janela (botão, Esc ou fundo) encerra a partida e revoga as quatro execuções.
 *
 * Só aparece quando o host liga `multiplayerLab` e o projeto tem o Multiplayer instalado; o
 * módulo é baixado só quando a aba abre.
 */
import { type JSX, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Modal } from '#ui'
import { useProjectStore } from '../../../state/projectStore'
import { StudioStoresContext } from '../../../state/storesContext'
import { useStudioExecution } from '../../../studio/observation'
import {
  createLocalMultiplayerExecution,
  type LocalMultiplayerExecution,
} from '../bridge/localExecution'
import { bindLoadedMultiplayerFrame } from '../bridge/window'
import { PlayerBadge } from '../simulator/PlayerWindow'
import { simulatorCopy } from '../simulator/panelCopy'
import { openLocalRoom } from '../simulator/roomClient'
import type { PlayerSlot } from '../simulator/types'
import { compileForLab } from './labCompile'
import { type LabProblem, labSupport, loadCommittedKernel } from './labInputs'
import { createLabSession, LAB_SLOTS, type LabSession, type LabState } from './labSession'
import { createHiddenWorldFrame } from './labWorldCapture'

const t = simulatorCopy('pt-BR')

function problemText(problem: LabProblem) {
  return t(`lab.problem.${problem.code}`)
}

export function EditorMultiplayerPanel(): JSX.Element {
  const stores = useContext(StudioStoresContext)
  // Primitivo no seletor: um objeto novo a cada leitura faria o painel renderizar sem parar.
  const support = useProjectStore((s) => {
    if (!s.project) return null
    const result = labSupport(s.project)
    return result.ok ? 'ok' : result.code
  })
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<LabState>({ phase: 'idle', problem: null, snapshot: null })
  const session = useRef<LabSession | null>(null)
  const screens = useRef(new Map<PlayerSlot, HTMLDivElement>())
  // Quem só observa (aula ao vivo) não roda o jogo: perder a autoria no meio encerra a partida.
  const author = useStudioExecution().editingAccess === 'author'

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
      async mount(slot: PlayerSlot, document: string, execution: LocalMultiplayerExecution) {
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
        frame.srcdoc = document
        screen.replaceChildren(frame)
        await bound
      },
      captureFrame: createHiddenWorldFrame,
      unmount() {
        for (const screen of screens.current.values()) screen.replaceChildren()
      },
      onChange: setState,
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
