import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoomClock, type RoomClock } from './clock'
import { PLAYER_LOOK, PlayerBadge, PlayerWindow } from './PlayerWindow'
import { type SimulatorLocale, simulatorCopy } from './panelCopy'
import type { LocalRoomClient } from './roomClient'
import type { RoomSnapshot } from './roomProtocol'
import { movementValues, simulatorControls } from './rulesControls'
import {
  type LocalRoomConfig,
  NETWORK_PRESETS,
  type NetworkPresetId,
  PLAYER_SLOTS,
  type PlayerSlot,
} from './types'

/**
 * Painel de teste do Multiplayer: até quatro jogadores numa máquina só, com o kernel real
 * numa sala local (`openRoom`, que roda num Worker). Mostra a visão de cada vaga, deixa trocar
 * o jogador controlado (teclas 1 a 4, clique ou toque), mover (setas, W A S D ou botões de
 * toque), pedir ações, mudar a internet de cada um, pausar e recomeçar.
 *
 * Não é a tela do jogo nem a homologação de um motor: a legenda diz isso. Também não é a prévia
 * do Estúdio: ligar o simulador às prévias depende das MP-21/22.
 */

export interface MultiplayerSimulatorPanelProps {
  config: LocalRoomConfig
  openRoom: (config: LocalRoomConfig) => Promise<LocalRoomClient>
  locale?: SimulatorLocale
  /** Jogadores que já entram ao abrir. Padrão: 1 e 2. */
  initialPlayers?: readonly PlayerSlot[]
  /** Para quem hospeda o painel acompanhar a sala (fixture de navegador, ferramentas). */
  onSnapshot?: (snapshot: RoomSnapshot | null) => void
}

type Direction = 'up' | 'down' | 'left' | 'right'
const KEY_DIRECTION: Readonly<Record<string, Direction>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
}
const PRESETS = Object.keys(NETWORK_PRESETS) as NetworkPresetId[]

export function MultiplayerSimulatorPanel(props: MultiplayerSimulatorPanelProps) {
  // "Abrir de novo" monta a sala do zero (um Worker novo), sem reaproveitar estado.
  const [opening, setOpening] = useState(0)
  return <SimulatorRoom key={opening} {...props} onReopen={() => setOpening((n) => n + 1)} />
}

