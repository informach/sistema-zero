/**
 * A sala online do laboratório (Etapa 6.4), na aba "Quatro jogadores": só aparece quando o host
 * passou o adaptador (`multiplayerOnline`, só a equipe). Abre a sala do projeto salvo na conta,
 * mostra o código para as outras pessoas da equipe e monta a tela do jogo da sala com a execução
 * online, no mesmo documento da prévia que a sala local usa. Os motores Python (o Turtle na MP-22 e o
 * Pygame Zero) rodam na execução Python protegida, com a admissão da partida online.
 */

import {
  createGatewayJoin,
  createHostSession,
  type HostSession,
} from '@sistemazero/multiplayer-client/host'
import { type JSX, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '#ui'
import { StudioStoresContext } from '../../../state/storesContext'
import { useStudioConfig } from '../../../studio/config'
import type { StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { useStudioExecution } from '../../../studio/observation'
import { useStudioRuntimeEnvironment } from '../../../studio/runtime-environment'
import { type SimulatorCopyKey, simulatorCopy, simulatorCopyKeys } from '../simulator/panelCopy'
import { labSourceKey } from './labInputs'
import {
  createOnlineLabSession,
  type OnlineLabSession,
  type OnlineLabState,
  OnlineRoomRefusal,
} from './labOnline'
import { presentOnlineRoomGame } from './onlinePresentation'
import { PlayerSeal } from './PlayerSeal'
import {
  isPlayTogetherKey,
  isPlayWithClassKey,
  playTogetherText,
  playWithClassText,
  shortInvitationLink,
} from './playTogetherCopy'

const t = simulatorCopy('pt-BR')
const KNOWN = new Set(simulatorCopyKeys('pt-BR'))

const isCopyKey = (key: string): key is SimulatorCopyKey => KNOWN.has(key)

function problemText(code: string, child: boolean, school: boolean): string {
  const own = `problem.${code}`
  if (school && isPlayWithClassKey(own)) return playWithClassText(own)
  if (child && isPlayTogetherKey(own)) return playTogetherText(own)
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

export function OnlineRoomSection({
  online,
  supported,
  variant = 'team',
}: {
  online: StudioMultiplayerOnline
  /** O projeto aberto abre a sala (Jogo 2D e os outros motores JavaScript do laboratório). */
  supported: boolean
  /**
   * `child` (MP-45, aba "Jogar junto"): o texto da criança, o convite como link e sem o código da
   * sala da equipe (nem "Entrar na sala" pelo código). `school` (Multiplayer na escola, aba "Jogar
   * com a turma"): como a da criança, sem convite nenhum; a sala aparece para os colegas da turma.
   * `team`: a sala da equipe, como sempre.
   */
  variant?: 'team' | 'child' | 'school'
}): JSX.Element {
  const school = variant === 'school'
  const child = variant === 'child' || school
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
        return presentOnlineRoomGame({
          target,
          session: host,
          artifact,
          signal,
          security: security.current,
          python: {
            environment: () => runtime.current.environment,
            canExecute: () => runtime.current.execution.editingAccess === 'author',
            writerEpoch: () => runtime.current.execution.writerEpoch ?? null,
          },
        })
      },
      unmount: () => screen.current?.replaceChildren(),
      onChange: setState,
    })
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
  // A criança recebe o convite já pronto ao abrir a sala (o link é a única forma de chamar alguém).
  const autoInvited = useRef<string | null>(null)
  const roomKey = state.room?.roomId ?? null
  useEffect(() => {
    if (!child || school || !session || !hosting || !roomKey || state.invitation) return
    if (autoInvited.current === roomKey) return
    autoInvited.current = roomKey
    void session.invite()
  }, [child, school, session, hosting, roomKey, state.invitation])
  const invitationLink = state.invitation
    ? (online.invitationLink?.(state.invitation.code) ?? state.invitation.code)
    : null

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
            ? child && state.isHost
              ? playTogetherText('lobby', {
                  n: info?.players.length ?? 0,
                  ready: info?.ready.length ?? 0,
                })
              : t('online.lobby', {
                  n: info?.players.length ?? 0,
                  ready: info?.ready.length ?? 0,
                })
            : state.phase === 'closed'
              ? t('online.closed')
              : null

  return (
    <section
      className="flex flex-col gap-2 rounded-2xl border-2 border-sz-border p-3"
      aria-label={
        school
          ? playWithClassText('section')
          : child
            ? playTogetherText('section')
            : t('online.title')
      }
      data-multiplayer-online=""
      data-variant={variant}
      data-phase={state.phase}
    >
      <h3 className="m-0 text-sm font-bold text-sz-fg">
        {school
          ? playWithClassText('title')
          : child
            ? playTogetherText('title')
            : t('online.title')}
      </h3>
      <p className="m-0 text-xs leading-snug">
        {school
          ? playWithClassText('intro')
          : child
            ? playTogetherText('intro')
            : t('online.intro')}
      </p>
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
          {child ? null : (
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
          )}
        </div>
      )}
      {state.room && !child ? (
        <p className="m-0 text-xs">
          {t('online.code')}:{' '}
          <output className="select-all font-mono text-sz-fg" data-online-code="">
            {state.room.code}
          </output>{' '}
          <span className="text-sz-fg-soft">{t('online.codeHint')}</span>
        </p>
      ) : null}
      <p role="status" className="m-0 font-bold text-sz-fg" data-online-status="">
        {state.problem ? problemText(state.problem.code, child, school) : status}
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
          {child && state.isHost ? null : (
            <Button size="sm" variant="ghost" onClick={() => void session?.leave()}>
              {t('online.leave')}
            </Button>
          )}
        </div>
      ) : null}
      <div ref={screen} data-online-screen-host="" />
      {/* Listas atualizadas durante a partida ficam depois dos controles e do jogo.
          Assim, a saída de alguém não move o botão sob o dedo de quem está tocando. */}
      {hosting && inRoom ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {school ? (
            <div
              className="flex flex-col gap-2 rounded-xl border-2 border-sz-border p-3"
              data-online-classroom=""
            >
              <strong className="text-sm text-sz-fg">{playWithClassText('class.title')}</strong>
              <p className="m-0 text-xs leading-snug text-sz-fg-soft">
                {online.classroom?.className
                  ? playWithClassText('class.text', { className: online.classroom.className })
                  : playWithClassText('class.textNoName')}
              </p>
            </div>
          ) : (
            <div
              className="flex flex-col gap-2 rounded-xl border-2 border-sz-border p-3"
              data-online-invitation=""
            >
              <strong className="text-sm text-sz-fg">{t('online.invite.title')}</strong>
              <p className="m-0 text-xs leading-snug text-sz-fg-soft">
                {child ? playTogetherText('invite.intro') : t('online.invite.intro')}
              </p>
              {state.invitation ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {child && invitationLink ? (
                      <output
                        className="max-w-[18rem] truncate rounded-lg bg-sz-surface-2 px-2 py-1 font-mono text-xs text-sz-fg"
                        aria-label={playTogetherText('invite.link')}
                        data-online-invitation-link={invitationLink}
                      >
                        {shortInvitationLink(invitationLink)}
                      </output>
                    ) : (
                      <output
                        className="max-w-[14rem] truncate rounded-lg bg-sz-surface-2 px-2 py-1 font-mono text-xs text-sz-fg"
                        data-online-invitation-code=""
                      >
                        {state.invitation.code}
                      </output>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const value = child ? invitationLink : state.invitation?.code
                        if (!value) return
                        void navigator.clipboard?.writeText(value).then(() => setCopied(true))
                      }}
                    >
                      {copied
                        ? t('online.invite.copied')
                        : child
                          ? playTogetherText('invite.copy')
                          : t('online.invite.copy')}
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
          )}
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
                    <span className="text-sz-fg-soft">
                      {school
                        ? playWithClassText('requests.class', { ago: askedText(request.createdAt) })
                        : child && request.otherFamily === false
                          ? playTogetherText('requests.family', {
                              ago: askedText(request.createdAt),
                            })
                          : askedText(request.createdAt)}
                    </span>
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
                {child ? (
                  <PlayerSeal slot={person.slot} size={28} />
                ) : (
                  <span className="grid size-6 place-items-center rounded-full bg-sz-accent text-xs font-bold text-white">
                    {person.slot}
                  </span>
                )}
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
                    className={child ? 'text-sz-error' : undefined}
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
    </section>
  )
}
