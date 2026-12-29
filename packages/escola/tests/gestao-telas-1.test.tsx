import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

/**
 * A2, telas G1 a G7 (happy-dom): o que cada tela mostra com os dados de exemplo e as ações que
 * chamam o BFF. O fetch é dublê; a prova no navegador de verdade é a dos `*-browser.mjs`.
 */
const refreshes: number[] = []
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {} }),
  usePathname: () => '/',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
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

const { InviteView } = await import('../src/components/screens/convite-screen')
const { ContratoView } = await import('../src/components/screens/contrato-screen')
const { EquipeView } = await import('../src/components/screens/equipe-screen')
const { TurmasView } = await import('../src/components/screens/turmas-screen')
const { PassosView, SoProfessoresView, UnidadeView } = await import(
  '../src/components/screens/unidade-screens'
)
const data = await import('./fixtures/escola-data')
const { teacherOptions } = await import('../src/lib/school-classes')

function unit(over: Record<string, unknown> = {}) {
  return {
    now: data.NOW,
    role: 'gestao' as const,
    personName: 'Renata',
    schoolName: 'Escola Ipê Amarelo',
    yearLabel: '2027',
    seats: { contracted: 88, used: 86, reserved: 2, free: 0 },
    teachers: { active: 3, invited: 1, max: 4 },
    counts: { solicitada: 2, ativa: 86, arquivada: 1 },
    classes: data.classes,
    activities: data.activities,
    people: data.people,
    devices: data.devices,
    charges: data.charges,
    contract: data.contract,
    contractRead: true,
    implantation: data.implantation,
    ...over,
  }
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  posts.length = 0
  replies = []
  refreshes.length = 0
})

