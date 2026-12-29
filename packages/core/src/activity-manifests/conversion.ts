import { type ActivityDraftContent, ActivityDraftContentSchema } from '../activity-library/drafts'
import { canonicalJson } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { ACTIVITY_MANIFEST_CONTENT_MAX_BYTES, activityManifestJsonBytes } from './limits'
import {
  type ActivityManifestIdResolver,
  type ActivityManifestKeyNode,
  type ActivityManifestKeyResolver,
  ActivityManifestKeySchema,
  activityManifestNodePath,
  materializePortableActivityFields,
  type PortableActivityContent,
  PortableActivityContentSchema,
} from './schemas'

export type ActivityManifestPortabilityIssue = Readonly<{
  path: readonly (string | number)[]
  message: string
}>

export class ActivityManifestPortabilityError extends Error {
  readonly code = 'ACTIVITY_MANIFEST_NOT_PORTABLE'
  constructor(readonly issues: readonly ActivityManifestPortabilityIssue[]) {
    super(issues[0]?.message ?? 'Este conteúdo ainda não pode ser exportado no manifesto V1.')
    this.name = 'ActivityManifestPortabilityError'
  }
}

/** Exportação recusada é explícita: nada é removido para fazer um projeto caber no formato. */
function portabilityIssues(content: ActivityDraftContent): ActivityManifestPortabilityIssue[] {
  const issues: ActivityManifestPortabilityIssue[] = []
  const add = (path: (string | number)[], message: string) => issues.push({ path, message })
  if (content.homeGuide !== null)
    add(
      ['homeGuide'],
      'O guia familiar está em um arquivo; o manifesto V1 suporta apenas orientações inline.',
    )
  if (content.professionalGuide !== null)
    add(
      ['professionalGuide'],
      'O guia profissional está em um arquivo; o manifesto V1 suporta apenas orientações inline.',
    )
  if (content.variants.length === 0)
    add(['variants'], 'Inclua ao menos uma variante interativa antes de exportar.')
  for (const [index, criterion] of content.criteria.entries()) {
    if (
      criterion.verification === 'native_check' ||
      criterion.scope === 'artifact' ||
      criterion.requiresAuthorialChange
    )
      add(
        ['criteria', index],
        'Critérios de projeto não são portáteis no manifesto V1 de atividades interativas.',
      )
  }
  for (const [index, variant] of content.variants.entries()) {
    const path: (string | number)[] = ['variants', index]
    if (variant.modality !== 'interactive')
      add(
        [...path, 'modality'],
        'Esta variante usa um projeto. O manifesto V1 suporta apenas atividades interativas.',
      )
    if (variant.format !== 'solve')
      add(
        [...path, 'format'],
        'A variante interativa precisa usar o formato Resolver antes de exportar.',
      )
    if (variant.baseline !== null || variant.solution !== null)
      add(path, 'Arquivos de projeto base e solução ainda não são portáteis no manifesto V1.')
    if (variant.studio !== undefined || variant.studioObjectives !== undefined)
      add(path, 'Configuração e objetivos do Estúdio ainda não são portáteis no manifesto V1.')
    if (variant.requiredChanges.length)
      add(
        [...path, 'requiredChanges'],
        'Mudanças obrigatórias de projeto não pertencem ao manifesto interativo V1.',
      )
    for (const [stepIndex, step] of variant.steps.entries()) {
      const stepPath = [...path, 'steps', stepIndex]
      if (step.learnerDocument !== null || step.assets.length)
        add(
          stepPath,
          'Esta etapa usa documento ou anexos. O manifesto V1 suporta conteúdo inline, sem arquivos.',
        )
      if (step.workspace?.kind !== 'interactive' && step.workspace?.kind !== 'reflection')
        add(
          [...stepPath, 'workspace'],
          'A etapa precisa ser um desafio interativo ou uma reflexão para ser portátil no V1.',
        )
    }
  }
  return issues
}

function keyNodePath(node: ActivityManifestKeyNode): string {
  return node.kind === 'step' ? `step:${node.variantId}:${node.id}` : `${node.kind}:${node.id}`
}

