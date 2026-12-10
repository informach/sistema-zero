import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import type { GuardedProfileSummary, ParentProfileDetails } from '@sistemazero/core/family-identity'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfileEditor } from '../src/app/(app)/minha-familia/_components/profile-editor'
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
const guarded: GuardedProfileSummary = {
  profileId: id,
  label: 'Sofia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'principal', permissions: ['organize_activities'], authorizationVersion: 2 },
}

type Call = { url: string; method: string; body: Record<string, unknown> | null }
const originalFetch = globalThis.fetch
const originalAssign = window.location.assign
let calls: Call[]
let destinos: string[]

function serve(handler: (call: Call) => Response | Promise<Response>) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    if (call.method === 'GET' && call.url.endsWith('/declaracao-etaria'))
      return Response.json({
        profileId: call.url.split('/')[4],
        label: 'Sofia',
        birthDate: details.birthDate,
        profileAgeVersion: 1,
        guardianAuthorizationVersion: 2,
        status: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
      })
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
  for (const interruption of ['target', 'session'] as const)
    it(`resposta tardia da gravação não navega após troca de ${interruption}`, async () => {
      const otherId = '22222222-2222-4222-8222-222222222222'
      const pending: { acknowledge?: () => void } = {}
      serve((call) => {
        if (call.method === 'GET')
          return Response.json(
            call.url.includes(otherId)
              ? { ...details, profileId: otherId, fullName: 'Lua Silva' }
              : details,
          )
        return new Promise<Response>((resolve) => {
          pending.acknowledge = () =>
            resolve(
              Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 }),
            )
        })
      })
      const mounted = render(<ProfileEditor guardedProfile={guarded} embedded />)
      await screen.findByDisplayValue(details.fullName)
      fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada Azul' } })
      salvar(mounted.container)
      await waitFor(() => expect(typeof pending.acknowledge).toBe('function'))
      if (interruption === 'target') {
        mounted.rerender(
          <ProfileEditor
            guardedProfile={{ ...guarded, profileId: otherId, label: 'Lua' }}
            embedded
          />,
        )
        await screen.findByDisplayValue('Lua Silva')
      } else act(() => window.dispatchEvent(new Event('sz:session-changed')))
      const complete = pending.acknowledge
      if (!complete) throw new Error('Gravação pendente ausente')
      await act(async () => {
        complete()
        await Promise.resolve()
      })
      expect(destinos).toEqual([])
      expect(
        screen.getByDisplayValue(interruption === 'target' ? 'Lua Silva' : details.fullName),
      ).toBeTruthy()
    })
  it('mudar de criança desmonta o cadastro anterior antes da nova leitura, mesmo com a mesma versão', async () => {
    const otherId = '22222222-2222-4222-8222-222222222222'
    const pending: { answer?: (response: Response) => void } = {}
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        if (String(input).includes(otherId))
          return new Promise<Response>((resolve) => {
            pending.answer = resolve
          })
        return Response.json(details)
      },
      { preconnect: originalFetch.preconnect },
    )
    const mounted = render(<ProfileEditor guardedProfile={guarded} embedded />)
    await screen.findByDisplayValue(details.fullName)
    mounted.rerender(
      <ProfileEditor guardedProfile={{ ...guarded, profileId: otherId, label: 'Lua' }} embedded />,
    )
    expect(screen.queryByDisplayValue(details.fullName) === null).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('Abrindo')
    if (!pending.answer) throw new Error('Nova leitura ausente')
    pending.answer(Response.json({ ...details, profileId: otherId, fullName: 'Lua Silva' }))
    await screen.findByDisplayValue('Lua Silva')
  })
  it('abre diretamente pelo resumo de guarda, sem fabricar ProfileView ou escolhas de participação', async () => {
    serve((call) =>
      call.method === 'GET'
        ? Response.json(details)
        : Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 }),
    )
    const { container } = render(<ProfileEditor guardedProfile={guarded} embedded />)
    await screen.findByDisplayValue(details.fullName)
    expect(screen.queryByRole('button', { name: 'Arquivar perfil' }) === null).toBe(true)
    expect(screen.queryByRole('checkbox') === null).toBe(true)
    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada Azul' } })
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    expect(calls.find((call) => call.method === 'PATCH')?.body?.changes).toEqual({
      publicNickname: 'Fada Azul',
    })
    expect(
      calls.every(
        (call) =>
          call.url === `/api/familia/children/${id}/cadastro` ||
          (call.method === 'GET' && call.url === `/api/familia/children/${id}/declaracao-etaria`),
      ),
    ).toBe(true)
  })

  for (const guardian of [
    { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
    { role: 'principal', permissions: ['read_progress'], authorizationVersion: 2 },
  ] satisfies GuardedProfileSummary['guardian'][])
    it(`não busca dados privados sem organização: ${guardian.role}/${guardian.permissions.join(',')}`, async () => {
      serve(() => Response.json(details))
      const { container } = render(
        <ProfileEditor guardedProfile={{ ...guarded, guardian }} embedded />,
      )
      expect(screen.getByText(/edição do cadastro exige autorização para organizar/)).toBeTruthy()
      expect(container.querySelector('form') === null).toBe(true)
      expect(calls).toHaveLength(0)
    })

  it('acompanhante autorizado salva o cadastro canônico com as versões da própria guarda', async () => {
    serve((call) =>
      call.method === 'GET'
        ? Response.json(details)
        : Response.json({ requestId: call.body?.requestId, profileId: id, detailsVersion: 5 }),
    )
    const { container } = render(
      <ProfileEditor
        guardedProfile={{
          ...guarded,
          guardian: { ...guarded.guardian, role: 'companion' },
        }}
        embedded
      />,
    )
    await waitFor(() => expect(screen.queryByDisplayValue(details.fullName) !== null).toBe(true))
    fireEvent.change(screen.getByLabelText('Apelido público'), { target: { value: 'Fada Azul' } })
    salvar(container)
    await waitFor(() => expect(destinos).toHaveLength(1))
    expect(calls.find((call) => call.method === 'PATCH')).toMatchObject({
      url: `/api/familia/children/${id}/cadastro`,
      body: {
        expectedDetailsVersion: 4,
        expectedGuardianVersion: 2,
        changes: { publicNickname: 'Fada Azul' },
      },
    })
    expect(calls.some((call) => call.url.startsWith('/api/profiles/'))).toBe(false)
  })

  it('resumo por guarda seguido de resposta legada pede nova navegação, sem abrir o editor antigo', async () => {
    serve(() => Response.json({ kind: 'legacy_profile', profileId: id }))
    const { container } = render(<ProfileEditor guardedProfile={guarded} embedded />)
    await screen.findByText(/vínculo deste perfil mudou/)
    expect(container.querySelector('form') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Arquivar perfil' }) === null).toBe(true)
    expect(calls).toHaveLength(1)
  })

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
    expect(patch?.url).toBe(`/api/familia/children/${id}/cadastro`)
    expect(patch?.body).toEqual({
      requestId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      expectedDetailsVersion: 4,
      expectedGuardianVersion: 2,
      changes: { publicNickname: 'Fada Azul' },
    })
    expect(calls.some((call) => call.url.startsWith('/api/profiles/'))).toBe(false)
    expect(destinos[0]).toBe(`/minha-familia/crianca/${id}?aba=perfil`)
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
    expect(calls.filter((c) => c.method === 'GET' && c.url.endsWith('/cadastro'))).toHaveLength(2)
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
