import { expect, test } from 'bun:test'
import type { SectionStructureRule } from '@sistemazero/core/learning'
import { bindInitialProjectSymbolNames } from '../../check/initialProjectSymbols'
import { SZIRV2Schema } from '../../ir/schema'
import { evaluateStudioProjectStructure } from '../projectCheckAuthoring'

const sprite = (actor: string, ids: boolean) => ({
  type: 'g2d:createImageSprite',
  ...(ids ? { __id: 'actor' } : {}),
  varName: actor,
  image: 'personagem',
  x: 10,
  y: 20,
  w: 32,
  h: 32,
})

function fixture(actor: string, memory: string, ids = true) {
  const source = {
    ir: {
      version: 2,
      html: [],
      css: [],
      extensions: [{ extensionId: 'game-2d' }],
      behavior: {
        molds: [],
        start: [
          sprite(actor, ids),
          {
            type: 'var',
            ...(ids ? { __id: 'memory' } : {}),
            name: memory,
            value: { type: 'bool', value: false },
          },
        ],
        events: [],
        loops: [],
      },
    },
    blocksState: {
      blocks: {
        blocks: [
          {
            type: 'sz_frame_start',
            inputs: {
              CHILDREN: {
                block: {
                  type: 'sz_g2d_set_image',
                  fields: { SPRITE: actor, IMAGE: 'personagem' },
                  next: {
                    block: {
                      type: 'sz_js_var_assign',
                      fields: { NAME: memory },
                      inputs: {
                        VALUE: { block: { type: 'sz_val_variable', fields: { NAME: memory } } },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
  }
  const parsed = SZIRV2Schema.safeParse(source.ir)
  expect(parsed.success, parsed.success ? '' : parsed.error.message).toBe(true)
  return source
}

function firstBlock(project: ReturnType<typeof fixture>) {
  const frame = project.blocksState.blocks.blocks[0]
  if (!frame) throw new Error('Fixture frame missing')
  return frame.inputs.CHILDREN.block
}

const imageRule: SectionStructureRule = {
  type: 'usesBlock',
  blockType: 'sz_g2d_set_image',
  fields: { SPRITE: 'personagem', IMAGE: 'personagem' },
}

test('a block reference follows the renamed model while an equal image name stays literal', () => {
  const initial = fixture('personagem', 'temChave')
  const actual = fixture('herói', 'possoAbrir')
  const before = JSON.stringify({ initial, actual, imageRule })
  expect(evaluateStudioProjectStructure(imageRule, initial, initial)).toBe(true)
  expect(evaluateStudioProjectStructure(imageRule, actual, initial)).toBe(true)
  expect(JSON.stringify({ initial, actual, imageRule })).toBe(before)
  firstBlock(actual).fields.IMAGE = 'herói'
  expect(evaluateStudioProjectStructure(imageRule, actual, initial)).toBe(false)
})

test('recursive sockets and later siblings keep the same variable binding', () => {
  const initial = fixture('personagem', 'temChave')
  const actual = fixture('herói', 'possoAbrir')
  const rule: SectionStructureRule = {
    ...imageRule,
    beforePattern: {
      blockType: 'sz_js_var_assign',
      fields: { NAME: 'temChave' },
      inputBlocksAll: {
        VALUE: [{ blockType: 'sz_val_variable', fields: { NAME: 'temChave' } }],
      },
    },
  }
  expect(evaluateStudioProjectStructure(rule, actual, initial)).toBe(true)
  firstBlock(actual).next.block.inputs.VALUE.block.fields.NAME = 'outra'
  expect(evaluateStudioProjectStructure(rule, actual, initial)).toBe(false)
})

test('field options and complete alternatives resolve only reference fields', () => {
  const initial = fixture('personagem', 'temChave')
  const actual = fixture('herói', 'possoAbrir')
  const rules: SectionStructureRule[] = [
    {
      type: 'usesBlock',
      blockType: 'sz_g2d_set_image',
      fieldOptions: { SPRITE: ['personagem'], IMAGE: ['personagem'] },
    },
    {
      type: 'usesBlock',
      blockType: 'sz_g2d_set_image',
      fieldAlternatives: [{ SPRITE: 'personagem', IMAGE: 'personagem' }],
    },
  ]
  for (const rule of rules) expect(evaluateStudioProjectStructure(rule, actual, initial)).toBe(true)
})

test('equivalent declarations without IDs do not prescribe model node IDs', () => {
  const initial = fixture('personagem', 'temChave', false)
  const actual = fixture('herói', 'possoAbrir', false)
  const symbols = bindInitialProjectSymbolNames(actual, initial)
  expect(symbols.variable('personagem')).toBe('herói')
  expect(symbols.variable('temChave')).toBe('possoAbrir')
  expect(evaluateStudioProjectStructure(imageRule, actual, initial)).toBe(true)
})

test('recreating equivalent declarations with different IDs keeps the model reference', () => {
  const initial = fixture('personagem', 'temChave')
  const actual = fixture('herói', 'possoAbrir')
  for (const [index, node] of actual.ir.behavior.start.entries()) node.__id = `new-${index}`
  expect(SZIRV2Schema.safeParse(actual.ir).success).toBe(true)
  expect(evaluateStudioProjectStructure(imageRule, actual, initial)).toBe(true)
})

test('ambiguous equivalent declarations are inconclusive instead of prescribing the old spelling', () => {
  const initial = fixture('personagem', 'temChave', false)
  const actual = fixture('herói', 'possoAbrir', false)
  actual.ir.behavior.start.push(sprite('outro', false))
  expect(SZIRV2Schema.safeParse(actual.ir).success).toBe(true)
  const before = JSON.stringify(actual)
  expect(() => bindInitialProjectSymbolNames(actual, initial).variable('personagem')).toThrow()
  expect(JSON.stringify(actual)).toBe(before)
})
