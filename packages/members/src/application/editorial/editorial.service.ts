import {
  type ContentRolesView,
  type ContentRoleTarget,
  contentRolesInputSchema,
  EDITORIAL_LIST_MAX,
  EDITORIAL_PUBLISHED_VISIBLE_DAYS,
  EDITORIAL_TARGETS_BY_KIND,
  type EditorialItemView,
  type EditorialKind,
  type EditorialTarget,
  type EditorialTargetKind,
  editorialCheckInputSchema,
  editorialItemInputSchema,
  editorialItemPatchSchema,
  FINAL_REVIEW_CHECK,
  QUALIFICATION_CHECKS,
  qualificationState,
} from '@sistemazero/core/editorial'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import {
  EditorialError,
  editorialConflict,
  editorialLocked,
  editorialNotFound,
  finalReviewNeedsAuthor,
  finalReviewSamePerson,
  notQualified,
} from '../../domain/editorial/editorial.errors'
import type {
  EditorialClearance,
  EditorialPerson,
  EditorialPublicationGate,
  EditorialRepository,
  EditorialTargetStatus,
} from '../../domain/ports/editorial-repository.port'

/** Quem age na esteira: a sessão da equipe que a rota conferiu. */
export interface EditorialActor extends EditorialPerson {
  role: string
}

interface SafeParser<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: { message: string }[] } }
}

function parse<T>(schema: SafeParser<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  throw new EditorialError(
    'EDITORIAL_INPUT_INVALID',
    result.error.issues[0]?.message ?? 'Confira os campos.',
  )
}

const invalid = (message: string) => new EditorialError('EDITORIAL_INPUT_INVALID', message)

function assertTargetFits(kind: EditorialKind, target: EditorialTarget | null): void {
  if (target && !EDITORIAL_TARGETS_BY_KIND[kind].includes(target.kind))
    throw invalid('Este tipo de item não aponta para esse conteúdo.')
}

function assertDifferentPeople(
  author: EditorialPerson | null,
  reviewer: EditorialPerson | null,
): void {
  if (author && reviewer && author.userId === reviewer.userId)
    throw invalid('Quem revisa não pode ser quem fez.')
}

function missingLabels(item: EditorialItemView): string[] {
  return qualificationState(item.kind, item.checks).missing.map((check) => check.label)
}

/** O tipo de item que é o próprio conteúdo de cada alvo. */
const OWN_KIND_OF_TARGET: Record<EditorialTargetKind, EditorialItemView['kind']> = {
  course: 'curso',
  lesson: 'aula',
  library: 'biblioteca',
  activity: 'atividade',
}

/**
 * A esteira de publicação: pauta, autoria e revisão, produção, qualificação e publicado. Também é
 * a trava que os editores do conteúdo consultam antes de publicar.
 */
export class EditorialService implements EditorialPublicationGate {
  private readonly clock: () => Date
  private readonly logger?: Pick<Logger, 'warn'>
  /** Sem leitor, nenhum conteúdo conta como no ar: o item ligado só fecha pelo editor dele. */
  private readonly targets: EditorialTargetStatus

  constructor(
    private readonly repository: EditorialRepository,
    options: {
      clock?: () => Date
      logger?: Pick<Logger, 'warn'>
      targets?: EditorialTargetStatus
    } = {},
  ) {
    this.clock = options.clock ?? (() => new Date())
    this.logger = options.logger
    this.targets = options.targets ?? { isLive: async () => false }
  }

  /** `courseIds`: só os itens destes cursos (o professor, Lote 16); `null` = todos. */
  async list(
    courseIds: readonly string[] | null = null,
  ): Promise<{ items: EditorialItemView[]; capped: boolean }> {
    const now = this.clock()
    return this.repository.list({
      publishedSince: new Date(now.getTime() - EDITORIAL_PUBLISHED_VISIBLE_DAYS * 86_400_000),
      limit: EDITORIAL_LIST_MAX,
      courseIds,
    })
  }

  async get(id: string): Promise<EditorialItemView> {
    const item = await this.repository.get(id)
    if (!item) throw editorialNotFound()
    return item
  }

  /** `options.id` torna a criação idempotente (o mesmo id devolve o item que já existe). */
  async create(
    actor: EditorialActor,
    body: unknown,
    options: { id?: string } = {},
  ): Promise<EditorialItemView> {
    const input = parse(editorialItemInputSchema, body)
    assertTargetFits(input.kind, input.target)
    assertDifferentPeople(input.author, input.reviewer)
    return this.repository.create(
      input,
      { userId: actor.userId, name: actor.name },
      this.clock(),
      options.id,
    )
  }

