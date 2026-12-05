import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

/**
 * A3, telas P5 a P9 (happy-dom): Atribuir atividade, Em sala, Resultado da atividade, Trabalho do
 * aluno e Formação. O fetch é dublê: prova o que cada ação manda ao BFF e o que a tela diz depois.
 */
const pushes: string[] = []
const replaces: string[] = []
const refreshes: number[] = []
mock.module('next/navigation', () => ({
  useRouter: () => ({
    refresh: () => refreshes.push(1),
    push: (href: string) => pushes.push(href),
    replace: (href: string) => replaces.push(href),
  }),
  usePathname: () => '/atividades',
}))
const posts: Array<{ url: string; method: string; body: unknown }> = []
let replies: Array<{ status: number; body: unknown }> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({
    url: String(url),
    method: init?.method ?? 'GET',
    body: init?.body ? JSON.parse(String(init.body)) : null,
  })
  const next = replies.shift() ?? { status: 200, body: {} }
  return Response.json(next.body, { status: next.status })
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { AtribuirView } = await import('../src/components/screens/atribuir-screen')
const { EmSalaView } = await import('../src/components/screens/em-sala-screen')
const { ResultadoView } = await import('../src/components/screens/resultado-screen')
const { TrabalhoView } = await import('../src/components/screens/trabalho-screen')
const { FormacaoView } = await import('../src/components/screens/formacao-screen')
const data = await import('./fixtures/professor-data')

const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  posts.length = 0
  replies = []
  pushes.length = 0
  replaces.length = 0
  refreshes.length = 0
})

const conteudo = {
  kind: 'jornada_aula' as const,
  id: data.AULA_3,
  label: 'Jornada · A Chave do Farol · aula 3',
  title: 'A luz do farol',
  meta: 'cerca de 40 min',
  tabletCompletion: false,
  tablet: null,
}

describe('A3: P5 Atribuir atividade', () => {
  test('a turma toda: o aviso do tablet, quem ainda não entrou, e atribuir leva ao resultado', async () => {
    render(
      <AtribuirView
        data={{
          state: 'pronto',
          content: conteudo,
          classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: data.T5B,
          students: data.roster,
          baseHref: `/atividades/atribuir?aula=${data.AULA_3}`,
        }}
      />,
    )
    expect(has('3 alunos com a matrícula ativa na turma')).toBe(true)
    expect(has(/No tablet da escola esta aula abre para ler/)).toBe(true)
    expect(
      has('1 aluno ainda não entrou no Sistema Zero. A atividade fica esperando por eles.'),
    ).toBe(true)
    expect(has(/1 aluno espera o acesso e não recebe agora/)).toBe(true)
    fireEvent.change(screen.getByLabelText('O que você quer que a turma faça'), {
      target: { value: 'Teste o farol com e sem a chave.' },
    })
    fireEvent.change(screen.getByLabelText('Prazo'), { target: { value: '2027-03-16' } })
    replies = [{ status: 201, body: { activity: { id: data.ATIVIDADE_5B } } }]
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir a 3 alunos' }))
    await flush()
    const sent = posts[0]?.body as Record<string, unknown>
    expect(posts[0]?.url).toBe('/api/escola/atividades')
    expect({ ...sent, requestId: typeof sent.requestId }).toEqual({
      requestId: 'string',
      classId: data.T5B,
      content: { kind: 'jornada_aula', lessonId: data.AULA_3 },
      instruction: 'Teste o farol com e sem a chave.',
      dueOn: '2027-03-16',
      mayContinueAtHome: true,
      audience: 'turma',
      open: true,
    })
    expect(pushes).toEqual([`/atividades/${data.ATIVIDADE_5B}`])
  })

  test('alguns alunos: só os ativos na lista; a recusa do serviço aparece; trocar de turma vai ao endereço', async () => {
    render(
      <AtribuirView
        data={{
          state: 'pronto',
          content: { ...conteudo, tabletCompletion: true },
          classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: data.T5B,
          students: data.roster,
          baseHref: `/atividades/atribuir?aula=${data.AULA_3}`,
        }}
      />,
    )
    expect(has('Conclui no tablet da escola')).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: /Alguns alunos/ }))
    expect(has('Lara Pires')).toBe(false)
    const atribuir = screen.getByRole('button', { name: /Atribuir/ }) as HTMLButtonElement
    expect(atribuir.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bruno Tavares' }))
    replies = [
      {
        status: 409,
        body: {
          error: {
            code: 'SCHOOL_CONTENT_UNAVAILABLE',
            message: 'Esta aula saiu do ar. Escolha outra.',
          },
        },
      },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir a 1 aluno' }))
    await flush()
    expect((posts[0]?.body as { enrollmentIds: string[] }).enrollmentIds).toEqual([
      data.roster[1]?.enrollmentId,
    ])
    expect(screen.getByRole('alert').textContent).toBe('Esta aula saiu do ar. Escolha outra.')
    expect(pushes).toEqual([])
    fireEvent.change(screen.getByLabelText('Turma'), { target: { value: data.T5A } })
    expect(replaces).toEqual([`/atividades/atribuir?aula=${data.AULA_3}&turma=${data.T5A}`])
  })

  test('sem conteúdo e sem turma coberta: o caminho em texto', () => {
    const { unmount } = render(<AtribuirView data={{ state: 'escolher' }} />)
    expect(has('Escolha o que a turma vai fazer')).toBe(true)
    unmount()
    render(<AtribuirView data={{ state: 'sem-turma', library: true }} />)
    expect(has('Nenhuma das suas turmas tem a Biblioteca Escolar')).toBe(true)
  })
})

