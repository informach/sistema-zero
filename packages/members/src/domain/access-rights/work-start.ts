import {
  type AccessAction,
  type ResourceRef,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import type { WorkStartRow } from '../ports/access-rights-operations.port'
import { licenseCoverage } from './access-decision'
import { type GrantEvidence, GrantEvidenceSchema } from './access-facts'
import { FamilyDependencySnapshot } from './family-dependency-snapshot'
import { stableAccessId } from './stable-id'

const CONTINUABLE = [
  'created_work',
  'activity_attempt',
  'activity_demo',
  'journey_execution',
  'assignment_variation_response',
] as const
export const CONTINUITY_ACTIONS: readonly AccessAction[] = [
  'continue',
  'edit',
  'execute',
  'read',
  'export',
]
/** Comando do dono do conteúdo logo depois de uma decisão positiva de início. */
export const RecordWorkStartSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  /** The licensed beneficiary remains the real child; authorship is a separate namespace. */
  owner: z
    .strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema })
    .optional(),
  admission: z.literal('existing_work').optional(),
  work: ResourceRefSchema.refine((ref) => (CONTINUABLE as readonly string[]).includes(ref.kind), {
    message: 'Recurso não é trabalho próprio iniciado.',
  }),
  licensedResource: ResourceRefSchema,
})
export type RecordWorkStart = z.infer<typeof RecordWorkStartSchema>
/** Ferramenta livre só cobre a própria criação; o resto exige o mesmo recurso iniciado. */
function licenseMatchesWork(licensed: ResourceRef, work: ResourceRef) {
  if (licensed.kind === 'free_tool')
    return work.kind === 'created_work' && work.tool === licensed.tool
  // Criação livre só nasce de licença de ferramenta livre: Jornada, curso ou biblioteca não cobrem.
  if (work.kind === 'created_work') return JSON.stringify(licensed) === JSON.stringify(work)
  if (
    [
      'activity_attempt',
      'journey_execution',
      'assignment_variation_response',
      'created_work',
    ].includes(licensed.kind)
  )
    return JSON.stringify(licensed) === JSON.stringify(work)
  return ['course', 'journey', 'activity_library', 'legacy_collection'].includes(licensed.kind)
}
export function assertWorkStartResource(command: RecordWorkStart) {
  if (command.work.kind === 'activity_demo') {
    if (
      command.owner?.accountId !== command.work.accountId ||
      command.licensedResource.kind !== 'activity_library'
    )
      throw new AccessDeniedError('A demonstração não corresponde ao dono adulto.')
  } else if (command.owner !== undefined) throw new AccessDeniedError('Dono de trabalho inválido.')
  if (command.admission && command.work.kind !== 'activity_demo')
    throw new AccessDeniedError('Admissão de cobertura inválida.')
  if (!licenseMatchesWork(command.licensedResource, command.work))
    throw new AccessDeniedError('Esta licença não cobre este trabalho.')
}

