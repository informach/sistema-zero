/**
 * Contratos públicos PROPOSTOS. Não importados pelo aplicativo.
 * Fonte canônica: capítulos 01–09 desta especificação, revisão integrada 7.
 * IDs/datas/hashes são validados na borda por schemas de runtime do Core.
 * Campos readonly evitam confundir documento publicado com rascunho mutável.
 */
export type Id = string
export type Instant = string // ISO-8601 UTC, validado no schema.
export type Sha256 = string // 64 caracteres hexadecimais.
export type Cents = number // Inteiro não negativo, BRL.
export type Version = number // Inteiro positivo.

export type LearnerIdentity = Readonly<{
  profileId: Id
  admission: 'pending' | 'ready'
  custody:
    | Readonly<{ kind: 'family_account'; familyId: Id }>
    | Readonly<{ kind: 'institutional_provisional'; institutionId: Id; registrationId: Id }>
    | Readonly<{ kind: 'recovery_pending'; recoveryCaseId: Id }>
}>

/** Resultado mínimo por finalidade; prova bruta permanece privada no Auth. */
export type AgeAssuranceDecision = Readonly<{
  id: Id
  subject: Readonly<{ kind: 'account'; accountId: Id } | { kind: 'profile'; profileId: Id }>
  purpose: string
  methodRef: Id
  evidenceRef: Id
  policyVersion: string
  state: 'confirmed' | 'inconclusive' | 'expired' | 'revoked'
  ageBand: 'under_13' | '13_to_15' | '16_to_17' | 'adult' | null
  confidence: 'insufficient' | 'sufficient'
  assessedAt: Instant
  expiresAt: Instant
  guardianAuthorityDecisionRef: Id | null // Ser adulto não comprova responsabilidade pela criança.
}>

/** Resolvido no servidor. Não aceitar este objeto do navegador como prova. */
export type VerifiedActor = Readonly<{
  actorId: Id
  sessionId: Id
  familyId: Id | null
  kind: 'adult' | 'learner' | 'service'
  effectiveProfileId: Id | null
  supportCaseId: Id | null
  authorizationVersion: Version
}>

export type ActivityOrigin =
  | Readonly<{ kind: 'family_library'; familyId: Id; libraryLicenseId: Id }>
  | Readonly<{
      kind: 'workshop'
      owner: WorkshopOwner
      workshopEnrollmentId: Id
      contentItemId: Id
    }>
  | Readonly<{
      kind: 'institution_assignment'
      institutionId: Id
      enrollmentId: Id
      assignmentId: Id
      recipientId: Id
    }>

export type JourneyOrigin =
  | Readonly<{ kind: 'self_directed'; profileId: Id }>
  | Readonly<{
      kind: 'course_assignment'
      institutionId: Id
      assignmentId: Id
      recipientId: Id
      coursePublicationRevisionId: Id
    }>

export type JourneyExecution = Readonly<{
  id: Id
  profileId: Id
  courseId: Id
  coursePublicationRevisionId: Id
  origin: JourneyOrigin
  version: Version
  createdAt: Instant
}>

/** É um seletor de origem; Members valida destinatário e resolve a execução. */
export type ResolveJourneyExecutionCommand = Readonly<{
  courseId: Id
  selection: Readonly<{ kind: 'self_directed' } | { kind: 'assignment'; recipientId: Id }>
  importProposalId?: Id
}>

export type LearningContext =
  | Readonly<{
      kind: 'journey'
      executionId: Id
      origin: JourneyOrigin
      coursePublicationRevisionId: Id
      lessonId: Id
      blockId: Id
    }>
  | Readonly<{
      kind: 'workshop'
      owner: WorkshopOwner
      offeringId: Id
      occurrenceId: Id
      workshopEnrollmentId: Id
      contentItemId: Id
      deliveryMode: 'onsite' | 'online_live'
    }>
  | Readonly<{
      kind: 'assignment_variation'
      institutionId: Id
      assignmentId: Id
      recipientId: Id
      variationRevisionId: Id
      responseId: Id
    }>
  | Readonly<{
      kind: 'activity'
      activityId: Id
      revisionId: Id
      variantId: Id
      attemptId: Id
      origin: ActivityOrigin
    }>

export type ResourceRef =
  | Readonly<{ kind: 'journey'; audience: 'kids' | 'adult' }>
  | Readonly<{ kind: 'course'; courseId: Id }>
  | Readonly<{ kind: 'journey_execution'; executionId: Id }>
  | Readonly<{ kind: 'free_tool'; tool: 'studio' | 'pinta' | 'molda' | 'pensa' }>
  | Readonly<{ kind: 'activity_library'; libraryId: Id; catalogAudience: 'family' | 'institution' }>
  | Readonly<{ kind: 'legacy_collection'; editionId: Id }>
  | Readonly<{ kind: 'profile_native'; profileId: Id; feature: 'avatar' | 'personal_room' }>
  | Readonly<{ kind: 'activity_attempt'; attemptId: Id }>
  | Readonly<{ kind: 'assignment_variation_response'; responseId: Id }>
  | Readonly<{ kind: 'community'; spaceId: Id; institutionId: Id | null }>
  | Readonly<{ kind: 'assignment_report'; institutionId: Id; assignmentId: Id }>
  | Readonly<{ kind: 'workshop_package'; institutionId: Id; packageContractId: Id }>
  | Readonly<{ kind: 'workshop_occurrence'; occurrenceId: Id }>
  | Readonly<{ kind: 'official_workshop_participation'; occurrenceId: Id; participantId: Id }>
  | Readonly<{ kind: 'official_workshop_group'; groupBookingId: Id; offeringId: Id }>
  | Readonly<{ kind: 'arquipelago'; worldRef: 'vagalume' }>

