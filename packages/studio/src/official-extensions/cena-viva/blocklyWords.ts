/**
 * As palavras da faixa Explorador (C4): ao lado da figura do bloco, a palavra que diz o que ele
 * faz, e que acompanha a escolha nos blocos de Jeito ("feliz", "surpreso", "sumir"), como o
 * protótipo fotografado (prancha E9). Liga quando o workspace pede (`__szBlockWords`, a opção
 * `features.blockWords`); sem ela, o bloco é só figura.
 *
 * O rótulo não tem nome: não é salvo, não entra na IR e não muda o programa.
 */
import * as Blockly from 'blockly/core'
import { CENA_WORDS_EXTENSION, cenaEntryOfBlock, cenaFieldParts } from './catalog'
import { applyCenaPills } from './pills'

export { CENA_WORDS_EXTENSION }

/** Os blocos cuja palavra é a da escolha de agora (o resto mostra a palavra do bloco). */
const WORD_FROM_CHOICE: Readonly<Record<string, string>> = {
  sz_cv_cara: 'CARA',
  sz_cv_mostrar: 'MODO',
  sz_cv_tamanho: 'TAM',
  sz_cv_luz: 'LUZ',
}

interface WordsWorkspace {
  __szBlockWords?: boolean
  targetWorkspace?: WordsWorkspace | null
}

export function blockWordsOn(workspace: unknown): boolean {
  const ws = workspace as WordsWorkspace | null | undefined
  return Boolean(ws?.__szBlockWords ?? ws?.targetWorkspace?.__szBlockWords)
}

function wordOf(block: Blockly.Block): string {
  const entry = cenaEntryOfBlock(block.type)
  if (!entry) return ''
  const fieldName = WORD_FROM_CHOICE[block.type]
  if (!fieldName) return entry.word
  const part = cenaFieldParts(entry).find((p) => p.name === fieldName)
  const value = block.getFieldValue(fieldName)
  return part?.options?.find((option) => option.value === value)?.label ?? entry.word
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
    if (!blockWordsOn(this.workspace)) return
    const input = this.inputList[0]
    if (!input) return
    const label = new Blockly.FieldLabel(wordOf(this), 'cv-palavra')
    input.appendField(label)
    if (!WORD_FROM_CHOICE[this.type]) return
    // A palavra muda junto com a figura escolhida.
    this.setOnChange((event) => {
      if (event.type !== Blockly.Events.BLOCK_CHANGE) return
      const change = event as Blockly.Events.BlockChange
      if (change.blockId !== this.id) return
      const word = wordOf(this)
      if (label.getValue() !== word) label.setValue(word)
    })
  })
}
