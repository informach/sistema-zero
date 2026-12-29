import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

/**
 * A3, telas P5 a P9 (happy-dom): Atribuir atividade, Em sala, Resultado da atividade, Trabalho do
 * aluno e Formação. O fetch é dublê: prova o que cada ação manda ao BFF e o que a tela diz depois.
 */
const pushes: string[] = []
const replaces: string[] = []
const refreshes: number[] = []
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({
    refresh: () => refreshes.push(1),
    push: (href: string) => pushes.push(href),
    replace: (href: string) => replaces.push(href),
  }),
  usePathname: () => '/atividades',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; method: string; body: unknown }> = []
let replies: Array<{ status: number; body: unknown }> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  // O planejamento pedagógico do P7 lê o histórico ao abrir: responde vazio sem entrar na lista
  // conferida nem gastar as respostas preparadas para as ações da tela.
  if (String(url).endsWith('/planejamento') && (init?.method ?? 'GET') === 'GET')
    return Response.json({ history: [] })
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
const link = (name: string) => screen.getByRole('link', { name }).getAttribute('href')
/** O número de um cartão de contagem pelo rótulo dele (o texto, nunca o elemento no `expect`). */
const kpi = (cap: string) =>
  screen.getByText(cap, { selector: '.escola-cap' }).parentElement?.querySelector('.escola-kpi')
    ?.textContent ?? null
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
  label: 'Curso · A Chave do Farol · aula 3',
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
    expect(has(/No tablet da escola esta aula não conclui/)).toBe(true)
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
    const submitted: Record<string, unknown> = { ...sent, requestId: typeof sent.requestId }
    expect(submitted).toEqual({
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
    // C3: sem a régua do perfil da família no conteúdo, nenhum aviso a mais.
    expect(has(/perfil da família ainda não guarda/)).toBe(false)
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
    const selectedEnrollment = data.roster[1]?.enrollmentId
    if (!selectedEnrollment) throw new Error('Fixture requires the selected enrollment')
    expect((posts[0]?.body as { enrollmentIds: string[] }).enrollmentIds).toEqual([
      selectedEnrollment,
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

  test('revisão da A3: o requestId é do pedido; repetir mantém, trocar o botão ou a turma muda', async () => {
    const pronto = {
      state: 'pronto' as const,
      content: conteudo,
      classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
      classId: data.T5B,
      students: data.roster,
      baseHref: `/atividades/atribuir?aula=${data.AULA_3}`,
    }
    const { rerender } = render(<AtribuirView data={pronto} />)
    const falhou = { status: 503, body: { error: { code: 'UPSTREAM', message: 'Fora do ar.' } } }
    replies = [falhou, falhou, falhou, falhou]
    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    await flush()
    fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    await flush()
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir a 3 alunos' }))
    await flush()
    // A turma troca no endereço e o formulário continua montado (o mesmo componente).
    rerender(<AtribuirView data={{ ...pronto, classId: data.T5A }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir a 3 alunos' }))
    await flush()
    const sent = posts.map((p) => p.body as { requestId: string; classId: string; open: boolean })
    expect(sent.map((b) => [b.classId, b.open])).toEqual([
      [data.T5B, false],
      [data.T5B, false],
      [data.T5B, true],
      [data.T5A, true],
    ])
    const [rascunho, deNovo, atribuir, outraTurma] = sent.map((b) => b.requestId)
    expect(deNovo === rascunho).toBe(true)
    expect(atribuir === rascunho).toBe(false)
    expect(outraTurma === atribuir).toBe(false)
    expect(new Set([rascunho, atribuir, outraTurma]).size).toBe(3)
  })

  test('revisão da A3: trocar o conteúdo leva a turma escolhida junto', () => {
    render(
      <AtribuirView
        data={{
          state: 'pronto',
          content: conteudo,
          classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: data.T5A,
          students: data.roster,
          baseHref: `/atividades/atribuir?aula=${data.AULA_3}`,
        }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Trocar' }).getAttribute('href')).toBe(
      `/trilhas?turma=${data.T5A}`,
    )
  })

  test('U3: vindo de um desafio da faixa, o P5 abre em "alguns alunos"', () => {
    render(
      <AtribuirView
        data={{
          state: 'pronto',
          content: conteudo,
          classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: data.T5A,
          students: data.roster,
          baseHref: `/atividades/atribuir?aula=${data.AULA_3}&para=alunos`,
          initialAudience: 'alunos',
        }}
      />,
    )
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.filter((radio) => radio.checked).length).toBe(1)
    expect(radios.find((radio) => radio.checked)?.closest('label')?.textContent ?? '').toContain(
      'alunos',
    )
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
    // Revisão da A3: "Fazendo" não conta de novo quem está "Para você olhar" (2 + 1, não 3 + 1).
    expect(kpi('Concluíram')).toBe('2')
    expect(kpi('Fazendo')).toBe('2')
    expect(kpi('Para você olhar')).toBe('1')
    expect(
      has('Terça, 9 de março · 15h às 15h50 · Curso · A Chave do Farol · aula 3: A luz do farol'),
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

describe('C3: o aluno que entra no tablet com o perfil da família', () => {
  test('o P5 avisa que, para ele, o Estúdio, o Pinta e o Molda da aula ficam para casa', () => {
    render(
      <AtribuirView
        data={{
          state: 'pronto',
          content: { ...conteudo, tabletCompletion: true, familyProfileTabletCompletion: false },
          classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
          classId: data.T5B,
          students: data.roster,
          baseHref: `/atividades/atribuir?aula=${data.AULA_3}`,
        }}
      />,
    )
    expect(has('Conclui no tablet da escola')).toBe(true)
    expect(has(/Quem entra no tablet com o perfil da família ainda não guarda/)).toBe(true)
  })

  test('o P7 diz o mesmo quando a aula conclui no tablet', () => {
    render(
      <ResultadoView
        data={{
          activity: data.detail5B,
          results: data.results5B,
          lesson: { ...data.lessonCard, tabletCompletion: true },
          filter: 'todos',
          classReachable: true,
        }}
      />,
    )
    expect(has(/No tablet da escola esta aula não é concluída/)).toBe(false)
    expect(has(/Quem entra no tablet com o perfil da família ainda não guarda/)).toBe(true)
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
          classReachable: true,
        }}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('A luz do farol')
    expect(screen.getByRole('link', { name: '5º B' }).getAttribute('href')).toBe(
      `/turmas/${data.T5B}`,
    )
    expect(has('Curso · A Chave do Farol · aula 3 · 5º B · prazo 16/03 · 22 alunos')).toBe(true)
    expect(has('fizeram antes, em casa')).toBe(true)
    expect(has(/No tablet da escola esta aula não é concluída/)).toBe(true)
    // D3: a galeria da aula abriu no tablet; só fecha sem trabalhos desta aula para escolher.
    expect(
      has(
        /o certificado, um material para baixar, uma ação na plataforma ou uma galeria sem trabalhos desta aula/,
      ),
    ).toBe(true)
    expect(has(/a entrega pela galeria/)).toBe(false)
    expect(has(/desenho do Pinta/)).toBe(false)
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
        data={{
          activity: data.detail5B,
          results: data.results5B,
          lesson: null,
          filter: 'olhar',
          classReachable: true,
        }}
      />,
    )
    expect(has('Theo Almeida Costa')).toBe(true)
    expect(has('Ana Clara Ferreira')).toBe(false)
    unmount()
    const second = render(
      <ResultadoView
        data={{
          activity: data.detail5B,
          results: null,
          lesson: null,
          filter: 'todos',
          classReachable: true,
        }}
      />,
    )
    expect(has('O resultado da atividade não carregou agora.')).toBe(true)
    second.unmount()
    render(
      <ResultadoView
        data={{
          activity: data.draftDetail,
          results: null,
          lesson: null,
          filter: 'todos',
          classReachable: true,
        }}
      />,
    )
    expect(has('Rascunho guardado')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir agora' }))
    await flush()
    expect(posts[0]?.url).toBe(`/api/escola/atividades/${data.RASCUNHO_5B}/atribuir`)
  })

  test('revisão da A3: a turma que não abre mais (ano encerrado) não vira um link para o 404', () => {
    render(
      <ResultadoView
        data={{
          activity: { ...data.detail5B, status: 'encerrada', endedAt: '2026-12-10T12:00:00.000Z' },
          results: data.results5B,
          lesson: null,
          filter: 'todos',
          classReachable: false,
        }}
      />,
    )
    expect(screen.queryAllByRole('link', { name: '5º B' }).length).toBe(0)
    expect(screen.getByRole('link', { name: 'Turmas' }).getAttribute('href')).toBe('/turmas')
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
          markRead: true,
        }}
      />,
    )
    await flush()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Theo Almeida Costa')
    // A volta é o resultado da atividade (P7), que abre sempre que esta página abre.
    expect(screen.getByRole('link', { name: '5º B › A luz do farol' }).getAttribute('href')).toBe(
      `/atividades/${data.ATIVIDADE_5B}`,
    )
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

  test('revisão da A3: a conversa que não carregou não marca nada como lido', async () => {
    render(
      <TrabalhoView
        data={{
          now: '2027-03-10T15:00:00.000Z',
          activity: data.detail5B,
          recipient,
          row: null,
          thread: null,
          markRead: true,
        }}
      />,
    )
    await flush()
    expect(has('Os recados não carregaram agora.')).toBe(true)
    expect(recipient.unreadMessages > 0).toBe(true)
    expect(posts.map((p) => p.url)).toEqual([])
  })

  test('revisão da A3: a gestão e a coordenação leem a conversa sem marcar como lida', async () => {
    render(
      <TrabalhoView
        data={{
          now: '2027-03-10T15:00:00.000Z',
          activity: data.detail5B,
          recipient,
          row: data.results5B.rows[5] ?? null,
          thread: data.thread,
          markRead: false,
        }}
      />,
    )
    await flush()
    expect(has(/Professora, o farol acende/)).toBe(true)
    expect(posts.map((p) => p.url)).toEqual([])
  })
})

describe('A3: P9 Formação', () => {
  test('as trilhas com o progresso, os encontros, o caminho para as Trilhas e o certificado', () => {
    render(
      <FormacaoView
        data={{
          courses: data.formation,
          meetings: data.meetings,
          certificates: data.certificates as never,
        }}
      />,
    )
    expect(has('Mediador de criação · aula 2: Perguntar em vez de resolver')).toBe(true)
    expect(has('1 de 4')).toBe(true)
    expect(has('Concluída')).toBe(true)
    expect(has('Feito')).toBe(true)
    expect(has('Revisão do primeiro mês')).toBe(true)
    // Trilhas por faixa (U3): no lugar da Jornada do professor, o cartão fixo que leva às Trilhas.
    expect(screen.getByRole('heading', { name: 'As trilhas das suas turmas' })).toBeTruthy()
    expect(has(/Sua Jornada do professor/)).toBe(false)
    expect(link('Ir para as Trilhas')).toBe('/trilhas')
    expect(has('Tablets na sala')).toBe(true)
    expect(screen.getByRole('button', { name: 'Baixar o certificado' })).toBeTruthy()
  })

  test('A4: "Continuar" abre a próxima aula da trilha no Escola; a trilha concluída, o curso', () => {
    render(
      <FormacaoView
        data={{
          courses: [
            ...data.formation,
            {
              courseId: 'curso-novo',
              slug: 'ensinar-a-pensar',
              title: 'Ensinar a pensar',
              subtitle: null,
              description: null,
              lessons: [{ lessonId: data.AULA_1, title: 'Planejar', completedAt: null }],
            },
          ],
          meetings: [],
          certificates: [],
        }}
      />,
    )
    const next = `/formacao/cursos/mediador-de-criacao/aulas/${data.formation[0]?.lessons[1]?.lessonId}`
    // O cartão "Continue de onde parou" e o botão da trilha em andamento levam à mesma aula.
    expect(
      screen.getAllByRole('link', { name: 'Continuar' }).map((a) => a.getAttribute('href')),
    ).toEqual([next, next])
    expect(link('Ver a trilha')).toBe('/formacao/cursos/tablets-na-sala')
    expect(link('Começar')).toBe(`/formacao/cursos/ensinar-a-pensar/aulas/${data.AULA_1}`)
  })

  test('sem trilhas publicadas e sem certificado: os textos do canvas', () => {
    render(<FormacaoView data={{ courses: [], meetings: [], certificates: [] }} />)
    expect(has('As trilhas da formação ainda não foram publicadas')).toBe(true)
    expect(has(/Nenhum encontro marcado ainda/)).toBe(true)
    expect(
      has(
        'Cada trilha concluída gera um certificado de formação com o seu nome, para você baixar.',
      ),
    ).toBe(true)
  })
})