export type AccessAction =
  | 'start'
  | 'continue'
  | 'edit'
  | 'execute'
  | 'read'
  | 'export'
  | 'publish'
  | 'assist'
  | 'mediate'
  | 'manage'

export type AccessGrant = Readonly<{
  id: Id
  beneficiary: Readonly<
    | { kind: 'profile'; profileId: Id }
    | { kind: 'family'; familyId: Id }
    | { kind: 'institution'; institutionId: Id }
  >
  source: Readonly<{
    kind:
      | 'purchase'
      | 'institution_contract'
      | 'institution_link'
      | 'scholarship'
      | 'manual'
      | 'legacy'
    id: Id
    version: Version
  }>
  resource: ResourceRef
  actions: readonly AccessAction[]
  startsAt: Instant
  endsAt: Instant | null
  policyVersion: string
  status: 'active' | 'revoked'
}>

export type AccessDecision =
  | Readonly<{
      status: 'allowed'
      authority: 'license' | 'native_profile' | 'institutional_delegation'
      sourceGrantIds: readonly Id[]
      actions: readonly AccessAction[]
      validUntil: Instant
      authorizationVersion: Version
    }>
  | Readonly<{
      status: 'denied'
      reason:
        | 'not_covered'
        | 'expired'
        | 'revoked'
        | 'not_assigned'
        | 'policy_blocked'
        | 'admission_pending'
    }>
  | Readonly<{
      status: 'temporarily_unavailable'
      reason: 'identity_unavailable' | 'license_unavailable' | 'runtime_unavailable'
      retryAfterSeconds: number
    }>

export type MaterialRef = Readonly<{
  assetId: Id
  sha256: Sha256
  audience: 'learner' | 'guardian' | 'teacher' | 'professional' | 'reviewer'
  mimeType: string
  licenseRef: string
}>

export type ObjectiveDefinition = Readonly<{
  id: Id
  statement: string
  source: 'system_check' | 'mediator_confirmation' | 'learner_declaration'
  attribution: 'prepared_in_baseline' | 'expected_contribution'
  existingEvaluatorRuleRef: string | null
  rubricRef: string | null
}>

/** Regras e referências resolvem revisões imutáveis. */
export type CompletionRule =
  | Readonly<{ id: Id; kind: 'all' | 'any'; rules: readonly CompletionRule[] }>
  | Readonly<{ id: Id; kind: 'system_check'; objectiveId: Id }>
  | Readonly<{
      id: Id
      kind: 'authorized_confirmation'
      rubricRevisionId: Id
      roles: readonly ('guardian' | 'teacher' | 'professional')[]
    }>
  | Readonly<{ id: Id; kind: 'learner_declaration'; promptRevisionId: Id }>

export type ActivityStep = Readonly<{
  id: Id
  learnerDocumentRef: Id // Instruções/blocos publicáveis imutáveis, nunca só a regra de conclusão.
  stage: 'explore' | 'create' | 'test' | 'play' | 'close'
  required: boolean
  prerequisites: readonly Id[]
  completion: CompletionRule
}>

/** Publicação solicita restrições; só o host verificado concede operações. */
export type WorkshopBinding = Readonly<{
  id: Id
  tool: 'studio' | 'pinta' | 'molda' | 'pensa'
  baselineAssetId: Id
  baselineSha256: Sha256
  environmentReleaseRef: string
  curationDocumentRef: Id // Validado pelo schema canônico da oficina, ex. StudioProjectCurationSchema.
  extensionReleases: readonly Readonly<{ id: string; version: string }>[]
  localOperations: readonly ('edit' | 'execute' | 'pause' | 'export_source' | 'assist')[]
}>

export type ActivityVariant = Readonly<{
  id: Id
  authorship: 'build' | 'complete' | 'adapt'
  preparedComponents: readonly string[]
  expectedContribution: string
  meaningfulChoices: readonly string[]
  prerequisites: readonly string[]
  familiarizationRef: Id | null
  supports: readonly string[]
  workshops: readonly WorkshopBinding[]
  steps: readonly ActivityStep[]
  objectives: readonly ObjectiveDefinition[]
  estimatedMinutes: Readonly<{
    explore: number
    create: number
    test: number
    play: number
    close: number
  }>
  suitableForHome: boolean
}>

/** Bibliotecas cadastradas pelo Sistema Zero; tema e quantidade não são enums do produto. */
export type ActivityLibrary = Readonly<{
  id: Id
  slug: string
  title: string
  description: string
}>

export type ActivityRevision = Readonly<{
  id: Id
  publicationFichaRef: Id // Manifesto aprovado com propósito, guias, mediação, acessibilidade, direitos e contingência.
  activityId: Id
  number: Version
  contentSha256: Sha256
  libraryId: Id
  title: string
  mainObjective: string
  audienceDescription: string
  communicationRequirements: readonly string[]
  curriculumAssociations: readonly Readonly<{
    document: string
    edition: string
    code: string
    officialText: string
    relevantScope: string
    reviewerId: Id
    reviewedAt: Instant
  }>[]
  variants: readonly ActivityVariant[]
  materials: readonly MaterialRef[]
  publishedAt: Instant
  approvedBy: readonly Id[]
}>

export type CollectionEdition = Readonly<{
  id: Id
  collectionId: Id
  title: string
  version: Version
  items: readonly Readonly<{ activityId: Id; revisionId: Id; variantIds: readonly Id[] }>[]
  promisedItemCount: number
  audienceDescription: string
  updatePolicy: 'pinned_with_explicit_equivalent_replacement'
}>

