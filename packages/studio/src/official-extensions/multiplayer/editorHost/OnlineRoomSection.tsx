/**
 * A sala online do laboratório (Etapa 6.4), na aba "Quatro jogadores": só aparece quando o host
 * passou o adaptador (`multiplayerOnline`, só a equipe). Abre a sala do projeto salvo na conta,
 * mostra o código para as outras pessoas da equipe e monta a tela do jogo da sala com a execução
 * online, no mesmo documento da prévia que a sala local usa. Os motores Python (o Turtle na MP-22 e o
 * Pygame Zero) rodam na execução Python protegida, com a admissão da partida online.
 */

import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import type { BridgeCloseReason } from '@sistemazero/multiplayer-client/bridge'
import {
  createGatewayJoin,
  createHostSession,
  type HostSession,
} from '@sistemazero/multiplayer-client/host'
import { type JSX, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '#ui'
import { isPythonProject, javaScriptProject } from '../../../core/editableProject'
import { buildSavedMultiplayerDocument } from '../../../runtime/javascript/multiplayerDocument'
import type { PythonMultiplayerAdmission } from '../../../runtime/python/multiplayer/admission'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { StudioStoresContext } from '../../../state/storesContext'
import { useStudioConfig } from '../../../studio/config'
import type { StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { useStudioExecution } from '../../../studio/observation'
import { useStudioRuntimeEnvironment } from '../../../studio/runtime-environment'
import type { LocalMultiplayerExecution } from '../bridge/localExecution'
import { createOnlineMultiplayerExecution } from '../bridge/onlineExecution'
import { bindLoadedMultiplayerFrame } from '../bridge/window'
import { type SimulatorCopyKey, simulatorCopy, simulatorCopyKeys } from '../simulator/panelCopy'
import { simulatorControls } from '../simulator/rulesControls'
import { isLabPythonEngine, labAppearance, labSourceKey, labSupport } from './labInputs'
import {
  createOnlineLabSession,
  type OnlineLabSession,
  type OnlineLabState,
  OnlineRoomRefusal,
} from './labOnline'
import { labPythonPresentation, pythonReleaseOpensMultiplayer } from './labPython'
import { attachedExecution } from './labSession'
import { createPythonMultiplayerScreen } from './pythonScreen'

const t = simulatorCopy('pt-BR')
const KNOWN = new Set(simulatorCopyKeys('pt-BR'))

const isCopyKey = (key: string): key is SimulatorCopyKey => KNOWN.has(key)

function problemText(code: string): string {
  const key = `online.problem.${code}`
  return isCopyKey(key) ? t(key) : t('online.problem.other', { code })
}

const IDLE: OnlineLabState = {
  phase: 'idle',
  preparing: false,
  room: null,
  info: null,
  isHost: false,
  reconnecting: false,
  problem: null,
  invitation: null,
  requests: [],
  participants: [],
}

/** Os pedidos para entrar são relidos a cada 3 s enquanto quem hospeda está na sala. */
const REQUESTS_EVERY_MS = 3_000

const pad = (value: number) => String(value).padStart(2, '0')

/** "hoje às 14h10", "amanhã às 14h10" ou "24/12 às 14h10", no fuso de quem vê. */
function untilText(iso: string, now = new Date()): string {
  const at = new Date(iso)
  const time = `${at.getHours()}h${pad(at.getMinutes())}`
  const day = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((day(at) - day(now)) / 86_400_000)
  if (days === 0) return t('online.invite.today', { time })
  if (days === 1) return t('online.invite.tomorrow', { time })
  return t('online.invite.day', { date: `${pad(at.getDate())}/${pad(at.getMonth() + 1)}`, time })
}

function askedText(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000)
  return minutes < 1 ? t('online.requests.now') : t('online.requests.ago', { n: minutes })
}

/** Põe o documento num quadro protegido (só `allow-scripts`, como a prévia) e liga a ponte. */
function mountFrame(screen: HTMLElement, document: string, execution: LocalMultiplayerExecution) {
  const frame = window.document.createElement('iframe')
  frame.title = t('online.screen')
  frame.dataset.onlineScreen = ''
  frame.sandbox.add('allow-scripts')
  frame.className =
    'sz-mp-lab-frame block aspect-[4/3] w-full rounded-xl border-2 border-sz-border bg-black'
  const bound = new Promise<void>((resolve, reject) => {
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
  return bound
}

export function OnlineRoomSection({
  online,
  supported,
}: {
  online: StudioMultiplayerOnline
  /** O projeto aberto abre a sala (Jogo 2D e os outros motores JavaScript do laboratório). */
  supported: boolean
}): JSX.Element {
  const stores = useContext(StudioStoresContext)
  const { previewSecurity } = useStudioConfig()
  const execution = useStudioExecution()
  const author = execution.editingAccess === 'author'
  const [state, setState] = useState<OnlineLabState>(IDLE)
  const [code, setCode] = useState('')
  const screen = useRef<HTMLDivElement | null>(null)
  const security = useRef(previewSecurity)
  security.current = previewSecurity
  const environment = useStudioRuntimeEnvironment()
  const runtime = useRef({ environment, execution })
  runtime.current = { environment, execution }

  const session = useMemo<OnlineLabSession | null>(() => {
    if (!stores) return null
    return createOnlineLabSession({
      online,
      openSession: ({ admit, signal }): Promise<HostSession> =>
        createHostSession({ admit, join: createGatewayJoin(), signal }),
      currentProject: () => stores.project.getState().project,
      subscribeProject: (listener) => stores.project.subscribe(listener),
      projectKey: (project) => {
        const open = stores.project.getState().project
        return open && open.id === project.id ? labSourceKey(open) : ''
      },
      async present({ session: host, artifact, signal }) {
        const target = screen.current
        if (!target) throw new OnlineRoomRefusal('screen')
        const prepared = await prepareEditableStudioProject(artifact.project)
        if (!prepared) throw new OnlineRoomRefusal('document')
        // MP-22: o motor Python roda na execução protegida, com a admissão da partida online.
        if (isPythonProject(prepared))
          return presentPython(target, prepared, host, artifact, signal)
        const project = javaScriptProject(prepared)
        if (!project) throw new OnlineRoomRefusal('engine')
        const support = labSupport(project)
        if (!support.ok || isLabPythonEngine(support.engineId))
          throw new OnlineRoomRefusal('engine')
        const engineId = support.engineId
        const result = await buildSavedMultiplayerDocument(
          project,
          {
            parentOrigin: window.location.origin,
            transformScript: (source) => source,
            trustedScripts: [],
            multiplayer: {
              signal,
              async prepare(_snapshot, prepareSignal) {
                const made = await createOnlineMultiplayerExecution({
                  session: host,
                  rules: artifact.rules,
                  signal: prepareSignal,
                })
                const controls = simulatorControls(made.rules)
                return {
                  execution: made,
                  declarationRules: artifact.declarationRules,
                  appearance: labAppearance(made.rules, engineId),
                  controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
                  // Mundo 3D: o mapa publicado pelo servidor; a tela confere o próprio mundo contra ele.
                  ...(artifact.engineData === undefined ? {} : { engineData: artifact.engineData }),
                }
              },
            },
          },
          signal,
          () => !signal.aborted,
          security.current,
        )
        if ('unavailable' in result || !result.execution) throw new OnlineRoomRefusal('loading')
        const made = result.execution
        await mountFrame(target, result.document, made)
        return { close: (reason) => made.close(reason), closed: made.closed }
      },
      unmount: () => screen.current?.replaceChildren(),
      onChange: setState,
    })

    /**
     * A tela Python da sala online (MP-22): o projeto que o SERVIDOR conferiu e compilou, na
     * execução Python protegida, com a release do projeto aprovada pelo catálogo do editor. A
     * admissão confere que o programa que vai rodar é o mesmo que a sala compilou (projeto e
     * revisão da fonte) e entrega a execução online, a mesma interface da sala local.
     */
    async function presentPython(
      target: HTMLElement,
      project: {
        readonly id: string
        readonly kind?: string
        readonly programmingLanguage?: string
        readonly installedExtensions?: readonly { readonly id: string }[]
        readonly runtime?: StudioRuntimeSelection
      },
      host: HostSession,
      artifact: { readonly rules: unknown; readonly declarationRules: unknown },
      signal: AbortSignal,
    ): Promise<{ close(reason: BridgeCloseReason): Promise<void> }> {
      const support = labSupport(project)
      if (!support.ok || !isLabPythonEngine(support.engineId)) throw new OnlineRoomRefusal('engine')
      const python = support.engineId
      if (
        !pythonReleaseOpensMultiplayer(
          runtime.current.environment?.catalog,
          project.runtime,
          python,
        )
      )
        throw new OnlineRoomRefusal('python-runtime')
      const { preparePythonExecutionSnapshot } = await import('../../../runtime/python/snapshot')
      const expected = (await preparePythonExecutionSnapshot(project as never, { signal })).revision
      let made: LocalMultiplayerExecution | null = null
      let settle: { resolve(): void; reject(error: unknown): void } = {
        resolve() {},
        reject() {},
      }
      const attached = new Promise<void>((resolve, reject) => {
        settle = { resolve, reject }
      })
      const admission: PythonMultiplayerAdmission = {
        signal,
        async prepare(snapshot, identity, prepareSignal) {
          if (
            snapshot.projectId !== project.id ||
            snapshot.revision !== expected ||
            identity.revision !== snapshot.revision
          )
            throw new OnlineRoomRefusal('changed')
          const execution = await createOnlineMultiplayerExecution({
            session: host,
            rules: artifact.rules,
            signal: prepareSignal,
          })
          made = execution
          return {
            execution: attachedExecution(execution, () => settle.resolve()),
            declarationRules: artifact.declarationRules,
            presentation: labPythonPresentation(python, execution.rules),
          }
        },
      }
      target.replaceChildren()
      const controller = await createPythonMultiplayerScreen({
        screen: target,
        instanceId: 'multiplayer-online',
        title: t('online.screen'),
        dataset: { onlineScreen: '' },
        project,
        environment: () => runtime.current.environment,
        canExecute: () => runtime.current.execution.editingAccess === 'author',
        writerEpoch: () => runtime.current.execution.writerEpoch ?? null,
        admission,
        onFailed: (error) => settle.reject(error),
      })
      if (!controller) throw new OnlineRoomRefusal('loading')
      void controller.run().catch((error) => settle.reject(error))
      try {
        await attached
      } catch (error) {
        await controller.dispose().catch(() => undefined)
        throw error
      }
      const execution = made as LocalMultiplayerExecution | null
      if (!execution) {
        await controller.dispose().catch(() => undefined)
        throw new OnlineRoomRefusal('loading')
      }
      return {
        async close(reason) {
          await execution.close(reason)
          await controller.dispose()
        },
        closed: execution.closed,
      }
    }
  }, [stores, online])

  // Sair do painel encerra; perder a autoria (aula ao vivo) também.
  useEffect(() => () => void session?.leave(), [session])
  useEffect(() => {
    if (!author && session && session.state.room) void session.leave()
  }, [author, session])
  // Quem hospeda vê os pedidos chegando: lê agora e a cada 3 s, enquanto estiver na sala.
  const hosting = state.isHost && state.room !== null
  useEffect(() => {
    if (!session || !hosting) return
    void session.refreshRequests()
    const timer = setInterval(() => void session.refreshRequests(), REQUESTS_EVERY_MS)
    return () => clearInterval(timer)
  }, [session, hosting])
  const [copied, setCopied] = useState(false)

  const inRoom = state.room !== null && (state.phase === 'lobby' || state.phase === 'playing')
  const info = state.info
  const status =
    state.phase === 'opening'
      ? state.preparing
        ? t('online.preparing')
        : t('online.opening')
      : state.reconnecting
        ? t('online.reconnecting')
        : state.phase === 'playing'
          ? info?.status === 'paused'
            ? t('paused')
            : t('online.playing')
          : state.phase === 'lobby'
            ? t('online.lobby', {
                n: info?.players.length ?? 0,
                ready: info?.ready.length ?? 0,
              })
            : state.phase === 'closed'
              ? t('online.closed')
              : null

  return (
    <section
      className="flex flex-col gap-2 rounded-2xl border-2 border-sz-border p-3"
      aria-label={t('online.title')}
      data-multiplayer-online=""
      data-phase={state.phase}
    >
      <h3 className="m-0 text-sm font-bold text-sz-fg">{t('online.title')}</h3>
      <p className="m-0 text-xs leading-snug">{t('online.intro')}</p>
      {inRoom ? null : (
        <div className="flex flex-col gap-2">
          <div>
            <Button
              size="sm"
              disabled={!supported || !author || state.phase === 'opening'}
              onClick={() => void session?.open()}
            >
              {t('online.open')}
            </Button>
          </div>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void session?.join(code)
            }}
          >
            <label className="flex flex-col gap-1 text-xs">
              {t('online.joinLabel')}
              <input
                className="min-w-[18rem] rounded-lg border-2 border-sz-border bg-sz-surface px-2 py-1 text-sm text-sz-fg"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                spellCheck={false}
                autoComplete="off"
                data-online-code-input=""
              />
            </label>
            <Button
              size="sm"
              variant="ghost"
              type="submit"
              disabled={!author || code.trim() === '' || state.phase === 'opening'}
            >
              {t('online.join')}
            </Button>
          </form>
        </div>
      )}
      {state.room ? (
        <p className="m-0 text-xs">
          {t('online.code')}:{' '}
          <output className="select-all font-mono text-sz-fg" data-online-code="">
            {state.room.code}
          </output>{' '}
          <span className="text-sz-fg-soft">{t('online.codeHint')}</span>
        </p>
      ) : null}
      {hosting && inRoom ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div
            className="flex flex-col gap-2 rounded-xl border-2 border-sz-border p-3"
            data-online-invitation=""
          >
            <strong className="text-sm text-sz-fg">{t('online.invite.title')}</strong>
            <p className="m-0 text-xs leading-snug text-sz-fg-soft">{t('online.invite.intro')}</p>
            {state.invitation ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <output
                    className="max-w-[14rem] truncate rounded-lg bg-sz-surface-2 px-2 py-1 font-mono text-xs text-sz-fg"
                    data-online-invitation-code=""
                  >
                    {state.invitation.code}
                  </output>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const code = state.invitation?.code
                      if (!code) return
                      void navigator.clipboard?.writeText(code).then(() => setCopied(true))
                    }}
                  >
                    {copied ? t('online.invite.copied') : t('online.invite.copy')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCopied(false)
                      void session?.invite()
                    }}
                  >
                    {t('online.invite.again')}
                  </Button>
                </div>
                <span className="text-xs text-sz-fg-soft">
                  {t('online.invite.expires', { when: untilText(state.invitation.expiresAt) })}
                </span>
              </>
            ) : (
              <div>
                <Button size="sm" variant="ghost" onClick={() => void session?.invite()}>
                  {t('online.invite.create')}
                </Button>
              </div>
            )}
          </div>
          <div
            className="flex flex-col gap-2 rounded-xl border-2 border-sz-border p-3"
            data-online-requests=""
          >
            <strong className="text-sm text-sz-fg">
              {t('online.requests.title', { n: state.requests.length })}
            </strong>
            {state.requests.length === 0 ? (
              <p className="m-0 text-xs text-sz-fg-soft">{t('online.requests.empty')}</p>
            ) : (
              state.requests.map((request) => (
                <div key={request.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1">
                    <strong>{request.label}</strong>{' '}
                    <span className="text-sz-fg-soft">{askedText(request.createdAt)}</span>
                  </span>
                  <Button size="sm" onClick={() => void session?.decide(request.id, true)}>
                    {t('online.requests.approve')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void session?.decide(request.id, false)}
                  >
                    {t('online.requests.deny')}
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
      {hosting && inRoom && state.participants.length > 0 ? (
        <div
          className="flex flex-col gap-2 rounded-xl border-2 border-sz-border p-3"
          data-online-seated=""
        >
          <strong className="text-sm text-sz-fg">{t('online.seated.title')}</strong>
          {state.participants.map((person) => {
            const ready = info?.ready.includes(person.slot as never) ?? false
            return (
              <div
                key={person.profileId}
                className="flex items-center gap-2 text-sm"
                data-online-seat={person.slot}
              >
                <span className="grid size-6 place-items-center rounded-full bg-sz-accent text-xs font-bold text-white">
                  {person.slot}
                </span>
                <span className="flex-1">
                  {person.you && person.host
                    ? t('online.seated.you')
                    : (person.label ?? t('online.seated.slot', { n: person.slot }))}
                </span>
                <span className={ready ? 'font-bold text-sz-success' : 'text-sz-fg-soft'}>
                  {ready ? t('online.seated.ready') : t('online.seated.notReady')}
                </span>
                {person.you ? null : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void session?.remove(person.profileId)}
                  >
                    {t('online.seated.remove')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      ) : null}
      <p role="status" className="m-0 font-bold text-sz-fg" data-online-status="">
        {state.problem ? problemText(state.problem.code) : status}
      </p>
      {state.problem?.detail ? (
        <details className="text-xs">
          <summary className="cursor-pointer">{t('lab.details')}</summary>
          <pre className="m-0 whitespace-pre-wrap break-words">{state.problem.detail}</pre>
        </details>
      ) : null}
      {inRoom ? (
        <div className="flex flex-wrap gap-2">
          {state.phase === 'lobby' ? (
            <Button size="sm" variant="ghost" onClick={() => session?.ready()}>
              {t('online.ready')}
            </Button>
          ) : null}
          {state.isHost && state.phase === 'lobby' ? (
            <Button size="sm" onClick={() => session?.start()}>
              {t('online.start')}
            </Button>
          ) : null}
          {state.isHost && state.phase === 'playing' ? (
            info?.status === 'paused' ? (
              <Button size="sm" variant="ghost" onClick={() => session?.resume()}>
                {t('resume')}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => session?.pause()}>
                {t('pause')}
              </Button>
            )
          ) : null}
          {state.isHost && state.phase === 'playing' ? (
            <Button size="sm" variant="ghost" onClick={() => session?.restart()}>
              {t('restart')}
            </Button>
          ) : null}
          {state.isHost ? (
            <Button size="sm" variant="ghost" onClick={() => void session?.end()}>
              {t('online.end')}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => void session?.leave()}>
            {t('online.leave')}
          </Button>
        </div>
      ) : null}
      <div ref={screen} data-online-screen-host="" />
    </section>
  )
}
