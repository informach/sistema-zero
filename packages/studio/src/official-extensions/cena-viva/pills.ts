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
import { personalIdOf } from '../../asset-library/personalAssetMerge'
import { FieldActorPicker } from '../../blockly/fields/FieldActorPicker'
import { primeSpeech, speak, speechAvailable } from '../../core/deviceSpeech'
import type { ProjectAsset } from '../../core/projectAssets'
import { CENA_READY_ART } from './art'
import { cenaActorPoseArt, drawingPoseCount, posePreviews } from './assetPicture'
import { usesTableStage } from './blocks'
import { CENA_BLOCKS, CENA_DRAWERS, CENA_TABLE_DIRECTIONS, cenaEntryOfBlock } from './catalog'
import { CENA_BELLS, CENA_DOTS, CENA_ICONS, CENA_STAR_COUNTS } from './icons'
import { CENA_STARTER_ACTOR } from './stageGrid'

export { cenaActorPoseArt } from './assetPicture'

interface PillsWorkspace {
  __szCenaPills?: boolean
  __szCenaExplorador?: boolean
  __szCenaEditPose?: (id: string) => void
  __szAssets?: () => ProjectAsset[]
  targetWorkspace?: PillsWorkspace | null
}

export function cenaPillsOn(workspace: unknown): boolean {
  const ws = workspace as PillsWorkspace | null | undefined
  return Boolean(ws?.__szCenaPills ?? ws?.targetWorkspace?.__szCenaPills)
}

const SVG_PREFIX = 'data:image/svg+xml;charset=utf-8,'
const svgUrl = (svg: string) => `${SVG_PREFIX}${encodeURIComponent(svg)}`
const svgOf = (src: string) =>
  src.startsWith(SVG_PREFIX) ? decodeURIComponent(src.slice(SVG_PREFIX.length)) : null

/** O azul-escuro dos números e das palavras dentro da pílula (canvas de 15/12/2026). */
export const CENA_PILL_INK = '#0f1a33'
const FONT = 'Arial,Helvetica,sans-serif'

/**
 * A cor das figuras dentro da pílula, um tom mais escuro que a gaveta (no branco, a cor da gaveta
 * pura some no amarelo), e a cor das marcas que contam (bolinhas, quadradinhos, estrelinhas).
 */
const PILL_TINT: Readonly<Record<string, string>> = {
  quando: '#8a5a00',
  mover: '#1f57c4',
  jeito: '#5d33b8',
  som: '#a62a5e',
  repetir: '#a8500a',
  cena: '#0e7546',
}
const MARK_COLOUR: Readonly<Record<string, string>> = { quando: '#c98a00' }