/** Coleção é curadoria ou legado; a oferta atual é acervo dinâmico completo. */
export type LibraryLicense = Readonly<{
  id: Id
  libraryId: Id
  catalogAudience: 'family' | 'institution'
  owner: Readonly<{ kind: 'family'; familyId: Id } | { kind: 'institution'; institutionId: Id }>
  profileCapacity: number
  includesNewPublicationsWhileActive: true
  startsAt: Instant
  endsAt: Instant
  policyVersion: string
}>

export type AssignmentContentRef =
  | Readonly<{
      kind: 'course'
      courseId: Id
      coursePublicationRevisionId: Id
      priorCompletion:
        | Readonly<{ kind: 'accept_prior' }>
        | Readonly<{ kind: 'require_variation'; variationRevisionId: Id }>
    }>
  | Readonly<{ kind: 'activity_revision'; activityId: Id; revisionId: Id; variantId: Id }>

export type PublishAssignmentCommand = Readonly<{
  assignmentId: Id
  expectedVersion: Version
  content: AssignmentContentRef
  target: Readonly<{ kind: 'class'; classId: Id } | { kind: 'profiles'; profileIds: readonly Id[] }>
  instructions: string
  dueAt: Instant | null
  mediatorIds: readonly Id[]
  recipientOverrides: readonly Readonly<{
    profileId: Id
    initialVariantId: Id
    allowedSuccessorVariantIds: readonly Id[]
  }>[]
}>

/** Pedido não contém permissões ou instituição autoatribuídas. */
export type StartAttemptCommand = Readonly<{
  revisionId: Id
  variantId: Id
  origin:
    | Readonly<{ kind: 'family_library'; libraryLicenseId: Id }>
    | Readonly<{ kind: 'assignment'; recipientId: Id }>
    | Readonly<{ kind: 'workshop_enrollment'; enrollmentId: Id; contentItemId: Id }>
  importProposalId?: Id
}>

export type ActivityAttempt = Readonly<{
  id: Id
  profileId: Id
  revisionId: Id
  variantId: Id
  origin: ActivityOrigin
  state:
    | 'created'
    | 'in_progress'
    | 'paused'
    | 'ready_for_review'
    | 'completed'
    | 'closed_pending_validation'
    | 'abandoned'
    | 'blocked_by_policy'
  version: Version
  startedAt: Instant
  completedAt: Instant | null
  completionMode: 'independent' | 'with_support' | null
  predecessorAttemptId: Id | null
  sharedSessionId: Id | null
  continuationEndsAt: Instant | null
  exportEndsAt: Instant | null
}>

/** O alvo é resolvido contra o manifesto publicado, não contra um owner enviado pelo browser. */
export type ProjectImportTarget = Readonly<{
  workshopBindingId: Id
  publicationRevisionId: Id
  expectedTargetVersion: Version
}> &
  Readonly<
    | { kind: 'journey_execution'; executionId: Id }
    | { kind: 'assignment_recipient'; institutionId: Id; assignmentId: Id; recipientId: Id }
    | { kind: 'workshop_enrollment_item'; enrollmentId: Id; contentItemId: Id }
  >

export type ProjectImportProposal = Readonly<{
  id: Id
  profileId: Id
  familyId: Id
  version: Version
  source: Readonly<{ projectId: Id; savedRevision: Version; sha256: Sha256 }>
  target: ProjectImportTarget
  createdByAccountId: Id
  createdAt: Instant
  expiresAt: Instant
  approvalDecisionRef: Id | null
  approvedByAccountId: Id | null
  approvedAt: Instant | null
  state: 'proposed' | 'approved' | 'consuming' | 'consumed' | 'declined' | 'expired' | 'revoked'
  consumption: Readonly<{
    operationId: Id
    derivedProjectId: Id | null
    consumedAt: Instant | null
  }> | null
}>

export type AssignmentVariationRevision = Readonly<{
  id: Id
  courseId: Id
  instructions: string
  rubricRevisionId: Id
  allowedResponses: readonly ('project' | 'explanation' | 'mediated_demonstration')[]
  projectWorkshop: WorkshopBinding | null
  objectives: readonly ObjectiveDefinition[]
  completion: CompletionRule
}>

export type AssignmentVariationResponse = Readonly<{
  id: Id
  profileId: Id
  institutionId: Id
  assignmentId: Id
  recipientId: Id
  variationRevisionId: Id
  version: Version
  artifact: Readonly<
    | { kind: 'project'; projectId: Id; savedRevision: Version }
    | { kind: 'explanation'; protectedResponseRef: Id }
    | { kind: 'mediated_demonstration'; recordRef: Id }
  >
  state: 'draft' | 'submitted' | 'accepted' | 'needs_adjustment'
  evaluatedBy: Id | null
  evaluatedAt: Instant | null
}>

export type SharedLearningSession = Readonly<{
  id: Id
  owner: Readonly<
    | { kind: 'institution'; institutionId: Id; mediatedSessionId: Id }
    | { kind: 'official_workshop'; offeringId: Id }
    | { kind: 'family'; familyId: Id }
  >
  projects: readonly Readonly<{ workshopBindingId: Id; projectId: Id }>[]
  operator: Readonly<{ kind: 'profile'; profileId: Id } | { kind: 'adult'; accountId: Id }> | null
  version: Version
  participants: readonly Readonly<{
    profileId: Id
    attemptId: Id
    contribution: string
    authorizationRef: Id
    status: 'active' | 'withdrawn'
  }>[]
}>

export type EvidenceSubject =
  | Readonly<{ kind: 'activity_attempt'; attemptId: Id }>
  | Readonly<{ kind: 'journey_learning_unit'; executionId: Id; lessonId: Id; partId: Id }>
  | Readonly<{ kind: 'assignment_variation_response'; responseId: Id }>
  | Readonly<{ kind: 'workshop_learning_unit'; unitId: Id }>

