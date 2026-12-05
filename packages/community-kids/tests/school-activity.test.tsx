import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * Lote K (K3 e K4): a atividade da escola no tablet (abrir guarda a versão vista, "Chamar a
 * professora", a biblioteca com o "Começar", a aula que termina com a professora) e os recados (o
 * rascunho entra na conferência do "Sair"). Compara textos e booleanos.
 */
mock.module('next/navigation', () => ({
  usePathname: () => '/escola/atividades/x',
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
}))
const { SchoolActivityView } = await import('../src/components/escola/school-activity-view')
const { SchoolLessonView } = await import('../src/components/escola/school-lesson-view')
const { SchoolMessagesView } = await import('../src/components/escola/school-messages-view')
const { SchoolSessionProvider } = await import('../src/components/escola/school-session')
const { schoolLessonRead } = await import('../src/lib/school-lesson')
const work = await import('../src/lib/school-tablet-work')

const SESSAO = '33333333-3333-4333-8333-333333333333'
const farol: SchoolStudentActivityView = {
  id: 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  className: '5º ano B',
  content: {
    kind: 'jornada_aula',
    id: 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
    revisionId: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
    title: 'A luz do farol',
    parentId: 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    parentTitle: 'A Chave do Farol',
    number: 3,
  },
  instruction: { version: 1, text: 'Teste com e sem a chave.', createdAt: '2027-03-09T12:00:00Z' },
  dueAt: null,
  dueOn: null,
  mayContinueAtHome: true,
  teacherName: 'Paula',
  unreadMessages: 0,
}
const grupos: SchoolStudentActivityView = {
  ...farol,
  id: 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
  content: { ...farol.content, kind: 'biblioteca_atividade', title: 'Grupos', number: null },
}

const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown; session: string | null }
function install(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        session: new Headers(init?.headers).get('x-sz-session'),
      }
      calls.push(call)
      return handler(call)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
beforeEach(() => work.resetSchoolWork())
afterEach(() => {
  globalThis.fetch = originalFetch
  work.resetSchoolWork()
})
const wrap = (children: React.ReactNode) => (
  <SchoolSessionProvider session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: 'x' }}>
    {children}
  </SchoolSessionProvider>
)
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0

