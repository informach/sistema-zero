import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { FreeToolAccessReadReceiptSchema } from '@sistemazero/core/creations/free-tool-access'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  STUDIO_SEALED_STORAGE_READER,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMultiplayerRoutes } = await import('../src/routes/multiplayer')

const projectId = '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF'
const roomId = 'a0000000-0000-4000-8000-0000000000aa'
const SOCKET_URL = 'https://api-gateway-staging.example'

function user(role = 'admin'): SessionUser {
  return {
    id: randomUUID(),
    email: '',
    firstName: 'Equipe',
    lastName: '',
    role,
    status: 'active',
    sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
    // A conta adulta da equipe fala por si: o ator da entrega (o transporte canônico) sai daqui.
    regularSessionId: randomUUID(),
  }
}

/** O bilhete como o Members manda (o corpo chega como `unknown` ao BFF, que o confere). */
function ticketFor(owner: SessionUser, overrides: { summary?: Record<string, unknown> } = {}) {
  const nonce = randomUUID()
  const partNonce = randomUUID()
  const hash = 'e'.repeat(64)
  const locator = { userId: owner.id, audience: 'kids' as const, itemId: projectId }
  const ticket = {
    storageKey: studioSealedBlobKey(locator, nonce, 'sealed'),
    revision: 7,
    bytes: 120,
    summary: {
      tool: 'studio',
      itemId: projectId,
      name: 'Coleta',
      kind: 'game',
      revision: 7,
      bytes: 120,
      formatVersion: 3,
      updatedAt: new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    },
    parts: [
      {
        storageKey: studioSealedBlobKey(locator, partNonce, 'sealed', hash),
        hash,
        bytes: 40,
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        nonce: partNonce,
        gzipSha256: 'f'.repeat(64),
      },
    ],
    studioSealReceipt: {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      nonce,
      requirements: { envelopeVersion: 2, projectFormat: 3, materials: 'legacy' },
      gzipSha256: 'a'.repeat(64),
      jsonSha256: 'b'.repeat(64),
      manifestBytes: 120,
    },
    // A baixa com o leitor selado diz a fonte sempre (Members, revisão da 6.4).
    creationSource: 'legacy',
    ...overrides,
  }
  return ticket
}

/** O comando que o BFF manda ao transporte canônico do Members (`/members/internal/free-creations`). */
type CanonicalCommand = {
  actor:
    | { kind: 'adult_account'; accountId: string; sessionId: string; sessionExpiresAt: string }
    | {
        kind: 'learner_profile'
        actor: { userId: string; profileId: string; sessionId: string }
        sessionExpiresAt: string
      }
  input: { tool: string; itemId: string; catalogAudience: string; studioReader?: string }
}

/**
 * A revisão de agora no armazenamento canônico (Virada), como o Members responde à baixa do
 * transporte canônico: a cópia selada imutável (selo, recibo e partes) no endereço do sujeito, com o
 * recibo da leitura da ferramenta de quem pede. O sujeito sai do ator do comando (a conta adulta ou
 * o perfil), como no Members.
 */
function canonicalCopy(
  owner: SessionUser,
  command: CanonicalCommand,
  options: {
    keyOwner?: string
    sealed?: boolean
    revision?: number
    nonce?: string
    /** A cópia no formato antigo (chave numerada, sem selo) no endereço do sujeito. */
    numbered?: boolean
    formatVersion?: number
  } = {},
) {
  const nonce = options.nonce ?? randomUUID()
  const partNonce = options.nonce ?? randomUUID()
  const hash = 'c'.repeat(64)
  const revision = options.revision ?? 9
  const learner = command.actor.kind === 'learner_profile'
  const subjectId = learner ? owner.id : (options.keyOwner ?? owner.id)
  const audience = learner ? ('kids' as const) : ('adult' as const)
  const creator = owner.activeProfile?.accountId
  if (learner && !creator) throw new Error('A sessão do perfil precisa da conta que o criou.')
  const identity =
    learner && creator
      ? { kind: 'learner_profile' as const, profileId: owner.id, creatorAccountSnapshotId: creator }
      : { kind: 'adult_account' as const, accountId: subjectId }
  const locator = { userId: subjectId, audience, itemId: projectId }
  const at = Date.now()
  const summary = {
    tool: 'studio',
    itemId: projectId,
    name: 'Coleta',
    kind: 'game',
    itemUpdatedAt: new Date(at).toISOString(),
    revision,
    formatVersion: options.formatVersion ?? 3,
    bytes: 150,
    thumb: null,
    syncedAt: new Date(at).toISOString(),
  }
  const receiptIdentity = learner
    ? identity
    : { kind: 'adult_account' as const, accountId: owner.id }
  return {
    result: options.numbered
      ? {
          storageKey: canonicalCreationObjectKey(
            identity,
            creationStorageKey(subjectId, 'studio', projectId, revision, audience),
          ),
          revision,
          bytes: 150,
          summary,
          parts: [],
        }
      : {
          storageKey: canonicalCreationObjectKey(
            identity,
            studioSealedBlobKey(locator, nonce, 'sealed'),
          ),
          revision,
          bytes: 150,
          summary,
          parts: [
            {
              storageKey: canonicalCreationObjectKey(
                identity,
                studioSealedBlobKey(locator, partNonce, 'sealed', hash),
              ),
              hash,
              bytes: 50,
              protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
              nonce: partNonce,
              gzipSha256: 'd'.repeat(64),
            },
          ],
          ...(options.sealed === false
            ? {}
            : {
                studioSealReceipt: {
                  protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
                  nonce,
                  requirements: { envelopeVersion: 2, projectFormat: 3, materials: 'legacy' },
                  gzipSha256: '1'.repeat(64),
                  jsonSha256: '2'.repeat(64),
                  manifestBytes: 150,
                },
              }),
        },
    readReceipt: FreeToolAccessReadReceiptSchema.parse({
      purpose: 'free_tool_access_read_v1',
      request: {
        purpose: 'free_tool_access_v1',
        actor: command.actor,
        selection: {
          resource: { kind: 'free_tool', tool: 'studio' },
          catalogAudience: command.input.catalogAudience,
          operation: 'export_own',
        },
      },
      identity: receiptIdentity,
      generationCreatedAt: '2026-01-01T00:00:00.123456Z',
      observationHash: '3'.repeat(64),
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 1500).toISOString(),
    }),
  }
}

