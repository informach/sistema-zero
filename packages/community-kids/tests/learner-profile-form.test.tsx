import { afterEach, expect, mock, test } from 'bun:test'
import type { EditLearnerProfileDetailsCommand } from '@sistemazero/core/family-identity'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const navigation = await import('next/navigation'),
  refresh = mock(() => {})
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ refresh, push: () => {}, replace: () => {}, prefetch: () => {} }),
}))
const { LearnerProfileForm } = await import('../src/app/(app)/perfil/learner-profile-form')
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
  } = {},
) {
  const commands: EditLearnerProfileDetailsCommand[] = [],
    reads: string[] = [],
    done = mock(() => {})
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
  const mounted = render(<LearnerProfileForm profileId={profileId} onDone={done} />)
  return {
    commands,
    reads,
    done,
    mounted,
    setCurrent: (body: unknown) => {
      current = body
      readFailure = false
    },
  }
}
async function nickname() {
  return await screen.findByLabelText<HTMLInputElement>('Apelido')
}
function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
}

test('carrega snapshot real e salva apelido com as versões originais, sem nova leitura para sobrescrever', async () => {
  const f = fixture(),
    input = await nickname()
  expect(input.value).toBe('Fada Azul')
  f.setCurrent({ ...initial, detailsVersion: 99 })
  fireEvent.change(input, { target: { value: ' Raio   Verde ' } })
  save()
  await waitFor(() => expect(f.done).toHaveBeenCalledTimes(1))
  expect(f.commands[0]).toMatchObject({
    expectedDetailsVersion: 7,
    expectedAuthorizationVersion: 3,
    changes: { publicNickname: 'Raio Verde', whatsapp: null },
  })
  expect(f.commands[0]?.requestId).toMatch(/^[0-9a-f-]{36}$/)
  expect(f.reads).toHaveLength(1)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('resposta perdida repete exatamente o pedido e o nonce, sem emitir nova alteração', async () => {
  const f = fixture({ failFirstPatch: true })
  fireEvent.change(await nickname(), { target: { value: 'Raio Verde' } })
  save()
  await screen.findByText('Não foi possível confirmar a alteração. Tente salvar novamente.')
  expect(f.done).not.toHaveBeenCalled()
  save()
  await waitFor(() => expect(f.done).toHaveBeenCalledTimes(1))
  expect(f.commands).toHaveLength(2)
  expect(f.commands[1]).toEqual(f.commands[0])
})

test('conflito bloqueia sobrescrita e só aceita versão nova após carregar e conferir os dados atuais', async () => {
  const f = fixture({ conflict: true })
  fireEvent.change(await nickname(), { target: { value: 'Raio Verde' } })
  save()
  const reload = await screen.findByRole('button', { name: 'Carregar dados atuais' })
  expect(screen.queryByRole('button', { name: 'Salvar' }) === null).toBe(true)
  expect((await nickname()).disabled).toBe(true)
  expect(f.reads).toHaveLength(1)
  f.setCurrent({ ...initial, detailsVersion: 8, publicNickname: 'Estrela Azul' })
  fireEvent.click(reload)
  await waitFor(() =>
    expect(screen.getByLabelText<HTMLInputElement>('Apelido').value).toBe('Estrela Azul'),
  )
  fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '11999990000' } })
  save()
  await waitFor(() => expect(f.commands).toHaveLength(2))
  expect(f.commands[1]?.expectedDetailsVersion).toBe(8)
  expect(f.commands[1]?.requestId === f.commands[0]?.requestId).toBe(false)
})

test('perfil legado sem apelido conserva campo vazio e permite alterar apenas telefone', async () => {
  const f = fixture({
    details: { ...initial, publicNickname: null, identityConfirmed: false, label: 'Criador(a)' },
  })
  expect((await nickname()).value).toBe('')
  fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '11999990000' } })
  save()
  await waitFor(() => expect(f.done).toHaveBeenCalledTimes(1))
  expect(f.commands[0]?.changes).toEqual({ whatsapp: '11999990000' })
})

test('apelido inválido é explicado antes do transporte e nunca há campos parentais', async () => {
  const f = fixture()
  fireEvent.change(await nickname(), { target: { value: 'R' } })
  save()
  await screen.findByText('O apelido precisa de ao menos 2 letras')
  expect(f.commands).toHaveLength(0)
  expect(screen.queryByLabelText(/nome completo/i) === null).toBe(true)
  expect(screen.getByText(/ficam com o seu responsável/)).toBeTruthy()
})

test('erro de leitura oferece retomada e não permite salvar com versão inventada', async () => {
  const f = fixture({ failRead: true })
  const retry = await screen.findByRole('button', { name: 'Tentar novamente' })
  expect(screen.queryByRole('button', { name: 'Salvar' }) === null).toBe(true)
  f.setCurrent(initial)
  fireEvent.click(retry)
  expect((await nickname()).value).toBe('Fada Azul')
  expect(f.commands).toHaveLength(0)
})

test.each([
  { ...initial, profileId: otherId },
  { ...initial, fullName: 'Privado' },
])('recusa resposta de outro perfil ou dados fora do contrato', async (details) => {
  const f = fixture({ details })
  await screen.findByText('Não foi possível abrir seu perfil agora.')
  expect(screen.queryByLabelText('Apelido') === null).toBe(true)
  expect(f.commands).toHaveLength(0)
})

test('resposta obsoleta depois da troca de perfil não preenche o formulário novo', async () => {
  const pending = Promise.withResolvers<Response>()
  let calls = 0
  globalThis.fetch = new Proxy(originalFetch, {
    async apply() {
      return ++calls === 1
        ? pending.promise
        : Response.json({
            ...initial,
            profileId: otherId,
            publicNickname: 'Outro Criador',
          })
    },
  })
  const mounted = render(<LearnerProfileForm profileId={profileId} onDone={() => {}} />)
  mounted.rerender(<LearnerProfileForm profileId={otherId} onDone={() => {}} />)
  expect((await nickname()).value).toBe('Outro Criador')
  pending.resolve(Response.json(initial))
  await pending.promise
  expect(screen.getByLabelText<HTMLInputElement>('Apelido').value).toBe('Outro Criador')
})
