import { resolveActivityStudioObjective } from '@sistemazero/core/activity-library'
import { awaitWithSignal } from '@sistemazero/core/http'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { projectFormatVersion } from '@sistemazero/studio/project-document'
import { isProCheckProject } from '@sistemazero/studio/server-check'
import type { ActivityObjectiveMaterials } from '../../domain/ports/activity-objective-materials.port'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type { ActivityRuleSource } from './activity-attempt.service'

/** One pinned variant and one private material pair for every criterion of the step. */
export class PinnedRevisionActivityRules implements ActivityRuleSource {
  constructor(
    private readonly library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>,
    private readonly materials: ActivityObjectiveMaterials | null,
  ) {}

  async resolve(input: Parameters<ActivityRuleSource['resolve']>[0], signal: AbortSignal) {
    const scope = structuredClone(input)
    signal.throwIfAborted()
    const pinned = await awaitWithSignal(
      () => this.library.pinnedRevision(scope.revisionId),
      signal,
    )
    if (!pinned || pinned.revision.withdrawal?.blocksExecution || !this.materials) return null
    const variant = pinned.content.variants.find((item) => item.id === scope.variantId)
    if (
      !variant?.baseline ||
      !variant.solution ||
      variant.baseline.tool !== 'studio' ||
      variant.solution.tool !== 'studio'
    )
      return null
    const baseline = structuredClone(variant.baseline),
      solution = structuredClone(variant.solution)
    const pinnedMaterials = structuredClone(pinned.materials)
    const criteria = scope.criteria.map((criterion) => ({
      criterionId: criterion.criterionId,
      checks: structuredClone(
        resolveActivityStudioObjective(pinned.content, { ...scope, ...criterion }),
      ),
    }))
    if (!criteria.some((criterion) => criterion.checks?.length)) return null
    const materials = this.materials
    const read = async (reference: typeof baseline, audience: 'learner' | 'reviewer') => {
      const material = pinnedMaterials.find(
        (item) =>
          item.materialId === reference.materialId &&
          item.sha256 === reference.sha256 &&
          item.audience === audience,
      )
      if (!material || material.bytes > 20 * 1024 * 1024 || material.mime !== 'application/json')
        throw new Error('Invalid pinned objective material')
      const bytes = await materials.read(
        { sha256: reference.sha256, bytes: material.bytes },
        signal,
      )
      signal.throwIfAborted()
      if (
        bytes.byteLength !== material.bytes ||
        createHash('sha256').update(bytes).digest('hex') !== reference.sha256
      )
        throw new Error('Pinned objective material digest mismatch')
      const project = copyStudioProjectJson(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)),
      )
      if (
        !project ||
        typeof project !== 'object' ||
        Array.isArray(project) ||
        ('programmingLanguage' in project && project.programmingLanguage === 'python')
      )
        throw new Error('Unsupported activity objective project')
      projectFormatVersion(project)
      if ('kind' in project && project.kind === 'pro') {
        if (!isProCheckProject(project)) throw new Error('Invalid private Pro project')
      } else {
        const files = 'files' in project ? project.files : null
        if (
          !files ||
          typeof files !== 'object' ||
          !['index.html', 'style.css', 'script.js'].every(
            (name) => typeof Reflect.get(files, name) === 'string',
          )
        )
          throw new Error('Invalid private classic project')
      }
      return project
    }
    const settled = await Promise.allSettled([
      read(baseline, 'learner'),
      read(solution, 'reviewer'),
    ])
    const [initial, solutionProject] = settled
    if (initial.status === 'rejected') throw initial.reason
    if (solutionProject.status === 'rejected') throw solutionProject.reason
    const initialProject = initial.value,
      referenceProject = solutionProject.value
    signal.throwIfAborted()
    return { criteria, initialProject, referenceProjects: [initialProject, referenceProject] }
  }
}

import { createHash } from 'node:crypto'