  async update(_actor: EditorialActor, id: string, body: unknown): Promise<EditorialItemView> {
    const patch = parse(editorialItemPatchSchema, body)
    const item = await this.get(id)
    if (item.stage === 'publicado') throw editorialLocked()
    if (patch.version !== item.version) throw editorialConflict()
    const target = patch.target === undefined ? item.target : patch.target
    const author = patch.author === undefined ? item.author : patch.author
    const reviewer = patch.reviewer === undefined ? item.reviewer : patch.reviewer
    assertTargetFits(item.kind, target)
    assertDifferentPeople(author, reviewer)
    if (patch.stage === 'publicado') {
      // Conteúdo ligado que ainda não está no ar publica pelo editor dele (a trava fecha o item).
      // O que já está no ar (uma correção numa aula publicada, por exemplo) fecha por aqui.
      if (target && !(await this.targets.isLive(target.kind, target.id)))
        throw invalid(
          'Este conteúdo ainda não está no ar: publique pelo editor dele, e a Publicação fecha o item sozinha.',
        )
      // Aviso antecipado; o repositório confere de novo sob a trava do item.
      const missing = qualificationState(
        item.kind,
        item.checks.filter(
          (check) =>
            !(
              check.key === FINAL_REVIEW_CHECK &&
              patch.author &&
              check.doneBy.userId === patch.author.userId
            ),
        ),
      ).missing.map((check) => check.label)
      if (missing.length > 0) throw notQualified(missing)
    }
    const updated = await this.repository.update(id, patch, { now: this.clock() })
    if (!updated) throw editorialConflict()
    return updated
  }

  async setCheck(
    actor: EditorialActor,
    id: string,
    key: string,
    body: unknown,
  ): Promise<EditorialItemView> {
    const input = parse(editorialCheckInputSchema, body)
    const item = await this.get(id)
    if (item.stage === 'publicado') throw editorialLocked()
    if (!QUALIFICATION_CHECKS[item.kind].some((check) => check.key === key))
      throw invalid('Esta conferência não faz parte da lista deste tipo.')
    // Aviso antecipado; o repositório confere de novo sob a trava do item.
    if (input.done && key === FINAL_REVIEW_CHECK) {
      if (!item.author) throw finalReviewNeedsAuthor()
      if (item.author.userId === actor.userId) throw finalReviewSamePerson()
    }
    const updated = await this.repository.setCheck(
      id,
      key,
      input.done
        ? { done: true, by: { userId: actor.userId, name: actor.name }, note: input.note }
        : { done: false },
      this.clock(),
    )
    if (!updated) {
      const fresh = await this.repository.get(id)
      throw fresh ? editorialLocked() : editorialNotFound()
    }
    return updated
  }

  async assertReady(
    kind: EditorialTargetKind,
    id: string,
    options: { goingLive: boolean },
  ): Promise<EditorialClearance> {
    const open = await this.repository.openByTarget(kind, id)
    // Pôr no ar exige o item do próprio conteúdo (a aula, o curso...) e o que já está em
    // qualificação. Uma explicação ou correção que nasceu das dúvidas e ainda está no começo não
    // trava a volta de uma aula que já estava pronta.
    const counted = open.filter(
      (item) =>
        item.stage === 'qualificacao' ||
        (options.goingLive && item.kind === OWN_KIND_OF_TARGET[kind]),
    )
    for (const item of counted) {
      const missing = missingLabels(item)
      if (missing.length > 0)
        throw new EditorialError(
          'EDITORIAL_NOT_QUALIFIED',
          `A Publicação ainda não qualificou "${item.title}". Falta: ${missing.join('; ')}.`,
        )
    }
    return { kind, id, itemIds: counted.map((item) => item.id) }
  }

  /**
   * O conteúdo já foi publicado quando isto roda: uma falha aqui não desfaz a publicação nem vira
   * erro para quem publicou. Fica registrada, e o item continua aberto no quadro (e fecha por lá,
   * porque o conteúdo já está no ar).
   */
  async markPublished(clearance: EditorialClearance): Promise<void> {
    if (clearance.itemIds.length === 0) return
    try {
      await this.repository.markPublishedIfQualified(clearance.itemIds, this.clock())
    } catch (error) {
      this.logger?.warn('editorial.mark_published_failed', {
        targetKind: clearance.kind,
        targetId: clearance.id,
        error: serializeError(error),
      })
    }
  }

  contentRoles(kind: ContentRoleTarget, id: string): Promise<ContentRolesView> {
    return this.repository.contentRoles(kind, id)
  }

  async replaceContentRoles(actor: EditorialActor, body: unknown): Promise<ContentRolesView> {
    if (!TEAM_ADMIN_ROLES.some((role) => role === actor.role))
      throw new ForbiddenError('Só a administração escolhe quem faz e quem revisa o conteúdo.')
    const input = parse(contentRolesInputSchema, body)
    return this.repository.replaceContentRoles(input, actor.userId, this.clock())
  }
}
