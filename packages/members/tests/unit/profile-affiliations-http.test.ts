import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { captureProfileAffiliations } from '../../src/domain/support-routing/profile-affiliations'
import { createProfileAffiliationHttpDirectory } from '../../src/infrastructure/gateways/profile-affiliation-http.gateway'

describe('diretório atual de vínculos para ajuda', () => {
  const at = Date.parse('2026-12-02T12:00:00.000Z')
  const request = () => ({ purpose: 'profile_help_affiliations' as const, profileId: randomUUID() })
  test('consulta o Auth sem lista do login e conserva todos os vínculos da resposta', async () => {
    const input = request(),
      ids = Array.from({ length: 12 }, () => randomUUID()).sort()
    let calls = 0
    const directory = createProfileAffiliationHttpDirectory({
      baseUrl: 'http://auth.test',
      internalToken: 'private-token',
      clock: () => new Date(at + 100),
      fetchImpl: async (url, init) => {
        calls++
        expect(String(url)).toBe('http://auth.test/auth/internal/profile-help-affiliations')
        expect(init?.method).toBe('POST')
        expect(JSON.parse(String(init?.body))).toEqual(input)
        expect(new Headers(init?.headers).get('x-internal-token')).toBe('private-token')
        return Response.json({
          request: input,
          activeInstitutionIds: ids,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 1_000).toISOString(),
        })
      },
    })
    expect((await directory.read(input)).activeInstitutionIds).toEqual(ids)
    expect(calls).toBe(1)
  })
  for (const failure of [
    'offline',
    'other_profile',
    'missing_snapshot',
    'expired',
    'clock_backwards',
    'invalid_clock',
    'no_configuration',
  ] as const) {
    test(`${failure} não vira lista vazia conhecida`, async () => {
      const input = request()
      let now = at,
        calls = 0
      const directory = createProfileAffiliationHttpDirectory({
        baseUrl: failure === 'no_configuration' ? undefined : 'http://auth.test',
        internalToken: 'private-token',
        clock: () => new Date(now),
        fetchImpl: async () => {
          calls++
          if (failure === 'offline') return new Response('indisponível', { status: 503 })
          now =
            failure === 'expired'
              ? at + 2_000
              : failure === 'clock_backwards'
                ? at - 1
                : failure === 'invalid_clock'
                  ? Number.NaN
                  : at + 100
          return Response.json(
            failure === 'missing_snapshot'
              ? { activeInstitutionIds: [] }
              : {
                  request: failure === 'other_profile' ? request() : input,
                  activeInstitutionIds: [],
                  checkedAt: new Date(at).toISOString(),
                  validUntil: new Date(at + 2_000).toISOString(),
                },
          )
        },
      })
      expect(
        await directory.read(input).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toBeInstanceOf(Error)
      expect(calls).toBe(failure === 'no_configuration' ? 0 : 1)
    })
  }
  test('o consumidor mantém a janela original até a decisão; espera não concede novo prazo', async () => {
    const input = request()
    let now = at
    const directory = createProfileAffiliationHttpDirectory({
      baseUrl: 'http://auth.test',
      internalToken: 'private-token',
      clock: () => new Date(now),
      fetchImpl: async () => {
        now = at + 200
        return Response.json({
          request: input,
          activeInstitutionIds: [],
          checkedAt: new Date(at + 100).toISOString(),
          validUntil: new Date(at + 2_100).toISOString(),
        })
      },
    })
    const source = await directory.read(input),
      current = captureProfileAffiliations(source, input, () => new Date(now))
    expect(source.validUntil).toBe(new Date(at + 2_000).toISOString())
    now = at + 1_999
    current.assertCurrent()
    now = at + 2_000
    expect(current.assertCurrent).toThrow()
    now = at + 1_000
    expect(current.assertCurrent).toThrow()
  })
})
