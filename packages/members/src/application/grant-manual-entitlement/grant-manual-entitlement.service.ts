import { type CourseLearner, courseLearnerOf } from '@sistemazero/core/course/learner'
import { ValidationError } from '@sistemazero/core/errors'
import type { Logger } from '@sistemazero/core/logging'
import { CourseNotFoundError } from '../../domain/course/course.errors'
import { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import {
  EntitlementConflictError,
  EntitlementSaveRaceError,
  InvalidEntitlementCommandError,
  OfferNotFoundError,
} from '../../domain/entitlement/entitlement.errors'
import { EntitlementAccessUnavailableError } from '../../domain/entitlement/entitlement-access-definition'
import {
  advertisedDaysFor,
  type EntitlementSnapshot,
  type PurchasedAccessPolicy,
} from '../../domain/entitlement/entitlement-snapshot'
import type { AccessType } from '../../domain/entitlement/fulfillment'
import {
  captureIndependentEntitlementGrantOrigin,
  type IndependentEntitlementGrantOrigin,
} from '../../domain/entitlement/independent-entitlement-grant'
import {
  createMuralVisitorSnapshot,
  MURAL_GIFT_ACCESS,
  MURAL_VISITOR_PRODUCT_ID,
  MURAL_VISITOR_REF,
  type MuralAudience,
} from '../../domain/entitlement/mural-visitor'
import type { CatalogGateway } from '../../domain/ports/catalog-gateway.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { IndependentEntitlementGrantWriter } from '../../domain/ports/independent-entitlement-grant.port'
import {
  computeFixedExpiry,
  fixedTermMuralVisitorAudience,
} from '../grant-entitlement/grant-entitlement.service'
import { type AdminEntitlementView, toAdminEntitlementView } from '../mappers/admin-views'

/**
 * Concessão MANUAL pelo admin (cortesia/suporte/correção). Reusa o agregado + repo
 * (NÃO o motor de webhook, que tem `sourceKind` fixo). Três modalidades:
 * - `offer`: resolve a oferta no catálogo e congela o snapshot, igual a uma compra.
 * - `course`: concede direto um curso (sem oferta), com snapshot sintético.
 * - `all_courses`: chave-mestra ADULTA (todos os cursos adult, atuais e futuros), sem oferta.
 * - `all_kids_courses`: chave-mestra KIDS (todos os cursos kids), sem oferta.
 *
 * Idempotente por `manual:${userId}:${productId}` — e, quando a concessão tem
 * `sourceId` próprio (ex.: `scholarship:<id>`), por `manual:userId:productId:sourceId`:
 * ORIGENS distintas não colidem (uma cortesia admin expirando nunca transforma a
 * bolsa num 409 terminal), e o replay da MESMA origem continua idempotente.
 * Re-conceder o MESMO produto pela MESMA origem com matrícula ATIVA devolve a
 * existente; se a existente estiver revogada/expirada, falha 409 (use estender).
 */
export type GrantManualCommand =
  | {
      mode: 'offer'
      userId: string
      offerRef: string
      expiresAt?: Date | null
      sourceId?: string
      /**
       * Presente da campanha (15/11/2026): o prazo vem da PRÓPRIA oferta (`fixed` = `anchorAt` +
       * duração; `lifetime` = sem prazo), e uma oferta de prazo fixo com o Mural completo deixa a
       * visita permanente, a mesma regra da compra. Ignora `expiresAt`.
       */
      useOfferAccessPolicy?: boolean
      /** Política aceita no resgate S2S; ausente mantém a leitura legada do catálogo. */
      accessPolicy?: PurchasedAccessPolicy
      /** Promessa capturada no resgate. `null` impede adotar um anúncio posterior do catálogo. */
      advertisedAccessDays?: number | null
      /** Início do prazo (a data do resgate, estável nas re-entregas). Ausente = agora. */
      anchorAt?: Date
      /** Público do presente, gravado no snapshot (`giftAudience`) para os avisos de fim. */
      audience?: MuralAudience
    }
  | {
      mode: 'course'
      userId: string
      courseRef: string
      expiresAt?: Date | null
      sourceId?: string
      /**
       * Fluxo de indicação S2S: só concede um curso PUBLICADO deste público (nunca rascunho nem
       * o curso do outro público). O público fica no snapshot (`giftAudience`) para os avisos de
       * fim do presente escolherem template e link sem depender do curso depois.
       */
      requirePublishedAudience?: MuralAudience
    }
  | { mode: 'all_courses'; userId: string; expiresAt?: Date | null; sourceId?: string }
  | { mode: 'all_kids_courses'; userId: string; expiresAt?: Date | null; sourceId?: string }
  | { mode: 'mural_visitor'; userId: string; sourceId: string }
  | {
      mode: 'mural_trial'
      userId: string
      courseRef: string
      sourceId: string
      expiresAt: Date
      /** Ausente = `kids` (contrato histórico). `adult` concede o Mural adulto. */
      audience?: MuralAudience
    }

/**
 * `product_id` sintético das chaves-mestra MANUAIS (a coluna é uuid NOT NULL e não há
 * produto do catálogo envolvido). Constantes DISTINTAS → o índice único user/product/
 * source deduplica re-concessões de cada chave SEM as duas colidirem entre si. Grants
 * via OFERTA usam o productId REAL do produto do catálogo — não colidem com estes sentinels.
 */
export const MANUAL_ALL_COURSES_PRODUCT_ID = '00000000-0000-0000-0000-000000000000'
export const MANUAL_ALL_KIDS_COURSES_PRODUCT_ID = '00000000-0000-0000-0000-000000000001'
export { MURAL_VISITOR_PRODUCT_ID, MURAL_VISITOR_REF } from '../../domain/entitlement/mural-visitor'

const MANUAL_SAVE_MAX_ATTEMPTS = 2
const MURAL_TRIAL_MAX_MS = 7 * 86_400_000
const MURAL_TRIAL_REQUIREMENT =
  'O Mural temporário exige a matrícula ativa do presente, o mesmo vencimento e no máximo sete dias'

export interface GrantManualResult {
  granted: AdminEntitlementView[]
  deduped?: true
}

export interface GrantManualDeps {
  catalog: CatalogGateway
  courses: CourseRepository
  entitlements: EntitlementRepository
  grantWriter: IndependentEntitlementGrantWriter
  newId: () => string
  clock: () => Date
  logger?: Logger
}

interface GrantOneInput {
  userId: string
  productId: string
  productKind: string
  accessType: AccessType
  courseRef: string | null
  offerId: string | null
  snapshot: EntitlementSnapshot
  expiresAt: Date | null
  now: Date
  /**
   * Procedência auditável da concessão (ex.: `scholarship:<redemptionId>` da
   * bolsa do referrals). `sourceKind` FICA `'manual'` (enum intocado — regra do
   * monorepo); ausente → `'manual'` (comportamento histórico do admin).
   */
  sourceId?: string
}

export class GrantManualEntitlementService {
  constructor(private readonly deps: GrantManualDeps) {}

  /** O curso pode ser presente deste público? (publicado, gravado e da mesma audiência). */
  async isPublishedGiftCourse(
    courseRef: string,
    audience: MuralAudience = 'kids',
  ): Promise<boolean> {
    return (await this.giftCourse(courseRef, audience)).available
  }

  /**
   * O curso do presente para o referrals (15/11/2026): publicado, gravado e do público pedido,
   * com o título e para quem é (`learner`, curso para pais) — o e-mail de boas-vindas nomeia o
   * curso e o link do curso para pais abre a área dos pais. Indisponível não expõe título.
   */
  async giftCourse(
    courseRef: string,
    audience: MuralAudience = 'kids',
  ): Promise<{ available: boolean; title: string | null; learner: CourseLearner | null }> {
    const course = await this.deps.courses.findCourseBySlug(courseRef)
    // Curso ao vivo não se libera por matrícula (a vaga é na turma): nunca vira presente.
    const available =
      course?.status === 'published' &&
      course.audience === audience &&
      course.modality === 'recorded'
    return available
      ? { available: true, title: course.title, learner: courseLearnerOf(course.learner) }
      : { available: false, title: null, learner: null }
  }

  async execute(
    cmd: GrantManualCommand,
    origin: IndependentEntitlementGrantOrigin,
  ): Promise<GrantManualResult> {
    cmd = structuredClone(cmd)
    // UUID identity is case-insensitive; idempotency namespaces must use the canonical owner.
    cmd.userId = cmd.userId.toLowerCase()
    origin = captureIndependentEntitlementGrantOrigin(origin)
    const now = this.deps.clock()
    const expiresAt = cmd.mode === 'mural_visitor' ? null : (cmd.expiresAt ?? null)
    const grants = await this.prepare(cmd, now, expiresAt)
    const result = await this.grantMany(cmd.userId, grants, origin)
    this.deps.logger?.info(`grant.manual.${cmd.mode}`, {
      userId: cmd.userId,
      granted: result.granted.length,
      deduped: result.deduped ?? false,
    })
    return result
  }

  private async prepare(
    cmd: GrantManualCommand,
    now: Date,
    expiresAt: Date | null,
  ): Promise<GrantOneInput[]> {
    switch (cmd.mode) {
      case 'offer':
        return this.grantByOffer(cmd.userId, cmd.offerRef, expiresAt, now, cmd.sourceId, cmd)
      case 'course':
        return this.grantByCourse(
          cmd.userId,
          cmd.courseRef,
          expiresAt,
          now,
          cmd.sourceId,
          cmd.requirePublishedAudience,
        )
      case 'all_courses':
        return this.grantAllCourses(cmd.userId, expiresAt, now, cmd.sourceId)
      case 'all_kids_courses':
        return this.grantAllKidsCourses(cmd.userId, expiresAt, now, cmd.sourceId)
      case 'mural_visitor':
        return this.grantMuralVisitor(cmd.userId, now, cmd.sourceId)
      case 'mural_trial':
        return this.grantMuralTrial(cmd, now)
    }
  }

  private async grantByOffer(
    userId: string,
    offerRef: string,
    expiresAt: Date | null,
    now: Date,
    sourceId?: string,
    gift?: Pick<
      Extract<GrantManualCommand, { mode: 'offer' }>,
      'useOfferAccessPolicy' | 'anchorAt' | 'audience' | 'accessPolicy' | 'advertisedAccessDays'
    >,
  ): Promise<GrantOneInput[]> {
    const advertised = gift?.advertisedAccessDays
    if (advertised !== undefined) {
      const policy = gift?.accessPolicy
      if (
        !gift?.useOfferAccessPolicy ||
        !policy ||
        policy.mode === 'billing_cycle' ||
        !gift.anchorAt ||
        !Number.isFinite(gift.anchorAt.getTime()) ||
        (advertised !== null &&
          (!Number.isInteger(advertised) ||
            advertised <= 0 ||
            advertised > 2147483647 ||
            policy.mode !== 'fixed' ||
            policy.durationUnit !== 'days' ||
            advertised >= policy.durationValue))
      )
        throw new InvalidEntitlementCommandError(
          'O prazo anunciado exige a política e a data originais do resgate, abaixo do prazo real em dias',
        )
    }
    const offer = await this.deps.catalog.resolveOfferEntitlements(offerRef)
    if (!offer) throw new OfferNotFoundError()
    // Oferta sem nenhum item resolvível (drift de contrato no catálogo) — o admin
    // precisa ver o erro, não um 201 vazio que parece sucesso.
    if (offer.items.length === 0) {
      throw new InvalidEntitlementCommandError(
        'A oferta foi resolvida mas não entrega nenhum item — verifique o catálogo',
      )
    }

    // Presente: o prazo e a visita ao Mural seguem a oferta, como numa compra.
    let accessPolicy: PurchasedAccessPolicy | undefined
    let visitorAudience: MuralAudience | null = null
    if (gift?.useOfferAccessPolicy) {
      const policy = gift.accessPolicy ?? offer.accessPolicy
      if (!policy || policy.mode === 'billing_cycle')
        throw new InvalidEntitlementCommandError(
          'O presente precisa de uma oferta de pagamento único (prazo fixo ou sem prazo)',
        )
      if (policy.mode === 'fixed') {
        if (!policy.durationValue || !policy.durationUnit)
          throw new InvalidEntitlementCommandError('A oferta de prazo fixo não tem a duração')
        accessPolicy = {
          mode: 'fixed',
          durationValue: policy.durationValue,
          durationUnit: policy.durationUnit,
        }
        expiresAt = computeFixedExpiry(
          gift.anchorAt ?? now,
          policy.durationValue,
          policy.durationUnit,
        )
      } else {
        accessPolicy = { mode: 'lifetime', durationValue: null, durationUnit: null }
        expiresAt = null
      }
      visitorAudience = fixedTermMuralVisitorAudience(offer, accessPolicy)
    }

    const grants: GrantOneInput[] = []
    for (const item of offer.items) {
      const snapshot: EntitlementSnapshot = {
        offerId: offer.offerId,
        offerSlug: offer.offerSlug,
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        kind: item.kind,
        accessType: item.fulfillment?.accessType ?? 'none',
        courseRef: item.fulfillment?.courseRef ?? null,
        fulfillment: item.fulfillment,
        resolvedAt: now.toISOString(),
        ...(accessPolicy ? { accessPolicy } : {}),
        ...(gift?.audience ? { giftAudience: gift.audience } : {}),
        ...advertisedDaysFor(
          advertised === undefined ? offer.advertisedAccessDays : (advertised ?? undefined),
          accessPolicy,
          expiresAt,
        ),
      }
      grants.push({
        userId,
        productId: item.productId,
        productKind: item.kind,
        accessType: snapshot.accessType,
        courseRef: snapshot.courseRef,
        offerId: offer.offerId,
        snapshot,
        expiresAt,
        now,
        sourceId,
      })
    }
    if (visitorAudience) {
      // A visita permanente ao Mural do mesmo público, depois do prazo (regra da compra).
      const access = MURAL_GIFT_ACCESS[visitorAudience]
      grants.push({
        userId,
        productId: access.visitorProductId,
        productKind: 'community',
        accessType: 'community',
        courseRef: access.visitorRef,
        offerId: offer.offerId,
        snapshot: createMuralVisitorSnapshot(offer.offerId, offer.offerSlug, now, visitorAudience),
        expiresAt: null,
        now,
        sourceId,
      })
    }
    return grants
  }

  private async grantByCourse(
    userId: string,
    courseRef: string,
    expiresAt: Date | null,
    now: Date,
    sourceId?: string,
    requirePublishedAudience?: MuralAudience,
  ): Promise<GrantOneInput[]> {
    const course = await this.deps.courses.findCourseBySlug(courseRef)
    if (
      !course ||
      (requirePublishedAudience &&
        (course.status !== 'published' || course.audience !== requirePublishedAudience))
    )
      throw new CourseNotFoundError()
    // O curso AO VIVO abre pela vaga na turma das oficinas, nunca por matrícula: a concessão
    // seria uma matrícula morta (o `CheckAccessService` não a lê para curso ao vivo).
    if (course.modality === 'live')
      throw new ValidationError(
        'Curso ao vivo não se libera por matrícula. A vaga é numa turma das oficinas.',
      )

    // `product_id = course.id`: uuid estável → o índice de dedupe funciona (re-conceder
    // o mesmo curso ao mesmo membro colide em vez de duplicar). Snapshot sintético (sem oferta).
    const snapshot: EntitlementSnapshot = {
      offerId: '',
      offerSlug: '',
      productId: course.id,
      sku: '',
      name: course.title,
      kind: 'course',
      accessType: 'course',
      courseRef: course.slug,
      fulfillment: { accessType: 'course', courseRef: course.slug },
      resolvedAt: now.toISOString(),
      // Só o presente S2S grava o público: o snapshot é imutável e sobrevive a mudanças no curso.
      ...(requirePublishedAudience ? { giftAudience: requirePublishedAudience } : {}),
    }
    return [
      {
        userId,
        productId: course.id,
        productKind: 'course',
        accessType: 'course',
        courseRef: course.slug,
        offerId: null,
        snapshot,
        expiresAt,
        now,
        sourceId,
      },
    ]
  }

  private async grantAllCourses(
    userId: string,
    expiresAt: Date | null,
    now: Date,
    sourceId?: string,
  ): Promise<GrantOneInput[]> {
    // Chave-mestra de cortesia: snapshot sintético, sem oferta nem curso específico.
    const snapshot: EntitlementSnapshot = {
      offerId: '',
      offerSlug: '',
      productId: MANUAL_ALL_COURSES_PRODUCT_ID,
      sku: '',
      name: 'Todos os cursos',
      kind: 'course',
      accessType: 'all_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_courses' },
      resolvedAt: now.toISOString(),
    }
    return [
      {
        userId,
        productId: MANUAL_ALL_COURSES_PRODUCT_ID,
        productKind: 'course',
        accessType: 'all_courses',
        courseRef: null,
        offerId: null,
        snapshot,
        expiresAt,
        now,
        sourceId,
      },
    ]
  }

  private async grantAllKidsCourses(
    userId: string,
    expiresAt: Date | null,
    now: Date,
    sourceId?: string,
  ): Promise<GrantOneInput[]> {
    // Chave-mestra KIDS de cortesia: cobre todos os cursos kids (atuais e futuros).
    const snapshot: EntitlementSnapshot = {
      offerId: '',
      offerSlug: '',
      productId: MANUAL_ALL_KIDS_COURSES_PRODUCT_ID,
      sku: '',
      name: 'Todos os cursos kids',
      kind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_kids_courses' },
      resolvedAt: now.toISOString(),
    }
    return [
      {
        userId,
        productId: MANUAL_ALL_KIDS_COURSES_PRODUCT_ID,
        productKind: 'course',
        accessType: 'all_kids_courses',
        courseRef: null,
        offerId: null,
        snapshot,
        expiresAt,
        now,
        sourceId,
      },
    ]
  }

  private async grantMuralVisitor(
    userId: string,
    now: Date,
    sourceId: string,
  ): Promise<GrantOneInput[]> {
    const snapshot = createMuralVisitorSnapshot('', '', now)
    return [
      {
        userId,
        productId: MURAL_VISITOR_PRODUCT_ID,
        productKind: 'community',
        accessType: 'community',
        courseRef: MURAL_VISITOR_REF,
        offerId: null,
        snapshot,
        expiresAt: null,
        now,
        sourceId,
      },
    ]
  }

  private async grantMuralTrial(
    cmd: Extract<GrantManualCommand, { mode: 'mural_trial' }>,
    now: Date,
  ): Promise<GrantOneInput[]> {
    // O prazo é o do curso já concedido por ESTE resgate, nunca sete dias a partir do retry.
    // Adulto e Kids têm as MESMAS guardas; muda só o público exigido do curso e as chaves do Mural.
    const audience = cmd.audience ?? 'kids'
    const mural = MURAL_GIFT_ACCESS[audience]
    const course = await this.deps.courses.findCourseBySlug(cmd.courseRef)
    const enrollment = course
      ? await this.deps.entitlements.findByIdempotencyKey(
          `manual:${cmd.userId}:${course.id}:${cmd.sourceId}`,
        )
      : null
    if (
      !cmd.sourceId.startsWith('scholarship:') ||
      course?.audience !== audience ||
      !enrollment ||
      // A matrícula precisa ser o presente DESTE público (gravado pelo `course` S2S). Snapshot
      // antigo sem `giftAudience` só pode ser Kids: o presente adulto nasceu com o campo.
      (enrollment.snapshot.giftAudience ?? 'kids') !== audience ||
      enrollment.toSnapshot().sourceKind !== 'manual' ||
      enrollment.toSnapshot().sourceId !== cmd.sourceId ||
      enrollment.toSnapshot().accessType !== 'course' ||
      enrollment.toSnapshot().courseRef !== cmd.courseRef ||
      !enrollment.expiresAt ||
      enrollment.expiresAt.getTime() !== cmd.expiresAt.getTime() ||
      cmd.expiresAt.getTime() > enrollment.toSnapshot().grantedAt.getTime() + MURAL_TRIAL_MAX_MS
    ) {
      throw new EntitlementConflictError(MURAL_TRIAL_REQUIREMENT)
    }
    // The original receipt constrains this redemption's identity and promised deadline;
    // only the proved current window authorizes an additional benefit.
    const access = (
      await this.deps.entitlements.readAccessByIds(cmd.userId, [enrollment.id], now)
    ).get(enrollment.id)
    if (access?.resolution.status === 'review') throw new EntitlementAccessUnavailableError()
    if (
      access?.resolution.status !== 'active' ||
      !access.isActiveAt(now) ||
      (access.resolution.window.endsAt !== null &&
        cmd.expiresAt.getTime() > Date.parse(access.resolution.window.endsAt))
    )
      throw new EntitlementConflictError(MURAL_TRIAL_REQUIREMENT)
    const visitorSnapshot = createMuralVisitorSnapshot('', '', now, audience)
    const trialSnapshot: EntitlementSnapshot = {
      ...visitorSnapshot,
      productId: mural.trialProductId,
      sku: mural.fullRef,
      name: 'Participação no Mural durante o presente',
      courseRef: mural.fullRef,
      fulfillment: { accessType: 'community', courseRef: mural.fullRef },
      // A data efetiva é a mesma da matrícula do curso, preservada em expiresAt.
      accessPolicy: { mode: 'fixed', durationValue: 7, durationUnit: 'days' },
    }
    const common = {
      userId: cmd.userId,
      productKind: 'community',
      accessType: 'community' as const,
      offerId: null,
      now,
      sourceId: cmd.sourceId,
    }
    return [
      {
        ...common,
        productId: mural.trialProductId,
        courseRef: mural.fullRef,
        snapshot: trialSnapshot,
        expiresAt: cmd.expiresAt,
      },
      {
        ...common,
        productId: mural.visitorProductId,
        courseRef: mural.visitorRef,
        snapshot: visitorSnapshot,
        expiresAt: null,
      },
    ]
  }
  private async grantMany(
    accountId: string,
    grants: GrantOneInput[],
    origin: IndependentEntitlementGrantOrigin,
  ): Promise<GrantManualResult> {
    for (let attempt = 0; attempt < MANUAL_SAVE_MAX_ATTEMPTS; attempt++) {
      const ids: string[] = []
      const pending: EntitlementAggregate[] = []
      const requiredExisting: { id: string; version: number }[] = []

      for (const grant of grants) {
        const idempotencyKey = manualIdempotencyKey(grant)
        const existing = await this.deps.entitlements.findByIdempotencyKey(idempotencyKey)
        if (existing) {
          if (existing.isActiveAt(grant.now)) {
            ids.push(existing.id)
            requiredExisting.push({ id: existing.id, version: existing.version })
            continue
          }
          throwManualConflict()
        }

        const entitlement = buildManualEntitlement(grant, idempotencyKey, this.deps.newId())
        pending.push(entitlement)
        ids.push(entitlement.id)
      }

      const outcome = await this.deps.grantWriter.commit({
        accountId,
        items: pending,
        requiredExisting,
        origin,
      })
      if (outcome === 'duplicate-delivery') return { granted: [], deduped: true }
      if (outcome === 'committed') {
        // Catalog lookup and the write may take time. Evaluate only after the original,
        // proof windows and delivery marker have committed, using a fresh read clock.
        const now = new Date(this.deps.clock().getTime())
        const access = await this.deps.entitlements.readAccessByIds(accountId, ids, now)
        return {
          granted: ids.flatMap((id) => {
            const model = access.get(id)
            return model ? [toAdminEntitlementView(model)] : []
          }),
        }
      }

      // Corrida com outro grant manual: nenhum item do lote ficou persistido
      // (`commit` é transacional), então recarrega e tenta classificar de novo
      // como idempotente ativo ou conflito real.
      this.deps.logger?.warn('grant.manual.save_conflict', {
        attempt,
        items: grants.length,
      })
    }

    // Corrida esgotou os retries: erro TRANSITÓRIO (não o 409 terminal) — o
    // webhook grant-manual re-entrega; o admin vê 409 CONCURRENCY_CONFLICT.
    throw new EntitlementSaveRaceError()
  }
}

function manualIdempotencyKey(p: GrantOneInput): string {
  const base = `manual:${p.userId}:${p.productId}`
  return p.sourceId && p.sourceId !== 'manual' ? `${base}:${p.sourceId}` : base
}

function buildManualEntitlement(
  p: GrantOneInput,
  idempotencyKey: string,
  id: string,
): EntitlementAggregate {
  return EntitlementAggregate.grant({
    id,
    userId: p.userId,
    productId: p.productId,
    productKind: p.productKind,
    accessType: p.accessType,
    courseRef: p.courseRef,
    offerId: p.offerId,
    snapshot: p.snapshot,
    sourceKind: 'manual',
    sourceId: p.sourceId ?? 'manual',
    subscriptionId: null,
    grantedAt: p.now,
    expiresAt: p.expiresAt,
    idempotencyKey,
  })
}

function throwManualConflict(): never {
  throw new EntitlementConflictError(
    'Já existe uma matrícula manual para este produto (revogada/expirada). Use estender para reativar.',
  )
}
