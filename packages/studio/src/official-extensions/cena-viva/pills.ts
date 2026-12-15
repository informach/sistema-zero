/**
 * Os campos dos blocos da Cena Viva em pílula branca (L3 da proposta do canvas da Faísca,
 * 15/12/2026), na Faísca e no Explorador: a escolha mostra a figura na COR da gaveta sobre o
 * branco (A1), a quantidade vira número com barras (F9) e o menu abre em grade de toques de 72 px
 * (as setas em cruz). Segurar um item do menu diz o nome dele (F9), sem escolhê-lo.
 *
 * Só a aparência: os valores dos campos, a IR e o código não mudam. O workspace pede pela marca
 * `__szCenaPills` (posta pelo editor, como a `__szBlockWords`); sem ela os blocos ficam como sempre
 * (figura branca no campo escuro), e o mesmo projeto abre igual nas outras faixas.
 */
import * as Blockly from 'blockly/core'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { CENA_DRAWERS, cenaEntryOfBlock } from './catalog'
import { CENA_DOTS } from './icons'

interface PillsWorkspace {
  __szCenaPills?: boolean
  targetWorkspace?: PillsWorkspace | null
}

export function cenaPillsOn(workspace: unknown): boolean {
  const ws = workspace as PillsWorkspace | null | undefined
  return Boolean(ws?.__szCenaPills ?? ws?.targetWorkspace?.__szCenaPills)
}

const SVG_PREFIX = 'data:image/svg+xml;charset=utf-8,'
const svgUrl = (svg: string) => `${SVG_PREFIX}${encodeURIComponent(svg)}`

