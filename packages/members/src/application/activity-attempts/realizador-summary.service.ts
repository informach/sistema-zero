import { createHash, randomBytes, randomUUID } from 'node:crypto'
import {
  ASSESSMENT_SHARE_LINKS_MAX,
  AssessmentSharedSummarySchema,
  AssessmentShareLinkCreatedSchema,
  AssessmentShareLinkCreateSchema,
  AssessmentShareLinksSchema,
  AssessmentShareTokenSchema,
  assessmentShareLinkExpiresAt,
  RealizadorOwnSummarySchema,
  RealizadorPlacementInputSchema,
  RealizadorPlacementSchema,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  AssessmentShareNotFoundError,
  RealizadorPlacementNotFoundError,
  RealizadorSummaryNotFoundError,
} from '../../domain/activity-attempts/realizador-summary.errors'
import type {
  AssessmentShareLinkRow,
  AssessmentShareLinksRepository,
  RealizadorPlacementsRepository,
} from '../../domain/ports/realizador-summary.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type { DrizzleActivityLearningRepository } from '../../infrastructure/persistence/drizzle/activity-learning.repository'
import type { DrizzleAssessmentShareLinksRepository } from '../../infrastructure/persistence/drizzle/realizador-summary.repository'
import type { ActivityAttemptService, ActivityLearnerInput } from './activity-attempt.service'

