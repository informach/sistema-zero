import * as Blockly from 'blockly/core'

/**
 * O retorno do encaixe na Faísca (L3 da proposta do canvas, A3, 15/12/2026):
 *
 * - o bloco que a criança encaixou dá um quique curto (classe `sz-encaixe` por `SNAP_BOUNCE_MS`;
 *   a animação é CSS, com `translate`, que se soma ao `transform` do SVG, e só sem
 *   `prefers-reduced-motion`);
 * - um "toc" curto pelo Web Audio, que respeita o som desligado do Estúdio (`isMuted`);
 * - a lixeira cresce e fica vermelha enquanto um bloco está por cima dela (`sz-lixeira-perto`).
 *
 * Só o gesto conta: carga, desfazer e a Ponte não quicam (o evento precisa `recordUndo` e não
 * pode vir do desfazer).
 */
export const SNAP_BOUNCE_CLASS = 'sz-encaixe'
export const SNAP_BOUNCE_MS = 360
export const TRASH_NEAR_CLASS = 'sz-lixeira-perto'
/**
 * Na injeção do editor, com um bloco sobre a lixeira. O Blockly 12 arrasta o bloco numa camada
 * própria POR CIMA do workspace (`svg.blocklyBlockDragSurface`, z-index 80), então a lixeira, no
 * SVG de baixo, nunca fica à frente dele: o CSS deixa a camada translúcida e a lixeira acesa
 * aparece através do bloco.
 */
export const OVER_TRASH_CLASS = 'sz-sobre-lixeira'

export interface SnapFeedbackOptions {
  isMuted: () => boolean
  /** Toca o "toc" (trocável nos testes; o padrão é o Web Audio). */
  playClick?: () => void
}

/** É um encaixe feito pela criança agora? (move com `connect`, gravado no desfazer) */
export function isUserSnap(event: Blockly.Events.Abstract): event is Blockly.Events.BlockMove {
  if (event.type !== Blockly.Events.BLOCK_MOVE) return false
  const move = event as Blockly.Events.BlockMove
  if (!move.recordUndo || !move.newParentId) return false
  return Array.isArray(move.reason) && move.reason.includes('connect')
}

let audio: AudioContext | null = null

/** Um "toc" de madeira, 70 ms. Sem Web Audio (ou bloqueado), nada. */
export function playSnapClick(): void {
  try {
    const Ctx =
      globalThis.AudioContext ??
      (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    audio ??= new Ctx()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    const now = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(880, now)
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.06)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)
    osc.connect(gain).connect(audio.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  } catch {
    // Som é enfeite: nunca atrapalha o encaixe.
  }
}

type TrashTarget = {
  onDragEnter: (dragElement: unknown) => void
  onDragExit: (dragElement: unknown) => void
  onDrop: (dragElement: unknown) => void
}

export function attachSnapFeedback(
  workspace: Blockly.WorkspaceSvg,
  options: SnapFeedbackOptions,
): () => void {
  const play = options.playClick ?? playSnapClick
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const listener = (event: Blockly.Events.Abstract) => {
    if (!isUserSnap(event) || !event.blockId) return
    const block = workspace.getBlockById(event.blockId) as Blockly.BlockSvg | null
    if (!block || typeof block.addClass !== 'function') return
    clearTimeout(timers.get(block.id))
    block.removeClass(SNAP_BOUNCE_CLASS)
    // Força o recomeço da animação quando o mesmo bloco encaixa de novo logo em seguida.
    void block.getSvgRoot().getBoundingClientRect?.()
    block.addClass(SNAP_BOUNCE_CLASS)
    timers.set(
      block.id,
      setTimeout(() => {
        timers.delete(block.id)
        if (!block.isDisposed()) block.removeClass(SNAP_BOUNCE_CLASS)
      }, SNAP_BOUNCE_MS),
    )
    if (!options.isMuted()) play()
  }
  workspace.addChangeListener(listener)

  // A lixeira: os ganchos de alvo de arraste da própria instância (o Blockly chama ao entrar, ao
  // sair e ao soltar). Ela pode não existir (`trashcan: false`).
  const trash = workspace.trashcan as unknown as (TrashTarget & object) | null
  const trashGroup = workspace.getParentSvg().querySelector<SVGGElement>('.blocklyTrash')
  const restore: (() => void)[] = []
  if (trash && trashGroup) {
    const injection = workspace.getInjectionDiv?.() ?? null
    const near = (on: boolean) => {
      trashGroup.classList.toggle(TRASH_NEAR_CLASS, on)
      injection?.classList.toggle(OVER_TRASH_CLASS, on)
    }
    for (const [hook, on] of [
      ['onDragEnter', true],
      ['onDragExit', false],
      ['onDrop', false],
    ] as const) {
      const original = trash[hook]
      trash[hook] = function (this: unknown, dragElement: unknown) {
        near(on)
        return original.call(this, dragElement)
      }
      restore.push(() => {
        trash[hook] = original
      })
    }
    restore.push(() => near(false))
  }

  return () => {
    workspace.removeChangeListener(listener)
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
    for (const undo of restore) undo()
  }
}
