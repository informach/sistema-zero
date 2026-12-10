import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { SchoolClassRankingView } from '../src/components/escola/school-class-ranking-view'

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o ranking da turma no tablet da escola. Compara textos e
 * booleanos (nunca o elemento num `expect` que falha).
 */
afterEach(() => cleanup())

const ranking = {
  enabled: true as const,
  className: '3º ano A',
  monthKey: 'm:2026-12',
  entries: [
    { position: 1, xp: 1320, firstName: 'Duda P.', isMe: false },
    { position: 2, xp: 1180, firstName: 'Clara N.', isMe: false },
    { position: 3, xp: 1095, firstName: 'Sofia C.', isMe: true },
  ],
}

describe('o ranking da turma no tablet (U3)', () => {
  test('a turma, o mês, a posição do aluno e a linha dele em destaque', () => {
    render(<SchoolClassRankingView ranking={ranking} />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('3º ano A · o XP de dezembro. Você está em 3º!')
    expect(text).toContain('1.320 XP')
    const mine = document.querySelector('li[aria-current="true"]')
    expect(mine?.textContent?.includes('Sofia C.') ?? false).toBe(true)
    expect(mine?.textContent?.includes('você') ?? false).toBe(true)
    expect(text).toContain('Desafio vale em dobro!')
  })

  test('desligado ou fora do ranking: ninguém aparece; sem leitura, diz que não abriu', () => {
    render(<SchoolClassRankingView ranking={{ enabled: false }} />)
    const off = document.body.textContent ?? ''
    expect(off).toContain('não está aparecendo para você agora')
    expect(off.includes('XP de')).toBe(false)
    cleanup()
    render(<SchoolClassRankingView ranking={null} />)
    expect(document.body.textContent ?? '').toContain('O ranking da turma não abriu agora.')
  })
})
