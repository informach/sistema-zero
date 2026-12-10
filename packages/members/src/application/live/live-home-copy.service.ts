import { canonicalJson } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import {
  assembleStudioHomeProject,
  LIVE_HOME_COPY_MAX_BYTES,
  LIVE_HOME_COPY_TERMS_VERSION,
  type LiveEnrollment,
  type LiveHomeCandidate,
  LiveHomeCopyCommandSchema,
  type LiveHomeCopyProvenance,
  type LiveHomeCopyRecord,
  LiveHomeCopyUnreadableError,
  liveHomeCopyObjectKey,
} from '@sistemazero/core/live'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import {
  LiveConflictError,
  LiveNotFoundError,
  LiveUnavailableError,
} from '../../domain/live/live.errors'
import { liveProjectKey } from '../../domain/live/live-course-rules'
import type { LiveCoursePort, LiveStudioBlockRecord } from '../../domain/ports/live-course.port'
import type {
  LiveHomeCreationIndex,
  LiveHomeProjectStorage,
} from '../../domain/ports/live-home-projects.port'
import type {
  LiveActor,
  LiveCohortAggregate,
  LiveRepository,
} from '../../domain/ports/live-repository.port'
import type { LiveWorkspaceRepository } from '../../domain/ports/live-workspace-repository.port'
import type { LiveParentAuthority } from './live-parent-authority'

const CANDIDATE_LIMIT = 60

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Projeto de casa na oficina (proposta Família, item 10): o responsável escolhe uma criação do
 * Estúdio da criança e aceita; o Members confere a vaga, lê a criação no R2, confere a
 * compatibilidade com o primeiro projeto do Estúdio da oficina e guarda uma CÓPIA privada. A sala
 * abre esse projeto a partir da cópia na primeira vez (`seed`). O original não muda; o educador
 * não lista nem lê as criações de casa.
 */
export class LiveHomeCopyService {
  constructor(
    private readonly deps: {
      repository: Pick<LiveRepository, 'findByEnrollment' | 'transaction'>
      courses?: Pick<LiveCoursePort, 'studioBlocks'>
      workspaces: Pick<LiveWorkspaceRepository, 'findByKey'>
      parentAuthority?: LiveParentAuthority
      index?: LiveHomeCreationIndex
      storage?: LiveHomeProjectStorage
      clock: () => Date
      id: () => string
    },
  ) {}

  /** O responsável da criança, com a sessão atual; a vaga ativa da oficina Kids. */
  private async guardianSeat(actor: LiveActor, enrollmentId: string) {
    const authority = this.deps.parentAuthority
    if (!authority || !this.deps.index || !this.deps.storage || !this.deps.courses)
      throw new LiveUnavailableError()
    const window = authority.begin(actor)
    const found = await this.deps.repository.findByEnrollment(enrollmentId, window)
    window.assertCurrent()
    const enrollment = found?.enrollments.find((item) => item.id === enrollmentId)
    if (!found || !enrollment?.learnerId || enrollment.status !== 'active')
      throw new LiveNotFoundError()
    // Projeto de casa é da criança: a oficina adulta não usa esta porta.
    if (found.cohort.course?.audience !== 'kids' || !found.cohort.courseId)
      throw new LiveNotFoundError()
    await authority.session(actor, window)
    if (!(await authority.profile(actor, enrollment.learnerId, window)))
      throw new LiveNotFoundError()
    window.assertCurrent()
    return { aggregate: found, enrollment, learnerId: enrollment.learnerId, window }
  }

  /** O primeiro bloco Estúdio na ordem dos encontros: onde a cadeia do projeto começa. */
  private async target(aggregate: LiveCohortAggregate): Promise<LiveStudioBlockRecord> {
    const courses = this.deps.courses
    if (!courses) throw new LiveUnavailableError()
    const lessons = [...aggregate.sessions]
      .sort((a, b) => a.order - b.order)
      .map((session) => session.lessonId)
      .filter((lessonId): lessonId is string => Boolean(lessonId))
    for (const lessonId of [...new Set(lessons)]) {
      const [block] = await courses.studioBlocks(lessonId)
      if (block && block.courseId === aggregate.cohort.courseId) return block
    }
    throw new LiveConflictError('Esta oficina não tem projeto do Estúdio para continuar.')
  }

  private provenance(record: LiveHomeCopyRecord | undefined): LiveHomeCopyProvenance | null {
    return record ? { name: record.source.name, acceptedAt: record.acceptedAt } : null
  }

  /** As criações do Estúdio da criança que a família pode trazer, e a escolha atual. */
  async candidates(actor: LiveActor, enrollmentId: string) {
    const seat = await this.guardianSeat(actor, enrollmentId)
    const index = this.deps.index
    if (!index) throw new LiveUnavailableError()
    const block = await this.target(seat.aggregate)
    const projectKey = liveProjectKey(block.courseId, block, seat.aggregate.cohort)
    const creations: LiveHomeCandidate[] = await index.candidates(seat.learnerId, CANDIDATE_LIMIT)
    const started = await this.started(seat.learnerId, projectKey)
    return {
      termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
      creations,
      current: this.provenance(
        seat.enrollment.homeCopies?.find((item) => item.projectKey === projectKey),
      ),
      started,
    }
  }

  private async started(learnerId: string, projectKey: string) {
    const workspace = await this.deps.workspaces.findByKey(learnerId, projectKey)
    return Boolean(workspace && workspace.revision > 0)
  }

