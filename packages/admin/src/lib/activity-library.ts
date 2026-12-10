import type {
  ActivityDraftContent,
  ActivityMaterialAudience,
  ActivityPublicationIssue,
  ActivityStudioLevel,
  EditorialCriterionObservation,
} from '@sistemazero/core/activity-library'

/**
 * Modelo do cliente da tela de Bibliotecas (P1-10, B4). Puro e sem `server-only`: pedidos ao BFF
 * `/api/activity-library/*`, recados de recusa, rótulos e as edições imutáveis do rascunho. Quem
 * decide publicar, revisar ou confirmar material é sempre o servidor; aqui só se monta o pedido.
 */

export const ACTIVITY_LIBRARY_API = '/api/activity-library'

/** Recusa do BFF com as faltas apontadas por caminho (`details.issues`), que o `lib/api` descarta. */
export class ActivityRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly issues: readonly ActivityPublicationIssue[] = [],
  ) {
    super(message)
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'

function readIssues(body: unknown): ActivityPublicationIssue[] {
  const issues = (body as { details?: { issues?: unknown } } | null)?.details?.issues
  if (!Array.isArray(issues)) return []
  return issues.filter(
    (issue): issue is ActivityPublicationIssue =>
      typeof issue === 'object' &&
      issue !== null &&
      typeof (issue as { code?: unknown }).code === 'string' &&
      typeof (issue as { message?: unknown }).message === 'string' &&
      Array.isArray((issue as { path?: unknown }).path),
  )
}

/** Pedido ao BFF sem cache; 401 leva ao login, como o `lib/api`. */
export async function activityRequest<T>(
  path: string,
  method: Method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`${ACTIVITY_LIBRARY_API}${path}`, {
    method,
    cache: 'no-store',
    headers: {
      accept: 'application/json',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    ...(signal ? { signal } : {}),
  })
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.href = '/login'
    throw new ActivityRequestError(401, 'UNAUTHORIZED', 'Sessão expirada.')
  }
  const parsed = await res.json().catch(() => null)
  if (!res.ok) {
    const envelope = parsed as { error?: { code?: string; message?: string } } | null
    throw new ActivityRequestError(
      res.status,
      envelope?.error?.code ?? 'ERROR',
      envelope?.error?.message ?? 'Algo deu errado.',
      readIssues(parsed),
    )
  }
  return parsed as T
}

/** O que a tela diz de cada recusa. Sem código conhecido, a frase do servidor. */
const FIXED_MESSAGES: Record<string, string> = {
  FORBIDDEN: 'Só a administração muda as bibliotecas.',
  SERVICE_UNAVAILABLE: 'As bibliotecas não responderam. Tente de novo em instantes.',
  UPSTREAM_ERROR: 'As bibliotecas não responderam. Tente de novo em instantes.',
  MEDIA_NOT_CONFIGURED: 'O envio de arquivos não está ligado neste ambiente.',
  VERSION_CONFLICT: 'Alguém mudou isto antes de você. Abra de novo para ver a versão atual.',
  PREVIEW_STALE: 'O rascunho mudou depois da prévia. Gere uma prévia nova.',
  SELF_REVIEW: 'Quem escreveu o rascunho não revisa. Peça a outra pessoa da equipe.',
}

export function activityErrorMessage(error: unknown): string {
  if (error instanceof ActivityRequestError) return FIXED_MESSAGES[error.code] ?? error.message
  return 'Algo deu errado. Tente de novo.'
}

export function activityErrorIssues(error: unknown): readonly ActivityPublicationIssue[] {
  return error instanceof ActivityRequestError ? error.issues : []
}

