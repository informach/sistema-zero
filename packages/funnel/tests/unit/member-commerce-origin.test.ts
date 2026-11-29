import { describe, expect, test } from 'bun:test'
import { CommerceOriginSchema } from '@sistemazero/core/commerce'
import {
  EXTRA_PROFILE_TERMS_PATH,
  EXTRA_PROFILE_TERMS_VERSION,
  TERMOS_PERFIL_EXTRA,
} from '../../src/content/termos-perfil-extra'
import {
  CODE_PLAN_TERMS_PATH,
  CODE_PLAN_TERMS_VERSION,
} from '../../src/content/termos-plano-codigo'
import { extraProfileTermsFor } from '../../src/server/family-plan'
import {
  codePlanTermsFor,
  isTransientInstitutionsFailure,
} from '../../src/server/institution-enrollment'
import {
  commerceOriginKey,
  institutionEnrollmentIdsFromKeys,
} from '../../src/server/member-commerce-origin'
import {
  commerceClaimKey,
  extraProfileClaimKey,
  FAMILY_PLAN_CLAIM_KEY,
} from '../../src/server/member-commerce-plan-group'

const ENROLLMENT = '40000000-0000-4000-8000-0000000000e1'

describe('commerceOriginKey', () => {
  test('cada origem tem a sua chave', () => {
    expect(commerceOriginKey({ kind: 'community' })).toBe('community')
    expect(commerceOriginKey({ kind: 'promotion', offerRef: 'curso-qa' })).toBe(
      'promotion:curso-qa',
    )
    expect(commerceOriginKey({ kind: 'offer', offerRef: 'curso-qa' })).toBe('offer:curso-qa')
    expect(
      commerceOriginKey({
        kind: 'lesson',
        courseSlug: 'cade-todo-mundo',
        lessonId: '50000000-0000-4000-8000-000000000001',
        blockId: '50000000-0000-4000-8000-000000000002',
      }),
    ).toBe(
      'lesson:cade-todo-mundo:50000000-0000-4000-8000-000000000001:50000000-0000-4000-8000-000000000002',
    )
  })

  test('lote 14: a inscrição tem chave própria, antes do fallback da Comunidade', () => {
    const origin = CommerceOriginSchema.parse({
      kind: 'institution-enrollment',
      enrollmentId: ENROLLMENT,
    })
    expect(commerceOriginKey(origin)).toBe(`institution-enrollment:${ENROLLMENT}`)
    expect(commerceOriginKey(origin)).not.toBe('community')
  })

  test('os ids das inscrições saem das chaves do checkout, sem repetir e só no formato', () => {
    expect(
      institutionEnrollmentIdsFromKeys([
        'promotion:curso-qa',
        `institution-enrollment:${ENROLLMENT}`,
        `institution-enrollment:${ENROLLMENT.toUpperCase()}`,
        'institution-enrollment:nao-e-uuid',
        'community',
        'institution-enrollment:40000000-0000-4000-8000-0000000000e2',
      ]),
    ).toEqual([ENROLLMENT, '40000000-0000-4000-8000-0000000000e2'])
  })
})

describe('lote 14: o termo do plano pelo código no mini checkout', () => {
  const offer = (sku: string) => ({ slug: 'plano-familia-codigo-mensal', product: { sku } })

  test('o SKU do plano no Kids aponta o termo próprio, com a versão do funil', () => {
    expect(codePlanTermsFor(offer('plano-familia-codigo'), 'kids', 'https://sz.example')).toEqual({
      url: `https://sz.example${CODE_PLAN_TERMS_PATH}`,
      version: CODE_PLAN_TERMS_VERSION,
    })
    expect(CODE_PLAN_TERMS_VERSION).toBe('plano-codigo-2026-12-15')
    expect(CODE_PLAN_TERMS_PATH).toBe('/termos/plano-pelo-codigo')
  })

  test('outro produto ou a conta adulta: null (vale o termo da página do produto)', () => {
    expect(codePlanTermsFor(offer('comunidade-dos-criadores'), 'kids', 'https://sz.example')).toBe(
      null,
    )
    expect(codePlanTermsFor(offer('plano-familia-codigo'), 'adult', 'https://sz.example')).toBe(
      null,
    )
  })
})

