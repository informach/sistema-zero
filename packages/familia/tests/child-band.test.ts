import { describe, expect, test } from 'bun:test'
import { childBandLine, childBandMissingLine } from '../src/lib/child-band'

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

  test('o retrato antigo no dia do aniversário: nunca pula uma faixa nem mostra data que passou', () => {
    // Faz 9 anos hoje e o retrato ainda diz Explorador: a próxima seria a Construtor, hoje.
    expect(childBandLine({ ...byAge, stale: true }, '2017-12-07', '2026-12-07')).toBe(
      'Faixa Explorador (7 e 8 anos).',
    )
    expect(childBandLine({ ...byAge, band: 'construtor' }, '2017-12-07', '2026-12-08')).toBe(
      'Faixa Construtor (9 e 10 anos). Passa para a faixa Inventor em 07/12/2028, quando faz 11 anos.',
    )
  })
})

describe('sem faixa (revisão do U2)', () => {
  const none = { band: null, source: 'none', classEndsOn: null, stale: false } as const
  test('falta a data: pede para informar só a quem edita o perfil', () => {
    expect(childBandMissingLine('Lia', none, { canEditDetails: true })).toContain(
      'Informe a data em Perfil',
    )
    const reader = childBandMissingLine('Lia', none, { canEditDetails: false })
    expect(reader).toContain('Quem cuida do perfil pode informar a data.')
    expect(reader.includes('Informe')).toBe(false)
  })

  test('as fontes não responderam: nunca diz que falta a data', () => {
    const line = childBandMissingLine('Lia', { ...none, stale: true }, { canEditDetails: true })
    expect(line).toBe('Não deu para ler a faixa de Lia agora. Tente de novo daqui a pouco.')
  })
})