describe('A3: P6 Em sala', () => {
  test('sem aula: começar com a duração, a atividade e o Zappy (só no 6º ao 9º)', async () => {
    render(
      <EmSalaView
        data={{
          klass: data.sixth,
          today: 'Terça, 9 de março',
          session: null,
          activities: [{ ...data.open5B, classId: data.T6A, className: '6º A' }],
          activity: null,
          results: null,
        }}
      />,
    )
    expect(has(/a conversa só funciona quando você liga/)).toBe(true)
    fireEvent.change(screen.getByLabelText('Duração'), { target: { value: '45' } })
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Ligar a conversa com o Zappy desde o começo' }),
    )
    replies = [{ status: 201, body: { session: data.session } }]
    fireEvent.click(screen.getByRole('button', { name: 'Começar a aula' }))
    await flush()
    expect(posts).toEqual([
      {
        url: `/api/escola/turmas/${data.T6A}/aula`,
        method: 'POST',
        body: { durationMinutes: 45, assignmentId: data.ATIVIDADE_5B, zappyWindow: true },
      },
    ])
    expect(refreshes.length).toBe(1)
  })

  test('com a aula aberta: o horário, a turma agora, ligar o Zappy e encerrar com confirmação', async () => {
    render(
      <EmSalaView
        data={{
          klass: data.sixth,
          today: 'Terça, 9 de março',
          session: data.session,
          activities: [data.open5B],
          activity: data.open5B,
          results: data.results5B,
        }}
      />,
    )
    expect(
      has('Terça, 9 de março · 15h às 15h50 · Jornada · A Chave do Farol · aula 3: A luz do farol'),
    ).toBe(true)
    expect(has('Theo Almeida Costa')).toBe(true)
    expect(has(/desliga sozinha no fim da aula \(15h50\)/)).toBe(true)
    const zappy = screen.getByRole('switch')
    expect(zappy.getAttribute('aria-checked')).toBe('false')
    replies = [{ status: 200, body: { session: { ...data.session, zappyWindow: true } } }]
    fireEvent.click(zappy)
    await flush()
    expect(posts[0]).toEqual({
      url: `/api/escola/aulas/${data.AULA_EM_SALA}`,
      method: 'PATCH',
      body: { zappyWindow: true },
    })
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar a aula' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sim, encerrar a aula' }))
    await flush()
    expect(posts[1]?.url).toBe(`/api/escola/aulas/${data.AULA_EM_SALA}/encerrar`)
  })
})

