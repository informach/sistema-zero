import { afterEach, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { EditLearnerProfileDetailsCommand } from '@sistemazero/core/family-identity'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { naFaixa } from './support/plataforma'

const navigation = await import('next/navigation'),
  refresh = mock(() => {})
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ refresh, push: () => {}, replace: () => {}, prefetch: () => {} }),
}))
const { MudarNome } = await import('../src/components/kids/espaco/mudar-nome')
const profileId = '11111111-1111-4111-8111-111111111111',
  otherId = '22222222-2222-4222-8222-222222222222'
const initial = {
  profileId,
  detailsVersion: 7,
  authorizationVersion: 3,
  label: 'Fada Azul',
  publicNickname: 'Fada Azul',
  whatsapp: null,
  identityConfirmed: true,
}
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  refresh.mockClear()
})
function fixture(
  options: {
    details?: unknown
    failFirstPatch?: boolean
    conflict?: boolean
    failRead?: boolean
    faixa?: AgeBand
  } = {},
) {
  const commands: EditLearnerProfileDetailsCommand[] = [],
    reads: string[] = []
  let current: unknown = options.details ?? initial
  let readFailure = options.failRead
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      expect(String(input)).toBe('/api/study/profile')
      if (init?.method !== 'PATCH') {
        reads.push(String(input))
        return Response.json(current, { status: readFailure ? 503 : 200 })
      }
      const command: EditLearnerProfileDetailsCommand = JSON.parse(String(init.body))
      commands.push(command)
      if (options.failFirstPatch && commands.length === 1)
        throw new TypeError('conexão perdida depois de salvar')
      if (options.conflict)
        return Response.json(
          { error: { code: 'PROFILE_DETAILS_VERSION_CONFLICT' } },
          { status: 409 },
        )
      return Response.json({
        requestId: command.requestId,
        profileId,
        detailsVersion: command.expectedDetailsVersion + 1,
      })
    },
  })
  render(<MudarNome profileId={profileId} foto={null} voz={false} />, {
    wrapper: naFaixa(options.faixa ?? 'construtor'),
  })
  fireEvent.click(screen.getByRole('button', { name: 'Mudar meu nome' }))
  return {
    commands,
    reads,
    setCurrent: (body: unknown) => {
      current = body
      readFailure = false
    },
  }
}
async function nickname() {
  return await screen.findByLabelText<HTMLInputElement>('Meu apelido')
}
function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
}

const fechou = () => waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
const telefone = () => screen.getByLabelText<HTMLInputElement>('Telefone, se quiser')

