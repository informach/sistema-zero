import { verifyStudioPythonDeployment } from '@sistemazero/core/studio/python-runtime-distribution'
import { prepareStudioPythonSdkCuration } from '@sistemazero/core/studio/python-sdk-curation'
import {
  PYTHON_SDK_SERVICE_LIMITS,
  verifyStudioPythonSdkRequest,
} from '@sistemazero/core/studio/python-sdk-service'
import { z } from 'zod'
import {
  type PythonInspectionSandbox,
  preparedPythonBrowserOptions,
  withIsolatedPythonProject,
} from './python-inspection'

/** Owns only controlled bootstrap bytes and the admitted ORIGINAL SDK. */
export async function runIsolatedPythonSdkCuration(options: {
  request: unknown
  approvedDeployment: unknown
  bootstrapProjectId: string
  signal: AbortSignal
  assertCurrent(): void
  createSandbox(): PythonInspectionSandbox
  readRuntime(path: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>
}) {
  options.signal.throwIfAborted()
  options.assertCurrent()
  const [request, deployment] = await Promise.all([
    verifyStudioPythonSdkRequest(options.request),
    verifyStudioPythonDeployment(options.approvedDeployment),
  ])
  options.signal.throwIfAborted()
  options.assertCurrent()
  const plan = await prepareStudioPythonSdkCuration({
    target: request.target,
    imports: request.imports,
    runtimeFeatures: deployment.distribution.features,
    bootstrapProjectId: options.bootstrapProjectId,
  })
  const file = plan.snapshot.files[0]
  if (!file) throw new Error('O bootstrap controlado está ausente.')
  return withIsolatedPythonProject(
    {
      snapshot: plan.snapshot,
      approvedDeployment: { release: deployment.release, distribution: deployment.distribution },
      signal: options.signal,
      assertCurrent: options.assertCurrent,
      createSandbox: options.createSandbox,
      readRuntime: options.readRuntime,
      async readProject(path) {
        if (path !== file.path) throw new Error('A curadoria não recebe arquivos do alvo original.')
        return new Blob([plan.source()]).stream()
      },
    },
    async (project) => {
      const payload = JSON.stringify({ ...preparedPythonBrowserOptions(project), request })
      if (
        new TextEncoder().encode(payload).byteLength >
        PYTHON_SDK_SERVICE_LIMITS.requestBytes + 512 * 1024
      )
        throw new Error('Metadados de curadoria excessivos.')
      await project.step(
        project.sandbox.writeFile(`${project.cwd}/python-sdk-curation-options.json`, payload, {
          encoding: 'utf-8',
        }),
      )
      project.check()
      const executed = await project.step(
        project.sandbox.exec('node /opt/sz-runtime/python-sdk-curation.mjs', {
          cwd: project.cwd,
          timeout: 110_000,
        }),
      )
      project.check()
      if (!executed.success) throw new Error('A curadoria isolada não concluiu o SDK original.')
      const result = await project.step(
        project.sandbox.readFile(`${project.cwd}/python-sdk-curation-result.json`, {
          encoding: 'utf-8',
        }),
      )
      project.check()
      if (
        new TextEncoder().encode(result.content).byteLength >
        PYTHON_SDK_SERVICE_LIMITS.rawReportBytes
      )
        throw new Error('O relatório da curadoria excede o limite.')
      const raw = z
        .strictObject({
          header: z.unknown(),
          pages: z.array(z.unknown()).max(512),
          execution: z.unknown(),
        })
        .parse(JSON.parse(result.content))
      const sdk = await project.step(plan.verify(raw))
      project.check()
      return sdk
    },
    'sdk-curation',
  )
}
