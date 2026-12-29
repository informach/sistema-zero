/** Casos de contrato documental, sem executar serviços ou afirmar preço publicado. */
import type {
  ActivityAttempt,
  ActivityLibrary,
  ProjectImportProposal,
  PurchasedOfferSnapshotV2,
} from '../proposta-tecnica/contratos'

/** Temas ilustrativos de um catálogo administrável, sem lista fechada no contrato. */
export const librariesByTopic = [
  { id: 'library-math', slug: 'matematica', title: 'Matemática', description: 'Exemplo de tema.' },
  {
    id: 'library-language',
    slug: 'portugues',
    title: 'Português',
    description: 'Exemplo de tema.',
  },
  {
    id: 'library-social',
    slug: 'socioemocional',
    title: 'Socioemocional',
    description: 'Exemplo de tema.',
  },
  {
    id: 'library-biblical',
    slug: 'questoes-biblicas',
    title: 'Questões bíblicas',
    description: 'Exemplo de tema.',
  },
] satisfies readonly ActivityLibrary[]

type Component = PurchasedOfferSnapshotV2['components'][number]
const terms = {
  productId: 'product-a',
  offerId: 'offer-a',
  offerRevision: 1,
  termsVersion: 'terms-a',
  termsSha256: 'a'.repeat(64),
  acceptanceRecordRef: 'acceptance-a',
  acceptedAt: '2026-11-29T12:00:00Z',
} as const

export const monthlyComponent = {
  id: 'component-monthly',
  description: 'Exemplo mensal',
  grossCents: 10000,
  discountCents: 0,
  netCents: 10000,
  sourceOffer: terms,
  resources: [{ kind: 'journey', audience: 'kids' }],
  actions: ['start', 'continue'],
  profileCapacity: 2,
  acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
  duration: { kind: 'billing_cycle', intervalMonths: 1 },
  occurrencePriceAllocations: [],
  billingAgreementRef: 'agreement-monthly',
  autoRenew: true,
  guaranteeDays: 7,
  refundPolicyVersion: 'refund-a',
  profileAllocationPolicyVersion: 'allocation-a',
  fulfillmentPolicyVersion: 'fulfillment-a',
} satisfies Component

export const workshopComponent = {
  ...monthlyComponent,
  id: 'component-workshop',
  description: 'Exemplo de ingresso por encontro',
  sourceOffer: { ...terms, productId: 'product-b', offerId: 'offer-b', termsVersion: 'terms-b' },
  profileCapacity: 1,
  resources: [
    {
      kind: 'official_workshop_participation',
      occurrenceId: 'occurrence-1',
      participantId: 'participant-1',
    },
  ],
  acquisition: {
    kind: 'scheduled_license',
    startsAt: '2026-12-01T12:00:00Z',
    endsAt: '2027-01-01T12:00:00Z',
  },
  duration: {
    kind: 'workshop_occurrences',
    offeringId: 'offering-1',
    occurrenceIds: ['occurrence-1'],
    preparationStartsAt: '2026-12-01T12:00:00Z',
    continuationEndsAt: '2027-01-01T12:00:00Z',
    exportEndsAt: '2027-03-02T12:00:00Z',
  },
  occurrencePriceAllocations: [{ occurrenceId: 'occurrence-1', netCents: 10000 }],
  billingAgreementRef: null,
  autoRenew: false,
} satisfies Component

export const mixedComponents: readonly Component[] = [monthlyComponent, workshopComponent]
export const pendingValidation = {
  state: 'closed_pending_validation',
  completedAt: null,
} satisfies Pick<ActivityAttempt, 'state' | 'completedAt'>
export const approvedImport = {
  id: 'proposal-1',
  profileId: 'profile-1',
  familyId: 'family-1',
  version: 1,
  source: { projectId: 'source-project', savedRevision: 2, sha256: 'b'.repeat(64) },
  target: {
    kind: 'journey_execution',
    executionId: 'execution-1',
    workshopBindingId: 'binding-1',
    publicationRevisionId: 'publication-1',
    expectedTargetVersion: 1,
  },
  createdByAccountId: 'guardian-1',
  createdAt: '2026-11-29T12:00:00Z',
  expiresAt: '2026-11-30T12:00:00Z',
  approvalDecisionRef: 'decision-1',
  approvedByAccountId: 'guardian-1',
  approvedAt: '2026-11-29T12:01:00Z',
  state: 'approved',
  consumption: null,
} satisfies ProjectImportProposal