describe('A2: G3 e G4, a Visão da unidade', () => {
  test('G3: as vagas, as turmas com a atividade, o que pede atenção e o contrato da gestão', () => {
    render(<UnidadeView data={unit()} />)
    expect(screen.getByRole('heading', { name: 'Bom dia, Renata' })).toBeTruthy()
    expect(screen.getByText('Escola Ipê Amarelo · semana de 8 a 12 de março')).toBeTruthy()
    expect(screen.getByText('86 de 88')).toBeTruthy()
    expect(screen.getByText('Para mais alunos, peça vagas no contrato.')).toBeTruthy()
    expect(screen.getByText('Curso · A Chave do Farol · aula 1')).toBeTruthy()
    expect(screen.getByText('2 alunos esperando o acesso')).toBeTruthy()
    expect(screen.getByText('Tablet 08 sem uso há 12 dias')).toBeTruthy()
    expect(screen.getByText('3 de 4 professores. O plano está completo.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Contrato' })).toBeTruthy()
  })

  test('G3 da coordenação: sem o contrato; o que não carregou diz em texto', () => {
    render(
      <UnidadeView
        data={unit({ role: 'coordenacao', charges: undefined, contract: undefined, devices: null })}
      />,
    )
    expect(screen.queryByRole('heading', { name: 'Contrato' }) === null).toBe(true)
    expect(screen.getByText('A lista dos tablets não carregou agora.')).toBeTruthy()
  })

  test('G4: só com professores, as vagas reservadas e o caminho para a primeira turma', () => {
    render(
      <SoProfessoresView
        data={unit({
          counts: { solicitada: 0, ativa: 0, arquivada: 0 },
          seats: { contracted: 20, used: 0, reserved: 0, free: 20 },
        })}
      />,
    )
    expect(screen.getByText('0 de 20')).toBeTruthy()
    expect(screen.getByText('Espaço reservado no seu plano')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Criar a primeira turma' }).getAttribute('href')).toBe(
      '/turmas',
    )
    expect(screen.getByRole('link', { name: 'Convidar professor' })).toBeTruthy()
    expect(screen.getByText('Revisão do primeiro mês')).toBeTruthy()
  })

  test('G2: a lista da implantação com o passo de agora e o calendário', () => {
    render(
      <PassosView
        data={unit({ counts: { solicitada: 0, ativa: 0, arquivada: 0 }, devices: [] })}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Primeiros passos da unidade' })).toBeTruthy()
    expect(screen.getByText('3 de 8 feitos')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(
      '/alunos/importar',
    )
    expect(screen.getAllByText('27/01, 14h').length).toBeGreaterThan(0)
    // Revisão final: o guia da implantação manda o bilhete antes da primeira aula no tablet.
    expect(
      screen.getByText(/Entregue os bilhetes às famílias antes da primeira aula no tablet\./),
    ).toBeTruthy()
    expect(screen.queryByText(/no tempo delas/) === null).toBe(true)
  })
})

describe('A2: G1, aceitar o convite', () => {
  const invitation = {
    institutionName: 'Escola Ipê Amarelo',
    institutionKind: 'escola' as const,
    role: 'gestao' as const,
    emailHint: 're***@ipeamarelo.edu.br',
    state: 'valid' as const,
    unitName: 'Unidade Centro',
    expiresAt: '2026-12-18T15:00:00.000Z',
  }
  const token = 'a'.repeat(43)

  test('o convite válido mostra a escola, a função, o prazo e o formulário', async () => {
    render(<InviteView state={{ kind: 'ok', token, invitation }} />)
    expect(screen.getByText('Escola Ipê Amarelo · Unidade Centro')).toBeTruthy()
    expect(screen.getByText('Gestão')).toBeTruthy()
    expect(screen.getByText('18 de dezembro de 2026')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'renata@ipe.edu.br' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'segredo' } })
    replies = [{ status: 200, body: { accepted: true, session: false } }]
    fireEvent.click(screen.getByRole('button', { name: 'Entrar e aceitar o convite' }))
    await flush()
    expect(posts[0]).toEqual({
      url: '/api/convite/aceitar',
      method: 'POST',
      body: { token, mode: 'entrar', email: 'renata@ipe.edu.br', password: 'segredo' },
    })
    expect(screen.getByText('Convite aceito.')).toBeTruthy()
  })

  test('criar a conta pede nome e sobrenome; a recusa aparece em texto', async () => {
    render(<InviteView state={{ kind: 'ok', token, invitation }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ainda não tenho conta com este e-mail' }))
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'renata@ipe.edu.br' } })
    fireEvent.change(screen.getByLabelText('Crie uma senha'), { target: { value: 'segredo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar a conta e aceitar o convite' }))
    expect(screen.getByRole('alert').textContent).toBe('Digite o seu nome e o sobrenome.')
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Renata' } })
    fireEvent.change(screen.getByLabelText('Sobrenome'), { target: { value: 'Souza' } })
    replies = [
      {
        status: 409,
        body: {
          error: {
            code: 'EMAIL_ALREADY_IN_USE',
            message: 'Já existe uma conta com este e-mail. Entre com ela para aceitar o convite.',
          },
        },
      },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Criar a conta e aceitar o convite' }))
    await flush()
    expect(screen.getByRole('alert').textContent).toContain('Já existe uma conta com este e-mail')
  })

  test('vencido, já aceito e não encontrado têm cada um a sua frase', () => {
    const { unmount } = render(
      <InviteView state={{ kind: 'ok', token, invitation: { ...invitation, state: 'expired' } }} />,
    )
    expect(screen.getByText('Este convite venceu.')).toBeTruthy()
    expect(screen.queryByLabelText('Senha') === null).toBe(true)
    unmount()
    render(
      <InviteView state={{ kind: 'ok', token, invitation: { ...invitation, state: 'used' } }} />,
    )
    expect(screen.getByRole('link', { name: 'Entrar no Escola' })).toBeTruthy()
    render(<InviteView state={{ kind: 'not_found' }} />)
    expect(screen.getByText('Não encontramos este convite.')).toBeTruthy()
  })
})

