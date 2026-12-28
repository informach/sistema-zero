import { describe, expect, test } from 'bun:test'
import { isSectionCompletion } from '@sistemazero/core/learning'
import { getSchemaValidator } from 'elysia'
import { SectionCompletionSchema } from '../../src/interfaces/http/learning.dtos'

const validador = getSchemaValidator(SectionCompletionSchema)
const conclusao = (rule: unknown) => ({
  version: 1,
  blockIds: [],
  projectChecks: [{ id: 'resultado', label: 'O gato anda e, depois, pula.', rule }],
})

describe('DTO: o resultado da partida na Cena Viva (cenaVivaResult)', () => {
  test('guarda cada campo da regra, sem apagar nenhum', () => {
    const regra = {
      type: 'cenaVivaResult',
      start: [
        { does: 'walk', who: 'pronta:gato', when: 'comecar', times: 2 },
        { does: 'meet', who: 'pronta:gato', near: 'pronta:estrela' },
        {
          does: 'stop',
          who: 'pronta:gato',
          near: 'pronta:estrela',
          columns: 0,
          rows: 1,
          levels: 2,
        },
      ],
      tap: { who: 'pronta:gato', steps: [{ does: 'jump', who: 'pronta:gato' }] },
    }
    const corpo = conclusao(regra)
    expect(validador.Check(corpo)).toBe(true)
    expect(validador.Clean?.(structuredClone(corpo)) ?? corpo).toEqual(corpo)
    expect(isSectionCompletion(corpo)).toBe(true)
  })

  test('recusa feito desconhecido, lista vazia e distância fora do palco', () => {
    for (const start of [
      [{ does: 'voar' }],
      [],
      [{ does: 'stop', who: 'pronta:gato', near: 'pronta:estrela', columns: 9 }],
      [{ does: 'stop', who: 'pronta:foguete', near: 'pronta:estrela', levels: 6 }],
      [{ does: 'stop', who: 'pronta:foguete', near: 'pronta:estrela', levels: -6 }],
    ])
      expect(validador.Check(conclusao({ type: 'cenaVivaResult', start }))).toBe(false)
  })
})
