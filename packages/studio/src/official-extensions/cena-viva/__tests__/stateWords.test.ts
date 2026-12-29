import { afterEach, beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { cenaVivaBlocks } from '../blocks'
import { cenaBlockFieldNames, cenaBlockSpeech } from '../faisca'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

const workspaces: Blockly.Workspace[] = []

function workspace(words = false) {
  const ws = new Blockly.Workspace() as Blockly.Workspace & { __szBlockWords?: boolean }
  ws.__szBlockWords = words
  workspaces.push(ws)
  return ws
}

afterEach(() => {
  for (const ws of workspaces.splice(0)) ws.dispose()
})

/** O mesmo caminho de segurar um bloco: lê os campos atuais, não o catálogo isolado. */
function speech(block: Blockly.Block) {
  return cenaBlockSpeech(
    block.type,
    Object.fromEntries(
      cenaBlockFieldNames(block.type).map((name) => [name, block.getFieldValue(name)]),
    ),
  )
}

function chosenPicture(block: Blockly.Block, name: string): { src: string; alt: string } {
  const field = block.getField(name)
  if (!(field instanceof Blockly.FieldDropdown)) throw new Error(`Falta o menu ${name}.`)
  const picture = field.getOptions(false).find(([, value]) => value === field.getValue())?.[0]
  if (!picture || typeof picture !== 'object' || !('src' in picture))
    throw new Error(`A escolha ${name} perdeu sua figura.`)
  return picture as { src: string; alt: string }
}

const words = (block: Blockly.Block) =>
  block.inputList.flatMap((input) =>
    input.fieldRow.flatMap((field) =>
      field instanceof Blockly.FieldLabel ? [field.getValue()] : [],
    ),
  )

const commandPicture = (block: Blockly.Block) =>
  block.inputList
    .flatMap((input) => input.fieldRow)
    .find((field) => field instanceof Blockly.FieldImage)
    ?.getValue()

describe('Cena Viva: a fala acompanha a pergunta desenhada no bloco', () => {
  test('acesa e apagada são estados que a figura pergunta, não comandos para mudar a luz', () => {
    const block = workspace().newBlock('sz_cv_se')
    block.setFieldValue('luz-acesa', 'COND')
    const on = chosenPicture(block, 'COND')
    expect(on.alt).toBe('a luz está acesa')
    expect(speech(block)).toBe('Se a luz estiver acesa, faz os blocos de dentro.')
    block.setFieldValue('luz-apagada', 'COND')
    expect(chosenPicture(block, 'COND').alt).toBe('a luz está apagada')
    expect(chosenPicture(block, 'COND').src === on.src).toBe(false)
    expect(speech(block)).toBe('Se a luz estiver apagada, faz os blocos de dentro.')
    expect(words(block)).toEqual([])
  })

  test('zero significa placar vazio; uma, duas e três são quantidades exatas', () => {
    const block = workspace().newBlock('sz_cv_se')
    block.setFieldValue('estrelas-0', 'COND')
    const empty = chosenPicture(block, 'COND')
    expect(empty.alt).toBe('o placar está sem estrelas')
    expect(speech(block)).toBe('Se o placar estiver sem estrelas, faz os blocos de dentro.')
    const pictures = new Set([empty.src])
    for (const [value, amount] of [
      ['1', 'uma estrela'],
      ['2', 'duas estrelas'],
      ['3', 'três estrelas'],
    ]) {
      block.setFieldValue(`estrelas-${value}`, 'COND')
      const picture = chosenPicture(block, 'COND')
      expect(picture.alt).toBe(`o placar tem exatamente ${amount}`)
      expect(speech(block)).toBe(`Se o placar tiver exatamente ${amount}, faz os blocos de dentro.`)
      pictures.add(picture.src)
    }
    expect(pictures.size).toBe(4)
  })

  test('repetir até explica a condição escolhida e o caso de seguir sem repetir', () => {
    const block = workspace(true).newBlock('sz_cv_repetir_ate')
    block.setFieldValue('estrelas-2', 'COND')
    expect(speech(block)).toBe(
      'Repete os blocos de dentro até que o placar tenha exatamente duas estrelas. Se já estiver assim, segue sem repetir.',
    )
    expect(words(block)).toEqual(['Repetir até'])
    block.setFieldValue('luz-apagada', 'COND')
    expect(speech(block)).toBe(
      'Repete os blocos de dentro até que a luz esteja apagada. Se já estiver assim, segue sem repetir.',
    )
    expect(chosenPicture(block, 'COND').alt).toBe('a luz está apagada')
  })
})

describe('Cena Viva: zero, começo guardado e mudanças da contagem', () => {
  test('escolher zero e restaurar o começo têm falas, palavras e figuras distintas', () => {
    const ws = workspace(true)
    const initial = ws.newBlock('sz_cv_iniciar_estrelas')
    const reset = ws.newBlock('sz_cv_reiniciar_estrelas')
    initial.setFieldValue('2', 'N')
    expect(speech(initial)).toBe('Começa o placar com duas estrelas e guarda esse começo.')
    initial.setFieldValue('0', 'N')
    const empty = chosenPicture(initial, 'N')
    expect(empty.alt).toBe('nenhuma estrela')
    expect(speech(initial)).toBe('Começa o placar com nenhuma estrela e guarda esse começo.')
    expect(speech(reset)).toBe(
      'Volta à quantidade inicial de estrelas. Sem um começo escolhido, volta ao placar vazio.',
    )
    expect(words(initial)).toEqual(['Começar com'])
    expect(words(reset)).toEqual(['Estrelas do começo'])
    expect(reset.getField('N')).toBeNull()
    expect(commandPicture(initial) === commandPicture(reset)).toBe(false)
    expect(commandPicture(reset) === empty.src).toBe(false)
  })

  test('a mesma quantidade é reconhecida na figura, enquanto a ação distingue acrescentar e retirar', () => {
    const ws = workspace(true)
    const add = ws.newBlock('sz_cv_acrescentar_estrelas')
    const remove = ws.newBlock('sz_cv_retirar_estrelas')
    add.setFieldValue('2', 'N')
    remove.setFieldValue('2', 'N')
    expect(chosenPicture(add, 'N')).toEqual(chosenPicture(remove, 'N'))
    expect(speech(add)).toBe('Acrescenta duas estrelas ao placar.')
    expect(speech(remove)).toBe('Retira duas estrelas do placar.')
    expect(words(add)).toEqual(['Mais estrelas'])
    expect(words(remove)).toEqual(['Menos estrelas'])
    expect(commandPicture(add) === commandPicture(remove)).toBe(false)
  })
})

describe('Cena Viva: emitir e receber o mesmo sinal', () => {
  test('a figura escolhida coincide nos dois blocos; a fala diferencia enviar de reagir e identifica quem recebe', () => {
    const ws = workspace(true)
    const send = ws.newBlock('sz_cv_enviar_sinal')
    const receive = ws.newBlock('sz_frame_cv_sinal')
    receive.setFieldValue('pronta:peixe', 'QUEM')
    const pictures = new Set<string>()
    for (const [token, name] of [
      ['sol', 'sol'],
      ['lua', 'lua'],
      ['coracao', 'coração'],
    ] as const) {
      send.setFieldValue(token, 'SINAL')
      receive.setFieldValue(token, 'SINAL')
      const picture = chosenPicture(send, 'SINAL')
      expect(chosenPicture(receive, 'SINAL')).toEqual(picture)
      expect(picture.alt).toBe(name)
      expect(speech(send)).toBe(`Envia o sinal de ${name}.`)
      expect(speech(receive)).toBe(
        `Quando receber o sinal de ${name}, faz os blocos de baixo. Quem faz: peixe.`,
      )
      pictures.add(picture.src)
    }
    expect(pictures.size).toBe(3)
    expect(words(send)).toEqual(['Enviar'])
    expect(words(receive)).toEqual(['Receber'])
    expect(commandPicture(send) === commandPicture(receive)).toBe(false)
  })
})

describe('Cena Viva: palavras conhecidas continuam com o mesmo sentido', () => {
  test('estrela ainda acrescenta uma, voltar ainda é a casa do personagem, e luz acompanha a escolha', async () => {
    const ws = workspace(true)
    const star = ws.newBlock('sz_cv_estrela')
    const home = ws.newBlock('sz_cv_voltar')
    const light = ws.newBlock('sz_cv_luz')
    expect(words(star)).toEqual(['Ganhar estrela'])
    expect(speech(star)).toBe('Acende uma estrela no placar.')
    expect(words(home)).toEqual(['Voltar ao começo'])
    expect(speech(home)).toBe('Volta para a casa onde começou.')
    light.setFieldValue('apagar', 'LUZ')
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(words(light)).toEqual(['Apagar'])
    expect(speech(light)).toBe('Luz, apagar.')
    const move = ws.newBlock('sz_cv_andar')
    move.setFieldValue('esquerda', 'SETA')
    move.setFieldValue('3', 'CASAS')
    expect(speech(move)).toBe('Andar, para a esquerda, três casas.')
  })
})
