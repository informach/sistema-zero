import { z } from 'zod'
import { isExecutionModulePath } from '../learning/project-execution'
import { StudioSha256Schema } from './project-environment'
import { StudioPythonModuleNameSchema, StudioPythonPublicNameSchema } from './python-namespace-sdk'

/** Each witness names the owner of the corresponding path segment. A root may
 * be __main__ or an already loaded project module; observation never imports it.
 * Source identities are proposed by the trusted host, checked against the actual
 * instance before reading its dictionary, then matched again at the host boundary.
 * SDK / namespace / custom-loader identities require separate curated evidence.
 */
export const StudioPythonModuleAddressSchema = z
  .strictObject({
    path: z.array(StudioPythonPublicNameSchema).min(1).max(32),
    modules: z
      .array(
        z.strictObject({
          name: StudioPythonModuleNameSchema,
          file: z
            .string()
            .max(240)
            .refine((value) => isExecutionModulePath(value, 'python')),
          sha256: StudioSha256Schema,
        }),
      )
      .min(1)
      .max(32),
  })
  .refine((address) => address.path.length === address.modules.length)
export type StudioPythonModuleAddress = z.infer<typeof StudioPythonModuleAddressSchema>
export const StudioPythonModuleInstancesSchema = z
  .array(z.number().int().positive().max(512))
  .min(1)
  .max(32)

export function sameStudioPythonModuleAddress(
  actual: StudioPythonModuleAddress,
  expected: StudioPythonModuleAddress,
) {
  return (
    actual.path.length === expected.path.length &&
    actual.path.every((part, index) => part === expected.path[index]) &&
    actual.modules.length === expected.modules.length &&
    actual.modules.every((module, index) => {
      const other = expected.modules[index]
      return (
        other !== undefined &&
        module.name === other.name &&
        module.file === other.file &&
        module.sha256 === other.sha256
      )
    })
  )
}