export type Evidence =
  | Readonly<{
      kind: 'project_check'
      id: Id
      subject: EvidenceSubject
      objectiveId: Id
      projectId: Id
      savedRevision: Version
      projectSha256: Sha256
      baselineSha256: Sha256
      evaluatorRelease: string
      criteriaSha256: Sha256
      writerProvenanceRefs: readonly Id[]
      contributionEvidenceIds: readonly Id[]
      result: 'passed' | 'not_yet' | 'technical_unavailable'
      recordedAt: Instant
    }>
  | Readonly<{
      kind: 'participation'
      id: Id
      subject: EvidenceSubject
      actorId: Id
      purpose:
        | Readonly<{ kind: 'observation' }>
        | Readonly<{
            kind: 'completion_confirmation'
            stepId: Id
            ruleId: Id
            rubricOrPromptRevisionId: Id
            result: 'confirmed' | 'not_yet'
          }>
      source: 'learner' | 'guardian' | 'teacher' | 'professional'
      stage: 'explore' | 'create' | 'test' | 'play' | 'close'
      statement: string
      supportsUsed: readonly string[]
      recordedAt: Instant
    }>
  | Readonly<{
      kind: 'mediated_instruction'
      id: Id
      subject: Readonly<{ kind: 'workshop_learning_unit'; unitId: Id }>
      occurrenceId: Id
      partId: Id
      ruleId: Id
      policyRevisionId: Id
      actorId: Id
      recordedAt: Instant
      result: 'confirmed' | 'not_yet'
    }>
  | Readonly<{
      kind: 'contribution'
      id: Id
      subject: EvidenceSubject
      profileId: Id
      objectiveId: Id
      writerProvenanceRefs: readonly Id[]
      confirmedBy: Id
      recordedAt: Instant
      mode:
        | 'learner_operated'
        | 'learner_dictated_with_support'
        | 'mediator_only'
        | 'peer_only'
        | 'prior_work'
      result: 'confirmed' | 'not_attributed_to_profile' | 'not_yet'
    }>

export type WorkshopEnrollment = Readonly<{
  id: Id
  offeringId: Id
  owner: WorkshopOwner
  profileId: Id
  expectedLicensedOccurrenceIds: readonly Id[]
  state: 'pending' | 'active' | 'ended'
  contentSelections: readonly Readonly<{
    itemId: Id
    initialVariantId: Id | null
    allowedSuccessorVariantIds: readonly Id[]
  }>[]
}>

export type WorkshopLearningUnit = Readonly<{
  id: Id
  workshopEnrollmentId: Id
  contentItemId: Id
  publicationRevisionId: Id
  partId: Id
  equivalencePolicyRevisionId: Id
  authorizedOccurrenceIds: readonly Id[]
}>

export interface ActivityAttemptPort {
  start(
    actor: VerifiedActor,
    command: StartAttemptCommand,
    operationId: Id,
  ): Promise<ActivityAttempt>
  get(actor: VerifiedActor, attemptId: Id): Promise<ActivityAttempt>
  complete(
    actor: VerifiedActor,
    attemptId: Id,
    expectedVersion: Version,
    operationId: Id,
  ): Promise<ActivityAttempt>
}

export interface AccessDecisionPort {
  decide(
    actor: VerifiedActor,
    profileId: Id,
    resource: ResourceRef,
    action: AccessAction,
  ): Promise<AccessDecision>
}

export type PurchasedOfferSnapshotV2 = Readonly<{
  version: 2
  pricingQuoteSnapshot: PricingQuoteSnapshot
  orderId: Id
  checkoutOfferRef: Readonly<{ offerId: Id; offerRevision: Version }> | null // Campanha/entrada, não autoridade dos componentes.
  pricingMode: 'one_time' | 'subscription' | 'mixed'
  currency: 'BRL'
  listPriceCents: Cents
  discountCents: Cents
  saleTotalCents: Cents
  appliedCreditCents: Cents
  newMoneyChargedCents: Cents
  components: readonly Readonly<{
    id: Id
    description: string
    grossCents: Cents
    discountCents: Cents
    netCents: Cents
    sourceOffer: Readonly<{
      productId: Id
      offerId: Id
      offerRevision: Version
      termsVersion: string
      termsSha256: Sha256
      acceptanceRecordRef: Id
      acceptedAt: Instant
    }>
    resources: readonly ResourceRef[]
    actions: readonly AccessAction[]
    profileCapacity: number | null
    acquisition:
      | Readonly<{ kind: 'new_license'; startsOn: 'financing_confirmed' }>
      | Readonly<{ kind: 'scheduled_license'; startsAt: Instant; endsAt: Instant }>
      | Readonly<{
          kind: 'renew_license'
          targetLicenseId: Id
          expectedLicenseVersion: Version
          acquiredStartsAt: Instant
          acquiredEndsAt: Instant
        }>
    duration: Readonly<
      | { kind: 'calendar_months'; months: number }
      | { kind: 'billing_cycle'; intervalMonths: number }
      | {
          kind: 'co_termed'
          parentComponentId: Id
          parentContractVersion: Version
          endsAt: Instant
        }
      | {
          kind: 'workshop_occurrences'
          offeringId: Id
          occurrenceIds: readonly Id[]
          preparationStartsAt: Instant
          continuationEndsAt: Instant
          exportEndsAt: Instant
        }
    >
    occurrencePriceAllocations: readonly Readonly<{ occurrenceId: Id; netCents: Cents }>[] // Vazio fora de oficina; soma = netCents da participação.
    billingAgreementRef: Id | null
    autoRenew: boolean
    guaranteeDays: number
    refundPolicyVersion: string
    profileAllocationPolicyVersion: string
    fulfillmentPolicyVersion: string
  }>[]
  termsVersion: string
  acceptedAt: Instant
  buyerRecordRef: Id
  fiscalRecipientRecordRef: Id
}>

