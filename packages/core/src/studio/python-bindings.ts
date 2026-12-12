import { z } from 'zod'
import { StudioPythonNamespaceFactsSchema } from './python-namespace-facts'
import { StudioPythonObjectOriginsSchema } from './python-object-origins'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const scopeId = z.string().regex(/^s(?:0|[1-9]\d{0,4})$/)
const bindingId = z.string().regex(/^b(?:0|[1-9]\d{0,4})$/)
const name = z.string().min(1).max(limits.nameChars)
const kind = z.enum(['variable', 'function', 'class', 'import', 'parameter'])
const count = z
  .number()
  .int()
  .nonnegative()
  .max(limits.nodes * 8)
const token = z.tuple([z.enum(['shape', 'binding', 'access']), z.string().min(1).max(256)])
const definition = z.strictObject({
  kind,
  scope: scopeId,
  category: z.enum([
    'none',
    'boolean',
    'number',
    'string',
    'bytes',
    'function',
    'class',
    'collection',
    'mapping',
    'import',
    'parameter',
    'expression',
    'unknown',
  ]),
  tokens: z.array(token).min(1).max(limits.bindingTokens),
})

/** Compiler-owned facts, never execution evidence or an authorization grant.
 * IDs are local to this exact file/revision. Names/literals are not rewritten.
 */
const moduleName = z
  .string()
  .min(1)
  .max(limits.callTargetChars)
  .refine(
    (value) =>
      value.normalize('NFKC') === value && value.split('.').every((part) => part.length > 0),
  )
