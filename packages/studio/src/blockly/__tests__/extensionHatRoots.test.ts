import { describe, expect, it } from 'bun:test'
import type { SerializedBlocklyBlock } from '../../codecs/types'
import type { JSStatement } from '../../ir/schema'
import type { ExtensionHat, HatExtensionAreaSet } from '../extensionAreaSet'
import {
  collectExtensionRoots,
  EXTENSION_AREA_SETS,
  EXTENSION_SINGLE_AREA_FRAME_TYPES,
  extensionAreaChildren,
  isExtensionAreaFrame,
} from '../extensionAreas'
import { EXTENSION_WORKSPACE_DATA_KEYS } from '../extensionDataKeys'
import { hatToBlock, layoutHatStacks } from '../extensionHatBlocks'

/**
 * Raízes de extensão do tipo CHAPÉU (`HatExtensionAreaSet`): a base genérica que a Cena Viva usa.
 * Um conjunto de teste guarda os chapéus num statement `rawJS` com o JSON (só para o teste ver o
 * que a coleta entregou); o real está em `official-extensions/cena-viva`.
 */
interface FakeScene {
  type: 'rawJS'
  code: string
}

function fakeSet(withData = true): HatExtensionAreaSet {
  return {
    kind: 'hats',
    extensionId: 'teste',
    blockPrefix: 'sz_tst_',
    frames: ['sz_frame_tst_comecar', 'sz_frame_tst_tocar'],
    ...(withData ? { data: { key: 'szTeste' } } : {}),
    toStatement: (hats, data) =>
      ({ type: 'rawJS', code: JSON.stringify({ hats, data }) }) as FakeScene as JSStatement,
    fromStatement: (statement) => {
      const node = statement as unknown as FakeScene
      if (node.type !== 'rawJS' || !node.code.startsWith('{"hats"')) return null
      return JSON.parse(node.code) as { hats: ExtensionHat[]; data?: unknown }
    },
    inHat: (_hat, run) => run(),
  }
}

interface FakeBlock {
  id: string
  type: string
  fields: Record<string, string>
  body: JSStatement[]
}

const say = (text: string): JSStatement => ({ type: 'rawJS', code: text }) as JSStatement

const reader = (data?: unknown) => ({
  areaChildren: () => [],
  hatFields: (b: FakeBlock) => b.fields,
  hatBody: (b: FakeBlock) => b.body,
  extensionData: (set: HatExtensionAreaSet) => (set.data ? data : undefined),
})

