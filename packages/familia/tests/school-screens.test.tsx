import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { BilheteFlow } from '../src/components/familia/school/bilhete-flow'
import { ChildSchoolPanel } from '../src/components/familia/school/child-school-panel'
import { SchoolAgreements } from '../src/components/familia/school/school-agreements'
import { SchoolFamilySection } from '../src/components/familia/school/school-family-home'
import { FALHOU, lido } from '../src/lib/home-data'
import { TICKET_STORAGE_KEY } from '../src/lib/school-ticket'

/**
 * As telas do lote F (Família com escola) no happy-dom: o bilhete (F1 a F3, com o "entre de novo"
 * sem perder o que foi digitado), a aba Escola (F5), os combinados, o filtro do Progresso (F4) e o
 * Início da família só com a escola (F7). A borda é de mentira; o Auth e o serviço das escolas de
 * verdade ficam com as provas deles.
 */
const originalFetch = globalThis.fetch
const originalReplace = window.location.replace
const child = '44444444-aaaa-4444-8444-444444444444'
const sofia = '55555555-aaaa-4555-8555-555555555555'
type Reply = (body: Record<string, unknown>) => Response
let routes: Record<string, Reply[]> = {}
let sent: { key: string; body: Record<string, unknown> }[] = []

function on(method: string, path: string, ...replies: Reply[]) {
  routes[`${method} ${path}`] = [...(routes[`${method} ${path}`] ?? []), ...replies]
}

beforeEach(() => {
  routes = {}
  sent = []
  window.location.replace = (() => {}) as typeof window.location.replace
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost')
      const key = `${init?.method ?? 'GET'} ${url.pathname}`
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
      sent.push({ key, body })
      const queue = routes[key]
      const reply = queue && queue.length > 1 ? queue.shift() : queue?.[0]
      return reply ? reply(body) : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  window.location.replace = originalReplace
  window.history.replaceState(null, '', '/')
})

const controls = {
  dailyLimitMinutes: null,
  limitWarning: true,
  aiChat: true,
  streak: true,
  ranking: true,
  clube: true,
  shareJourneyCompletionsWithSchool: false,
}

