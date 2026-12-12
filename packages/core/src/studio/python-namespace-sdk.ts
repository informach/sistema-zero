import { z } from 'zod'
import { StudioSha256Schema } from './project-environment'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

export const StudioPythonPublicNameSchema = z
  .string()
  .min(1)
  .max(limits.nameChars)
  .refine(
    (value) =>
      value.normalize('NFKC') === value && /^[_\p{ID_Start}][_\p{ID_Continue}]*$/u.test(value),
  )
export const StudioPythonModuleNameSchema = z
  .string()
  .min(1)
  .max(limits.callTargetChars)
  .refine(
    (value) =>
      value.split('.').length <= limits.bindingDepth &&
      value.split('.').every((part) => StudioPythonPublicNameSchema.safeParse(part).success),
  )
const target = z.strictObject({
  module: StudioPythonModuleNameSchema,
  member: StudioPythonPublicNameSchema.nullable(),
})
const initial = z.strictObject({ name: StudioPythonPublicNameSchema, target })
/** Actual function-object identity inside an ordinary SDK class, including its
 * inherited methods. Absence is unknown, not proof that an attribute is missing.
 * This inventory never constructs an instance or certifies its runtime behavior. */
const classes = z.strictObject({
  version: z.literal(1),
  items: z
    .array(
      z.strictObject({
        module: StudioPythonModuleNameSchema,
        member: StudioPythonPublicNameSchema,
        methods: z
          .array(
            z.strictObject({
              name: StudioPythonPublicNameSchema,
              canonical: StudioPythonPublicNameSchema,
            }),
          )
          .max(limits.bindings),
      }),
    )
    .max(limits.bindings),
})
/** Server-owned contract for the ORIGINAL execution SDK. This is declarative input,
 * not SDK discovery, installation, runtime-state evidence or an authority grant.
 * A concrete curator must capture/validate it against the selected SDK/configuration.
 * null member inventory / star exports means unknown, never empty or wildcard.
 */