/** Existing policy/projection, shared by legacy recordStart and atomic activity starts. */
export function projectWorkStartRows(
  command: RecordWorkStart,
  grants: readonly GrantEvidence[],
  now: Date,
): WorkStartRow[] {
  return projectWorkStart(command, grants, now).rows
}
function projectWorkStart(command: RecordWorkStart, grants: readonly GrantEvidence[], now: Date) {
  assertWorkStartResource(command)
  const selection = {
    profileId: command.profileId,
    resource: command.licensedResource,
    action: command.admission ? ('read' as const) : ('start' as const),
  }
  const coverage = licenseCoverage(selection, grants, now)
  if (coverage.state !== 'covered')
    throw new AccessDeniedError('Não há licença atual para iniciar este trabalho.')
  const rows = coverage.grants
    .filter((evidence) => evidence.grant.source.kind !== 'work_continuity')
    .map((evidence) => {
      const allowed = CONTINUITY_ACTIONS.filter(
        (action) =>
          evidence.grant.actions.includes(action) ||
          (action === 'continue' && evidence.grant.actions.includes('start')),
      )
      return {
        id: stableAccessId(
          'work-start',
          command.profileId,
          JSON.stringify(command.work),
          evidence.grant.source.kind,
          evidence.grant.source.id,
        ),
        profileId: command.profileId,
        ...(command.owner ? { owner: command.owner } : {}),
        work: command.work,
        licensedResource: command.licensedResource,
        sourceKind: evidence.grant.source.kind,
        sourceId: evidence.grant.source.id,
        firstGrantId: evidence.grant.id,
        startedAt: now,
        allowedActions: allowed,
      }
    })
    .filter((row) => row.allowedActions.length > 0)
  if (!rows.length) throw new AccessDeniedError('A licença atual não permite continuar o trabalho.')
  return { rows, validUntil: coverage.validUntil }
}
/** Private, immutable commercial evidence for exactly one original start; contains no SID. */
export class OriginalWorkStart {
  readonly #command: RecordWorkStart
  readonly #evidence: readonly GrantEvidence[]
  readonly #rows: readonly WorkStartRow[]
  readonly #startedAt: number
  readonly #window?: AuthorityWindowClock
  readonly #dependency?: FamilyDependencySnapshot
  private constructor(
    command: RecordWorkStart,
    evidence: readonly GrantEvidence[],
    at: Date,
    window?: AuthorityWindowClock,
  ) {
    this.#command = RecordWorkStartSchema.parse(command)
    this.#evidence = GrantEvidenceSchema.array().parse(evidence)
    this.#startedAt = at.getTime()
    if (!window && this.#evidence.some((item) => item.familyDependency?.state === 'known'))
      throw new AccessDeniedError('O início exige a janela financeira original.')
    this.#window = window
    this.#dependency = window
      ? FamilyDependencySnapshot.fromLicenses(
          window,
          this.#evidence.map((item) => item.familyDependency),
        )
      : undefined
    const projection = projectWorkStart(this.#command, this.#evidence, at)
    this.#rows = projection.rows
    if (projection.validUntil !== null) window?.narrow(new Date(projection.validUntil))
    this.assertCurrent()
  }
  static prepare(
    input: RecordWorkStart,
    evidence: readonly GrantEvidence[],
    at: Date,
    admittedGrantIds?: readonly string[],
    window?: AuthorityWindowClock,
  ) {
    const command = RecordWorkStartSchema.parse(input)
    const grants = GrantEvidenceSchema.array().parse(evidence)
    const selected =
      admittedGrantIds === undefined
        ? grants
        : grants.filter((item) => admittedGrantIds.includes(item.grant.id))
    if (
      admittedGrantIds &&
      (new Set(admittedGrantIds).size !== selected.length ||
        admittedGrantIds.some((id) => !selected.some((item) => item.grant.id === id)))
    )
      throw new AccessDeniedError('A cobertura de início mudou. Confira o acesso novamente.')
    return new OriginalWorkStart(command, selected, new Date(at.getTime()), window)
  }
  assertCurrent() {
    this.#window?.current()
  }
  get dependency() {
    this.assertCurrent()
    return this.#dependency
  }
  get command() {
    this.assertCurrent()
    return structuredClone(this.#command)
  }
  get rows() {
    this.assertCurrent()
    return structuredClone(this.#rows)
  }
  get startedAt() {
    this.assertCurrent()
    return new Date(this.#startedAt)
  }
  get sources() {
    this.assertCurrent()
    const byKey = new Map(
      this.#evidence.map((item) => [
        JSON.stringify([item.source.kind, item.source.id]),
        { kind: item.source.kind, id: item.source.id },
      ]),
    )
    return [...byKey.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, source]) => source)
  }
  revalidate(evidence: readonly GrantEvidence[]) {
    this.assertCurrent()
    const ids = new Set(this.#evidence.map((item) => item.grant.id))
    const selected = GrantEvidenceSchema.array()
      .parse(evidence)
      .filter((item) => ids.has(item.grant.id))
    const canonical = (items: readonly GrantEvidence[]) =>
      JSON.stringify(
        [...items]
          .sort((a, b) => a.grant.id.localeCompare(b.grant.id))
          .map((item) => {
            if (!this.#window || item.familyDependency?.state !== 'known') return item
            const { window: _window, ...fact } = item.familyDependency
            return { ...item, familyDependency: fact }
          }),
      )
    if (canonical(selected) !== canonical(this.#evidence))
      throw new AccessDeniedError('A cobertura de início mudou. Confira o acesso novamente.')
    // Reuse the exact policy and original instant; this does not admit a new source or extend time.
    projectWorkStartRows(this.#command, selected, this.startedAt)
    this.assertCurrent()
  }
}
