import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { EnrollmentFollowUpView, EnrollmentMuralView } from '@sistemazero/core/institutions'
import type { InstitutionEnrollmentWithMural } from '@sistemazero/member-shell/lib/institution-enrollment'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

/**
 * A B10 na página da inscrição (Famílias e Escolas, lote 19; contrato
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 10.1, 12.3 e 15.7): o que a clínica ou
 * o projeto vê e não vê, quem tem acesso, o link do plano, o mural de sempre, encerrar, a inscrição
 * encerrada pela instituição, o "pronto" só com `?pronto=1` e a escola sem a B10.
 */

// ⚠️ Espalhe o módulo inteiro e NÃO restaure no fim (a receita dos outros mocks de navegação do
// pacote: bun:test não isola module mocks por arquivo).
let refreshes = 0
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    push: () => {},
    refresh: () => {
      refreshes++
    },
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

const { InscricaoStatusClient } = await import(
  '../src/app/pais/inscricao/[id]/inscricao-status-client'
)

const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000119'
const PROFILE_ID = '80000000-0000-4000-8000-000000000119'
const PLAN_ID = '90000000-0000-4000-8000-000000000119'
const course = {
  slug: 'transformando-o-vilao-em-aliado',
  title: 'Transformando o vilão em aliado',
  lessons: 7,
  firstLessonId: '90000000-0000-4000-8000-000000000001',
}

function enrollment(
  over: Partial<InstitutionEnrollmentWithMural> = {},
): InstitutionEnrollmentWithMural {
  return {
    id: ENROLLMENT_ID,
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'confirmada',
    payable: false,
    institutionSellsCodePlan: true,
    child: { profileId: PROFILE_ID, name: 'Theo Martins' },
    grade: null,
    professionalName: 'Camila L.',
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo.',
      at: '2026-08-20T15:00:00.000Z',
    },
    confirmedAt: '2026-08-20T15:05:00.000Z',
    endedAt: null,
    createdAt: '2026-08-20T15:00:00.000Z',
    ...over,
  }
}

function followUp(over: Partial<EnrollmentFollowUpView> = {}): EnrollmentFollowUpView {
  return {
    enrollmentId: ENROLLMENT_ID,
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    child: { profileId: PROFILE_ID, name: 'Theo Martins' },
    professional: { shortName: 'Camila L.' },
    coordination: [{ shortName: 'Sílvia R.' }],
    authorizedAt: '2026-08-20T15:00:00.000Z',
    plan: {
      id: PLAN_ID,
      objective: 'Terminar o que começa',
      lessonSetTitle: 'A Chave do Farol, aulas 4 a 6',
      weeklyLessons: 2,
      passedAt: '2026-11-23T12:00:00.000Z',
      reviewOn: null,
      lessonsTotal: 3,
      lessonsDone: 2,
      lessonsThisWeek: 2,
      progressUnavailable: false,
    },
    ...over,
  }
}

type Call = { path: string; method: string; body: unknown }
const calls: Call[] = []
let answer: (call: Call) => { status: number; body: unknown } = () => ({ status: 503, body: {} })
const originalFetch = globalThis.fetch

beforeEach(() => {
  calls.length = 0
  refreshes = 0
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path =
        typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url
      const call = {
        path,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
      }
      calls.push(call)
      const { status, body } = answer(call)
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      })
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function show(
  value: InstitutionEnrollmentWithMural,
  view: EnrollmentFollowUpView | null = followUp(),
  pronto = false,
) {
  return render(
    <InscricaoStatusClient
      enrollment={value}
      parentFirstName="Marina"
      profiles={[]}
      course={course}
      maxProfiles={2}
      followUp={view}
      pronto={pronto}
    />,
  )
}
const page = () => document.body.textContent ?? ''
const items = (heading: string) => {
  const section = screen.getByRole('heading', { name: heading }).closest('section')
  return [...(section?.querySelectorAll('li') ?? [])].map((li) => li.textContent ?? '')
}