describe('A2: G5, G6 e G7', () => {
  test('G5: o preço faixa por faixa, as cobranças com a situação e o Pix para copiar', async () => {
    const copied: string[] = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => copied.push(text) },
    })
    render(
      <ContratoView
        data={{
          now: data.NOW,
          yearLabel: '2027',
          contract: data.contract,
          contractRead: true,
          charges: data.charges,
          classes: data.classes,
        }}
      />,
    )
    expect(screen.getAllByText('R$ 10.992,00').length).toBeGreaterThan(0)
    expect(screen.getByText('38 vagas × R$ 109,00 (51ª a 88ª)')).toBeTruthy()
    expect(screen.getByText('Vence em 10/03')).toBeTruthy()
    expect(screen.getByText('Paga em 09/02')).toBeTruthy()
    expect(screen.getByText(/44 alunos das turmas 5º A e 5º B/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Copiar o Pix' }))
    await flush()
    const pix = data.charges[0]?.pixText
    if (typeof pix !== 'string') throw new Error('Fixture requires a Pix charge')
    expect(copied).toEqual([pix])
    expect(screen.getByRole('button', { name: 'Pix copiado' })).toBeTruthy()
  })

  test('G5 sem contrato e com o contrato fora do ar', () => {
    const base = { now: data.NOW, yearLabel: null, charges: [], classes: [] }
    const { unmount } = render(
      <ContratoView data={{ ...base, contract: null, contractRead: true }} />,
    )
    expect(screen.getByText('Ainda não há contrato em vigor.')).toBeTruthy()
    unmount()
    render(<ContratoView data={{ ...base, contract: null, contractRead: false }} />)
    expect(screen.getByText('O contrato não carregou agora.')).toBeTruthy()
  })

  test('G6: as pessoas com a situação, "Você", o convite e tirar da equipe com confirmação', async () => {
    render(
      <EquipeView
        data={{
          userId: data.RENATA,
          people: data.people,
          classes: data.classes,
          teachers: { active: 3, invited: 1, max: 4 },
        }}
      />,
    )
    expect(screen.getByText('Professores: 3 de 4')).toBeTruthy()
    expect(screen.getByText('Você')).toBeTruthy()
    expect(screen.getByText('5º A e 5º B')).toBeTruthy()
    expect(screen.getByText('Convite vale até 16/03')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'nova@ipe.edu.br' } })
    fireEvent.change(screen.getByLabelText('Função'), { target: { value: 'coordenacao' } })
    replies = [{ status: 201, body: { emailSent: true } }]
    fireEvent.click(screen.getByRole('button', { name: 'Enviar convite' }))
    await flush()
    expect(posts[0]).toEqual({
      url: '/api/escola/equipe/convites',
      method: 'POST',
      body: { email: 'nova@ipe.edu.br', role: 'coordenacao' },
    })
    expect(screen.getByText('Convite enviado para nova@ipe.edu.br.')).toBeTruthy()
    expect(refreshes.length).toBe(1)
    fireEvent.click(screen.getAllByRole('button', { name: 'Tirar da equipe' })[0] as HTMLElement)
    expect(screen.getByText('Tirar Carla Mendes da equipe agora?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Sim, tirar' }))
    await flush()
    expect(posts[1]?.url).toBe(`/api/escola/equipe/convites/${data.people[1]?.invitationId}/tirar`)
  })

  test('G7: as turmas do ano e criar turma com quem dá aula', async () => {
    render(
      <TurmasView
        data={{
          now: data.NOW,
          year: data.year,
          yearsRead: true,
          classes: data.classes,
          teachers: teacherOptions(data.people),
        }}
      />,
    )
    expect(screen.getByText('Ano letivo de 2027 · 4 turmas · 88 alunos')).toBeTruthy()
    expect(screen.getByText('Quando o professor liga')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: '6º B' } })
    fireEvent.change(screen.getByLabelText('Ano escolar'), { target: { value: 'ef6' } })
    expect(screen.getByText(/só funciona quando o professor liga durante a aula/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Quem dá aula'), { target: { value: data.MARCOS } })
    replies = [
      { status: 201, body: { class: { id: data.T6A } } },
      { status: 200, body: { class: {} } },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Criar turma' }))
    await flush()
    await flush()
    expect(posts.map((p) => `${p.method} ${p.url}`)).toEqual([
      'POST /api/escola/turmas',
      `PUT /api/escola/turmas/${data.T6A}/professores/${data.MARCOS}`,
    ])
    expect(posts[0]?.body).toEqual({
      schoolYearId: data.ANO,
      name: '6º B',
      grade: 'ef6',
      shift: 'manha',
      capacity: 40,
      // Trilhas por faixa (U3): a faixa segue a sugestão do 6º ano (Inventor, sem a escolha do
      // Zappy) e o ranking da turma começa desligado.
      ageBand: 'inventor',
      rankingEnabled: false,
    })
    expect(screen.getByText('Turma 6º B criada.')).toBeTruthy()
  })

  test('G7: a faixa da turma só até uma acima da sugerida pelo ano escolar (07/12)', async () => {
    render(
      <TurmasView
        data={{
          now: data.NOW,
          year: data.year,
          yearsRead: true,
          classes: data.classes,
          teachers: teacherOptions(data.people),
        }}
      />,
    )
    const offered = () =>
      (screen.getAllByRole('radio') as HTMLInputElement[]).map((radio) => radio.value)
    const checked = () =>
      (screen.getAllByRole('radio') as HTMLInputElement[]).find((radio) => radio.checked)?.value
    // O 5º ano (o padrão) sugere Construtor: as de baixo, a sugerida e a Inventor, nunca além.
    expect(offered()).toEqual(['faisca', 'explorador', 'construtor', 'inventor'])
    expect(checked()).toBe('construtor')
    fireEvent.click(screen.getByRole('radio', { name: /Inventor/ }))
    expect(checked()).toBe('inventor')
    // No 1º ano, a Inventor não cabe mais: a faixa volta para a sugerida (Faísca).
    fireEvent.change(screen.getByLabelText('Ano escolar'), { target: { value: 'ef1' } })
    expect(offered()).toEqual(['faisca', 'explorador'])
    expect(checked()).toBe('faisca')
    // A escolhida que ainda cabe no ano novo fica.
    fireEvent.click(screen.getByRole('radio', { name: /Explorador/ }))
    fireEvent.change(screen.getByLabelText('Ano escolar'), { target: { value: 'ef3' } })
    expect(offered()).toEqual(['faisca', 'explorador', 'construtor'])
    expect(checked()).toBe('explorador')
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: '3º C' } })
    replies = [{ status: 201, body: { class: { id: data.T6A } } }]
    fireEvent.click(screen.getByRole('button', { name: 'Criar turma' }))
    await flush()
    expect(posts[0]?.body).toMatchObject({ grade: 'ef3', ageBand: 'explorador' })
  })

  test('G7: a recusa da faixa alta mostra a frase do serviço das escolas', async () => {
    render(
      <TurmasView
        data={{
          now: data.NOW,
          year: data.year,
          yearsRead: true,
          classes: data.classes,
          teachers: teacherOptions(data.people),
        }}
      />,
    )
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: '5º C' } })
    const message =
      'Neste ano escolar (5º ano), a faixa da turma vai até Inventor: no máximo uma acima da sugerida (Construtor).'
    replies = [
      { status: 400, body: { error: { code: 'SCHOOL_CLASS_AGE_BAND_TOO_HIGH', message } } },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Criar turma' }))
    await flush()
    expect(screen.getByRole('alert').textContent).toBe(message)
  })

  test('G7 sem ano letivo: criar o ano antes das turmas', () => {
    render(
      <TurmasView
        data={{ now: data.NOW, year: null, yearsRead: true, classes: [], teachers: [] }}
      />,
    )
    expect(screen.getByText('Nenhum ano letivo ainda')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Criar o ano letivo' })).toBeTruthy()
  })
})
