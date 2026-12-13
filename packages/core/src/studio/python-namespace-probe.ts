import { z } from 'zod'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { copyStudioProjectJson } from './project-json'
import { verifyStudioPythonExecutionMetadata } from './python-execution-content'
import { StudioPythonMissionProbeSchema } from './python-mission-observation'
import { StudioPythonModuleAddressSchema } from './python-module-probe'
import type { prepareStudioPythonNamespace } from './python-namespace'
import { StudioPythonModuleNameSchema } from './python-namespace-sdk'
import { verifyStudioPythonDeployment } from './python-runtime-distribution'
import {
  PYTHON_PROJECT_MODULE_PROBES_FEATURE,
  PYTHON_PROJECT_SPRITE_FRAME_FEATURE,
  PYTHON_PROJECT_SPRITE_PROBES_FEATURE,
  supportsPythonSpriteDrawEvidence,
} from './python-runtime-features'

const valueProbe = StudioPythonMissionProbeSchema.options[3]
const functionProbe = StudioPythonMissionProbeSchema.options[4]
const spriteProbe = StudioPythonMissionProbeSchema.options[5]
/** Private host recipe. Expected answers and caller-supplied addresses are forbidden. */
export const StudioPythonNamespaceProbeRecipeSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('projectValue') }),
  z.strictObject({ type: z.literal('projectSprite') }),
  z.strictObject({
    type: z.literal('projectFunctionReturns'),
    id: functionProbe.shape.id,
    args: functionProbe.shape.args,
  }),
])
export type StudioPythonNamespaceProbeRecipe = z.infer<
  typeof StudioPythonNamespaceProbeRecipeSchema
>
const selector = z.strictObject({
  module: StudioPythonModuleNameSchema,
  path: StudioPythonModuleAddressSchema.shape.path,
})
function unavailable(): never {
  throw new ProjectSymbolResolutionError()
}

/** Translate an already curated declaration access into a bounded observation of
 * the ORIGINAL program's loaded own-source instances. Never imports a module or
 * substitutes a declaration's origin for the actual storage being read.
 * Namespace methods must be host-owned and built from verified source/SDK leases;
 * caller MUST attest those leases/current authorization before/after use and
 * separately authorize execution. This prepares a selector, not a grant/verdict.
 */
export async function prepareStudioPythonNamespaceProbes(input: {
  snapshot: unknown
  originalDeployment: unknown
  namespace: ReturnType<typeof prepareStudioPythonNamespace>
  requests: unknown
}) {
  // Capture bounded JSON and the host-owned immutable projection method before
  // async verification. No repeated prefix lookups or per-probe SDK hashing.
  const requests = z
    .array(z.strictObject({ selector, recipe: StudioPythonNamespaceProbeRecipeSchema }))
    .min(1)
    .max(1024)
    .parse(
      copyStudioProjectJson(input.requests, { nodes: 200_000, textChars: 1024 * 1024, depth: 32 }),
    )
  const snapshotJson = copyStudioProjectJson(input.snapshot, {
    nodes: 20_000,
    textChars: 2 * 1024 * 1024,
    depth: 40,
  })
  const deploymentJson = copyStudioProjectJson(input.originalDeployment, {
    nodes: 100_000,
    textChars: 4 * 1024 * 1024,
    depth: 40,
  })
  const trace = input.namespace.trace
  const [snapshot, deployment] = await Promise.all([
    verifyStudioPythonExecutionMetadata(snapshotJson),
    verifyStudioPythonDeployment(deploymentJson),
  ])
  const selection = snapshot.configuration.runtime
  if (
    deployment.release.profileId !== selection.profileId ||
    deployment.release.releaseId !== selection.releaseId ||
    deployment.release.manifestSha256 !== selection.manifestSha256 ||
    deployment.distribution.pythonVersion !==
      snapshot.configuration.python.dependencyLock.pythonVersion ||
    !deployment.distribution.features.includes(PYTHON_PROJECT_MODULE_PROBES_FEATURE)
  )
    unavailable()
  if (
    requests.some((item) => item.recipe.type === 'projectSprite') &&
    (!deployment.distribution.features.includes(PYTHON_PROJECT_SPRITE_PROBES_FEATURE) ||
      !deployment.distribution.features.includes(PYTHON_PROJECT_SPRITE_FRAME_FEATURE) ||
      !supportsPythonSpriteDrawEvidence(
        deployment.distribution.features,
        snapshot.configuration.extensions,
      ))
  )
    unavailable()
  const files = new Map(snapshot.files.map((file) => [file.path, file]))
  return requests.map(({ selector: request, recipe }) => {
    const { lookup, owners } = trace(request)
    if (
      lookup.status !== 'candidate' ||
      lookup.value.kind === 'module' ||
      lookup.context.revision !== snapshot.revision ||
      lookup.context.runtimeManifestSha256 !== selection.manifestSha256 ||
      owners.length !== request.path.length ||
      owners[0]?.module !== request.module ||
      lookup.access.module !== request.module ||
      lookup.access.path.length !== request.path.length ||
      lookup.access.path.some((part, index) => part !== request.path[index])
    )
      unavailable()
    const witnesses = owners.map((owner) => {
      if (owner.source !== 'project' || owner.file === null || owner.kind === 'namespace')
        unavailable()
      const file = files.get(owner.file)
      if (
        file?.kind !== 'source' ||
        !file.path.endsWith('.py') ||
        (owner.module === '__main__' && file.path !== snapshot.configuration.python.entrypoint)
      )
        unavailable()
      return { name: owner.module, file: file.path, sha256: file.sha256 }
    })
    const last = witnesses.at(-1) ?? unavailable()
    if (
      lookup.storage.module !== last.name ||
      lookup.storage.file !== last.file ||
      lookup.storage.name !== request.path.at(-1)
    )
      unavailable()
    const address = StudioPythonModuleAddressSchema.parse({
      path: request.path,
      modules: witnesses,
    })
    if (recipe.type === 'projectSprite') return spriteProbe.parse({ ...recipe, address })
    return recipe.type === 'projectValue'
      ? valueProbe.parse({ ...recipe, address })
      : functionProbe.parse({ ...recipe, address })
  })
}
