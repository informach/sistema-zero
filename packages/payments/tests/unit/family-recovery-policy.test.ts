import { expect, test } from 'bun:test'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import { FAMILY_SUBSCRIPTION_RULES } from '@sistemazero/core/family-commerce'
import {
  isFamilyOrderSubscription,
  verifiedBillingAudience,
} from '../../src/domain/subscription-recovery/billing-audience'
import { SubscriptionRecoveryCase } from '../../src/domain/subscription-recovery/recovery-case'
import { recoveryNoticeTemplateKey } from '../../src/domain/subscription-recovery/recovery-notice.port'
import {
  DAY_MS,
  familyRecoveryPolicy,
  INITIAL_RECOVERY_POLICY,
  type RecoveryPolicy,
  recoveryPolicyForSubscription,
  snapshotRecoveryPolicy,
} from '../../src/domain/subscription-recovery/recovery-policy'

// Proposta Família (03/12/2026), "Falha na renovação": até 7 dias de carência após o fim pago,
// tentativas nos dias 0, 3 e 7, sem cobrança duplicada nem cancelamento precoce.

const familyMetadata = {
  billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
  familyOrderId: '30000000-0000-4000-8000-000000000001',
  chargeId: '40000000-0000-4000-8000-000000000001',
}

test('carência familiar: janela de 7 dias, lembrete no dia 3 e a versão da política vigente', () => {
  const policy = familyRecoveryPolicy({ ...INITIAL_RECOVERY_POLICY, version: 4 })
  expect(policy).toEqual({ version: 4, windowDays: 7, reminderDays: [3], program: 'family' })
  expect(policy.windowDays).toBe(FAMILY_SUBSCRIPTION_RULES.graceDays)
  expect(Object.isFrozen(policy)).toBe(true)
})

test('o retrato da política preserva o programa familiar e recusa programa desconhecido', () => {
  const family = familyRecoveryPolicy(INITIAL_RECOVERY_POLICY)
  expect(snapshotRecoveryPolicy(family)).toEqual(family)
  expect(snapshotRecoveryPolicy(INITIAL_RECOVERY_POLICY)).not.toHaveProperty('program')
  expect(() =>
    snapshotRecoveryPolicy({
      ...INITIAL_RECOVERY_POLICY,
      program: 'school',
    } as unknown as RecoveryPolicy),
  ).toThrow()
})

test('assinatura do pedido familiar é do adulto responsável; origem forjada não vale', () => {
  expect(isFamilyOrderSubscription(familyMetadata)).toBe(true)
  expect(verifiedBillingAudience(familyMetadata)).toBe('adult')
  expect(isFamilyOrderSubscription({ ...familyMetadata, familyOrderId: 'não-é-uuid' })).toBe(false)
  expect(isFamilyOrderSubscription({ ...familyMetadata, billingAudienceSource: 'browser' })).toBe(
    false,
  )
  expect(isFamilyOrderSubscription({ familyOrderId: familyMetadata.familyOrderId })).toBe(false)
  expect(verifiedBillingAudience({ familyOrderId: familyMetadata.familyOrderId })).toBeNull()
})

test('cada assinatura congela a política certa: familiar no pedido da família, a vigente nas outras', () => {
  expect(recoveryPolicyForSubscription(INITIAL_RECOVERY_POLICY, familyMetadata)).toMatchObject({
    program: 'family',
    reminderDays: [3],
  })
  expect(recoveryPolicyForSubscription(INITIAL_RECOVERY_POLICY, { billingAudience: 'kids' })).toBe(
    INITIAL_RECOVERY_POLICY,
  )
})

