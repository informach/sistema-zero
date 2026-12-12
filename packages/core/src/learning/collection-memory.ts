import { ProjectStructureAnalysisLimitError } from './project-analysis-limit'

/** Relação estrutural básica; o executor confirma os efeitos reais separadamente. */
export interface CollectionMemoryRule {
  type: 'collectionMemory'
  dimension: '2d' | '3d'
  actor: string
  item: string
  destination: string
}
export interface ChangedGamePositionRule {
  type: 'changedGamePosition'
  dimension: '2d' | '3d'
  object: string
  initial: [number, number]
}
export function evaluatesChangedGamePosition(
  rule: ChangedGamePositionRule,
  project: unknown,
): boolean {
  if (
    !record(project) ||
    !record(project.ir) ||
    !record(project.ir.behavior) ||
    !Array.isArray(project.ir.behavior.start)
  )
    return false
  const number = (v: unknown) =>
    typeof v === 'number' ? v : record(v) && v.type === 'num' ? v.value : undefined
  // A later command wins: an abandoned edit must not count as the current position.
  const last = project.ir.behavior.start
    .filter(active)
    .filter((s) =>
      rule.dimension === '2d'
        ? (s.type === 'g2d:createImageSprite' && s.varName === rule.object) ||
          (s.type === 'g2d:setPosition' && s.spriteVar === rule.object)
        : s.type === 'g3d:setPosition' && s.objVar === rule.object,
    )
    .at(-1)
  if (!last) return false
  const coords = [number(last.x), number(rule.dimension === '2d' ? last.y : last.z)]
  return (
    coords.every((v) => typeof v === 'number' && Number.isFinite(v)) &&
    coords.some((v, i) => v !== rule.initial[i])
  )
}
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const active = (v: unknown): v is Record<string, unknown> =>
  record(v) && v.disabled !== true && v.enabled !== false
/**
 * As variáveis verdadeiro/falso que nunca mudam (N3, 31/10/2026): criadas uma vez no "Ao iniciar"
 * com um valor literal, sem nenhuma atribuição em lugar nenhum e sem outro nome igual (laço,
 * parâmetro, item de grupo). Um `Se podeAgir` com `podeAgir = falso` para sempre é tão morto quanto
 * um `Se falso`. Código cru desliga a conta.
 */
function constantBools(b: Record<string, unknown>): ReadonlyMap<string, boolean> {
  const declared = new Map<string, number>()
  const touched = new Set<string>()
  let raw = false
  let budget = 200_000
  const stack: unknown[] = [b.molds, b.start, b.events, b.loops]
  while (stack.length) {
    if (--budget <= 0) throw new ProjectStructureAnalysisLimitError()
    const v = stack.pop()
    if (Array.isArray(v)) {
      for (const item of v) stack.push(item)
      continue
    }
    if (!active(v)) continue
    if (v.type === 'rawJS') raw = true
    if ((v.type === 'var' && 'value' in v) || v.type === 'declareVar')
      if (typeof v.name === 'string') declared.set(v.name, (declared.get(v.name) ?? 0) + 1)
    if (v.type === 'assign' && typeof v.name === 'string') touched.add(v.name)
    for (const key of ['itemName', 'varName', 'indexName'])
      if (typeof v[key] === 'string') touched.add(v[key] as string)
    if (Array.isArray(v.params)) for (const p of v.params) if (typeof p === 'string') touched.add(p)
    for (const value of Object.values(v)) if (typeof value === 'object') stack.push(value)
  }
  const out = new Map<string, boolean>()
  if (raw || !Array.isArray(b.start)) return out
  for (const s of b.start.filter(active))
    if (
      s.type === 'var' &&
      typeof s.name === 'string' &&
      declared.get(s.name) === 1 &&
      !touched.has(s.name) &&
      record(s.value) &&
      s.value.type === 'bool' &&
      typeof s.value.value === 'boolean'
    )
      out.set(s.name, s.value.value)
  return out
}