describe('raízes de extensão: chapéus que se repetem', () => {
  it('junta TODOS os chapéus, na ordem do canvas, com os campos e a pilha de cada um', () => {
    const tops: FakeBlock[] = [
      { id: 'a', type: 'sz_frame_tst_comecar', fields: { QUEM: 'pronta:gato' }, body: [say('1')] },
      { id: 'x', type: 'sz_frame_start', fields: {}, body: [] },
      { id: 'b', type: 'sz_frame_tst_comecar', fields: { QUEM: 'pronta:peixe' }, body: [] },
      { id: 'c', type: 'sz_frame_tst_tocar', fields: { QUEM: 'pronta:gato' }, body: [say('2')] },
    ]
    const [statement] = collectExtensionRoots(tops, reader({ palco: '2d' }), [fakeSet()])
    const split = extensionAreaChildren(statement as JSStatement, [fakeSet()])
    expect(split?.kind).toBe('hats')
    if (split?.kind !== 'hats') throw new Error('esperava chapéus')
    expect(split.hats.map((hat) => [hat.id, hat.frame, hat.fields.QUEM])).toEqual([
      ['a', 'sz_frame_tst_comecar', 'pronta:gato'],
      ['b', 'sz_frame_tst_comecar', 'pronta:peixe'],
      ['c', 'sz_frame_tst_tocar', 'pronta:gato'],
    ])
    expect(split.hats[0]?.body).toEqual([say('1')])
    expect(split.data).toEqual({ palco: '2d' })
  })

  it('sem chapéu e sem dados, o conjunto não entra na IR (projeto sem a extensão fica igual)', () => {
    const tops: FakeBlock[] = [{ id: 'x', type: 'sz_frame_start', fields: {}, body: [] }]
    expect(collectExtensionRoots(tops, reader(undefined), [fakeSet()])).toEqual([])
  })

  it('o palco montado sem nenhum "Quando" ainda entra (a prévia mostra quem está em cena)', () => {
    const [statement] = collectExtensionRoots([], reader({ palco: '3d' }), [fakeSet()])
    const split = extensionAreaChildren(statement as JSStatement, [fakeSet()])
    expect(split?.kind === 'hats' && split.hats).toEqual([])
    expect(split?.kind === 'hats' && split.data).toEqual({ palco: '3d' })
  })

  it('o chapéu volta para o canvas com os campos e os comandos encaixados embaixo', () => {
    const block = hatToBlock(
      {
        frame: 'sz_frame_tst_comecar',
        id: 'a',
        fields: { QUEM: 'pronta:gato' },
        body: [say('1'), say('2')],
      },
      fakeSet(),
      (statements) =>
        statements.map((s) => ({ type: 'cmd', fields: { V: (s as unknown as FakeScene).code } })),
    )
    expect(block).toEqual({
      type: 'sz_frame_tst_comecar',
      id: 'a',
      fields: { QUEM: 'pronta:gato' },
      next: {
        block: {
          type: 'cmd',
          fields: { V: '1' },
          next: { block: { type: 'cmd', fields: { V: '2' } } },
        },
      },
    })
  })

  it('a disposição mantém a ordem de leitura do Blockly (de cima para baixo, esquerda antes)', () => {
    const stack = (rows: number): SerializedBlocklyBlock => {
      let next: SerializedBlocklyBlock | undefined
      for (let i = 0; i < rows; i++)
        next = { type: 'cmd', ...(next ? { next: { block: next } } : {}) }
      return { type: 'sz_frame_tst_comecar', ...(next ? { next: { block: next } } : {}) }
    }
    // Alturas desencontradas de propósito: a mais curta de uma fileira não pode puxar a próxima.
    const placed = layoutHatStacks([stack(6), stack(1), stack(1), stack(5), stack(0)], 32, 32)
    // A ordem do `getTopBlocks(true)` do Blockly: y + seno(3°) · x.
    const scan = Math.sin((3 * Math.PI) / 180)
    const order = placed
      .map((block, index) => ({ index, key: (block.y ?? 0) + scan * (block.x ?? 0) }))
      .sort((a, b) => a.key - b.key)
      .map((entry) => entry.index)
    expect(order).toEqual([0, 1, 2, 3, 4])
    // Pilhas da mesma fileira lado a lado; a seguinte abaixo da mais alta.
    expect(placed[0]?.y).toBe(placed[1]?.y)
    expect(placed[2]?.y).toBeGreaterThan((placed[0]?.y ?? 0) + 6 * 80)
  })
})

describe('raízes de extensão registradas', () => {
  it('as áreas (uma de cada) continuam sendo só as do Jogo de Treino; os chapéus não entram', () => {
    const singles = EXTENSION_AREA_SETS.flatMap((set) => (set.kind === 'areas' ? set.frames : []))
    expect([...EXTENSION_SINGLE_AREA_FRAME_TYPES]).toEqual(singles)
    for (const set of EXTENSION_AREA_SETS)
      for (const frame of set.frames) {
        expect(isExtensionAreaFrame(frame)).toBe(true)
        // O core conta os blocos destas raízes pelo nome (`project-structure.ts`).
        expect(frame).toMatch(/^sz_frame_[a-z0-9]+_[a-z0-9]+$/)
      }
  })
})

describe('chaves de dados de extensão no estado salvo', () => {
  it('o validador conhece exatamente as chaves dos conjuntos de chapéus registrados', () => {
    const keys = EXTENSION_AREA_SETS.flatMap((set) =>
      set.kind === 'hats' && set.data ? [set.data.key] : [],
    )
    expect([...EXTENSION_WORKSPACE_DATA_KEYS].sort()).toEqual(keys.sort())
  })
})
