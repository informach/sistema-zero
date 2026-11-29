import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { EnrollmentMuralView } from '@sistemazero/core/institutions'
import type { InstitutionEnrollmentWithMural } from '@sistemazero/member-shell/lib/institution-enrollment'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * O mural da clínica na página da inscrição (Famílias e Escolas, lote 17; seção 13.4 do contrato
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`): o estado do mural, a caixa da autorização
 * da família, salvar e tirar. Nada na escola nem com o serviço de antes (sem `mural`).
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

const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000017'
const PROFILE_ID = '80000000-0000-4000-8000-000000000017'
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

const muralOff: EnrollmentMuralView = { on: false, consent: false, consentAt: null }
const muralOnWithConsent: EnrollmentMuralView = {
  on: true,
  consent: true,
  consentAt: '2026-11-29T13:00:00.000Z',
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

function show(value: InstitutionEnrollmentWithMural) {
  return render(
    <InscricaoStatusClient
      enrollment={value}
      parentFirstName="Marina"
      profiles={[]}
      course={course}
      maxProfiles={2}
    />,
  )
}
const page = () => document.body.textContent ?? ''
const box = () =>
  screen.getByRole('checkbox', {
    name: /Deixar Theo participar do mural da clínica/,
  }) as HTMLInputElement
const saveButton = () => screen.getByRole('button', { name: 'Salvar' }) as HTMLButtonElement

describe('lote 17: o mural da clínica na página da inscrição', () => {
  test('desligado e sem autorização: o estado, a caixa e salvar a autorização', async () => {
    show(enrollment({ mural: muralOff }))
    expect(screen.getByRole('heading', { name: 'Mural da Clínica Girassol' })).toBeTruthy()
    expect(page()).toContain(
      'O mural da clínica está desligado. Se a clínica ligar, Theo só participa com a sua autorização.',
    )
    expect(page()).toContain(
      'As outras famílias da clínica vão ver os jogos de Theo e saber que Theo tem atendimento ali.',
    )
    expect(box().checked).toBe(false)
    expect(saveButton().disabled).toBe(true)

    answer = () => ({
      status: 200,
      body: {
        enrollment: enrollment({
          mural: { on: false, consent: true, consentAt: '2026-11-29T13:00:00.000Z' },
        }),
      },
    })
    fireEvent.click(box())
    expect(saveButton().disabled).toBe(false)
    fireEvent.click(saveButton())
    await screen.findByText('Autorização guardada.')
    expect(calls).toEqual([
      {
        path: `/api/codigo/inscricoes/${ENROLLMENT_ID}/mural`,
        method: 'POST',
        body: { consent: true },
      },
    ])
    expect(box().checked).toBe(true)
    expect(saveButton().disabled).toBe(true)
    expect(refreshes).toBe(1)
  })

  test('ligado com autorização: tirar a autorização', async () => {
    show(enrollment({ mural: muralOnWithConsent }))
    expect(page()).toContain(
      'O mural da clínica está ligado. Theo só participa com a sua autorização.',
    )
    expect(box().checked).toBe(true)
    answer = () => ({
      status: 200,
      body: { enrollment: enrollment({ mural: { on: true, consent: false, consentAt: null } }) },
    })
    fireEvent.click(box())
    fireEvent.click(saveButton())
    await screen.findByText('Theo não participa mais do mural da clínica.')
    expect(calls[0]?.body).toEqual({ consent: false })
    expect(box().checked).toBe(false)
  })

  test('a recusa do serviço mostra a frase dele e a escolha fica', async () => {
    show(enrollment({ mural: muralOff }))
    answer = () => ({
      status: 409,
      body: {
        error: {
          code: 'MURAL_CONSENT_NOT_ALLOWED',
          message: 'Esta inscrição ainda não pode autorizar o mural.',
        },
      },
    })
    fireEvent.click(box())
    fireEvent.click(saveButton())
    await screen.findByText('Esta inscrição ainda não pode autorizar o mural.')
    expect(screen.queryByText('Autorização guardada.') === null).toBe(true)
    await waitFor(() => expect(saveButton().disabled === false).toBe(true))
    expect(box().checked).toBe(true)
    expect(refreshes).toBe(0)
  })

  test('falha sem frase conhecida: o recado de tentar de novo', async () => {
    show(enrollment({ mural: muralOff }))
    answer = () => ({ status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } })
    fireEvent.click(box())
    fireEvent.click(saveButton())
    await screen.findByText('Não foi possível salvar agora. Tente de novo em instantes.')
  })

  test('na escola, no projeto e com o serviço de antes, nada do mural', () => {
    const views: InstitutionEnrollmentWithMural[] = [
      enrollment({
        institutionName: 'Colégio Araucária',
        institutionKind: 'escola',
        grade: 'ef6',
        professionalName: null,
        mural: null,
      }),
      enrollment({
        institutionName: 'Projeto Semear',
        institutionKind: 'parceira',
        mural: null,
      }),
      // O serviço de antes não manda o campo.
      enrollment(),
      // Mural que só a clínica tem: um bloco de escola por engano não aparece.
      enrollment({
        institutionName: 'Colégio Araucária',
        institutionKind: 'escola',
        mural: muralOff,
      }),
    ]
    for (const view of views) {
      show(view)
      expect(screen.queryByRole('checkbox') === null).toBe(true)
      expect(page().includes('participar do mural')).toBe(false)
      cleanup()
    }
  })

  test('inscrição que não está confirmada não mostra o bloco', () => {
    show(enrollment({ status: 'aguardando_pagamento', mural: muralOff }))
    expect(screen.queryByRole('heading', { name: 'Mural da Clínica Girassol' }) === null).toBe(true)
  })
})
