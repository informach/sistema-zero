/**
 * Bloco de aula do MOLDA (29/11/2026) — domínio, borda e vaga de arte.
 *
 * As listas (modelos prontos, faixas de ferramenta) moram no core e são conferidas contra o Molda
 * lá (`packages/molda/src/lesson/core-conformance.test.ts`); aqui o que se trava é que o DTO, o
 * domínio e a régua da vaga as usam todas.
 */
import { describe, expect, it } from 'bun:test'
import {
  MOLDA_LESSON_TEMPLATE_IDS,
  MOLDA_LESSON_TOOL_TIERS,
  type StudioArtSlotImport,
} from '@sistemazero/core/learning'
import { MOLDA_TEMPLATE_IDS } from '@sistemazero/molda/scene-document'
import { assertBlockCoherent } from '../../src/application/content-admin/content-admin.service'
import {
  artSlotFillers,
  hasArtSlots,
  lessonArtSlotBlocks,
  studioGameModelNames,
  toArtSlotCourseBlock,
} from '../../src/domain/course/art-slot-course'
import {
  isCompletionGatingBlock,
  isSubmissionBlockKind,
  LESSON_BLOCK_KINDS,
  type LessonBlockContent,
  MAX_MOLDA_LESSON_CHARS,
  type MoldaBlock,
} from '../../src/domain/course/lesson-block'
import { LESSON_CREATION_BLOCK_KIND } from '../../src/domain/creations/creation'
import { LessonBlockContentSchema } from '../../src/interfaces/http/dtos'

const bloco = (extra: Partial<MoldaBlock> = {}): MoldaBlock => ({
  kind: 'molda',
  start: { kind: 'empty' },
  modelName: 'minha-peca',
  ...extra,
})

/** A variante `molda` do TypeBox de verdade. */
function moldaSchema() {
  const variantes = (LessonBlockContentSchema as { anyOf?: unknown[] }).anyOf ?? []
  return variantes.find(
    (v) =>
      (v as { properties?: { kind?: { const?: unknown } } }).properties?.kind?.const === 'molda',
  ) as
    | {
        properties: {
          start: { anyOf: { properties: { templateId?: { anyOf: { const: string }[] } } }[] }
          allowTools: { anyOf: { const: string }[] }
        }
      }
    | undefined
}

describe('bloco molda no domínio', () => {
  it('é um kind de bloco conhecido, com entrega e rascunho próprio', () => {
    expect(LESSON_BLOCK_KINDS).toContain('molda')
    // ⚠️ Depois de todos os anteriores: espelha o `ADD VALUE` da migration 0179 (o schema põe na
    // mesma ordem). O Conheça a aula (0320) veio depois dele.
    expect(LESSON_BLOCK_KINDS.slice(-3)).toEqual(['molda', 'conheca', 'pensa'])
    expect(isSubmissionBlockKind('molda')).toBe(true)
    expect(LESSON_CREATION_BLOCK_KIND['lesson-molda']).toBe('molda')
  })

  it('🚨 trava a conclusão, salvo no modo exploração', () => {
    expect(isCompletionGatingBlock(bloco())).toBe(true)
    expect(isCompletionGatingBlock(bloco({ purpose: 'submission' }))).toBe(true)
    expect(isCompletionGatingBlock(bloco({ purpose: 'experiment' }))).toBe(false)
  })

  it('🚨 o teto do modelo cabe dentro do teto de corpo do gateway (2 MB)', () => {
    expect(MAX_MOLDA_LESSON_CHARS).toBeLessThan(2 * 1024 * 1024 - 100_000)
  })
})

describe('bloco molda na borda', () => {
  it('o DTO aceita exatamente os modelos prontos e as faixas do core (e do Molda)', () => {
    const schema = moldaSchema()
    expect(schema).toBeDefined()
    const template = schema?.properties.start.anyOf.find((v) => v.properties.templateId)
    expect(template?.properties.templateId?.anyOf.map((v) => v.const)).toEqual([
      ...MOLDA_LESSON_TEMPLATE_IDS,
    ])
    expect(schema?.properties.allowTools.anyOf.map((v) => v.const)).toEqual([
      ...MOLDA_LESSON_TOOL_TIERS,
    ])
    expect([...MOLDA_TEMPLATE_IDS]).toEqual([...MOLDA_LESSON_TEMPLATE_IDS])
  })

  it('assertBlockCoherent usa a régua do core', () => {
    expect(() => assertBlockCoherent(bloco())).not.toThrow()
    expect(() =>
      assertBlockCoherent(bloco({ purpose: 'experiment', artSlot: { name: 'peca' } })),
    ).toThrow('vaga de arte')
    expect(() =>
      assertBlockCoherent(bloco({ start: { kind: 'template', templateId: 'dragao' } })),
    ).toThrow('modelo pronto')
    expect(() =>
      assertBlockCoherent({ ...bloco(), extra: 1 } as unknown as LessonBlockContent),
    ).toThrow('desconhecidos')
  })
})

describe('vaga de arte do bloco molda', () => {
  const position = {
    lessonId: 'aula',
    lessonTitle: 'Aula',
    moduleOrder: 0,
    lessonOrder: 0,
  }
  const jogo = (artSlots: StudioArtSlotImport[], assets: unknown[]) => ({
    id: 'jogo',
    content: { kind: 'studio', initialProject: { assets }, artSlots },
  })

  it('o bloco com vaga entra na conferência como filler `molda`, e o jogo traz os modelos 3D', () => {
    expect(hasArtSlots(bloco({ artSlot: { name: 'peca' } }))).toBe(true)
    expect(hasArtSlots(bloco())).toBe(false)
    expect(
      studioGameModelNames([
        { kind: 'model3d', name: 'nave' },
        { kind: 'image', name: 'farol' },
        { kind: 'model3d' },
      ] as never),
    ).toEqual([])
    expect(
      studioGameModelNames({
        assets: [
          { kind: 'model3d', name: 'nave' },
          { kind: 'image', name: 'farol' },
          { kind: 'model3d' },
        ],
      }),
    ).toEqual(['nave'])

    const blocks = lessonArtSlotBlocks(
      position,
      [
        { id: 'modelo', content: bloco({ artSlot: { name: 'peca' } }) },
        jogo([{ name: 'peca', mode: 'add' }], [{ kind: 'model3d', name: 'nave' }]),
      ],
      undefined,
    )
    expect(blocks.map((b) => b.kind)).toEqual(['molda', 'studio'])
    expect(blocks[1]).toMatchObject({ modelNames: ['nave'], imageNames: [] })
    expect(artSlotFillers(blocks, ['peca']).get('peca')).toEqual({
      blockId: 'modelo',
      replaces: null,
      assetKind: 'model3d',
    })
  })

  it('vaga ilegível fica de fora, como no Pinta', () => {
    expect(
      toArtSlotCourseBlock({
        blockId: 'b',
        lessonId: 'l',
        kind: 'molda',
        lessonTitle: 'Aula',
        order: [0],
        artSlot: { name: 'Peça Torta' },
        artSlots: null,
        imageNames: [],
      }),
    ).toBeNull()
  })
})
