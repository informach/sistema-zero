import { z } from 'zod'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const binding = z.string().regex(/^b(?:0|[1-9]\d{0,4})$/)
const index = z
  .number()
  .int()
  .nonnegative()
  .max(limits.bindings - 1)
const name = z
  .string()
  .min(1)
  .max(limits.nameChars)
  .refine((value) => value.normalize('NFKC') === value && !/[./\\\s]/u.test(value))
const path = z.array(name).min(1).max(limits.bindingDepth)
/** Native declaration/import ordering only. Never a runtime initialization,
 * value, execution-health or correctness proof. Optional on pinned older SDKs.
 */
export const StudioPythonNamespaceFactsSchema = z.strictObject({
  version: z.literal(1),
  all: z
    .array(name)
    .max(limits.bindings)
    .refine((values) => new Set(values).size === values.length)
    .nullable(),
  issues: z
    .array(z.enum(['dynamic-namespace', 'dynamic-exports', 'import-state', 'conditional-star']))
    .max(4)
    .refine((values) => new Set(values).size === values.length),
  reservedImports: z
    .array(index)
    .max(limits.bindings)
    .refine((values) => new Set(values).size === values.length),
  events: z
    .array(
      z.discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('binding'), binding }),
        z.strictObject({ kind: z.literal('alias'), binding, source: path }),
        z.strictObject({ kind: z.literal('import'), index }),
        z.strictObject({
          kind: z.literal('unknown'),
          bindings: z
            .array(binding)
            .min(1)
            .max(limits.bindings)
            .refine((values) => new Set(values).size === values.length),
        }),
        z.strictObject({ kind: z.literal('mutation'), path }),
      ]),
    )
    .max(limits.bindingDefinitions * 2),
  mutations: z
    .array(path)
    .max(limits.bindings)
    .refine(
      (values) => new Set(values.map((value) => JSON.stringify(value))).size === values.length,
    ),
  unstable: z
    .array(binding)
    .max(limits.bindings)
    .refine((values) => new Set(values).size === values.length),
})
export type StudioPythonNamespaceFacts = z.infer<typeof StudioPythonNamespaceFactsSchema>