function setup(
  options: {
    session?: SessionUser | null
    ticket?: GatewayResponse<unknown>
    socketUrl?: string
    /**
     * A resposta do transporte canônico do Members. Sem ela, o sujeito está no V1 (`legacy`): o
     * canônico recusa pedindo para reabrir pelo V1, como o Members faz fora de `canonical`.
     */
    canonical?: (command: CanonicalCommand) => GatewayResponse<unknown>
  } = {},
) {
  const session = options.session === undefined ? user() : options.session
  const calls: { kind: 'jwt' | 'dual'; path: string; opts: CallOpts }[] = []
  const canonicalCalls: { path: string; body: CanonicalCommand }[] = []
  const presigned: string[] = []
  const ticketReads: string[] = []
  const roomRuntime: unknown[] = []
  const replies = new Map<string, GatewayResponse>()
  const ticket: GatewayResponse<unknown> =
    options.ticket ??
    (session ? { status: 200, body: ticketFor(session) } : { status: 401, body: null })
  const routes = createMultiplayerRoutes({
    session: { audience: 'kids', getSession: async () => session },
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ kind: 'jwt', path, opts })
        return replies.get(path) ?? { status: 201, body: {} }
      },
      // A mesma assinatura do módulo do gateway (`opts` opcional, `T` com padrão).
      gatewayFetchHmac: async <T = unknown>(path: string, opts: CallOpts = {}) => {
        const body = opts.body as CanonicalCommand
        canonicalCalls.push({ path, body })
        const reply: GatewayResponse<unknown> = options.canonical
          ? options.canonical(body)
          : {
              status: 409,
              body: {
                error: { code: 'CREATION_REOPEN_REQUIRED' },
                details: { creationSource: 'legacy' },
              },
            }
        return reply as GatewayResponse<T>
      },
      gatewayFetchDual: async (path, opts) => {
        calls.push({ kind: 'dual', path, opts })
        return (
          replies.get(path) ?? {
            status: 201,
            body: {
              room: { roomId, generation: 1, authorSlot: 1, revision: '7', status: 'reserved' },
            },
          }
        )
      },
    },
    members: {
      getCreationDownload: async (_tool, itemId) => {
        ticketReads.push(itemId)
        return ticket
      },
      authorizeMultiplayerRoomRuntime: async (input) => {
        roomRuntime.push(input)
        return { status: 503, body: null }
      },
    },
    presignGet: async (key) => {
      presigned.push(key)
      return `https://r2.example/bucket/${key}?X-Amz-Signature=x`
    },
    socketUrl: () => (options.socketUrl === undefined ? SOCKET_URL : options.socketUrl),
  })
  return { routes, calls, canonicalCalls, presigned, replies, session, ticketReads, roomRuntime }
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://kids.test/api/multiplayer/salas', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
const ctx = { params: Promise.resolve({ roomId }) }
const KEY = { 'idempotency-key': 'sala-online-000000000001' }
const create = (s: ReturnType<typeof setup>, headers: Record<string, string> = KEY) =>
  s.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, headers))
const V1_MISSING: GatewayResponse<unknown> = {
  status: 404,
  body: { error: { code: 'CREATION_NOT_FOUND' } },
}
const asCanonical = (owner: SessionUser): GatewayResponse<unknown> => ({
  status: 200,
  body: { ...ticketFor(owner), creationSource: 'canonical_subject' },
})
/** A sessão do perfil (Kids): o ator da entrega é o `learner_profile`. */
function learner(role = 'admin'): SessionUser {
  return {
    ...user(role),
    regularSessionId: undefined,
    activeProfile: { accountId: randomUUID() },
    kids: {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    },
  }
}

/**
 * As sessões sem ator da entrega: suporte (leitura e escrita), crachá da escola, suporte na área da
 * criança e a sessão sem o SID regular. Nenhuma alcança a sala online por rota nenhuma.
 */
