import * as Blockly from 'blockly/core'

/**
 * "Segurar para ouvir" (faixa Faísca): segurar um bloco, na bancada ou na gaveta aberta, ou uma
 * gaveta da paleta, faz o Estúdio dizer o que ele faz com a voz do aparelho (`speechSynthesis`),
 * como o Jogo de Treino lê as perguntas. Mexer o dedo antes do tempo é arrastar, não ouvir.
 *
 * O toque longo do Blockly abre o menu de contexto aos 750 ms; aos 600 ms este gancho cancela
 * esse menu (tem texto e não serve a quem ainda não lê), em qualquer lugar da bancada. Quando a
 * fala sai, o gesto do Blockly também é cancelado: soltar o dedo depois de ouvir não põe o bloco
 * da gaveta no programa, não abre o menu do campo nem fecha a gaveta.
 */
export interface HoldToHearOptions {
  /** O que dizer de um bloco (null: não fala). */
  blockText(block: Blockly.Block): string | null
  /** O que dizer de uma gaveta, pelo nome dela (null: não fala). */
  categoryText(name: string): string | null
}

const HOLD_MS = 600
/** Quanto o dedo pode tremer sem virar arrastar (o `dragRadius` do Blockly é 5). */
const SLOP_PX = 10

export function speechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

function localPortugueseVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.localService && v.lang.toLowerCase() === 'pt-br') ??
      voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('pt')) ??
      null
    )
  } catch {
    return null
  }
}

export function speak(text: string): void {
  if (!speechAvailable() || !text) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'pt-BR'
    utterance.rate = 0.95
    // A voz do próprio aparelho, quando houver: a fala leva o nome dos desenhos da criança, e a voz
    // padrão do navegador pode ser um serviço remoto.
    const voice = localPortugueseVoice()
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  } catch {
    // Sem voz no aparelho: segurar não faz nada, e o resto do editor segue.
  }
}

/** O texto de quem está sob o dedo: um bloco (pelo `data-id`) ou uma gaveta da paleta. */
export function holdTarget(
  workspace: Blockly.WorkspaceSvg,
  target: Element | null,
  options: HoldToHearOptions,
): string | null {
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
    timer = window.setTimeout(() => {
      timer = 0
      Blockly.Touch.longStop()
      const text = holdTarget(workspace, target, options)
      if (!text) return
      workspace.cancelCurrentGesture()
      workspace.getFlyout()?.getWorkspace().cancelCurrentGesture()
      speak(text)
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
    if (speechAvailable()) window.speechSynthesis.cancel()
  }
}
