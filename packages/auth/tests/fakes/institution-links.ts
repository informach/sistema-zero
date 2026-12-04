import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type InstitutionIdentityCommand,
  type InstitutionIdentityReceipt,
  sameInstitutionIdentityScope,
} from '@sistemazero/core/institutions'
import {
  type InstitutionLinkRecord,
  type InstitutionLinkSubject,
  isLinkInForce,
} from '../../src/domain/institution-links/institution-link'
import type {
  FindInForceInput,
  InstitutionLinkRepository,
} from '../../src/domain/ports/institution-link-repository.port'
import type { SaveInstitutionLinkInput } from './institution-link-projection'

/**
 * Vínculos em memória: espelha o adapter Drizzle (um não encerrado por sujeito, instituição e
 * papel; a leitura do token filtra por id E tipo do sujeito; ordem do mais antigo ao mais novo).
 */
export class InMemoryInstitutionLinkRepository implements InstitutionLinkRepository {
  readonly rows = new Map<string, InstitutionLinkRecord>()
  /** Liga uma falha na leitura do token (o login precisa seguir sem a claim). */
  failReads = false

  readonly sources = new Map<string, InstitutionIdentityCommand>()
  async applySource(
    command: InstitutionIdentityCommand,
    now: Date,
  ): Promise<InstitutionIdentityReceipt> {
    const before = this.sources.get(command.sourceRef)
    if (before && !sameInstitutionIdentityScope(before.scope, command.scope))
      throw new ValidationError('Contexto imutável')
    if (
      before?.version === command.version &&
      (before.state !== command.state || before.scope.grade !== command.scope.grade)
    )
      throw new ValidationError('Versão divergente')
    if (!before || before.version < command.version)
      this.sources.set(command.sourceRef, structuredClone(command))
    const source = this.sources.get(command.sourceRef)!
    const scope = source.scope
    const sources = [...this.sources.values()].filter((source) =>
      sameInstitutionIdentityScope(scope, source.scope),
    )
    const active = sources.some((source) => source.state === 'active')
    const status = active
      ? 'active'
      : sources.some((source) => source.state === 'prepared')
        ? 'pending'
        : 'ended'
    const open = [...this.rows.values()].find(
      (row) =>
        row.subjectId === scope.subjectId &&
        row.subjectKind === scope.subjectKind &&
        row.institutionId === scope.institutionId &&
        row.role === scope.role &&
        row.status !== 'ended',
    )
    let linkId: string | null = open?.id ?? null
    if (open)
      this.rows.set(open.id, {
        ...open,
        status,
        endsAt: status === 'ended' ? now : null,
        updatedAt: now,
      })
    else if (status !== 'ended') {
      linkId = randomUUID()
      this.rows.set(linkId, {
        id: linkId,
        ...scope,
        status,
        startsAt: now,
        endsAt: null,
        createdAt: now,
        updatedAt: now,
      })
    }
    return {
      sourceRef: source.sourceRef,
      version: source.version,
      state: source.state,
      linkId,
      active,
    }
  }

  async listInForce(
    subject: InstitutionLinkSubject,
    at: Date,
    limit: number,
  ): Promise<InstitutionLinkRecord[]> {
    if (this.failReads) throw new Error('banco fora do ar')
    return this.sorted()
      .filter(
        (link) =>
          link.subjectId === subject.id &&
          link.subjectKind === subject.kind &&
          isLinkInForce(link, at),
      )
      .slice(0, limit)
      .map((link) => ({ ...link }))
  }

  async hasInForceSchoolStaff(accountId: string, at: Date): Promise<boolean> {
    if (this.failReads) throw new Error('banco fora do ar')
    return [...this.rows.values()].some(
      (link) =>
        link.subjectId === accountId &&
        link.subjectKind === 'account' &&
        link.institutionKind === 'escola' &&
        link.role !== 'aluno' &&
        isLinkInForce(link, at),
    )
  }

  async findInForce(input: FindInForceInput): Promise<InstitutionLinkRecord[]> {
    return this.sorted()
      .filter(
        (link) =>
          link.subjectId === input.subjectId &&
          (!input.subjectKind || link.subjectKind === input.subjectKind) &&
          link.institutionId === input.institutionId &&
          (!input.role || link.role === input.role) &&
          isLinkInForce(link, input.at),
      )
      .map((link) => ({ ...link }))
  }

  async save(
    input: SaveInstitutionLinkInput,
  ): Promise<{ link: InstitutionLinkRecord; created: boolean }> {
    const open = [...this.rows.values()].find(
      (link) =>
        link.subjectId === input.subjectId &&
        link.institutionId === input.institutionId &&
        link.role === input.role &&
        link.status !== 'ended',
    )
    if (open) {
      // Só o que o pedido trouxe (como o `set` do adapter); o resto da linha continua.
      const updated: InstitutionLinkRecord = {
        ...open,
        institutionKind: input.institutionKind,
        updatedAt: input.now,
        ...(input.grade !== undefined ? { grade: input.grade } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
        ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      }
      assertPeriod(updated)
      this.rows.set(open.id, updated)
      return { link: { ...updated }, created: false }
    }
    const link: InstitutionLinkRecord = {
      id: input.id,
      subjectId: input.subjectId,
      subjectKind: input.subjectKind,
      institutionId: input.institutionId,
      institutionKind: input.institutionKind,
      role: input.role,
      grade: input.grade ?? null,
      status: input.status ?? 'active',
      startsAt: input.startsAt ?? input.now,
      endsAt: input.endsAt ?? null,
      createdAt: input.now,
      updatedAt: input.now,
    }
    assertPeriod(link)
    this.rows.set(link.id, link)
    return { link: { ...link }, created: true }
  }

  async end(id: string, at: Date): Promise<InstitutionLinkRecord | null> {
    const link = this.rows.get(id)
    if (!link) return null
    if (link.status !== 'ended') {
      this.rows.set(id, { ...link, status: 'ended', endsAt: at, updatedAt: at })
    }
    return { ...(this.rows.get(id) as InstitutionLinkRecord) }
  }

  private sorted(): InstitutionLinkRecord[] {
    return [...this.rows.values()].sort(
      (a, b) =>
        a.startsAt.getTime() - b.startsAt.getTime() ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    )
  }
}

/** O CHECK `institution_links_period_ck`: o vínculo aberto termina depois de começar. */
function assertPeriod(link: InstitutionLinkRecord): void {
  if (link.status !== 'ended' && link.endsAt && link.endsAt.getTime() <= link.startsAt.getTime())
    throw new ValidationError('O fim do vínculo precisa ser depois do início')
}
