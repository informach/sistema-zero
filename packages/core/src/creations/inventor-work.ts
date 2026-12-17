/**
 * O trabalho do Inventor guardado DENTRO do projeto (proposta "Pinta e Molda para o Inventor",
 * 17/12/2026): o plano por partes, o registro de hipóteses, os créditos e as conferências do
 * "Conferir no jogo". Os mesmos campos no Pinta (desenho vetorial) e no Molda (documento da cena);
 * aqui ficam os tipos, os tetos e os saneadores, que nunca lançam: o que não serve sai, o resto fica.
 *
 * Módulo próprio, fora do barril `creations` (os pacotes do studio-runtime importam o barril).
 * Puro: nada de React nem de armazenamento.
 *
 * Os textos são escritos pela criança: ficam no arquivo e nunca vão para a voz da plataforma.
 * Nenhum destes campos entra na impressão do conteúdo (marcar uma conferência não muda o desenho);
 * quem calcula a impressão para as conferências tira estes campos antes (`INVENTOR_WORK_KEYS`).
 */

export const INVENTOR_WORK_LIMITS = {
  planParts: 12,
  partName: 48,
  howToCheck: 80,
  estimateMax: 6,
  tests: 30,
  testText: 120,
  seenText: 160,
  credits: 20,
  creditText: 80,
} as const

/** Os campos do Inventor no documento. Quem calcula impressão para as conferências os tira. */
export const INVENTOR_WORK_KEYS = ['plan', 'testLog', 'credits', 'checks'] as const

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/
const FINGERPRINT_PATTERN = /^v[12]:[a-f0-9]{64}$/

export type InventorPartState = 'fazer' | 'fazendo' | 'feito'
export const INVENTOR_PART_STATES: readonly InventorPartState[] = ['fazer', 'fazendo', 'feito']

/** Uma parte do plano: depende de outra parte (pelo id) ou de nenhuma. */
export interface InventorPlanPart {
  id: string
  name: string
  state: InventorPartState
  dependsOn: string | null
  /** Como a criança confere que a parte ficou pronta. */
  check: string
  /** Quantas aulas ela estimou (1 a `estimateMax`). */
  estimate: number
  /** Quantas aulas levou, quando ficou feita. */
  took: number | null
}

/** As três conferências do "Conferir no jogo". */
export type InventorCheckId = 'tamanho' | 'visivel' | 'contato'
export const INVENTOR_CHECK_IDS: readonly InventorCheckId[] = ['tamanho', 'visivel', 'contato']

export type InventorTestStatus = 'aberta' | 'confirmou' | 'naoConfirmou'
export const INVENTOR_TEST_STATUSES: readonly InventorTestStatus[] = [
  'aberta',
  'confirmou',
  'naoConfirmou',
]

/** Uma hipótese do registro: "Acho que…", e depois o que ela viu ao testar. */
export interface InventorTest {
  id: string
  text: string
  status: InventorTestStatus
  seen: string
  /** A conferência a que a hipótese está ligada, se alguma. */
  checkId: InventorCheckId | null
  /** Quando foi escrita (milissegundos). */
  at: number
}

export type InventorCreditKind = 'mim' | 'reuso' | 'ajuda'
export const INVENTOR_CREDIT_KINDS: readonly InventorCreditKind[] = ['mim', 'reuso', 'ajuda']

export interface InventorCredit {
  id: string
  kind: InventorCreditKind
  text: string
}

/** Cada conferência marcada guarda a impressão do conteúdo de quando foi marcada. */
export type InventorChecks = Partial<Record<InventorCheckId, string>>

export interface InventorWork {
  plan?: InventorPlanPart[]
  testLog?: InventorTest[]
  credits?: InventorCredit[]
  checks?: InventorChecks
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Texto aparado, sem caractere de controle, no teto; vazio = `null`. */
function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  let spaced = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    spaced += code < 32 || code === 127 ? ' ' : char
  }
  const text = spaced.replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, max) : null
}

const cleanId = (value: unknown): string | null =>
  typeof value === 'string' && ID_PATTERN.test(value) ? value : null

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null =>
  typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : null

const wholeIn = (value: unknown, min: number, max: number): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null

/**
 * O plano saneado. Parte sem id ou nome sai; id repetido fica só o primeiro; dependência que não
 * aponta para outra parte da lista vira `null`, e uma dependência que fecharia um ciclo também
 * (de cima para baixo: a parte que fecha o ciclo perde a dependência). Lista vazia = `undefined`.
 */
export function sanitizeInventorPlan(raw: unknown): InventorPlanPart[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const parts: InventorPlanPart[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (parts.length >= INVENTOR_WORK_LIMITS.planParts) break
    if (!record(item)) continue
    const id = cleanId(item.id)
    const name = cleanText(item.name, INVENTOR_WORK_LIMITS.partName)
    if (!id || !name || seen.has(id)) continue
    seen.add(id)
    const state = oneOf(item.state, INVENTOR_PART_STATES) ?? 'fazer'
    const estimate = wholeIn(item.estimate, 1, INVENTOR_WORK_LIMITS.estimateMax) ?? 1
    const took = state === 'feito' ? wholeIn(item.took, 1, 99) : null
    parts.push({
      id,
      name,
      state,
      dependsOn: cleanId(item.dependsOn),
      check: cleanText(item.check, INVENTOR_WORK_LIMITS.howToCheck) ?? '',
      estimate,
      took,
    })
  }
  const ids = new Set(parts.map((part) => part.id))
  const byId = new Map<string, InventorPlanPart>()
  for (const part of parts) {
    if (part.dependsOn !== null && (part.dependsOn === part.id || !ids.has(part.dependsOn)))
      part.dependsOn = null
    byId.set(part.id, part)
  }
  for (const part of parts) {
    // Anda pela corrente de dependências; voltar a esta parte é ciclo: ela perde a dependência.
    let at = part.dependsOn
    let steps = 0
    while (at !== null && steps <= parts.length) {
      if (at === part.id) {
        part.dependsOn = null
        break
      }
      at = byId.get(at)?.dependsOn ?? null
      steps += 1
    }
  }
  return parts.length ? parts : undefined
}

