import { describe, expect, test } from 'bun:test'
import { childBandReason } from '../src/app/(app)/minha-familia/_components/child-band-explainer'

const view = (over: object) => ({
  band: 'explorador' as const,
  source: 'class' as const,
  classEndsOn: '2027-12-15',
  stale: false,
  ...over,
})

describe('por que a faixa é esta (aba Perfil)', () => {
  test('a turma abaixo da idade: vale a da turma e, no fim, a da idade', () => {
    expect(childBandReason('Sofia', view({}), '2017-09-12', '2026-12-07')).toBe(
      'Pela idade, Sofia já estaria na faixa Construtor. Enquanto Sofia está nesta turma, vale a faixa que a escola escolheu, em casa também. Quando a turma terminar, Sofia passa para a faixa Construtor.',
    )
  })

  test('a turma acima da idade: no fim, a faixa não volta para trás', () => {
    expect(
      childBandReason('Theo', view({ band: 'construtor' }), '2018-05-14', '2026-12-07'),
    ).toContain('Quando a turma terminar, a faixa não volta para trás.')
  })

  test('o piso depois da turma e a criança sem data', () => {
    expect(
      childBandReason(
        'Lia',
        view({ source: 'class-floor', classEndsOn: null }),
        null,
        '2026-12-07',
      ),
    ).toContain('a faixa não volta para trás')
    expect(
      childBandReason(
        'Lia',
        view({ band: null, source: 'none', classEndsOn: null }),
        null,
        '2026-12-07',
      ),
    ).toContain('Sem a data de nascimento')
  })
})
