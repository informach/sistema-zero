import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import postgres from 'postgres'
import { reconcileCourses } from '../../scripts/familia-avulsos'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

test.skipIf(!accessRightsDatabaseUrl)(
  'avulsos: conferir, simular, aplicar com plano atual e repetir, com rollback em divergência',
  async () => {
    const database = await openAccessRightsDatabase()
    const sql = postgres(database.url, { max: 1 })
    try {
      // Members real e as colunas lidas dos outros três serviços em banco descartável.
      await sql.unsafe(`
      create schema payments; create schema catalog; create schema funil;
      create table payments.payments(id uuid primary key,status text,paid_at timestamptz,subscription_id uuid,amount_in_cents bigint,currency text);
      create table catalog.products(id uuid primary key,kind text,fulfillment jsonb);
      create table catalog.offers(id uuid primary key,slug text,product_id uuid,pricing_mode text);
      create table funil.leads(id uuid primary key,buyer_user_id text);
      create table funil.lead_payments(payment_id uuid primary key,offer_ref text,offer_snapshot jsonb,access_period_months integer,lead_id uuid);`)
      const buyer = randomUUID()
      async function insert(
        slug: string,
        months: number | null,
        audience = 'adult',
        learner = 'child',
      ) {
        const id = randomUUID(),
          payment = randomUUID(),
          offer = randomUUID(),
          product = randomUUID()
        const start = new Date('2087-08-31T15:00:00Z')
        const policy =
          months === null
            ? { mode: 'lifetime' }
            : { mode: 'fixed', durationUnit: 'months', durationValue: months }
        const snapshot = {
          offerSlug: slug,
          productId: product,
          offerId: offer,
          courseRef: slug,
          accessPolicy: policy,
        }
        await sql`insert into catalog.products(id,kind) values(${product},'course')`
        await sql`insert into catalog.offers values(${offer},${slug},${product},'one_time')`
        await sql`insert into payments.payments values(${payment},'PAID',${start.toISOString()},null,4700,'BRL')`
        const contract = {
          offerId: offer,
          offerSlug: slug,
          termsVersion: 'v1',
          chargedPriceCents: 4700,
          currency: 'BRL',
          pricingMode: 'one_time',
          accessMode: policy.mode,
          accessDurationValue: months,
          accessDurationUnit: months === null ? null : 'months',
        }
        const lead = randomUUID()
        await sql`insert into funil.leads values(${lead},${buyer})`
        await sql`insert into funil.lead_payments values(${payment},${slug},${sql.json(contract)},null,${lead})`
        await sql`insert into members.courses(id,slug,title,status,audience,learner,created_at,updated_at) values(${randomUUID()},${slug},${slug},'published',${audience},${learner},now(),now())`
        await sql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,course_ref,source_kind,source_id,status,offer_id,snapshot,granted_at,expires_at,idempotency_key,created_at,updated_at)
        values(${id},${buyer},${product},'course','course',${slug},'payment',${payment},'active',${offer},${sql.json(snapshot)},${start.toISOString()},${start.toISOString()}::timestamptz+make_interval(months=>${months}::int),${id},now(),now())`
        return { id, payment, lead, contract }
      }
      // A existência da matrícula não basta. Uma compra paga pode perder o
      // acesso antes da hora inclusive se a data foi encurtada por engano.
      const first = await insert('curso-1', 12)
      const short = await insert('curso-2', 1)
      await insert('curso-3', null, 'kids', 'parents')
      await insert('kids', 12, 'kids')
      const old = await insert('anterior', null)
      await sql`update members.entitlements set granted_at=now()-interval '7 months' where id=${old.id}`
      await sql`update payments.payments set paid_at=now()-interval '7 months' where id=${old.payment}`
      for (const status of ['pending', 'revoked', 'expired']) {
        await sql`update members.entitlements set status=${status} where id=${first.id}`
        const review = await reconcileCourses(sql, 'local')
        expect(review).toMatchObject({ revisar: 1, inativasParaRevisar: 1, semMatricula: 0 })
        await expect(reconcileCourses(sql, 'local', review.digest)).rejects.toThrow('pendências')
      }
      await sql`update members.entitlements set status='active', granted_at=now()-interval '2 months',
        expires_at=now()-interval '1 day' where id=${first.id}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        revisar: 1,
        inativasParaRevisar: 1,
      })
      await sql`update members.entitlements set granted_at='2087-08-31T15:00:00Z',
        expires_at='2088-08-31T15:00:00Z' where id=${first.id}`
      // Uma recompra com início diferido não pode vencer na data da compra inicial.
      await sql`update members.entitlements set status='expired', granted_at=now()-interval '8 months',
        snapshot=snapshot || jsonb_build_object('accessStartsAt',now()-interval '1 month')
        where id=${first.id}`
      expect((await reconcileCourses(sql, 'local')).inativasParaRevisar).toBe(1)
      await sql`update members.entitlements set status='active', granted_at='2087-08-31T15:00:00Z',
        snapshot=snapshot-'accessStartsAt' where id=${first.id}`
      const natural = await insert('fim-natural', 1)
      await sql`update members.entitlements set status='expired',
        granted_at=now()-interval '2 months',
        expires_at=now()-interval '1 month' where id=${natural.id}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({ encerrada: 1, revisar: 0 })
      await sql`update members.entitlements set subscription_id='assinatura' where id=${natural.id}`
      expect((await reconcileCourses(sql, 'local')).semMatricula).toBe(1)
      await sql`update catalog.products set kind='legado', fulfillment='{"accessType":"course"}'
        where id=(select product_id from members.entitlements where id=${natural.id})`
      expect((await reconcileCourses(sql, 'local')).semMatricula).toBe(1)
      await sql`update members.entitlements set subscription_id=null where id=${natural.id}`
      const plan = await reconcileCourses(sql, 'local')
      expect(plan).toMatchObject({
        applied: false,
        limitar: 3,
        vencemNoCorte: 1,
        manter: 1,
        fora: 1,
        revisar: 0,
        semMatricula: 0,
      })
      await sql`update payments.payments set status='REFUNDED' where id=${first.payment}`
      const blocked = await reconcileCourses(sql, 'local')
      expect(blocked.revisar).toBe(1)
      await expect(reconcileCourses(sql, 'local', blocked.digest)).rejects.toThrow()
      await sql`update payments.payments set status='PAID' where id=${first.payment}`
      await sql`update members.entitlements set version=version+1 where id=${first.id}`
      await expect(reconcileCourses(sql, 'local', plan.digest)).rejects.toThrow()
      expect((await reconcileCourses(sql, 'local')).revisar).toBe(1)
      await sql`update members.entitlements set version=0 where id=${first.id}`
      await sql`update funil.lead_payments set access_period_months=1 where payment_id=${first.payment}`
      expect((await reconcileCourses(sql, 'local')).revisar).toBe(1)
      await sql`update funil.lead_payments set access_period_months=null where payment_id=${first.payment}`
      // Não limitar acesso da conta errada nem inferir o contrato pelo preço de hoje.
      await sql`update funil.leads set buyer_user_id=${randomUUID()} where id=${first.lead}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        revisar: 1,
        titularNaoConfirmado: 1,
      })
      await expect(reconcileCourses(sql, 'local', plan.digest)).rejects.toThrow('pendências')
      await sql`update funil.leads set buyer_user_id=${buyer} where id=${first.lead}`
      await sql`update funil.lead_payments set offer_snapshot=null where payment_id=${first.payment}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        revisar: 1,
        termosAusentes: 1,
        valorNaoConfirmado: 1,
      })
      await sql`update funil.lead_payments set offer_snapshot=${sql.json({ ...first.contract, termsVersion: '   ' })} where payment_id=${first.payment}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        revisar: 1,
        termosAusentes: 1,
        valorNaoConfirmado: 0,
      })
      await sql`update funil.lead_payments set offer_snapshot=${sql.json({ ...first.contract, chargedPriceCents: 4699 })} where payment_id=${first.payment}`
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        revisar: 1,
        valorNaoConfirmado: 1,
      })
      await sql`update funil.lead_payments set offer_snapshot=${sql.json({ ...first.contract, termsVersion: 'v2' })} where payment_id=${first.payment}`
      await expect(reconcileCourses(sql, 'local', plan.digest)).rejects.toThrow('Plano alterado')
      await sql`update funil.lead_payments set offer_snapshot=${sql.json(first.contract)} where payment_id=${first.payment}`
      const current = await reconcileCourses(sql, 'local')
      expect(current.limitar).toBe(3)
      await expect(reconcileCourses(sql, 'local', current.digest)).rejects.toThrow(
        'AVULSOS_RECEIPT_PATH',
      )
      const receipt = join(tmpdir(), randomUUID())
      expect((await reconcileCourses(sql, 'local', current.digest, receipt)).applied).toBe(true)
      try {
        const saved = JSON.parse(readFileSync(receipt, 'utf8'))
        expect(saved.digest).toBe(current.digest)
        expect(saved.changes).toHaveLength(3)
        expect(saved.changes).toContainEqual({
          id: first.id,
          before: { version: 0, expiresAt: '2088-08-31T15:00:00.000Z' },
          expected: { version: 1, expiresAt: '2088-02-29T15:00:00.000Z' },
        })
      } finally {
        unlinkSync(receipt)
      }
      const [shorter] =
        await sql`select expires_at,version from members.entitlements where id=${short.id}`
      expect(shorter?.expires_at.toISOString()).toBe('2087-09-30T15:00:00.000Z')
      expect(shorter?.version).toBe(0)
      const [ended] =
        await sql`select expires_at <= now() as ended from members.entitlements where id=${old.id}`
      expect(ended?.ended).toBe(true)
      const [updated] =
        await sql`select expires_at,snapshot from members.entitlements where id=${first.id}`
      expect(updated?.expires_at.toISOString()).toBe('2088-02-29T15:00:00.000Z')
      expect(updated?.snapshot.accessPolicy.durationValue).toBe(12)
      expect(await reconcileCourses(sql, 'local')).toMatchObject({
        manter: 3,
        limitar: 0,
        revisar: 0,
        fora: 1,
      })
      await sql`delete from members.entitlements where id=${first.id}`
      expect((await reconcileCourses(sql, 'local')).semMatricula).toBe(1)
    } finally {
      await sql.end()
      await database.close()
    }
  },
  60_000,
)