describe('a atividade da escola (K3)', () => {
  test('abre guardando a versão vista e chama a professora na conversa desta atividade', async () => {
    let help = Response.json({ id: 'm1', kind: 'ajuda' }, { status: 201 })
    const calls = install(({ path }) =>
      path.endsWith('/abrir')
        ? Response.json({ ...farol, instruction: { ...farol.instruction, text: 'Versão nova.' } })
        : help.clone(),
    )
    render(
      wrap(
        <SchoolActivityView
          activity={farol}
          lesson={{
            parts: [
              { id: 's1', title: 'Assistir: o farol que decide' },
              { id: 's2', title: 'Testar com e sem a chave' },
            ],
            completed: false,
            completionAvailable: false,
          }}
        />,
      ),
    )
    await waitFor(() => expect(has('Versão nova.')).toBe(true))
    expect(has('Da escola · Professora Paula')).toBe(true)
    expect(has('Testar com e sem a chave')).toBe(true)
    expect(has('Essa aula você termina com a professora: algumas partes só abrem com ela.')).toBe(
      true,
    )
    expect(screen.getByRole('link', { name: 'Continuar a aula' }).getAttribute('href')).toBe(
      `/escola/aula/${farol.content.id}?atividade=${farol.id}`,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chamar a professora' }))
    await waitFor(() =>
      expect(
        has('Pronto, a professora foi chamada. Ela vem até você ou responde aqui no tablet.'),
      ).toBe(true),
    )
    help = Response.json({ id: 'm1', kind: 'ajuda' }, { status: 200 })
    fireEvent.click(screen.getByRole('button', { name: 'Chamar a professora' }))
    await waitFor(() =>
      expect(has('A professora já foi chamada. Ela vem até você ou responde aqui no tablet.')).toBe(
        true,
      ),
    )
    expect(calls.map((c) => [c.method, c.path, c.session])).toEqual([
      ['POST', `/api/escola/atividades/${farol.id}/abrir`, SESSAO],
      ['POST', `/api/escola/atividades/${farol.id}/ajuda`, SESSAO],
      ['POST', `/api/escola/atividades/${farol.id}/ajuda`, SESSAO],
    ])
  })

  test('a biblioteca: "Começar a atividade" grava a tentativa da escola; a recusa diz em texto', async () => {
    let reply = Response.json({ attempt: { attemptId: 't1', state: 'created' } }, { status: 201 })
    install(({ path }) => (path.endsWith('/abrir') ? Response.json(grupos) : reply.clone()))
    const { unmount } = render(wrap(<SchoolActivityView activity={grupos} lesson={null} />))
    fireEvent.click(screen.getByRole('button', { name: 'Começar a atividade' }))
    await waitFor(() =>
      expect(
        has('Você começou a atividade. Faça com a professora: ela acompanha o que você faz.'),
      ).toBe(true),
    )
    unmount()
    reply = Response.json({ error: { code: 'SCHOOL_ACTIVITY_UNAVAILABLE' } }, { status: 409 })
    render(wrap(<SchoolActivityView activity={grupos} lesson={null} />))
    fireEvent.click(screen.getByRole('button', { name: 'Começar a atividade' }))
    await waitFor(() =>
      expect(screen.queryByRole('alert')?.textContent).toBe(
        'Esta atividade não abre no tablet agora. Chame a professora.',
      ),
    )
  })
})

describe('a aula no tablet (K3)', () => {
  const parts = [{ id: 's1', title: 'Testar com e sem a chave', blocks: [] }]

  test('a aula que pede o que só a conta guarda: o 409 vira o recado da professora, sem quebrar', async () => {
    const calls = install(() =>
      Response.json({ error: { code: 'SCHOOL_LESSON_GATED' } }, { status: 409 }),
    )
    render(
      wrap(
        <SchoolLessonView
          lessonId={farol.content.id}
          activityId={farol.id}
          courseSlug="a-chave-do-farol"
          title="A luz do farol"
          parts={parts}
          positionSeconds={null}
          completed={false}
          completionAvailable
        />,
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Concluir a aula' }))
    await waitFor(() =>
      expect(
        has('Essa aula você termina com a professora. Chame a professora quando chegar lá.'),
      ).toBe(true),
    )
    expect(screen.queryAllByRole('button', { name: 'Concluir a aula' }).length).toBe(0)
    // "Travei nesta parte" chama a professora com a parte em que o aluno está.
    fireEvent.click(screen.getByRole('button', { name: 'Travei nesta parte' }))
    await waitFor(() =>
      expect(calls.at(-1)).toMatchObject({
        path: `/api/escola/atividades/${farol.id}/ajuda`,
        body: { part: 'Testar com e sem a chave' },
      }),
    )
  })

  test('sem concluir no tablet: diz em texto e não mostra o botão; concluída grava "Salvo"', async () => {
    install(() => Response.json({ completedAt: '2027-03-09T12:00:00Z' }))
    const { unmount } = render(
      wrap(
        <SchoolLessonView
          lessonId={farol.content.id}
          activityId={null}
          courseSlug="a-chave-do-farol"
          title="A luz do farol"
          parts={parts}
          positionSeconds={null}
          completed={false}
          completionAvailable={false}
        />,
      ),
    )
    expect(has('Essa aula você termina com a professora: algumas partes só abrem com ela.')).toBe(
      true,
    )
    expect(screen.queryAllByRole('button', { name: 'Concluir a aula' }).length).toBe(0)
    expect(screen.queryAllByRole('button', { name: 'Travei nesta parte' }).length).toBe(0)
    unmount()
    render(
      wrap(
        <SchoolLessonView
          lessonId={farol.content.id}
          activityId={null}
          courseSlug="a-chave-do-farol"
          title="A luz do farol"
          parts={parts}
          positionSeconds={null}
          completed={false}
          completionAvailable
        />,
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Concluir a aula' }))
    await waitFor(() =>
      expect(has('Aula concluída! A professora vê que você terminou.')).toBe(true),
    )
    expect(work.schoolWorkSnapshot()).toEqual([
      { key: `aula:${farol.content.id}`, label: 'A luz do farol', state: 'saved' },
    ])
  })

  test('a leitura do Members em partes; sem dizer que conclui, não promete concluir', () => {
    const read = schoolLessonRead({
      id: 'l1',
      title: 'A luz do farol',
      courseSlug: 'farol',
      positionSeconds: 30,
      completed: false,
      blocks: [
        { id: 'b2', kind: 'video', sortOrder: 2, content: {} },
        { id: 'b1', kind: 'rich_text', sortOrder: 1, content: {} },
      ],
      sections: [{ id: 's1', title: 'Parte 1', blockIds: ['b1', 'b2', 'nao-existe'] }],
      school: { completedAt: null, completionAvailable: true },
    })
    expect(read?.parts.map((p) => [p.title, p.blocks.map((b) => b.id)])).toEqual([
      ['Parte 1', ['b1', 'b2']],
    ])
    expect(read?.completionAvailable).toBe(true)
    const semPartes = schoolLessonRead({ id: 'l1', title: 'Aula', blocks: [] })
    expect(semPartes?.parts.map((p) => p.title)).toEqual(['Aula'])
    expect(semPartes?.completionAvailable).toBe(false)
    expect(schoolLessonRead({ title: 'x' })).toBeNull()
  })
})

describe('os recados com a professora (K4)', () => {
  test('abre a conversa, o rascunho entra na conferência do Sair e o recado mandado vira "Enviado"', async () => {
    let send = Response.json(
      {
        id: 'm9',
        author: 'aluno',
        kind: 'recado',
        authorName: 'Raio',
        body: 'Testei!',
        createdAt: '2027-03-09T13:00:00Z',
        readAt: null,
      },
      { status: 201 },
    )
    const calls = install(({ method }) =>
      method === 'GET'
        ? Response.json({
            activityId: farol.id,
            enrollmentId: 'e1',
            studentName: 'Raio',
            nextCursor: null,
            messages: [
              {
                id: 'm2',
                author: 'professor',
                kind: 'recado',
                authorName: 'Paula',
                body: 'Boa pergunta!',
                createdAt: '2027-03-09T14:02:00Z',
                readAt: null,
              },
              {
                id: 'm1',
                author: 'aluno',
                kind: 'ajuda',
                authorName: 'Raio',
                body: 'Preciso de ajuda nesta atividade.',
                createdAt: '2027-03-09T13:38:00Z',
                readAt: null,
              },
            ],
          })
        : send.clone(),
    )
    render(
      wrap(
        <SchoolMessagesView
          activities={[farol]}
          selectedId={farol.id}
          now={new Date('2027-03-09T15:00:00Z')}
        />,
      ),
    )
    await waitFor(() => expect(has('Boa pergunta!')).toBe(true))
    expect(has('Você chamou a professora · hoje, 10:38')).toBe(true)
    expect(has('Professora Paula · hoje, 11:02')).toBe(true)
    fireEvent.change(screen.getByLabelText('Escreva para a professora'), {
      target: { value: 'Testei!' },
    })
    expect(work.pendingSchoolWork().map((item) => item.state)).toEqual(['draft'])
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(has('Testei!')).toBe(true))
    expect(work.schoolWorkSnapshot().map((item) => item.state)).toEqual(['sent'])
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', `/api/escola/atividades/${farol.id}/recados`, null],
      ['POST', `/api/escola/atividades/${farol.id}/recados`, { body: 'Testei!' }],
    ])
    // Sem internet: o recado não sai e fica como "Não salvou" para o Sair conferir.
    send = Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    fireEvent.change(screen.getByLabelText('Escreva para a professora'), {
      target: { value: 'De novo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() =>
      expect(work.pendingSchoolWork().map((item) => item.state)).toEqual(['failed']),
    )
  })
})