export type ProfileAllocation = Readonly<{
  id: Id
  licenseId: Id
  profileId: Id
  startsAt: Instant
  endsAt: Instant | null
  status: 'pending' | 'active' | 'ended'
  version: Version
}>

export type PlanChangeQuote = Readonly<{
  id: Id
  familyId: Id
  contractId: Id
  contractVersion: Version
  kind: 'change_to_partner' | 'change_to_direct' | 'add_profile' | 'remove_profile'
  currentPeriod: Readonly<{
    startsAt: Instant
    endsAt: Instant
    totalDays: number
    remainingDays: number
  }>
  oldPriceCents: Cents
  newPriceCents: Cents
  chargeNowCents: Cents
  addedResources: readonly ResourceRef[]
  removedResources: readonly ResourceRef[]
  effectiveAt: Instant
  nextBillingAt: Instant
  expiresAt: Instant
  termsSha256: Sha256
}>

export type OperationView = Readonly<{
  id: Id
  state: 'pending' | 'running' | 'succeeded' | 'failed' | 'needs_review'
  resultRef: Id | null
  retryable: boolean
  requestId: Id
}>

export type RefundOperation = Readonly<{
  id: Id
  paymentId: Id
  amountCents: Cents
  policyVersion: string
  reason: string
  origin:
    | Readonly<{ kind: 'cancellation'; cancellationRequestId: Id }>
    | Readonly<{ kind: 'adjustment'; adjustmentOperationId: Id }>
  state:
    | Readonly<{ kind: 'requested' | 'reserved' }>
    | Readonly<{
        kind: 'submitted' | 'processing' | 'unknown'
        providerOperationRef: string | null
      }>
    | Readonly<{ kind: 'confirmed'; providerOperationRef: string; confirmedAt: Instant }>
    | Readonly<{ kind: 'failed' | 'manual_resolution'; code: string }>
}>

export type CreditApplication = Readonly<{
  id: Id
  sourcePaymentId: Id
  sourceComponentId: Id
  targetOrderId: Id
  targetComponentId: Id
  payerRecordRef: Id
  amountCents: Cents
  version: Version
  state: 'reserved' | 'applied' | 'released' | 'reversed'
}>

export type FundingAllocation = Readonly<{
  id: Id
  orderId: Id
  componentId: Id
  originalPaymentId: Id
  creditApplicationId: Id | null
  payerRecordRef: Id
  amountCents: Cents
}>

export type CancellationRequest = Readonly<{
  id: Id
  contractId: Id
  expectedContractVersion: Version
  effectiveAt: Instant
  componentIds: readonly Id[]
  licenseIds: readonly Id[]
  allocationIds: readonly Id[]
  calculationSnapshotRef: Id
  rightsOperationId: Id
  refundOperationIds: readonly Id[]
  rightsStatus: 'pending' | 'confirmed'
  financialStatus: 'pending' | 'confirmed' | 'needs_review'
}>

export type InstitutionalContractPolicy =
  | Readonly<{
      kind: 'school_flex'
      priceScheduleId: Id
      priceScheduleVersion: Version
      minimumSeats: 10
      noticeDays: 30
    }>
  | Readonly<{
      kind: 'educational_reserved'
      priceScheduleId: Id
      priceScheduleVersion: Version
      minimumSeats: 50
      termMonths: 12
      noticeDays: 60
      maxEarlyExitMonthlyCompensations: 1
    }>
  | Readonly<{
      kind: 'partner_seats'
      priceScheduleId: Id
      priceScheduleVersion: Version
      minimumSeats: 10
      noticeDays: 30
    }>
  | Readonly<{ kind: 'partner_code'; platformInvoiceToInstitution: false; commissionCents: 0 }>
  | Readonly<{
      kind: 'workshop_package'
      priceScheduleId: Id
      priceScheduleVersion: Version
      delivery: WorkshopDelivery
      operationalUnitIds: readonly Id[]
      limitsPolicyVersion: string
      billing: Readonly<{
        kind: 'monthly_operational_unit'
        autoRenew: true
        cancelAt: 'end_of_paid_period'
        extraNoticeDays: 0
      }>
    }>
  | Readonly<{
      kind: 'profile_addon'
      resource: Extract<ResourceRef, { kind: 'activity_library' | 'free_tool' | 'arquipelago' }>
      priceScheduleId: Id
      priceScheduleVersion: Version
      minimumProfiles: 1
      billing:
        | Readonly<{
            kind: 'monthly_profile_selection'
            autoRenew: true
            cancelAt: 'end_of_paid_period'
            extraNoticeDays: 0
          }>
        | Readonly<{
            kind: 'prepaid'
            termMonths: 12
            monthlyGraduatedTotalMultiplier: 10
            autoRenew: false
          }>
    }>

export type InvoiceLine = Readonly<{
  id: Id
  sourceRef: Id
  description: string
  quantity: number
  unitPriceCents: Cents
  debitCents: Cents
  creditCents: Cents
}>

export type InstitutionalBillingSegment = Readonly<{
  id: Id
  contractId: Id
  componentId: Id
  competence: string
  kind: 'ordinary' | 'initial' | 'terminal' | 'capacity_expansion' | 'adjustment'
  startsAt: Instant
  endsAt: Instant
  acceptedAt: Instant
  termsVersion: string
  quantity: number
  fullPeriodCents: Cents
  segmentCents: Cents
  calculationSnapshotRef: Id
  invoiceLineId: Id | null
  version: Version
}>

