import { expect, test } from 'bun:test'
import type { CollectionMemoryRule } from '@sistemazero/core/learning'
import { SZIRV2Schema } from '../../ir/schema'
import { evaluateStudioProjectStructure } from '../projectCheckAuthoring'

function fixture(
  dimension: '2d' | '3d',
  names: readonly [string, string, string],
  memory = 'pegou',
) {
  const [actor, item, destination] = names
  const scene =
    dimension === '3d'
      ? [{ type: 'g3d:createFullscreenScene', __id: 'world', varName: 'mundo', bg: '#ffffff' }]
      : []
  const objects = names.map((varName, index) =>
    dimension === '2d'
      ? {
          type: 'g2d:createImageSprite',
          __id: `object-${index}`,
          varName,
          x: 0,
          y: 0,
          w: 32,
          h: 32,
          image: 'flor',
        }
      : index === 2
        ? {
            type: 'g3d:createModelFile',
            __id: `object-${index}`,
            varName,
            worldVar: 'mundo',
            size: 1,
            asset: 'flor.glb',
          }
        : {
            type: 'g3d:createBox',
            __id: `object-${index}`,
            varName,
            worldVar: 'mundo',
            size: 1,
            color: '#00ff00',
          },
  )
  const encounter = (target: string, body: unknown[]) =>
    dimension === '2d'
      ? { type: 'g2d:onOverlap', aVar: actor, bVar: target, body }
      : { type: 'g3d:onTouch', objVar: actor, otherVar: target, body }
  const header = {
    version: 2,
    html: [],
    css: [],
    extensions: [{ extensionId: dimension === '2d' ? 'game-2d' : 'game-3d' }],
  }
  const initial = {
    ir: {
      ...header,
      behavior: { molds: [], start: [...scene, ...objects], events: [], loops: [] },
    },
  }
  const project = {
    ir: {
      ...header,
      behavior: {
        molds: [],
        start: [
          { type: 'var', name: memory, value: { type: 'bool', value: false } },
          ...scene,
          ...objects,
        ],
        events: [
          encounter(item, [{ type: 'assign', name: memory, value: { type: 'bool', value: true } }]),
          encounter(destination, [
            {
              type: 'if',
              cond: { type: 'var', name: memory },
              then: [
                dimension === '2d'
                  ? { type: 'g2d:setImage', spriteVar: destination, image: 'flor' }
                  : { type: 'g3d:modelAnimation', objVar: destination, op: 'tocar', clip: 'abrir' },
              ],
              else: [],
            },
          ]),
        ],
        loops: [],
      },
    },
  }
  for (const example of [initial, project]) {
    const parsed = SZIRV2Schema.safeParse(example.ir)
    expect(parsed.success, parsed.success ? '' : parsed.error.message).toBe(true)
  }
  return { initial, project }
}

for (const dimension of ['2d', '3d'] as const) {
  const rule: CollectionMemoryRule = {
    type: 'collectionMemory',
    dimension,
    actor: 'personagem',
    item: 'regador',
    destination: 'flor',
  }
  test(`${dimension}: renomear consistentemente os símbolos do modelo mantém a prova causal`, () => {
    const reference = fixture(dimension, ['personagem', 'regador', 'flor'])
    const actual = fixture(dimension, ['herói', 'ferramenta', 'jardim'], 'possoCuidar')
    const before = JSON.stringify({ reference, actual })
    expect(evaluateStudioProjectStructure(rule, reference.project, reference.initial)).toBe(true)
    expect(evaluateStudioProjectStructure(rule, actual.project, reference.initial)).toBe(true)
    expect(JSON.stringify({ reference, actual })).toBe(before)
  })

  test(`${dimension}: o vínculo do modelo não aprova leituras de outra variável nem dados desconectados`, () => {
    const reference = fixture(dimension, ['personagem', 'regador', 'flor'])
    const actual = fixture(dimension, ['herói', 'ferramenta', 'jardim'], 'possoCuidar')
    const decision = actual.project.ir.behavior.events[1]?.body[0]
    if (typeof decision !== 'object' || decision === null || !('cond' in decision))
      throw Error('Decisão da fixture ausente')
    decision.cond = { type: 'var', name: 'outraMemória' }
    expect(evaluateStudioProjectStructure(rule, actual.project, reference.initial)).toBe(false)
  })
}
