import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * Trilhas por faixa (U3, prancha GE-Turma): a aba Combinados da turma no Escola (happy-dom). A chave
 * do ranking nos tablets, o aviso de quantos alunos a família tirou e o ranking do mês com o apelido
 * e o nome do cadastro. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 */
const previousNavigation = { ...(await import('next/navigation')) }
let refreshes = 0
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({
    refresh() {
      refreshes += 1
    },
    push() {},
    replace() {},
  }),
  usePathname: () => '/turmas',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  cleanup()
})

const { CombinadosTab } = await import('../src/components/screens/turma-combinados')
const data = await import('./fixtures/professor-data')

const klass = { ...(data.myClasses[0] as (typeof data.myClasses)[number]), rankingEnabled: true }
const ranking = {
  enabled: true as const,
  className: klass.name,
  monthKey: 'm:2026-12',
  hiddenCount: 3,
  entries: [
    {
      position: 1,
      xp: 1320,
      firstName: 'Duda P.',
      enrollmentId: '11111111-1111-4111-8111-111111111111',
      name: 'Davi Moura',
    },
    {
      position: 2,
      xp: 1180,
      firstName: 'Clara N.',
      enrollmentId: '22222222-2222-4222-8222-222222222222',
      name: 'Clara Nunes',
    },
  ],
}

describe('a aba Combinados da turma (U3)', () => {
  test('ligado: o mês, quem aparece com o nome do cadastro e quantos a família tirou', () => {
    render(<CombinadosTab klass={klass} ranking={ranking} />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Dezembro')
    expect(text).toContain('2 alunos no ranking')
    expect(text).toContain('Duda P.')
    expect(text).toContain('Davi Moura')
    expect(text).toContain('1.320 XP')
    expect(text).toContain(
      '3 alunos não aparecem: a família desligou o ranking ou a faixa começa sem ele.',
    )
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
  })

  test('desligar a chave salva na turma e relê a página', async () => {
    const calls: { url: string; body: string }[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), body: String(init?.body ?? '') })
        return Response.json({ class: { ...klass, rankingEnabled: false } })
      }),
      { preconnect: realFetch.preconnect },
    )
    const before = refreshes
    render(<CombinadosTab klass={klass} ranking={ranking} />)
    fireEvent.click(screen.getByRole('switch'))
    await waitFor(() => {
      if (refreshes === before) throw new Error('ainda não releu')
    })
    expect(calls).toEqual([
      { url: `/api/escola/turmas/${klass.id}/ranking`, body: JSON.stringify({ enabled: false }) },
    ])
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false')
  })

  test('ligado e sem a leitura: diz que não abriu, sem lista inventada', () => {
    render(<CombinadosTab klass={klass} ranking={null} />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('O ranking da turma não abriu agora.')
    expect(text.includes('alunos no ranking')).toBe(false)
  })
})
