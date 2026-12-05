import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

/**
 * A2, telas G1 a G7 (happy-dom): o que cada tela mostra com os dados de exemplo e as aÃ§Ãµes que
 * chamam o BFF. O fetch Ã© dublÃª; a prova no navegador de verdade Ã© a dos `*-browser.mjs`.
 */
const refreshes: number[] = []
mock.module('next/navigation', () => ({
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {} }),
  usePathname: () => '/',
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
    schoolName: 'Escola IpÃª Amarelo',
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

describe('A2: G3 e G4, a VisÃ£o da unidade', () => {
  test('G3: as vagas, as turmas com a atividade, o que pede atenÃ§Ã£o e o contrato da gestÃ£o', () => {
    render(<UnidadeView data={unit()} />)
    expect(screen.getByRole('heading', { name: 'Bom dia, Renata' })).toBeTruthy()
    expect(screen.getByText('Escola IpÃª Amarelo Â· semana de 8 a 12 de marÃ§o')).toBeTruthy()
    expect(screen.getByText('86 de 88')).toBeTruthy()
    expect(screen.getByText('Para mais alunos, peÃ§a vagas no contrato.')).toBeTruthy()
    expect(screen.getByText('Jornada Â· A Chave do Farol Â· aula 1')).toBeTruthy()
    expect(screen.getByText('2 alunos esperando o acesso')).toBeTruthy()
    expect(screen.getByText('Tablet 08 sem uso hÃ¡ 12 dias')).toBeTruthy()
    expect(screen.getByText('3 de 4 professores. O plano estÃ¡ completo.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Contrato' })).toBeTruthy()
  })

  test('G3 da coordenaÃ§Ã£o: sem o contrato; o que nÃ£o carregou diz em texto', () => {
    render(
      <UnidadeView
        data={unit({ role: 'coordenacao', charges: undefined, contract: undefined, devices: null })}
      />,
    )
    expect(screen.queryByRole('heading', { name: 'Contrato' }) === null).toBe(true)
    expect(screen.getByText('A lista dos tablets nÃ£o carregou agora.')).toBeTruthy()
  })

  test('G4: sÃ³ com professores, as vagas reservadas e o caminho para a primeira turma', () => {
    render(
      <SoProfessoresView
        data={unit({
          counts: { solicitada: 0, ativa: 0, arquivada: 0 },
          seats: { contracted: 20, used: 0, reserved: 0, free: 20 },
        })}
      />,
    )
    expect(screen.getByText('0 de 20')).toBeTruthy()
    expect(screen.getByText('EspaÃ§o reservado no seu plano')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Criar a primeira turma' }).getAttribute('href')).toBe(
      '/turmas',
    )
    expect(screen.getByRole('link', { name: 'Convidar professor' })).toBeTruthy()
    expect(screen.getByText('RevisÃ£o do primeiro mÃªs')).toBeTruthy()
  })

  test('G2: a lista da implantaÃ§Ã£o com o passo de agora e o calendÃ¡rio', () => {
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
  })
})

describe('A2: G1, aceitar o convite', () => {
  const invitation = {
    institutionName: 'Escola IpÃª Amarelo',
    institutionKind: 'escola' as const,
    role: 'gestao' as const,
    emailHint: 're***@ipeamarelo.edu.br',
    state: 'valid' as const,
    unitName: 'Unidade Centro',
    expiresAt: '2026-12-18T15:00:00.000Z',
  }
  const token = 'a'.repeat(43)

  test('o convite vÃ¡lido mostra a escola, a funÃ§Ã£o, o prazo e o formulÃ¡rio', async () => {
    render(<InviteView state={{ kind: 'ok', token, invitation }} />)
    expect(screen.getByText('Escola IpÃª Amarelo Â· Unidade Centro')).toBeTruthy()
    expect(screen.getByText('GestÃ£o')).toBeTruthy()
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
    fireEvent.click(screen.getByRole('button', { name: 'Ainda nÃ£o tenho conta com este e-mail' }))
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
            message: 'JÃ¡ existe uma conta com este e-mail. Entre com ela para aceitar o convite.',
          },
        },
      },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Criar a conta e aceitar o convite' }))
    await flush()
    expect(screen.getByRole('alert').textContent).toContain('JÃ¡ existe uma conta com este e-mail')
  })

  test('vencido, jÃ¡ aceito e nÃ£o encontrado tÃªm cada um a sua frase', () => {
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
    expect(screen.getByText('NÃ£o encontramos este convite.')).toBeTruthy()
  })
})

describe('A2: G5, G6 e G7', () => {
  test('G5: o preÃ§o faixa por faixa, as cobranÃ§as com a situaÃ§Ã£o e o Pix para copiar', async () => {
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
    expect(screen.getByText('38 vagas Ã— R$ 109,00 (51Âª a 88Âª)')).toBeTruthy()
    expect(screen.getByText('Vence em 10/03')).toBeTruthy()
    expect(screen.getByText('Paga em 09/02')).toBeTruthy()
    expect(screen.getByText(/44 alunos das turmas 5Âº A e 5Âº B/)).toBeTruthy()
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
    expect(screen.getByText('Ainda nÃ£o hÃ¡ contrato em vigor.')).toBeTruthy()
    unmount()
    render(<ContratoView data={{ ...base, contract: null, contractRead: false }} />)
    expect(screen.getByText('O contrato nÃ£o carregou agora.')).toBeTruthy()
  })

  test('G6: as pessoas com a situaÃ§Ã£o, "VocÃª", o convite e tirar da equipe com confirmaÃ§Ã£o', async () => {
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
    expect(screen.getByText('VocÃª')).toBeTruthy()
    expect(screen.getByText('5Âº A e 5Âº B')).toBeTruthy()
    expect(screen.getByText('Convite vale atÃ© 16/03')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'nova@ipe.edu.br' } })
    fireEvent.change(screen.getByLabelText('FunÃ§Ã£o'), { target: { value: 'coordenacao' } })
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

  test('G7: as turmas do ano e criar turma com quem dÃ¡ aula', async () => {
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
    expect(screen.getByText('Ano letivo de 2027 Â· 4 turmas Â· 88 alunos')).toBeTruthy()
    expect(screen.getByText('Quando o professor liga')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: '6Âº B' } })
    fireEvent.change(screen.getByLabelText('Ano escolar'), { target: { value: 'ef6' } })
    expect(screen.getByText(/sÃ³ funciona quando o professor liga durante a aula/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Quem dÃ¡ aula'), { target: { value: data.MARCOS } })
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
      name: '6Âº B',
      grade: 'ef6',
      shift: 'manha',
      capacity: 40,
    })
    expect(screen.getByText('Turma 6Âº B criada.')).toBeTruthy()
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