const importSource = {
  scope: scopeId,
  module: moduleName.nullable(),
  level: z.number().int().min(0).max(limits.bindingDepth),
}
const bindingFacts = z
  .strictObject({
    version: z.literal(2),
    namespace: StudioPythonNamespaceFactsSchema.optional(),
    origins: StudioPythonObjectOriginsSchema.optional(),
    accesses: z
      .strictObject({
        version: z.literal(1),
        items: z
          .array(
            z.strictObject({
              id: z.string().regex(/^a(?:0|[1-9]\d{0,4})$/),
              scope: scopeId,
              binding: bindingId,
              path: z
                .array(
                  name.refine(
                    (value) => value.normalize('NFKC') === value && !/[./\\\s]/u.test(value),
                  ),
                )
                .min(1)
                .max(limits.bindingDepth),
              mode: z.enum(['read', 'write', 'update', 'delete']),
            }),
          )
          .max(limits.bindingCalls),
      })
      .optional(),
    issues: z
      .array(
        z.enum([
          'star-import',
          'dynamic-namespace',
          'compiler-scope',
          'generic-scope',
          'class-lookup',
          'class-cell',
          'type-alias',
          'binding-scope',
        ]),
      )
      .max(8)
      .refine((values) => new Set(values).size === values.length),
    imports: z
      .array(
        z.discriminatedUnion('kind', [
          z.strictObject({
            kind: z.literal('module'),
            scope: scopeId,
            binding: bindingId,
            module: moduleName,
            bound: z.enum(['root', 'module']),
          }),
          z.strictObject({
            kind: z.literal('member'),
            ...importSource,
            binding: bindingId,
            imported: name,
          }),
          z.strictObject({ kind: z.literal('star'), ...importSource }),
        ]),
      )
      .max(limits.bindings),
    status: z.enum(['complete', 'unsupported']),
    scopes: z
      .array(
        z.strictObject({
          id: scopeId,
          parent: scopeId.nullable(),
          kind: z.enum(['module', 'function', 'class', 'comprehension', 'annotation']),
          name,
          line: z.number().int().nonnegative(),
        }),
      )
      .min(1)
      .max(limits.bindingScopes),
    symbols: z
      .array(
        z.strictObject({
          id: bindingId,
          scope: scopeId,
          name,
          kinds: z
            .array(kind)
            .max(5)
            .refine((values) => new Set(values).size === values.length),
          reads: count,
          writes: count,
          definitions: z.array(definition).max(limits.bindingDefinitions),
        }),
      )
      .max(limits.bindings),
    calls: z
      .array(
        z.strictObject({
          scope: scopeId,
          binding: bindingId.nullable(),
          name,
          path: z.array(name).max(limits.bindingDepth),
        }),
      )
      .max(limits.bindingCalls),
  })
  .superRefine((facts, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if ((facts.status === 'complete') !== (facts.issues.length === 0))
      fail('O estado Python não corresponde às limitações declaradas.')
    if (facts.issues.includes('star-import') !== facts.imports.some((item) => item.kind === 'star'))
      fail('A importação aberta não corresponde às limitações declaradas.')
    const scopes = new Map<string, (typeof facts.scopes)[number]>()
    for (const [index, scope] of facts.scopes.entries()) {
      if (scopes.has(scope.id)) fail('A evidência Python repete um escopo.')
      if (index === 0) {
        if (scope.id !== 's0' || scope.kind !== 'module' || scope.parent !== null)
          fail('A raiz da evidência Python é inválida.')
      } else if (scope.parent === null || !scopes.has(scope.parent) || scope.kind === 'module')
        fail('O escopo Python não pertence à árvore verificada.')
      scopes.set(scope.id, scope)
    }
    const symbols = new Map<string, (typeof facts.symbols)[number]>()
    const names = new Set<string>()
    let definitions = 0,
      tokens = 0
    for (const symbol of facts.symbols) {
      const key = JSON.stringify([symbol.scope, symbol.name])
      if (symbols.has(symbol.id) || names.has(key)) fail('A evidência Python repete um vínculo.')
      if (!scopes.has(symbol.scope) || symbol.name.normalize('NFKC') !== symbol.name)
        fail('O vínculo Python não corresponde ao escopo nativo.')
      symbols.set(symbol.id, symbol)
      names.add(key)
      definitions += symbol.definitions.length
      for (const item of symbol.definitions) {
        tokens += item.tokens.length
        if (!scopes.has(item.scope)) fail('A definição Python aponta para um escopo inexistente.')
      }
    }
    if (facts.namespace) {
      const rootBinding = (id: string) => symbols.get(id)?.scope === 's0'
      for (const id of facts.namespace.unstable)
        if (!rootBinding(id)) fail('O namespace aponta para outro escopo.')
      for (const index of facts.namespace.reservedImports)
        if (!facts.imports[index]) fail('A origem reservada não existe.')
      const imports = new Set<number>()
      for (const event of facts.namespace.events) {
        if ((event.kind === 'binding' || event.kind === 'alias') && !rootBinding(event.binding))
          fail('A declaração pública não pertence ao módulo.')
        if (event.kind === 'unknown' && event.bindings.some((id) => !rootBinding(id)))
          fail('O namespace incerto aponta para outro escopo.')
        if (event.kind === 'import') {
          if (facts.imports[event.index]?.scope !== 's0' || imports.has(event.index))
            fail('A importação pública não pertence ao módulo ou repete uma ocorrência.')
          imports.add(event.index)
        }
      }
    }
    const accesses = new Map((facts.accesses?.items ?? []).map((item) => [item.id, item]))
    for (const [index, access] of (facts.accesses?.items ?? []).entries()) {
      if (
        access.id !== `a${index}` ||
        !symbols.has(access.binding) ||
        !scopes.has(access.scope) ||
        access.path.join('.').length > limits.callTargetChars
      )
        fail('O acesso Python não corresponde ao vínculo nativo.')
    }
    if (definitions > limits.bindingDefinitions || tokens > limits.bindingTokens)
      fail('A evidência Python excede o orçamento de assinaturas.')
    for (const symbol of facts.symbols)
      for (const item of symbol.definitions)
        for (const [kind, value] of item.tokens)
          if (
            (kind === 'binding' && !symbols.has(value)) ||
            (kind === 'access' && !accesses.has(value)) ||
            (kind === 'shape' && !/^[a-f0-9]{64}$/.test(value))
          )
            fail('A assinatura Python contém uma referência inválida.')
    const accessible = (from: string, owner: string) => {
      let scope = scopes.get(from)
      for (let remaining = limits.bindingScopes; scope && remaining-- > 0; ) {
        if (scope.id === owner) return true
        scope = scope.parent === null ? undefined : scopes.get(scope.parent)
      }
      return false
    }
    for (const access of accesses.values()) {
      const symbol = symbols.get(access.binding)
      if (!symbol || !accessible(access.scope, symbol.scope))
        fail('O acesso Python aponta para outro escopo.')
    }
    for (const symbol of facts.symbols)
      for (const definition of symbol.definitions) {
        for (const [kind, value] of definition.tokens)
          if (kind === 'access') {
            const access = accesses.get(value)
            if (!access || !accessible(access.scope, definition.scope))
              fail('O acesso Python não pertence à definição.')
          }
      }
    for (const symbol of facts.symbols)
      for (const item of symbol.definitions)
        if (!accessible(item.scope, symbol.scope))
          fail('A definição Python aponta para outro escopo.')
    for (const item of facts.imports) {
      if (
        !scopes.has(item.scope) ||
        (item.kind !== 'module' && item.module === null && item.level === 0)
      )
        fail('A origem da importação Python é inválida.')
      if (item.kind !== 'star') {
        const symbol = symbols.get(item.binding)
        if (!symbol?.kinds.includes('import') || !accessible(item.scope, symbol.scope))
          fail('A importação Python não corresponde ao vínculo nativo.')
      }
      if (item.kind === 'member' && item.imported.normalize('NFKC') !== item.imported)
        fail('O membro Python não corresponde ao nome nativo.')
    }
    for (const call of facts.calls) {
      if (
        !scopes.has(call.scope) ||
        call.name.normalize('NFKC') !== call.name ||
        call.path.some((part) => part.normalize('NFKC') !== part) ||
        [call.name, ...call.path].join('.').length > limits.callTargetChars
      )
        fail('A chamada Python não corresponde ao escopo nativo.')
      if (call.binding !== null) {
        const symbol = symbols.get(call.binding)
        if (!symbol || symbol.name !== call.name)
          fail('A chamada Python não corresponde ao vínculo nativo.')
        let scope = scopes.get(call.scope)
        let accessible = false
        for (let remaining = limits.bindingScopes; scope && remaining-- > 0; ) {
          if (scope.id === symbol?.scope) {
            accessible = true
            break
          }
          scope = scope.parent === null ? undefined : scopes.get(scope.parent)
        }
        if (!accessible) fail('A chamada Python aponta para outro escopo.')
      }
    }
    if (facts.origins) {
      for (const deletion of facts.origins.deletes) {
        const symbol = symbols.get(deletion.binding)
        if (!symbol || !scopes.has(deletion.scope) || !accessible(deletion.scope, symbol.scope))
          fail('A exclusão Python não corresponde ao vínculo léxico do escopo.')
      }
      const seen = new Set<string>()
      const readAccesses = new Set(
        [...accesses.values()]
          .filter((access) => access.mode === 'read')
          .map((access) => JSON.stringify([access.scope, access.binding, access.path])),
      )
      let expected = 0
      for (const symbol of facts.symbols)
        for (const definition of symbol.definitions) if (definition.kind === 'variable') expected++
      for (const origin of facts.origins.items) {
        const key = JSON.stringify([origin.binding, origin.definition])
        const owner = symbols.get(origin.binding)
        const definition = owner?.definitions[origin.definition]
        if (seen.has(key) || definition?.kind !== 'variable' || !owner?.kinds.includes('variable'))
          fail('A origem Python não corresponde a uma definição de variável única.')
        seen.add(key)
        if (!definition) continue
        if (origin.value.kind === 'call') {
          const call = facts.calls[origin.value.index]
          if (!call || call.scope !== definition.scope || definition.category !== 'expression')
            fail('A origem Python não corresponde à chamada no escopo da definição.')
        } else if (origin.value.kind === 'path') {
          const value = origin.value
          const root = value.binding === null ? undefined : symbols.get(value.binding)
          if (
            definition.category !== 'expression' ||
            [value.name, ...value.path].join('.').length > limits.callTargetChars ||
            (value.binding !== null &&
              (!root || root.name !== value.name || !accessible(definition.scope, root.scope))) ||
            (value.binding !== null &&
              value.path.length > 0 &&
              !readAccesses.has(JSON.stringify([definition.scope, value.binding, value.path])))
          )
            fail('A origem Python não corresponde ao caminho léxico lido na definição.')
        }
      }
      if (seen.size !== expected)
        fail('A origem Python precisa cobrir todas as definições de variável.')
    }
    if (new TextEncoder().encode(JSON.stringify(facts)).byteLength > limits.evidenceBytes)
      fail('A evidência de vínculos Python excede o limite.')
  })