/** O registro saneado (hipóteses sem texto saem; id repetido fica o primeiro). */
export function sanitizeInventorTestLog(raw: unknown): InventorTest[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const tests: InventorTest[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (tests.length >= INVENTOR_WORK_LIMITS.tests) break
    if (!record(item)) continue
    const id = cleanId(item.id)
    const text = cleanText(item.text, INVENTOR_WORK_LIMITS.testText)
    if (!id || !text || seen.has(id)) continue
    seen.add(id)
    const status = oneOf(item.status, INVENTOR_TEST_STATUSES) ?? 'aberta'
    tests.push({
      id,
      text,
      status,
      seen: status === 'aberta' ? '' : (cleanText(item.seen, INVENTOR_WORK_LIMITS.seenText) ?? ''),
      checkId: oneOf(item.checkId, INVENTOR_CHECK_IDS),
      at: typeof item.at === 'number' && Number.isFinite(item.at) && item.at >= 0 ? item.at : 0,
    })
  }
  return tests.length ? tests : undefined
}

/** Os créditos saneados. */
export function sanitizeInventorCredits(raw: unknown): InventorCredit[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const credits: InventorCredit[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (credits.length >= INVENTOR_WORK_LIMITS.credits) break
    if (!record(item)) continue
    const id = cleanId(item.id)
    const kind = oneOf(item.kind, INVENTOR_CREDIT_KINDS)
    const text = cleanText(item.text, INVENTOR_WORK_LIMITS.creditText)
    if (!id || !kind || !text || seen.has(id)) continue
    seen.add(id)
    credits.push({ id, kind, text })
  }
  return credits.length ? credits : undefined
}

/** As conferências saneadas: só as três conhecidas, cada uma com uma impressão válida. */
export function sanitizeInventorChecks(raw: unknown): InventorChecks | undefined {
  if (!record(raw)) return undefined
  const checks: InventorChecks = {}
  for (const id of INVENTOR_CHECK_IDS) {
    const value = raw[id]
    if (typeof value === 'string' && FINGERPRINT_PATTERN.test(value)) checks[id] = value
  }
  return Object.keys(checks).length ? checks : undefined
}

/**
 * Os quatro campos saneados de uma vez, só os presentes (campo vazio não é escrito: o documento
 * sem trabalho do Inventor continua byte a byte igual).
 */
export function sanitizeInventorWork(raw: Record<string, unknown>): InventorWork {
  const work: InventorWork = {}
  const plan = sanitizeInventorPlan(raw.plan)
  const testLog = sanitizeInventorTestLog(raw.testLog)
  const credits = sanitizeInventorCredits(raw.credits)
  const checks = sanitizeInventorChecks(raw.checks)
  if (plan) work.plan = plan
  if (testLog) work.testLog = testLog
  if (credits) work.credits = credits
  if (checks) work.checks = checks
  return work
}

/** O documento tem algum campo do Inventor? (decide o carimbo do formato) */
export function hasInventorWork(doc: Partial<Record<string, unknown>>): boolean {
  return INVENTOR_WORK_KEYS.some((key) => doc[key] !== undefined)
}

/** O documento sem os campos do Inventor (para calcular a impressão das conferências). */
export function withoutInventorWork<T extends Record<string, unknown>>(doc: T): T {
  const copy: Record<string, unknown> = { ...doc }
  for (const key of INVENTOR_WORK_KEYS) delete copy[key]
  return copy as T
}

/** A parte de que esta espera: a dependência ainda não feita (nunca quando ela mesma está feita). */
export function inventorPartWaitsFor(
  plan: readonly InventorPlanPart[],
  part: InventorPlanPart,
): InventorPlanPart | null {
  if (part.state === 'feito' || part.dependsOn === null) return null
  const dep = plan.find((candidate) => candidate.id === part.dependsOn)
  return dep && dep.state !== 'feito' ? dep : null
}

/** O próximo estado do botão da parte: fazer → fazendo → feito → fazer. */
export function nextInventorPartState(state: InventorPartState): InventorPartState {
  return state === 'fazer' ? 'fazendo' : state === 'fazendo' ? 'feito' : 'fazer'
}

export type InventorCheckState = 'hipotese' | 'conferido' | 'mudou'

/**
 * O estado de uma conferência: nunca marcada = hipótese; marcada com a impressão de agora =
 * conferida; marcada com outra impressão (o desenho mudou depois) = mudou. Sem a impressão de agora
 * (não deu para calcular), a marcada conta como mudou: melhor conferir de novo do que confiar.
 */
export function inventorCheckState(
  checks: InventorChecks | undefined,
  id: InventorCheckId,
  current: string | null,
): InventorCheckState {
  const marked = checks?.[id]
  if (!marked) return 'hipotese'
  return current !== null && marked === current ? 'conferido' : 'mudou'
}

/** As conferências que mudaram depois de marcadas. */
export function staleInventorChecks(
  checks: InventorChecks | undefined,
  current: string | null,
): InventorCheckId[] {
  return INVENTOR_CHECK_IDS.filter((id) => inventorCheckState(checks, id, current) === 'mudou')
}

/** Um id novo para parte, hipótese ou crédito. */
export function newInventorId(prefix: 'p' | 't' | 'c'): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14)
  return `${prefix}${random}`
}