/** Os UUIDs pertencem ao destino. O resolvedor precisa reutilizar o mapa persistido da importação. */
export function materializeActivityManifestContent(
  input: PortableActivityContent,
  resolveId: ActivityManifestIdResolver,
): ActivityDraftContent {
  const content = PortableActivityContentSchema.parse(input)
  const cache = new Map<string, string>()
  const identities = new Map<string, string>()
  const stableId: ActivityManifestIdResolver = (node) => {
    const path = activityManifestNodePath(node)
    const known = cache.get(path)
    if (known) return known
    const id = IdentityUuidSchema.parse(resolveId(node))
    const scope = node.kind === 'step' ? `step:${node.variantKey}` : node.kind
    const identity = `${scope}:${id}`
    if (identities.has(identity))
      throw new Error(
        'O resolvedor de importação repetiu um UUID para chaves diferentes no mesmo escopo.',
      )
    cache.set(path, id)
    identities.set(identity, path)
    return id
  }
  const result = ActivityDraftContentSchema.parse(
    materializePortableActivityFields(content, stableId),
  )
  if (activityManifestJsonBytes(result) > ACTIVITY_MANIFEST_CONTENT_MAX_BYTES)
    throw new ActivityManifestPortabilityError([
      {
        path: [],
        message:
          'A atividade materializada excede o limite reservado para a edição normal de 1 MiB.',
      },
    ])
  return result
}

/**
 * O resolvedor mantém chaves de uma importação anterior. Em uma atividade manual pode usar
 * `${kind}-${id}`: continua portátil e estável, sem gravar nada durante um GET de exportação.
 */
export function exportActivityManifestContent(
  input: unknown,
  resolveKey: ActivityManifestKeyResolver,
): PortableActivityContent {
  const parsed = ActivityDraftContentSchema.safeParse(input)
  if (!parsed.success)
    throw new ActivityManifestPortabilityError(
      parsed.error.issues.map((issue) => ({
        path: issue.path.map((part) => (typeof part === 'number' ? part : String(part))),
        message: issue.message,
      })),
    )
  const content = parsed.data
  const issues = portabilityIssues(content)
  if (issues.length) throw new ActivityManifestPortabilityError(issues)
  const cache = new Map<string, string>()
  const identities = new Set<string>()
  const stableKey: ActivityManifestKeyResolver = (node) => {
    const path = keyNodePath(node)
    const known = cache.get(path)
    if (known) return known
    const key = ActivityManifestKeySchema.parse(resolveKey(node))
    const scope = node.kind === 'step' ? `step:${node.variantId}` : node.kind
    const identity = `${scope}:${key}`
    if (identities.has(identity))
      throw new Error(
        'O resolvedor de exportação repetiu uma chave para identificações diferentes no mesmo escopo.',
      )
    cache.set(path, key)
    identities.add(identity)
    return key
  }
  const criterionKeys = (ids: readonly string[]) =>
    ids.map((id) => stableKey({ kind: 'criterion', id }))
  const { objectives, criteria, variants, ...fields } = content
  const portable = {
    ...fields,
    objectives: objectives.map(({ id, criterionIds, ...objective }) => ({
      ...objective,
      key: stableKey({ kind: 'objective', id }),
      criterionKeys: criterionKeys(criterionIds),
    })),
    criteria: criteria.map(({ id, ...criterion }) => ({
      ...criterion,
      key: stableKey({ kind: 'criterion', id }),
    })),
    variants: variants.map(({ id, steps, ...variant }) => ({
      ...variant,
      key: stableKey({ kind: 'variant', id }),
      steps: steps.map(({ id: stepId, criterionIds, ...step }) => ({
        ...step,
        key: stableKey({ kind: 'step', id: stepId, variantId: id }),
        criterionKeys: criterionKeys(criterionIds),
      })),
    })),
  }
  const result = PortableActivityContentSchema.safeParse(portable)
  if (!result.success)
    throw new ActivityManifestPortabilityError(
      result.error.issues.map((issue) => ({
        path: issue.path.map((part) => (typeof part === 'number' ? part : String(part))),
        message: issue.message,
      })),
    )
  return result.data
}

/** Chaves ordenadas; a função não inventa versão, remove campo editorial nem calcula autoridade. */
export function canonicalActivityManifestValue(value: unknown): string {
  return canonicalJson(value)
}
