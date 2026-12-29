import { evaluatesCenaVivaResult } from './cena-viva-result'
import { evaluatesChangedGamePosition, evaluatesCollectionMemory } from './collection-memory'
import { evaluatesGameCausality } from './game-causality'
import { ProjectStructureAnalysisLimitError } from './project-analysis-limit'
import { isExecutionRule } from './project-execution'
import {
  isProjectBlockPattern,
  normalizeProjectFieldText,
  type ProjectBlockPattern,
  type ProjectFieldRange,
  type SectionStructureRule,
} from './section-progression'

export const PROJECT_CHECK_AREAS = {
  structure: 'Estrutura',
  appearance: 'Aparência',
  molds: 'Meus moldes',
  start: 'Ao iniciar',
  events: 'Quando acontecer',
  loops: 'Enquanto estiver rodando',
} as const
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const enabled = (n: Record<string, unknown>) =>
  n.disabled !== true &&
  n.enabled !== false &&
  !(Array.isArray(n.disabledReasons) && n.disabledReasons.length)

/** Blockly serializes numbers as either numbers or decimal text, never JS expressions. */
function fieldNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (
    typeof value !== 'string' ||
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())
  )
    return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function inRange(value: unknown, range: ProjectFieldRange): boolean {
  const number = fieldNumber(value)
  return (
    number !== undefined &&
    (range.min === undefined || (range.minExclusive ? number > range.min : number >= range.min)) &&
    (range.max === undefined || (range.maxExclusive ? number < range.max : number <= range.max))
  )
}

function literal(node: unknown): unknown {
  if (!record(node) || !enabled(node) || !record(node.fields)) return undefined
  const key = (
    {
      sz_val_number: 'NUM',
      math_number: 'NUM',
      sz_val_text: 'TEXT',
      sz_val_string: 'TEXT',
      text: 'TEXT',
      sz_val_bool: 'VALUE',
      sz_val_color: 'COLOR',
    } as Record<string, string>
  )[String(node.type)]
  if (!key) return undefined
  return node.fields[key] ?? node.fields.VALUE
}

export { ProjectStructureAnalysisLimitError } from './project-analysis-limit'

/** Optional server adapter for typed identifiers; literals retain the core comparison. */
export type ProjectBlockFieldMatcher = (input: {
  block: Readonly<Record<string, unknown>>
  blockType: string
  field: string
  expected: string | number | boolean
  actual: unknown
  area: string
}) => boolean | undefined