describe('lote 19: a B10 da clínica', () => {
  test('com o acompanhamento: o título, quem vê, quem não vê, as pessoas e o plano', () => {
    show(enrollment())
    expect(screen.getByRole('heading', { name: 'O que a Clínica Girassol vê' }).tagName).toBe('H1')
    expect(page()).toContain('Theo, com Camila L. Você autorizou em 20 de agosto.')
    expect(screen.getByRole('link', { name: 'Início' }).getAttribute('href')).toBe('/pais')
    expect(items('A clínica vê')).toEqual([
      'O posto de Theo na Jornada do Criador.',
      'O plano que vocês combinaram.',
      'As aulas desse plano e o que Theo fez nelas.',
      'As habilidades praticadas nessas aulas.',
    ])
    expect(items('A clínica não vê')).toEqual([
      'O que Theo faz fora do plano.',
      'A escola de Theo e as tarefas da escola.',
      'O tempo de uso e os aparelhos de casa.',
      'Os seus pagamentos.',
      'Nenhuma conversa com Theo. Quem atende não troca mensagens com a criança.',
    ])
    expect(items('Quem são as pessoas com acesso')).toEqual([
      'Camila L. · Profissional. Vê o plano combinado e os fatos da semana de Theo.',
      'Sílvia R. · Coordenação. Vê só que Theo tem acompanhamento ali e com quem.',
    ])
    expect(
      screen
        .getByRole('link', { name: 'Ver o plano combinado na página de Theo' })
        .getAttribute('href'),
    ).toBe(`/pais/crianca/${PROFILE_ID}?aba=progresso`)
    const end = document.getElementById('encerrar')
    expect(end?.textContent).toContain(
      'Camila L. deixa de ver Theo em até 15 minutos. O plano da família não muda.',
    )
  })

  test('regra 114: sem recados, sem os projetos das aulas e sem palavras proibidas', () => {
    show(enrollment())
    const text = page()
    for (const banned of ['recado', 'projetos delas', '—', 'em breve', 'em preparação'])
      expect(text.toLowerCase().includes(banned)).toBe(false)
    expect(/\bIA\b/.test(text)).toBe(false)
    expect(/\s(ele|ela|dele|dela)\s/i.test(` ${text} `)).toBe(false)
  })

  test('sem profissional: a frase de quem ainda não tem e a coordenação', () => {
    show(enrollment({ professionalName: null }), followUp({ professional: null }))
    expect(page()).toContain(
      'Theo, com a equipe da Clínica Girassol. Você autorizou em 20 de agosto.',
    )
    expect(items('Quem são as pessoas com acesso')).toEqual([
      'Ainda sem profissional escolhido. A coordenação escolhe quem atende, e o nome aparece aqui.',
      'Sílvia R. · Coordenação. Vê só que Theo tem acompanhamento ali e com quem.',
    ])
    expect(document.getElementById('encerrar')?.textContent).toContain(
      'A equipe da Clínica Girassol deixa de ver Theo em até 15 minutos.',
    )
  })

  test('o acompanhamento lido vence a inscrição (a coordenação trocou quem atende)', () => {
    show(
      enrollment({ professionalName: null }),
      followUp({ professional: { shortName: 'Tânia M.' } }),
    )
    expect(page()).toContain('Theo, com Tânia M.')
    expect(page().includes('com a equipe')).toBe(false)
  })

  test('sem plano combinado: sem o link do plano', () => {
    show(enrollment(), followUp({ plan: null }))
    expect(screen.queryByRole('link', { name: /Ver o plano combinado/ }) === null).toBe(true)
    expect(items('Quem são as pessoas com acesso').length).toBe(2)
  })

  test('sem o acompanhamento (serviço fora ou antigo): sem as pessoas e sem o plano; o resto fica', () => {
    show(enrollment(), null)
    expect(screen.getByRole('heading', { name: 'O que a Clínica Girassol vê' }) !== null).toBe(true)
    expect(page()).toContain('Theo, com Camila L. Você autorizou em 20 de agosto.')
    expect(items('A clínica vê').length).toBe(4)
    expect(page().includes('Quem são as pessoas com acesso')).toBe(false)
    expect(screen.queryByRole('link', { name: /Ver o plano combinado/ }) === null).toBe(true)
    expect(document.getElementById('encerrar') !== null).toBe(true)
  })

  test('o mural da clínica continua dentro da B10', () => {
    const mural: EnrollmentMuralView = { on: false, consent: false, consentAt: null }
    show(enrollment({ mural }))
    expect(screen.getByRole('heading', { name: 'Mural da Clínica Girassol' }) !== null).toBe(true)
    const text = page()
    expect(text.indexOf('Quem são as pessoas com acesso') < text.indexOf('Mural da Clínica')).toBe(
      true,
    )
    expect(text.indexOf('Mural da Clínica') < text.indexOf('deixa de ver Theo')).toBe(true)
  })

  test('encerrar: a janela de sempre e o pedido', async () => {
    show(enrollment())
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar o acompanhamento' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Encerrar o acompanhamento da Clínica Girassol?',
    })
    expect(dialog.textContent ?? '').toContain('O plano da família continua como está')
    answer = () => ({
      status: 200,
      body: {
        enrollment: enrollment({
          status: 'encerrada',
          endedAt: '2026-11-30T15:00:00.000Z',
          endedBy: 'familia',
        }),
      },
    })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Encerrar' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(/O acompanhamento da Clínica Girassol foi encerrado em/) !== null,
      ).toBe(true),
    )
    expect(calls).toEqual([
      { path: `/api/codigo/inscricoes/${ENROLLMENT_ID}/encerrar`, method: 'POST', body: {} },
    ])
    expect(refreshes).toBe(1)
  })
})

