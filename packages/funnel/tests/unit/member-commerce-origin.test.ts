import { describe, expect, test } from 'bun:test'
import { CommerceOriginSchema } from '@sistemazero/core/commerce'
import {
  CODE_PLAN_TERMS_PATH,
  CODE_PLAN_TERMS_VERSION,
} from '../../src/content/termos-plano-codigo'
import {
  codePlanTermsFor,
  isTransientInstitutionsFailure,
} from '../../src/server/institution-enrollment'
import {
  commerceOriginKey,
  institutionEnrollmentIdsFromKeys,
} from '../../src/server/member-commerce-origin'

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
    expect(CODE_PLAN_TERMS_VERSION).toBe('plano-codigo-2026-12-01')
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

describe('lote 14: o que é falha passageira do institutions (acerto 1)', () => {
  test('5xx, tempo esgotado e 429 repetem; 4xx é definitivo', () => {
    for (const status of [500, 502, 503, 504, 429, 408])
      expect(isTransientInstitutionsFailure(status)).toBe(true)
    for (const status of [400, 403, 404, 409])
      expect(isTransientInstitutionsFailure(status)).toBe(false)
  })
})
