import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import type { ProjectAsset } from '#core'
import { ensureBlocklyInitialized } from '../../setup'
import {
  actorPickerOptions,
  isActorPickerValue,
  registerActorPickerSource,
} from '../actorPickerSources'
import type { FieldActorPicker } from '../FieldActorPicker'

interface AssetWs extends Blockly.Workspace {
  __szAssets?: () => ProjectAsset[]
}

const GATO_SRC = 'data:image/svg+xml;charset=utf-8,gato'
const DESENHO: ProjectAsset = {
  id: 'd1',
  name: 'meu-peixe',
  kind: 'image',
  dataUrl: 'data:image/png;base64,AAAA',
  source: 'upload',
}

const TEST_BLOCK = 'sz_test_actor_holder'

beforeAll(() => {
  ensureBlocklyInitialized()
  // Fonte de teste: uma arte pronta e os desenhos do projeto.
  registerActorPickerSource('teste-elenco', ({ assets }) => [
    { value: 'pronta:gato', label: 'gato', src: GATO_SRC },
    ...assets.map((asset) => ({ value: asset.name, label: asset.name, src: asset.dataUrl })),
  ])
  Blockly.common.defineBlocksWithJsonArray([
    {
      type: TEST_BLOCK,
      message0: '%1',
      args0: [
        { type: 'field_actor_picker', name: 'QUEM', value: 'pronta:gato', source: 'teste-elenco' },
      ],
    },
  ])
})

function menuOf(field: Blockly.Field): [unknown, string][] {
  return (field as FieldActorPicker).getOptions(false) as [unknown, string][]
}

describe('campo de ator (field_actor_picker)', () => {
  it('mostra só a miniatura: cada opção é uma figura com texto alternativo', () => {
    const ws = new Blockly.Workspace() as AssetWs
    ws.__szAssets = () => [DESENHO]
    const block = ws.newBlock(TEST_BLOCK)
    const options = menuOf(block.getField('QUEM') as Blockly.Field)
    expect(options.map(([, value]) => value)).toEqual(['pronta:gato', 'meu-peixe'])
    expect(options[0]?.[0]).toEqual({ src: GATO_SRC, width: 40, height: 40, alt: 'gato' })
    expect(block.getFieldValue('QUEM')).toBe('pronta:gato')
    // A figura na tela é a do valor (o texto alternativo da opção escolhida).
    expect(block.getField('QUEM')?.getText()).toBe('gato')
    block.setFieldValue('meu-peixe', 'QUEM')
    expect(block.getField('QUEM')?.getText()).toBe('meu-peixe')
  })

  it('na paleta, a fonte lê os desenhos do workspace do projeto', () => {
    const main = new Blockly.Workspace() as AssetWs
    main.__szAssets = () => [DESENHO]
    const flyout = new Blockly.Workspace() as AssetWs & { targetWorkspace?: Blockly.Workspace }
    flyout.targetWorkspace = main
    const block = flyout.newBlock(TEST_BLOCK)
    block.setFieldValue('meu-peixe', 'QUEM')
    expect(block.getField('QUEM')?.getText()).toBe('meu-peixe')
  })

  it('preserva um ator fora do elenco de agora, com a figura de "quem?"', () => {
    const ws = new Blockly.Workspace() as AssetWs
    ws.__szAssets = () => []
    const block = ws.newBlock(TEST_BLOCK)
    block.setFieldValue('desenho-que-saiu', 'QUEM')
    expect(block.getFieldValue('QUEM')).toBe('desenho-que-saiu')
    const extra = menuOf(block.getField('QUEM') as Blockly.Field).find(
      ([, value]) => value === 'desenho-que-saiu',
    )
    expect((extra?.[0] as { alt?: string } | undefined)?.alt).toBe('quem?')
  })

  it('volta igual de um estado salvo, mesmo antes de os materiais chegarem', () => {
    const ws = new Blockly.Workspace() as AssetWs
    Blockly.serialization.workspaces.load(
      {
        blocks: {
          languageVersion: 0,
          blocks: [{ type: TEST_BLOCK, fields: { QUEM: 'meu-peixe' } }],
        },
      },
      ws,
    )
    const [block] = ws.getTopBlocks(false)
    expect(block?.getFieldValue('QUEM')).toBe('meu-peixe')
    // Sem os materiais ainda, a figura é a de "quem?", e o valor não muda.
    expect(block?.getField('QUEM')?.getText()).toBe('quem?')
    expect(Blockly.serialization.workspaces.save(ws).blocks.blocks[0].fields).toEqual({
      QUEM: 'meu-peixe',
    })
  })

  it('recusa um valor mal formado sem perder o anterior', () => {
    const ws = new Blockly.Workspace() as AssetWs
    const block = ws.newBlock(TEST_BLOCK)
    block.setFieldValue('<script>', 'QUEM')
    expect(block.getFieldValue('QUEM')).toBe('pronta:gato')
  })
})

describe('fontes do campo de ator', () => {
  it('chave sem fonte não lista ninguém', () => {
    expect(actorPickerOptions('nenhuma', { workspace: null, assets: [] })).toEqual([])
    expect(actorPickerOptions(undefined, { workspace: null, assets: [] })).toEqual([])
  })

  it('valor de ator: desenho do projeto ou arte pronta', () => {
    expect(isActorPickerValue('pronta:gato')).toBe(true)
    expect(isActorPickerValue('meu-peixe')).toBe(true)
    expect(isActorPickerValue('Meu Peixe')).toBe(false)
    expect(isActorPickerValue('')).toBe(false)
    expect(isActorPickerValue(3)).toBe(false)
  })
})