describe('o bilhete (F1 a F3)', () => {
  test('o código do QR, a conferência, o perfil que segue, o "entre de novo" e o pronto', async () => {
    ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
      'http://localhost/bilhete#codigo=t4hx9rz2',
    )
    on('POST', '/api/familia/bilhete/conferir', () =>
      Response.json({
        status: 'ok',
        student: {
          name: 'Theo Almeida Costa',
          className: '5º ano B',
          institutionName: 'Escola Ipê',
        },
        expiresAt: '2027-04-02T15:00:00.000Z',
      }),
    )
    on(
      'POST',
      '/api/familia/bilhete/resgatar',
      () =>
        Response.json(
          { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Entre de novo.' } },
          { status: 403 },
        ),
      () => Response.json({ mode: 'link_existing', profileId: child, schoolSynced: true }),
    )
    on('POST', '/api/familia/confirmar', () => Response.json({ ok: true }))
    on('GET', `/api/familia/children/${child}/controls`, () =>
      Response.json({ controls, school: { aiChat: false, reason: 'faixa' } }),
    )
    render(
      <BilheteFlow
        parentName="Mariana Costa"
        profiles={[
          { id: sofia, name: 'Sofia', nickname: 'Estrela Rosa', age: 9, birthDate: '2017-05-01' },
          { id: child, name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' },
        ]}
      />,
    )
    const code = screen.getByLabelText('Código (8 letras e números)') as HTMLInputElement
    await waitFor(() => expect(code.value).toBe('T4HX9RZ2'))
    // O código sai do endereço na hora.
    expect(window.location.hash).toBe('')
    fireEvent.change(screen.getByLabelText('Data de nascimento da criança'), {
      target: { value: '14032016' },
    })
    expect((screen.getByLabelText('Data de nascimento da criança') as HTMLInputElement).value).toBe(
      '14/03/2016',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o bilhete' }))
    await screen.findByRole('heading', { name: 'Bilhete de Theo Almeida Costa' })
    expect(sent[0]).toEqual({
      key: 'POST /api/familia/bilhete/conferir',
      body: { code: 'T4HX-9RZ2', birthDate: '2016-03-14' },
    })
    expect(
      screen.getByText(/Na sua família já existe um perfil que pode ser o de Theo/),
    ).toBeTruthy()
    // O perfil com o mesmo nascimento vem primeiro e já marcado; nada se junta sem a família tocar.
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((r) => r.value)).toEqual([child, sofia, 'novo'])
    expect(radios[0]?.checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar com Raio Azul' }))
    await screen.findByRole('heading', { name: 'Confirme que é você' })
    fireEvent.change(screen.getByLabelText('Sua senha'), { target: { value: 'senha-forte-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
    await screen.findByRole('heading', { name: 'Pronto: Theo está na escola' })
    const redeems = sent.filter((s) => s.key === 'POST /api/familia/bilhete/resgatar')
    expect(redeems).toHaveLength(2)
    expect(redeems[1]?.body).toEqual({
      code: 'T4HX-9RZ2',
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: child,
    })
    expect(screen.getByText(/Theo agora faz as atividades da Escola Ipê, 5º ano B/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'A escola não vê' })).toBeTruthy()
    await screen.findByText('Desligada pela escola')
    expect(screen.getByRole('link', { name: 'Ir para Minha família' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${child}?onde=escola`,
    )
  })

  test('a recusa do Auth fica na tela, em texto; o código guardado na aba volta preenchido', async () => {
    sessionStorage.setItem(TICKET_STORAGE_KEY, 'K7QM-4P2X')
    on('POST', '/api/familia/bilhete/conferir', () =>
      Response.json({ error: { code: 'SCHOOL_TICKET_LOCKED' } }, { status: 409 }),
    )
    render(<BilheteFlow parentName="Mariana" profiles={[]} />)
    const code = screen.getByLabelText('Código (8 letras e números)') as HTMLInputElement
    await waitFor(() => expect(code.value).toBe('K7QM4P2X'))
    expect(sessionStorage.getItem(TICKET_STORAGE_KEY)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o bilhete' }))
    expect(await screen.findByText(/Digite a data como está no cadastro/)).toBeTruthy()
    expect(sent).toHaveLength(0)
    fireEvent.change(screen.getByLabelText('Data de nascimento da criança'), {
      target: { value: '14/03/2016' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o bilhete' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('travado depois de muitas tentativas')
  })
})

describe('o bilhete: revisão do lote F', () => {
  const okCheck = () =>
    Response.json({
      status: 'ok',
      student: { name: 'Theo Almeida Costa', className: '5º ano B', institutionName: 'Escola Ipê' },
      expiresAt: '2027-04-02T15:00:00.000Z',
    })
  const theo = { id: child, name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' }

  async function conferir(code = 'T4HX-9RZ2') {
    fireEvent.change(screen.getByLabelText('Código (8 letras e números)'), {
      target: { value: code },
    })
    fireEvent.change(screen.getByLabelText('Data de nascimento da criança'), {
      target: { value: '14/03/2016' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o bilhete' }))
  }

  test('os filhos que não deu para ler são um estado próprio: tentar de novo, nunca o perfil da escola', async () => {
    const reloads: string[] = []
    const originalReload = window.location.reload
    window.location.reload = (() => reloads.push('reload')) as typeof window.location.reload
    try {
      on('POST', '/api/familia/bilhete/conferir', okCheck)
      render(<BilheteFlow parentName="Mariana" profiles={null} />)
      await conferir()
      await screen.findByRole('heading', { name: 'Bilhete de Theo Almeida Costa' })
      const alert = await screen.findByRole('alert')
      expect(alert.textContent).toContain(
        'Não deu para carregar os seus filhos agora. Tente de novo.',
      )
      // Nenhuma escolha: nem os perfis, nem assumir o perfil da escola, nem o botão de continuar.
      expect(screen.queryAllByRole('radio')).toHaveLength(0)
      expect(screen.queryByText(/perfil que a escola criou/) === null).toBe(true)
      expect(screen.queryByRole('button', { name: /Continuar com/ }) === null).toBe(true)
      // Tentar de novo guarda o código só nesta aba e lê a página outra vez.
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(sessionStorage.getItem(TICKET_STORAGE_KEY)).toBe('T4HX-9RZ2')
      expect(reloads).toEqual(['reload'])
      expect(sent.filter((s) => s.key.includes('resgatar'))).toHaveLength(0)
    } finally {
      window.location.reload = originalReload
      sessionStorage.removeItem(TICKET_STORAGE_KEY)
    }
  })

  test('depois de confirmar que é você, a recusa do resgate aparece onde a família está, com a escolha mantida', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck)
    on(
      'POST',
      '/api/familia/bilhete/resgatar',
      () => Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
      () => Response.json({ error: { code: 'SCHOOL_LINK_CONFLICT' } }, { status: 409 }),
    )
    on('POST', '/api/familia/confirmar', () => Response.json({ ok: true }))
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    fireEvent.click(await screen.findByRole('button', { name: 'Continuar com Raio Azul' }))
    await screen.findByRole('heading', { name: 'Confirme que é você' })
    fireEvent.change(screen.getByLabelText('Sua senha'), { target: { value: 'senha-forte-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
    const alert = await screen.findByText(/Este perfil já está nesta escola com outro bilhete/)
    expect(alert.textContent).toContain('Escolha outro perfil')
    // A confirmação sai; a escolha e o que foi digitado continuam.
    expect(screen.queryByRole('heading', { name: 'Confirme que é você' }) === null).toBe(true)
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.find((r) => r.value === child)?.checked).toBe(true)
    expect(sent.filter((s) => s.key.includes('resgatar')).map((s) => s.body.profileId)).toEqual([
      child,
      child,
    ])
  })

  test('revisão final: o perfil da escola com atividades não é trocado; a tela oferece usar o perfil da escola', async () => {
    on('POST', '/api/familia/bilhete/conferir', okCheck)
    on(
      'POST',
      '/api/familia/bilhete/resgatar',
      () => Response.json({ error: { code: 'SCHOOL_PROVISIONAL_HAS_WORK' } }, { status: 409 }),
      () => Response.json({ mode: 'take_provisional', profileId: child, schoolSynced: true }),
    )
    on('GET', `/api/familia/children/${child}/controls`, () => Response.json({ controls }))
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    // Antes de escolher, a tela não promete que o trabalho da escola fica guardado no perfil arquivado.
    expect(screen.queryByText(/continua guardado com a escola/) === null).toBe(true)
    fireEvent.click(await screen.findByRole('button', { name: 'Continuar com Raio Azul' }))
    const notice = await screen.findByText(/já tem atividades feitas na escola/)
    expect(notice.textContent).toContain('Para não perder nada, use o perfil da escola.')
    fireEvent.click(screen.getByRole('button', { name: 'Usar o perfil da escola' }))
    await screen.findByRole('heading', { name: 'Pronto: Theo está na escola' })
    const redeems = sent.filter((s) => s.key === 'POST /api/familia/bilhete/resgatar')
    expect(redeems.map((r) => r.body)).toEqual([
      { code: 'T4HX-9RZ2', birthDate: '2016-03-14', mode: 'link_existing', profileId: child },
      { code: 'T4HX-9RZ2', birthDate: '2016-03-14', mode: 'take_provisional' },
    ])
    expect(screen.getByText(/O perfil que a escola criou agora é da sua família/)).toBeTruthy()
  })

  test('o bilhete já usado por você mostra se a escola ainda vai atualizar (o resultado da correção)', async () => {
    const redeemed = (schoolSynced: boolean) => () =>
      Response.json({
        status: 'redeemed',
        mode: 'link_existing',
        profileId: child,
        student: { className: '5º ano B', institutionName: 'Escola Ipê' },
        schoolSynced,
      })
    on('POST', '/api/familia/bilhete/conferir', redeemed(false), redeemed(true))
    on('GET', `/api/familia/children/${child}/controls`, () => Response.json({ controls }))
    const first = render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    await screen.findByRole('heading', { name: 'Este bilhete já foi usado por você' })
    expect(screen.getByText(/A escola ainda vai atualizar a matrícula/)).toBeTruthy()
    first.unmount()
    render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
    await conferir()
    await screen.findByRole('heading', { name: 'Este bilhete já foi usado por você' })
    expect(screen.queryByText(/A escola ainda vai atualizar a matrícula/) === null).toBe(true)
  })

  test('a sessão que acabou leva ao login com a volta ao bilhete, e o código fica só nesta aba', async () => {
    const replaced: string[] = []
    window.location.replace = ((url: string) =>
      replaced.push(url)) as typeof window.location.replace
    try {
      on('POST', '/api/familia/bilhete/conferir', () =>
        Response.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 }),
      )
      render(<BilheteFlow parentName="Mariana" profiles={[theo]} />)
      await conferir('K7QM-4P2X')
      await waitFor(() => expect(replaced).toEqual(['/login?next=%2Fbilhete']))
      // O código nunca vai no endereço; fica guardado só nesta aba.
      expect(replaced[0]?.includes('K7QM')).toBe(false)
      expect(sessionStorage.getItem(TICKET_STORAGE_KEY)).toBe('K7QM-4P2X')
    } finally {
      sessionStorage.removeItem(TICKET_STORAGE_KEY)
    }
  })
})

const school = {
  enrollments: [
    {
      institutionName: 'Escola Ipê Amarelo',
      unitName: null,
      className: '5º ano B',
      grade: 'ef5' as const,
      teacherNames: ['Paula Ribeiro'],
      activeSince: '2027-02-02T13:00:00.000Z',
      activities: [
        {
          activityId: 'a1',
          title: 'A luz do farol',
          parentTitle: 'A Chave do Farol',
          kind: 'jornada_aula' as const,
          number: 3,
          status: 'ativa' as const,
          dueAt: '2027-03-17T03:00:00.000Z',
          dueOn: '2027-03-16',
          mayContinueAtHome: true,
          receivedAt: '2027-03-02T13:00:00.000Z',
          endedAt: null,
        },
        {
          activityId: 'a2',
          title: 'Pizzaria das frações',
          parentTitle: 'Biblioteca Escolar',
          kind: 'biblioteca_atividade' as const,
          number: null,
          status: 'encerrada' as const,
          dueAt: null,
          dueOn: null,
          mayContinueAtHome: false,
          receivedAt: '2027-02-10T13:00:00.000Z',
          endedAt: '2027-02-20T18:00:00.000Z',
        },
      ],
    },
  ],
}
const thread = {
  institutionName: 'Escola Ipê Amarelo',
  className: '5º ano B',
  activityId: 'a1',
  activityTitle: 'A luz do farol',
  messages: [
    {
      id: 'm2',
      author: 'professor',
      kind: 'recado',
      authorName: 'Paula Ribeiro',
      body: 'O que o jogo precisa esquecer quando recomeça?',
      createdAt: '2027-03-09T14:02:00.000Z',
      readAt: null,
    },
    {
      id: 'm1',
      author: 'aluno',
      kind: 'recado',
      authorName: 'Theo A.',
      body: 'O farol não apaga quando eu começo de novo.',
      createdAt: '2027-03-09T13:38:00.000Z',
      readAt: null,
    },
  ],
}

describe('a aba Escola (F5) e os combinados', () => {
  test('as atividades em texto, os recados só para ler, os combinados e o que a escola vê', async () => {
    on('GET', `/api/familia/children/${child}/escola/recados`, () =>
      Response.json({ threads: [thread] }),
    )
    on('GET', `/api/familia/children/${child}/controls`, () =>
      Response.json({ controls, school: { aiChat: false, reason: 'faixa' } }),
    )
    render(<ChildSchoolPanel profileId={child} name="Theo" school={school} />)
    expect(screen.getByRole('heading', { name: 'Theo na escola' })).toBeTruthy()
    expect(screen.getByText(/Escola Ipê Amarelo · 5º ano B · professora Paula/)).toBeTruthy()
    expect(screen.getByText('Aberta')).toBeTruthy()
    expect(screen.getByText('Até 16/03 · pode continuar em casa')).toBeTruthy()
    expect(screen.getByText('Encerrada')).toBeTruthy()
    expect(screen.getByText('Só leitura')).toBeTruthy()
    await screen.findByText('O que o jogo precisa esquecer quando recomeça?')
    // A conversa na ordem em que aconteceu: o aluno escreveu primeiro.
    const bodies = screen
      .getAllByText(/farol não apaga|jogo precisa esquecer/)
      .map((node) => node.textContent)
    expect(bodies[0]).toContain('farol não apaga')
    // Nenhum campo para escrever: a família só lê.
    expect(screen.queryByRole('textbox')).toBe(null)
    await screen.findByText('Desligada pela escola')
    expect(screen.getByRole('heading', { name: 'Se Theo sair da escola' })).toBeTruthy()
  })

  test('o "Feita antes" grava só a chave dele; a recusa volta atrás com a frase', async () => {
    on('GET', `/api/familia/children/${child}/controls`, () => Response.json({ controls }))
    on(
      'PUT',
      `/api/familia/children/${child}/controls`,
      (body) => Response.json({ controls: { ...controls, ...body } }),
      () => Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
    )
    render(<SchoolAgreements profileId={child} name="Theo" />)
    const toggle = (await screen.findByRole('switch')) as HTMLInputElement
    expect(toggle.checked).toBe(false)
    // Sem vaga lida, a escola não desliga nada.
    expect(screen.getByText('Segue os limites da família')).toBeTruthy()
    fireEvent.click(toggle)
    await waitFor(() => expect((screen.getByRole('switch') as HTMLInputElement).checked).toBe(true))
    expect(sent.find((s) => s.key.startsWith('PUT'))?.body).toEqual({
      shareJourneyCompletionsWithSchool: true,
    })
    await screen.findByText(/a escola vai saber das aulas dos cursos/)
    fireEvent.click(screen.getByRole('switch'))
    await screen.findByText('Não foi possível salvar agora. Tente de novo.')
    expect((screen.getByRole('switch') as HTMLInputElement).checked).toBe(true)
  })

  test('revisão: a vaga que não deu para ler não vira "a escola não desliga" nem "desligada pela escola"', async () => {
    on('GET', `/api/familia/children/${child}/controls`, () =>
      Response.json({
        controls,
        school: { aiChat: false, reason: 'indisponivel', seatUnavailable: true },
      }),
    )
    render(<SchoolAgreements profileId={child} name="Theo" />)
    await screen.findByText(/Não deu para conferir a regra da escola agora/)
    expect(screen.getByText('Desligada até conferir')).toBeTruthy()
    expect(screen.queryByText('Desligada pela escola') === null).toBe(true)
    expect(screen.queryByText(/A escola não desliga a conversa agora/) === null).toBe(true)
  })

  // O filtro "Em casa | Na escola" virou parte da Semana da criança (Mesa da família, lote 3):
  // links que levam a `?onde=escola`, provados em `tests/crianca-pagina.test.tsx`. A frase do C3
  // (o tablet grava no mesmo perfil) segue lá.
})

describe('o Início da família só com a escola (F7, prancha InicioEscola)', () => {
  test('o cartão da criança, as atividades, o recado, o que a escola vê e o pacote comum', () => {
    const now = new Date('2027-03-10T15:00:00.000Z')
    render(
      <SchoolFamilySection
        now={now}
        items={[
          {
            id: child,
            name: 'Bruno Tavares',
            photoUrl: null,
            band: 'inventor',
            school,
            recado: lido({
              body: 'O que o jogo precisa esquecer quando recomeça?',
              createdAt: '2027-03-09T14:02:00.000Z',
              className: '5º ano B',
            }),
          },
        ]}
      />,
    )
    const card = within(screen.getByRole('article', { name: 'Bruno' }))
    expect(card.getByRole('link', { name: 'Em casa' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${child}`,
    )
    expect(card.getByText('Na escola').getAttribute('aria-current')).toBe('true')
    // Sem atividade recebida nesta semana: as abertas, sem dizer o que a criança fez.
    expect(card.getByRole('heading', { name: 'Atividades abertas da escola' })).toBeTruthy()
    expect(card.getByText('A Chave do Farol · aula 3')).toBeTruthy()
    expect(card.queryByText(/Feita|feitas/) === null).toBe(true)
    expect(card.getByText('“O que o jogo precisa esquecer quando recomeça?”')).toBeTruthy()
    expect(card.getByText('Só leitura · ontem')).toBeTruthy()
    expect(card.getByText('Prof. da turma 5º ano B')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'O que a escola vê' })).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Decidir o que a escola pode saber' }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${child}?aba=autorizacoes`)
    const pacote = screen.getByRole('heading', { name: 'O pacote da família' }).closest('section')
    if (!pacote) throw new Error('o cartão do pacote não apareceu')
    // O cartão do pacote é o comum: o preço do quadro único e nada do que a escola sabe do aluno.
    expect(pacote.textContent?.includes('R$ 297')).toBe(true)
    expect(pacote.textContent?.includes('R$ 3.190 por 12 meses')).toBe(true)
    expect(pacote.textContent?.includes('Bruno')).toBe(false)
    expect(pacote.textContent?.includes('Escola Ipê')).toBe(false)
    expect(
      within(pacote).getByRole('link', { name: 'Ver o que vem no pacote' }).getAttribute('href'),
    ).toBe('/pacote')
  })

  test('o recado que não carregou diz isso; sem recado, o bloco sai', () => {
    const now = new Date('2027-03-10T15:00:00.000Z')
    const base = { id: child, name: 'Bruno Tavares', photoUrl: null, band: null, school }
    const { unmount } = render(
      <SchoolFamilySection now={now} items={[{ ...base, recado: FALHOU }]} />,
    )
    expect(screen.getByText('Não deu para ler os recados da professora agora.')).toBeTruthy()
    unmount()
    render(<SchoolFamilySection now={now} items={[{ ...base, recado: lido(null) }]} />)
    expect(screen.queryByText('Recado da professora') === null).toBe(true)
    expect(screen.queryByText(/Não deu para ler/) === null).toBe(true)
  })
})

describe('o bilhete na Mesa da família (lote 7)', () => {
  test('o código é um campo só, de oito, que aceita colar com o traço e desenha as caixas', async () => {
    render(<BilheteFlow parentName="Mariana" profiles={[]} />)
    const code = screen.getByLabelText('Código (8 letras e números)') as HTMLInputElement
    expect(code.maxLength).toBe(8)
    expect(code.getAttribute('autocomplete')).toBe('off')
    fireEvent.paste(code, { clipboardData: { getData: () => ' k7qm-4p2x ' } })
    await waitFor(() => expect(code.value).toBe('K7QM4P2X'))
    // As caixas são só desenho: o leitor de tela lê o campo.
    const caixas = code.previousElementSibling
    expect(caixas?.getAttribute('aria-hidden')).toBe('true')
    expect(caixas?.textContent).toBe('K7QM4P2X')
    expect(screen.getByText('Passo 1 de 2')).toBeTruthy()
    expect(screen.getByText('Passo 2 de 2')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Com o primeiro acesso, você' })).toBeTruthy()
  })

  test('o perfil com o mesmo nascimento vem como sugerido e "Ver o que muda" guarda o que acontece', async () => {
    on('POST', '/api/familia/bilhete/conferir', () =>
      Response.json({
        status: 'ok',
        student: {
          name: 'Theo Almeida Costa',
          className: '5º ano B',
          institutionName: 'Escola Ipê',
        },
        expiresAt: '2027-04-02T15:00:00.000Z',
      }),
    )
    render(
      <BilheteFlow
        parentName="Mariana"
        profiles={[
          { id: child, name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' },
        ]}
      />,
    )
    fireEvent.change(screen.getByLabelText('Código (8 letras e números)'), {
      target: { value: 'T4HX-9RZ2' },
    })
    fireEvent.change(screen.getByLabelText('Data de nascimento da criança'), {
      target: { value: '14/03/2016' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o bilhete' }))
    await screen.findByRole('heading', { name: 'Bilhete de Theo Almeida Costa' })
    expect(screen.getByRole('radio', { name: /Usar o perfil de casa de Raio Azul/ })).toBeTruthy()
    expect(screen.getByText('Sugerido')).toBeTruthy()
    expect(screen.getByRole('radio', { name: /Continuar com o perfil da escola/ })).toBeTruthy()
    expect(screen.getByText('Ver o que muda').closest('details')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'O que acontece', hidden: true })).toBeTruthy()
  })
})
