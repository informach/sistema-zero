import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import type { CampaignInput } from '@sistemazero/core/referrals'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { CampaignAdminService } from '../../src/application/campaigns/campaign-admin.service'
import type { NewAcquisition } from '../../src/domain/acquisition'
import {
  CampaignAudienceLockedError,
  CampaignConflictError,
  CampaignUnavailableError,
} from '../../src/domain/campaign'
import { monthsSpanDays } from '../../src/domain/gift-policy'
import { DrizzleAcquisitionRepository } from '../../src/infrastructure/persistence/drizzle/acquisition.repository'
import { DrizzleCampaignRepository } from '../../src/infrastructure/persistence/drizzle/campaign.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { isUniqueViolation } from '../../src/infrastructure/persistence/drizzle/pg-errors'
import { DrizzleReferralRepository } from '../../src/infrastructure/persistence/drizzle/referral.repository'
import { codes } from '../../src/infrastructure/persistence/drizzle/schema'
import { FakeGiftOfferCatalog, KIDS_GIFT_OFFER } from '../fakes/in-memory'
import { fixtureOperatorId, qualifiedBonusRepository } from '../support/qualified-bonus-repository'

/**
 * Invariantes que SÓ o Postgres real prova — o fake em memória é single-thread:
 *  1. `insertRedemption` é idempotente sob corrida (UNIQUE(email) + on conflict).
 *  2. O lease do resgate é atômico (2 concorrentes → 1 vence).
 *  3. As UNIQUEs parciais de `codes` (ambassador/account) barram duplicata.
 *  4. `createAmbassadorWithCode` distingue email_exists de code_collision.
 *
 * Sem Postgres alcançável (porta 5433) a suíte é PULADA — `bun test` segue verde.
 * Override: `TEST_DATABASE_URL`. Espelha tests/db do fiscal/members.
 * Regra do banco COMPARTILHADO: truncate com cascade; nunca `expect(...).rejects`
 * com promise do drizzle (thenable preguiçoso) — try/catch.
 */
const TEST_DB_NAME = 'sistemazero_test'
const FALLBACK_URL = 'postgres://postgres:postgres@localhost:5433/sistemazero'

function withDatabase(url: string, dbName: string): string {
  const u = new URL(url)
  u.pathname = `/${dbName}`
  return u.toString()
}

async function prepareTestDatabase(): Promise<string | null> {
  const override = process.env.TEST_DATABASE_URL
  const baseUrl = override ?? process.env.DATABASE_URL ?? FALLBACK_URL
  const admin = postgres(baseUrl, { max: 1, connect_timeout: 2, onnotice: () => {} })
  try {
    await admin`select 1`
    if (override) return override
    try {
      await admin.unsafe(`CREATE DATABASE ${TEST_DB_NAME}`)
    } catch (error) {
      if ((error as { code?: string }).code !== '42P04') throw error // já existe
    }
    return withDatabase(baseUrl, TEST_DB_NAME)
  } catch {
    return null
  } finally {
    await admin.end({ timeout: 1 }).catch(() => {})
  }
}

/** Concatena as mensagens da cadeia de `cause` (drizzle envelopa o driver). */
function collectErrorText(error: unknown): string {
  const parts: string[] = []
  let current: unknown = error
  for (let depth = 0; depth < 5 && current; depth++) {
    if (current instanceof Error) parts.push(current.message)
    else parts.push(String(current))
    current = (current as { cause?: unknown }).cause
  }
  return parts.join(' | ')
}

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível — testes de concorrência do referrals PULADOS.')
}

