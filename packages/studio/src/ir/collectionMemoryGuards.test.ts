import { expect, test } from 'bun:test'
import {
  type CollectionMemoryRule,
  evaluatesCollectionMemory,
} from '../../../core/src/learning/collection-memory'
import { SZIRV2Schema } from './schema'

const variable = (name: string) => ({ type: 'var', name })
const bool = (value: boolean) => ({ type: 'bool', value })
const assign = (name: string, value: unknown) => ({ type: 'assign', name, value })
const compare = (op: '===' | '!==', other = 'pegou') => ({
  type: 'binop',
  op,
  left: variable('pegou'),
  right: variable(other),
})
const se = (cond: unknown, yes: unknown[], no: unknown[] = []) => ({
  type: 'if',
  cond,
  then: yes,
  else: no,
})
for (const dimension of ['2d', '3d'] as const) {
  const rule: CollectionMemoryRule = {
    type: 'collectionMemory',
    dimension,
    actor: 'ator',
    item: 'item',
    destination: 'destino',
  }
  const reaction =
    dimension === '2d'
      ? { type: 'g2d:setImage', spriteVar: 'destino', image: 'aberta' }
      : { type: 'g3d:modelAnimation', objVar: 'destino', op: 'tocar', clip: 'abrir' }
  const encounter = (target: string, body: unknown[]) =>
    dimension === '2d'
      ? { type: 'g2d:onOverlap', aVar: 'ator', bVar: target, body }
      : { type: 'g3d:onTouch', objVar: 'ator', otherVar: target, body }
  const project = (
    success: unknown[],
    missing: unknown[] = [],
    mutable = false,
    collection?: unknown[],
    decision?: unknown,
  ) => {
    const value = {
      version: 2,
      html: [],
      css: [],
      extensions: [{ extensionId: dimension === '2d' ? 'game-2d' : 'game-3d' }],
      behavior: {
        start: [
          { type: 'var', name: 'pegou', value: bool(false) },
          { type: 'var', name: 'terminou', value: bool(false) },
          ...(mutable ? [{ type: 'var', name: 'outra', value: bool(false) }] : []),
          ...(dimension === '2d'
            ? ['ator', 'item', 'destino'].map((varName) => ({
                type: 'g2d:createImageSprite',
                varName,
                x: 0,
                y: 0,
                w: 32,
                h: 32,
                image: 'inicial',
              }))
            : []),
          ...(dimension === '3d'
            ? [
                { type: 'g3d:createFullscreenScene', varName: 'mundo', bg: '#ffffff' },
                ...['ator', 'item'].map((varName) => ({
                  type: 'g3d:createBox',
                  varName,
                  worldVar: 'mundo',
                  size: 1,
                  color: '#00ff00',
                })),
                {
                  type: 'g3d:createModelFile',
                  varName: 'destino',
                  worldVar: 'mundo',
                  size: 1,
                  asset: 'flor.glb',
                },
              ]
            : []),
        ],
        events: [
          encounter(
            'item',
            collection ?? [
              assign('pegou', bool(true)),
              ...(mutable
                ? [assign('outra', { type: 'logicalNot', value: variable('outra') })]
                : []),
            ],
          ),
          encounter('destino', [decision ?? se(variable('pegou'), success, missing)]),
        ],
        loops: [],
      },
    }
    const valid = SZIRV2Schema.safeParse(value)
    expect(valid.success, valid.success ? '' : valid.error.message.slice(0, 1500)).toBe(true)
    if (!valid.success) throw new Error('Invalid review IR')
    return { ir: valid.data }
  }
  test(`${dimension}: controle preserva guarda independente original`, () => {
    const body = [
      se({ type: 'logicalNot', value: variable('terminou') }, [
        reaction,
        assign('terminou', bool(true)),
      ]),
    ]
    expect(evaluatesCollectionMemory(rule, project(body))).toBe(true)
  })
  test(`${dimension}: pegou !== pegou é falso para os dois estados da MESMA memória`, () => {
    // biome-ignore lint/suspicious/noSelfCompare: intentional truth-table oracle for this dead-guard regression.
    for (const pegou of [false, true]) expect(pegou !== pegou).toBe(false)
    expect(evaluatesCollectionMemory(rule, project([se(compare('!=='), [reaction])]))).toBe(false)
  })
  test(`${dimension}: memória igual e diferente da MESMA outra booleana é caminho impossível`, () => {
    for (const pegou of [false, true])
      for (const outra of [false, true]) expect(pegou === outra && pegou !== outra).toBe(false)
    expect(
      evaluatesCollectionMemory(
        rule,
        project([se(compare('===', 'outra'), [se(compare('!==', 'outra'), [reaction])])], [], true),
      ),
    ).toBe(false)
  })
  test(`${dimension}: reação impossível no caminho sem item não deve reprovar reação válida`, () => {
    expect(
      evaluatesCollectionMemory(rule, project([reaction], [se(compare('!=='), [reaction])])),
    ).toBe(true)
  })
  test(`${dimension}: coleta guardada por condições contraditórias não vira memória registrada`, () => {
    const collection = [
      se({ type: 'logicalNot', value: variable('outra') }, [
        se(variable('outra'), [assign('pegou', bool(true)), assign('outra', bool(true))]),
      ]),
    ]
    expect(evaluatesCollectionMemory(rule, project([reaction], [], true, collection))).toBe(false)
  })
  test(`${dimension}: elseif válido pertence à decisão de memória`, () => {
    const after = {
      ...se({ type: 'logicalNot', value: variable('pegou') }, []),
      elseif: [{ cond: bool(true), then: [reaction] }],
    }
    expect(evaluatesCollectionMemory(rule, project([], [], false, undefined, after))).toBe(true)
  })
  test(`${dimension}: elseif com reação antes da coleta não prova memória`, () => {
    const alsoBefore = {
      ...se(variable('pegou'), [reaction]),
      elseif: [{ cond: { type: 'logicalNot', value: variable('pegou') }, then: [reaction] }],
    }
    expect(evaluatesCollectionMemory(rule, project([], [], false, undefined, alsoBefore))).toBe(
      false,
    )
  })
}
