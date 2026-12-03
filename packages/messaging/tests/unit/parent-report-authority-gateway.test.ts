import { expect, test } from 'bun:test'
import {
  canonicalParentReportCommand,
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  ParentReportAcceptanceAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { canonicalHmacMessage, sha256Hex, verifyHmacSignature } from '@sistemazero/core/security'
import { parentReportAcceptanceFixture } from '../../../core/tests/fixtures/parent-report-acceptance'
import { createParentReportAcceptanceAuthorityGateway } from '../../src/infrastructure/gateways/parent-report-authority.gateway'

const secret = 'only-test-parent-report-source-hmac'
function fixture() {
  const base = parentReportAcceptanceFixture()
  const request = ParentReportAcceptanceAuthorityRequestSchema.parse({
    ...base,
    purpose: 'weekly_parent_report_acceptance_authorization_v1',
    fingerprint: sha256Hex(canonicalParentReportCommand(base.command)),
  })
  let at = Date.parse(base.window.checkedAt)
  return {
    request,
    clock: { now: () => new Date(at) },
    advance: (ms: number) => {
      at += ms
    },
  }
}
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

test('gateway assina o comando inteiro pela finalidade messaging, sem token nem identidade humana', async () => {
  const f = fixture()
  let called = false
  const gateway = createParentReportAcceptanceAuthorityGateway({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: secret,
    clock: f.clock,
    async fetchImpl(url, init) {
      called = true
      const headers = new Headers(init.headers)
      expect(url.pathname).toBe(PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH)
      expect(init.redirect).toBe('error')
      expect(init.cache).toBe('no-store')
      expect(headers.get('x-consumer-id')).toBe('messaging')
      expect(
        [...headers.keys()].filter(
          (key) =>
            key.startsWith('x-auth-') || key === 'authorization' || key === 'x-internal-token',
        ),
      ).toEqual([])
      expect(
        verifyHmacSignature({
          secret,
          body: canonicalHmacMessage({
            method: 'POST',
            path: url.pathname,
            body: String(init.body),
          }),
          signatureHeader: headers.get('x-signature') ?? undefined,
          nowSeconds: Math.floor(f.clock.now().getTime() / 1000),
          toleranceSeconds: 1,
        }).valid,
      ).toBe(true)
      return Response.json({
        source: 'members-weekly-parent-report-acceptance-v1',
        request: f.request,
        result: { state: 'authorized', snapshotHash: 'a'.repeat(64) },
        validUntil: f.request.window.validUntil,
      })
    },
  })
  expect((await gateway.authorize(f.request)).result.state).toBe('authorized')
  expect(called).toBe(true)
})

test('resposta não correlacionada, tardia, inválida ou redirecionada não autoriza', async () => {
  for (const kind of ['echo', 'late', 'backwards', 'invalid', 'redirect'] as const) {
    const f = fixture(),
      gateway = createParentReportAcceptanceAuthorityGateway({
        gatewayUrl: 'https://gateway.test',
        hmacSecret: secret,
        clock: f.clock,
        async fetchImpl() {
          if (kind === 'late') f.advance(2000)
          if (kind === 'backwards') f.advance(-1)
          if (kind === 'redirect') return new Response(null, { status: 307 })
          if (kind === 'invalid') return Response.json({})
          return Response.json({
            source: 'members-weekly-parent-report-acceptance-v1',
            request: kind === 'echo' ? { ...f.request, fingerprint: 'b'.repeat(64) } : f.request,
            result: { state: 'authorized', snapshotHash: 'a'.repeat(64) },
            validUntil: f.request.window.validUntil,
          })
        },
      })
    expect(await failure(gateway.authorize(f.request))).toMatchObject({
      code: 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE',
    })
  }
})

test('janela já encerrada é recusada antes de sair pela rede', async () => {
  const f = fixture()
  f.advance(2000)
  let called = false
  const gateway = createParentReportAcceptanceAuthorityGateway({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: secret,
    clock: f.clock,
    async fetchImpl() {
      called = true
      throw new Error('not called')
    },
  })
  expect(await failure(gateway.authorize(f.request))).toMatchObject({
    code: 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE',
  })
  expect(called).toBe(false)
})
