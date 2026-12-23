import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  StudioMultiplayerRoomRuntimeDecisionSchema,
  type StudioMultiplayerRoomRuntimeRequest,
  StudioMultiplayerRoomRuntimeRequestSchema,
  StudioRuntimeDecisionSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { Elysia } from 'elysia'
import { AuthorizeMultiplayerRoomRuntimeService } from '../../src/application/studio/authorize-multiplayer-room-runtime.service'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { studioMultiplayerRoomRuntimeRoutes } from '../../src/interfaces/http/routes/studio-multiplayer-room-runtime.routes'
import { silentLogger } from '../fakes/in-memory'
import { authoringFixture } from '../fakes/studio-authoring-policy'

// MP-45 (contrato aprovado em 23/12/2026): o jogo Python da sala de quem entra. O BFF atesta o
// jogo da sala (lido pela borda, só por quem tem lugar); o Members autoriza só rodar e pausar,
// sem ator e por no máximo 30 s, como no jogo publicado.

async function setup(status: 'active' | 'retired' | 'revoked' = 'active') {
  const f = await authoringFixture('python', 'classic')
  f.configuration.releases[0]!.status = status
  const service = new AuthorizeMultiplayerRoomRuntimeService(
    await createStudioRuntimePolicy(
      f.configuration,
      createStudioRuntimeHosts(f.configuration.catalog, [
        { runtime: f.project.runtime, origin: 'https://runtime.test' },
      ]),
    ),
    () => 100_000,
  )
  const input: StudioMultiplayerRoomRuntimeRequest = {
    context: { kind: 'multiplayer-room', roomId: crypto.randomUUID(), generation: 2 },
    operation: 'execute',
    subject: studioRuntimeSubject(f.project),
    revision: 'c'.repeat(64),
  }
  return { ...f, input, service }
}

test('a sala de jogo autoriza só rodar e pausar, sem ator, por 30 s, presa à sala e à geração', async () => {
  const f = await setup()
  const result = await f.service.execute(f.input)
  expect(result.actor).toBeNull()
  expect(result.context).toEqual(f.input.context)
  expect(result.revision).toBe(f.input.revision)
  expect(result.subjectSha256).toBe(await sha256Hex(canonicalJson(f.input.subject)))
  expect(result.capabilities.every((c) => c === 'execute' || c === 'pause')).toBe(true)
  expect(result.capabilities.includes('execute')).toBe(true)
  expect(result.blockIds).toEqual([])
  expect(result.expiresAt - result.issuedAt).toBe(30_000)
  // A decisão volta pela união que o Estúdio lê.
  expect(StudioRuntimeDecisionSchema.safeParse(result).success).toBe(true)
})

test('capacidade fora de rodar e pausar, ator, blocos ou validade acima de 30 s são recusados', async () => {
  const f = await setup()
  const result = await f.service.execute(f.input)
  for (const changed of [
    { capabilities: ['execute', 'edit'] },
    { capabilities: ['python-repl'] },
    { actor: { userId: crypto.randomUUID(), accountId: crypto.randomUUID() } },
    { blockIds: ['controls_if'] },
    { operation: 'analyze' },
    { expiresAt: result.issuedAt + 30_001 },
    { expiresAt: result.issuedAt },
    { context: { ...result.context, generation: 0 } },
    { context: { ...result.context, kind: 'public' } },
  ])
    expect(
      StudioMultiplayerRoomRuntimeDecisionSchema.safeParse({ ...result, ...changed }).success,
    ).toBe(false)
  for (const operation of ['analyze', 'python-repl', 'install-dependencies'])
    expect(
      StudioMultiplayerRoomRuntimeRequestSchema.safeParse({ ...f.input, operation }).success,
    ).toBe(false)
})

test('ambiente revogado, desconhecido ou sem política não abre; release aposentada ainda joga', async () => {
  expect(
    (await (await setup('retired')).service.execute((await setup('retired')).input)).releaseStatus,
  ).toBe('retired')
  const revoked = await setup('revoked')
  await expect(revoked.service.execute(revoked.input)).rejects.toThrow('revogado')
  const f = await setup()
  await expect(
    new AuthorizeMultiplayerRoomRuntimeService(undefined).execute(f.input),
  ).rejects.toThrow('não está disponível')
  await expect(
    f.service.execute({
      ...f.input,
      subject: {
        ...f.input.subject,
        runtime: { ...f.input.subject.runtime, releaseId: 'unknown' },
      },
    }),
  ).rejects.toThrow()
})

test('a rota interna exige o token interno e o member-shell, sem identidade nem autoridade do corpo', async () => {
  const f = await setup()
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = response.status
      return response.body
    })
    .use(
      studioMultiplayerRoomRuntimeRoutes({
        service: f.service,
        internalToken: 'internal-test-token',
      }),
    )
  const call = (body: unknown = f.input, headers: Record<string, string> = {}) =>
    app.handle(
      new Request('http://localhost/members/internal/studio/multiplayer-room-runtime', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
  const trusted = { 'x-internal-token': 'internal-test-token', 'x-consumer-id': 'member-shell' }
  const deniedHeaders: Record<string, string>[] = [
    {},
    { 'x-auth-user-id': crypto.randomUUID() },
    { ...trusted, 'x-internal-token': 'errado' },
    { ...trusted, 'x-consumer-id': 'hub' },
  ]
  for (const headers of deniedHeaders)
    expect((await call(f.input, headers)).status).toBe(401)
  const allowed = await call(f.input, trusted)
  expect(allowed.status).toBe(200)
  expect(allowed.headers.get('cache-control')).toBe('private, no-store')
  expect(StudioMultiplayerRoomRuntimeDecisionSchema.parse(await allowed.json()).actor).toBeNull()
  for (const fields of [
    { actor: { userId: crypto.randomUUID() } },
    { capabilities: ['edit'] },
    { operation: 'analyze' },
    { context: { kind: 'multiplayer-room', roomId: 'nao-e-uuid', generation: 1 } },
  ])
    expect((await call({ ...f.input, ...fields }, trusted)).status).toBe(400)
})