export const ISSUE_CODE_LABELS: Record<string, string> = {
  LEARNER_DOCUMENT_REQUIRED: 'Falta o documento da criança',
  SOLUTION_REQUIRED: 'Falta a solução',
  GUIDE_REQUIRED: 'Falta o guia',
  CURRICULAR_REFERENCE_REQUIRED: 'Falta a referência curricular',
  RULE_REF_UNRESOLVED: 'Conferência automática sem objetivo',
  SCHEMA_INVALID: 'Campo incompleto',
  REVIEW_CRITERIA_MISMATCH: 'Revisão não confere com os critérios',
  BASELINE_ALREADY_SATISFIES: 'O projeto base já cumpre tudo',
  AUTHORIAL_GAP_MISSING: 'Sem lacuna para a criança criar',
  SOLUTION_NOT_MEETING: 'A solução não cumpre o critério',
  QUALIFICATION_INCONCLUSIVE: 'Observação inconclusiva',
  MATERIAL_UNVERIFIED: 'Material não confirmado',
  ASSET_LICENSE_REQUIRED: 'Material sem licença',
  EDITORIAL_APPROVAL_MISSING: 'Falta a aprovação editorial',
  SELF_REVIEW: 'Revisão pela mesma pessoa',
  PREVIEW_STALE: 'Prévia desatualizada',
  VERSION_CONFLICT: 'Versão desatualizada',
  LIBRARY_NOT_PUBLISHABLE: 'Biblioteca sem atividade publicada',
}

const PATH_LABELS: Record<string, string> = {
  title: 'título',
  description: 'descrição',
  objectives: 'objetivo',
  criteria: 'critério',
  criterionIds: 'critérios ligados',
  observableResult: 'resultado observável',
  statement: 'enunciado',
  scope: 'alcance',
  verification: 'conferência',
  ruleRef: 'regra',
  studioObjectives: 'objetivos do Estúdio',
  studio: 'Estúdio da variante',
  allowBlocks: 'blocos à vista',
  allowExtensions: 'extensões permitidas',
  requiresAuthorialChange: 'mudança autoral',
  skillsPracticed: 'habilidades',
  curricularReferences: 'referência curricular',
  startingInstructions: 'instruções de início',
  playtestProcedure: 'como experimentar',
  homeGuide: 'guia da família',
  professionalGuide: 'guia profissional',
  variants: 'variante',
  devices: 'aparelhos',
  format: 'formato',
  authorialContribution: 'contribuição autoral',
  requiredChanges: 'mudanças pedidas',
  baseline: 'projeto base',
  solution: 'solução',
  estimatedMinutes: 'minutos',
  prerequisites: 'pré-requisitos',
  supports: 'apoios',
  alternatives: 'alternativas',
  steps: 'etapa',
  learnerDocument: 'documento da criança',
  workspace: 'espaço de trabalho',
  assets: 'materiais da etapa',
  record: 'ficha',
  levels: 'níveis',
  suggestedAges: 'idade sugerida',
  primaryArea: 'área principal',
  secondaryAreas: 'área secundária',
  practice: 'onde se pratica',
  from: 'início',
  to: 'fim',
}

/** `['variants', 0, 'steps', 1, 'learnerDocument']` → "variante 1 › etapa 2 › documento da criança". */
export function formatIssuePath(path: readonly (string | number)[]): string {
  const parts: string[] = []
  for (const segment of path) {
    if (typeof segment === 'number') {
      const last = parts.pop()
      parts.push(last ? `${last} ${segment + 1}` : `item ${segment + 1}`)
    } else parts.push(PATH_LABELS[segment] ?? segment)
  }
  return parts.join(' › ')
}

export const LIBRARY_STATE_LABELS = {
  draft: 'Rascunho',
  published: 'Publicada',
  archived: 'Arquivada',
} as const
export const AUDIENCE_LABELS: Record<ActivityMaterialAudience, string> = {
  learner: 'Criança',
  guardian: 'Família',
  professional: 'Profissional',
  reviewer: 'Revisão (solução)',
}
export {
  ACTIVITY_DEVICE_LABELS as DEVICE_LABELS,
  ACTIVITY_FORMAT_LABELS as FORMAT_LABELS,
  ACTIVITY_TOOL_LABELS as TOOL_LABELS,
} from '@sistemazero/core/activity-library'
export const VARIANT_AUDIENCE_LABELS = {
  home: 'Em casa',
  professional: 'Com profissional',
} as const
export const WITHDRAWAL_REASON_LABELS = {
  correction: 'Correção',
  pedagogical_error: 'Erro pedagógico',
  safety: 'Segurança',
  retired: 'Aposentada',
} as const
export const OBSERVATION_LABELS = {
  met: 'Cumpre',
  not_met: 'Não cumpre',
  inconclusive: 'Inconclusivo',
} as const
export const SCOPE_LABELS = { artifact: 'No projeto', creator_action: 'Ação da criança' } as const
export const VERIFICATION_LABELS = {
  native_check: 'Conferência automática',
  interactive_check: 'Conferência da resposta interativa',
  editorial_observation: 'Observação da equipe',
} as const