/** A figura branca da Cena Viva pintada na cor da gaveta (as outras cores da figura ficam). */
export function tintCenaIcon(src: string, colour: string): string {
  const svg = svgOf(src)
  if (svg === null) return src
  return svgUrl(svg.replace(/#ffffff\b/gi, colour))
}

const svg = (width: number, body: string, height = 48) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  )

/** Uma figura 48 × 48 da Cena Viva dentro de outra, no lugar e no tamanho pedidos. */
function nested(src: string, x: number, y: number, size: number): string {
  const inner = svgOf(src)
  if (inner === null) return ''
  return inner.replace(
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="48" height="48"/,
    `<svg x="${x}" y="${y}" width="${size}" height="${size}"`,
  )
}

/** Largura aproximada de uma palavra em Arial Bold (o SVG de imagem não mede texto). */
const NARROW = new Set('iljtfrI.,:; '.split(''))
const WIDE = new Set('mwMW'.split(''))
export function arialBoldWidth(text: string, size: number): number {
  let em = 0
  for (const char of text)
    em += NARROW.has(char)
      ? 0.31
      : WIDE.has(char)
        ? 0.9
        : char === char.toLocaleUpperCase('pt-BR') && char !== char.toLocaleLowerCase('pt-BR')
          ? 0.72
          : 0.6
  return Math.ceil(em * size)
}

const word = (x: number, text: string, size: number, y = 24) =>
  `<text x="${x}" y="${y}" dominant-baseline="central" font-family="${FONT}" font-size="${size}" font-weight="700" fill="${CENA_PILL_INK}" textLength="${arialBoldWidth(text, size)}" lengthAdjust="spacingAndGlyphs">${text}</text>`

const numeral = (x: number, count: number, size: number, y: number) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-size="${size}" font-weight="900" fill="${CENA_PILL_INK}">${count}</text>`

const STAR_PATH = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z'
const star = (x: number, y: number, size: number, colour: string) =>
  `<g transform="translate(${x} ${y}) scale(${size / 48})"><path d="${STAR_PATH}" fill="${colour}"/></g>`

/** Como a quantidade aparece: bolinhas embaixo (Repetir), quadradinhos ou estrelinhas ao lado. */
export type CenaCountStyle = 'dot' | 'bar' | 'star' | 'dotSide'

/**
 * Quantidade como número azul-escuro com as marcas na cor da gaveta (F9; canvas de 15/12/2026):
 * a criança que já reconhece o numeral o lê; a que ainda conta, conta as marcas.
 */
export function cenaCountIcon(
  count: number,
  colour: string,
  style: CenaCountStyle = 'dot',
): string {
  const marks = Math.max(0, Math.min(style === 'bar' ? 5 : 4, count))
  if (style === 'bar') {
    // Cinco casas (a largura do palco): quadradinhos menores, para a pílula não esticar.
    const side = marks > 4 ? 11 : 14
    const step = marks > 4 ? 14 : 18
    let body = numeral(12, count, 34, 25)
    for (let i = 0; i < marks; i++)
      body += `<rect x="${30 + i * step}" y="${24 - side / 2}" width="${side}" height="${side}" rx="3" fill="${colour}"/>`
    return svg(30 + marks * step, body)
  }
  if (style === 'star') {
    if (marks === 0) return svg(28, numeral(14, count, 34, 25))
    let body = numeral(12, count, 34, 25)
    for (let i = 0; i < marks; i++) body += star(28 + i * 17, 16, 16, colour)
    return svg(28 + marks * 17, body)
  }
  if (style === 'dotSide') {
    let body = numeral(12, count, 32, 25)
    for (let i = 0; i < marks; i++) {
      const column = Math.floor(i / 3)
      const row = i % 3
      body += `<circle cx="${31 + column * 12}" cy="${13 + row * 11}" r="4.5" fill="${colour}"/>`
    }
    return svg(marks > 3 ? 50 : 38, body)
  }
  const width = 48
  const total = marks * 10 + (marks - 1) * 4
  let body = numeral(24, count, 30, 18)
  for (let i = 0; i < marks; i++)
    body += `<circle cx="${(width - total) / 2 + 5 + i * 14}" cy="40" r="5" fill="${colour}"/>`
  return svg(width, body)
}

/** O Esperar: o cronômetro laranja e a palavra (Pouco, Mais, Bastante) ou o tempo ("0,5 s"). */
export function cenaWaitIcon(text: string, stopwatchColour = '#e0701a'): string {
  const icon = nested(tintCenaIcon(CENA_ICONS.cronometro, stopwatchColour), 0, 6, 36)
  return svg(42 + arialBoldWidth(text, 22), icon + word(42, text, 22))
}

/** A nota: o sino da cor da nota com contorno escuro, e o nome dela ao lado (sem nome: só o sino). */
export function cenaNoteIcon(bellSrc: string, text?: string): string {
  const bell = nested(tintCenaIcon(bellSrc, CENA_PILL_INK), 0, 4, 40)
  if (!text) return svg(40, bell)
  return svg(46 + arialBoldWidth(text, 22), bell + word(46, text, 22))
}

/** Uma figura da gaveta, um pouco menor, no meio da pílula (a pílula respira em volta). */
function framedIcon(src: string, colour: string): string {
  return svg(44, nested(tintCenaIcon(src, colour), 2, 4, 40))
}

const DOT_COUNT = new Map<string, number>(
  (Object.entries(CENA_DOTS) as [string, string][]).map(([count, src]) => [src, Number(count)]),
)
const STAR_COUNT = new Map<string, number>(
  (Object.entries(CENA_STAR_COUNTS) as [string, string][]).map(([count, src]) => [
    src,
    Number(count),
  ]),
)
const BELL_WORDS = new Map<string, string>([
  [CENA_BELLS.do, 'Dó'],
  [CENA_BELLS.mi, 'Mi'],
  [CENA_BELLS.sol, 'Sol'],
])

/** O Esperar no motor (`WAIT_MS` de `runtimeEngine.ts`): Pouco é meio segundo. */
const WAIT_WORDS: Readonly<Record<string, readonly [word: string, time: string]>> = {
  '1': ['Pouco', '0,5 s'],
  '2': ['Mais', '1 s'],
  '3': ['Bastante', '2 s'],
}

/** As palavras embaixo de cada quadrado do menu (só no que não é número). */
const MENU_WORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  SETA: { direita: 'direita', esquerda: 'esquerda', cima: 'cima', baixo: 'baixo' },
  VEZES: { sempre: 'sempre' },
  COND: {
    'luz-acesa': 'acesa',
    'luz-apagada': 'apagada',
    'estrelas-0': 'estrelas',
    'estrelas-1': 'estrelas',
    'estrelas-2': 'estrelas',
    'estrelas-3': 'estrelas',
  },
}

type ImageOption = [Blockly.ImageProperties, string]

/** O que o menu aberto mostra no quadrado de cada escolha. */
export interface CenaMenuLook {
  /** Outra figura no menu (o Esperar mostra o tempo de verdade); sem ela, a da pílula. */
  src?: string
  /** A palavra embaixo do quadrado. */
  word?: string
}

export interface CenaPillLook {
  options: ImageOption[]
  menu: Map<string, CenaMenuLook>
}

const countStyle = (fieldName: string): CenaCountStyle =>
  fieldName === 'CASAS' ? 'bar' : fieldName === 'VEZES' ? 'dot' : 'star'

/**
 * As opções de um campo de escolha no jeito da pílula: figura tingida e menor, quantidade em
 * número com marcas, o Esperar com o cronômetro e a palavra, a nota com o sino e o nome.
 */
export function cenaPillLook(
  options: readonly (readonly [unknown, string])[],
  drawer: string,
  fieldName = '',
): CenaPillLook | null {
  const tint = PILL_TINT[drawer]
  const colour = CENA_DRAWERS.find((d) => d.id === drawer)?.colour
  if (!tint || !colour) return null
  const mark = MARK_COLOUR[drawer] ?? colour
  const out: ImageOption[] = []
  const menu = new Map<string, CenaMenuLook>()
  for (const [content, value] of options) {
    if (!content || typeof content !== 'object' || !('src' in content)) return null
    const image = content as Blockly.ImageProperties
    const words = MENU_WORDS[fieldName]
    let src: string
    let look: CenaMenuLook = { word: words?.[value] }
    const count = DOT_COUNT.get(image.src)
    const stars = STAR_COUNT.get(image.src)
    const bell = BELL_WORDS.get(image.src)
    if (fieldName === 'T' && WAIT_WORDS[value]) {
      const [name, time] = WAIT_WORDS[value]
      src = cenaWaitIcon(name)
      look = { src: cenaWaitIcon(time), word: name }
    } else if (bell) {
      src = cenaNoteIcon(image.src, bell)
      look = { src: cenaNoteIcon(image.src), word: bell }
    } else if (count !== undefined) {
      const style = countStyle(fieldName)
      src = cenaCountIcon(count, mark, style)
      if (style === 'dot') look = { ...look, src: cenaCountIcon(count, mark, 'dotSide') }
    } else if (stars !== undefined) {
      src = cenaCountIcon(stars, mark, 'star')
    } else {
      src = framedIcon(image.src, tint)
      look = { word: words ? words[value] : image.alt || undefined }
    }
    const size = svgSize(src)
    out.push([{ ...image, src, width: size.width, height: size.height }, value])
    menu.set(value, look)
  }
  return { options: out, menu }
}

/** As opções no jeito da pílula (compatível com quem só quer as figuras). */
export function cenaPillOptions(
  options: readonly (readonly [unknown, string])[],
  colour: string,
): ImageOption[] | null {
  const drawer = CENA_DRAWERS.find((d) => d.colour === colour)?.id ?? 'mover'
  return cenaPillLook(options, drawer)?.options ?? null
}

function svgSize(src: string): { width: number; height: number } {
  const match = /width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/.exec(svgOf(src) ?? '')
  return { width: Number(match?.[1] ?? 48), height: Number(match?.[2] ?? 48) }
}

/** A setinha "V" azul-escura da pílula (no lugar do triângulo cinza do Blockly). */
export const CENA_CHEVRON = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="${CENA_PILL_INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
)

export const CENA_MENU_CLASS = 'sz-cv-menu'
export const CENA_MENU_CROSS_CLASS = 'sz-cv-menu--cruz'

const MENU_HOLD_MS = 600
const MENU_SLOP_PX = 10

let platformWords: ReadonlySet<string> | null = null

/**
 * A palavra é da PLATAFORMA (rótulo de uma escolha do catálogo, nome de bloco, arte pronta, o
 * Zappy do começo, a pose)? Só assim o item do menu vai à voz do Zappy: o nome de um desenho do
 * projeto foi a criança que escreveu, e nunca sai do aparelho (`core/deviceSpeech.ts`).
 */
export function isCenaPlatformWord(text: string): boolean {
  if (!platformWords) {
    const words = new Set<string>([
      CENA_STARTER_ACTOR,
      'pose um',
      'pose dois',
      'pose três',
      'pose quatro',
      'Fazer outra pose no Pinta',
    ])
    for (const entry of CENA_BLOCKS) {
      words.add(entry.word)
      for (const part of entry.parts)
        for (const option of part.options ?? []) words.add(option.label)
    }
    for (const arrow of CENA_TABLE_DIRECTIONS) words.add(arrow.label)
    for (const art of CENA_READY_ART) words.add(art.label)
    platformWords = words
  }
  return platformWords.has(text)
}

function sayAloud(text: string): void {
  if (speechAvailable()) speak(text, { fixa: isCenaPlatformWord(text) })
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
    primeSpeech()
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
  createSVGArrow_?: () => void
  svgArrow?: SVGElement | null
}

const MENU_WORD_CLASS = 'sz-cv-menu-palavra'

/** As palavras do menu do Trocar pose (a figura de cada quadrado é o próprio personagem). */
const POSE_WORDS = new Map<string, CenaMenuLook>([
  ['1', { word: 'pose 1' }],
  ['2', { word: 'pose 2' }],
  ['3', { word: 'pose 3' }],
  ['4', { word: 'pose 4' }],
])

interface DropdownSelection {
  selectedOption?: Blockly.MenuOption
}

const ADD_POSE = svg(
  48,
  '<circle cx="24" cy="24" r="21" fill="#e1edff"/><path stroke="#225cc0" stroke-width="5" stroke-linecap="round" d="M24 12v24M12 24h24"/>',
)
const POSE_NAMES = ['um', 'dois', 'três', 'quatro']

/** O desenho vem do chapéu atual. A ação de criar outra pose nunca vira um valor de programa. */
function dressPoseField(
  field: Blockly.FieldDropdown,
  fallback: ImageOption[],
  words: Map<string, CenaMenuLook>,
): void {
  const block = field.getSourceBlock()
  if (!block) return
  const ws = block.workspace as PillsWorkspace
  const max = ws.__szCenaExplorador ? 4 : 2
  let createFor: string | null = null
  const dropdown = field as unknown as {
    onItemSelected_: (menu: unknown, item: { getValue: () => unknown }) => void
  }
  const choose = dropdown.onItemSelected_
  dropdown.onItemSelected_ = function (menu, item) {
    if (item.getValue() === '2' && createFor && ws.__szCenaEditPose) {
      const id = createFor
      const current = projectAssetsOf(block).find((asset) => asset.name === actorOf(block))
      if (current && personalIdOf(current) === id && drawingPoseCount(current) === 1) {
        field.setValue('2')
        ws.__szCenaEditPose(id)
        return
      }
    }
    choose.call(this, menu, item)
  }
  let shownFor: string | null | undefined
  let previewAsset: ProjectAsset | undefined
  let pictures: readonly string[] | undefined
  const options = (): ImageOption[] => {
    const source = field.getSourceBlock()
    const who = actorOf(source)
    const assets = projectAssetsOf(source)
    const asset = assets.find((item) => item.name === who)
    const linked = asset?.kind === 'image' && asset.libOrigin === 'pinta'
    const total =
      asset?.kind === 'image' && (linked || asset.sprite)
        ? Math.min(max, drawingPoseCount(asset))
        : !who
          ? max
          : 2
    createFor = linked && total === 1 && ws.__szCenaEditPose ? personalIdOf(asset) : null
    words.set('2', { word: createFor ? 'Criar no Pinta' : 'pose 2' })
    if (asset !== previewAsset) {
      previewAsset = asset
      pictures = undefined
      if (asset)
        void posePreviews(asset)?.then((pair) => {
          if (!pair || previewAsset !== asset || block.isDisposed() || actorOf(block) !== who)
            return
          pictures = pair
          field.forceRerender()
          if (Blockly.DropDownDiv.getOwner() === field) {
            const menu = Blockly.DropDownDiv.getContentDiv()
            menu?.querySelectorAll<HTMLImageElement>('.blocklyMenuItem img').forEach((img, i) => {
              const src = pair[i]
              if (src && !(i === 1 && createFor)) img.src = src
            })
          }
        })
    }
    return Array.from({ length: createFor ? 2 : total }, (_, index): ImageOption => {
      const value = String(index + 1)
      const pose = index + 1
      const image = fallback[Math.min(index, 1)]![0]
      if (pose === 2 && createFor)
        return [{ src: ADD_POSE, width: 44, height: 44, alt: 'Fazer outra pose no Pinta' }, value]
      const src = pictures?.[pose - 1] ?? cenaActorPoseArt(who, pose, assets)
      if (!src) return [image, value]
      const size = svgSize(src)
      return [
        { src, width: size.width, height: size.height, alt: `pose ${POSE_NAMES[index]}` },
        value,
      ]
    })
  }
  field.setOptions(options as unknown as Blockly.MenuGeneratorFunction)
  // Um bloco novo já faz algo visível. O carregamento restaura o valor das pilhas salvas.
  field.setValue('2')
  const internals = field as unknown as { render_?: () => void } & DropdownSelection
  const render = internals.render_
  if (typeof render === 'function') {
    internals.render_ = function (this: Blockly.FieldDropdown) {
      // Escolhe a figura do personagem de AGORA antes de desenhar a pílula.
      const who = actorOf(this.getSourceBlock())
      shownFor = who
      const value = this.getValue()
      const options = this.getOptions(false) as ImageOption[]
      const chosen = options.find(([, v]) => v === value) ?? options[0]
      if (chosen) (this as unknown as DropdownSelection).selectedOption = chosen
      render.call(this)
    }
  }
  block.setOnChange(function (this: Blockly.Block, event: Blockly.Events.Abstract) {
    if (
      event.type !== Blockly.Events.BLOCK_MOVE &&
      event.type !== Blockly.Events.BLOCK_CHANGE &&
      event.type !== Blockly.Events.FINISHED_LOADING
    )
      return
    if (this.isDisposed() || shownFor === undefined) return
    if (actorOf(this) !== shownFor) field.forceRerender()
  })
}
const MENU_CENTER_CLASS = 'sz-cv-menu-centro'

/** Quem faz: o `QUEM` do "Quando" em que o bloco está (na paleta, ninguém). */
function actorOf(block: Blockly.Block | null): string | null {
  const root = block?.getRootBlock()
  const who = root?.getField('QUEM') ? root.getFieldValue('QUEM') : null
  return typeof who === 'string' && who ? who : null
}

function projectAssetsOf(block: Blockly.Block | null): readonly ProjectAsset[] {
  const own = block?.workspace as unknown as PillsWorkspace | undefined
  const workspace = own?.targetWorkspace ?? own
  try {
    return workspace?.__szAssets?.() ?? []
  } catch {
    return []
  }
}

/** O personagem do "Quando" em que o bloco está (o centro da cruz do Andar), na pose 1. */
function actorArtOf(block: Blockly.Block | null): string | null {
  return cenaActorPoseArt(actorOf(block), 1, projectAssetsOf(block))
}

/** Troca a figura e põe a palavra embaixo de cada quadrado do menu aberto. */
function dressMenu(
  content: HTMLElement,
  options: readonly (readonly [unknown, string])[],
  looks: ReadonlyMap<string, CenaMenuLook> | null,
  capitalizeAlt: boolean,
): void {
  const items = Array.from(content.querySelectorAll<HTMLElement>('.blocklyMenuItem'))
  items.forEach((item, index) => {
    const value = options[index]?.[1]
    const look = value === undefined ? undefined : looks?.get(value)
    const img = item.querySelector('img')
    if (img && look?.src) {
      img.src = look.src
      const size = svgSize(look.src)
      img.style.width = `${size.width}px`
      img.style.height = `${size.height}px`
    }
    const text = look
      ? look.word
      : capitalizeAlt && img?.alt
        ? img.alt.charAt(0).toLocaleUpperCase('pt-BR') + img.alt.slice(1)
        : undefined
    if (!text || item.querySelector(`.${MENU_WORD_CLASS}`)) return
    const span = document.createElement('span')
    span.className = MENU_WORD_CLASS
    if (capitalizeAlt) item.title = text
    span.textContent = text
    span.setAttribute('aria-hidden', 'true')
    ;(item.querySelector('.blocklyMenuItemContent') ?? item).appendChild(span)
  })
  // O Esperar mostra o tempo ("0,5 s") ao lado do cronômetro: o quadrado fica mais largo.
  const wide =
    options.some(
      ([item]) =>
        typeof item === 'object' && item !== null && 'src' in item && item.src === ADD_POSE,
    ) ||
    Array.from(looks?.values() ?? []).some(
      (look) => look.src !== undefined && svgSize(look.src).width > 72,
    )
  content.parentElement?.classList.toggle('sz-cv-menu--largo', wide)
  // Cinco opções (o Andar até 5) cabem numa linha só, sem uma sozinha embaixo.
  content.parentElement?.classList.toggle('sz-cv-menu--atores', capitalizeAlt)
  content.parentElement?.classList.toggle(
    'sz-cv-menu--cinco',
    !capitalizeAlt && options.length === 5,
  )
}

/** O menu aberto de um campo da Cena Viva ganha a classe (grade branca) e a cor da gaveta. */
function markMenu(
  field: Blockly.FieldDropdown,
  colour: string,
  cross: boolean,
  looks: ReadonlyMap<string, CenaMenuLook> | null,
): void {
  const internals = field as unknown as DropdownInternals
  const show = internals.showEditor_
  const dispose = internals.dropdownDispose_
  if (typeof show !== 'function' || typeof dispose !== 'function') return
  let stopHearing: (() => void) | null = null
  const unmark = () => {
    stopHearing?.()
    stopHearing = null
    const div = Blockly.DropDownDiv.getContentDiv()?.parentElement
    div?.classList.remove(
      CENA_MENU_CLASS,
      CENA_MENU_CROSS_CLASS,
      'sz-cv-menu--largo',
      'sz-cv-menu--cinco',
      'sz-cv-menu--atores',
    )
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
    if (content) {
      dressMenu(
        content,
        this.getOptions(false) as unknown as readonly (readonly [unknown, string])[],
        looks,
        this instanceof FieldActorPicker,
      )
      // A cruz do Andar: quem anda fica no meio (a seta aponta para longe dele).
      const menu = content.querySelector('.blocklyMenu')
      const art = cross ? actorArtOf(this.getSourceBlock()) : null
      if (menu && art && !menu.querySelector(`.${MENU_CENTER_CLASS}`)) {
        const center = document.createElement('div')
        center.className = MENU_CENTER_CLASS
        center.setAttribute('aria-hidden', 'true')
        const img = document.createElement('img')
        img.src = art
        img.alt = ''
        center.appendChild(img)
        menu.appendChild(center)
      }
    }
    // A grade muda o tamanho do menu: o Blockly o reposiciona junto do campo.
    Blockly.DropDownDiv.repositionForWindowResize?.()
  }
  internals.dropdownDispose_ = function (this: Blockly.FieldDropdown) {
    unmark()
    dispose.call(this)
  }
}

/** A setinha "V" escura no lugar do triângulo do Blockly (posta quando o campo se desenha). */
function navyChevron(field: Blockly.FieldDropdown): void {
  const internals = field as unknown as DropdownInternals
  const create = internals.createSVGArrow_
  if (typeof create !== 'function') return
  internals.createSVGArrow_ = function (this: Blockly.FieldDropdown) {
    create.call(this)
    const arrow = (this as unknown as DropdownInternals).svgArrow
    arrow?.setAttributeNS(Blockly.utils.dom.XLINK_NS, 'xlink:href', CENA_CHEVRON)
    arrow?.classList.add('sz-cv-seta')
  }
}

/**
 * Aplica o jeito da pílula num bloco da Cena Viva ao nascer (chamado pela extensão do bloco).
 * Bloco de fora do catálogo, ou workspace sem a marca: nada.
 */
export function applyCenaPills(block: Blockly.Block): void {
  const ws = (block.workspace as PillsWorkspace).targetWorkspace ?? block.workspace
  const table = block.type === 'sz_cv_andar' && usesTableStage(ws)
  const arrows = block.getField('SETA')
  if (table && arrows instanceof Blockly.FieldDropdown)
    arrows.setOptions(
      CENA_TABLE_DIRECTIONS.map(
        ({ label, src, value }) =>
          [{ src, width: 48, height: 48, alt: label }, value] as Blockly.MenuOption,
      ),
    )
  if (!cenaPillsOn(block.workspace)) return
  const entry = cenaEntryOfBlock(block.type)
  const colour = CENA_DRAWERS.find((drawer) => drawer.id === entry?.drawer)?.colour
  if (!entry || !colour) return
  for (const input of block.inputList)
    for (const field of input.fieldRow) {
      if (!(field instanceof Blockly.FieldDropdown)) continue
      navyChevron(field)
      // ⚠️ Quem faz (`FieldActorPicker`) tem o gerador do elenco: trocar as opções o congelaria
      // e tingiria a arte. Só o menu ganha o jeito novo (o nome embaixo de cada figura).
      if (field instanceof FieldActorPicker) {
        markMenu(field, colour, false, null)
        continue
      }
      const look = cenaPillLook(
        field.getOptions(false) as unknown as readonly (readonly [unknown, string])[],
        entry.drawer,
        field.name ?? '',
      )
      if (look) field.setOptions(look.options)
      if (table && field.name === 'SETA' && look) {
        for (const { label, value } of CENA_TABLE_DIRECTIONS) look.menu.set(value, { word: label })
      }
      if (field.name === 'QUADRO' && look) {
        const words = new Map(POSE_WORDS)
        dressPoseField(field, look.options, words)
        markMenu(field, colour, false, words)
        continue
      }
      markMenu(field, colour, field.name === 'SETA', look?.menu ?? null)
    }
}
