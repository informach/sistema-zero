import { describe, expect, mock, spyOn, test } from 'bun:test'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'

mock.module('server-only', () => ({}))
const { createLiveRouteHandler } = await import('../src/routes/live')
const id = 'da43dd41-73c1-4aeb-9a0c-557b11213687'
const context = (...path: string[]) => ({ params: Promise.resolve({ path }) })

test('FAM117: consentimento prende a sessão original do documento antes do upstream', async () => {
  const parent = {
    userId: id,
    sessionId: 'f743dd41-73c1-4aeb-9a0c-557b11213687',
    carrier: 'regular' as const,
  }
  const command = {
    granted: true,
    termsVersion: 'gravacao-encontro-2026-12-v1',
    policy: { purpose: 'cohort_replay', retentionDays: 30 },
  }
  const calls: unknown[] = []
  const handler = createLiveRouteHandler({
    scope: 'parent',
    session: async () => ({ readonly: false, parent }),
    gatewayFetch: async (_path, opts) => {
      calls.push(opts.body)
      return { status: 200, body: { ok: true } }
    },
  })
  const send = (sid?: string, body: unknown = command) =>
    handler(
      new Request('https://familia.test/api/familia/live', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(sid ? { 'x-sz-session': sid } : {}) },
        body: JSON.stringify(body),
      }),
      context('enrollments', id, 'recording-consent'),
    )
  expect((await send()).status).toBe(409)
  expect((await send(id)).status).toBe(409)
  expect(calls).toHaveLength(0)
  expect(
    (await send(parent.sessionId, { granted: true, termsVersion: command.termsVersion })).status,
  ).toBe(400)
  expect((await send(parent.sessionId, { ...command, role: 'admin' })).status).toBe(400)
  expect(calls).toHaveLength(0)
  expect((await send(parent.sessionId)).status).toBe(200)
  expect(calls).toEqual([command])
})