export type InstitutionalInvoice = Readonly<{
  id: Id
  institutionId: Id
  contractId: Id
  contractVersion: Version
  competence: string
  closedAt: Instant
  dueAt: Instant
  cutoffSnapshotSha256: Sha256
  lines: readonly InvoiceLine[]
  totalCents: Cents
  paymentObligationId: Id | null
  fiscalObligationId: Id
}>

export type PaymentObligation = Readonly<{
  id: Id
  invoiceId: Id
  dueCents: Cents
  allocatedPaidCents: Cents
  carriedCreditCents: Cents
  chargeAttempts: readonly Readonly<{
    id: Id
    providerChargeRef: string | null
    status: 'pending' | 'payable' | 'expired' | 'canceled' | 'settled'
  }>[]
}>

export type FiscalObligation = Readonly<{
  id: Id
  commercialSourceRef: Id
  mode: 'automatic' | 'manual'
  contingencyCaseId: Id | null
  state: 'pending' | 'issued' | 'delivered' | 'reconciled' | 'needs_review'
  immutableRecipientRecordRef: Id
  documentRef: Id | null
  version: Version
}>

export type FiscalRecipient =
  | Readonly<{ kind: 'individual'; cpf: string; name: string }>
  | Readonly<{ kind: 'company'; cnpj: string; legalName: string; addressRecordRef: Id }>

export type InstitutionPermission =
  | 'select_content'
  | 'schedule'
  | 'conduct'
  | 'assist'
  | 'support_escalate'
  | 'manage_recording'
  | 'review_recording'
  | 'publish_recording'

export type InstitutionStaffGrant = Readonly<{
  membershipId: Id
  institutionId: Id
  accountId: Id
  version: Version
  permissions: readonly InstitutionPermission[]
  unitIds: readonly Id[]
  cohortIds: readonly Id[]
  startsAt: Instant
  endsAt: Instant | null
  status: 'active' | 'revoked'
}>

export type EducatorDelegation = Readonly<{
  id: Id
  institutionId: Id
  accountId: Id
  actions: readonly Exclude<InstitutionPermission, 'support_escalate'>[]
  unitIds: readonly Id[]
  cohortIds: readonly Id[]
  modes: readonly ('onsite' | 'online_live')[]
  startsAt: Instant
  endsAt: Instant
  status: 'active' | 'revoked'
  version: Version
}>

/** Seleção operacional. Nunca contém blocos editáveis de curso/atividade. */
export type WorkshopOffering = Readonly<{
  id: Id
  owner: WorkshopOwner
  version: Version
  content: readonly Readonly<
    | { kind: 'published_course'; itemId: Id; courseId: Id; publicationRevisionId: Id }
    | { kind: 'activity_revision'; itemId: Id; revisionId: Id; defaultVariantId: Id }
  >[]
  educatorDelegationIds: readonly Id[]
  capacity: number
  timeZone: string
  reservationIds: readonly Id[]
  occurrenceContentPlan: readonly WorkshopOccurrenceContentPlan[]
}> &
  WorkshopDelivery

/** Seleção do que cada encontro entrega; não altera a fonte publicada. */
export type WorkshopOccurrenceContentPlan = Readonly<{
  occurrenceId: Id
  revision: Version
  units: readonly Readonly<{
    contentItemId: Id
    requirement: 'required' | 'enrichment'
    source:
      | Readonly<{
          kind: 'course_parts'
          coursePublicationRevisionId: Id
          lessonId: Id
          partIds: readonly Id[]
        }>
      | Readonly<{ kind: 'activity_steps'; activityRevisionId: Id; stepIds: readonly Id[] }>
  }>[]
}>

export type WorkshopDelivery = Readonly<
  | { deliveryMode: 'onsite'; format: 'classroom' }
  | { deliveryMode: 'online_live'; format: 'guided_group' | 'classroom' }
>

/** Cada quota pertence a uma linha contratada, unidade, modalidade e período. */
export type WorkshopQuotaScope = Readonly<{
  id: Id
  institutionId: Id
  packageContractId: Id
  packageComponentId: Id
  operationalUnitId: Id
  periodStartsAt: Instant
  periodEndsAt: Instant
  contractVersion: Version
}> &
  WorkshopDelivery

export type WorkshopPackageLimits = Readonly<{
  scope: WorkshopQuotaScope
  maxConcurrentOccurrences: number
  maxParticipantsPerOccurrence: number
  maxEducators: number
  maxOccurrences: number
  maxMinutesPerOccurrence: number
  mediaMinutes: number
  recordingEnabled: boolean
  policyVersion: string
}>

export type WorkshopQuotaReservation = Readonly<{
  id: Id
  quotaScopeId: Id
  occurrenceId: Id
  version: Version
  state: 'reserved' | 'consumed' | 'released'
  additionalBlockSourceRefs: readonly Id[]
  reservedAt: Instant
  consumedAt: Instant | null
}>

/** No classroom há no máximo um grant de fala efetivo por ocorrência. */
export type WorkshopFloorGrant = Readonly<{
  id: Id
  occurrenceId: Id
  profileId: Id
  issuedByAccountId: Id
  connectionId: Id
  version: Version
  issuedAt: Instant
  expiresAt: Instant
  state: 'granted' | 'revoking' | 'revoked' | 'expired'
  revokedAt: Instant | null
  policyRevisionId: Id
  mediaRevocationOperationId: Id | null
}>

export type WorkshopOwner =
  | Readonly<{ kind: 'platform' }>
  | Readonly<{
      kind: 'institution'
      institutionId: Id
      packageContractId: Id
      packageComponentId: Id
      operationalUnitId: Id
    }>

export type WorkshopPresentation = Readonly<{
  offeringId: Id
  sourcePublicationRef: Id
  activityLayout: 'adaptive'
  instructionalMedia: 'single_live_stage' | 'none'
  mediatedInstructionPolicyRevisionId: Id
  substantiveObjectivePolicyRevisionId: Id
}> &
  WorkshopDelivery

