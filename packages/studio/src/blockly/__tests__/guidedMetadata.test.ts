import { describe, expect, test } from 'bun:test'
import { hasGuidedBlocklyMetadata } from '../guidedMetadata'

describe('proteção das marcas de atividade guiada na Ponte', () => {
  for (const block of [
    { type: 'sz_jt_answer', editable: false },
    { type: 'sz_jt_answer', movable: false },
    { type: 'sz_jt_answer', deletable: false },
    { type: 'sz_jt_answer', data: '{"szAssembler":["VALUE"]}' },
    { type: 'sz_gap' },
  ])
    test(`reconhece ${JSON.stringify(block)} em qualquer soquete`, () => {
      expect(
        hasGuidedBlocklyMetadata({
          blocks: { blocks: [{ type: 'sz_frame_jt_rule', inputs: { CHILDREN: { block } } }] },
        }),
      ).toBe(true)
    })
  test('não restringe projetos comuns, dados de outras ferramentas ou marcas vazias', () => {
    for (const state of [
      null,
      {},
      {
        blocks: {
          blocks: [
            { type: 'sz_js_log', data: 'anotação' },
            { type: 'sz_jt_ask', data: '{"szAssembler":[]}' },
          ],
        },
      },
    ])
      expect(hasGuidedBlocklyMetadata(state)).toBe(false)
  })
})