function sessionsWithoutDeliveryActor(): SessionUser[] {
  const base = user()
  const { regularSessionId: _sid, ...withoutSid } = base
  return [
    // Suporte de leitura e de escrita (a borda só barra a de leitura em POST).
    { ...base, regularSessionId: undefined, act: { sub: randomUUID(), mode: 'readonly' } },
    { ...base, regularSessionId: undefined, act: { sub: randomUUID(), mode: 'write' } },
    // O crachá da escola (sem conta, sem perfil da família).
    {
      ...base,
      regularSessionId: undefined,
      kids: {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
    },
    // O suporte na área da criança (perfil convertido, sempre leitura).
    {
      ...base,
      regularSessionId: undefined,
      act: { sub: randomUUID(), mode: 'readonly' },
      activeProfile: { accountId: randomUUID() },
      kids: { kind: 'support', sessionId: randomUUID() },
    },
    // A sessão sem o SID regular (desktop, token antigo): sem ator da entrega.
    withoutSid,
  ]
}

describe('BFF da sala online (só o projeto salvo de quem pede)', () => {
  test('sem sessão nada passa; sem a trava da equipe (22/12), quem não é da equipe chega à borda', async () => {
    const none = setup({ session: null })
    const responses = [
      await none.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)),
      await none.routes.admission.POST(post({ generation: 1 }), ctx),
      await none.routes.artifact.GET(new Request('https://kids.test/x'), ctx),
      await none.routes.close.POST(post({ generation: 1 }), ctx),
    ]
    expect(responses.map((response) => response.status)).toEqual([401, 401, 401, 401])
    expect(none.calls).toEqual([])
    // Quem pode entrar é a regra do serviço (a política do Members), não o papel no BFF.
    const customer = setup({ session: user('customer') })
    await customer.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(customer.calls.length).toBeGreaterThan(0)
  })

  test('o pedido do navegador escolhe só o projeto; o resto vem do Members e da assinatura', async () => {
    const s = setup()
    for (const body of [
      {},
      { origin: { kind: 'saved-project' } },
      { origin: { kind: 'saved-project', projectId, receipt: {} } },
      { origin: { kind: 'publication', publicationId: randomUUID() } },
      { origin: { kind: 'saved-project', projectId: '../x' } },
    ])
      expect((await s.routes.rooms.POST(post(body, KEY))).status).toBe(400)
    expect(
      (await s.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }))).status,
    ).toBe(400)
    expect(s.calls).toEqual([])
  })

  test('cria pela borda com a prova do BFF: recibo, chaves e endereços assinados, nunca regras', async () => {
    const s = setup()
    const response = await s.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ room: { roomId, generation: 1 } })
    expect(s.calls).toHaveLength(1)
    const [call] = s.calls
    expect(call?.kind).toBe('dual')
    expect(call?.path).toBe('/multiplayer/v1/rooms')
    expect(call?.opts.method).toBe('POST')
    expect(Object.keys(call?.opts.headers ?? {})).toEqual(['idempotency-key'])
    const origin = JSON.parse(JSON.stringify(call?.opts.body)).origin
    expect(Object.keys(origin).sort()).toEqual(
      ['audience', 'kind', 'parts', 'projectId', 'receipt', 'revision', 'source'].sort(),
    )
    expect(origin).toMatchObject({
      kind: 'saved-project',
      projectId,
      revision: 7,
      audience: 'kids',
    })
    expect(s.presigned).toHaveLength(2)
    expect(JSON.stringify(call?.opts.body)).not.toContain('"rules"')
    expect(origin.parts).toHaveLength(1)
  })

  test('cópia sem selo, de outro projeto ou com chave de outra pessoa não vira sala', async () => {
    const owner = user()
    const { studioSealReceipt: _receipt, ...unsealed } = ticketFor(owner)
    // A cópia no formato antigo da nuvem (chave numerada, sem selo): falta salvar de novo.
    const numbered = {
      ...unsealed,
      storageKey: creationStorageKey(owner.id, 'studio', projectId, 7, 'kids'),
      parts: [],
    }
    for (const [ticket, code] of [
      // Chave selada sem o recibo: a cópia não confere (não é "formato antigo").
      [unsealed, 'SAVED_PROJECT_UNREADABLE'],
      [
        ticketFor(owner, { summary: { ...ticketFor(owner).summary, itemId: 'outro' } }),
        'SAVED_PROJECT_UNREADABLE',
      ],
      [ticketFor(user()), 'SAVED_PROJECT_UNREADABLE'],
      [numbered, 'SAVED_PROJECT_UNSEALED'],
    ] as const) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await create(s)
      expect(response.status).toBe(409)
      expect((await response.json()).error.code).toBe(code)
      expect(s.calls).toEqual([])
    }
    // Projeto que não está guardado na conta: a resposta do Members segue.
    const missing = setup({
      session: owner,
      ticket: { status: 404, body: { error: { code: 'NOT_FOUND' } } },
    })
    expect(
      (await missing.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)))
        .status,
    ).toBe(404)
  })

  test('a fonte canônica do sujeito (conta nova) abre a revisão selada de agora, lida pelo transporte canônico', async () => {
    const owner = user()
    const s = setup({
      session: owner,
      // O V1 só avisa a fonte: a cópia V1 está congelada atrás da conta nova e não serve.
      ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'canonical_subject' } },
      canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command) }),
    })
    const response = await s.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(response.status).toBe(201)
    // Uma leitura só, no transporte canônico do sujeito da sessão, com o leitor selado.
    expect(s.canonicalCalls).toHaveLength(1)
    const [read] = s.canonicalCalls
    expect(read?.path).toBe('/members/internal/free-creations/adult/download')
    expect(read?.body.actor).toMatchObject({ kind: 'adult_account', accountId: owner.id })
    expect(read?.body.input).toEqual({
      tool: 'studio',
      itemId: projectId,
      catalogAudience: 'adult',
      studioReader: STUDIO_SEALED_STORAGE_READER,
    })
    // A borda recebe a cópia canônica (chaves do sujeito, recibo e revisão de agora), nunca a V1.
    expect(s.calls).toHaveLength(1)
    const origin = JSON.parse(JSON.stringify(s.calls[0]?.opts.body)).origin
    const prefix = `subject-creations/v1/adult_account/creations/adult/${owner.id}/studio/${projectId}/seals/`
    expect(origin).toMatchObject({
      kind: 'saved-project',
      projectId,
      revision: 9,
      audience: 'adult',
    })
    expect(origin.receipt.jsonSha256).toBe('2'.repeat(64))
    expect(origin.source.storageKey.startsWith(prefix)).toBe(true)
    expect(origin.parts).toHaveLength(1)
    expect(origin.parts[0].storageKey.startsWith(prefix)).toBe(true)
    expect(origin.parts[0].ref).toEqual({
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      hash: 'c'.repeat(64),
      bytes: 50,
      nonce: origin.parts[0].ref.nonce,
      gzipSha256: 'd'.repeat(64),
    })
    expect(s.presigned.every((key) => key.startsWith(prefix))).toBe(true)
    expect(s.presigned).toHaveLength(2)
    expect(JSON.stringify(s.calls[0]?.opts.body)).not.toContain('"rules"')
  })

  test('o projeto que só existe na conta nova (o V1 não o tem) também abre pelo canônico', async () => {
    const owner = user()
    const s = setup({
      session: owner,
      ticket: { status: 404, body: { error: { code: 'CREATION_NOT_FOUND' } } },
      canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command) }),
    })
    const response = await s.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(response.status).toBe(201)
    expect(s.canonicalCalls).toHaveLength(1)
    expect(JSON.parse(JSON.stringify(s.calls[0]?.opts.body)).origin.audience).toBe('adult')
  })

  test('o projeto que não está em lugar nenhum segue 404: o canônico que manda reabrir pelo V1 não inventa nada', async () => {
    const owner = user()
    for (const canonical of [
      {
        status: 409,
        body: {
          error: { code: 'CREATION_REOPEN_REQUIRED' },
          details: { creationSource: 'legacy' },
        },
      },
      { status: 404, body: { error: { code: 'CREATION_NOT_FOUND' } } },
    ]) {
      const s = setup({
        session: owner,
        ticket: { status: 404, body: { error: { code: 'CREATION_NOT_FOUND' } } },
        canonical: () => canonical,
      })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(404)
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
  })

  test('fonte canônica incerta fecha: a volta ao V1, a pausa ou o canônico fora não abrem cópia nenhuma', async () => {
    const owner = user()
    for (const canonical of [
      // A virada voltou atrás entre as duas leituras: a cópia V1 pode não ser a última que ela viu.
      {
        status: 409,
        body: {
          error: { code: 'CREATION_REOPEN_REQUIRED' },
          details: { creationSource: 'legacy' },
        },
      },
      { status: 502, body: null },
      // Resposta fora do contrato (sem o recibo da leitura).
      { status: 200, body: { result: {} } },
    ]) {
      const s = setup({
        session: owner,
        ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'canonical_subject' } },
        canonical: () => canonical,
      })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(503)
      expect((await response.json()).error.code).toBe('SERVICE_UNAVAILABLE')
      expect(response.headers.get('retry-after')).toBeNull()
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
    // O projeto apagado na conta nova: 404, sem abrir a cópia V1 congelada.
    const gone = setup({
      session: owner,
      ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'canonical_subject' } },
      canonical: () => ({ status: 404, body: { error: { code: 'CREATION_NOT_FOUND' } } }),
    })
    const missing = await gone.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(missing.status).toBe(404)
    expect(gone.calls).toEqual([])
  })

  test('a cópia canônica de outra pessoa, ilegível ou sem selo não vira sala, cada uma com o seu código', async () => {
    const owner = user()
    for (const [options, code] of [
      // Chave de outro sujeito: `NativeCreationReferenceError`.
      [{ keyOwner: randomUUID() }, 'SAVED_PROJECT_UNREADABLE'],
      // Chave selada sem recibo e recibo que não bate com o formato: `StudioStorageDownloadError`.
      [{ sealed: false }, 'SAVED_PROJECT_UNREADABLE'],
      [{ formatVersion: 4 }, 'SAVED_PROJECT_UNREADABLE'],
      // O formato antigo da nuvem (chave numerada no endereço do sujeito): falta salvar de novo.
      [{ numbered: true }, 'SAVED_PROJECT_UNSEALED'],
    ] as const) {
      for (const ticket of [asCanonical(owner), V1_MISSING]) {
        const s = setup({
          session: owner,
          ticket,
          canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command, options) }),
        })
        const response = await create(s)
        expect(response.status).toBe(409)
        expect((await response.json()).error.code).toBe(code)
        expect(s.canonicalCalls).toHaveLength(1)
        expect(s.calls).toEqual([])
      }
    }
  })

  test('a pausa da virada no canônico fecha temporária nos dois caminhos: 503 com o código da virada, nunca 404 nem a cópia V1', async () => {
    const owner = user()
    for (const ticket of [V1_MISSING, asCanonical(owner)]) {
      const s = setup({
        session: owner,
        ticket,
        canonical: () => ({
          status: 503,
          body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
          retryAfter: '45',
        }),
      })
      const response = await create(s)
      expect(response.status).toBe(503)
      expect((await response.json()).error.code).toBe('CREATION_SOURCE_MIGRATING')
      expect(response.headers.get('retry-after')).toBe('45')
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
  })

  test('404 no V1 com o canônico fora do ar ou fora do contrato: 503, não o 404 do V1', async () => {
    const owner = user()
    for (const canonical of [
      { status: 502, body: null },
      { status: 500, body: { error: { code: 'INTERNAL' } } },
      { status: 200, body: { result: {} } },
    ]) {
      const s = setup({ session: owner, ticket: V1_MISSING, canonical: () => canonical })
      const response = await create(s)
      expect(response.status).toBe(503)
      expect((await response.json()).error.code).toBe('SERVICE_UNAVAILABLE')
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
  })

  test('o canônico que recusa por um motivo da pessoa segue com o código certo nos dois caminhos, sem virar "fora do ar"', async () => {
    const owner = user()
    for (const [canonical, status, code] of [
      // A cópia não abre neste BFF (leitor antigo): 409, como a baixa V1 repassa.
      [
        { status: 409, body: { error: { code: 'STUDIO_STORAGE_PROTOCOL_REQUIRED' } } },
        409,
        'STUDIO_STORAGE_PROTOCOL_REQUIRED',
      ],
      [{ status: 429, body: { error: { code: 'TOO_MANY_REQUESTS' } } }, 429, 'TOO_MANY_REQUESTS'],
      [{ status: 401, body: { error: { code: 'UNAUTHORIZED' } } }, 401, 'UNAUTHORIZED'],
      [{ status: 403, body: { error: { code: 'ACCESS_DENIED' } } }, 403, 'ACCESS_DENIED'],
      [{ status: 403, body: { error: { code: 'FORBIDDEN' } } }, 403, 'FORBIDDEN'],
      [
        { status: 410, body: { error: { code: 'LEARNER_PROFILE_REMOVED' } } },
        410,
        'LEARNER_PROFILE_REMOVED',
      ],
    ] as const) {
      for (const ticket of [asCanonical(owner), V1_MISSING]) {
        const s = setup({ session: owner, ticket, canonical: () => canonical })
        const response = await create(s)
        expect(response.status).toBe(status)
        expect(await response.json()).toEqual({ error: { code } })
        expect(response.headers.get('retry-after')).toBeNull()
        expect(s.calls).toEqual([])
        expect(s.presigned).toEqual([])
      }
    }
  })

  test('o perfil (Kids) lê pelo transporte do perfil: catálogo e espaço kids, chaves do perfil', async () => {
    const owner = learner()
    for (const ticket of [V1_MISSING, asCanonical(owner)]) {
      const s = setup({
        session: owner,
        ticket,
        canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command) }),
      })
      const response = await create(s)
      expect(response.status).toBe(201)
      expect(s.canonicalCalls).toHaveLength(1)
      const [read] = s.canonicalCalls
      expect(read?.path).toBe('/members/internal/free-creations/learner/download')
      expect(read?.body.actor).toMatchObject({
        kind: 'learner_profile',
        actor: { profileId: owner.id, userId: owner.activeProfile?.accountId },
      })
      expect(read?.body.input).toEqual({
        tool: 'studio',
        itemId: projectId,
        catalogAudience: 'kids',
        studioReader: STUDIO_SEALED_STORAGE_READER,
      })
      const origin = JSON.parse(JSON.stringify(s.calls[0]?.opts.body)).origin
      const prefix = `subject-creations/v1/learner_profile/creations/${owner.id}/studio/${projectId}/seals/`
      expect(origin).toMatchObject({ projectId, revision: 9, audience: 'kids' })
      expect(origin.source.storageKey.startsWith(prefix)).toBe(true)
      expect(s.presigned).toHaveLength(2)
      expect(s.presigned.every((key) => key.startsWith(prefix))).toBe(true)
    }
  })

  test('no canônico, a chave da borda também é a do pedido presa à cópia (revisão e selo)', async () => {
    const owner = user()
    const nonce = randomUUID()
    const keys: string[] = []
    for (const options of [
      { nonce },
      { nonce },
      { nonce, revision: 10 },
      { nonce: randomUUID() },
    ]) {
      const s = setup({
        session: owner,
        ticket: asCanonical(owner),
        canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command, options) }),
      })
      expect((await create(s)).status).toBe(201)
      const key = s.calls[0]?.opts.headers?.['idempotency-key'] ?? ''
      expect(key).toMatch(/^[A-Za-z0-9_-]{16,128}$/)
      keys.push(key)
    }
    expect(keys[0]).toBe(keys[1] as string)
    expect(new Set(keys).size).toBe(3)
    expect(keys).not.toContain(KEY['idempotency-key'])
    // Outra chave do navegador sobre a mesma cópia é outro pedido.
    const other = setup({
      session: owner,
      ticket: asCanonical(owner),
      canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command, { nonce }) }),
    })
    expect((await create(other, { 'idempotency-key': 'sala-online-000000000002' })).status).toBe(
      201,
    )
    expect(other.calls[0]?.opts.headers?.['idempotency-key']).not.toBe(keys[0] as string)
  })

  test('a sessão que não fala por si (suporte, crachá, sem ator) não abre sala por caminho nenhum', async () => {
    const sessions = sessionsWithoutDeliveryActor()
    for (const owner of sessions) {
      for (const ticket of [
        { status: 200, body: ticketFor(owner) },
        { status: 200, body: { ...ticketFor(owner), creationSource: 'migrating' } },
        asCanonical(owner),
        V1_MISSING,
      ]) {
        const s = setup({
          session: owner,
          ticket,
          canonical: (command) => ({ status: 200, body: canonicalCopy(owner, command) }),
        })
        const response = await create(s)
        expect(response.status).toBe(403)
        expect((await response.json()).error.code).toBe('FORBIDDEN')
        expect(s.ticketReads).toEqual([])
        expect(s.canonicalCalls).toEqual([])
        expect(s.presigned).toEqual([])
        expect(s.calls).toEqual([])
      }
    }
  })

  test('a baixa sem a fonte explícita (a leitura do modo falhou no Members) não abre a cópia V1', async () => {
    const owner = user()
    const { creationSource: _source, ...silent } = ticketFor(owner)
    for (const ticket of [silent, { ...ticketFor(owner), creationSource: 'outra' }]) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(503)
      expect((await response.json()).error.code).toBe('SERVICE_UNAVAILABLE')
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
    // Na pausa da virada (`migrating`) a cópia V1 ainda é a última: abre.
    const frozen = setup({
      session: owner,
      ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'migrating' } },
    })
    expect(
      (await frozen.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)))
        .status,
    ).toBe(201)
  })

  test('a chave da borda é a do pedido presa à cópia: repetir reaproveita, outra cópia é outro pedido', async () => {
    const owner = user()
    const first = ticketFor(owner)
    const keys: string[] = []
    for (const ticket of [first, first, { ...ticketFor(owner), revision: 8 }]) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(201)
      const key = s.calls[0]?.opts.headers?.['idempotency-key'] ?? ''
      expect(key).toMatch(/^[A-Za-z0-9_-]{16,128}$/)
      keys.push(key)
    }
    expect(keys[0]).toBe(keys[1] as string)
    expect(keys[2]).not.toBe(keys[0] as string)
    expect(keys[0]).not.toBe(KEY['idempotency-key'])
  })

  test('o corpo é lido com limite: o que passa de 4 KiB para de ser lido e é recusado', async () => {
    let pulled = 0
    const chunk = new TextEncoder().encode(`{"origin":"${'x'.repeat(1010)}`)
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        if (pulled > 1024) controller.close()
        else controller.enqueue(chunk)
      },
    })
    const s = setup()
    const response = await s.routes.rooms.POST(
      new Request('https://kids.test/api/multiplayer/salas', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...KEY },
        body: endless,
      }),
    )
    expect(response.status).toBe(400)
    expect(pulled).toBeLessThan(16)
    expect(s.calls).toEqual([])
  })

  test('a entrada pede o lugar e o bilhete, e devolve o endereço público do socket', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/seats`, {
      status: 201,
      body: { seat: { playerSlot: 2, reservationId: 'r-1', expiresAt: 'x' } },
    })
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/connect`, {
      status: 201,
      body: { seat: { roomId, sessionId: 's' }, upgradeTicket: 'bilhete' },
    })
    const response = await s.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({
      seat: { roomId, sessionId: 's' },
      upgradeTicket: 'bilhete',
      socketUrl: SOCKET_URL,
      generation: 1,
    })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(s.calls.map((call) => [call.kind, call.path, call.opts.body])).toEqual([
      ['jwt', `/multiplayer/v1/rooms/${roomId}/seats`, { generation: 1 }],
      ['jwt', `/multiplayer/v1/rooms/${roomId}/connect`, { generation: 1, reservationId: 'r-1' }],
    ])
  })

  test('depois de uma retomada, a entrada segue na geração nova que o lugar devolveu (6.6)', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/seats`, {
      status: 201,
      body: { seat: { playerSlot: 2, reservationId: 'r-2', expiresAt: 'x', generation: 3 } },
    })
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/connect`, {
      status: 201,
      body: { seat: { roomId, sessionId: 's' }, upgradeTicket: 'bilhete' },
    })
    const response = await s.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(201)
    expect((await response.json()).generation).toBe(3)
    expect(s.calls.map((call) => call.opts.body)).toEqual([
      { generation: 1 },
      { generation: 3, reservationId: 'r-2' },
    ])
  })

  test('lugar recusado pela sala segue com o código; sem o endereço do socket, nada abre', async () => {
    const refused = setup()
    refused.replies.set(`/multiplayer/v1/rooms/${roomId}/seats`, {
      status: 409,
      body: { error: { code: 'PLAYER_LIMIT' } },
    })
    const response = await refused.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'PLAYER_LIMIT' } })
    const unset = setup({ socketUrl: '' })
    expect((await unset.routes.admission.POST(post({ generation: 1 }), ctx)).status).toBe(503)
    expect(unset.calls).toEqual([])
    for (const body of [{}, { generation: 0 }, { generation: 1, extra: true }])
      expect((await setup().routes.admission.POST(post(body), ctx)).status).toBe(400)
    const badRoom = { params: Promise.resolve({ roomId: '../x' }) }
    expect((await setup().routes.admission.POST(post({ generation: 1 }), badRoom)).status).toBe(400)
  })

  test('o jogo da sala e o encerramento passam pela borda com a identidade de quem pede', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/artifact`, {
      status: 200,
      body: { project: { id: projectId }, rules: {}, declarationRules: {} },
    })
    const artifact = await s.routes.artifact.GET(new Request('https://kids.test/x'), ctx)
    expect(artifact.status).toBe(200)
    expect(artifact.headers.get('cache-control')).toBe('private, no-store')
    const closed = await s.routes.close.POST(post({ generation: 1 }), ctx)
    expect(closed.status).toBe(201)
    expect(s.calls.map((call) => [call.kind, call.path, call.opts.method])).toEqual([
      ['jwt', `/multiplayer/v1/rooms/${roomId}/artifact`, 'GET'],
      ['jwt', `/multiplayer/v1/rooms/${roomId}/close`, 'POST'],
    ])
  })

  const roomRoutes = {
    entrar: (s: ReturnType<typeof setup>) => s.routes.admission.POST(post({ generation: 1 }), ctx),
    'ver o jogo': (s: ReturnType<typeof setup>) =>
      s.routes.artifact.GET(new Request('https://kids.test/x'), ctx),
    encerrar: (s: ReturnType<typeof setup>) => s.routes.close.POST(post({ generation: 1 }), ctx),
  }
  const SESSION_KINDS = [
    'suporte de leitura',
    'suporte de escrita',
    'crachá da escola',
    'suporte na área da criança',
    'sessão sem o SID regular',
  ]
  for (const [routeName, call] of Object.entries(roomRoutes))
    test.each(
      SESSION_KINDS.map((kind, index) => [kind, index] as const),
    )(`${routeName}: a sessão sem ator da entrega (%s) recebe 403 sem chamar a borda`, async (_kind, index) => {
      const s = setup({ session: sessionsWithoutDeliveryActor()[index] ?? null })
      const response = await call(s)
      expect(response.status).toBe(403)
      expect((await response.json()).error.code).toBe('FORBIDDEN')
      expect(s.calls).toEqual([])
    })
})

describe('BFF dos convites (Etapa 5.3a)', () => {
  const requestId = 'b0000000-0000-4000-8000-0000000000bb'
  const code = 'A'.repeat(43)
  const body = (value: unknown) =>
    new Request('https://kids.test/api/multiplayer/convites', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(value),
    })
  const decision = (verb: string, room = roomId, request = requestId) => ({
    params: Promise.resolve({ roomId: room, requestId: request, decision: verb }),
  })

  test('cada rota segue para a rota certa da borda, pela sessão da pessoa', async () => {
    const s = setup()
    await s.routes.invitation.POST(post({}), ctx)
    await s.routes.pendingAdmissions.GET(post({}), ctx)
    await s.routes.decideAdmission.POST(post({}), decision('aprovar'))
    await s.routes.decideAdmission.POST(post({}), decision('recusar'))
    await s.routes.resolveInvitation.POST(body({ code }))
    await s.routes.requestAdmission.POST(body({ code }))
    await s.routes.admissionStatus.GET(post({}), {
      params: Promise.resolve({ requestId }),
    })
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path])).toEqual([
      ['jwt', 'POST', `/multiplayer/v1/rooms/${roomId}/invitations`],
      ['jwt', 'GET', `/multiplayer/v1/rooms/${roomId}/admissions`],
      ['jwt', 'POST', `/multiplayer/v1/rooms/${roomId}/admissions/${requestId}/approve`],
      ['jwt', 'POST', `/multiplayer/v1/rooms/${roomId}/admissions/${requestId}/deny`],
      ['jwt', 'POST', '/multiplayer/v1/invitations/resolve'],
      ['jwt', 'POST', '/multiplayer/v1/invitations/request'],
      ['jwt', 'GET', `/multiplayer/v1/admissions/${requestId}`],
    ])
    expect(s.calls[4]?.opts.body).toEqual({ code })
  })

  test('verbo, id ou código inválidos não chegam à borda', async () => {
    const s = setup()
    for (const verb of ['approve', 'Aprovar', 'deny', ''])
      expect((await s.routes.decideAdmission.POST(post({}), decision(verb))).status).toBe(400)
    expect((await s.routes.decideAdmission.POST(post({}), decision('aprovar', 'x'))).status).toBe(
      400,
    )
    for (const value of [{ code: 'curto' }, { code, extra: 1 }, {}])
      expect((await s.routes.requestAdmission.POST(body(value))).status).toBe(404)
    expect(s.calls).toEqual([])
  })

  test('sem a trava da equipe (22/12), quem não é da equipe chega à borda', async () => {
    const s = setup({ session: user('customer') })
    await s.routes.invitation.POST(post({}), ctx)
    await s.routes.requestAdmission.POST(body({ code }))
    expect(s.calls.length).toBe(2)
  })
})

describe('BFF da sala (MP-63): como a sala acabou', () => {
  test('segue para a borda pela sessão de quem pede, só por GET da sala; id inválido e sem sessão não chegam', async () => {
    const s = setup()
    await s.routes.outcome.GET(post({}), ctx)
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path, call.opts.body])).toEqual(
      [['jwt', 'GET', `/multiplayer/v1/rooms/${roomId}/outcome`, undefined]],
    )
    const bad = setup()
    expect(
      (await bad.routes.outcome.GET(post({}), { params: Promise.resolve({ roomId: 'x' }) })).status,
    ).toBe(400)
    expect(bad.calls).toEqual([])
    const anonymous = setup({ session: null })
    expect((await anonymous.routes.outcome.GET(post({}), ctx)).status).toBe(401)
    expect(anonymous.calls).toEqual([])
  })
})

describe('BFF da criança chamada (MP-45): cancelar o pedido e ver os lugares', () => {
  const requestId = 'b0000000-0000-4000-8000-0000000000bb'
  test('cancelar e os lugares seguem para a borda pela sessão de quem pede, sem corpo', async () => {
    const s = setup()
    const cancelled = await s.routes.cancelAdmission.POST(post({ profileId: 'outro' }), {
      params: Promise.resolve({ requestId }),
    })
    expect(cancelled.status < 400).toBe(true)
    await s.routes.roster.GET(post({}), ctx)
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path, call.opts.body])).toEqual(
      [
        ['jwt', 'POST', `/multiplayer/v1/admissions/${requestId}/cancel`, {}],
        ['jwt', 'GET', `/multiplayer/v1/rooms/${roomId}/roster`, undefined],
      ],
    )
  })
  test('id inválido não chega à borda; sem sessão, 401', async () => {
    const s = setup()
    expect(
      (
        await s.routes.cancelAdmission.POST(post({}), {
          params: Promise.resolve({ requestId: 'x' }),
        })
      ).status,
    ).toBe(400)
    expect(
      (await s.routes.roster.GET(post({}), { params: Promise.resolve({ roomId: 'x' }) })).status,
    ).toBe(400)
    expect(s.calls).toEqual([])
    const anonymous = setup({ session: null })
    expect(
      (
        await anonymous.routes.cancelAdmission.POST(post({}), {
          params: Promise.resolve({ requestId }),
        })
      ).status,
    ).toBe(401)
    expect(anonymous.calls).toEqual([])
  })
})

describe('BFF do ambiente Python da sala (MP-45)', () => {
  test('lê o jogo da sala pela borda com a sessão de quem pede e recusa quem não tem lugar', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/artifact`, {
      status: 403,
      body: { error: { code: 'SPACE_FORBIDDEN' } },
    })
    const response = await s.routes.roomPython.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: { code: 'SPACE_FORBIDDEN' } })
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path])).toEqual([
      ['jwt', 'GET', `/multiplayer/v1/rooms/${roomId}/artifact`],
    ])
    expect(s.roomRuntime).toEqual([])
  })
  test('geração de outra sala é recusada antes do Members; pedido sem geração nem chega à borda', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/artifact`, {
      status: 200,
      body: { project: {}, rules: {}, declarationRules: {}, generation: 4 },
    })
    expect((await s.routes.roomPython.POST(post({ generation: 3 }), ctx)).status).toBe(409)
    expect(s.roomRuntime).toEqual([])
    const before = s.calls.length
    for (const body of [{}, { generation: 0 }, { generation: 1, roomId }])
      expect((await s.routes.roomPython.POST(post(body), ctx)).status).toBe(400)
    expect(s.calls.length).toBe(before)
    const anonymous = setup({ session: null })
    expect((await anonymous.routes.roomPython.POST(post({ generation: 1 }), ctx)).status).toBe(401)
  })
})

describe('BFF da expulsão (Etapa 5.3c)', () => {
  const profileId = 'c0000000-0000-4000-8000-0000000000cc'
  const kickCtx = (room = roomId, person = profileId) => ({
    params: Promise.resolve({ roomId: room, profileId: person }),
  })
  test('segue para a borda com a sala e a pessoa; id inválido não chega', async () => {
    const s = setup()
    await s.routes.kickParticipant.POST(post({}), kickCtx())
    expect((await s.routes.kickParticipant.POST(post({}), kickCtx(roomId, 'x'))).status).toBe(400)
    expect(s.calls.map((call) => [call.opts.method, call.path])).toEqual([
      ['POST', `/multiplayer/v1/rooms/${roomId}/participants/${profileId}/kick`],
    ])
  })
})

describe('BFF da denúncia (Etapa 5.3c)', () => {
  test('só o motivo pronto segue para a borda; texto livre não chega', async () => {
    const s = setup()
    await s.routes.reportRoom.POST(post({ reason: 'unexpected-player' }), ctx)
    for (const body of [{ reason: 'xingou' }, { reason: 'other', text: 'detalhe' }, {}])
      expect((await s.routes.reportRoom.POST(post(body), ctx)).status).toBe(400)
    expect(s.calls.map((call) => [call.opts.method, call.path, call.opts.body])).toEqual([
      ['POST', `/multiplayer/v1/rooms/${roomId}/reports`, { reason: 'unexpected-player' }],
    ])
  })
})

describe('BFF do responsável da criança de outra família (Etapa 5.3b)', () => {
  const child = 'd0000000-0000-4000-8000-0000000000dd'
  const requestId = 'b0000000-0000-4000-8000-0000000000bb'
  const linkId = 'e0000000-0000-4000-8000-0000000000ee'
  const childCtx = (id = child) => ({ params: Promise.resolve({ id }) })
  const decision = (verb: string, request = requestId) => ({
    params: Promise.resolve({ requestId: request, decision: verb }),
  })
  const linkCtx = (id = linkId) => ({ params: Promise.resolve({ linkId: id }) })
  /** O pedido do documento da Família, que prova a mesma sessão (`x-sz-session`). */
  const write = (session: SessionUser, body: unknown = {}, sid = session.regularSessionId) =>
    new Request('https://familia.test/api/multiplayer/responsavel', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(sid ? { 'x-sz-session': sid } : {}) },
      body: JSON.stringify(body),
    })

  test('cada rota segue para a borda certa, pela sessão adulta própria', async () => {
    const s = setup()
    const me = s.session as SessionUser
    await s.routes.guardianAdmissions.GET(post({}), childCtx())
    await s.routes.guardianTrustedLinks.GET(post({}), childCtx())
    await s.routes.guardianDecideAdmission.POST(write(me, { trust: true }), decision('aprovar'))
    await s.routes.guardianDecideAdmission.POST(write(me), decision('recusar'))
    await s.routes.guardianRevokeTrustedLink.POST(write(me), linkCtx())
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path, call.opts.body])).toEqual(
      [
        ['jwt', 'GET', `/multiplayer/v1/guardian/children/${child}/admissions`, undefined],
        ['jwt', 'GET', `/multiplayer/v1/guardian/children/${child}/trusted-links`, undefined],
        [
          'jwt',
          'POST',
          `/multiplayer/v1/guardian/admissions/${requestId}/approve`,
          { trust: true },
        ],
        ['jwt', 'POST', `/multiplayer/v1/guardian/admissions/${requestId}/deny`, {}],
        ['jwt', 'POST', `/multiplayer/v1/guardian/trusted-links/${linkId}/revoke`, {}],
      ],
    )
  })

  test('identidade no corpo, verbo ou id inválidos e outra sessão no documento não chegam', async () => {
    const s = setup()
    const me = s.session as SessionUser
    for (const body of [{ trust: 'sim' }, { profileId: child }, { guardianAccountId: me.id }])
      expect(
        (await s.routes.guardianDecideAdmission.POST(write(me, body), decision('aprovar'))).status,
      ).toBe(400)
    for (const verb of ['approve', 'Aprovar', 'confiar'])
      expect((await s.routes.guardianDecideAdmission.POST(write(me), decision(verb))).status).toBe(
        400,
      )
    expect((await s.routes.guardianAdmissions.GET(post({}), childCtx('x'))).status).toBe(400)
    expect((await s.routes.guardianRevokeTrustedLink.POST(write(me), linkCtx('x'))).status).toBe(
      400,
    )
    // O documento de outra aba (outra sessão) não decide nem desfaz nada.
    const stale = write(me, {}, randomUUID())
    expect((await s.routes.guardianDecideAdmission.POST(stale, decision('aprovar'))).status).toBe(
      409,
    )
    expect(
      (await s.routes.guardianRevokeTrustedLink.POST(write(me, {}, randomUUID()), linkCtx()))
        .status,
    ).toBe(409)
    expect(s.calls).toEqual([])
  })

  test('a criança, o suporte e a sessão sem o SID regular não decidem pela criança', async () => {
    for (const session of [learner(), ...sessionsWithoutDeliveryActor()]) {
      const s = setup({ session })
      expect((await s.routes.guardianAdmissions.GET(post({}), childCtx())).status).toBe(403)
      expect(
        (await s.routes.guardianDecideAdmission.POST(write(session), decision('aprovar'))).status,
      ).toBe(403)
      expect(s.calls).toEqual([])
    }
  })

  test('sem a trava da equipe (22/12), o responsável que não é da equipe chega à borda', async () => {
    const s = setup({ session: user('customer') })
    const me = s.session as SessionUser
    await s.routes.guardianAdmissions.GET(post({}), childCtx())
    await s.routes.guardianRevokeTrustedLink.POST(write(me), linkCtx())
    expect(s.calls.length).toBe(2)
  })
})

describe('BFF dos convidados gratuitos do responsável (Etapa 5.4)', () => {
  const guestId = 'f0000000-0000-4000-8000-0000000000ff'
  const guestCtx = (id = guestId) => ({ params: Promise.resolve({ guestId: id }) })
  const nickname = { animal: 'raposa', color: 'roxo', number: 14 }
  /** O pedido do documento da Família, que prova a mesma sessão (`x-sz-session`). */
  const write = (
    session: SessionUser,
    body: unknown = {},
    sid = session.regularSessionId,
    method = 'POST',
  ) =>
    new Request('https://familia.test/api/multiplayer/responsavel/convidados', {
      method,
      headers: { 'content-type': 'application/json', ...(sid ? { 'x-sz-session': sid } : {}) },
      ...(method === 'DELETE' ? {} : { body: JSON.stringify(body) }),
    })

  test('listar, criar, apagar e gerar o código seguem para o Auth pela sessão adulta própria', async () => {
    const s = setup()
    const me = s.session as SessionUser
    await s.routes.guests.GET()
    await s.routes.guests.POST(write(me, { nickname }))
    await s.routes.guest.DELETE(write(me, {}, me.regularSessionId, 'DELETE'), guestCtx())
    await s.routes.guestCode.POST(write(me), guestCtx())
    expect(s.calls.map((call) => [call.kind, call.opts.method, call.path, call.opts.body])).toEqual(
      [
        ['jwt', 'GET', '/auth/family/guests', undefined],
        ['jwt', 'POST', '/auth/family/guests', { nickname }],
        ['jwt', 'DELETE', `/auth/family/guests/${guestId}`, undefined],
        ['jwt', 'POST', `/auth/family/guests/${guestId}/code`, {}],
      ],
    )
  })

  test('apelido fora da forma, nome real, id inválido e outra sessão no documento não chegam', async () => {
    const s = setup()
    const me = s.session as SessionUser
    for (const body of [
      { nickname: { ...nickname, number: 100 } },
      { nickname: { ...nickname, animal: 'dragao' } },
      { nickname: 'Raposa Roxa 14' },
      { nickname, name: 'Ana Souza' },
      { nickname, birthDate: '2018-01-01' },
    ])
      expect((await s.routes.guests.POST(write(me, body))).status).toBe(400)
    expect((await s.routes.guestCode.POST(write(me), guestCtx('x'))).status).toBe(400)
    expect(
      (await s.routes.guest.DELETE(write(me, {}, me.regularSessionId, 'DELETE'), guestCtx('x')))
        .status,
    ).toBe(400)
    // O documento de outra aba (outra sessão) não cria, não apaga nem gera código.
    expect((await s.routes.guests.POST(write(me, { nickname }, randomUUID()))).status).toBe(409)
    expect((await s.routes.guestCode.POST(write(me, {}, randomUUID()), guestCtx())).status).toBe(
      409,
    )
    expect(
      (await s.routes.guest.DELETE(write(me, {}, randomUUID(), 'DELETE'), guestCtx())).status,
    ).toBe(409)
    expect(s.calls).toEqual([])
  })

  test('a criança, o suporte e a sessão sem o SID regular não gerem convidados', async () => {
    for (const session of [learner(), ...sessionsWithoutDeliveryActor()]) {
      const s = setup({ session })
      expect((await s.routes.guests.GET()).status).toBe(403)
      expect((await s.routes.guests.POST(write(session, { nickname }))).status).toBe(403)
      expect((await s.routes.guestCode.POST(write(session), guestCtx())).status).toBe(403)
      expect(s.calls).toEqual([])
    }
  })

  test('sem a trava da equipe (22/12), o responsável que não é da equipe chega à borda', async () => {
    const s = setup({ session: user('customer') })
    const me = s.session as SessionUser
    await s.routes.guests.GET()
    await s.routes.guestCode.POST(write(me), guestCtx())
    expect(s.calls.length).toBe(2)
  })
})