/** A figura branca da Cena Viva pintada na cor da gaveta (as outras cores da figura ficam). */
export function tintCenaIcon(src: string, colour: string): string {
  if (!src.startsWith(SVG_PREFIX)) return src
  const svg = decodeURIComponent(src.slice(SVG_PREFIX.length))
  return svgUrl(svg.replace(/#ffffff\b/gi, colour))
}

/**
 * Quantidade como número grande com o mesmo número de barras embaixo (F9): a criança que já
 * reconhece o numeral o lê; a que ainda conta, conta as barras.
 */
export function cenaCountIcon(count: number, colour: string): string {
  const bars = Math.max(1, Math.min(4, count))
  const width = 6
  const gap = 3
  const total = bars * width + (bars - 1) * gap
  const start = (48 - total) / 2
  let body = `<text x="24" y="27" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="28" font-weight="900" fill="${colour}">${count}</text>`
  for (let i = 0; i < bars; i++)
    body += `<rect x="${start + i * (width + gap)}" y="34" width="${width}" height="9" rx="2" fill="${colour}"/>`
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${body}</svg>`,
  )
}

const DOT_COUNT = new Map<string, number>(
  (Object.entries(CENA_DOTS) as [string, string][]).map(([count, src]) => [src, Number(count)]),
)

type ImageOption = [Blockly.ImageProperties, string]

/** As opções de um campo de escolha no jeito da pílula (figura tingida; quantidade em número). */
export function cenaPillOptions(
  options: readonly (readonly [unknown, string])[],
  colour: string,
): ImageOption[] | null {
  const out: ImageOption[] = []
  for (const [content, value] of options) {
    if (!content || typeof content !== 'object' || !('src' in content)) return null
    const image = content as Blockly.ImageProperties
    const count = DOT_COUNT.get(image.src)
    out.push([
      {
        ...image,
        src: count === undefined ? tintCenaIcon(image.src, colour) : cenaCountIcon(count, colour),
      },
      value,
    ])
  }
  return out
}

export const CENA_MENU_CLASS = 'sz-cv-menu'
export const CENA_MENU_CROSS_CLASS = 'sz-cv-menu--cruz'

const MENU_HOLD_MS = 600
const MENU_SLOP_PX = 10

function sayAloud(text: string): void {
  if (speechAvailable()) speak(text)
}

/**
 * Segurar um item do menu aberto diz o nome dele (F9 do canvas da Faísca): o `alt` da figura, ou
 * o texto do item. Depois da fala, o soltar não chega ao menu (o Blockly escolhe no `pointerup`):
 * ouvir não troca a escolha. Devolve quem desliga.
 */
export function holdMenuToHear(
  content: HTMLElement,
  say: (text: string) => void = sayAloud,
): () => void {
  let timer = 0
  let start: { x: number; y: number } | null = null
  let heard = false
  const clear = () => {
    if (timer) window.clearTimeout(timer)
    timer = 0
    start = null
  }
  const onDown = (event: PointerEvent) => {
    clear()
    heard = false
    if (event.button > 0) return
    const item = event.target instanceof Element ? event.target.closest('.blocklyMenuItem') : null
    const name = item?.querySelector('img')?.alt || item?.textContent?.trim()
    if (!name) return
    start = { x: event.clientX, y: event.clientY }
    timer = window.setTimeout(() => {
      timer = 0
      heard = true
      say(name)
    }, MENU_HOLD_MS)
  }
  const onMove = (event: PointerEvent) => {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MENU_SLOP_PX)
      clear()
  }
  const onUp = (event: PointerEvent) => {
    clear()
    if (!heard) return
    heard = false
    event.preventDefault()
    event.stopPropagation()
  }
  content.addEventListener('pointerdown', onDown, true)
  content.addEventListener('pointermove', onMove, true)
  content.addEventListener('pointerup', onUp, true)
  content.addEventListener('pointercancel', clear, true)
  return () => {
    clear()
    content.removeEventListener('pointerdown', onDown, true)
    content.removeEventListener('pointermove', onMove, true)
    content.removeEventListener('pointerup', onUp, true)
    content.removeEventListener('pointercancel', clear, true)
  }
}

interface DropdownInternals {
  showEditor_?: (event?: Event) => void
  dropdownDispose_?: () => void
}

/** O menu aberto de um campo da Cena Viva ganha a classe (grade branca) e a cor da gaveta. */
function markMenu(field: Blockly.FieldDropdown, colour: string, cross: boolean): void {
  const internals = field as unknown as DropdownInternals
  const show = internals.showEditor_
  const dispose = internals.dropdownDispose_
  if (typeof show !== 'function' || typeof dispose !== 'function') return
  let stopHearing: (() => void) | null = null
  const unmark = () => {
    stopHearing?.()
    stopHearing = null
    const div = Blockly.DropDownDiv.getContentDiv()?.parentElement
    div?.classList.remove(CENA_MENU_CLASS, CENA_MENU_CROSS_CLASS)
    div?.style.removeProperty('--sz-cv-cor')
  }
  internals.showEditor_ = function (this: Blockly.FieldDropdown, event?: Event) {
    // Depois de abrir: ao mostrar, o Blockly refaz as classes do menu.
    show.call(this, event)
    const div = Blockly.DropDownDiv.getContentDiv()?.parentElement
    div?.classList.add(CENA_MENU_CLASS)
    div?.classList.toggle(CENA_MENU_CROSS_CLASS, cross)
    div?.style.setProperty('--sz-cv-cor', colour)
    stopHearing?.()
    const content = Blockly.DropDownDiv.getContentDiv()
    stopHearing = content ? holdMenuToHear(content) : null
    // A grade muda o tamanho do menu: o Blockly o reposiciona junto do campo.
    Blockly.DropDownDiv.repositionForWindowResize?.()
  }
  internals.dropdownDispose_ = function (this: Blockly.FieldDropdown) {
    unmark()
    dispose.call(this)
  }
}

/**
 * Aplica o jeito da pílula num bloco da Cena Viva ao nascer (chamado pela extensão do bloco).
 * Bloco de fora do catálogo, ou workspace sem a marca: nada.
 */
export function applyCenaPills(block: Blockly.Block): void {
  if (!cenaPillsOn(block.workspace)) return
  const entry = cenaEntryOfBlock(block.type)
  const colour = CENA_DRAWERS.find((drawer) => drawer.id === entry?.drawer)?.colour
  if (!entry || !colour) return
  for (const input of block.inputList)
    for (const field of input.fieldRow) {
      if (!(field instanceof Blockly.FieldDropdown)) continue
      const options = cenaPillOptions(
        field.getOptions(false) as unknown as readonly (readonly [unknown, string])[],
        colour,
      )
      if (options) field.setOptions(options)
      markMenu(field, colour, field.name === 'SETA')
    }
}
