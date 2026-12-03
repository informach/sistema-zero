import { afterEach, describe, expect, test } from 'bun:test'
import type {
  EnrollmentFollowUpView,
  InstitutionEnrollmentView,
} from '@sistemazero/core/institutions'
import { cleanup, render, screen } from '@testing-library/react'
import { ChildPlanBlock } from '../src/app/pais/_components/child-plan-block'
import { ChildProgress } from '../src/app/pais/_components/child-progress'
import { InstitutionFollowUpSection } from '../src/app/pais/_components/institution-follow-up-card'
import { childFollowUpEnrollments, followUpCards } from '../src/lib/codigo-inscricao'

/**
 * A área dos pais no lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, seções
 * 10.2, 10.3, 12.3 e 15.7): o cartão "Quem acompanha" no Início e o bloco do plano combinado na aba
 * Progresso da página do filho (com plano, sem plano, sem andamento e a leitura que falha).
 */

const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000219'
const PROFILE_ID = '80000000-0000-4000-8000-000000000219'
const PLAN_ID = '90000000-0000-4000-8000-000000000219'

function enrollment(over: Partial<InstitutionEnrollmentView> = {}): InstitutionEnrollmentView {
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
      text: 'Autorizo.',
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

afterEach(() => cleanup())
const page = () => document.body.textContent ?? ''

describe('lote 19: os cartões de "Quem acompanha" (followUpCards)', () => {
  test('só as inscrições confirmadas de clínica e de projeto', () => {
    const cards = followUpCards([
      enrollment(),
      enrollment({ id: 'a', status: 'aguardando_pagamento' }),
      enrollment({ id: 'b', status: 'encerrada' }),
      enrollment({ id: 'c', institutionKind: 'escola', institutionName: 'Colégio Araucária' }),
      enrollment({ id: 'd', institutionKind: 'parceira', institutionName: 'Projeto Semear' }),
    ])
    expect(cards.map((card) => card.id)).toEqual([ENROLLMENT_ID, 'd'])
    expect(followUpCards(null)).toEqual([])
  })

  test('as frases da 12.3 e os dois links', () => {
    const [card] = followUpCards([enrollment()])
    expect(card).toEqual({
      id: ENROLLMENT_ID,
      initials: 'CG',
      title: 'Clínica Girassol',
      subtitle: 'Theo, com Camila L.',
      text: 'Você autorizou em agosto, pelo código da Clínica Girassol. Camila L. vê o posto de Theo, o plano que vocês combinaram e as aulas desse plano.',
      seeLink: 'O que Camila L. vê',
      href: `/pais/inscricao/${ENROLLMENT_ID}`,
      endHref: `/pais/inscricao/${ENROLLMENT_ID}#encerrar`,
    })
  })

  test('sem profissional: a equipe da clínica', () => {
    const [card] = followUpCards([enrollment({ professionalName: null })])
    expect(card?.subtitle).toBe('Theo, com a equipe da clínica')
    expect(card?.text).toContain('A equipe vê o posto de Theo')
    expect(card?.seeLink).toBe('O que a clínica vê')
  })

  test('a seção no Início: o título, o cartão e os links; sem cartão, nada', () => {
    render(<InstitutionFollowUpSection cards={followUpCards([enrollment()])} />)
    expect(screen.getByRole('heading', { name: 'Quem acompanha' }) !== null).toBe(true)
    expect(page()).toContain('Clínica Girassol')
    expect(page()).toContain('Theo, com Camila L.')
    expect(screen.getByRole('link', { name: 'O que Camila L. vê' }).getAttribute('href')).toBe(
      `/pais/inscricao/${ENROLLMENT_ID}`,
    )
    expect(
      screen.getByRole('link', { name: 'Encerrar o acompanhamento' }).getAttribute('href'),
    ).toBe(`/pais/inscricao/${ENROLLMENT_ID}#encerrar`)
    // A área dos pais mostra oferta só onde vende; aqui, nenhuma.
    expect(/R\$|preço|assinar|comprar/i.test(page())).toBe(false)
    cleanup()
    const { container } = render(<InstitutionFollowUpSection cards={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('lote 19: o plano combinado na aba Progresso', () => {
  test('as inscrições com acompanhamento de uma criança', () => {
    expect(
      childFollowUpEnrollments(
        [
          enrollment(),
          enrollment({ id: 'outra', child: { profileId: 'outro', name: 'Lia' } }),
          enrollment({ id: 'escola', institutionKind: 'escola' }),
        ],
        PROFILE_ID,
      ).map((item) => item.id),
    ).toEqual([ENROLLMENT_ID])
    expect(childFollowUpEnrollments(null, PROFILE_ID)).toEqual([])
  })

  test('com plano: a instituição, com quem, o objetivo, o andamento e as aulas', () => {
    render(<ChildPlanBlock view={followUp()} />)
    expect(page()).toContain('Clínica Girassol')
    expect(screen.getByRole('heading', { name: 'Plano combinado com Camila L.' }) !== null).toBe(
      true,
    )
    expect(page()).toContain('Terminar o que começa')
    expect(screen.getByText('2 de 2 aulas feitas nesta semana.').tagName).toBe('STRONG')
    expect(page()).toContain('Aulas: A Chave do Farol, aulas 4 a 6.')
    expect(screen.getByRole('link', { name: 'O que a clínica vê' }).getAttribute('href')).toBe(
      `/pais/inscricao/${ENROLLMENT_ID}`,
    )
  })

  test('sem plano: a frase de quem ainda vai combinar (com e sem profissional)', () => {
    render(<ChildPlanBlock view={followUp({ plan: null })} />)
    expect(page()).toContain(
      'Ainda sem plano combinado. Quando Camila L. combinar o plano com a família, ele aparece aqui.',
    )
    cleanup()
    render(<ChildPlanBlock view={followUp({ plan: null, professional: null })} />)
    expect(screen.getByRole('heading', { name: 'Plano combinado' }) !== null).toBe(true)
    expect(page()).toContain(
      'Ainda sem plano combinado. Quando o plano for combinado com a família, ele aparece aqui.',
    )
  })

  test('sem andamento: a frase de que não foi possível ler', () => {
    const view = followUp()
    if (!view.plan) throw new Error('fixture sem plano')
    render(
      <ChildPlanBlock
        view={{
          ...view,
          plan: { ...view.plan, progressUnavailable: true, lessonsThisWeek: null },
        }}
      />,
    )
    expect(page()).toContain('Não foi possível ler o andamento agora.')
    expect(page()).toContain('Terminar o que começa')
  })

  test('na aba: com a consulta das estatísticas falha o bloco fica; sem o plano lido, nada', () => {
    render(
      <ChildProgress
        profileId={PROFILE_ID}
        stats={{ state: 'failed' }}
        institutionPlans={[followUp()]}
      />,
    )
    expect(page()).toContain('Não foi possível abrir o acompanhamento agora. Tente novamente.')
    expect(screen.getByRole('heading', { name: 'Plano combinado com Camila L.' }) !== null).toBe(
      true,
    )
    cleanup()
    // Criança ausente da resposta não é "sem atividade": a tela diz que não conseguiu abrir.
    render(<ChildProgress profileId={PROFILE_ID} stats={{ state: 'ready', children: [] }} />)
    expect(page()).toContain('Não foi possível abrir o acompanhamento agora. Tente novamente.')
    expect(page().includes('O acompanhamento aparece quando')).toBe(false)
    expect(page().includes('Plano combinado')).toBe(false)
    cleanup()
    render(
      <ChildProgress
        profileId={PROFILE_ID}
        stats={{ state: 'loading' }}
        institutionPlans={[followUp()]}
      />,
    )
    expect(page().includes('Plano combinado')).toBe(false)
  })
})