describe('lote 19: a B10 do projeto', () => {
  test('"O projeto vê", com o nome do projeto no título', () => {
    show(
      enrollment({ institutionName: 'Projeto Semear', institutionKind: 'parceira' }),
      followUp({ institution: { name: 'Projeto Semear', kind: 'parceira' } }),
    )
    expect(screen.getByRole('heading', { name: 'O que o Projeto Semear vê' }) !== null).toBe(true)
    expect(items('O projeto vê').length).toBe(4)
    expect(items('O projeto não vê').length).toBe(5)
  })

  test('sem profissional e sem o acompanhamento: com a equipe do projeto', () => {
    show(
      enrollment({
        institutionName: 'Projeto Semear',
        institutionKind: 'parceira',
        professionalName: null,
      }),
      null,
    )
    expect(page()).toContain('Theo, com a equipe do Projeto Semear.')
  })
})

describe('lote 19: o "pronto", a encerrada pela instituição e a escola', () => {
  test('o "pronto" só com ?pronto=1, e então antes da B10', () => {
    show(enrollment(), followUp(), true)
    const text = page()
    expect(text).toContain(
      'Pronto, Marina. A inscrição de Theo Martins na Clínica Girassol está feita.',
    )
    expect(text.indexOf('Comece o seu curso') < text.indexOf('O que a Clínica Girassol vê')).toBe(
      true,
    )
    cleanup()
    show(enrollment())
    expect(page().includes('Pronto, Marina')).toBe(false)
  })

  test('encerrada pela instituição: quem encerrou e quando', () => {
    show(
      enrollment({
        status: 'encerrada',
        endedAt: '2026-10-03T15:00:00.000Z',
        endedBy: 'instituicao',
      }),
      null,
    )
    expect(
      screen.getByRole('heading', {
        name: 'A Clínica Girassol encerrou o acompanhamento em 3 de outubro.',
      }) !== null,
    ).toBe(true)
  })

  test('encerrada pela família (ou serviço antigo sem o campo): a frase de sempre', () => {
    show(enrollment({ status: 'encerrada', endedAt: '2026-10-03T15:00:00.000Z' }), null)
    expect(page()).toContain('O acompanhamento da Clínica Girassol foi encerrado em 03/10/2026.')
  })

  test('a escola (contraturno) fica sem a B10', () => {
    show(
      enrollment({
        institutionName: 'Colégio Araucária',
        institutionKind: 'escola',
        grade: 'ef6',
        professionalName: null,
      }),
      null,
    )
    expect(page().includes('Quem são as pessoas com acesso')).toBe(false)
    expect(screen.queryByRole('heading', { name: /vê$/ })?.textContent).toBe(
      'O que Colégio Araucária vê',
    )
    expect(document.getElementById('encerrar') === null).toBe(true)
  })
})