export type OfficialWorkshopParticipation = Readonly<{
  id: Id
  enrollmentId: Id
  offeringId: Id
  occurrenceIds: readonly Id[]
  profileId: Id
  buyerFamilyId: Id
  payerAccountId: Id
  orderId: Id
  groupBookingId: Id | null
  seatReservationId: Id
  status: 'reserved' | 'paid_awaiting_group_confirmation' | 'confirmed' | 'canceled' | 'refunded'
  accessStartsAt: Instant
  accessEndsAt: Instant
  exportEndsAt: Instant
}>

/** Capacidade paga pelo grupo; não dá ao pagador responsabilidade sobre os convidados.
 * Slots por ocorrência preservam a composição nomeada após o início do conjunto;
 * não são permissões para substituir perfis entre encontros já adquiridos juntos.
 */
export type GroupBooking = Readonly<{
  id: Id
  offeringId: Id
  occurrenceIds: readonly Id[]
  orderId: Id
  componentId: Id
  payerFamilyId: Id
  payerAccountId: Id
  capacityPerOccurrence: number
  version: Version
  state: 'reserved' | 'funded_pending_confirmation' | 'confirmed' | 'canceled' | 'refunded'
  slots: readonly Readonly<{
    slotId: Id
    occurrenceId: Id
    profileId: Id | null
    invitationId: Id | null
    state: 'vacant' | 'invited' | 'assigned' | 'withdrawn'
  }>[]
}>

/** Token opaco é entregue uma vez; as respostas públicas não expõem segredo nem dados de outras famílias. */
export type GroupInvitation = Readonly<{
  id: Id
  groupBookingId: Id
  slotIds: readonly Id[]
  version: Version
  createdByAccountId: Id
  createdAt: Instant
  expiresAt: Instant
  tokenGeneration: Version
  state: 'pending' | 'claiming' | 'accepted' | 'declined' | 'expired' | 'revoked'
  claimedByAccountId: Id | null
  profileAdmissionOperationId: Id | null
  acceptedByAccountId: Id | null
  acceptedProfileId: Id | null
  familyDecisionRef: Id | null
  participationId: Id | null
  operationId: Id | null
}>

export type OfficialWorkshopOccurrence = Readonly<{
  id: Id
  offeringId: Id
  startsAt: Instant
  formationDeadlineAt: Instant
  minimumPaidParticipants: number
  capacity: number
  exclusiveOrderId: Id | null
  state: 'forming' | 'confirmed' | 'in_progress' | 'completed' | 'canceled' | 'rescheduled'
  version: Version
}>

export type ProfileAffiliation = Readonly<{
  profileId: Id
  familyId: Id | null
  version: Version
  links: readonly Readonly<{
    institutionId: Id
    affiliationId: Id
    version: Version
    state: 'pending_family' | 'pending_institution' | 'activating' | 'active' | 'ended'
    familyDecisionRef: Id | null
    institutionApprovalRef: Id | null
  }>[]
  principalPreference: Readonly<{
    institutionId: Id | null
    version: Version
    state: 'selected' | 'needs_selection' | 'not_applicable'
  }>
}>

export type SupportSubject = Readonly<
  | { kind: 'profile'; profileId: Id }
  | { kind: 'family'; familyId: Id }
  | { kind: 'institution'; institutionId: Id }
  | { kind: 'order'; orderId: Id }
  | { kind: 'account'; accountId: Id }
  | { kind: 'security_case'; caseId: Id }
>

export type HelpRoute = Readonly<{
  id: Id
  subject: SupportSubject
  affiliationVersion: Version | null
  context: LearningContext | null
  purpose: 'activity_help' | 'general_help' | 'financial' | 'privacy' | 'safety'
  version: Version
}> &
  Readonly<
    | {
        state: 'route_pending'
        owner: null
        responsibleAdultId: null
        visibility: 'requester_only'
      }
    | {
        state: 'assigned' | 'institution_coordination_queue' | 'escalated'
        owner: Readonly<{ kind: 'platform' } | { kind: 'institution'; institutionId: Id }>
        responsibleAdultId: Id | null
        visibility: 'authorized_case_members'
      }
  >

export type RecordingPolicy = Readonly<{
  occurrenceId: Id
  revision: Version
  enabledByContract: boolean
  scene: 'teacher_and_materials'
  consentDecisionRefs: readonly Id[]
  rawPurgeAt: Instant
  replayPurgeAt: Instant | null
  state:
    | 'disabled'
    | 'awaiting_permissions'
    | 'ready'
    | 'recording'
    | 'paused'
    | 'processing'
    | 'review'
    | 'published'
    | 'withdrawn'
    | 'purged'
}>

export type PriceSchedule = Readonly<{
  id: Id
  version: Version
  currency: 'BRL'
  buyer: 'family' | 'institution'
  unit:
    | 'family_contract'
    | 'educational_seat'
    | 'operational_unit'
    | 'workshop_participation'
    | 'game_profile'
    | 'library_family_license'
    | 'library_profile'
    | 'free_tool_profile'
  calculation: 'fixed' | 'volume' | 'graduated'
  minimumQuantity: number
  bands: readonly Readonly<{ from: number; through: number | null; unitPriceCents: Cents }>[]
  quantityAuthority: 'purchased_quantity' | 'contracted_reserve' | 'paid_family_program_snapshot'
  validFrom: Instant
  validThrough: Instant | null
  zeroQuantityPolicy: 'reject' | 'first_band_for_new_program'
  policyVersion: string
}>

