import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import type { ParentProfileDetails } from '@sistemazero/core/family-identity'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfileEditor } from '../src/app/pais/_components/profile-editor'
import type { ProfileView } from '../src/lib/types'

/**
 * Cadastro canônico (P1-02): o editor da aba Perfil pergunta ao servidor. Perfil com custódia
 * familiar é editado pela rota canônica com versões e requestId; só uma prova positiva do Auth
 * permite o editor antigo. Responsável secundário e falhas404 não autorizam essa alternativa.
 */

const id = '11111111-1111-4111-8111-111111111111'
const perfil: ProfileView = {
  id,
  name: 'Sofia',
  fullName: 'Sofia Antiga',
  publicNickname: 'Sofi',
  identityConfirmed: true,
  avatarUrl: null,
  whatsapp: null,
  birthDate: '2016-05-10',
  publicProfileEnabled: false,
  sortOrder: 0,
}
const details: ParentProfileDetails = {
  profileId: id,
  detailsVersion: 4,
  guardianAuthorizationVersion: 2,
  fullName: 'Sofia Souza',
  publicNickname: 'Sofi',
  birthDate: '2016-05-10',
  avatarUrl: null,
  whatsapp: null,
  identityConfirmed: true,
}

type Call = { url: string; method: string; body: Record<string, unknown> | null }
const originalFetch = globalThis.fetch
const originalAssign = window.location.assign
let calls: Call[]
let destinos: string[]

function serve(handler: (call: Call) => Response) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return handler(call)
  }) as typeof fetch
}
function salvar(container: HTMLElement) {
  const form = container.querySelector('form')
  if (!form) throw new Error('formulário ausente')
  fireEvent.submit(form)
}

beforeEach(() => {
  calls = []
  destinos = []
  window.location.assign = ((url: string | URL) => {
    destinos.push(String(url))
  }) as typeof window.location.assign
})
afterEach(() => {
  globalThis.fetch = originalFetch
  window.location.assign = originalAssign
})

describe('editor do perfil com cadastro canônico', () => {
  it('perfil canônico: abre com o cadastro do Auth, sem as chaves de participação, e salva só o que mudou', async () => {
    serve((call) =>
      call.method === 'GET'
        ? Response.json(details)
        : Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 }),
    )
    const { container } = render(<ProfileEditor profile={perfil} voiceAvailable embedded />)
    const nome = (await screen.findByLabelText('Nome completo da criança')) as HTMLInputElement
    expect(nome.value).toBe('Sofia Souza')
    expect(screen.queryByRole('checkbox', { name: /Perfil público/ })).toBeNull()
    expect(screen.queryByRole('checkbox', { name: /Falar em vez de escrever/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Arquivar perfil' }) === null).toBe(true)
    expect(screen.getByText(/aba Limites, na seção Autorizações/)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada Azul' } })
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    const patch = calls.find((call) => call.method === 'PATCH')
    expect(patch?.url).toBe(`/api/parents/children/${id}/cadastro`)
    expect(patch?.body).toEqual({
      requestId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      expectedDetailsVersion: 4,
      expectedGuardianVersion: 2,
      changes: { publicNickname: 'Fada Azul' },
    })
    expect(calls.some((call) => call.url.startsWith('/api/profiles/'))).toBe(false)
    expect(destinos[0]).toBe(`/pais/crianca/${id}?aba=perfil`)
  })

  it('mudar o nascimento avisa que a idade precisa de nova conferência e envia só a data', async () => {
    serve((call) =>
      call.method === 'GET'
        ? Response.json(details)
        : Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 }),
    )
    const { container } = render(<ProfileEditor profile={perfil} embedded />)
    await screen.findByLabelText('Nome completo da criança')
    expect(screen.queryByText(/nova conferência da idade/)).toBeNull()
    fireEvent.change(screen.getByLabelText('Data de nascimento da criança'), {
      target: { value: '2016-06-11' },
    })
    expect(screen.getByText(/nova conferência da idade/)).toBeTruthy()
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    expect(calls.find((c) => c.method === 'PATCH')?.body?.changes).toEqual({
      birthDate: '2016-06-11',
    })
  })

  it('repetir depois de perder a resposta usa o mesmo requestId', async () => {
    let first = true
    serve((call) => {
      if (call.method === 'GET') return Response.json(details)
      if (first) {
        first = false
        throw new TypeError('rede')
      }
      return Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 })
    })
    const { container } = render(<ProfileEditor profile={perfil} embedded />)
    await screen.findByLabelText('Nome completo da criança')
    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada' } })
    salvar(container)
    await waitFor(() => expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(1))
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Salvar' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    )
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    const patches = calls.filter((c) => c.method === 'PATCH')
    expect(patches[1]?.body?.requestId).toBe(patches[0]?.body?.requestId)
  })

  it('versão vencida: mostra o motivo e relê o cadastro em vez de gravar por cima', async () => {
    let version = 4
    serve((call) => {
      if (call.method === 'GET')
        return Response.json({ ...details, detailsVersion: version, fullName: `Sofia v${version}` })
      version = 6
      return Response.json(
        { error: { code: 'PROFILE_DETAILS_VERSION_CONFLICT', message: 'O cadastro mudou.' } },
        { status: 409 },
      )
    })
    const { container } = render(<ProfileEditor profile={perfil} embedded />)
    await screen.findByDisplayValue('Sofia v4')
    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada' } })
    salvar(container)
    await screen.findByDisplayValue('Sofia v6')
    expect(calls.filter((c) => c.method === 'GET')).toHaveLength(2)
    expect(destinos).toHaveLength(0)
  })

  it('perfil antigo comprovado pelo Auth: continua no editor temporário, com PATCH legado protegido', async () => {
    serve((call) =>
      call.method === 'GET'
        ? Response.json({ kind: 'legacy_profile', profileId: id })
        : Response.json({ profile: { ...perfil, publicNickname: 'Fada' } }),
    )
    const { container } = render(<ProfileEditor profile={perfil} embedded />)
    expect(await screen.findByRole('checkbox', { name: /Perfil público/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Arquivar perfil' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada' } })
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    expect(calls.find((c) => c.method === 'PATCH')?.url).toBe(`/api/profiles/${id}`)
  })

  for (const code of ['PROFILE_NOT_FOUND', 'NOT_FOUND'])
    it(`404 ${code} não oferece o editor antigo nem tenta escrever`, async () => {
      serve(() =>
        Response.json({ error: { code, message: 'Cadastro indisponível.' } }, { status: 404 }),
      )
      const { container } = render(<ProfileEditor profile={perfil} embedded />)
      await screen.findByRole('button', { name: 'Tentar de novo' })
      expect(container.querySelector('form') === null).toBe(true)
      expect(screen.queryByRole('checkbox', { name: /Perfil público/ }) === null).toBe(true)
      expect(calls.some((call) => call.method === 'PATCH')).toBe(false)
    })

  it('falha que não é 404 não cai no editor antigo: pede para tentar de novo', async () => {
    let fail = true
    serve(() =>
      fail
        ? Response.json(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'fora' } },
            { status: 503 },
          )
        : Response.json(details),
    )
    render(<ProfileEditor profile={perfil} embedded />)
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(screen.queryByLabelText('Nome completo da criança')).toBeNull()
    fail = false
    fireEvent.click(retry)
    expect(
      ((await screen.findByLabelText('Nome completo da criança')) as HTMLInputElement).value,
    ).toBe('Sofia Souza')
  })
})
