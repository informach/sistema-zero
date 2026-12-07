import { describe, expect, test } from 'bun:test'
import { childBandLine } from '../src/lib/child-band'

const byAge = { band: 'explorador', source: 'age', classEndsOn: null, stale: false } as const

describe('a frase da faixa do filho', () => {
  test('pela idade: a faixa, as idades e quando muda (da data que o responsável já tem)', () => {
    expect(childBandLine(byAge, '2018-05-14', '2026-12-07')).toBe(
      'Faixa Explorador (7 e 8 anos). Passa para a faixa Construtor em 14/05/2027, quando faz 9 anos.',
    )
  })

  test('pela turma: sem data de mudança (a faixa muda com a turma)', () => {
    expect(
      childBandLine(
        { ...byAge, source: 'class', classEndsOn: '2026-12-18' },
        '2018-05-14',
        '2026-12-07',
      ),
    ).toBe('Faixa Explorador (7 e 8 anos), pela turma da escola.')
  })

  test('sem data de nascimento, só a faixa; sem faixa, nada', () => {
    expect(childBandLine(byAge, null, '2026-12-07')).toBe('Faixa Explorador (7 e 8 anos).')
    expect(childBandLine({ ...byAge, band: null, source: 'none' }, null, '2026-12-07')).toBeNull()
  })
})