/** Only connected, enabled blocks inside an actual project area count. */
function matchesBlock(
  rule: Extract<SectionStructureRule, { type: 'usesBlock' }>,
  state: unknown,
  valueBlockTypes?: ReadonlySet<string>,
  fieldMatcher?: ProjectBlockFieldMatcher,
): boolean {
  if (!record(state) || !record(state.blocks) || !Array.isArray(state.blocks.blocks)) return false
  if (!isProjectBlockPattern(rule)) return false
  let budget = 200_000
  const spend = () => {
    if (--budget < 0) throw new ProjectStructureAnalysisLimitError()
    return true
  }
  function child(input: unknown): unknown {
    if (!record(input)) return undefined
    const shadow = input.shadow
    return (
      input.block ??
      (record(shadow) &&
      (literal(shadow) !== undefined || valueBlockTypes?.has(String(shadow.type)))
        ? shadow
        : undefined)
    )
  }
  function follows(node: Record<string, unknown>, type: string): boolean {
    let next: unknown = record(node.next) ? node.next.block : undefined
    while (record(next) && spend()) {
      if (enabled(next) && next.type === type) return true
      next = record(next.next) ? next.next.block : undefined
    }
    return false
  }
  function patternMatches(pattern: ProjectBlockPattern, node: unknown, area: string): boolean {
    if (!spend() || !record(node) || !enabled(node) || node.type !== pattern.blockType) return false
    const fields = record(node.fields) ? node.fields : {}
    const inputs = record(node.inputs) ? node.inputs : {}
    const fieldMatches = (key: string, expected: string | number | boolean) =>
      Object.hasOwn(fields, key) &&
      (fieldMatcher?.({
        block: node,
        blockType: pattern.blockType,
        field: key,
        expected,
        actual: fields[key],
        area,
      }) ??
        String(fields[key]) === String(expected))
    return (
      (!pattern.beforeBlock || follows(node, pattern.beforeBlock)) &&
      (!pattern.beforePattern ||
        chainMatches(
          pattern.beforePattern,
          record(node.next) ? node.next.block : undefined,
          area,
        )) &&
      Object.entries(pattern.fields ?? {}).every(([key, value]) => fieldMatches(key, value)) &&
      (!pattern.fieldAlternatives ||
        pattern.fieldAlternatives.some((alternative) =>
          Object.entries(alternative).every(([key, value]) => fieldMatches(key, value)),
        )) &&
      Object.entries(pattern.fieldOptions ?? {}).every(([key, options]) =>
        options.some((value) => fieldMatches(key, value)),
      ) &&
      Object.entries(pattern.fieldRanges ?? {}).every(
        ([key, range]) => Object.hasOwn(fields, key) && inRange(fields[key], range),
      ) &&
      Object.entries(pattern.fieldText ?? {}).every(([key, criterion]) => {
        const value = fields[key]
        if (!Object.hasOwn(fields, key) || typeof value !== 'string' || value.trim().length === 0)
          return false
        if (!criterion.containsAll) return true
        const words = ` ${normalizeProjectFieldText(value)} `
        return criterion.containsAll.every((group) =>
          group.some((phrase) => words.includes(` ${normalizeProjectFieldText(phrase)} `)),
        )
      }) &&
      Object.entries(pattern.inputs ?? {}).every(([key, value]) => {
        const actual = literal(child(inputs[key]))
        return actual !== undefined && String(actual) === String(value)
      }) &&
      Object.entries(pattern.inputBlocks ?? {}).every(([key, expected]) =>
        chainMatches(expected, child(inputs[key]), area),
      ) &&
      Object.entries(pattern.inputBlocksAll ?? {}).every(([key, patterns]) => {
        const head = child(inputs[key])
        return patterns.every((expected) => chainMatches(expected, head, area))
      })
    )
  }
  function chainMatches(expected: ProjectBlockPattern, head: unknown, area: string): boolean {
    let current = head
    while (record(current) && spend()) {
      if (patternMatches(expected, current, area)) return true
      current = record(current.next) ? current.next.block : undefined
    }
    return false
  }
  let count = 0
  const stack: { node: unknown; area: string; ancestors: string[]; hat?: true }[] = []
  for (const root of state.blocks.blocks) {
    if (!record(root) || !enabled(root)) continue
    const area = String(root.type).replace(/^sz_frame_/, '')
    // Áreas próprias de uma extensão (`sz_frame_<extensão>_<área>`, ex.: as três do Jogo de
    // Treino) contam para o objetivo sem área declarada; as do núcleo continuam as mesmas.
    const extensionArea = /^sz_frame_[a-z0-9]+_[a-z0-9]+$/.test(String(root.type))
    if (!(area in PROJECT_CHECK_AREAS) && root.type !== 'sz_frame_behavior' && !extensionArea)
      continue
    stack.push({
      node: root,
      area: area === 'behavior' ? 'start' : area,
      ancestors: [],
      ...(extensionArea ? { hat: true as const } : {}),
    })
  }
  while (stack.length && spend()) {
    const current = stack.pop()
    if (!current || !record(current.node)) continue
    const { node, area, ancestors } = current
    // Disabled statements do not disable their following sibling.
    // O programa de um chapéu de extensão (os "Quando" da Cena Viva) fica EMBAIXO dele, não numa
    // entrada: para o "dentro de", os comandos dessa fila pertencem ao chapéu.
    if (record(node.next))
      stack.push({
        node: node.next.block,
        area,
        ancestors: current.hat ? [...ancestors, String(node.type)] : ancestors,
      })
    if (!enabled(node)) continue
    const inputs = record(node.inputs) ? node.inputs : {}
    if (
      (!rule.area || rule.area === area) &&
      (!rule.withinBlock || ancestors.includes(rule.withinBlock)) &&
      patternMatches(rule, node, area)
    ) {
      count++
      if (rule.count === undefined) return true
      if (count > rule.count) return false
    }
    for (const input of Object.values(inputs)) {
      if (!record(input)) continue
      // The catalog identifies value blocks (including nonliteral shadows).
      // Statement shadows and replaced defaults never become active children.
      const activeChild = child(input)
      if (activeChild)
        stack.push({ node: activeChild, area, ancestors: [...ancestors, String(node.type)] })
    }
  }
  return rule.count !== undefined && count === rule.count
}

