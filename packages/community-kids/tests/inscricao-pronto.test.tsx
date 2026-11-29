import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { subscriptionPlan } from './fixtures/family-plan-options'

/**
 * A situação da inscrição pelo código e a tela "pronto" (Famílias e Escolas, lote 14; tela B4 e a
 * seção 7.6 do contrato `docs/familias-e-escolas/contratos/lote-14-codigo.md`).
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
const { lastCodePlanFrom } = await import('../src/lib/codigo-inscricao')

const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000014'
const PROFILE_ID = '80000000-0000-4000-8000-000000000014'
const course = {
  slug: 'transformando-o-vilao-em-aliado',
  title: 'Transformando o vilão em aliado',
  lessons: 7,
  firstLessonId: '90000000-0000-4000-8000-000000000001',
}

function enrollment(over: Partial<InstitutionEnrollmentView> = {}): InstitutionEnrollmentView {
  return {
    id: ENROLLMENT_ID,
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'confirmada',
    payable: false,
    institutionSellsCodePlan: true,
    child: { profileId: PROFILE_ID, name: 'Theo' },
    grade: null,
    professionalName: 'Camila L.',
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo.',
      at: '2026-11-29T12:00:00.000Z',
    },
    confirmedAt: '2026-11-29T12:05:00.000Z',
    endedAt: null,
    createdAt: '2026-11-29T12:00:00.000Z',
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
  value: InstitutionEnrollmentView,
  profiles: { id: string; label: string }[] = [],
  maxProfiles: number | null = 2,
  pronto = false,
) {
  return render(
    <InscricaoStatusClient
      enrollment={value}
      parentFirstName="Marina"
      profiles={profiles}
      course={course}
      maxProfiles={maxProfiles}
      pronto={pronto}
    />,
  )
}
const page = () => document.body.textContent ?? ''

describe('lote 14: a tela "pronto" (B4)', () => {
  test('clínica com profissional e ?pronto=1: os três passos e os links, antes da B10', () => {
    show(enrollment(), [], 2, true)
    expect(
      screen.getByRole('heading', {
        name: 'Pronto, Marina. A inscrição de Theo na Clínica Girassol está feita.',
      }) !== null,
    ).toBe(true)
    expect(screen.getByRole('link', { name: 'Autorizar um aparelho' }).getAttribute('href')).toBe(
      `/pais/crianca/${PROFILE_ID}?aba=aparelhos`,
    )
    expect(screen.getByRole('link', { name: 'Abrir a área dos pais' }).getAttribute('href')).toBe(
      '/pais',
    )
    expect(screen.getByRole('link', { name: 'Ver a primeira aula' }).getAttribute('href')).toBe(
      `/pais/cursos/${course.slug}/aulas/${course.firstLessonId}`,
    )
    expect(page()).toContain(
      'O curso para pais “Transformando o vilão em aliado” já está liberado para você. São 7 aulas curtas, no seu tempo.',
    )
    expect(page()).toContain(
      'Use o mesmo código, GIRASSOL-CRIAR. Com o plano ativo, a inscrição não cobra nada a mais, e o plano cobre até 2 crianças.',
    )
    expect(screen.getByRole('link', { name: 'Inscrever outra criança' }).getAttribute('href')).toBe(
      '/pais/codigo/GIRASSOL-CRIAR',
    )
    // Lote 19: a B10 vem depois dos passos, com o título num nível abaixo do "Pronto".
    const b10 = screen.getByRole('heading', { name: 'O que a Clínica Girassol vê' })
    expect(b10.tagName).toBe('H2')
    const text = page()
    expect(text.indexOf('Comece o seu curso') < text.indexOf('O que a Clínica Girassol vê')).toBe(
      true,
    )
  })
  test('lote 19: sem ?pronto=1, a clínica abre direto na B10, sem os três passos', () => {
    show(enrollment())
    expect(screen.queryByRole('heading', { name: /^Pronto, Marina/ }) === null).toBe(true)
    expect(screen.queryByRole('link', { name: 'Autorizar um aparelho' }) === null).toBe(true)
    expect(screen.getByRole('heading', { name: 'O que a Clínica Girassol vê' }).tagName).toBe('H1')
  })
  test('sem o curso no catálogo: "Ver o curso", sem a frase das aulas', () => {
    render(
      <InscricaoStatusClient
        enrollment={enrollment()}
        parentFirstName="Marina"
        profiles={[]}
        course={{ ...course, lessons: null, firstLessonId: null }}
        maxProfiles={null}
        pronto
      />,
    )
    expect(screen.getByRole('link', { name: 'Ver o curso' }).getAttribute('href')).toBe(
      `/pais/cursos/${course.slug}`,
    )
    expect(page().includes('aulas curtas')).toBe(false)
    expect(page().includes('o plano cobre até')).toBe(false)
  })
  test('clínica sem profissional: com a equipe', () => {
    show(enrollment({ professionalName: null }))
    expect(page()).toContain('Theo, com a equipe da Clínica Girassol.')
    expect(page()).toContain('A equipe da Clínica Girassol deixa de ver Theo em até 15 minutos.')
  })
  test('escola: o que a escola vê, com os passos de sempre (sem ?pronto=1)', () => {
    show(
      enrollment({
        institutionName: 'Escola Sol',
        institutionKind: 'escola',
        professionalName: null,
      }),
    )
    expect(page()).toContain(
      'A Escola Sol vê o posto de Theo e o que Theo fizer nas aulas do contraturno. O resto do que Theo criar em casa é só da família.',
    )
    // A escola (contraturno) não muda no lote 19: nada da B10.
    expect(
      screen.queryByRole('heading', { name: /^Pronto, Marina\. A inscrição de Theo/ }) !== null,
    ).toBe(true)
    expect(page().includes('Quem são as pessoas com acesso')).toBe(false)
    expect(document.getElementById('encerrar') === null).toBe(true)
  })
  test('encerrar pede confirmação, diz que o plano continua e grava', async () => {
    show(enrollment())
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar o acompanhamento' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Encerrar o acompanhamento da Clínica Girassol?',
    })
    expect(
      within(dialog).queryByText(
        'Camila L. deixa de ver o que Theo faz. O plano da família continua como está: para cancelar o plano, use Minhas compras, em Conta.',
      ) !== null,
    ).toBe(true)
    answer = () => ({
      status: 200,
      body: {
        enrollment: enrollment({ status: 'encerrada', endedAt: '2026-11-30T15:00:00.000Z' }),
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

describe('lote 14: as outras situações da inscrição', () => {
  test('esperando o pagamento: "Ver o pagamento" abre o mini checkout; cancelar pede confirmação', async () => {
    show(enrollment({ status: 'aguardando_pagamento', payable: true, confirmedAt: null }))
    expect(
      screen.getByRole('heading', { name: 'A inscrição de Theo espera o pagamento' }) !== null,
    ).toBe(true)
    answer = () => ({
      status: 503,
      body: { error: { code: 'COMMERCE_UNAVAILABLE', message: 'x' } },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver o pagamento' }))
    })
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]?.path).toBe('/api/commerce')
    expect(calls[0]?.body).toMatchObject({
      origin: { kind: 'institution-enrollment', enrollmentId: ENROLLMENT_ID },
      place: 'pais-codigo',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar a inscrição' }))
    expect(
      screen.queryByText(
        'Cancelar a inscrição de Theo na Clínica Girassol? Se um Pix desta inscrição já foi pago, o plano da família continua valendo.',
      ) !== null,
    ).toBe(true)
  })
  test('esperando a criança: escolher uma da conta e inscrever', async () => {
    show(enrollment({ status: 'aguardando_crianca', child: { profileId: null, name: 'Theo' } }), [
      { id: PROFILE_ID, label: 'Bia, 7 anos' },
    ])
    expect(
      screen.getByRole('heading', { name: 'Falta escolher quem vai participar' }) !== null,
    ).toBe(true)
    expect(page()).toContain('Falta escolher uma criança da conta e conferir a')
    const authorization = {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo a equipe a ver o posto de Bia.',
      context: 'a'.repeat(64),
    }
    answer = ({ body }) => ({
      status: 200,
      body: (body as { preview?: boolean })?.preview
        ? { preview: { profileId: PROFILE_ID, authorization } }
        : { enrollment: enrollment({ child: { profileId: PROFILE_ID, name: 'Bia' } }) },
    })
    fireEvent.click(screen.getByRole('radio', { name: 'Bia, 7 anos' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Revisar autorização' }))
    })
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]?.body).toEqual({ profileId: PROFILE_ID, preview: true })
    expect(screen.queryByText(authorization.text)).not.toBeNull()
    expect(
      screen.getByRole('button', { name: 'Autorizar e inscrever' }).hasAttribute('disabled'),
    ).toBe(true)
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Sou responsável por esta criança e autorizo o acompanhamento descrito acima.',
      }),
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Autorizar e inscrever' }))
    })
    await waitFor(() => expect(calls.length).toBe(2))
    expect(calls[1]).toEqual({
      path: `/api/codigo/inscricoes/${ENROLLMENT_ID}/crianca`,
      method: 'POST',
      body: {
        profileId: PROFILE_ID,
        responsible: true,
        authorizationVersion: authorization.version,
        authorizationContext: authorization.context,
      },
    })
    await waitFor(() =>
      expect(screen.queryByText(/A inscrição de Bia na Clínica Girassol está feita/) !== null).toBe(
        true,
      ),
    )
  })
  test('esperando a criança sem perfil nenhum: fale com o Atendimento', () => {
    show(enrollment({ status: 'aguardando_crianca', child: { profileId: null, name: 'Theo' } }))
    expect(screen.getByRole('link', { name: 'Fale com o Atendimento.' }).getAttribute('href')).toBe(
      '/pais/ajuda/atendimento',
    )
  })
  test('cancelada e encerrada', () => {
    show(enrollment({ status: 'cancelada', endedAt: '2026-11-30T15:00:00.000Z' }))
    expect(screen.queryByText('Esta inscrição foi cancelada.') !== null).toBe(true)
    expect(screen.getByRole('link', { name: 'Fazer outra inscrição' }).getAttribute('href')).toBe(
      '/pais/codigo/GIRASSOL-CRIAR',
    )
    cleanup()
    show(enrollment({ status: 'encerrada', endedAt: '2026-11-30T15:00:00.000Z' }))
    expect(
      screen.queryByText('O acompanhamento da Clínica Girassol foi encerrado em 30/11/2026.') !==
        null,
    ).toBe(true)
  })
})

describe('lote 15: encerrar a última inscrição com o plano pelo código', () => {
  test('a janela ganha a frase da regra adotada 31; o plano não é cancelado', () => {
    render(
      <InscricaoStatusClient
        enrollment={enrollment()}
        parentFirstName="Marina"
        profiles={[]}
        course={course}
        maxProfiles={2}
        lastCodePlan={{ kind: 'subscription' }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar o acompanhamento' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Encerrar o acompanhamento da Clínica Girassol?',
    })
    const text = dialog.textContent ?? ''
    expect(text).toContain('O plano da família continua como está')
    expect(text).toContain(
      'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. A mensal continua até você cancelar, em Conta.',
    )
  })
  test('a mensal do código já cancelada: "vale até <data>", nunca "continua até você cancelar"', () => {
    render(
      <InscricaoStatusClient
        enrollment={enrollment()}
        parentFirstName="Marina"
        profiles={[]}
        course={course}
        maxProfiles={2}
        lastCodePlan={lastCodePlanFrom(subscriptionPlan('code', { renewing: false }))}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar o acompanhamento' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Encerrar o acompanhamento da Clínica Girassol?',
    })
    const text = dialog.textContent ?? ''
    expect(text).toContain(
      'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. O plano pago vale até 3 de outubro de 2026.',
    )
    expect(text.includes('A mensal continua até você cancelar')).toBe(false)
  })
  test('sem ser a última (ou sem o plano pelo código), a janela fica como era', () => {
    show(enrollment())
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar o acompanhamento' }))
    expect(page().includes('Sem outra inscrição')).toBe(false)
  })
})
