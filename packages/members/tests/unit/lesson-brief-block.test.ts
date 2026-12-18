/**
 * A Proposta da parte (`brief`, Visionário, 18/12/2026) nos blocos do Pinta e do Molda.
 *
 * O que se trava: a borda declara o campo (sem ele o `normalize` do Elysia o apagaria em silêncio
 * e a aula publicaria sem a Proposta), recusa chave desconhecida, e a autoria recusa o `brief`
 * torto com a frase do core.
 */
import { describe, expect, it } from 'bun:test'
import { lessonBriefIssue } from '@sistemazero/core/learning'
import { getSchemaValidator } from 'elysia'
import { assertBlockCoherent } from '../../src/application/content-admin/content-admin.service'
import type { LessonBlockContent } from '../../src/domain/course/lesson-block'
import { BlockBody } from '../../src/interfaces/http/dtos'

const brief = {
  publico: 'a turma do 6º ano, no tablet',
  criterios: ['Dá para ler de longe', 'Usa no máximo três cores'],
  pedirTeste: true as const,
}

const pinta = (extra: Record<string, unknown> = {}) =>
  ({ kind: 'pinta', initialAsset: null, ...extra }) as unknown as LessonBlockContent
const molda = (extra: Record<string, unknown> = {}) =>
  ({
    kind: 'molda',
    start: { kind: 'empty' },
    modelName: 'minha-peca',
    ...extra,
  }) as unknown as LessonBlockContent

describe('brief na borda (corpo do bloco)', () => {
  const validator = getSchemaValidator(BlockBody, { normalize: true })

  for (const [nome, bloco] of [
    ['pinta', pinta],
    ['molda', molda],
  ] as const) {
    it(`${nome}: o brief chega inteiro ao serviço`, () => {
      const result = validator.safeParse({ content: bloco({ brief }) })
      expect(result.success).toBe(true)
      if (!result.success) throw new Error('brief recusado pela borda')
      expect((result.data as { content: { brief?: unknown } }).content.brief).toEqual(brief)
    })

    it(`${nome}: sem brief, o bloco é o de sempre`, () => {
      const result = validator.safeParse({ content: bloco() })
      expect(result.success).toBe(true)
      if (!result.success) throw new Error('bloco sem brief recusado')
      expect('brief' in (result.data as { content: object }).content).toBe(false)
    })

    it(`${nome}: a borda recusa a forma errada`, () => {
      for (const torto of [
        { ...brief, extra: 1 },
        { pedirTeste: false },
        { criterios: [] },
        { criterios: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
        { publico: 'x'.repeat(121) },
      ]) {
        expect(validator.safeParse({ content: bloco({ brief: torto }) }).success).toBe(false)
      }
    })
  }
})

describe('brief na autoria (assertBlockCoherent)', () => {
  it('aceita o brief certo e o bloco sem ele', () => {
    for (const bloco of [pinta, molda]) {
      expect(() => assertBlockCoherent(bloco({ brief }))).not.toThrow()
      expect(() => assertBlockCoherent(bloco())).not.toThrow()
    }
  })

  it('recusa o brief torto com a frase do core', () => {
    for (const torto of [
      { publico: ' com espaço ' },
      { criterios: ['Ler de longe', 'ler de longe'] },
      { criterios: ['duas\nlinhas'] },
      {},
    ]) {
      const frase = lessonBriefIssue(torto)
      expect(frase).not.toBeNull()
      for (const bloco of [pinta, molda]) {
        expect(() => assertBlockCoherent(bloco({ brief: torto }))).toThrow(frase as string)
      }
    }
  })
})
