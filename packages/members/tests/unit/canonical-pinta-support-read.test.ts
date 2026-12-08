/**
 * Virada, lote V7a: a leitura de suporte do grafo canônico do Pinta, como no V1. A marca
 * `support: true` só vale nas leituras (o inventário, o item e o estado da unidade) e vai ao leitor
 * só de leitura; toda escrita com a marca recusa antes de chamar o serviço.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CreationSourceMode } from '../../src/domain/ports/creation-source-mode.port'
import {
  type CanonicalPintaCausalRoutesDeps,
  canonicalPintaCausalRoutes,
} from '../../src/interfaces/http/routes/canonical-pinta-causal.routes'
import { buildApp } from '../helpers'
import { nativeFreeActors } from '../support/native-free-creations-transport-fixture'

const TOKEN = 'support-read-test-token'
function post(app: { handle(request: Request): Promise<Response> }, path: string, body: unknown) {
  return app.handle(
    new Request(`http://members/members/internal/free-creations/learner/pinta/${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-consumer-id': 'member-shell',
      },
      body: JSON.stringify(body),
    }),
  )
}

function fixture(mode: CreationSourceMode, withSupport = true) {
  const calls: string[] = []
  const stub =
    (prefix: string, name: string) =>
    async (..._args: unknown[]) => {
      calls.push(`${prefix}:${name}`)
      return { result: { name }, readReceipt: null }
    }
  const names = [
    'page',
    'archivePage',
    'galleryPage',
    'item',
    'archiveItem',
    'galleryItem',
    'backfillTicket',
    'backfillAttest',
    'reserve',
    'status',
    'member',
    'attest',
    'abort',
    'commit',
  ]
  const causal = Object.fromEntries(
    names.map((name) => [name, stub('causal', name)]),
  ) as unknown as CanonicalPintaCausalRoutesDeps['causal']
  const support = Object.fromEntries(
    ['page', 'archivePage', 'galleryPage', 'item', 'archiveItem', 'galleryItem', 'status'].map(
      (name) => [name, stub('support', name)],
    ),
  ) as unknown as NonNullable<CanonicalPintaCausalRoutesDeps['support']>
  const app = buildApp().app.use(
    canonicalPintaCausalRoutes({
      internalToken: TOKEN,
      source: { mode: async () => mode },
      causal,
      ...(withSupport ? { support } : {}),
    }),
  )
  return { app, calls }
}

const actor = nativeFreeActors.learner
const opId = randomUUID()

describe('virada, lote V7a: a leitura de suporte do grafo canônico do Pinta', () => {
  test('as leituras com a marca vão ao leitor só de leitura; sem a marca, ao serviço de sempre', async () => {
    const f = fixture('canonical')
    for (const [path, input] of [
      ['graph/page', { catalogAudience: 'kids', reader: 9 }],
      ['graph/page', { catalogAudience: 'kids', mode: 'archive' }],
      ['graph/page', { catalogAudience: 'kids', mode: 'gallery' }],
      ['graph/item', { catalogAudience: 'kids', epoch: '3', itemId: 'a1', revision: 2, reader: 9 }],
      [
        'graph/item',
        { catalogAudience: 'kids', epoch: '3', itemId: 'a1', revision: 2, mode: 'archive' },
      ],
      ['graph/item', { catalogAudience: 'kids', itemId: 'a1', revision: 2, mode: 'gallery' }],
      ['units/status', { catalogAudience: 'kids', opId }],
    ] as const) {
      const response = await post(f.app, path, { actor, input, support: true })
      expect(response.status).toBe(200)
    }
    expect(f.calls).toEqual([
      'support:page',
      'support:archivePage',
      'support:galleryPage',
      'support:item',
      'support:archiveItem',
      'support:galleryItem',
      'support:status',
    ])
    const plain = await post(f.app, 'graph/page', {
      actor,
      input: { catalogAudience: 'kids', reader: 9 },
    })
    expect(plain.status).toBe(200)
    expect(f.calls.at(-1)).toBe('causal:page')
  })

  test('uma escrita com a marca recusa antes de chamar o serviço', async () => {
    const f = fixture('canonical')
    const proof = { opId, itemId: 'a1' }
    for (const [path, body] of [
      ['units/commit', { actor, input: { catalogAudience: 'kids', opId }, support: true }],
      ['units/abort', { actor, input: { catalogAudience: 'kids', opId }, support: true }],
      ['units/member', { actor, input: { catalogAudience: 'kids', ...proof }, support: true }],
      ['units/reserve', { actor, catalogAudience: 'kids', input: {}, support: true }],
      ['units/attest', { actor, catalogAudience: 'kids', input: {}, support: true }],
      [
        'backfill/ticket',
        {
          actor,
          input: { catalogAudience: 'kids', epoch: '3', itemId: 'a1', revision: 2, reader: 9 },
          support: true,
        },
      ],
      ['backfill/attest', { actor, catalogAudience: 'kids', input: {}, support: true }],
    ] as const) {
      const response = await post(f.app, path, body)
      expect(response.status).toBe(400)
    }
    // A marca com outro valor também não vale numa leitura.
    const wrong = await post(f.app, 'graph/page', {
      actor,
      input: { catalogAudience: 'kids', reader: 9 },
      support: 'sim',
    })
    expect(wrong.status).toBe(400)
    expect(f.calls).toEqual([])
  })

  test('sem o leitor de suporte a marca recusa; fora de canonical a leitura de suporte também recusa', async () => {
    const missing = fixture('canonical', false)
    const refused = await post(missing.app, 'graph/page', {
      actor,
      input: { catalogAudience: 'kids', reader: 9 },
      support: true,
    })
    expect(refused.status).toBe(403)
    expect(missing.calls).toEqual([])
    for (const mode of ['legacy', 'frozen'] as const) {
      const f = fixture(mode)
      const response = await post(f.app, 'graph/page', {
        actor,
        input: { catalogAudience: 'kids', reader: 9 },
        support: true,
      })
      expect(response.status).toBe(mode === 'legacy' ? 409 : 503)
      expect(f.calls).toEqual([])
    }
  })
})