describe('live BFF security and delivery', () => {
  test('Python runtime forwards a compact validated context and preserves denial without accepting forged grants', async () => {
    const body = {
      context: {
        kind: 'live',
        workspaceId: id,
        sessionId: id,
        blockId: id,
        deviceId: id,
        writerEpoch: 3,
      },
      expectedWorkspaceRevision: 7,
      operation: 'execute',
      revision: 'a'.repeat(64),
      subject: studioRuntimeSubject({ ...documentFixture('python', 'pro'), id }),
    }
    for (const scope of ['learner', 'teacher'] as const) {
      const calls: unknown[] = []
      const handler = createLiveRouteHandler({
        scope,
        session: async () => ({ readonly: false, actorSessionId: id }),
        gatewayFetch: async (path, opts) => {
          calls.push({ path, body: opts.body })
          return {
            status: 409,
            body: { error: { code: 'LIVE_CONFLICT', message: 'A autoria mudou.' } },
          }
        },
      })
      const send = (payload = JSON.stringify(body), headers: Record<string, string> = {}) =>
        handler(
          new Request('https://sz.test/api/live', {
            method: 'POST',
            body: payload,
            headers: { 'content-type': 'application/json', ...headers },
          }),
          context('workspaces', id, 'runtime'),
        )
      const response = await send()
      expect(response.status).toBe(409)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(await response.json()).toEqual({
        error: { code: 'LIVE_CONFLICT', message: 'A autoria mudou.' },
      })
      expect(calls).toEqual([{ path: `/members/live/workspaces/${id}/runtime`, body }])
      expect((await send(JSON.stringify({ ...body, capabilities: ['execute'] }))).status).toBe(400)
      expect(
        (
          await send(
            JSON.stringify({
              ...body,
              context: { ...body.context, workspaceId: crypto.randomUUID() },
            }),
          )
        ).status,
      ).toBe(400)
      expect((await send('{')).status).toBe(400)
      expect((await send('x'.repeat(2_000_001))).status).toBe(413)
      expect((await send(JSON.stringify(body), { 'content-encoding': 'gzip' })).status).toBe(415)
      expect(calls).toHaveLength(1)
    }
  })
  test('forwards numeric snapshot revisions without accepting arbitrary query metadata', async () => {
    const queries: unknown[] = []
    const handler = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, actorSessionId: id }),
      gatewayFetch: async (_path, options) => {
        queries.push(options.query)
        return { status: 200, body: {} }
      },
    })
    await handler(
      new Request(
        `https://sz.test/api/live?revision=0&role=teacher&planRevision=${'a'.repeat(64)}&sessionId=${id}&cursor=${id}&limit=20`,
      ),
      context('workspaces', id),
    )
    await handler(
      new Request('https://sz.test/api/live?revision=-1&planRevision=invalid'),
      context('workspaces', id),
    )
    expect(queries).toEqual([
      { revision: '0', planRevision: 'a'.repeat(64), sessionId: id, cursor: id, limit: '20' },
      {},
    ])
  })
  test('rejects anonymous and readonly mutations before calling Members', async () => {
    let calls = 0
    const gatewayFetch = async () => {
      calls++
      return { status: 200, body: {} }
    }
    const anonymous = createLiveRouteHandler({
      scope: 'learner',
      gatewayFetch,
      session: async () => null,
    })
    expect(
      (await anonymous(new Request('https://sz.test/api/live/catalog'), context('catalog'))).status,
    ).toBe(401)
    const readonly = createLiveRouteHandler({
      scope: 'learner',
      gatewayFetch,
      session: async () => ({ readonly: true }),
    })
    expect(
      (
        await readonly(
          new Request('https://sz.test/api/live/sessions/join', { method: 'POST', body: '{}' }),
          context('sessions', id, 'join'),
        )
      ).status,
    ).toBe(403)
    expect(calls).toBe(0)
  })
  test('any support session (even write mode) reads the room but never acts in it', async () => {
    let calls = 0
    const support = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, support: true }),
      gatewayFetch: async () => {
        calls++
        return { status: 200, body: {} }
      },
    })
    for (const path of [
      ['sessions', id, 'join'],
      ['sessions', id, 'chat'],
      ['occurrences', id, 'media', 'join'],
      ['workspaces', id, 'commits'],
    ]) {
      const response = await support(
        new Request('https://sz.test/api/live', { method: 'POST', body: '{}' }),
        context(...path),
      )
      expect(response.status).toBe(403)
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
        'SUPPORT_SESSION',
      )
    }
    expect(calls).toBe(0)
    expect(
      (await support(new Request('https://sz.test/api/live/catalog'), context('catalog'))).status,
    ).toBe(200)
    expect(calls).toBe(1)
  })
  test('caps body size before upstream and accepts project-sized commits', async () => {
    let calls = 0
    const handler = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, actorSessionId: id }),
      gatewayFetch: async () => {
        calls++
        return { status: 200, body: {} }
      },
    })
    const body = JSON.stringify({ text: 'x'.repeat(300_000) })
    expect(
      (
        await handler(
          new Request('https://sz.test/api/live', { method: 'POST', body }),
          context('sessions', id, 'chat'),
        )
      ).status,
    ).toBe(413)
    expect(calls).toBe(0)
    expect(
      (
        await handler(
          new Request('https://sz.test/api/live', { method: 'POST', body }),
          context('workspaces', id, 'commits'),
        )
      ).status,
    ).toBe(200)
    expect(calls).toBe(1)
  })
  test('never sends private storage metadata and never signs beyond the lesson grant', async () => {
    let ttl = 0
    const handler = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, actorSessionId: id }),
      gatewayFetch: async () => ({
        status: 200,
        body: {
          storageKey: `r2priv:live/recordings/${id}/replay.mp4`,
          actorSessionId: id,
          expiresAt: new Date(Date.now() + 31_000).toISOString(),
          retentionExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
          admissionUntil: new Date(Date.now() + 2000).toISOString(),
          admissionCheckedAt: new Date(Date.now()).toISOString(),
          occurrenceId: id,
          version: 3,
        },
      }),
      signAsset: async (_key, options) => {
        ttl = options?.expiresInSeconds ?? 0
        return 'https://r2.example/signed'
      },
    })
    const response = await handler(
      new Request('https://sz.test/api/live'),
      context('sessions', id, 'recording'),
    )
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(await response.json()).toMatchObject({ url: 'https://r2.example/signed', version: 3 })
    expect(ttl).toBeGreaterThan(0)
    expect(ttl).toBeLessThanOrEqual(31)
  })
  test('does not sign expired grants or relay internal failures', async () => {
    let signed = false
    const handler = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, actorSessionId: id }),
      gatewayFetch: async () => ({
        status: 200,
        body: {
          storageKey: `r2priv:live/recordings/${id}/replay.mp4`,
          actorSessionId: id,
          expiresAt: '2020-01-01T00:00:00Z',
          retentionExpiresAt: '2020-01-01T00:00:00Z',
          occurrenceId: id,
          version: 1,
          admissionUntil: new Date(Date.now() + 2000).toISOString(),
          admissionCheckedAt: new Date(Date.now()).toISOString(),
        },
      }),
      signAsset: async () => {
        signed = true
        return 'bad'
      },
    })
    expect(
      (await handler(new Request('https://sz.test/api/live'), context('sessions', id, 'recording')))
        .status,
    ).toBe(403)
    expect(signed).toBe(false)
    const failed = createLiveRouteHandler({
      scope: 'learner',
      session: async () => ({ readonly: false, actorSessionId: id }),
      gatewayFetch: async () => ({ status: 500, body: { password: 'private' } }),
    })
    expect(
      await (await failed(new Request('https://sz.test/api/live'), context('catalog'))).text(),
    ).not.toContain('private')
  })
})