/** Preserva a forma das tuplas (como as dependências entre dois passos) e dos arrays. */
export type DeepMutable<T> = T extends object ? { -readonly [K in keyof T]: DeepMutable<T[K]> } : T
export type EditableDraft = DeepMutable<ActivityDraftContent>
export type EditableVariant = EditableDraft['variants'][number]
export type EditableStep = EditableVariant['steps'][number]

export const newRequestId = (): string => crypto.randomUUID()

export type EditableRecord = NonNullable<EditableDraft['record']>

/**
 * Ficha nova: nível 0, sem idade e sem área. A área principal fica para a equipe escolher (a
 * prévia aponta a falta); nível e idade nunca travam nada para a criança.
 */
export function newActivityRecord(): EditableRecord {
  return { levels: { from: 0, to: 0 }, suggestedAges: null, primaryArea: null, secondaryAreas: [] }
}

/** Onde o código curricular é exercitado (estudo, seção 6). */
export const PRACTICE_LABELS = {
  playing: 'Praticado ao jogar',
  building: 'Exercitado ao construir',
} as const

export function editableDraft(content: ActivityDraftContent): EditableDraft {
  return structuredClone(content) as EditableDraft
}

/** Edição imutável: copia o rascunho inteiro, aplica e devolve a cópia. */
export function editDraft(
  draft: EditableDraft,
  edit: (next: EditableDraft) => void,
): EditableDraft {
  const next = structuredClone(draft)
  edit(next)
  return next
}

export function addObjective(draft: EditableDraft): EditableDraft {
  return editDraft(draft, (next) => {
    next.objectives.push({ id: newRequestId(), observableResult: '', criterionIds: [] })
  })
}

export function addCriterion(draft: EditableDraft): EditableDraft {
  return editDraft(draft, (next) => {
    next.criteria.push({
      id: newRequestId(),
      statement: '',
      scope: 'artifact',
      verification: 'editorial_observation',
      ruleRef: null,
      requiresAuthorialChange: false,
    })
  })
}

/** Tirar um critério tira também as ligações dele nos objetivos e nas etapas. */
export function removeCriterion(draft: EditableDraft, criterionId: string): EditableDraft {
  return editDraft(draft, (next) => {
    next.criteria = next.criteria.filter((criterion) => criterion.id !== criterionId)
    for (const objective of next.objectives)
      objective.criterionIds = objective.criterionIds.filter((id) => id !== criterionId)
    for (const variant of next.variants)
      for (const step of variant.steps)
        step.criterionIds = step.criterionIds.filter((id) => id !== criterionId)
  })
}

export function newVariant(modality: 'project' | 'interactive' = 'project'): EditableVariant {
  return {
    id: newRequestId(),
    title: '',
    audience: 'home',
    devices: ['desktop'],
    format: modality === 'interactive' ? 'solve' : null,
    ...(modality === 'interactive' ? { modality } : {}),
    authorialContribution: '',
    requiredChanges: [],
    baseline: null,
    solution: null,
    estimatedMinutes: null,
    prerequisites: [],
    supports: [],
    alternatives: [],
    steps: [],
  }
}

export function newStep(): EditableStep {
  return {
    id: newRequestId(),
    title: '',
    learnerDocument: null,
    workspace: null,
    criterionIds: [],
    assets: [],
  }
}

/** Tirar uma etapa tira as referências a ela nas outras etapas da variante. */
export function removeStep(variant: EditableVariant, stepId: string): void {
  variant.steps = variant.steps.filter((step) => step.id !== stepId)
  for (const step of variant.steps) {
    const workspace = step.workspace
    if (!workspace) continue
    if (workspace.kind === 'playtest' && workspace.projectStepId === stepId) step.workspace = null
    if (workspace.kind === 'project') {
      workspace.importFromSteps = workspace.importFromSteps.filter((id) => id !== stepId)
      if (workspace.start.kind === 'previous_step' && workspace.start.stepId === stepId)
        step.workspace = null
    }
  }
}

