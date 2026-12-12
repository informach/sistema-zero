/** Auth/Study, private Members HTTP, PostgreSQL and codecs real; storage/signing are explicit doubles. */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { CREATION_LIMITS, canonicalJson } from '@sistemazero/core/creations'
import type { NumberedCreationRequest } from '@sistemazero/core/creations/numbered-intent'
import { eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import {
  familyAccounts,
  profileCreationIntents,
  refreshTokenFamilies,
  users,
} from '../../../auth/src/infrastructure/persistence/drizzle/schema'
import {
  type P102Stack,
  p102DatabaseUrl,
  startP102Stack,
} from '../../../auth/tests/proposta/support/p102-stack'
import {
  entitlements,
  learningCreations,
  schema as membersSchema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { createNativeFreeCreations } from '../../../members/src/native-free-creations.composition'
import { withCreationSourceMode } from '../../../members/tests/support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../../../members/tests/support/free-tool-license-fixture'
import { createNativeFreeCreationsProbeHttp } from '../../../members/tests/support/native-free-creations-probe-http'
import { assetToJson, createModelAsset } from '../../../molda/src/assets/index'
import type { SessionUser } from '../../src/lib/types'

mock.module('server-only', () => ({}))
const {
  captureNativeNumberedReservation,
  captureNativeNumberedIntent,
  signNativeNumberedUpload,
  verifyNativeNumberedUpload,
  readNativeNumberedConfirmation,
} = await import('../../src/server/native-numbered-creation-files')
const { createNativeFreeCreationsClient } = await import(
  '../../src/server/native-free-creations-client'
)
const configured = p102DatabaseUrl(),
  digest = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')

describe.skipIf(!configured)('P1-02: composição privada e arquivos próprios com Auth real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('A/C ausentes, B atual: reserva, PUT, bytes, nova autorização, ACK e recusa após revogação', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      home = await s.household(),
      profileId = await s.prepareHistoricalChild(home)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    // Existing paid history uses the legacy payer. Native creation requires its real allocation.
    expect(
      await s.db
        .select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.profileId, profileId)),
    ).toHaveLength(0)
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      payer = await s.user(),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      clock = () => new Date()
    const [session] = await s.db
      .select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    if (!session) throw new Error('Sessão real ausente.')
    const kids = z
      .object({
        kind: z.literal('student'),
        sessionId: z.uuid(),
        deviceId: z.uuid(),
        grantId: z.uuid(),
      })
      .parse(session.kidsContext)
    const user: SessionUser = {
        id: profileId,
        email: '',
        firstName: '',
        lastName: '',
        role: 'customer',
        status: 'active',
        activeProfile: { accountId: guest.guestId },
        kids,
        sessionExpiresAt: session.expiresAt.toISOString(),
      },
      actor = {
        kind: 'learner_profile' as const,
        actor: { userId: guest.guestId, profileId, sessionId: study.sessionId },
        sessionExpiresAt: user.sessionExpiresAt,
      }
    await s.db
      .update(familyAccounts)
      .set({
        legacyOwnerUserId: payer,
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
      })
      .where(eq(familyAccounts.id, home.familyId))
    const licenseId = await insertFreeToolLicenseFixture(db, { payer, ref: 'molda', at: clock() })
    await s.db.delete(users).where(inArray(users.id, [home.principalId, payer]))

    const token = 'native-files-private-test-token',
      composition = createNativeFreeCreations({
        db,
        clock,
        env: {
          AUTH_BASE_URL: s.authUrl,
          AUTH_INTERNAL_TOKEN: 'p102-auth-internal-token-0123456789abcdef',
          INTERNAL_API_TOKEN: token,
        },
        // Observation only: this double cannot grant access; V1 and current Auth/SQL are real.
        shadow: { observeTools: () => {} },
      }),
      http = createNativeFreeCreationsProbeHttp(composition.httpDeps.nativeFreeCreations),
      server = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        fetch: (request) => http.handle(request),
      })
    // Virada, lote V5: o transporte das ferramentas livres fica escuro fora de `canonical` (a
    // régua da rota e o Bloqueio A no gravador); a prova roda com a fonte virada neste banco
    // descartável e volta ao modo de antes no fim, mesmo se falhar.
    await withCreationSourceMode({ sql: s.membersSql }, 'canonical', async () => {
      try {
        if (server.port === undefined) throw new Error('Porta real ausente.')
        const send = (operation: string, input: unknown) =>
            fetch(
              `http://127.0.0.1:${server.port}/members/internal/free-creations/learner/${operation}`,
              {
                method: 'POST',
                headers: {
                  'content-type': 'application/json',
                  'x-internal-token': token,
                  'x-consumer-id': 'member-shell',
                },
                body: JSON.stringify({ actor, input }),
              },
            ),
          client = createNativeFreeCreationsClient(
            {
              // Gateway dispatch is a transport double; controller/Auth/SQL and codecs are real.
              gatewayFetchHmac: async <T>(
                path: string,
                opts: import('../../src/server/gateway').CallOpts = {},
              ) => {
                const response = await fetch(new URL(path, server.url), {
                  method: opts.method,
                  headers: {
                    'content-type': 'application/json',
                    'x-internal-token': token,
                    'x-consumer-id': 'member-shell',
                  },
                  body: JSON.stringify(opts.body),
                  signal: opts.signal,
                })
                return { status: response.status, body: (await response.json()) as T }
              },
            },
            user,
          ),
          at = Date.now(),
          itemId = randomUUID(),
          model = { ...createModelAsset({ name: 'modelo-real', now: at }), id: itemId },
          text = JSON.stringify(assetToJson(model)),
          bytes = gzipSync(text),
          acceptance = { operationId: randomUUID(), gzipSha256: digest(bytes), parts: [] },
          request: NumberedCreationRequest = {
            acceptance,
            tool: 'molda',
            itemId,
            baseRevision: 0,
            name: model.name,
            kind: model.kind,
            itemUpdatedAt: new Date(at).toISOString(),
            bytes: bytes.length,
            formatVersion: 1,
            maxReadFormatVersion: null,
            thumbSha256: digest(canonicalJson(null)),
            contentFingerprint: null,
            parts: [],
            limits: {
              maxItemBytes: CREATION_LIMITS.maxItemBytes,
              maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
              maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
            },
          },
          selection: { tool: 'molda'; itemId: string; catalogAudience: 'kids' } = {
            tool: 'molda',
            itemId,
            catalogAudience: 'kids',
          },
          reserved = await client.reserve({
            ...selection,
            name: model.name,
            kind: model.kind,
            itemUpdatedAt: request.itemUpdatedAt,
            bytes: bytes.length,
            formatVersion: 1,
            baseRevision: 0,
            numberedIntent: acceptance,
          })
        expect(reserved.value.revision).toBe(1)
        expect(JSON.stringify(reserved)).toBe('{}')
        const intent = captureNativeNumberedReservation({
          ...reserved.privateRead(),
          expected: request,
          catalogAudience: 'kids',
        })
        expect(intent.ticket.identity).toEqual({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: home.principalId,
        })
        const put = await signNativeNumberedUpload({
          intent,
          presignPut: async (input) => {
            expect(input.key).toBe(intent.ticket.storageKey)
            expect(input.criarUmaVez).toBe(true)
            expect(input.checksumSha256).toBe(digest(bytes))
            return 'https://storage.example.test/owned-fixture'
          },
        })
        expect(put.headers['if-none-match']).toBe('*')
        // Browser→storage is simulated with the exact gzip. No real R2 object is created.
        await db
          .update(entitlements)
          .set({ status: 'revoked', revokedAt: clock() })
          .where(eq(entitlements.id, licenseId))
        expect(
          (
            await send('reserve', {
              ...selection,
              itemId: randomUUID(),
              name: model.name,
              kind: model.kind,
              itemUpdatedAt: request.itemUpdatedAt,
              bytes: bytes.length,
              formatVersion: 1,
              baseRevision: 0,
              numberedIntent: { ...acceptance, operationId: randomUUID() },
            })
          ).status,
        ).toBe(403)
        const lookup = await client.numberedIntent({
          ...selection,
          operationId: acceptance.operationId,
        })
        expect(lookup.value.state).toBe('pending')
        const accepted = captureNativeNumberedIntent({
            ...lookup.privateRead(),
            expected: {
              tool: 'molda',
              itemId,
              operationId: acceptance.operationId,
              catalogAudience: 'kids',
              ticketHash: intent.ticketHash,
            },
          }),
          proof = await verifyNativeNumberedUpload({
            intent: accepted,
            signal: new AbortController().signal,
            open: async (key) => {
              expect(key).toBe(intent.ticket.storageKey)
              return {
                contentLength: bytes.length,
                contentType: 'application/gzip',
                body: new ReadableStream<Uint8Array>({
                  start(controller) {
                    controller.enqueue(new Uint8Array(bytes))
                    controller.close()
                  },
                }),
              }
            },
          })
        expect(proof.jsonSha256).toBe(digest(text))
        const confirmInput = {
            ...selection,
            revision: intent.ticket.revision,
            numberedProof: proof,
          },
          confirmed = await client.confirm(confirmInput)
        expect(confirmed.value.item.revision).toBe(1)
        const result = readNativeNumberedConfirmation({
          ...confirmed.privateRead(),
          intent: accepted,
          proof,
          catalogAudience: 'kids',
        })
        expect(result.item).toMatchObject({ itemId, name: model.name, revision: 1 })
        expect(JSON.stringify(result)).not.toContain('readReceipt')
        expect((await send('confirm', confirmInput)).status).toBe(200)
        const [saved] = await db
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.itemId, itemId))
        expect(saved).toMatchObject({
          userId: profileId,
          accountId: home.principalId,
          revision: 1,
          storageRef: intent.ticket.storageKey,
        })
        await s.db
          .update(refreshTokenFamilies)
          .set({ revokedAt: clock(), updatedAt: clock() })
          .where(eq(refreshTokenFamilies.id, study.sessionId))
        expect((await send('confirm', confirmInput)).status).toBe(403)
      } finally {
        await server.stop(true)
      }
    })
  }, 60_000)
})