describe('FAM117: prazo factual do replay', () => {
  const initial = Date.parse('2026-12-05T12:00:00.900Z')
  const asset = () => ({
    storageKey: `r2priv:live/recordings/${id}/replay.mp4`,
    actorSessionId: id,
    occurrenceId: id,
    expiresAt: new Date(initial + 3600_000).toISOString(),
    retentionExpiresAt: new Date(initial + 10_000).toISOString(),
    admissionUntil: new Date(initial + 2000).toISOString(),
    admissionCheckedAt: new Date(initial).toISOString(),
    version: 3,
  })
  test('limita assinatura e resposta ao prazo original, inclusive com presign demorado', async () => {
    let now = initial
    const time = spyOn(Date, 'now').mockImplementation(() => now)
    const options: Parameters<
      NonNullable<Parameters<typeof createLiveRouteHandler>[0]['signAsset']>
    >[1][] = []
    try {
      const handler = createLiveRouteHandler({
        scope: 'learner',
        session: async () => ({ readonly: false, actorSessionId: id }),
        gatewayFetch: async () => ({ status: 200, body: asset() }),
        signAsset: async (_key, opts) => {
          options.push(opts)
          now += 1000
          return 'https://signed.test/replay'
        },
      })
      const result = await handler(
        new Request('https://sz.test/api/live'),
        context('sessions', id, 'recording'),
      )
      expect(result.status).toBe(200)
      expect(options[0]?.expiresInSeconds).toBeLessThanOrEqual(10)
      expect(options[0]?.signingDate?.getTime()).toBe(initial - 900)
      expect(await result.json()).toEqual({
        url: 'https://signed.test/replay',
        version: 3,
        expiresAt: new Date(initial + 9100).toISOString(),
      })
    } finally {
      time.mockRestore()
    }
  })
  test('sem prazo de retenção válido falha antes da assinatura', async () => {
    for (const retentionExpiresAt of [undefined, null, 'invalid', '2026-99-01T00:00:00Z']) {
      let signed = 0
      const handler = createLiveRouteHandler({
        scope: 'learner',
        session: async () => ({ readonly: false, actorSessionId: id }),
        gatewayFetch: async () => ({
          status: 200,
          body: {
            ...asset(),
            retentionExpiresAt,
            expiresAt: new Date(Date.now() + 3600_000).toISOString(),
          },
        }),
        signAsset: async () => {
          signed++
          return 'secret-url'
        },
      })
      const result = await handler(
        new Request('https://sz.test/api/live'),
        context('sessions', id, 'recording'),
      )
      expect(result.status).toBe(503)
      expect(signed).toBe(0)
      expect(await result.text()).not.toContain('secret-url')
    }
  })
  test('expiração ou cancelamento durante o presign não devolve URL', async () => {
    for (const abort of [false, true]) {
      let now = initial
      const time = spyOn(Date, 'now').mockImplementation(() => now)
      const cancellation = new AbortController()
      try {
        const handler = createLiveRouteHandler({
          scope: 'learner',
          session: async () => ({ readonly: false, actorSessionId: id }),
          gatewayFetch: async () => ({ status: 200, body: asset() }),
          signAsset: async () => {
            if (abort) cancellation.abort()
            else now += 10_000
            return 'secret-url'
          },
        })
        const result = await handler(
          new Request('https://sz.test/api/live', { signal: cancellation.signal }),
          context('sessions', id, 'recording'),
        )
        expect(result.status).not.toBe(200)
        expect(await result.text()).not.toContain('secret-url')
      } finally {
        time.mockRestore()
      }
    }
  })
  test('relógio civil parado não renova o prazo transcorrido durante a assinatura', async () => {
    const time = spyOn(Date, 'now').mockReturnValue(initial)
    let elapsed = 0
    const monotonic = spyOn(performance, 'now').mockImplementation(() => elapsed)
    try {
      const handler = createLiveRouteHandler({
        scope: 'learner',
        session: async () => ({ readonly: false, actorSessionId: id }),
        gatewayFetch: async () => ({ status: 200, body: asset() }),
        signAsset: async () => {
          elapsed = 10_000
          return 'secret-url'
        },
      })
      const result = await handler(
        new Request('https://sz.test/api/live'),
        context('sessions', id, 'recording'),
      )
      expect(result.status).toBe(503)
      expect(await result.text()).not.toContain('secret-url')
    } finally {
      monotonic.mockRestore()
      time.mockRestore()
    }
  })
  test('BFF, autoridade e JWT conservam o menor prazo de admissão antes e depois do signer', async () => {
    for (const { advance, sourceMs, jwtMs } of [
      { advance: 2000, sourceMs: 5000, jwtMs: undefined },
      { advance: 1000, sourceMs: 1000, jwtMs: undefined },
      { advance: 1000, sourceMs: 2000, jwtMs: 1000 },
    ])
      for (const during of ['gateway', 'signer']) {
        let now = initial,
          signed = 0
        const time = spyOn(Date, 'now').mockImplementation(() => now)
        try {
          const handler = createLiveRouteHandler({
            scope: 'learner',
            session: async () => ({
              readonly: false,
              actorSessionId: id,
              ...(jwtMs === undefined
                ? {}
                : { sessionExpiresAt: new Date(initial + jwtMs).toISOString() }),
            }),
            gatewayFetch: async () => {
              if (during === 'gateway') now += advance
              return {
                status: 200,
                body: {
                  ...asset(),
                  admissionUntil: new Date(initial + sourceMs).toISOString(),
                  // A later source civil clock still advertises a factual lease of at most2s.
                  admissionCheckedAt: new Date(
                    initial + Math.max(0, sourceMs - 2000),
                  ).toISOString(),
                },
              }
            },
            signAsset: async () => {
              signed++
              if (during === 'signer') now += advance
              return 'secret-url'
            },
          })
          const result = await handler(
            new Request('https://sz.test/api/live'),
            context('sessions', id, 'recording'),
          )
          expect(result.status).toBe(503)
          expect(signed).toBe(during === 'gateway' ? 0 : 1)
          expect(await result.text()).not.toContain('secret-url')
        } finally {
          time.mockRestore()
        }
      }
  })
  test('não assina resposta de outra sessão/encontro/versão/chave nem sem prazo de autoridade', async () => {
    const time = spyOn(Date, 'now').mockReturnValue(initial)
    try {
      for (const replacement of [
        { actorSessionId: 'e743dd41-73c1-4aeb-9a0c-557b11213687' },
        { occurrenceId: 'e743dd41-73c1-4aeb-9a0c-557b11213687' },
        { version: 4 },
        { storageKey: 'r2priv:live/recordings/foreign/private.mp4' },
        { storageKey: `r2priv:live/recordings/${id}/../foreign.mp4` },
        { admissionUntil: undefined },
        { admissionCheckedAt: undefined },
        { admissionCheckedAt: new Date(initial + 2000).toISOString() },
      ]) {
        let signed = 0
        const handler = createLiveRouteHandler({
          scope: 'learner',
          session: async () => ({ readonly: false, actorSessionId: id }),
          gatewayFetch: async () => ({ status: 200, body: { ...asset(), ...replacement } }),
          signAsset: async () => {
            signed++
            return 'secret-url'
          },
        })
        const result = await handler(
          new Request(`https://sz.test/api/live?occurrenceId=${id}&version=3`),
          context('sessions', id, 'recording'),
        )
        expect(result.status).toBe(503)
        expect(signed).toBe(0)
        expect(await result.text()).not.toContain('secret-url')
      }
    } finally {
      time.mockRestore()
    }
  })
  test('FAM117: duração factual menor com relógio da fonte adiantado não é renovada', async () => {
    const time = spyOn(Date, 'now').mockReturnValue(initial)
    let elapsed = 0
    const monotonic = spyOn(performance, 'now').mockImplementation(() => elapsed)
    try {
      for (const during of ['gateway', 'signer']) {
        elapsed = 0
        let signed = 0
        const handler = createLiveRouteHandler({
          scope: 'learner',
          session: async () => ({ readonly: false, actorSessionId: id }),
          gatewayFetch: async () => {
            if (during === 'gateway') elapsed = 1000
            return {
              status: 200,
              body: {
                ...asset(),
                admissionCheckedAt: new Date(initial + 500).toISOString(),
                admissionUntil: new Date(initial + 1500).toISOString(),
              },
            }
          },
          signAsset: async () => {
            signed++
            if (during === 'signer') elapsed = 1000
            return 'secret-url'
          },
        })
        const result = await handler(
          new Request('https://sz.test/api/live'),
          context('sessions', id, 'recording'),
        )
        expect(result.status).toBe(503)
        expect(signed).toBe(during === 'gateway' ? 0 : 1)
        expect(await result.text()).not.toContain('secret-url')
      }
    } finally {
      monotonic.mockRestore()
      time.mockRestore()
    }
  })
})
