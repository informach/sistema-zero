import { afterEach, describe, expect, it, mock } from 'bun:test'
import { EditLearnerProfileDetailsCommandSchema } from '@sistemazero/core/family-identity'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ProfileView } from '../src/lib/types'

/**
 * Meu perfil (24/11/2026): a criança muda o PRÓPRIO apelido. O nome completo e o nascimento
 * seguem com o responsável. O apelido só vai ao servidor quando mudou e com os espaços juntos.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: espalhar o módulo atual (receita do
 * `quarto-foco.test.tsx`) para nenhum outro arquivo perder export.
 */
const nav = await import('next/navigation')
const refresh = mock(() => {})
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({ refresh, push: () => {}, replace: () => {}, prefetch: () => {} }),
}))
const { ProfileClient } = await import('../src/app/(app)/perfil/profile-client')

const ID = '11111111-1111-4111-8111-111111111111'
function perfil(extra: Partial<ProfileView> = {}): ProfileView {
  return {
    id: ID,
    name: 'Fada Azul',
    publicNickname: 'Fada Azul',
    avatarUrl: null,
    whatsapp: null,
    birthDate: null,
    publicProfileEnabled: false,
    sortOrder: 0,
    identityConfirmed: true,
    ...extra,
  }
}

const fetchOriginal = globalThis.fetch
let bodies: unknown[] = []
function stubFetch(profile: ProfileView) {
  bodies = []
  globalThis.fetch = new Proxy(fetchOriginal, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof fetchOriginal>) {
      expect(String(input)).toBe('/api/study/profile')
      if (init?.method !== 'PATCH')
        return Response.json({
          profileId: ID,
          detailsVersion: 7,
          authorizationVersion: 3,
          label: profile.name,
          publicNickname: profile.publicNickname ?? null,
          whatsapp: profile.whatsapp,
          identityConfirmed: profile.identityConfirmed,
        })
      const command = EditLearnerProfileDetailsCommandSchema.parse(JSON.parse(String(init.body)))
      expect(command.expectedDetailsVersion).toBe(7)
      expect(command.expectedAuthorizationVersion).toBe(3)
      bodies.push(command.changes)
      return Response.json({ requestId: command.requestId, profileId: ID, detailsVersion: 8 })
    },
  })
}

async function abrir(profile = perfil()) {
  stubFetch(profile)
  render(
    <ProfileClient
      profile={profile}
      ranking={null}
      level={null}
      levelHint={null}
      avatarPhotoUrl={null}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
  return await screen.findByLabelText<HTMLInputElement>('Apelido')
}

function salvar() {
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
}

afterEach(() => {
  cleanup()
  globalThis.fetch = fetchOriginal
  refresh.mockClear()
})

describe('Meu perfil: a criança edita o próprio apelido', () => {
  it('o campo nasce com o apelido e manda o novo, com os espaços juntos', async () => {
    const campo = await abrir()
    expect(campo.value).toBe('Fada Azul')
    fireEvent.change(campo, { target: { value: '  Raio   Verde ' } })
    salvar()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({ whatsapp: null, publicNickname: 'Raio Verde' })
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('sem mudar o apelido, só o telefone vai ao servidor', async () => {
    await abrir()
    fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '11999990000' } })
    salvar()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({ whatsapp: '11999990000' })
  })

  it('apelido curto demais não sai do aparelho e diz o porquê', async () => {
    const campo = await abrir()
    fireEvent.change(campo, { target: { value: 'R' } })
    salvar()
    expect(await screen.findByText('O apelido precisa de ao menos 2 letras')).toBeTruthy()
    expect(bodies).toHaveLength(0)
  })

  it('perfil antigo sem apelido abre o campo vazio, nunca com o genérico', async () => {
    const campo = await abrir(
      perfil({ name: 'Criador(a)', publicNickname: null, identityConfirmed: false }),
    )
    expect(campo.value).toBe('')
  })

  it('perfil antigo sem apelido pode atualizar somente o telefone', async () => {
    await abrir(perfil({ name: 'Criador(a)', publicNickname: null, identityConfirmed: false }))
    fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '11999990000' } })
    salvar()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({ whatsapp: '11999990000' })
  })

  it('apagar o apelido já existente continua sendo uma mudança inválida', async () => {
    const field = await abrir()
    fireEvent.change(field, { target: { value: '   ' } })
    salvar()
    expect(await screen.findByText('O apelido precisa de ao menos 2 letras')).toBeTruthy()
    expect(bodies).toHaveLength(0)
  })

  it('o nome completo continua com o responsável e o campo explica quem vê o apelido', async () => {
    await abrir()
    expect(screen.queryByLabelText(/nome completo/i)).toBeNull()
    expect(screen.getByText(/ficam com o seu responsável, na área dos pais/)).toBeTruthy()
    expect(screen.getByText(/Mural, no Clube e no ranking/)).toBeTruthy()
  })
})

describe('Meu perfil: o ranking desligado pelos pais (lote 12)', () => {
  const montar = (rankingOff: 'not-in-plan' | 'hidden-by-parent' | null) =>
    render(
      <ProfileClient
        profile={perfil()}
        ranking={null}
        rankingOff={rankingOff}
        level={null}
        levelHint={null}
        avatarPhotoUrl={null}
      />,
    )

  it('sem posição por causa da chave: recado neutro, sem o convite a praticar', () => {
    montar('hidden-by-parent')
    expect(screen.getByText('O ranking está desligado para você agora')).toBeTruthy()
    expect(screen.queryByText('Continue praticando para entrar no ranking!') === null).toBe(true)
  })

  it('sem posição por falta de XP: o convite de sempre', () => {
    montar(null)
    expect(screen.getByText('Continue praticando para entrar no ranking!')).toBeTruthy()
  })

  it('fora do acesso da conta (só a instituição ou o código): o recado do /ranking, sem promessa', () => {
    montar('not-in-plan')
    expect(screen.getByText('O ranking geral não faz parte deste espaço')).toBeTruthy()
    expect(screen.queryByText('Continue praticando para entrar no ranking!') === null).toBe(true)
    const texto = document.body.textContent ?? ''
    expect(/plano|assin|compr|R\$|pagar|oferta/i.test(texto)).toBe(false)
  })
})
