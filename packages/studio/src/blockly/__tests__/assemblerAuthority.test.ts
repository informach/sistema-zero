import { beforeAll, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { trainingGameBlocks } from '../../official-extensions/training-game/blocks'
import { assemblerMarkedFields, setAssemblerMarkedFields, setAssemblerValue } from '../assembler'
import { registerExtensionBlocks } from '../blocks'
import { ensureBlocklyInitialized } from '../setup'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})

test('o montador só muda campos que a autoria marcou e preserva dados de outros recursos', () => {
  const workspace = new Blockly.Workspace()
  try {
    const block = workspace.newBlock('sz_jt_calc')
    block.data = '{"periodicKey":"k1"}'
    expect(setAssemblerValue(workspace, block.id, 'OP', '-')).toBe(false)
    expect(block.getFieldValue('OP')).toBe('*')
    setAssemblerMarkedFields(block, ['OP', 'OP'])
    expect(assemblerMarkedFields(block)).toEqual(['OP'])
    expect(setAssemblerValue(workspace, block.id, 'OP', '-')).toBe(true)
    expect(block.getFieldValue('OP')).toBe('-')
    expect(JSON.parse(block.data).periodicKey).toBe('k1')
  } finally {
    workspace.dispose()
  }
})

test('o montador não escreve em um workspace somente de leitura', () => {
  const workspace = new Blockly.Workspace(new Blockly.Options({ readOnly: true }))
  try {
    const block = workspace.newBlock('sz_jt_calc')
    setAssemblerMarkedFields(block, ['OP'])
    expect(setAssemblerValue(workspace, block.id, 'OP', '-')).toBe(false)
    expect(block.getFieldValue('OP')).toBe('*')
  } finally {
    workspace.dispose()
  }
})