interface BooleanEnvironment {
  constants: ReadonlyMap<string, boolean>
  bindings: ReadonlyMap<string, boolean | undefined>
}
function binding(environment: BooleanEnvironment, name: string) {
  return environment.bindings.has(name)
    ? environment.bindings.get(name)
    : environment.constants.get(name)
}
function withBinding(
  environment: BooleanEnvironment,
  name: string,
  value: boolean | undefined,
): BooleanEnvironment {
  return {
    constants: environment.constants,
    bindings: new Map(environment.bindings).set(name, value),
  }
}
interface BooleanAnalysisBudget {
  remaining: number
}
function spend(budget: BooleanAnalysisBudget): void {
  if (--budget.remaining <= 0) throw new ProjectStructureAnalysisLimitError()
}
/** Only the boolean IR fragment, never JavaScript execution or arbitrary predicate evaluation. */
function booleanCondition(
  v: unknown,
  environment: BooleanEnvironment,
  budget: BooleanAnalysisBudget,
  depth = 0,
): boolean | undefined {
  spend(budget)
  if (!record(v)) return undefined
  if (depth > 8) throw new ProjectStructureAnalysisLimitError()
  if (v.type === 'bool') return typeof v.value === 'boolean' ? v.value : undefined
  if (v.type === 'var' && typeof v.name === 'string') return binding(environment, v.name)
  if (v.type === 'logicalNot') {
    const child = booleanCondition(v.value, environment, budget, depth + 1)
    return child === undefined ? undefined : !child
  }
  if (v.type === 'binop' && ['==', '===', '!=', '!=='].includes(String(v.op))) {
    const a = booleanCondition(v.left, environment, budget, depth + 1),
      b = booleanCondition(v.right, environment, budget, depth + 1)
    return a === undefined || b === undefined
      ? undefined
      : v.op === '==' || v.op === '==='
        ? a === b
        : a !== b
  }
  if (v.type === 'logical' && (v.op === '&&' || v.op === '||')) {
    const a = booleanCondition(v.left, environment, budget, depth + 1),
      b = booleanCondition(v.right, environment, budget, depth + 1)
    return v.op === '&&'
      ? a === false || b === false
        ? false
        : a === true && b === true
          ? true
          : undefined
      : a === true || b === true
        ? true
        : a === false && b === false
          ? false
          : undefined
  }
  return undefined
}
function readsBooleanName(
  v: unknown,
  name: string,
  budget: BooleanAnalysisBudget,
  depth = 0,
): boolean | undefined {
  spend(budget)
  if (depth > 8) throw new ProjectStructureAnalysisLimitError()
  if (Array.isArray(v)) {
    let unknown = false
    for (const item of v) {
      const read = readsBooleanName(item, name, budget, depth + 1)
      if (read) return true
      unknown ||= read === undefined
    }
    return unknown ? undefined : false
  }
  if (!record(v)) return false
  if (v.type === 'var' && v.name === name) return true
  let unknown = false
  for (const child of Object.values(v))
    if (typeof child === 'object') {
      const read = readsBooleanName(child, name, budget, depth + 1)
      if (read) return true
      unknown ||= read === undefined
    }
  return unknown ? undefined : false
}
/** Mutable booleans can vary across events, but must not be mistaken for arbitrary JS values. */
function mutableBooleanNames(b: Record<string, unknown>): ReadonlySet<string> {
  const names = new Set<string>()
  if (!Array.isArray(b.start)) return names
  for (const s of b.start.filter(active))
    if (
      s.type === 'var' &&
      typeof s.name === 'string' &&
      record(s.value) &&
      s.value.type === 'bool' &&
      typeof s.value.value === 'boolean'
    )
      names.add(s.name)
  const declarations = new Map<string, number>(),
    stack: unknown[] = [b]
  const booleanValue = (v: unknown): boolean =>
    record(v) &&
    ((v.type === 'bool' && typeof v.value === 'boolean') ||
      v.type === 'logicalNot' ||
      (v.type === 'binop' &&
        ['==', '===', '!=', '!==', '<', '<=', '>', '>='].includes(String(v.op))))
  let remaining = 200_000
  while (stack.length) {
    if (--remaining <= 0) throw new ProjectStructureAnalysisLimitError()
    const value = stack.pop()
    if (Array.isArray(value)) {
      for (const child of value) stack.push(child)
      continue
    }
    if (!active(value)) continue
    if (value.type === 'rawJS') return new Set()
    if (
      ((value.type === 'var' && 'value' in value) || value.type === 'declareVar') &&
      typeof value.name === 'string'
    )
      declarations.set(value.name, (declarations.get(value.name) ?? 0) + 1)
    if (value.type === 'assign' && typeof value.name === 'string' && !booleanValue(value.value))
      names.delete(value.name)
    for (const key of ['itemName', 'varName', 'indexName'])
      if (typeof value[key] === 'string') names.delete(value[key])
    if (Array.isArray(value.params))
      for (const name of value.params) if (typeof name === 'string') names.delete(name)
    for (const child of Object.values(value)) if (typeof child === 'object') stack.push(child)
  }
  for (const [name, count] of declarations) if (count !== 1) names.delete(name)
  return names
}
/** Bounded truth assignments, only for independent boolean guards; not a general SAT solver. */
function booleanBranches(
  cond: unknown,
  environment: BooleanEnvironment,
  booleans: ReadonlySet<string>,
  budget: BooleanAnalysisBudget,
): { yes: BooleanEnvironment[]; no: BooleanEnvironment[] } | undefined {
  const fixed = booleanCondition(cond, environment, budget)
  if (fixed !== undefined)
    return { yes: fixed ? [environment] : [], no: fixed ? [] : [environment] }
  const unknown = new Set<string>()
  const supported = (v: unknown, depth = 0): boolean => {
    spend(budget)
    if (!record(v)) return false
    if (depth > 8) throw new ProjectStructureAnalysisLimitError()
    if (v.type === 'bool') return typeof v.value === 'boolean'
    if (v.type === 'var' && typeof v.name === 'string') {
      if (binding(environment, v.name) !== undefined) return true
      if (!booleans.has(v.name)) return false
      unknown.add(v.name)
      return true
    }
    if (v.type === 'logicalNot') return supported(v.value, depth + 1)
    return (
      ((v.type === 'binop' && ['==', '===', '!=', '!=='].includes(String(v.op))) ||
        (v.type === 'logical' && ['&&', '||'].includes(String(v.op)))) &&
      supported(v.left, depth + 1) &&
      supported(v.right, depth + 1)
    )
  }
  if (!supported(cond)) return { yes: [environment], no: [environment] }
  if (unknown.size > 6 || environment.bindings.size + unknown.size > 64)
    throw new ProjectStructureAnalysisLimitError()
  let environments: BooleanEnvironment[] = [environment]
  for (const name of unknown)
    environments = environments.flatMap((current) => [
      withBinding(current, name, false),
      withBinding(current, name, true),
    ])
  const yes: BooleanEnvironment[] = [],
    no: BooleanEnvironment[] = []
  for (const current of environments) {
    const value = booleanCondition(cond, current, budget)
    if (value === undefined) return undefined
    ;(value ? yes : no).push(current)
  }
  return { yes, no }
}
export function evaluatesCollectionMemory(rule: CollectionMemoryRule, project: unknown): boolean {
  if (!record(project) || !record(project.ir) || !record(project.ir.behavior)) return false
  const b = project.ir.behavior
  if (!Array.isArray(b.start) || !Array.isArray(b.events)) return false
  if (b.start.length > 10000 || b.events.length > 10000)
    throw new ProjectStructureAnalysisLimitError()
  const names = b.start
    .filter(active)
    .filter(
      (s) =>
        s.type === 'var' && record(s.value) && s.value.type === 'bool' && s.value.value === false,
    )
    .map((s) => s.name)
    .filter((n): n is string => typeof n === 'string')
  const encounter = (s: Record<string, unknown>, target: string) =>
    rule.dimension === '2d'
      ? s.type === 'g2d:onOverlap' &&
        ((s.aVar === rule.actor && s.bVar === target) ||
          (s.bVar === rule.actor && s.aVar === target))
      : s.type === 'g3d:onTouch' &&
        ((s.objVar === rule.actor && s.otherVar === target) ||
          (s.otherVar === rule.actor && s.objVar === target))
  const constants = constantBools(b)
  const collected = new Set<string>()
  // A memória pode ser gravada dentro de uma guarda do próprio encontro (26/11/2026, caso real do
  // Jardim Secreto): `Se temRegador = falso` → esconder o regador e `temRegador = verdadeiro`, para
  // pegar uma vez só. Os ramos que podem rodar quando a memória ainda é FALSA (o primeiro encontro)
  // também contam; um ramo que nunca roda (`Se falso`, uma variável que nunca muda, ou um `Se
  // temRegador` que só abre depois de pegar) não conta. A gravação continua presa ao corpo do
  // encontro com o item.
  const reaction = (s: unknown) =>
    active(s) &&
    (rule.dimension === '2d'
      ? s.type === 'g2d:setImage' && s.spriteVar === rule.destination
      : s.type === 'g3d:modelAnimation' && s.objVar === rule.destination && s.op === 'tocar')
  const booleans = mutableBooleanNames(b)
  const budget: BooleanAnalysisBudget = { remaining: 200_000 }
  interface Flow {
    found: boolean
    uncertain: boolean
    environments: BooleanEnvironment[]
  }
  const unknownFlow = (): Flow => ({ found: false, uncertain: true, environments: [] })
  const otherwiseOf = (statement: Record<string, unknown>): unknown => {
    let otherwise: unknown = statement.else ?? []
    if (Array.isArray(statement.elseif))
      for (const clause of [...statement.elseif].reverse()) {
        spend(budget)
        if (!record(clause)) return undefined
        // biome-ignore lint/suspicious/noThenProperty: SZIR conditional body, not a promise.
        otherwise = [{ type: 'if', cond: clause.cond, then: clause.then, else: otherwise }]
      }
    return otherwise
  }
  // Each path keeps its own boolean assignments. Unknown is NOT proof of independence or absence.
  const walk = (
    body: unknown,
    inputs: BooleanEnvironment[],
    name: string,
    depth: number,
    mode: 'collect' | 'react' | 'seek',
  ): Flow => {
    if (!inputs.length) return { found: false, uncertain: false, environments: [] }
    if (!Array.isArray(body)) return unknownFlow()
    if (body.length && depth > 4) throw new ProjectStructureAnalysisLimitError()
    spend(budget)
    let environments = inputs,
      uncertain = false
    for (const statement of body.filter(active)) {
      const next: BooleanEnvironment[] = []
      for (const environment of environments) {
        spend(budget)
        if (mode === 'react' && reaction(statement))
          return { found: true, uncertain, environments: [] }
        if (
          mode === 'collect' &&
          statement.type === 'assign' &&
          statement.name === name &&
          record(statement.value) &&
          statement.value.type === 'bool' &&
          statement.value.value === true
        )
          return { found: true, uncertain, environments: [] }
        if (
          statement.type === 'assign' ||
          statement.type === 'var' ||
          statement.type === 'declareVar'
        ) {
          if (typeof statement.name !== 'string' || (mode === 'seek' && statement.name === name)) {
            uncertain = true
            continue
          }
          if (!environment.bindings.has(statement.name) && environment.bindings.size >= 64)
            throw new ProjectStructureAnalysisLimitError()
          const value = booleanCondition(statement.value, environment, budget),
            changed = withBinding(environment, statement.name, value)
          next.push(changed)
          continue
        }
        if (statement.type !== 'if') {
          if (statement.type === 'rawJS' || Array.isArray(statement.body)) {
            uncertain = true
            continue
          }
          next.push(environment)
          continue
        }
        if (mode === 'seek' && decides(statement, name, environment))
          return { found: true, uncertain, environments: [] }
        const reads = readsBooleanName(statement.cond, name, budget)
        if (reads !== false && mode !== 'collect') {
          if (mode === 'seek') {
            uncertain = true
            continue
          }
          const before = booleanCondition(
              statement.cond,
              withBinding(environment, name, false),
              budget,
            ),
            after = booleanCondition(statement.cond, withBinding(environment, name, true), budget)
          // Preserve the independent-guard rule, and refuse unknown dependency conservatively.
          if (before === undefined || after === undefined || before !== after) {
            uncertain = true
            continue
          }
        }
        const branches = booleanBranches(statement.cond, environment, booleans, budget)
        if (!branches) {
          uncertain = true
          continue
        }
        const otherwise = otherwiseOf(statement)
        const yes = walk(statement.then, branches.yes, name, depth + 1, mode)
        if (yes.found) return yes
        const no = walk(otherwise, branches.no, name, depth + 1, mode)
        if (no.found) return no
        uncertain ||= yes.uncertain || no.uncertain
        next.push(...yes.environments, ...no.environments)
      }
      if (next.length > 64) throw new ProjectStructureAnalysisLimitError()
      environments = next
      if (!environments.length) break
    }
    return { found: false, uncertain, environments }
  }
  const decides = (s: Record<string, unknown>, name: string, environment: BooleanEnvironment) => {
    const beforeEnvironment = withBinding(environment, name, false),
      afterEnvironment = withBinding(environment, name, true)
    const before = booleanCondition(s.cond, beforeEnvironment, budget),
      after = booleanCondition(s.cond, afterEnvironment, budget)
    if (before === undefined || after === undefined || before === after) return false
    const otherwise = otherwiseOf(s)
    const success = walk(after ? s.then : otherwise, [afterEnvironment], name, 0, 'react')
    if (!success.found) return false
    const missing = walk(before ? s.then : otherwise, [beforeEnvironment], name, 0, 'react')
    return !missing.found && !missing.uncertain
  }
  for (const e of b.events.filter(active))
    if (encounter(e, rule.item))
      for (const name of names)
        if (
          walk(e.body, [{ constants, bindings: new Map([[name, false]]) }], name, 0, 'collect')
            .found
        )
          collected.add(name)
  for (const e of b.events.filter(active))
    if (encounter(e, rule.destination))
      for (const name of collected)
        if (walk(e.body, [{ constants, bindings: new Map() }], name, 0, 'seek').found) return true
  return false
}