  /** A família escolhe e aceita: lê, confere, copia e registra na vaga. */
  async choose(actor: LiveActor, enrollmentId: string, raw: unknown) {
    const parsed = LiveHomeCopyCommandSchema.safeParse(raw)
    if (!parsed.success) {
      if (
        raw &&
        typeof raw === 'object' &&
        'termsVersion' in raw &&
        raw.termsVersion !== LIVE_HOME_COPY_TERMS_VERSION
      )
        throw new LiveConflictError('O texto do aceite mudou. Leia de novo antes de decidir.')
      throw new ValidationError('Pedido inválido.')
    }
    const command = parsed.data
    const seat = await this.guardianSeat(actor, enrollmentId)
    const { index, storage } = this.deps
    if (!index || !storage) throw new LiveUnavailableError()
    const block = await this.target(seat.aggregate)
    const projectKey = liveProjectKey(block.courseId, block, seat.aggregate.cohort)
    if (await this.started(seat.learnerId, projectKey))
      throw new LiveConflictError(
        'A criança já começou este projeto na oficina. O trabalho dela fica como está.',
      )
    const creation = await index.current(seat.learnerId, command.itemId)
    if (!creation) throw new LiveNotFoundError()
    if (creation.sealed)
      throw new LiveConflictError(
        'Este projeto usa um cenário que ainda não pode ir para a oficina. Escolha outro projeto.',
      )
    let project: Record<string, unknown>
    try {
      const manifest = await storage.readCreationText(creation.storageRef, LIVE_HOME_COPY_MAX_BYTES)
      if (manifest === null) throw new LiveNotFoundError()
      project = await assembleStudioHomeProject(
        manifest,
        async (hash) => {
          const key = creation.partKeys.get(hash)
          const text = key ? await storage.readCreationText(key, LIVE_HOME_COPY_MAX_BYTES) : null
          if (text === null)
            throw new LiveHomeCopyUnreadableError('Uma parte do projeto guardado sumiu.')
          return text
        },
        sha256Hex,
      )
    } catch (error) {
      if (error instanceof LiveHomeCopyUnreadableError) throw new LiveConflictError(error.message)
      throw error
    }
    // O mesmo ambiente do primeiro projeto da oficina (linguagem, motor, versão).
    if (studioProjectContinuityIssue(project, block.initialProject))
      throw new LiveConflictError(
        'Este projeto foi feito num tipo de Estúdio diferente do da oficina. Escolha outro projeto.',
      )
    const text = canonicalJson(project)
    const bytes = new TextEncoder().encode(text).byteLength
    if (bytes > LIVE_HOME_COPY_MAX_BYTES)
      throw new LiveConflictError('Este projeto é grande demais para a oficina.')
    const sha256 = await sha256Hex(text)
    const objectKey = liveHomeCopyObjectKey(seat.enrollment.id, block.blockId, sha256)
    seat.window.assertCurrent()
    await storage.writeCopy(objectKey, text)
    const record: LiveHomeCopyRecord = {
      blockId: block.blockId,
      projectKey,
      source: {
        tool: 'studio',
        itemId: creation.itemId,
        revision: creation.revision,
        name: creation.name.slice(0, 120),
      },
      objectKey,
      sha256,
      bytes,
      acceptedBy: actor.id,
      acceptedAt: this.deps.clock().toISOString(),
      termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
    }
    await this.deps.repository.transaction(
      seat.aggregate.cohort.id,
      async (aggregate) => {
        const enrollment = aggregate.enrollments.find((item) => item.id === enrollmentId)
        if (
          enrollment?.status !== 'active' ||
          enrollment.learnerId !== seat.learnerId ||
          enrollment.accountId !== seat.enrollment.accountId
        )
          throw new LiveNotFoundError()
        if (await this.started(seat.learnerId, projectKey))
          throw new LiveConflictError(
            'A criança já começou este projeto na oficina. O trabalho dela fica como está.',
          )
        enrollment.homeCopies = [
          ...(enrollment.homeCopies ?? []).filter((item) => item.projectKey !== projectKey),
          record,
        ]
        aggregate.audit.push({
          id: this.deps.id(),
          actorId: actor.id,
          action: 'enrollment.home-copy-accepted',
          targetId: enrollment.id,
          createdAt: this.deps.clock().toISOString(),
        })
      },
      seat.enrollment.accountId,
      seat.window,
    )
    return this.provenance(record)
  }

  /**
   * A semente do projeto do bloco quando a família trouxe um de casa; `null` = a semente do
   * bloco. Confere o hash da cópia: cópia ausente ou alterada nunca vira projeto.
   */
  async seed(
    enrollment: Pick<LiveEnrollment, 'homeCopies'>,
    projectKey: string,
  ): Promise<{ project: Record<string, unknown>; provenance: LiveHomeCopyProvenance } | null> {
    const record = enrollment.homeCopies?.find((item) => item.projectKey === projectKey)
    if (!record || !this.deps.storage) return null
    const text = await this.deps.storage.readCopy(record.objectKey, LIVE_HOME_COPY_MAX_BYTES)
    if (text === null || (await sha256Hex(text)) !== record.sha256) return null
    const project = JSON.parse(text) as unknown
    if (!project || typeof project !== 'object' || Array.isArray(project)) return null
    return {
      project: project as Record<string, unknown>,
      provenance: { name: record.source.name, acceptedAt: record.acceptedAt },
    }
  }

  /** Só a origem, para quem vê o projeto (inclusive o educador): nunca o arquivo de casa. */
  provenanceFor(
    enrollment: Pick<LiveEnrollment, 'homeCopies'> | undefined,
    projectKey: string | null,
  ): LiveHomeCopyProvenance | null {
    if (!projectKey) return null
    return this.provenance(enrollment?.homeCopies?.find((item) => item.projectKey === projectKey))
  }
}
