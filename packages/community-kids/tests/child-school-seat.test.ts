import { describe, expect, test } from 'bun:test'
import { schoolSeatFromControls } from '../src/lib/child-school-seat'

/**
 * Lote F (revisão): a fonte Escola da Conta dos pais lê a vaga de cada filho no campo `school` das
 * chaves dos pais. Só a vaga lida diz "com escola" ou "sem escola"; a leitura que falhou, a resposta
 * torta e a vaga que o Members não conseguiu ler (`seatUnavailable`) ficam `undefined` (a linha some).
 */
const controls = { aiChat: true }

describe('a vaga da escola de um filho, nas chaves dos pais', () => {
  test('com vaga, sem vaga e a vaga com a regra indisponível (que continua sendo vaga)', () => {
    expect(
      schoolSeatFromControls({
        status: 200,
        body: { controls, school: { aiChat: false, reason: 'ano' } },
      }),
    ).toBe(true)
    expect(
      schoolSeatFromControls({
        status: 200,
        body: { controls, school: { aiChat: false, reason: 'indisponivel' } },
      }),
    ).toBe(true)
    expect(schoolSeatFromControls({ status: 200, body: { controls } })).toBe(false)
  })

  test('o que não deu para saber nunca vira "sem escola" nem "com escola"', () => {
    for (const read of [
      null,
      { status: 503, body: null },
      { status: 200, body: null },
      { status: 200, body: { school: { aiChat: true, reason: null } } },
      {
        status: 200,
        body: {
          controls,
          school: { aiChat: false, reason: 'indisponivel', seatUnavailable: true },
        },
      },
      { status: 200, body: { controls, school: { aiChat: 'talvez' } } },
    ])
      expect({ read, seat: schoolSeatFromControls(read) }).toEqual({ read, seat: undefined })
  })
})
