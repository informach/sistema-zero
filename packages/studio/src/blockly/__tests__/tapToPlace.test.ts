import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { beforeAll, expect, test } from 'bun:test'
import { encaixarNoLugar } from '../tapToPlace'

beforeAll(() => {
  Blockly.defineBlocksWithJsonArray([
    { type: 'tp_comando', message0: 'comando', previousStatement: null, nextStatement: null },
    {
      type: 'tp_mover',
      message0: 'mover %1',
      args0: [{ type: 'input_value', name: 'N', check: 'Number' }],
      previousStatement: null,
      nextStatement: null,
    },
    { type: 'tp_numero', message0: '5', output: 'Number' },
    { type: 'tp_texto', message0: 'oi', output: 'String' },
    { type: 'tp_chapeu', message0: 'quando começar', nextStatement: null },
  ])
})

test('o comando novo entra embaixo do bloco tocado, mesmo no meio da pilha', () => {
  const ws = new Blockly.Workspace()
  const chapeu = ws.newBlock('tp_chapeu')
  const primeiro = ws.newBlock('tp_comando')
  const segundo = ws.newBlock('tp_comando')
  chapeu.nextConnection?.connect(primeiro.previousConnection as Blockly.Connection)
  primeiro.nextConnection?.connect(segundo.previousConnection as Blockly.Connection)
  const novo = ws.newBlock('tp_comando')
  expect(encaixarNoLugar(novo, primeiro)).toBe(true)
  expect(primeiro.getNextBlock()).toBe(novo)
  expect(novo.getNextBlock()).toBe(segundo)
  ws.dispose()
})

test('o valor entra na primeira entrada vazia que aceita; o tipo errado não entra', () => {
  const ws = new Blockly.Workspace()
  const mover = ws.newBlock('tp_mover')
  expect(encaixarNoLugar(ws.newBlock('tp_texto'), mover)).toBe(false)
  const numero = ws.newBlock('tp_numero')
  expect(encaixarNoLugar(numero, mover)).toBe(true)
  expect(mover.getInputTargetBlock('N')).toBe(numero)
  // Entrada ocupada por um bloco de verdade: não troca.
  expect(encaixarNoLugar(ws.newBlock('tp_numero'), mover)).toBe(false)
  // Um bloco não entra em si mesmo.
  expect(encaixarNoLugar(mover, mover)).toBe(false)
  ws.dispose()
})
