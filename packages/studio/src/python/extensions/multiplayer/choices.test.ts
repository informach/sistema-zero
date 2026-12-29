import { expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import {
  pythonVisualToWorkspace,
  pythonWorkspaceToVisual,
  registerPythonBlocks,
} from '../../blocks/blockly'
import { pythonSemanticTree } from '../../blocks/nodes'
import { pythonVisualToAST } from '../../blocks/projection'
import legacy from './__tests__/choices-legacy-workspace.json'
import { codecsFor, project, pythonParser, throughBlocks } from './__tests__/harness'
import { PYTHON_MULTIPLAYER_CODECS } from './catalog'

test('gatilho, visibilidade e troca de dono oferecem escolhas em português', () => {
  for (const [id, parameter, values] of [
    [
      'sz_py_multiplayer_define_action_rule',
      'trigger',
      [
        'input',
        'started',
        'player-joined',
        'player-left',
        'phase-entered',
        'round-started',
        'round-ended',
        'tick',
      ],
    ],
    ['sz_py_multiplayer_define_shared', 'scope', ['public', 'owner', 'server']],
    ['sz_py_multiplayer_rules_bind_player', 'ownerPolicy', ['reset', 'transfer-private']],
  ] as const) {
    const codec = PYTHON_MULTIPLAYER_CODECS.find((item) => item.id === id)
    if (!codec) throw new Error(`Falta o bloco ${id}`)
    const shape = codec.decode(codec.defaultNode())
    if (!shape) throw new Error(`Modelo inválido: ${id}`)
    const field = shape?.fields.find((item) => item.name === `choice:${parameter}`)
    expect(
      field?.options?.map(([, value]) => value),
      id,
    ).toEqual([...values])
    expect(
      field?.options?.every(([label, value]) => label !== value),
      id,
    ).toBe(true)
    expect(
      shape?.inputs.some((input) => input.name === parameter),
      id,
    ).toBe(false)
    expect(pythonSemanticTree(codec.encode(shape))).toEqual(pythonSemanticTree(codec.defaultNode()))
  }
})

test('editar o seletor real altera só o gatilho e sobrevive ao salvamento', async () => {
  const codecs = codecsFor('python-turtle')
  registerPythonBlocks(codecs)
  const tree = await pythonParser.parse(legacy.source, 'main.py')
  const projection = project(tree, 'python-turtle')
  const first = new Blockly.Workspace()
  const second = new Blockly.Workspace()
  try {
    const roots = pythonVisualToWorkspace(projection, first, codecs)
    const block = first
      .getAllBlocks(false)
      .find((item) => item.type === 'sz_py_multiplayer_define_action_rule')
    if (!block) throw new Error('Falta o bloco da ação')
    expect(block.getField('choice:trigger')).toBeInstanceOf(Blockly.FieldDropdown)
    block.setFieldValue('started', 'choice:trigger')
    Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(first), second)
    const back = pythonVisualToAST(
      pythonWorkspaceToVisual(second, roots, projection.typeIgnores, codecs),
      codecs,
    )
    const expected = await pythonParser.parse(
      legacy.source.replace('trigger="tick"', 'trigger="started"'),
      'main.py',
    )
    expect(pythonSemanticTree(back)).toEqual(pythonSemanticTree(expected))
  } finally {
    first.dispose()
    second.dispose()
  }
})

test('o workspace anterior com encaixes continua abrindo sem perder o programa', async () => {
  const codecs = codecsFor('python-turtle')
  registerPythonBlocks(codecs)
  const workspace = new Blockly.Workspace()
  try {
    Blockly.serialization.workspaces.load(legacy.workspace, workspace)
    const back = pythonVisualToAST(
      pythonWorkspaceToVisual(workspace, legacy.roots, [], codecs),
      codecs,
    )
    expect(pythonSemanticTree(back)).toEqual(
      pythonSemanticTree(await pythonParser.parse(legacy.source, 'main.py')),
    )
    const second = new Blockly.Workspace()
    try {
      Blockly.serialization.workspaces.load(
        Blockly.serialization.workspaces.save(workspace),
        second,
      )
      expect(
        pythonSemanticTree(
          pythonVisualToAST(pythonWorkspaceToVisual(second, legacy.roots, [], codecs), codecs),
        ),
      ).toEqual(pythonSemanticTree(back))
    } finally {
      second.dispose()
    }
  } finally {
    workspace.dispose()
  }
})

test('expressões, valores futuros e prefixos conservam os encaixes e a AST original', async () => {
  for (const replacement of ['motivo', '"futuro"', 'u"tick"', 'None']) {
    const source = legacy.source.replace('trigger="tick"', `trigger=${replacement}`)
    const { projection } = await throughBlocks(source, 'python-turtle')
    const block = projection.body[0]
    if (block?.kind !== 'block') throw new Error('A ação deixou de ser bloco')
    expect(block.fields.some((field) => field.name === 'choice:trigger')).toBe(false)
    expect(block.inputs.some((input) => input.name === 'trigger')).toBe(true)
  }
  await throughBlocks('print("public", "input", "reset")\n', 'python-turtle')
})

test('uma opção inventada não vira chamada Python', () => {
  const codec = PYTHON_MULTIPLAYER_CODECS.find(
    (item) => item.id === 'sz_py_multiplayer_define_shared',
  )
  if (!codec) throw new Error('Falta o bloco do valor')
  const shape = codec.decode(codec.defaultNode())
  if (!shape) throw new Error('Modelo inválido')
  const field = shape.fields.find((item) => item.name === 'choice:scope')
  if (!field) throw new Error('Falta o seletor')
  field.value = 'scope-inventado'
  expect(() => codec.encode(shape)).toThrow()
})