/** O SHA-256 em hexadecimal do token do link: o banco só guarda isto. */
export function shareTokenHash(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/** O primeiro nome que vai no link: a primeira palavra do nome do perfil, até 40 letras. */
export function shareFirstName(raw: string | undefined): string | null {
  if (!raw) return null
  let name = raw
  try {
    name = decodeURIComponent(raw)
  } catch {
    return null
  }
  const first = name.normalize('NFC').trim().split(/\s+/)[0] ?? ''
  const clean = first.replace(/[\p{C}]/gu, '').slice(0, 40)
  return clean.length ? clean : null
}

/** O relatório sem a questão explicada (desenho e fala nunca saem pelo resumo nem pelo link). */
const withoutExplained = <R extends { questions: readonly { explained?: unknown }[] }>(
  report: R,
) => ({
  ...report,
  questions: report.questions.map((question) => ({ ...question, explained: null })),
})

const linkView = (row: AssessmentShareLinkRow) => ({
  id: row.id,
  level: row.level,
  createdAt: row.createdAt.toISOString(),
  expiresAt: row.expiresAt.toISOString(),
})

/**
 * O resumo do Realizador (Simulado do Realizador, 19/12/2026): é só da pessoa. Ela lê o completo,
 * gera um link para quem acompanha (só os acertos e o que treinar, ou também o processo; vale 30
 * dias, pode desfazer) e guarda a sondagem (o objetivo, a sugestão e a escolha). A página pública do
 * link lê pelo hash do token, sem sessão, e só o recorte escolhido.
 */
export class RealizadorSummaryService {
  constructor(
    private readonly deps: {
      attempts: Pick<ActivityAttemptService, 'learner'>
      repository: Pick<DrizzleActivityAttemptRepository, 'inLearnerRead'>
      learning: Pick<DrizzleActivityLearningRepository, 'realizadorSummary'>
      shareLinks: AssessmentShareLinksRepository &
        Pick<DrizzleAssessmentShareLinksRepository, 'inPublicRead'>
      placements: RealizadorPlacementsRepository
      clock: () => Date
      /** O token do link (32 bytes em base64url); os testes trocam. */
      token?: () => string
      newId?: () => string
    },
  ) {}

  private attempt(attemptId: string) {
    const parsed = IdentityUuidSchema.safeParse(attemptId)
    if (!parsed.success) throw new RealizadorSummaryNotFoundError()
    return parsed.data
  }

  async own(input: ActivityLearnerInput, attemptId: string) {
    const id = this.attempt(attemptId)
    const who = await this.deps.attempts.learner(input)
    const summary = await this.deps.repository.inLearnerRead(who, (tx, budget) =>
      this.deps.learning.realizadorSummary(tx, budget, who.profileId, id, 'owner'),
    )
    if (!summary) throw new RealizadorSummaryNotFoundError()
    const placement = await this.deps.placements.read(who.profileId)
    who.assertCurrent()
    // A questão explicada sai sem o desenho e a fala (chaves de armazenamento): o resumo mostra os
    // acertos, a nota que a pessoa se deu fica na correção da própria prova.
    return RealizadorOwnSummarySchema.parse({
      ...summary,
      objective: placement?.objective ?? null,
      report: withoutExplained(summary.report),
    })
  }

  async links(input: ActivityLearnerInput, attemptId: string) {
    const id = this.attempt(attemptId)
    const who = await this.deps.attempts.learner(input)
    const rows = await this.deps.shareLinks.live(who.profileId, id, this.deps.clock())
    who.assertCurrent()
    return AssessmentShareLinksSchema.parse({ links: rows.map(linkView) })
  }

  async createLink(
    input: ActivityLearnerInput,
    attemptId: string,
    raw: unknown,
    profileName: string | undefined,
  ) {
    const id = this.attempt(attemptId)
    const body = AssessmentShareLinkCreateSchema.safeParse(raw)
    if (!body.success) throw new ValidationError('Escolha o que o link mostra.')
    const who = await this.deps.attempts.learner(input)
    const token = (this.deps.token ?? (() => randomBytes(32).toString('base64url')))()
    AssessmentShareTokenSchema.parse(token)
    const at = this.deps.clock()
    const row = await this.deps.shareLinks.create({
      id: (this.deps.newId ?? randomUUID)(),
      profileId: who.profileId,
      attemptId: id,
      tokenHash: shareTokenHash(token),
      level: body.data.level,
      firstName: shareFirstName(profileName),
      at,
      expiresAt: new Date(assessmentShareLinkExpiresAt(at)),
      max: ASSESSMENT_SHARE_LINKS_MAX,
    })
    who.assertCurrent()
    return AssessmentShareLinkCreatedSchema.parse({ ...linkView(row), token })
  }

  async revokeLink(input: ActivityLearnerInput, attemptId: string, linkId: string) {
    const id = this.attempt(attemptId)
    const link = IdentityUuidSchema.safeParse(linkId)
    if (!link.success) throw new AssessmentShareNotFoundError()
    const who = await this.deps.attempts.learner(input)
    const done = await this.deps.shareLinks.revoke(who.profileId, id, link.data, this.deps.clock())
    who.assertCurrent()
    if (!done) throw new AssessmentShareNotFoundError()
  }

  /** A página pública: só pelo token; qualquer falha é o mesmo 404. */
  async shared(token: string) {
    if (!AssessmentShareTokenSchema.safeParse(token).success)
      throw new AssessmentShareNotFoundError()
    const now = this.deps.clock()
    const link = await this.deps.shareLinks.resolve(shareTokenHash(token), now)
    if (!link) throw new AssessmentShareNotFoundError()
    const summary = await this.deps.shareLinks.inPublicRead((tx, budget) =>
      this.deps.learning.realizadorSummary(
        tx,
        budget,
        link.profileId,
        link.attemptId,
        link.level === 'process' ? 'link-process' : 'link-scores',
      ),
    )
    if (!summary) throw new AssessmentShareNotFoundError()
    return AssessmentSharedSummarySchema.parse({
      firstName: link.firstName,
      title: summary.title,
      completedAt: summary.completedAt,
      level: link.level,
      expiresAt: link.expiresAt.toISOString(),
      // A questão explicada (desenho e fala) nunca vai ao link público.
      report: withoutExplained(summary.report),
    })
  }

  async placement(input: ActivityLearnerInput) {
    const who = await this.deps.attempts.learner(input)
    const row = await this.deps.placements.read(who.profileId)
    who.assertCurrent()
    if (!row) throw new RealizadorPlacementNotFoundError()
    return RealizadorPlacementSchema.parse({ ...row, updatedAt: row.updatedAt.toISOString() })
  }

  async savePlacement(input: ActivityLearnerInput, raw: unknown) {
    const body = RealizadorPlacementInputSchema.safeParse(raw)
    if (!body.success) throw new ValidationError('Sondagem inválida.')
    const who = await this.deps.attempts.learner(input)
    const row = await this.deps.placements.write(who.profileId, body.data, this.deps.clock())
    who.assertCurrent()
    return RealizadorPlacementSchema.parse({ ...row, updatedAt: row.updatedAt.toISOString() })
  }
}