describe.skipIf(!testDatabaseUrl)('DrizzleReferralRepository — Postgres real', () => {
  let connection: DbConnection
  let repo: DrizzleReferralRepository

  beforeAll(async () => {
    connection = createDbConnection(testDatabaseUrl!, { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'referrals_migrations',
    })
    repo = new DrizzleReferralRepository(connection.db)
  })

  afterAll(async () => {
    await connection?.close()
  })

  beforeEach(async () => {
    await connection.sql`truncate referrals.acquisitions, referrals.invites, referrals.scholarship_redemptions, referrals.codes, referrals.ambassadors, referrals.campaign_history, referrals.campaigns cascade`
  })

  function acquisition(input: Partial<NewAcquisition> & Pick<NewAcquisition, 'email' | 'kind'>) {
    return new DrizzleAcquisitionRepository(connection.db).insert({
      accountUserId: null,
      audience: 'kids',
      offerId: null,
      offerSlug: null,
      amountCents: 0n,
      paymentId: null,
      subscriptionId: null,
      redemptionId: null,
      originKind: 'none',
      codeId: null,
      campaignId: null,
      ambassadorId: null,
      place: null,
      utm: null,
      bonusTerms: null,
      acquiredAt: new Date(),
      ...input,
    })
  }

  async function seedCode() {
    const created = await repo.createAmbassadorWithCode({
      name: 'Vó Cida',
      email: 'cida@example.com',
      pageToken: crypto.randomUUID().repeat(2),
      code: 'cida-x7k2',
    })
    if (created.kind !== 'created') throw new Error('seed falhou')
    return created
  }

  test('claim grava a política e calcula os meses no mesmo instante da aceitação', async () => {
    const { code } = await seedCode()
    const input = {
      codeId: code.id,
      audience: 'kids' as const,
      email: 'months@example.com',
      name: 'Meses',
      phone: null,
      gift: {
        offerId: KIDS_GIFT_OFFER.offerId,
        accessDurationDays: 999,
        accessPolicy: { mode: 'fixed' as const, durationValue: 6, durationUnit: 'months' as const },
      },
    }
    const first = await repo.insertRedemption(input)
    const saved = await repo.findRedemptionByEmail(input.email, input.audience)
    expect(saved?.giftAccessPolicy).toEqual(input.gift.accessPolicy)
    expect(saved?.accessDurationDays).toBe(monthsSpanDays(first.redemption.createdAt, 6))
    const again = await repo.insertRedemption({
      ...input,
      gift: { ...input.gift, accessPolicy: { ...input.gift.accessPolicy, durationValue: 12 } },
    })
    expect(again.created).toBe(false)
    expect(again.redemption.giftAccessPolicy).toEqual(input.gift.accessPolicy)
    expect(again.redemption.createdAt).toEqual(first.redemption.createdAt)
  })

  test('campanha ativa troca a oferta do mesmo curso com histórico sem mudar o resgate anterior', async () => {
    const campaigns = new DrizzleCampaignRepository(connection.db)
    const catalog = new FakeGiftOfferCatalog()
    const replacement = catalog.add({
      ...KIDS_GIFT_OFFER,
      offerId: crypto.randomUUID(),
      offerSlug: 'mesmo-curso-seis-meses',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
    })
    const admin = new CampaignAdminService(
      campaigns,
      repo,
      'https://funil.test',
      undefined,
      undefined,
      catalog,
    )
    const campaign = await admin.create(
      {
        name: 'Guia',
        publicTitle: 'Guia',
        description: '',
        context: 'other',
        code: 'guia-troca',
        channel: 'site',
        audience: 'kids',
        giftOfferId: KIDS_GIFT_OFFER.offerId,
        status: 'active',
        startsAt: new Date(Date.now() - 60_000).toISOString(),
        endsAt: new Date(Date.now() + 3_600_000).toISOString(),
        ambassadorId: null,
        commissionEnabled: false,
      },
      'Teste',
    )
    if (!campaign) throw new Error('campanha não criada')
    const code = await repo.findCodeByCode(campaign.code)
    if (!code) throw new Error('código da campanha ausente')
    const previous = await repo.insertRedemption({
      codeId: code.id,
      audience: 'kids',
      email: 'old@example.test',
      name: 'Anterior',
      phone: null,
      gift: { offerId: KIDS_GIFT_OFFER.offerId, accessDurationDays: 15, advertisedDays: 7 },
    })
    await repo.markRedemptionGranted(previous.redemption.id, new Date())
    await acquisition({
      email: 'old@example.test',
      kind: 'gift',
      redemptionId: previous.redemption.id,
      campaignId: campaign.id,
      codeId: code.id,
      originKind: 'campaign',
    })
    expect(await campaigns.hasAcquisitions(campaign.id)).toBe(true)
    const updated = await admin.update(
      campaign.id,
      { ...campaign, giftOfferId: replacement.offerId, expectedUpdatedAt: campaign.updatedAt },
      'Teste',
    )
    expect(updated?.giftOfferId).toBe(replacement.offerId)
    expect(await repo.findRedemptionByEmail('old@example.test', 'kids')).toMatchObject({
      giftOfferId: KIDS_GIFT_OFFER.offerId,
      accessDurationDays: 15,
      advertisedDays: 7,
      status: 'completed',
    })
    const next = await repo.insertRedemption({
      codeId: code.id,
      audience: 'kids',
      email: 'new@example.test',
      name: 'Nova',
      phone: null,
      gift: {
        offerId: replacement.offerId,
        accessDurationDays: null,
        accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
      },
    })
    expect(next.redemption.giftAccessPolicy).toMatchObject({
      durationValue: 6,
      durationUnit: 'months',
    })
  })

  test('campanha congela beneficiário e acordo; edição e novo link não reatribuem cadastro', async () => {
    const { ambassador } = await seedCode()
    const campaigns = new DrizzleCampaignRepository(connection.db)
    const admin = new CampaignAdminService(
      campaigns,
      repo,
      'https://funil.test',
      undefined,
      undefined,
      new FakeGiftOfferCatalog(),
    )
    const input: CampaignInput = {
      name: 'Palestra La Opa',
      publicTitle: 'Presente da palestra',
      description: '',
      context: 'event',
      code: 'laopa-novembro',
      startsAt: new Date(Date.now() - 60_000).toISOString(),
      endsAt: new Date(Date.now() + 3_600_000).toISOString(),
      status: 'active',
      channel: 'palestra',
      audience: 'kids',
      giftOfferId: KIDS_GIFT_OFFER.offerId,
      ambassadorId: ambassador.id,
      commissionEnabled: true,
      commissionAmountCents: 4500,
      commissionWindowDays: 30,
    }
    const campaign = await admin.create(input, 'Teste')
    const code = await repo.findCodeByCode(input.code)
    const claim = {
      codeId: code!.id,
      audience: 'kids' as const,
      email: 'family@example.com',
      name: 'Família',
      phone: null,
    }
    const first = await repo.insertRedemption(claim)
    expect(first.redemption.campaignReferral).toMatchObject({
      ambassadorId: ambassador.id,
      commissionEnabled: true,
      commissionAmountCents: 4500,
      commissionWindowDays: 30,
    })
    expect(first.redemption.sourceSnapshot).not.toHaveProperty('ambassadorEmail')
    expect(first.redemption.sourceSnapshot).not.toHaveProperty('commissionAmountCents')
    await repo.markRedemptionGranted(first.redemption.id, new Date())
    const disabled = await admin.update(
      campaign!.id,
      { ...input, commissionEnabled: false, expectedUpdatedAt: campaign!.updatedAt },
      'Teste',
    )
    const next = await repo.insertRedemption({ ...claim, email: 'next@example.com' })
    expect(next.redemption.campaignReferral).toMatchObject({
      ambassadorId: ambassador.id,
      commissionEnabled: false,
      commissionAmountCents: null,
    })
    await admin.update(
      campaign!.id,
      {
        ...input,
        ambassadorId: null,
        commissionEnabled: false,
        status: 'ended',
        expectedUpdatedAt: disabled!.updatedAt,
      },
      'Teste',
    )
    const retried = await repo.insertRedemption(claim)
    expect(retried.created).toBe(false)
    expect(retried.redemption.campaignReferral).toEqual(first.redemption.campaignReferral)
    expect((await repo.getAmbassadorStats(ambassador.id)).redemptionsCompleted).toBe(1)
    expect(
      (await repo.listAmbassadors({ audience: 'kids', limit: 25, offset: 0 })).items[0]
        ?.redemptionsCompleted,
    ).toBe(1)
    expect((await repo.listRedemptionsByAmbassador(ambassador.id, 'adult')).length).toBe(0)
    expect((await repo.listRedemptionsByAmbassador(ambassador.id, 'kids')).length).toBe(2)
    // "Assinaram" vem das aquisições (revisão final, 25/11/2026): presente da campanha e, depois,
    // a primeira assinatura sem código no pagamento. A conversão é a vaga do bônus.
    await acquisition({
      email: 'family@example.com',
      kind: 'gift',
      redemptionId: first.redemption.id,
      originKind: 'campaign',
      codeId: code!.id,
      campaignId: campaign!.id,
      acquiredAt: new Date(Date.now() - 60_000),
    })
    await acquisition({
      email: 'family@example.com',
      kind: 'subscription',
      paymentId: '00000000-0000-4000-8000-000000000805',
      offerSlug: 'comunidade-dos-criadores-mensal',
      amountCents: 9700n,
    })
    // Presente de OUTRA pessoa não conta a assinatura desta.
    await acquisition({ email: 'next@example.com', kind: 'subscription', paymentId: 'outra-pay' })
    await repo.insertConversion({
      redemptionId: first.redemption.id,
      subscriberEmail: 'family@example.com',
      audience: 'kids',
      codeId: code!.id,
      ambassadorId: ambassador.id,
      paymentId: '00000000-0000-4000-8000-000000000805',
      subscriptionId: null,
      offerSlug: 'comunidade-dos-criadores-mensal',
      amountCents: 9700n,
      bonusCents: 4500,
      status: 'pending',
      paidAt: new Date(),
      maturesAt: new Date(Date.now() + 3600_000),
    })
    const detail = await admin.detail(campaign!.id)
    expect(detail?.campaign.stats.conversions).toBe(1)
    expect(detail?.redemptions.find((r) => r.id === first.redemption.id)).toMatchObject({
      ambassadorName: ambassador.name,
      conversion: { bonusCents: 4500, status: 'pending', amountCents: '9700' },
    })
    const pending = await repo.listConversions({
      audience: 'kids',
      status: 'pending',
      limit: 25,
      offset: 0,
    })
    expect(pending.total).toBe(1)
    expect(pending.items[0]).toMatchObject({
      ambassadorName: ambassador.name,
      ambassadorEmail: ambassador.email,
      bonusCents: 4500,
    })
    expect((await repo.listConversions({ audience: 'adult', limit: 25, offset: 0 })).total).toBe(0)
    const conversionId = pending.items[0]!.id
    expect(
      await qualifiedBonusRepository(connection.db).markConversionPaid(
        conversionId,
        'Operador',
        null,
      ),
    ).toBe(false)
    await repo.setConversionMaturesNow(conversionId)
    const [stored] = await repo.listConversionsByRedemptions([first.redemption.id])
    // O Postgres guarda microssegundos; Date trunca para milissegundos. Avançar 1 ms
    // a partir do valor persistido evita depender da precisão ou do relógio do runner.
    expect(
      await qualifiedBonusRepository(connection.db).matureConversions(
        new Date(stored!.maturesAt.getTime() + 1),
        25,
      ),
    ).toBe(1)
    const payable = await repo.listConversions({
      audience: 'kids',
      status: 'eligible',
      limit: 25,
      offset: 0,
    })
    expect(payable.total).toBe(1)
    expect(payable.items[0]?.id).toBe(conversionId)
    expect(
      await qualifiedBonusRepository(connection.db).markConversionPaid(
        conversionId,
        'Operador',
        'Pix confirmado',
      ),
    ).toBe(true)
    expect(
      await qualifiedBonusRepository(connection.db).markConversionPaid(
        conversionId,
        'Operador',
        null,
      ),
    ).toBe(false)
    const paid = await repo.listConversions({
      audience: 'kids',
      status: 'paid',
      limit: 25,
      offset: 0,
    })
    expect(paid.total).toBe(1)
    expect(paid.items[0]).toMatchObject({ paidMarkedBy: fixtureOperatorId, note: 'Pix confirmado' })
  })

  test('atualização de convites antigos: simula, exige concessão confirmada e preserva prazo e e-mail', async () => {
    const { code } = await seedCode()
    const { redemption } = await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'trial-upgrade@example.com',
      name: 'Responsável',
      phone: null,
      courseSlug: 'cade-todo-mundo',
    })
    const started = new Date(Date.now() - 2 * 86_400_000)
    await connection.sql`update referrals.scholarship_redemptions set status = 'completed', mural_visitor_policy = 'visitor', access_duration_days = 7, user_id = ${crypto.randomUUID()}, granted_at = ${started.toISOString()}, created_at = ${started.toISOString()}, welcome_sent_at = ${started.toISOString()} where id = ${redemption.id}`
    const calls: unknown[] = []
    let upstreamStatus = 202
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(request) {
        calls.push(await request.json())
        return Response.json(upstreamStatus === 200 ? { ok: true, granted: 2 } : { ok: true }, {
          status: upstreamStatus,
        })
      },
    })
    async function run(apply = false) {
      const process = Bun.spawn(
        [Bun.which('bun')!, 'scripts/upgrade-mural-trials.ts', ...(apply ? ['--apply'] : [])],
        {
          cwd: path.join(import.meta.dir, '../..'),
          env: {
            ...Bun.env,
            NODE_ENV: 'test',
            DATABASE_URL: testDatabaseUrl!,
            GATEWAY_URL: `http://127.0.0.1:${server.port}`,
            REFERRALS_HMAC_SECRET: 'local-test-secret-0001',
          },
          stdout: 'pipe',
          stderr: 'pipe',
        },
      )
      const [exitCode, output, errors] = await Promise.all([
        process.exited,
        new Response(process.stdout).text(),
        new Response(process.stderr).text(),
      ])
      return { exitCode, output, errors }
    }
    try {
      expect((await run()).exitCode).toBe(0)
      expect(calls).toHaveLength(0)
      expect((await run(true)).exitCode).toBe(1)
      expect((await repo.findRedemptionByEmail(redemption.email, 'kids'))?.muralVisitorPolicy).toBe(
        'visitor',
      )
      upstreamStatus = 200
      expect((await run(true)).exitCode).toBe(0)
      expect(calls).toHaveLength(2)
      expect(calls[1]).toMatchObject({
        mode: 'mural_trial',
        sourceId: `scholarship:${redemption.id}`,
        courseRef: 'cade-todo-mundo',
        expiresAt: new Date(started.getTime() + 7 * 86_400_000).toISOString(),
      })
      const upgraded = await repo.findRedemptionByEmail(redemption.email, 'kids')
      expect(upgraded?.muralVisitorPolicy).toBe('trial')
      expect(upgraded?.createdAt).toEqual(started)
      expect(upgraded?.welcomeSentAt).toEqual(started)
      expect((await run(true)).exitCode).toBe(0)
      expect(calls).toHaveLength(2)
    } finally {
      server.stop(true)
    }
  }, 20_000)

  test('embaixador compartilhado conserva links públicos e separa resultados por comunidade', async () => {
    const { ambassador, code: kidsCode } = await seedCode()
    const adult = await repo.ensureAmbassadorCode({
      ambassadorId: ambassador.id,
      audience: 'adult',
      code: 'cida-adult',
    })
    if (adult?.kind !== 'ok') throw new Error('adult code missing')
    for (const [audience, code] of [
      ['kids', kidsCode],
      ['adult', adult.code],
    ] as const) {
      const { redemption } = await repo.insertRedemption({
        codeId: code.id,
        audience,
        email: `${audience}@example.com`,
        name: 'QA',
        phone: null,
      })
      await repo.markRedemptionGranted(redemption.id, new Date())
    }
    for (const audience of ['kids', 'adult'] as const) {
      const page = await repo.listAmbassadors({ audience, limit: 1, offset: 0 })
      expect(page.total).toBe(1)
      expect(page.items[0]?.id).toBe(ambassador.id)
      expect(page.items[0]?.redemptionsCompleted).toBe(1)
      expect(page.items[0]?.code).toBe(audience === 'kids' ? kidsCode.code : adult.code.code)
      expect((await repo.listAmbassadors({ audience, limit: 1, offset: 1 })).items).toHaveLength(0)
    }
    expect((await repo.findAmbassadorByToken(ambassador.pageToken))?.code).toBe(kidsCode.code)
  })

  test('campanhas: comunidade filtra antes de contar, buscar e paginar', async () => {
    const campaigns = new DrizzleCampaignRepository(connection.db)
    const base: CampaignInput = {
      name: 'Evento comum',
      publicTitle: 'Presente',
      description: '',
      context: 'event',
      code: 'unused',
      startsAt: '2026-01-01T00:00:00Z',
      endsAt: '2099-01-01T00:00:00Z',
      status: 'draft',
      channel: 'teste',
    }
    await campaigns.create({ ...base, code: 'kids-local', audience: 'kids' }, 'QA')
    await campaigns.create({ ...base, code: 'adult-local-a', audience: 'adult' }, 'QA')
    await campaigns.create({ ...base, code: 'adult-local-b', audience: 'adult' }, 'QA')
    const kids = await campaigns.list({ audience: 'kids', limit: 1, offset: 0, q: 'Evento' })
    expect(kids.total).toBe(1)
    expect(kids.items.map((item) => item.code)).toEqual(['kids-local'])
    const adult = await campaigns.list({ audience: 'adult', limit: 1, offset: 1, q: 'Evento' })
    expect(adult.total).toBe(2)
    expect(adult.items).toHaveLength(1)
    expect(adult.items[0]?.audience).toBe('adult')
    expect(
      (await campaigns.list({ audience: 'kids', limit: 25, offset: 0, q: 'adult-local' })).total,
    ).toBe(0)
  })

  test('campanha: snapshot vem da política travada; fim barra novos claims e preserva retomadas', async () => {
    const campaigns = new DrizzleCampaignRepository(connection.db)
    const input: CampaignInput = {
      name: 'Teste local',
      publicTitle: 'Encontro de famílias',
      description: 'Presente do evento',
      context: 'event',
      code: 'evento-local',
      startsAt: new Date(Date.now() - 60_000).toISOString(),
      endsAt: new Date(Date.now() + 60_000).toISOString(),
      status: 'active',
      channel: 'teste',
    }
    const campaign = await campaigns.create(input, 'Operador de teste')
    expect(campaign).not.toBeNull()
    expect(await campaigns.create(input, 'Operador de teste')).toBeNull()
    expect((await campaigns.list({ limit: 25, offset: 0 })).total).toBe(1)
    const code = await repo.findCodeByCode(input.code)
    if (!code || !campaign) throw new Error('seed')
    const claim = {
      codeId: code.id,
      email: 'familia@example.com',
      audience: 'kids' as const,
      name: 'Família',
      phone: null,
      courseSlug: 'cade-todo-mundo',
      sourceSnapshot: { kind: 'ambassador' as const, name: 'Texto desatualizado' },
    }
    const accepted = await repo.insertRedemption(claim)
    expect(accepted.redemption.sourceSnapshot).toMatchObject({
      kind: 'campaign',
      name: input.publicTitle,
      campaignId: campaign.id,
    })
    await campaigns.update(
      campaign.id,
      { ...input, status: 'ended', publicTitle: 'Título novo' },
      'Outro operador',
      campaign.updatedAt.toISOString(),
    )
    // Uma aba antiga não pode reabrir a campanha encerrada.
    let staleEdit: unknown
    try {
      await campaigns.update(campaign.id, input, 'Aba antiga', campaign.updatedAt.toISOString())
    } catch (error) {
      staleEdit = error
    }
    expect(staleEdit).toBeInstanceOf(CampaignConflictError)
    expect((await campaigns.findById(campaign.id))?.status).toBe('ended')
    let rejection: unknown
    try {
      await repo.insertRedemption({ ...claim, email: 'outra@example.com' })
    } catch (error) {
      rejection = error
    }
    expect(rejection).toBeInstanceOf(CampaignUnavailableError)
    const resumed = await repo.insertRedemption(claim)
    expect(resumed.created).toBe(false)
    expect(resumed.redemption.createdAt).toEqual(accepted.redemption.createdAt)
    expect(resumed.redemption.sourceSnapshot?.name).toBe(input.publicTitle)
    expect(await campaigns.history(campaign.id)).toHaveLength(2)
    const current = (await campaigns.findById(campaign.id))!
    const simultaneous = await Promise.allSettled([
      campaigns.update(
        campaign.id,
        { ...input, status: 'paused' },
        'Aba A',
        current.updatedAt.toISOString(),
      ),
      campaigns.update(
        campaign.id,
        { ...input, status: 'ended' },
        'Aba B',
        current.updatedAt.toISOString(),
      ),
    ])
    expect(simultaneous.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(simultaneous.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect(await campaigns.history(campaign.id)).toHaveLength(3)

    await repo.markRedemptionGranted(accepted.redemption.id, new Date())
    await acquisition({
      email: 'familia@example.com',
      kind: 'subscription',
      paymentId: '00000000-0000-4000-8000-000000000806',
      originKind: 'campaign',
      codeId: code.id,
      campaignId: campaign.id,
      amountCents: 10000n,
    })
    await repo.insertConversion({
      redemptionId: accepted.redemption.id,
      subscriberEmail: 'familia@example.com',
      audience: 'kids',
      codeId: code.id,
      ambassadorId: null,
      paymentId: '00000000-0000-4000-8000-000000000806',
      subscriptionId: null,
      offerSlug: 'comunidade-dos-criadores-anual',
      amountCents: 10000n,
      bonusCents: 0,
      status: 'unrewarded',
      paidAt: new Date(),
      maturesAt: new Date(0),
    })
    expect((await campaigns.stats(campaign.id)).conversions).toBe(1)
    expect(await qualifiedBonusRepository(connection.db).matureConversions(new Date(), 50)).toBe(0)
    expect((await repo.listConversions({ limit: 25, offset: 0 })).total).toBe(0)
    expect(
      await repo.cancelPendingConversionByPayment('00000000-0000-4000-8000-000000000806'),
    ).toEqual({
      kind: 'canceled',
    })
    await new DrizzleAcquisitionRepository(connection.db).markRefundedByPayment(
      '00000000-0000-4000-8000-000000000806',
    )
    expect((await campaigns.stats(campaign.id)).conversions).toBe(0)
    expect((await repo.listConversions({ limit: 25, offset: 0 })).total).toBe(0)
  })

  test('insertRedemption: corrida no UNIQUE(email) → exatamente 1 criada', async () => {
    const { code } = await seedCode()
    const input = {
      codeId: code.id,
      email: 'paula@example.com',
      audience: 'kids' as const,
      name: 'Paula',
      phone: null,
    }
    const results = await Promise.all([
      repo.insertRedemption(input),
      repo.insertRedemption(input),
      repo.insertRedemption(input),
    ])
    const created = results.filter((r) => r.created)
    expect(created).toHaveLength(1)
    // Sem `gift` (usos internos), a linha nasce na forma histórica sem prazo.
    expect(created[0]?.redemption.accessDurationDays).toBeNull()
    expect(created[0]?.redemption.muralVisitorPolicy).toBeNull()
    expect(created[0]?.redemption.muralVisitorGrantedAt).toBeNull()
    const ids = new Set(results.map((r) => r.redemption.id))
    expect(ids.size).toBe(1) // todos veem a MESMA linha

    await connection.sql`update referrals.scholarship_redemptions set access_duration_days = null, mural_visitor_policy = null where email = 'paula@example.com'`
    const historical = await repo.findRedemptionByEmail('paula@example.com', 'kids')
    expect(historical?.accessDurationDays).toBeNull()
    expect(historical?.muralVisitorPolicy).toBeNull()
  })

  test('vaga do presente (0011): curso para pais convive com o presente do mesmo e-mail', async () => {
    const { code } = await seedCode()
    const base = {
      codeId: code.id,
      email: 'paula@example.com',
      audience: 'kids' as const,
      name: 'Paula',
      phone: null,
    }
    const slot = 'parents:transformando-o-vilao-em-aliado'
    const curso = await repo.insertRedemption({ ...base, giftSlot: slot })
    const presente = await repo.insertRedemption(base)
    expect([curso.created, presente.created]).toEqual([true, true])
    expect(curso.redemption.giftSlot).toBe(slot)
    expect(presente.redemption.giftSlot).toBe('main')
    // Repetir cada um devolve a própria linha, sem criar outra.
    expect((await repo.insertRedemption({ ...base, giftSlot: slot })).redemption.id).toBe(
      curso.redemption.id,
    )
    expect((await repo.insertRedemption(base)).created).toBe(false)
    // Sem vaga, a busca é a do presente do público; com vaga, a do curso.
    expect((await repo.findRedemptionByEmail(base.email, 'kids'))?.id).toBe(presente.redemption.id)
    expect((await repo.findRedemptionByEmail(base.email, 'kids', slot))?.id).toBe(
      curso.redemption.id,
    )
    expect((await repo.listRedemptionsByEmail(base.email, 'kids')).map((r) => r.id)).toEqual([
      curso.redemption.id,
      presente.redemption.id,
    ])
    expect(await repo.listRedemptionsByEmail(base.email, 'adult')).toEqual([])
  })

  test('resgate por oferta grava a oferta, os dias e a política offer (0010)', async () => {
    const { code } = await seedCode()
    const { redemption } = await repo.insertRedemption({
      codeId: code.id,
      email: 'oferta@example.com',
      audience: 'kids',
      name: 'Oferta',
      phone: null,
      courseSlug: 'cade-todo-mundo',
      gift: { offerId: KIDS_GIFT_OFFER.offerId, accessDurationDays: 7 },
    })
    expect(redemption).toMatchObject({
      giftOfferId: KIDS_GIFT_OFFER.offerId,
      accessDurationDays: 7,
      muralVisitorPolicy: 'offer',
      courseSlug: 'cade-todo-mundo',
    })
    const lifetime = await repo.insertRedemption({
      codeId: code.id,
      email: 'vitalicia@example.com',
      audience: 'kids',
      name: 'Vitalícia',
      phone: null,
      gift: { offerId: KIDS_GIFT_OFFER.offerId, accessDurationDays: null },
    })
    expect(lifetime.redemption.accessDurationDays).toBeNull()
    expect(lifetime.redemption.muralVisitorPolicy).toBe('offer')
  })

  test('curso e visita ao Mural têm checkpoints persistidos independentes', async () => {
    const { code } = await seedCode()
    const { redemption } = await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'visita@example.com',
      name: 'Visita',
      phone: null,
    })
    const when = new Date()
    await repo.markCourseGranted(redemption.id, when)
    const pending = await repo.findRedemptionByEmail('visita@example.com', 'kids')
    expect(pending?.status).toBe('pending')
    expect(pending?.grantedAt?.toISOString()).toBe(when.toISOString())
    expect(pending?.muralVisitorGrantedAt).toBeNull()

    await repo.markMuralVisitorGranted(redemption.id, when)
    await repo.markRedemptionGranted(redemption.id, when)
    const completed = await repo.findRedemptionByEmail('visita@example.com', 'kids')
    expect(completed?.status).toBe('completed')
    expect(completed?.muralVisitorGrantedAt?.toISOString()).toBe(when.toISOString())
  })

  test('lease do resgate é atômico: 2 concorrentes → 1 vence', async () => {
    const { code } = await seedCode()
    const { redemption } = await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'paula@example.com',
      name: 'Paula',
      phone: null,
    })
    const now = new Date()
    const until = new Date(now.getTime() + 60_000)
    const [a, b] = await Promise.all([
      repo.acquireRedemptionLease(redemption.id, until, now),
      repo.acquireRedemptionLease(redemption.id, until, now),
    ])
    expect([a, b].filter((r) => r !== null)).toHaveLength(1)

    // Lease expirado é retomável; completed nunca é. (Date em SQL cru do
    // postgres.js estoura — gotcha do monorepo: bindar como ISO string.)
    const past = new Date(now.getTime() - 1)
    await connection.sql`update referrals.scholarship_redemptions set processing_until = ${past.toISOString()}`
    expect(await repo.acquireRedemptionLease(redemption.id, until, now)).not.toBeNull()
    await repo.markRedemptionGranted(redemption.id, now)
    await repo.releaseRedemptionLease(redemption.id)
    expect(await repo.acquireRedemptionLease(redemption.id, until, now)).toBeNull()
  })

  test('claim do welcome: só a 1ª execução vence; release reabre', async () => {
    const { code } = await seedCode()
    const { redemption } = await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'p@example.com',
      name: 'P',
      phone: null,
    })
    const now = new Date()
    const [a, b] = await Promise.all([
      repo.claimRedemptionWelcome(redemption.id, now),
      repo.claimRedemptionWelcome(redemption.id, now),
    ])
    expect([a, b].filter(Boolean)).toHaveLength(1)
    await repo.releaseRedemptionWelcome(redemption.id)
    expect(await repo.claimRedemptionWelcome(redemption.id, now)).toBe(true)
  })

  test('UNIQUE parcial de codes: 2 códigos p/ a MESMA conta → 23505', async () => {
    const accountUserId = crypto.randomUUID()
    await connection.db.insert(codes).values({
      code: 'conta-um',
      ownerKind: 'account',
      accountUserId,
      displayName: 'Fulana',
      ownerEmail: 'f@example.com',
    })
    try {
      await connection.db.insert(codes).values({
        code: 'conta-dois',
        ownerKind: 'account',
        accountUserId,
        displayName: 'Fulana',
        ownerEmail: 'f@example.com',
      })
      expect.unreachable('deveria ter violado a UNIQUE parcial')
    } catch (error) {
      expect(isUniqueViolation(error)).toBe(true)
    }
  })

  test('CHECK de owner: código account com ambassador_id junto → recusado', async () => {
    const { ambassador } = await seedCode()
    try {
      await connection.db.insert(codes).values({
        code: 'quebrado1',
        ownerKind: 'account',
        ambassadorId: ambassador.id,
        accountUserId: crypto.randomUUID(),
        displayName: 'X',
      })
      expect.unreachable('deveria ter violado o CHECK')
    } catch (error) {
      // O drizzle ≥0.44 envelopa o erro do driver — a mensagem real está na
      // cadeia de `cause` (mesma razão do isUniqueViolation).
      expect(collectErrorText(error)).toContain('codes_owner_check')
    }
  })

  test('createAmbassadorWithCode: email_exists vs code_collision (tx íntegra)', async () => {
    await seedCode()
    const sameEmail = await repo.createAmbassadorWithCode({
      name: 'Outra',
      email: 'cida@example.com',
      pageToken: crypto.randomUUID().repeat(2),
      code: 'outra-a2b3',
    })
    expect(sameEmail.kind).toBe('email_exists')

    const sameCode = await repo.createAmbassadorWithCode({
      name: 'Outra',
      email: 'outra@example.com',
      pageToken: crypto.randomUUID().repeat(2),
      code: 'cida-x7k2',
    })
    expect(sameCode.kind).toBe('code_collision')
    // O rollback da transação não pode deixar embaixador órfão.
    const { total } = await repo.listAmbassadors({ limit: 10, offset: 0 })
    expect(total).toBe(1)
  })

  test('insertInvite: UNIQUE (ambassador, e-mail) devolve a existente', async () => {
    const { ambassador, code } = await seedCode()
    const input = {
      ambassadorId: ambassador.id,
      codeId: code.id,
      inviteeName: 'Paula',
      inviteeEmail: 'paula@example.com',
    }
    const [a, b] = await Promise.all([repo.insertInvite(input), repo.insertInvite(input)])
    expect([a, b].filter((r) => r.created)).toHaveLength(1)
    expect(a.invite.id).toBe(b.invite.id)
  })

  test('getAmbassadorStats bate com o stats do findAmbassadorByToken (mesma régua)', async () => {
    // A rota "me" deixou de re-buscar pelo token só p/ ter os counts; os dois
    // caminhos precisam concordar SEMPRE, senão a Área dos pais e a página do
    // embaixador mostrariam números diferentes p/ a mesma pessoa.
    const { ambassador, code } = await seedCode()
    expect(await repo.getAmbassadorStats(ambassador.id)).toEqual({
      redemptionsCompleted: 0,
      invitesSent: 0,
    })

    const { redemption } = await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'paula@example.com',
      name: 'Paula',
      phone: null,
    })
    await repo.markRedemptionGranted(redemption.id, new Date())
    // Resgate ainda pending NÃO conta (só `completed`).
    await repo.insertRedemption({
      audience: 'kids',
      codeId: code.id,
      email: 'pendente@example.com',
      name: 'Pendente',
      phone: null,
    })
    const invite = await repo.insertInvite({
      ambassadorId: ambassador.id,
      codeId: code.id,
      inviteeName: 'Convidada',
      inviteeEmail: 'convidada@example.com',
    })
    await repo.markInviteSent(invite.invite.id, new Date())

    const stats = await repo.getAmbassadorStats(ambassador.id)
    expect(stats).toEqual({ redemptionsCompleted: 1, invitesSent: 1 })
    const byToken = await repo.findAmbassadorByToken(ambassador.pageToken)
    expect(byToken?.stats).toEqual(stats)
  })

  // ── Presente Kids e adulto (0005) ─────────────────────────────────────────

  test('UNIQUE (email, audience): um Kids e um adulto convivem; corrida no adulto → 1', async () => {
    const { ambassador, code } = await seedCode()
    const adult = await repo.ensureAmbassadorCode({
      ambassadorId: ambassador.id,
      audience: 'adult',
      code: 'cida-ad45',
    })
    if (adult?.kind !== 'ok') throw new Error('seed adulto')
    const kids = await repo.insertRedemption({
      codeId: code.id,
      audience: 'kids',
      email: 'ana@example.com',
      name: 'Ana',
      phone: null,
    })
    const input = {
      codeId: adult.code.id,
      audience: 'adult' as const,
      email: 'ana@example.com',
      name: 'Ana',
      phone: null,
      courseSlug: 'cade-todo-mundo-adulto',
    }
    const results = await Promise.all([
      repo.insertRedemption(input),
      repo.insertRedemption(input),
      repo.insertRedemption(input),
    ])
    expect(kids.created).toBe(true)
    expect(results.filter((r) => r.created)).toHaveLength(1)
    expect(new Set(results.map((r) => r.redemption.id)).size).toBe(1)
    expect(results[0]?.redemption.audience).toBe('adult')
    expect((await repo.findRedemptionByEmail('ana@example.com', 'kids'))?.id).toBe(
      kids.redemption.id,
    )
    expect((await repo.findRedemptionByEmail('ana@example.com', 'adult'))?.courseSlug).toBe(
      'cade-todo-mundo-adulto',
    )
    const both = await repo.listRedemptionsWithCodeByEmail('ana@example.com')
    expect(both.map((m) => [m.redemption.audience, m.code.audience])).toEqual([
      ['kids', 'kids'],
      ['adult', 'adult'],
    ])
  })

  test('código adulto do embaixador: corrida cria UM; colisão de código é distinguida', async () => {
    const { ambassador, code } = await seedCode()
    const results = await Promise.all(
      ['cida-a2b3', 'cida-c4d5', 'cida-e6f7', 'cida-g8h9'].map((candidate) =>
        repo.ensureAmbassadorCode({
          ambassadorId: ambassador.id,
          audience: 'adult',
          code: candidate,
        }),
      ),
    )
    const ok = results.flatMap((r) => (r?.kind === 'ok' ? [r] : []))
    expect(ok).toHaveLength(4)
    expect(ok.filter((r) => r.created)).toHaveLength(1)
    expect(new Set(ok.map((r) => r.code.id)).size).toBe(1)
    const codes = await repo.listCodesByAmbassador(ambassador.id)
    expect(codes.map((c) => c.audience)).toEqual(['kids', 'adult'])
    expect(codes[1]?.ownerEmail).toBe('cida@example.com')

    // O `code` das leituras do embaixador continua sendo o Kids (sem linha duplicada).
    expect((await repo.findAmbassadorByToken(ambassador.pageToken))?.code).toBe(code.code)
    expect((await repo.listAmbassadors({ limit: 10, offset: 0 })).items).toHaveLength(1)

    const other = await repo.createAmbassadorWithCode({
      name: 'Rui',
      email: 'rui@example.com',
      pageToken: crypto.randomUUID().repeat(2),
      code: 'rui-k2m3',
    })
    if (other.kind !== 'created') throw new Error('seed')
    expect(
      await repo.ensureAmbassadorCode({
        ambassadorId: other.ambassador.id,
        audience: 'adult',
        code: code.code,
      }),
    ).toEqual({ kind: 'code_collision' })
    expect(
      await repo.ensureAmbassadorCode({
        ambassadorId: crypto.randomUUID(),
        audience: 'adult',
        code: 'ninguem-a2b3',
      }),
    ).toBeNull()

    // Desativar o embaixador desativa os DOIS códigos.
    await repo.updateAmbassador(ambassador.id, { status: 'disabled' })
    expect((await repo.listCodesByAmbassador(ambassador.id)).map((c) => c.status)).toEqual([
      'disabled',
      'disabled',
    ])
  })

  test('CHECK de público: valor fora de kids/adult é recusado nas três tabelas', async () => {
    const { code } = await seedCode()
    const attempts = [
      () => connection.sql`update referrals.codes set panel_audience = 'pro' where id = ${code.id}`,
      () =>
        connection.sql`insert into referrals.scholarship_redemptions (code_id, email, name, audience) values (${code.id}, 'x@example.com', 'X', 'pro')`,
      () =>
        connection.sql`insert into referrals.campaigns (name, public_title, context, starts_at, ends_at, audience) values ('A', 'A', 'event', now(), now() + interval '1 day', 'pro')`,
    ]
    for (const attempt of attempts) {
      try {
        await attempt()
        expect.unreachable('deveria ter violado o CHECK de público')
      } catch (error) {
        expect(collectErrorText(error)).toContain('audience_check')
      }
    }
  })

  test('campanha: público grava no código; trava fora do rascunho sob o lock', async () => {
    const campaigns = new DrizzleCampaignRepository(connection.db)
    const input: CampaignInput = {
      name: 'Feira adulta',
      publicTitle: 'Feira de jogos',
      description: '',
      context: 'event',
      code: 'feira-adulta',
      startsAt: new Date(Date.now() - 60_000).toISOString(),
      endsAt: new Date(Date.now() + 3_600_000).toISOString(),
      status: 'draft',
      channel: 'feira',
      audience: 'adult',
    }
    const created = await campaigns.create(input, 'Operador')
    if (!created) throw new Error('seed')
    expect(created.audience).toBe('adult')
    expect((await repo.findCodeByCode('feira-adulta'))?.audience).toBe('adult')

    const kids = await campaigns.update(
      created.id,
      { ...input, audience: 'kids', status: 'active' },
      'Operador',
      created.updatedAt.toISOString(),
    )
    expect(kids?.audience).toBe('kids')
    expect((await repo.findCodeByCode('feira-adulta'))?.audience).toBe('kids')
    try {
      await campaigns.update(
        created.id,
        { ...input, audience: 'adult', status: 'active' },
        'Operador',
        kids!.updatedAt.toISOString(),
      )
      expect.unreachable('deveria travar o público')
    } catch (error) {
      expect(error).toBeInstanceOf(CampaignAudienceLockedError)
    }
    const history = await campaigns.history(created.id)
    expect(history.find((h) => h.action === 'updated')?.changes.audience).toBe('kids')

    // Voltar ao rascunho não destrava o público de uma campanha que já tem cadastro.
    const code = await repo.findCodeByCode('feira-adulta')
    await repo.insertRedemption({
      codeId: code!.id,
      email: 'ana@example.com',
      audience: 'kids',
      name: 'Ana',
      phone: null,
    })
    const draft = await campaigns.update(
      created.id,
      { ...input, audience: 'kids', status: 'draft' },
      'Operador',
      kids!.updatedAt.toISOString(),
    )
    expect(draft?.status).toBe('draft')
    try {
      await campaigns.update(
        created.id,
        { ...input, audience: 'adult', status: 'draft' },
        'Operador',
        draft!.updatedAt.toISOString(),
      )
      expect.unreachable('rascunho com cadastro deveria travar o público')
    } catch (error) {
      expect(error).toBeInstanceOf(CampaignAudienceLockedError)
    }
    expect((await repo.findCodeByCode('feira-adulta'))?.audience).toBe('kids')
  })

  test('código adulto de embaixador desativado nasce desativado', async () => {
    const { ambassador } = await seedCode()
    await repo.updateAmbassador(ambassador.id, { status: 'disabled' })
    const result = await repo.ensureAmbassadorCode({
      ambassadorId: ambassador.id,
      audience: 'adult',
      code: 'cida-z9y8',
    })
    expect(result).toMatchObject({ kind: 'ok', created: true, code: { status: 'disabled' } })
  })
})