test('caso familiar: aviso no dia 0, lembrete no 3 e releitura da operadora no 7', () => {
  const start = new Date('2026-12-04T12:00:00Z')
  const atDay = (days: number) => new Date(start.getTime() + days * DAY_MS)
  const item = SubscriptionRecoveryCase.open({
    subscriptionId: 'sub-familia',
    consumerId: 'funnel',
    providerSubscriptionId: 'provider-familia',
    paymentId: 'payment-familia',
    providerPaymentId: 'charge-familia',
    audience: 'adult',
    amountInCents: 29700n,
    firstFailureAt: start,
    now: start,
    policy: familyRecoveryPolicy(INITIAL_RECOVERY_POLICY),
  })
  expect(item.nextStep(start)).toEqual({ kind: 'INITIAL_NOTICE' })
  item.acceptInitialNotice('notice-familia', start, start)
  expect(item.toSnapshot().deadlineAt).toEqual(atDay(7))
  expect(item.nextStep(atDay(2))).toBeNull()
  expect(item.nextStep(atDay(3))).toEqual({ kind: 'REMINDER', day: 3 })
  item.acceptReminder(3, atDay(3))
  expect(item.nextStep(atDay(6))).toBeNull()
  expect(item.nextStep(atDay(7))).toEqual({ kind: 'CHECK_CANCELLATION' })
})

test('aviso da família usa os modelos próprios; os outros seguem o público', () => {
  const family = familyRecoveryPolicy(INITIAL_RECOVERY_POLICY)
  expect(recoveryNoticeTemplateKey(family, 'adult', 'INITIAL')).toBe('recovery-family-initial')
  expect(recoveryNoticeTemplateKey(family, 'adult', 'CANCELED')).toBe('recovery-family-canceled')
  expect(recoveryNoticeTemplateKey(INITIAL_RECOVERY_POLICY, 'kids', 'REMINDER')).toBe(
    'recovery-kids-reminder',
  )
  expect(recoveryNoticeTemplateKey(INITIAL_RECOVERY_POLICY, 'adult', 'RECOVERED')).toBe(
    'recovery-adult-recovered',
  )
})

test('recusa na véspera e aviso atrasado mantêm a carência do período pago', () => {
  const start = new Date('2027-04-28T03:00:00Z')
  const atDay = (days: number) => new Date(start.getTime() + days * DAY_MS)
  const open = () =>
    SubscriptionRecoveryCase.open({
      subscriptionId: 'family',
      consumerId: 'funnel',
      providerSubscriptionId: 'efi',
      paymentId: 'payment',
      providerPaymentId: 'charge',
      audience: 'adult',
      amountInCents: 29700n,
      firstFailureAt: atDay(-1),
      now: atDay(-1),
      policy: {
        ...familyRecoveryPolicy(INITIAL_RECOVERY_POLICY),
        paidThrough: start.toISOString(),
      },
    })
  const item = open()
  expect(item.nextStep(atDay(-1))).toBeNull()
  expect(item.toSnapshot().nextActionAt).toEqual(start)
  item.acceptInitialNotice('msg', atDay(1), atDay(1))
  expect(item.toSnapshot().nextActionAt).toEqual(atDay(3))
  expect(item.toSnapshot().deadlineAt).toEqual(atDay(7))
  const loaded = SubscriptionRecoveryCase.restore(item.toSnapshot())
  expect(loaded.nextStep(atDay(3))).toEqual({ kind: 'REMINDER', day: 3 })
  loaded.acceptReminder(3, atDay(3))
  expect(loaded.nextStep(new Date(atDay(7).getTime() - 1))).toBeNull()
  expect(loaded.nextStep(atDay(7))).toEqual({ kind: 'CHECK_CANCELLATION' })
  expect(() =>
    SubscriptionRecoveryCase.restore({ ...loaded.toSnapshot(), deadlineAt: atDay(8) }),
  ).toThrow()
  const late = open()
  late.acceptInitialNotice('msg', atDay(4), atDay(4))
  expect(late.toSnapshot().nextActionAt).toEqual(atDay(7))
  expect(late.nextStep(atDay(4))).toBeNull()
  const missed = open()
  missed.acceptInitialNotice('msg', atDay(7), atDay(7))
  expect(missed.state).toBe('MANUAL_REVIEW')
  expect(missed.nextStep(atDay(8))).toBeNull()
})
