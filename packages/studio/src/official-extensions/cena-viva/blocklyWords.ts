/**
 * A palavra do bloco da Cena Viva, ao lado da figura (C4 no Explorador; na Faísca desde o canvas
 * "Cena Viva: blocos e palco redesenhados", 15/12/2026): branca, grande ("Andar", "Ganhar
 * estrela"), na ordem figura, palavra, pílulas. Nos blocos de Jeito a palavra acompanha a escolha
 * ("Aparecer"/"Sumir"). Liga quando o workspace pede palavras (`__szBlockWords`) ou pílulas
 * (`__szCenaPills`, Faísca e Explorador); sem nenhuma das duas, o bloco é só figura.
 *
 * O rótulo não tem nome: não é salvo, não entra na IR e não muda o programa.
 */
import * as Blockly from 'blockly/core'
import { CENA_WORDS_EXTENSION, cenaEntryOfBlock, cenaFieldParts } from './catalog'
import { applyCenaPills, cenaPillsOn } from './pills'

export { CENA_WORDS_EXTENSION }

/** Os blocos cuja palavra é a da escolha de agora (o resto mostra a palavra do bloco). */
const WORD_FROM_CHOICE: Readonly<Record<string, string>> = {
  sz_cv_mostrar: 'MODO',
  sz_cv_tamanho: 'TAM',
  sz_cv_luz: 'LUZ',
}

/** O "em" pequeno do "Encostar [quem] em [quem]". */
const SMALL_WORD_BEFORE: Readonly<Record<string, readonly [field: string, word: string]>> = {
  sz_frame_cv_encostar: ['EM', 'em'],
}

interface WordsWorkspace {
  __szBlockWords?: boolean
  targetWorkspace?: WordsWorkspace | null
}

export function blockWordsOn(workspace: unknown): boolean {
  const ws = workspace as WordsWorkspace | null | undefined
  return Boolean(ws?.__szBlockWords ?? ws?.targetWorkspace?.__szBlockWords)
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)

/** A palavra que o bloco mostra agora. */
export function cenaBlockWord(type: string, value: (field: string) => unknown): string {
  const entry = cenaEntryOfBlock(type)
  if (!entry) return ''
  const fieldName = WORD_FROM_CHOICE[type]
  if (!fieldName) return entry.label
  const part = cenaFieldParts(entry).find((p) => p.name === fieldName)
  const chosen = value(fieldName)
  const label = part?.options?.find((option) => option.value === chosen)?.label
  return label ? capitalize(label) : entry.label
}

/** Altura de cada linha da palavra em duas linhas ("Trocar / pose"), em px. */
export const CENA_WORD_LINE_PX = 27

/**
 * A palavra do bloco. Com `\n` vira duas linhas (`<tspan>`): o `FieldLabel` troca espaço e quebra
 * por espaço fixo e desenharia tudo numa linha só.
 */
export class FieldCenaWord extends Blockly.FieldLabel {
  protected override render_(): void {
    const element = this.textElement_
    const lines = String(this.getValue() ?? '').split('\n')
    if (!element || lines.length < 2) {
      super.render_()
      return
    }
    while (element.firstChild) element.removeChild(element.firstChild)
    const spans = lines.map((line) => {
      const span = Blockly.utils.dom.createSvgElement('tspan', {}, element) as SVGTextContentElement
      span.textContent = line
      return span
    })
    const widths = spans.map((span, index) => {
      const measured =
        typeof span.getComputedTextLength === 'function' ? span.getComputedTextLength() : 0
      return measured > 0 ? measured : (lines[index]?.length ?? 0) * 15
    })
    const width = Math.ceil(Math.max(...widths))
    this.size_ = new Blockly.utils.Size(width, lines.length * CENA_WORD_LINE_PX)
    this.positionTextElement_(0, width)
    const x = element.getAttribute('x') ?? '0'
    const middle = this.size_.height / 2
    spans.forEach((span, index) => {
      span.setAttribute('x', x)
      span.setAttribute('y', String(middle + (index - (lines.length - 1) / 2) * CENA_WORD_LINE_PX))
    })
  }
}

/** Onde a palavra entra: logo depois das figuras do começo da linha. */
function wordIndex(input: Blockly.Input): number {
  const index = input.fieldRow.findIndex((field) => !(field instanceof Blockly.FieldImage))
  return index === -1 ? input.fieldRow.length : index
}

let registered = false

export function registerCenaWordsExtension(): void {
  if (registered || Blockly.Extensions.isRegistered(CENA_WORDS_EXTENSION)) {
    registered = true
    return
  }
  registered = true
  Blockly.Extensions.register(CENA_WORDS_EXTENSION, function (this: Blockly.Block) {
    // Os campos em pílula branca (Faísca e Explorador, L3): a mesma extensão, sem mudar os blocos.
    applyCenaPills(this)
    if (!blockWordsOn(this.workspace) && !cenaPillsOn(this.workspace)) return
    const input = this.inputList[0]
    if (!input) return
    const label = new FieldCenaWord(
      cenaBlockWord(this.type, (name) => this.getFieldValue(name)),
      'cv-palavra',
    )
    input.insertFieldAt(wordIndex(input), label)
    const small = SMALL_WORD_BEFORE[this.type]
    if (small) {
      const at = input.fieldRow.findIndex((field) => field.name === small[0])
      if (at !== -1) input.insertFieldAt(at, new Blockly.FieldLabel(small[1], 'cv-palavra-em'))
    }
    if (!WORD_FROM_CHOICE[this.type]) return
    // Ao abrir, colar ou refazer uma pilha, o Blockly restaura os campos depois de
    // criar o rótulo, sem disparar um BLOCK_CHANGE para cada escolha salva.
    this.setOnChange((event) => {
      if (this.isDisposed()) return
      if (event.type === Blockly.Events.BLOCK_CHANGE) {
        if ((event as Blockly.Events.BlockChange).blockId !== this.id) return
      } else if (event.type === Blockly.Events.BLOCK_CREATE) {
        if (!(event as Blockly.Events.BlockCreate).ids?.includes(this.id)) return
      } else if (event.type !== Blockly.Events.FINISHED_LOADING) return
      const word = cenaBlockWord(this.type, (name) => this.getFieldValue(name))
      if (label.getValue() !== word) label.setValue(word)
    })
  })
}
