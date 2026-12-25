import { describe, expect, test } from 'bun:test'
import { activityAttemptHref, activityBackTarget, activityOrigin } from '../src/lib/activity-return'

const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'

describe('atividade aberta por uma trilha', () => {
  test('preserva a mesma origem ao começar, continuar e recomeçar uma tentativa', () => {
    const origin = `trilha-${TRACK}`
    expect(activityOrigin(origin.toUpperCase())).toBe(origin)
    expect(activityAttemptHref('tentativa', origin)).toBe(
      `/bibliotecas/tentativa/tentativa?de=${origin}`,
    )
    expect(activityBackTarget('biblioteca', origin)).toEqual({
      href: `/trilhas/${TRACK}`,
      label: 'Voltar para a trilha',
    })
    expect(activityBackTarget('biblioteca', 'desafio')).toEqual({
      href: '/trilhas/desafio',
      label: 'Voltar para os desafios',
    })
  })

  test('link sem origem ou com caminho livre usa o retorno nativo da biblioteca', () => {
    for (const value of [
      undefined,
      '',
      'trilha-',
      'trilha-../../admin',
      `/trilhas/${TRACK}`,
      'https://fora.test',
    ]) {
      expect(activityOrigin(value)).toBeUndefined()
      expect(activityBackTarget('biblioteca', value)).toEqual({
        href: '/bibliotecas/biblioteca',
        label: 'Atividades',
      })
      expect(activityAttemptHref('tentativa', value)).toBe('/bibliotecas/tentativa/tentativa')
    }
  })
})