function SimulatorRoom({
  config,
  openRoom,
  locale = 'pt-BR',
  initialPlayers = [1, 2],
  onSnapshot,
  onReopen,
}: MultiplayerSimulatorPanelProps & { onReopen: () => void }) {
  const t = useMemo(() => simulatorCopy(locale), [locale])
  const controls = useMemo(() => simulatorControls(config.rules), [config.rules])
  const [client, setClient] = useState<LocalRoomClient | null>(null)
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null)
  const [phase, setPhase] = useState<'opening' | 'open' | 'closed'>('opening')
  const [focused, setFocused] = useState<PlayerSlot>(1)
  const [presets, setPresets] = useState<Record<PlayerSlot, NetworkPresetId>>({
    1: 'ideal',
    2: 'ideal',
    3: 'ideal',
    4: 'ideal',
  })
  const [pressed, setPressed] = useState<ReadonlySet<Direction>>(new Set())
  const clock = useRef<RoomClock | null>(null)
  const held = useRef(new Set<Direction>())
  /** Um toque de teclado no direcional: vale por um passo. */
  const pulse = useRef(new Set<Direction>())
  /** Quem está andando: ao soltar, a sala manda o controle parado (o kernel guarda a velocidade). */
  const moving = useRef<PlayerSlot | null>(null)
  const focusedRef = useRef(focused)
  focusedRef.current = focused
  const onSnapshotRef = useRef(onSnapshot)
  onSnapshotRef.current = onSnapshot
  const initialPlayersRef = useRef(initialPlayers)

  // Abre a sala (e fecha ao sair): um Worker por painel aberto.
  useEffect(() => {
    let alive = true
    let opened: LocalRoomClient | null = null
    let unsubscribe = () => {}
    setPhase('opening')
    openRoom(config)
      .then(async (room) => {
        opened = room
        if (!alive) {
          await room.dispose()
          return
        }
        unsubscribe = room.subscribe((next) => {
          setSnapshot(next)
          onSnapshotRef.current?.(next)
        })
        for (const slot of initialPlayersRef.current) await room.join(slot)
        if (!alive) return
        setClient(room)
        setPhase('open')
      })
      .catch((error) => {
        console.error('[multiplayer-simulator] a sala de teste não abriu', error)
        unsubscribe()
        void opened?.dispose().catch((closeError) => {
          console.error('[multiplayer-simulator] a sala não terminou de encerrar', closeError)
        })
        if (alive) setPhase('closed')
      })
    return () => {
      alive = false
      unsubscribe()
      clock.current?.stop()
      clock.current = null
      setClient(null)
      void opened?.dispose()
    }
  }, [config, openRoom])

  const status = snapshot?.stats.status ?? 'lobby'

  const step = useCallback(
    async (ticks: number) => {
      if (!client) return
      const slot = focusedRef.current
      const movement = controls.movement
      if (movement) {
        const pressedNow = new Set([...held.current, ...pulse.current])
        pulse.current.clear()
        const x = (pressedNow.has('right') ? 1 : 0) - (pressedNow.has('left') ? 1 : 0)
        const y = (pressedNow.has('up') ? 1 : 0) - (pressedNow.has('down') ? 1 : 0)
        const send = (target: PlayerSlot, direction: { x: number; y: number }) =>
          client.sendInput(target, {
            action: movement.action,
            values: movementValues({ dimension: controls.dimension, movement }, direction),
          })
        // Soltou a tecla (ou trocou de jogador): manda o controle parado uma vez.
        const stopped = moving.current
        if (stopped !== null && (stopped !== slot || !(x || y))) {
          moving.current = null
          if (snapshot?.views[stopped]) await send(stopped, { x: 0, y: 0 })
        }
        if ((x || y) && snapshot?.views[slot]) {
          await send(slot, { x, y })
          moving.current = slot
        }
      }
      await client.step(ticks)
    },
    [client, controls.movement, controls.dimension, snapshot?.views],
  )
  const stepRef = useRef(step)
  stepRef.current = step

  const runClock = useCallback(() => {
    clock.current?.stop()
    clock.current = createRoomClock({
      step: (ticks) => stepRef.current(ticks),
      onError: (error) => console.error('[multiplayer-simulator] a sala de teste parou', error),
    })
    clock.current.start()
  }, [])

  const act = useCallback(async (task: () => Promise<unknown>) => {
    try {
      await task()
    } catch (error) {
      console.error('[multiplayer-simulator]', error)
    }
  }, [])

  const start = () =>
    act(async () => {
      await client!.start()
      runClock()
    })
  const togglePause = () =>
    act(async () => {
      if (status === 'paused') {
        await client!.resume()
        runClock()
      } else {
        clock.current?.stop()
        await client!.pause()
      }
    })
  const restart = () =>
    act(async () => {
      clock.current?.stop()
      await client!.reset()
      await client!.start()
      runClock()
    })
  const close = () =>
    act(async () => {
      clock.current?.stop()
      await client?.dispose()
      setPhase('closed')
    })
  const toggleSeat = (slot: PlayerSlot, inRoom: boolean) =>
    act(() => (inRoom ? client!.leave(slot) : client!.join(slot)))
  const changeNetwork = (slot: PlayerSlot, preset: NetworkPresetId) =>
    act(async () => {
      setPresets((current) => ({ ...current, [slot]: preset }))
      await client!.injectNetwork(NETWORK_PRESETS[preset], slot)
    })
  const pressAction = (action: string) =>
    act(() => client!.sendAction(focusedRef.current, { action }))

  // Teclado: 1 a 4 escolhem o jogador; setas e W A S D andam enquanto a tecla está apertada.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (target.closest('select, input, textarea')) return
    if (/^[1-4]$/.test(event.key)) {
      setFocused(Number(event.key) as PlayerSlot)
      event.preventDefault()
      return
    }
    const direction = KEY_DIRECTION[event.key]
    if (direction && status === 'running') {
      held.current.add(direction)
      event.preventDefault()
    }
  }
  useEffect(() => {
    // A tecla é solta onde o foco estiver (mesmo fora do painel), e a janela que perde o foco
    // solta todas: o jogador nunca fica andando sozinho.
    const keyUp = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTION[event.key]
      if (direction) held.current.delete(direction)
    }
    const release = () => {
      held.current.clear()
      pulse.current.clear()
      setPressed(new Set())
    }
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', release)
    }
  }, [])

  const roster = new Set(snapshot?.stats.players ?? [])
  const waiting = new Set(snapshot?.stats.pendingJoins ?? [])
  const minimum = config.minimumPlayers ?? 2
  const statusText =
    phase === 'opening'
      ? t('opening')
      : phase === 'closed'
        ? t('closed')
        : status === 'failed'
          ? t('failed')
          : status === 'paused'
            ? t('paused')
            : status === 'running'
              ? t('running')
              : t('lobby')
  const pill =
    status === 'failed'
      ? 'error'
      : status === 'running'
        ? 'run'
        : status === 'paused'
          ? 'wait'
          : 'prep'

  const press = (direction: Direction, down: boolean) => {
    if (down) held.current.add(direction)
    else held.current.delete(direction)
    setPressed(new Set(held.current))
  }
  /** Enter ou Espaço num botão do direcional: um passo naquela direção, e depois para. */
  const tap = (direction: Direction) => {
    pulse.current.add(direction)
  }
  const pad = (direction: Direction, label: string, symbol: string) => (
    <button
      type="button"
      className="sz-pro-btn sz-pro-btn--icon sz-touch-target touch-none"
      aria-label={t(direction)}
      aria-pressed={pressed.has(direction)}
      disabled={status !== 'running'}
      onPointerDown={(event) => {
        // A native tap may end before the next simulation tick. Keep one pulse.
        pulse.current.add(direction)
        press(direction, true)
        try {
          // Segurar o dedo e arrastar para fora do botão continua valendo até soltar.
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Ponteiro que já não está ativo: o botão só não captura.
        }
      }}
      onPointerUp={() => press(direction, false)}
      onPointerCancel={() => {
        pulse.current.delete(direction)
        press(direction, false)
      }}
      onLostPointerCapture={() => press(direction, false)}
      onClick={(event) => {
        if (event.detail === 0) tap(direction)
      }}
      data-sz-mp-pad={direction}
      title={label}
    >
      <span aria-hidden="true">{symbol}</span>
    </button>
  )

  return (
    <section
      className="flex flex-col gap-3 bg-sz-bg p-3 text-sz-fg"
      aria-labelledby="sz-mp-sim-title"
      data-sz-mp-simulator=""
      onKeyDown={onKeyDown}
    >
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="sz-mp-sim-title" className="sz-ui-display m-0 text-xl">
            {t('title')}
          </h2>
          <span
            className={`sz-pro-pill sz-pro-pill--${pill}`}
            data-sz-mp-status={status}
            style={{ color: 'var(--color-sz-fg)' }}
          >
            {statusText}
          </span>
        </div>
        <p
          role="note"
          className="m-0 rounded-xl border-2 border-sz-border bg-sz-panel-soft px-3 py-2 text-sm font-bold"
          data-sz-mp-local-banner=""
        >
          {t('banner')}
        </p>
        <div className="flex flex-wrap gap-2">
          {status === 'lobby' ? (
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--primary sz-touch-target"
              disabled={!client || roster.size < minimum}
              onClick={start}
            >
              {t('start')}
            </button>
          ) : null}
          {status === 'running' || status === 'paused' ? (
            <button type="button" className="sz-pro-btn sz-touch-target" onClick={togglePause}>
              {status === 'paused' ? t('resume') : t('pause')}
            </button>
          ) : null}
          {status !== 'lobby' && phase === 'open' ? (
            <button type="button" className="sz-pro-btn sz-touch-target" onClick={restart}>
              {t('restart')}
            </button>
          ) : null}
          {phase === 'open' ? (
            <button type="button" className="sz-pro-btn sz-touch-target" onClick={close}>
              {t('close')}
            </button>
          ) : null}
          {phase === 'closed' ? (
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--primary sz-touch-target"
              onClick={onReopen}
            >
              {t('openAgain')}
            </button>
          ) : null}
        </div>
        {status === 'lobby' && roster.size < minimum ? (
          <p className="m-0 text-sm text-sz-fg-soft">{t('minimum', { n: minimum })}</p>
        ) : null}
      </header>

      <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">{t('players')}</legend>
        {PLAYER_SLOTS.map((slot) => (
          <button
            key={slot}
            type="button"
            className="sz-pro-btn sz-touch-target"
            aria-pressed={focused === slot}
            data-sz-mp-focus={slot}
            onClick={() => setFocused(slot)}
            style={
              focused === slot
                ? {
                    borderColor: PLAYER_LOOK[slot].fill,
                    boxShadow: `0 0 0 2px ${PLAYER_LOOK[slot].fill}`,
                  }
                : undefined
            }
          >
            <span aria-hidden="true">{PLAYER_LOOK[slot].symbol}</span>
            {t('player', { n: slot })}
            <span className="sr-only">{focused === slot ? `. ${t('you')}` : ''}</span>
          </button>
        ))}
      </fieldset>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PLAYER_SLOTS.map((slot) => {
          const inRoom = roster.has(slot)
          const seatStatus = inRoom ? t('playing') : waiting.has(slot) ? t('waiting') : t('out')
          return (
            <article
              key={slot}
              className="sz-pro-card flex flex-col gap-2 p-3"
              aria-label={t('player', { n: slot })}
              data-sz-mp-seat={slot}
              style={focused === slot ? { borderColor: PLAYER_LOOK[slot].fill } : undefined}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <PlayerBadge slot={slot} t={t} />
                <span className="text-sm text-sz-fg-soft">{seatStatus}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="sz-pro-btn sz-pro-btn--sm sz-touch-target"
                  disabled={!client || phase !== 'open' || status === 'failed'}
                  onClick={() => toggleSeat(slot, inRoom || waiting.has(slot))}
                  aria-label={`${inRoom || waiting.has(slot) ? t('leave') : t('join')}: ${t('player', { n: slot })}`}
                >
                  {inRoom || waiting.has(slot) ? t('leave') : t('join')}
                </button>
                <label className="flex items-center gap-1 text-sm">
                  <span className="sr-only">
                    {t('network', { name: t('player', { n: slot }) })}
                  </span>
                  <select
                    className="sz-touch-target rounded-lg border-2 border-sz-border bg-sz-panel px-2 py-1 text-sm text-sz-fg"
                    value={presets[slot]}
                    disabled={!client || phase !== 'open'}
                    onChange={(event) => changeNetwork(slot, event.target.value as NetworkPresetId)}
                    data-sz-mp-network={slot}
                  >
                    {PRESETS.map((preset) => (
                      <option key={preset} value={preset}>
                        {t(`net.${preset}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <PlayerWindow
                slot={slot}
                view={snapshot?.views[slot]}
                controls={controls}
                focused={focused === slot}
                t={t}
              />
            </article>
          )
        })}
      </div>

      <section
        aria-label={t('controls', { n: focused })}
        className="sz-pro-card flex flex-col gap-2 p-3"
        data-sz-mp-controls={focused}
      >
        <div className="flex items-center gap-2">
          <PlayerBadge slot={focused} t={t} />
          <span className="text-sm text-sz-fg-soft">{t('keysHint')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {controls.movement ? (
            <fieldset className="m-0 grid min-w-0 grid-cols-3 gap-1 border-0 p-0">
              <legend className="sr-only">{t('controls', { n: focused })}</legend>
              <span />
              {pad('up', t('up'), '▲')}
              <span />
              {pad('left', t('left'), '◀')}
              <span />
              {pad('right', t('right'), '▶')}
              <span />
              {pad('down', t('down'), '▼')}
              <span />
            </fieldset>
          ) : null}
          {controls.buttons.length ? (
            <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
              <legend className="sr-only">{t('actions')}</legend>
              {controls.buttons.map((action) => (
                <button
                  key={action}
                  type="button"
                  className="sz-pro-btn sz-touch-target"
                  disabled={status !== 'running' || !snapshot?.views[focused]}
                  onClick={() => pressAction(action)}
                  data-sz-mp-action={action}
                >
                  {t('runAction', { action })}
                </button>
              ))}
            </fieldset>
          ) : null}
        </div>
      </section>
      <p className="m-0 text-xs text-sz-fg-soft">{t('legend')}</p>
    </section>
  )
}