export function evaluateProjectStructure(
  rule: SectionStructureRule,
  project: unknown,
  valueBlockTypes?: ReadonlySet<string>,
  fieldMatcher?: ProjectBlockFieldMatcher,
): boolean {
  if (!record(project)) return false
  if (rule.type === 'collectionMemory') return evaluatesCollectionMemory(rule, project)
  if (rule.type === 'changedGamePosition') return evaluatesChangedGamePosition(rule, project)
  if (rule.type === 'gameCausality') return evaluatesGameCausality(rule, project)
  if (rule.type === 'cenaVivaResult') return evaluatesCenaVivaResult(rule, project)
  if (rule.type === 'usesBlock')
    return matchesBlock(rule, project.blocksState, valueBlockTypes, fieldMatcher)
  const ir = record(project.ir) ? project.ir : {}
  const behavior = record(ir.behavior) ? ir.behavior : {}
  const stack: unknown[] =
    ir.version === 2 || 'behavior' in ir
      ? [behavior.molds, behavior.start, behavior.events, behavior.loops]
      : [ir.js]
  for (let visited = 0; stack.length && visited < 200_000; visited++) {
    const node = stack.pop()
    if (Array.isArray(node)) {
      for (const child of node) stack.push(child)
      continue
    }
    if (!record(node) || !enabled(node)) continue
    switch (rule.type) {
      case 'usesLoop':
        if (
          ['repeat', 'while', 'doWhile', 'forOf', 'forRange', 'forEach'].includes(String(node.type))
        )
          return true
        break
      case 'declaresVariable':
        if (
          (node.type === 'declareVar' || (node.type === 'var' && 'value' in node)) &&
          node.name === rule.name
        )
          return true
        break
      case 'definesFunction':
        if (node.type === 'funcDecl' && node.name === rule.name) return true
        break
      case 'callsFunction':
        if (['callFunction', 'call'].includes(String(node.type)) && node.name === rule.name)
          return true
        break
    }
    for (const value of Object.values(node))
      if (value && typeof value === 'object') stack.push(value)
  }
  if (stack.length) throw new ProjectStructureAnalysisLimitError()
  return false
}

/**
 * A verificação de uma parte: o resultado de cada objetivo e se a parte PASSOU, que é todos os
 * OBRIGATÓRIOS cumpridos nesta mesma verificação (extras nunca trancam). Sem obrigatório não há o
 * que passar: a publicação recusa parte só com extras.
 */
export function evaluateSectionObjectives(
  checks: readonly { id: string; rule: SectionStructureRule; optional?: true }[],
  project: unknown,
  valueBlockTypes?: ReadonlySet<string>,
): { results: { checkId: string; passed: boolean; optional: boolean }[]; passed: boolean } {
  return summarizeSectionObjectives(
    checks.map((check) => ({
      checkId: check.id,
      passed: evaluateProjectStructure(check.rule, project, valueBlockTypes),
      optional: Boolean(check.optional),
    })),
  )
}

/**
 * A régua de "a parte passou": todos os OBRIGATÓRIOS passaram (e existe ao menos um). Exportada
 * para quem avalia com outro leitor (o Estúdio lê também o código) não reescrever a regra.
 */
export function summarizeSectionObjectives<R extends { passed: boolean; optional: boolean }>(
  results: R[],
): { results: R[]; passed: boolean } {
  const required = results.filter((result) => !result.optional)
  return { results, passed: required.length > 0 && required.every((result) => result.passed) }
}

export function evaluateSectionProject(
  checks: readonly import('./section-progression').SectionProjectCheck[],
  project: unknown,
  valueBlockTypes?: ReadonlySet<string>,
) {
  if (checks.some((check) => check.programmingLanguage === 'python'))
    throw new Error(
      'Objetivos Python precisam da inspeção Python; o avaliador JavaScript não se aplica.',
    )
  return checks.map((check) => ({
    checkId: check.id,
    label: check.label,
    passed:
      check.programmingLanguage !== 'python' &&
      !isExecutionRule(check.rule) &&
      evaluateProjectStructure(check.rule, project, valueBlockTypes),
  }))
}