export function moveItem<T>(items: T[], index: number, delta: -1 | 1): void {
  const target = index + delta
  if (target < 0 || target >= items.length) return
  const [item] = items.splice(index, 1)
  if (item !== undefined) items.splice(target, 0, item)
}

/** Uma linha por item; linhas vazias saem. */
export const linesToList = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
export const listToLines = (items: readonly string[]): string => items.join('\n')

/** Ponto de partida da revisão: o projeto base sem cumprir e a solução cumprindo. */
export function defaultObservations(
  content: Pick<ActivityDraftContent, 'variants' | 'criteria'>,
): EditorialCriterionObservation[] {
  return content.variants.flatMap((variant) =>
    content.criteria.map((criterion) => ({
      variantId: variant.id,
      criterionId: criterion.id,
      baseline: 'not_met' as const,
      solution: 'met' as const,
      note: '',
    })),
  )
}

/** Para quem precisa ser o material de cada lugar do conteúdo (a mesma régua do servidor). */
export const SLOT_AUDIENCE = {
  learnerDocument: 'learner',
  baseline: 'learner',
  solution: 'reviewer',
  asset: 'learner',
  startProject: 'learner',
  homeGuide: 'guardian',
  professionalGuide: 'professional',
} as const satisfies Record<string, ActivityMaterialAudience>

/** SHA-256 em hexadecimal minúsculo, no navegador. */
export async function sha256HexOfFile(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** "Matemática no 3º ano" → "matematica-no-3-ano" (a régua do slug do Core). */
export function suggestLibrarySlug(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso))
}

/**
 * Reaproveita o `requestId` enquanto o MESMO pedido não tiver resposta: repetir depois de uma
 * resposta perdida vira replay no servidor, não um segundo efeito. Pedido diferente, id novo.
 */
export function pendingRequestIds() {
  let last: { key: string; id: string } | null = null
  return {
    idFor(key: string): string {
      if (last?.key !== key) last = { key, id: newRequestId() }
      return last.id
    },
    settle(): void {
      last = null
    },
  }
}

/** O currículo vira um código no servidor (sem espaços): BNCC, BNCC-2018. */
export function curriculumFrameworkProblem(value: string): string | undefined {
  return /\s/.test(value.trim())
    ? 'Sem espaços no nome do currículo (por exemplo, BNCC ou BNCC-2018).'
    : undefined
}

/** Rótulo de cada degrau da paleta do Estúdio (o `Record` reprova degrau novo sem nome). */
export const ACTIVITY_STUDIO_LEVEL_LABELS: Record<ActivityStudioLevel, string> = {
  'iniciante-2d': 'Iniciante 2D',
  'iniciante-3d': 'Iniciante 3D',
  'intermediario-2d': 'Intermediário 2D',
  'intermediario-3d': 'Intermediário 3D',
  'avancado-2d': 'Avançado 2D',
  'avancado-3d': 'Avançado 3D',
}

export type EditableVariantStudio = NonNullable<EditableVariant['studio']>
type MutableVariantStudio = {
  level?: ActivityStudioLevel
  allowBlocks?: string[]
  allowExtensions?: string[]
  assembler?: boolean
}

/**
 * Aplica uma mudança ao Estúdio da variante e devolve o campo como ele deve ser guardado: lista
 * vazia, degrau "paleta inteira" e montador desligado saem; sem nada, o campo some (`undefined`),
 * e o Estúdio abre como antes.
 */
export function changeVariantStudio(
  current: EditableVariantStudio | undefined,
  change: Partial<MutableVariantStudio>,
): EditableVariantStudio | undefined {
  const merged = { ...current, ...change }
  const next: MutableVariantStudio = {}
  if (merged.level) next.level = merged.level
  if (merged.allowBlocks?.length) next.allowBlocks = [...merged.allowBlocks]
  if (merged.allowExtensions?.length) next.allowExtensions = [...merged.allowExtensions]
  if (merged.assembler) next.assembler = true
  return Object.keys(next).length ? (next as EditableVariantStudio) : undefined
}