// Reject oversized/cyclic detached graphs before recursive schema decoding allocates
// per-token results. The graph is a JSON document, not arbitrary host objects.
export const StudioPythonBindingsSchema = z.preprocess((raw, ctx) => {
  const pending: { value: unknown; depth: number }[] = [{ value: raw, depth: 0 }]
  const seen = new WeakSet<object>()
  let nodes = limits.nodes * 2,
    chars = limits.evidenceBytes
  while (pending.length) {
    const entry = pending.pop()
    if (!entry) continue
    if (--nodes < 0 || entry.depth > limits.bindingDepth) {
      ctx.addIssue({
        code: 'custom',
        message: 'A evidência de vínculos Python excede o orçamento.',
      })
      return z.NEVER
    }
    if (typeof entry.value === 'string') {
      chars -= entry.value.length
      if (chars < 0) {
        ctx.addIssue({ code: 'custom', message: 'A evidência de vínculos Python excede o limite.' })
        return z.NEVER
      }
    } else if (typeof entry.value === 'object' && entry.value !== null) {
      if (seen.has(entry.value)) {
        ctx.addIssue({
          code: 'custom',
          message: 'A evidência de vínculos Python não é uma árvore JSON.',
        })
        return z.NEVER
      }
      seen.add(entry.value)
      for (const value of Object.values(entry.value)) {
        if (pending.length >= nodes) {
          ctx.addIssue({
            code: 'custom',
            message: 'A evidência de vínculos Python excede o orçamento.',
          })
          return z.NEVER
        }
        pending.push({ value, depth: entry.depth + 1 })
      }
    }
  }
  return raw
}, bindingFacts)

export type StudioPythonBindings = z.infer<typeof StudioPythonBindingsSchema>
