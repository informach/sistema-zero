import * as Blockly from 'blockly/core'
import { primeSpeech, speak, stopSpeech } from '../core/deviceSpeech'

/**
 * "Segurar para ouvir" (faixa Faísca): segurar um bloco, na bancada ou na gaveta aberta, ou uma
 * gaveta da paleta, faz o Estúdio dizer o que ele faz (na voz do Zappy quando o host a liga e a
 * fala é toda do código; senão, na voz do aparelho: `core/deviceSpeech.ts`). Mexer o dedo antes do tempo é arrastar, não ouvir.
 *
 * O toque longo do Blockly abre o menu de contexto aos 750 ms; aos 600 ms este gancho cancela
 * esse menu (tem texto e não serve a quem ainda não lê), em qualquer lugar da bancada. Quando a
 * fala sai, o gesto do Blockly também é cancelado: soltar o dedo depois de ouvir não põe o bloco
 * da gaveta no programa, não abre o menu do campo nem fecha a gaveta.
 */
/** Uma fala, e se ela é toda do código (pode ir à voz do Zappy). Texto puro = voz do aparelho. */
export type HoldSpeech = string | { text: string; fixa: boolean }

export interface HoldToHearOptions {
  /** O que dizer de um bloco (null: não fala). */
  blockText(block: Blockly.Block): HoldSpeech | null
  /** O que dizer de uma gaveta, pelo nome dela (null: não fala). */
  categoryText(name: string): HoldSpeech | null
  /**
   * No toque, segurar na bancada fala E abre o menu do bloco logo depois (Explorador, 23/12/2026):
   * lá as crianças leem, e sem mouse o menu só existe assim (duplicar, colar, perguntar ao Zappy).
   */
  keepTouchMenu?: boolean
}

/** O texto de uma fala, para quem só precisa dele. */
export function holdSpeechText(speech: HoldSpeech | null): string | null {
  if (speech === null) return null
  return typeof speech === 'string' ? speech : speech.text
}

const HOLD_MS = 600
/** Quanto o dedo pode tremer sem virar arrastar (o `dragRadius` do Blockly é 5). */
const SLOP_PX = 10

/** O texto de quem está sob o dedo: um bloco (pelo `data-id`) ou uma gaveta da paleta. */
export function holdTarget(
  workspace: Blockly.WorkspaceSvg,
  target: Element | null,
  options: HoldToHearOptions,
): HoldSpeech | null {
  const blockElement = target?.closest('[data-id]')
  const id = blockElement?.getAttribute('data-id')
  if (id) {
    const block =
      workspace.getBlockById(id) ?? workspace.getFlyout()?.getWorkspace().getBlockById(id) ?? null
    if (block) return options.blockText(block)
  }
  const category = target?.closest('.blocklyToolboxCategory')
  const name = category?.querySelector('.blocklyToolboxCategoryLabel')?.textContent?.trim()
  return name ? options.categoryText(name) : null
}

export function attachHoldToHear(
  workspace: Blockly.WorkspaceSvg,
  options: HoldToHearOptions,
): () => void {
  const root = workspace.getInjectionDiv()
  let timer = 0
  let start: { x: number; y: number; id: number } | null = null
  const clear = () => {
    if (timer) window.clearTimeout(timer)
    timer = 0
    start = null
  }
  const onDown = (event: PointerEvent) => {
    clear()
    if (event.button > 0) return
    const target = event.target instanceof Element ? event.target : null
    start = { x: event.clientX, y: event.clientY, id: event.pointerId }
    // Dentro do gesto: o iPhone só deixa tocar o MP3 do Zappy num áudio destravado no toque.
    primeSpeech()
    const menu =
      options.keepTouchMenu === true &&
      event.pointerType !== 'mouse' &&
      !target?.closest('.blocklyFlyout, .blocklyToolboxCategory')
    timer = window.setTimeout(() => {
      timer = 0
      if (!menu) Blockly.Touch.longStop()
      const speech = holdTarget(workspace, target, options)
      const text = holdSpeechText(speech)
      if (!text) return
      if (!menu) {
        workspace.cancelCurrentGesture()
        workspace.getFlyout()?.getWorkspace().cancelCurrentGesture()
      }
      speak(text, { fixa: typeof speech !== 'string' && speech?.fixa === true })
    }, HOLD_MS)
  }
  const onMove = (event: PointerEvent) => {
    if (!start || event.pointerId !== start.id) return
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP_PX) clear()
  }
  root.addEventListener('pointerdown', onDown, true)
  window.addEventListener('pointermove', onMove, true)
  window.addEventListener('pointerup', clear, true)
  window.addEventListener('pointercancel', clear, true)
  return () => {
    clear()
    root.removeEventListener('pointerdown', onDown, true)
    window.removeEventListener('pointermove', onMove, true)
    window.removeEventListener('pointerup', clear, true)
    window.removeEventListener('pointercancel', clear, true)
    stopSpeech()
  }
}