test('o apelido novo vai com os espaços juntos, nas versões lidas ao abrir', async () => {
  const f = fixture(),
    input = await nickname()
  expect(input.value).toBe('Fada Azul')
  f.setCurrent({ ...initial, detailsVersion: 99 })
  fireEvent.change(input, { target: { value: ' Raio   Verde ' } })
  save()
  await fechou()
  // Só o que mudou: o telefone não vai junto.
  expect(f.commands[0]).toMatchObject({
    expectedDetailsVersion: 7,
    expectedAuthorizationVersion: 3,
    changes: { publicNickname: 'Raio Verde' },
  })
  expect(Object.keys(f.commands[0]?.changes ?? {})).toEqual(['publicNickname'])
  expect(f.commands[0]?.requestId).toMatch(/^[0-9a-f-]{36}$/)
  expect(f.reads).toHaveLength(1)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('sem mudar nada, guardar só fecha', async () => {
  const f = fixture()
  await nickname()
  save()
  await fechou()
  expect(f.commands).toHaveLength(0)
})

test('resposta perdida repete exatamente o pedido, sem emitir uma mudança nova', async () => {
  const f = fixture({ failFirstPatch: true })
  fireEvent.change(await nickname(), { target: { value: 'Raio Verde' } })
  save()
  await screen.findByText('Não guardou agora. Tente de novo.')
  save()
  await fechou()
  expect(f.commands).toHaveLength(2)
  expect(f.commands[1]).toEqual(f.commands[0])
})

test('se o perfil mudou em outro lugar, só guarda depois de ler os dados de agora', async () => {
  const f = fixture({ conflict: true })
  fireEvent.change(await nickname(), { target: { value: 'Raio Verde' } })
  save()
  const reler = await screen.findByRole('button', { name: 'Tentar de novo' })
  expect(screen.queryByRole('button', { name: 'Guardar' }) === null).toBe(true)
  expect(f.reads).toHaveLength(1)
  f.setCurrent({ ...initial, detailsVersion: 8, publicNickname: 'Estrela Azul' })
  fireEvent.click(reler)
  await waitFor(() =>
    expect(screen.queryByLabelText<HTMLInputElement>('Meu apelido')?.value).toBe('Estrela Azul'),
  )
  fireEvent.change(telefone(), { target: { value: '11999990000' } })
  save()
  await waitFor(() => expect(f.commands).toHaveLength(2))
  expect(f.commands[1]?.expectedDetailsVersion).toBe(8)
  expect(f.commands[1]?.requestId === f.commands[0]?.requestId).toBe(false)
})

test('perfil antigo sem apelido abre o campo vazio e aceita só o telefone', async () => {
  const f = fixture({
    details: { ...initial, publicNickname: null, identityConfirmed: false, label: 'Criador(a)' },
  })
  expect((await nickname()).value).toBe('')
  fireEvent.change(telefone(), { target: { value: '11999990000' } })
  save()
  await fechou()
  expect(f.commands[0]?.changes).toEqual({ whatsapp: '11999990000' })
})

test('o apelido que não serve é explicado antes de sair do aparelho', async () => {
  const f = fixture()
  for (const [valor, motivo] of [
    ['R', 'Escreva pelo menos 2 letras.'],
    ['   ', 'Escreva pelo menos 2 letras.'],
    ['Lia Maria de Souza', 'Use só o apelido, sem o sobrenome.'],
  ] as const) {
    fireEvent.change(await nickname(), { target: { value: valor } })
    save()
    await screen.findByText(motivo)
  }
  expect(f.commands).toHaveLength(0)
})

test('a janela diz quem vê o apelido e que o nome completo fica com o adulto', async () => {
  fixture()
  await nickname()
  expect(screen.queryByLabelText(/nome completo/i) === null).toBe(true)
  expect(screen.getByText(/no Mural, no Clube e no ranking/)).toBeTruthy()
  expect(screen.getByText(/ficam com o adulto responsável por você/)).toBeTruthy()
})

test('até o Explorador a janela só pede o apelido', async () => {
  for (const faixa of ['faisca', 'explorador'] as const) {
    fixture({ faixa })
    await nickname()
    expect(screen.queryByLabelText(/Telefone/) === null).toBe(true)
    cleanup()
  }
})

test('sem a leitura não dá para guardar, e "Tentar de novo" lê outra vez', async () => {
  const f = fixture({ failRead: true })
  await screen.findByText('O seu nome não veio agora.')
  expect(screen.queryByRole('button', { name: 'Guardar' }) === null).toBe(true)
  f.setCurrent(initial)
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect((await nickname()).value).toBe('Fada Azul')
  expect(f.commands).toHaveLength(0)
})

test.each([
  { ...initial, profileId: otherId },
  { ...initial, fullName: 'Privado' },
])('recusa resposta de outro perfil ou dados fora do contrato', async (details) => {
  const f = fixture({ details })
  await screen.findByText('O seu nome não veio agora.')
  expect(screen.queryByLabelText('Meu apelido') === null).toBe(true)
  expect(f.commands).toHaveLength(0)
})

test('a resposta que chega depois da troca de perfil não preenche a janela nova', async () => {
  const pending = Promise.withResolvers<Response>()
  let calls = 0
  globalThis.fetch = new Proxy(originalFetch, {
    async apply() {
      return ++calls === 1
        ? pending.promise
        : Response.json({ ...initial, profileId: otherId, publicNickname: 'Outro Criador' })
    },
  })
  const view = render(<MudarNome profileId={profileId} foto={null} voz={false} />, {
    wrapper: naFaixa('construtor'),
  })
  fireEvent.click(screen.getByRole('button', { name: 'Mudar meu nome' }))
  view.rerender(<MudarNome profileId={otherId} foto={null} voz={false} />)
  expect((await nickname()).value).toBe('Outro Criador')
  pending.resolve(Response.json(initial))
  await pending.promise
  expect(screen.getByLabelText<HTMLInputElement>('Meu apelido').value).toBe('Outro Criador')
})
