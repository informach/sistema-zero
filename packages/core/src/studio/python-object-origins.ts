import { z } from 'zod'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

const binding = z.string().regex(/^b(?:0|[1-9]\d{0,4})$/)
const name = z
  .string()
  .min(1)
  .max(limits.nameChars)
  .refine(
    (value) =>
      value.normalize('NFKC') === value && /^[_\p{ID_Start}][_\p{ID_Continue}]*$/u.test(value),
  )

/** Native AST-to-binding links only. A call is not proof of construction, a
 * live value, its type, execution, authorization or correctness. An absent
 * inventory on an older compiler means unknown; never infer from spelling. */
export const StudioPythonObjectOriginsSchema = z.strictObject({
  version: z.literal(1),
  deletes: z
    .array(
      z.strictObject({
        binding,
        scope: z.string().regex(/^s(?:0|[1-9]\d{0,4})$/),
      }),
    )
    .max(limits.bindingCalls),
  items: z
    .array(
      z.strictObject({
        binding,
        definition: z
          .number()
          .int()
          .nonnegative()
          .max(limits.bindingDefinitions - 1),
        value: z.discriminatedUnion('kind', [
          z.strictObject({ kind: z.literal('unknown') }),
          z.strictObject({
            kind: z.literal('path'),
            binding: binding.nullable(),
            name,
            path: z.array(name).max(limits.bindingDepth),
          }),
          z.strictObject({
            kind: z.literal('call'),
            index: z
              .number()
              .int()
              .nonnegative()
              .max(limits.bindingCalls - 1),
          }),
        ]),
      }),
    )
    .max(limits.bindingDefinitions),
})
export type StudioPythonObjectOrigins = z.infer<typeof StudioPythonObjectOriginsSchema>