describe('A3: P7 Resultado da atividade', () => {
  test('os números, a tabela, o filtro, a aula que não conclui no tablet e mudar o prazo', async () => {
    render(
      <ResultadoView
        data={{
          activity: data.detail5B,
          results: data.results5B,
          lesson: data.lessonCard,
          filter: 'todos',
        }}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('A luz do farol')
    expect(has('Jornada · A Chave do Farol · aula 3 · 5º B · prazo 16/03 · 22 alunos')).toBe(true)
    expect(has('fizeram antes, em casa')).toBe(true)
    expect(has(/não é concluída lá/)).toBe(true)
    expect(screen.getByRole('link', { name: 'Para você olhar · 1' }).getAttribute('href')).toBe(
      `/atividades/${data.ATIVIDADE_5B}?filtro=olhar`,
    )
    expect(has('1 novo')).toBe(true)
    expect(
      has(/Mostrando 7 de 22\. Mostra o que o aluno fez nesta atividade da escola; não é nota\./),
    ).toBe(true)
    expect(has('Lara Pires. Quem entra depois só recebe se você confirmar.')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mudar o prazo' }))
    fireEvent.change(screen.getByLabelText('Novo prazo'), { target: { value: '2027-03-19' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar o prazo' }))
    await flush()
    expect(posts[0]).toEqual({
      url: `/api/escola/atividades/${data.ATIVIDADE_5B}`,
      method: 'PATCH',
      body: { dueOn: '2027-03-19' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar para 1 aluno' }))
    await flush()
    expect(posts[1]?.body).toEqual({ enrollmentIds: [data.detail5B.joiners[0]?.enrollmentId] })
    expect(refreshes.length).toBe(2)
  })

  test('para você olhar; o resultado que não carregou; o rascunho com atribuir e descartar', async () => {
    const { unmount } = render(
      <ResultadoView
        data={{ activity: data.detail5B, results: data.results5B, lesson: null, filter: 'olhar' }}
      />,
    )
    expect(has('Theo Almeida Costa')).toBe(true)
    expect(has('Ana Clara Ferreira')).toBe(false)
    unmount()
    const second = render(
      <ResultadoView
        data={{ activity: data.detail5B, results: null, lesson: null, filter: 'todos' }}
      />,
    )
    expect(has('O resultado da atividade não carregou agora.')).toBe(true)
    second.unmount()
    render(
      <ResultadoView
        data={{ activity: data.draftDetail, results: null, lesson: null, filter: 'todos' }}
      />,
    )
    expect(has('Rascunho guardado')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir agora' }))
    await flush()
    expect(posts[0]?.url).toBe(`/api/escola/atividades/${data.RASCUNHO_5B}/atribuir`)
  })
})

describe('A3: P8 Trabalho do aluno', () => {
  const recipient = data.detail5B.recipients[5]
  if (!recipient) throw new Error('fixture')
  test('o que o aluno fez, a instrução vista, os recados na ordem e marcar como lidos', async () => {
    render(
      <TrabalhoView
        data={{
          now: '2027-03-10T15:00:00.000Z',
          activity: data.detail5B,
          recipient,
          row: data.results5B.rows[5] ?? null,
          thread: data.thread,
        }}
      />,
    )
    await flush()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Theo Almeida Costa')
    expect(has('1 de 3 objetivos obrigatórios da aula cumpridos.')).toBe(true)
    expect(has('O aluno viu a versão 1. A de agora é a 2.')).toBe(true)
    const bodies = screen
      .getAllByText(/Professora, o farol acende|Boa pergunta!/)
      .map((p) => p.textContent)
    expect(bodies[0]?.startsWith('Professora')).toBe(true)
    // O recado novo do aluno é marcado como lido ao abrir.
    expect(posts[0]?.url).toBe(
      `/api/escola/atividades/${data.ATIVIDADE_5B}/recados/${recipient.enrollmentId}/lidos`,
    )
    fireEvent.change(screen.getByLabelText('Seu recado'), {
      target: { value: 'Falta testar sem a chave.' },
    })
    replies = [{ status: 201, body: { message: {} } }]
    fireEvent.click(screen.getByRole('button', { name: 'Enviar recado' }))
    await flush()
    expect(posts[1]).toEqual({
      url: `/api/escola/atividades/${data.ATIVIDADE_5B}/recados/${recipient.enrollmentId}`,
      method: 'POST',
      body: { body: 'Falta testar sem a chave.' },
    })
    expect(has('Recado enviado. Ele aparece para o aluno na atividade.')).toBe(true)
    expect(has(/A família de Theo lê estes recados no Família/)).toBe(true)
  })
})

describe('A3: P9 Formação', () => {
  test('as trilhas com o progresso, os encontros, a Jornada e o certificado', () => {
    render(
      <FormacaoView
        data={{
          courses: data.formation,
          meetings: data.meetings,
          journey: { stage: 'Faísca', done: 2, total: 8 },
          certificates: data.certificates as never,
        }}
      />,
    )
    expect(has('Mediador de criação · aula 2: Perguntar em vez de resolver')).toBe(true)
    expect(has('1 de 4')).toBe(true)
    expect(has('Concluída')).toBe(true)
    expect(has('Feito')).toBe(true)
    expect(has('Revisão do primeiro mês')).toBe(true)
    expect(has(/Faísca · 2 de 8 aulas/)).toBe(true)
    expect(has('Tablets na sala')).toBe(true)
    expect(screen.getByRole('button', { name: 'Baixar o certificado' })).toBeTruthy()
  })

  test('sem trilhas publicadas e sem certificado: os textos do canvas', () => {
    render(<FormacaoView data={{ courses: [], meetings: [], journey: null, certificates: [] }} />)
    expect(has('As trilhas da formação ainda não foram publicadas')).toBe(true)
    expect(has(/Nenhum encontro marcado ainda/)).toBe(true)
    expect(
      has(
        'Cada trilha concluída gera um certificado de formação com o seu nome, para você baixar.',
      ),
    ).toBe(true)
  })
})