export const StudioPythonNamespaceSdkSchema = z
  .strictObject({
    runtimeManifestSha256: StudioSha256Schema,
    projectRevision: StudioSha256Schema,
    modules: z
      .array(
        z.strictObject({
          name: StudioPythonModuleNameSchema,
          kind: z.enum(['module', 'package', 'namespace']),
          preloaded: z.boolean(),
          members: z
            .array(
              z.strictObject({
                name: StudioPythonPublicNameSchema,
                module: StudioPythonModuleNameSchema.nullable(),
                origin: z
                  .strictObject({
                    module: StudioPythonModuleNameSchema,
                    member: StudioPythonPublicNameSchema,
                  })
                  .optional(),
              }),
            )
            .max(limits.bindings)
            .nullable(),
          starExports: z
            .union([
              z.literal('public'),
              z.array(StudioPythonPublicNameSchema).max(limits.bindings),
            ])
            .nullable(),
        }),
      )
      .max(limits.bindingScopes),
    cacheAliases: z
      .array(
        z.strictObject({
          name: StudioPythonModuleNameSchema,
          module: StudioPythonModuleNameSchema,
        }),
      )
      .max(limits.bindingScopes)
      .optional(),
    mainGlobals: z.array(initial).max(limits.bindings),
    mainUnknown: z.array(StudioPythonPublicNameSchema).max(limits.bindings).optional(),
    builtins: z.array(initial).max(limits.bindings),
    classes: classes.optional(),
  })
  .superRefine((sdk, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    const modules = new Map(sdk.modules.map((module) => [module.name, module]))
    if (modules.size !== sdk.modules.length) fail('O contrato SDK repete um módulo.')
    const memberIndexes = new Map(
      sdk.modules.map((module) => [
        module.name,
        new Map((module.members ?? []).map((member) => [member.name, member])),
      ]),
    )
    const aliases = new Map((sdk.cacheAliases ?? []).map((alias) => [alias.name, alias.module]))
    if (aliases.size !== (sdk.cacheAliases?.length ?? 0))
      fail('O contrato SDK repete um alias de cache.')
    for (const alias of sdk.cacheAliases ?? []) {
      const target = modules.get(alias.module)
      if (alias.name === '__main__' || modules.has(alias.name) || !target?.preloaded)
        fail('O alias SDK não corresponde a um módulo pré-carregado.')
      if (alias.name.includes('.')) {
        const parentName = alias.name.slice(0, alias.name.lastIndexOf('.'))
        const parent = modules.get(aliases.get(parentName) ?? parentName)
        const member = alias.name.slice(alias.name.lastIndexOf('.') + 1)
        if (
          !parent?.preloaded ||
          !parent.members?.some((entry) => entry.name === member && entry.module === alias.module)
        )
          fail('O alias SDK não corresponde ao atributo do pai.')
      }
    }
    let names = sdk.mainGlobals.length + sdk.builtins.length + (sdk.mainUnknown?.length ?? 0)
    if (
      new Set(sdk.mainUnknown).size !== (sdk.mainUnknown?.length ?? 0) ||
      sdk.mainUnknown?.some((name) => sdk.mainGlobals.some((entry) => entry.name === name))
    )
      fail('O contrato SDK repete um nome inicial desconhecido.')
    for (const module of sdk.modules) {
      if (module.name === '__main__') fail('O SDK não pode substituir o módulo do projeto.')
      names +=
        (module.members?.length ?? 0) +
        (Array.isArray(module.starExports) ? module.starExports.length : 0)
      if (
        module.members &&
        new Set(module.members.map((member) => member.name)).size !== module.members.length
      )
        fail('O contrato SDK repete um membro.')
      if (
        Array.isArray(module.starExports) &&
        new Set(module.starExports).size !== module.starExports.length
      )
        fail('O contrato SDK repete uma exportação.')
      const parent = module.name.includes('.')
        ? module.name.slice(0, module.name.lastIndexOf('.'))
        : undefined
      if (parent) {
        const owner = modules.get(parent)
        if (!owner || owner.kind === 'module' || (module.preloaded && !owner.preloaded))
          fail('A hierarquia SDK é inconclusiva.')
      }
      for (const member of module.members ?? []) {
        if (member.module !== null && !modules.has(member.module))
          fail('O membro SDK aponta para módulo ausente.')
        if (member.origin) {
          const original = memberIndexes.get(member.origin.module)?.get(member.origin.member)
          if (
            member.module !== null ||
            !original ||
            original.module !== null ||
            original.origin ||
            (module.name === member.origin.module && member.name === member.origin.member)
          )
            fail('O alias de valor SDK precisa apontar diretamente para um membro canônico.')
        }
      }
    }
    const classKeys = new Set<string>()
    for (const item of sdk.classes?.items ?? []) {
      const key = `${item.module}.${item.member}`
      const member = memberIndexes.get(item.module)?.get(item.member)
      if (classKeys.has(key) || !member || member.module !== null || member.origin)
        fail('A classe SDK precisa pertencer a um membro canônico único.')
      classKeys.add(key)
      const methods = new Map(item.methods.map((method) => [method.name, method]))
      if (methods.size !== item.methods.length) fail('A classe SDK repete um método.')
      for (const method of item.methods) {
        const original = methods.get(method.canonical)
        if (!original || original.name !== original.canonical)
          fail('O alias de método SDK precisa apontar diretamente para o método canônico.')
      }
      names += 1 + item.methods.length * 2
    }
    if (names > limits.bindingTokens) fail('O contrato SDK excede o orçamento público.')
    for (const entries of [sdk.mainGlobals, sdk.builtins]) {
      if (new Set(entries.map((entry) => entry.name)).size !== entries.length)
        fail('O contrato SDK repete um nome inicial.')
      for (const entry of entries) {
        const module = modules.get(entry.target.module)
        if (
          !module ||
          (entry.target.member !== null &&
            !memberIndexes.get(module.name)?.has(entry.target.member))
        )
          fail('O nome inicial SDK não possui contrato explícito.')
      }
    }
  })
export type StudioPythonNamespaceSdk = z.infer<typeof StudioPythonNamespaceSdkSchema>
