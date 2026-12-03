import { expect, test } from 'bun:test'
import path from 'node:path'
import { parseSubscriptionDetail } from '../../src/infrastructure/gateways/efi/efi-cobrancas.mapper'
import {
  parseSubscriptionBillingSource,
  parseSubscriptionConfiguration,
} from '../../src/infrastructure/gateways/efi/subscription-billing-source'

const data = {
  subscription_id: 500,
  status: 'active',
  plan: { plan_id: 77, interval: 1 },
  history: [{ charge_id: 900, created_at: '2027-02-28 09:00:00', status: 'paid' }],
}

test('configuração explícita separa identidade/preço do histórico e não promove ausência ou fallback', () => {
  const raw = {
    data: {
      subscription_id: 500,
      status: 'active',
      plan: { plan_id: 77, interval: 1 },
      value: 9700,
    },
  }
  expect(parseSubscriptionConfiguration(raw)).toEqual({
    providerSubscriptionId: '500',
    providerPlanId: '77',
    intervalMonths: 1,
    status: 'ACTIVE',
    amountInCents: 9700n,
  })
  for (const value of [undefined, null, '9700', 0, -1, 9700.5, Number.MAX_SAFE_INTEGER + 1])
    expect(
      parseSubscriptionConfiguration({ data: { ...raw.data, value } })?.amountInCents,
    ).toBeUndefined()
  for (const invalid of [
    { ...raw.data, subscription_id: undefined, id: 500 },
    { ...raw.data, plan: undefined },
    { ...raw.data, plan: { id: 77, interval: 1 } },
    { ...raw.data, plan: { plan_id: 77, interval: '1' } },
    { ...raw.data, status: 'unexpected' },
    { ...raw.data, status: undefined },
  ])
    expect(parseSubscriptionConfiguration({ data: invalid })).toBeUndefined()
  expect(
    parseSubscriptionConfiguration({ data: { ...raw.data, status: 'canceled', value: undefined } })
      ?.status,
  ).toBe('CANCELED')
})
test('frações sem offset conservam o mesmo dia civil em runtimes com TZ diferentes', () => {
  const script = `
    import { parseSubscriptionBillingSource } from './src/infrastructure/gateways/efi/subscription-billing-source.ts'
    const dates = ['2027-03-01T01:30:00.123', '2027-03-01 01:30:00.1', '2027-03-01T01:30:00.12']
    console.log(JSON.stringify(dates.map(created_at => parseSubscriptionBillingSource({data:{subscription_id:500,plan:{plan_id:77,interval:1},history:[{charge_id:900,created_at}]}})?.charges[0]?.createdAt)))
  `
  for (const TZ of ['UTC', 'America/Sao_Paulo', 'Asia/Tokyo']) {
    const child = Bun.spawnSync({
      cmd: [process.execPath, '-e', script],
      cwd: path.join(import.meta.dir, '../..'),
      env: { ...process.env, TZ },
      stdout: 'pipe',
      stderr: 'pipe',
    })
    expect(child.exitCode).toBe(0)
    expect(JSON.parse(child.stdout.toString())).toEqual([
      '2027-03-01T04:30:00.123Z',
      '2027-03-01T04:30:00.100Z',
      '2027-03-01T04:30:00.120Z',
    ])
  }
})
test('projeção estrita usa ID/plano/intervalo explícitos e normaliza relógio civil sem depender do TZ', () => {
  expect(parseSubscriptionBillingSource({ data })).toEqual({
    providerSubscriptionId: '500',
    providerPlanId: '77',
    intervalMonths: 1,
    charges: [{ chargeId: '900', createdAt: '2027-02-28T12:00:00.000Z' }],
  })
  expect(
    parseSubscriptionBillingSource({
      data: { ...data, history: [{ charge_id: '900', created_at: '2027-02-28' }] },
    })?.charges[0]?.createdAt,
  ).toBe('2027-02-28T03:00:00.000Z')
  expect(
    parseSubscriptionBillingSource({
      data: { ...data, history: [{ charge_id: '900', created_at: '2027-03-01T01:30:00.000Z' }] },
    })?.charges[0]?.createdAt,
  ).toBe('2027-03-01T01:30:00.000Z')
})
test('aliases e fallback tolerantes não são promovidos a prova financeira', () => {
  for (const invalid of [
    { ...data, subscription_id: undefined, id: 500 },
    { ...data, plan: undefined },
    { ...data, plan: { plan_id: 77, interval: '1' } },
    { ...data, subscription_id: Number.MAX_SAFE_INTEGER + 1 },
    { ...data, history: [{ id: 900, created_at: '2027-02-28 09:00:00' }] },
    { ...data, history: [...data.history, ...data.history] },
    ...['2027-02-30', '2027-02-30T09:00:00Z', '2027-02-28 25:00:00', 'garbage', '2027/02/28'].map(
      (created_at) => ({ ...data, history: [{ charge_id: 900, created_at }] }),
    ),
  ]) {
    expect(parseSubscriptionBillingSource({ data: invalid })).toBeUndefined()
  }
  expect(
    parseSubscriptionDetail({ data: { status: 'active' } }, '500').providerSubscriptionId,
  ).toBe('500')
  expect(parseSubscriptionBillingSource({ data: { status: 'active' } })).toBeUndefined()
})