describe('lote 15: as chaves da tela Planos e do perfil extra', () => {
  const CHANGE = '60000000-0000-4000-8000-000000000001'

  test('as origens novas têm chave própria, antes do fallback da Comunidade', () => {
    const plan = CommerceOriginSchema.parse({
      kind: 'family-plan',
      offerRef: 'comunidade-dos-criadores-mensal',
    })
    expect(commerceOriginKey(plan)).toBe('family-plan:comunidade-dos-criadores-mensal')
    const scheduled = CommerceOriginSchema.parse({
      kind: 'family-plan',
      offerRef: 'plano-familia-codigo-mensal',
      changeId: CHANGE,
    })
    expect(commerceOriginKey(scheduled)).toBe(`family-plan:plano-familia-codigo-mensal:${CHANGE}`)
    const slot = CommerceOriginSchema.parse({ kind: 'extra-profile', slot: 2 })
    expect(commerceOriginKey(slot)).toBe('extra-profile:2')
    for (const origin of [plan, scheduled, slot])
      expect(commerceOriginKey(origin)).not.toBe('community')
  })

  test('a reivindicação do perfil extra é por VAGA (só pela origem nova); o grupo segue o mesmo', () => {
    const extra = { id: '30000000-0000-4000-8000-0000000000e9', sku: 'perfil-extra' }
    expect(extraProfileClaimKey(1)).toBe('00000000-0000-4000-8000-0000000e0001')
    expect(extraProfileClaimKey(3)).toBe('00000000-0000-4000-8000-0000000e0003')
    expect(commerceClaimKey(extra, { kind: 'extra-profile', slot: 2 })).toBe(
      '00000000-0000-4000-8000-0000000e0002',
    )
    // O perfil extra comprado por outra origem antes do lote 15 segue com a chave do produto.
    expect(commerceClaimKey(extra, { kind: 'community' })).toBe(extra.id)
    expect(commerceClaimKey(extra)).toBe(extra.id)
    const plan = { id: '30000000-0000-4000-8000-000000000014', sku: 'comunidade-dos-criadores' }
    expect(commerceClaimKey(plan, { kind: 'family-plan', offerRef: 'x' })).toBe(
      FAMILY_PLAN_CLAIM_KEY,
    )
    // Cada vaga é um uuid válido e diferente do grupo.
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/
    for (const n of [1, 2, 3]) {
      expect(extraProfileClaimKey(n)).toMatch(uuid)
      expect(extraProfileClaimKey(n)).not.toBe(FAMILY_PLAN_CLAIM_KEY)
    }
  })

  test('o termo do perfil extra: só o SKU do perfil extra no Kids', () => {
    const offer = (sku: string) => ({ product: { sku } })
    expect(extraProfileTermsFor(offer('perfil-extra'), 'kids', 'https://sz.example')).toEqual({
      url: `https://sz.example${EXTRA_PROFILE_TERMS_PATH}`,
      version: EXTRA_PROFILE_TERMS_VERSION,
    })
    expect(EXTRA_PROFILE_TERMS_VERSION).toBe('perfil-extra-2026-12-15')
    expect(EXTRA_PROFILE_TERMS_PATH).toBe('/termos/perfil-extra')
    expect(extraProfileTermsFor(offer('perfil-extra'), 'adult', 'https://sz.example')).toBe(null)
    expect(
      extraProfileTermsFor(offer('comunidade-dos-criadores'), 'kids', 'https://sz.example'),
    ).toBe(null)
  })

  test('o termo do perfil extra diz o que existe, sem valor escrito à mão', () => {
    const texto = JSON.stringify(TERMOS_PERFIL_EXTRA)
    for (const trecho of [
      'soma 1 (uma) criança',
      'com um Plano da família ativo',
      'até 3 (três) perfis extras',
      'assinatura mensal no cartão de crédito',
      'vale até o fim do mês já pago',
      'Cancelar o Plano da família não cancela os perfis extras',
      'nenhum perfil é apagado',
      '7 (sete) dias',
    ])
      expect(texto).toContain(trecho)
    expect(texto).not.toContain('R$')
  })
})

describe('lote 14: o que é falha passageira do institutions (acerto 1)', () => {
  test('5xx, tempo esgotado e 429 repetem; 4xx é definitivo', () => {
    for (const status of [500, 502, 503, 504, 429, 408])
      expect(isTransientInstitutionsFailure(status)).toBe(true)
    for (const status of [400, 403, 404, 409])
      expect(isTransientInstitutionsFailure(status)).toBe(false)
  })
})