export type PricingQuoteSnapshot = Readonly<{
  id: Id
  quotedAt: Instant
  expiresAt: Instant
  currency: 'BRL'
  lines: readonly Readonly<{
    componentId: Id
    priceScheduleId: Id
    priceScheduleVersion: Version
    qualifyingQuantity: number
    billableQuantity: number
    quantityBasis:
      | Readonly<{ kind: 'purchase_selection'; operationId: Id }>
      | Readonly<{ kind: 'contracted_reserve'; contractId: Id; contractVersion: Version }>
      | Readonly<{
          kind: 'paid_family_program_snapshot'
          pricingProgramId: Id
          competence: string
          quantitySnapshotId: Id
        }>
    blocks: readonly Readonly<{
      from: number
      through: number
      quantity: number
      unitPriceCents: Cents
      subtotalCents: Cents
    }>[]
    grossCents: Cents
    discountCents: Cents
    netCents: Cents
    creditAppliedCents: Cents
    newMoneyCents: Cents
  }>[]
  saleTotalCents: Cents
  appliedCreditCents: Cents
  newMoneyChargedCents: Cents
  acceptedTermsVersion: string
}>

export type EventPayloads = {
  'profile.custody.claimed.v1': Readonly<{ profileId: Id; familyId: Id }>
  'family.membership.changed.v1': Readonly<{
    familyId: Id
    accountId: Id
    membershipVersion: Version
  }>
  'profile.principal_affiliation.changed.v1': Readonly<{
    profileId: Id
    preferenceVersion: Version
    principalInstitutionId: Id | null
  }>
  'profile.consent.changed.v1': Readonly<{ profileId: Id; consentDecisionId: Id; purpose: string }>
  'institution.membership.revoked.v1': Readonly<{
    membershipId: Id
    institutionId: Id
    subjectId: Id
    subjectType: 'account' | 'profile'
  }>
  'institution.enrollment.activated.v1': Readonly<{
    enrollmentId: Id
    institutionId: Id
    profileId: Id
    contractId: Id
  }>
  'institution.enrollment.activation_requested.v1': Readonly<{
    enrollmentId: Id
    institutionId: Id
    profileId: Id
    activationOperationId: Id
  }>
  'institution.enrollment.ended.v1': Readonly<{
    enrollmentId: Id
    institutionId: Id
    profileId: Id
    effectiveAt: Instant
  }>
  'assignment.published.v1': Readonly<{
    assignmentId: Id
    institutionId: Id
    recipientBatchRef: Id
  }>
  'activity.attempt.completed.v1': Readonly<{
    attemptId: Id
    profileId: Id
    origin: ActivityOrigin
  }>
  'order.fulfillment.requested.v2': Readonly<{
    orderId: Id
    fundedComponentIds: readonly Id[]
    snapshotRef: Id
    snapshotSha256: Sha256
  }>
  'order.component_funding.confirmed.v1': Readonly<{
    orderId: Id
    componentId: Id
    fundingAllocationRefs: readonly Id[]
    saleTotalCents: Cents
    appliedCreditCents: Cents
    newMoneyCents: Cents
    fiscalRecipientRecordRef: Id
  }>
  'commercial.component_adjustment.confirmed.v1': Readonly<{
    adjustmentId: Id
    originalOrderId: Id
    componentId: Id
    calculationSnapshotRef: Id
    fiscalReconciliationRequired: true
  }>
  'license.activated.v1': Readonly<{
    licenseId: Id
    sourceRef: Id
    profileAllocationRequired: boolean
  }>
  'payment.refund.confirmed.v2': Readonly<{
    paymentId: Id
    refundOperationId: Id
    amountCents: Cents
    cumulativeRefundedCents: Cents
    isFullRefund: boolean
  }>
  'commercial.cancellation.requested.v1': Readonly<{
    cancellationRequestId: Id
    calculationSnapshotRef: Id
    rightsOperationId: Id
  }>
  'institution.invoice.closed.v1': Readonly<{
    invoiceId: Id
    institutionId: Id
    totalCents: Cents
    snapshotSha256: Sha256
  }>
  'content.revision.withdrawn.v1': Readonly<{
    revisionId: Id
    policy: 'stop_new' | 'stop_execution'
    impactOperationId: Id
  }>
  'workshop.delegation.revoked.v1': Readonly<{ delegationId: Id; institutionId: Id }>
  'workshop.scheduled.v1': Readonly<{
    offeringId: Id
    owner: WorkshopOwner
    reservationBatchRef: Id
  }>
  'workshop.rescheduled.v1': Readonly<{
    offeringId: Id
    previousOccurrenceId: Id
    nextOccurrenceId: Id
  }>
  'workshop.occurrence.started.v1': Readonly<{
    occurrenceId: Id
    offeringId: Id
    deliveryMode: 'onsite' | 'online_live'
  }>
  'workshop.occurrence.ended.v1': Readonly<{ occurrenceId: Id; offeringId: Id; usageRecordRef: Id }>
  'workshop.recording.state_changed.v1': Readonly<{
    occurrenceId: Id
    recordingPolicyRevision: Version
    state: RecordingPolicy['state']
  }>
  'workshop.media_revocation.confirmed.v1': Readonly<{
    occurrenceId: Id
    actorId: Id
    authorizationVersion: Version
    operationId: Id
  }>
}

export type DomainEvent = {
  [K in keyof EventPayloads]: Readonly<{
    eventId: Id
    type: K
    schemaVersion: number
    aggregateId: Id
    aggregateVersion: Version
    occurredAt: Instant
    correlationId: Id
    causationId: Id | null
    payload: EventPayloads[K]
  }>
}[keyof EventPayloads]

export type ApiError = Readonly<{
  code: string
  message: string
  requestId: Id
  retryable: boolean
  details?: Readonly<{ field?: string; currentVersion?: Version; operationId?: Id }>
}>
