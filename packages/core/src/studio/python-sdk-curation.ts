import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import type { ExecutionJson } from '../learning/project-execution'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioProjectIdSchema } from './project-document'
import { StudioSha256Schema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import {
  studioPythonExecutionRevision,
  verifyStudioPythonExecutionMetadata,
} from './python-execution-content'
import {
  StudioPythonMissionProbeSchema,
  verifyStudioPythonMissionObservation,
} from './python-mission-observation'
import {
  StudioPythonModuleNameSchema,
  StudioPythonNamespaceSdkSchema,
} from './python-namespace-sdk'
import {
  StudioPythonPlaytestRecipeSchema,
  verifyStudioPythonPlaytestReport,
} from './python-playtest'
import {
  PYTHON_PROJECT_MISSION_FEATURE,
  StudioPythonRuntimeFeaturesSchema,
} from './python-runtime-features'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from './python-sdk-curation-source'

export const PYTHON_SDK_CURATION_LIMITS = Object.freeze({
  bytes: 2 * 1024 * 1024,
  pages: 4096,
  pageUnits: 768,
})
export const StudioPythonSdkImportsSchema = z
  .array(StudioPythonModuleNameSchema)
  .max(32)
  .refine((roots) => new Set(roots).size === roots.length)
export const StudioPythonSdkCurationHeaderSchema = z.strictObject({
  version: z.literal(1),
  token: StudioSha256Schema,
  sha256: StudioSha256Schema,
  pages: z.number().int().min(1).max(PYTHON_SDK_CURATION_LIMITS.pages),
  bytes: z.number().int().min(1).max(PYTHON_SDK_CURATION_LIMITS.bytes),
  importsSha256: StudioSha256Schema,
})
const sdkShape = StudioPythonNamespaceSdkSchema.shape
const captureSchema = z.strictObject({
  version: z.literal(1),
  modules: sdkShape.modules,
  cacheAliases: sdkShape.cacheAliases.unwrap(),
  mainGlobals: sdkShape.mainGlobals,
  mainUnknown: sdkShape.mainUnknown.unwrap(),
  builtins: sdkShape.builtins,
  classes: sdkShape.classes,
  bootstrapImports: z
    .array(z.strictObject({ name: StudioPythonModuleNameSchema, native: z.boolean() }))
    .max(2048),
})
function unavailable(): never {
  throw new ProjectSymbolResolutionError()
}
function probe(id: string, name: string, args: ExecutionJson[][]) {
  return StudioPythonMissionProbeSchema.options[2].parse({
    type: 'functionReturns',
    id,
    name,
    args,
  })
}
function values(raw: unknown, expected: ReturnType<typeof probe>) {
  const observed = verifyStudioPythonMissionObservation(raw, expected)
  if (
    observed.type !== 'functionReturns' ||
    observed.missing ||
    !observed.cases ||
    observed.cases.some((item) => !item.ok)
  )
    unavailable()
  return observed.cases.map((item) => item.value)
}
/** Private host preparation. Only snapshot metadata enters; author/learner bytes
 * and expected answers cannot become part of this controlled execution. The
 * ORIGINAL SDK and dependency/configuration selection are retained verbatim.
 * This does not admit a release, own a lease or authorize an objective: callers
 * must use an isolated server-produced run, never evidence supplied by a browser.
 */
export async function prepareStudioPythonSdkCuration(input: {
  target: unknown
  imports: unknown
  runtimeFeatures: unknown
  bootstrapProjectId: string
}) {
  const target = await verifyStudioPythonExecutionMetadata(
    copyStudioProjectJson(input.target, { nodes: 10000, textChars: 2 * 1024 * 1024, depth: 32 }),
  )
  const imports = StudioPythonSdkImportsSchema.parse(input.imports)
  const features = StudioPythonRuntimeFeaturesSchema.parse(input.runtimeFeatures)
  if (
    !features.includes(PYTHON_PROJECT_MISSION_FEATURE) ||
    target.configuration.python.dependencyLock.packages.length
  )
    unavailable()
  const projectId = StudioProjectIdSchema.parse(input.bootstrapProjectId)
  const entry = target.configuration.python.entrypoint
  const parent = entry.includes('/') ? entry.slice(0, entry.lastIndexOf('/') + 1) : ''
  const entrypoint = `${parent}_sz_sdk_bootstrap.py`
  const directories = new Set(target.directories)
  for (const path of [...target.directories, ...target.files.map((file) => file.path)]) {
    const parts = path.split('/')
    for (let index = 1; index < parts.length; index++)
      directories.add(parts.slice(0, index).join('/'))
  }
  const bytes = new TextEncoder().encode(STUDIO_PYTHON_SDK_CURATION_SOURCE)
  const content = {
    version: 1,
    configuration: {
      ...target.configuration,
      python: { ...target.configuration.python, entrypoint },
    },
    directories: [...directories].sort(),
    files: [
      {
        path: entrypoint,
        kind: 'source',
        byteLength: bytes.byteLength,
        sha256: await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE),
      },
    ],
  }
  const bootstrap = await verifyStudioPythonExecutionMetadata({
    ...content,
    projectId,
    revision: await studioPythonExecutionRevision(content),
  })
  const recipe = StudioPythonPlaytestRecipeSchema.parse({
    version: 1,
    mission: true,
    capture: false,
    observeMs: 250,
  })
  const importsSha256 = await sha256Hex(canonicalJson(imports))
  const headerProbe = probe('sdk_header', '_sz_sdk_begin', [[imports]])
  function header(raw: unknown) {
    const parsed = StudioPythonSdkCurationHeaderSchema.parse(values(raw, headerProbe)[0])
    if (parsed.importsSha256 !== importsSha256 || parsed.token !== parsed.sha256) unavailable()
    return parsed
  }
  function pageProbes(raw: unknown) {
    const parsed = header(raw)
    const result: ReturnType<typeof probe>[] = []
    for (let first = 0; first < parsed.pages; first += 8) {
      const args: ExecutionJson[][] = []
      for (let page = first; page < Math.min(first + 8, parsed.pages); page++)
        args.push([parsed.token, page])
      result.push(probe(`sdk_page_${first}`, '_sz_sdk_page', args))
    }
    return result
  }
  return {
    snapshot: await verifyStudioPythonExecutionMetadata(bootstrap),
    source: () => new Uint8Array(bytes),
    recipe: StudioPythonPlaytestRecipeSchema.parse(recipe),
    headerProbe: StudioPythonMissionProbeSchema.options[2].parse(headerProbe),
    header,
    pageProbes,
    async verify(result: { header: unknown; pages: unknown[]; execution: unknown }) {
      const execution = await verifyStudioPythonPlaytestReport(result.execution, bootstrap, recipe)
      if (execution.status !== 'passed' || !execution.stopped) unavailable()
      const parsed = header(result.header)
      const probes = pageProbes(result.header)
      if (result.pages.length !== probes.length) unavailable()
      const pages: string[] = []
      for (const [index, expected] of probes.entries()) {
        for (const value of values(result.pages[index], expected)) {
          if (typeof value !== 'string' || value.length > PYTHON_SDK_CURATION_LIMITS.pageUnits)
            unavailable()
          pages.push(value)
        }
      }
      if (pages.length !== parsed.pages) unavailable()
      const text = pages.join('')
      if (
        new TextEncoder().encode(text).byteLength !== parsed.bytes ||
        (await sha256Hex(text)) !== parsed.sha256
      )
        unavailable()
      const data = captureSchema.parse(
        copyStudioProjectJson(JSON.parse(text), {
          nodes: 150000,
          textChars: PYTHON_SDK_CURATION_LIMITS.bytes,
          depth: 32,
        }),
      )
      const originals = new Set(target.files.map((file) => file.path))
      // Old SDKs do not expose a pre-project import timestamp. Treat potential
      // authored bootstrap shadowing as technical; never execute a model to guess.
      for (const imported of data.bootstrapImports) {
        if (imported.native) continue
        const parts = imported.name.split('.')
        for (let end = 1; end <= parts.length; end++) {
          const path = `${parent}${parts.slice(0, end).join('/')}`
          if (originals.has(`${path}.py`) || originals.has(`${path}/__init__.py`)) unavailable()
        }
      }
      return StudioPythonNamespaceSdkSchema.parse({
        runtimeManifestSha256: target.configuration.runtime.manifestSha256,
        projectRevision: target.revision,
        modules: data.modules,
        cacheAliases: data.cacheAliases,
        mainGlobals: data.mainGlobals,
        mainUnknown: data.mainUnknown,
        builtins: data.builtins,
        ...(data.classes ? { classes: data.classes } : {}),
      })
    },
  }
}
