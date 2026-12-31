import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import {
  STUDIO_PYTHON_INSPECTION_LIMITS,
  verifyStudioPythonInspectionReport,
  verifyStudioPythonStructureEvidence,
} from '@sistemazero/core/studio/python-inspection'
import { STUDIO_PYTHON_JOB_DEADLINE_MS } from '@sistemazero/core/studio/python-inspection-job'
import { PYTHON_MISSION_LIMITS } from '@sistemazero/core/studio/python-mission-execution'
import {
  studioPythonLogicalFiles,
  studioPythonRuntimeRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import { PYTHON_SDK_SERVICE_LIMITS } from '@sistemazero/core/studio/python-sdk-service'
import { verifiedPythonFileStream } from './python-file-stream'

// At most three paired R2/sandbox transfers (six connections) and 16 MiB of declared runtime
// payload. Larger individual files retain their previous, exclusive transfer.
const RUNTIME_COPY_CONCURRENCY = 3
const RUNTIME_COPY_BYTES = 16 * 1024 ** 2

// The source compiler and the inspection/mission sandbox share this connection budget.
// Only immutable distribution files may overlap. Never batch private project files.
export function* pythonCopyBatches<T extends { bytes: number }>(
  files: readonly T[],
  kind: 'runtime' | 'project',
) {
  const maximum = kind === 'runtime' ? RUNTIME_COPY_CONCURRENCY : 1
  for (let offset = 0; offset < files.length; ) {
    let end = offset,
      payload = 0
    while (end < files.length && end - offset < maximum) {
      const size = files[end]!.bytes
      if (end > offset && payload + size > RUNTIME_COPY_BYTES) break
      payload += size
      end++
    }
    yield files.slice(offset, end)
    offset = end
  }
}

const failurePhases = new WeakMap<object, string>()
function recordFailurePhase(error: unknown, phase: string) {
  if (error && typeof error === 'object' && !failurePhases.has(error))
    failurePhases.set(error, phase)
}
/** Only fixed internal stages; never reads arbitrary error messages or serializes errors. */
export function pythonInspectionFailurePhase(error: unknown): string | undefined {
  return error && typeof error === 'object' ? failurePhases.get(error) : undefined
}
export function throwPythonInspectionFailure(
  error: unknown,
  phase:
    | 'inspect-options'
    | 'inspect-execute'
    | 'inspect-report'
    | 'mission-inspection'
    | 'mission-options'
    | 'mission-execute'
    | 'mission-report'
    | 'mission-resources'
    | 'mission-launch'
    | 'mission-navigation'
    | 'mission-startup-first'
    | 'mission-startup-next'
    | 'mission-observe',
): never {
  recordFailurePhase(error, phase)
  throw error
}

/** Minimal SDK port. A factory must create a new container owned exclusively by this job. */
export interface PythonInspectionSandbox {
  mkdir(path: string, options: { recursive: true }): Promise<unknown>
  writeFile(
    path: string,
    content: string | ReadableStream<Uint8Array>,
    options?: { encoding: 'utf-8' },
  ): Promise<unknown>
  readFile(path: string, options: { encoding: 'utf-8' | 'base64' }): Promise<{ content: string }>
  exec(
    command: string,
    options: { cwd: string; timeout: number },
  ): Promise<{ success: boolean; stdout: string; stderr: string }>
  destroy(): Promise<unknown>
}

export interface PythonProjectPreparationOptions {
  snapshot: unknown
  approvedDeployment: unknown
  signal: AbortSignal
  /** Host/configuration/runtime fences, captured once and checked between every asynchronous step. */
  assertCurrent?(): void
  createSandbox(): PythonInspectionSandbox
  readRuntime(path: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>
  readProject(path: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>
}

export interface PreparedPythonProject {
  sandbox: PythonInspectionSandbox
  cwd: string
  snapshot: Awaited<ReturnType<typeof verifyStudioPythonExecutionMetadata>>
  deployment: Awaited<ReturnType<typeof verifyStudioPythonDeployment>>
  signal: AbortSignal
  step<T>(pending: Promise<T>): Promise<T>
  check(): void
}

/** One exclusively owned sandbox; trusted phases complete before the single outer cleanup. */
export async function withIsolatedPythonProject<Result>(
  options: PythonProjectPreparationOptions,
  task: (project: PreparedPythonProject) => Promise<Result>,
  operation: 'inspection' | 'mission' | 'sdk-curation' = 'inspection',
): Promise<Result> {
  // Materialization and trusted work belong to the same operation budget. A mission's
  // 125 s runner must not be retired by the shorter inspection-only clock.
  const budget =
    operation === 'sdk-curation'
      ? PYTHON_SDK_SERVICE_LIMITS.jobMs
      : operation === 'mission'
        ? PYTHON_MISSION_LIMITS.jobMs
        : STUDIO_PYTHON_JOB_DEADLINE_MS
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(budget)])
  const assertCurrent = options.assertCurrent
  const check = () => {
    signal.throwIfAborted()
    assertCurrent?.()
  }
  check()
  // Both validators capture their inputs synchronously before their first await.
  const [snapshot, deployment] = await Promise.all([
    verifyStudioPythonExecutionMetadata(options.snapshot),
    verifyStudioPythonDeployment(options.approvedDeployment),
  ])
  check()
  const runtime = snapshot.configuration.runtime
  const release = deployment.release
  if (
    runtime.manifestSha256 !== release.manifestSha256 ||
    runtime.profileId !== release.profileId ||
    runtime.releaseId !== release.releaseId ||
    snapshot.configuration.python.dependencyLock.pythonVersion !==
      deployment.distribution.pythonVersion
  )
    throw new Error('O snapshot não corresponde à distribuição aprovada para inspeção.')
  const sources = snapshot.files.filter(
    (file) => file.kind === 'source' && /\.pyi?$/.test(file.path),
  )
  if (
    !sources.length ||
    sources.length > STUDIO_PYTHON_INSPECTION_LIMITS.files ||
    sources.some((file) => file.byteLength > 1024 * 1024)
  )
    throw new Error('Os arquivos excedem o perfil de inspeção Python.')
  const paths = new Set(deployment.distribution.files.map((file) => file.path))
  if (
    operation === 'sdk-curation'
      ? !paths.has('playtest.mjs')
      : !paths.has('inspect.mjs') || !paths.has('analysis.html')
  )
    throw new Error('Esta distribuição ainda não oferece inspeção dos bytes Python.')

  const sandbox = options.createSandbox()
  const cwd = `/workspace/python-inspection/${crypto.randomUUID().replaceAll('-', '')}`
  let destruction: Promise<unknown> | undefined
  const destroy = () => (destruction ??= Promise.resolve().then(() => sandbox.destroy()))
  let rejectAbort!: (reason: unknown) => void
  const cancelled = new Promise<never>((_resolve, reject) => {
    rejectAbort = reject
  })
  void cancelled.catch(() => {})
  const step = <T>(pending: Promise<T>) => Promise.race([pending, cancelled])
  const abort = () => {
    rejectAbort(signal.reason)
    void destroy().catch(() => {})
  }
  signal.addEventListener('abort', abort, { once: true })
  const cleanup = async () => {
    let cleanupTimer: ReturnType<typeof setTimeout> | undefined
    try {
      // A stuck SDK cannot keep the job open indefinitely or turn a late report into proof.
      await Promise.race([
        destroy(),
        new Promise<never>((_resolve, reject) => {
          cleanupTimer = setTimeout(
            () =>
              reject(new Error('Não foi possível confirmar o encerramento da inspeção Python.')),
            5000,
          )
        }),
      ])
      check()
    } catch (error) {
      recordFailurePhase(error, 'cleanup')
      throw error
    } finally {
      clearTimeout(cleanupTimer)
      signal.removeEventListener('abort', abort)
    }
  }
  const started = Date.now()
  let phase = 'mkdir-runtime'
  let fileIndex = 0
  let bytes = 0
  try {
    check()
    await step(sandbox.mkdir(`${cwd}/runtime`, { recursive: true }))
    check()
    phase = 'mkdir-project'
    await step(sandbox.mkdir(`${cwd}/project`, { recursive: true }))
    for (const [kind, files, read] of [
      [
        'runtime',
        studioPythonLogicalFiles(deployment.distribution).map((file) => ({
          path: file.path,
          sha256: file.sha256,
          bytes: file.bytes,
        })),
        options.readRuntime,
      ],
      [
        'project',
        snapshot.files.map((file) => ({
          path: file.path,
          sha256: file.sha256,
          bytes: file.byteLength,
        })),
        options.readProject,
      ],
    ] as const) {
      for (const batch of pythonCopyBatches(files, kind)) {
        const outcome: {
          failure?: { error: unknown; phase: string; fileIndex: number; bytes: number }
        } = {}
        // Only immutable, independently verified SDK files overlap. Project files
        // retain their original order. No task can observe a partially copied SDK.
        // Each worker catches its own failure so all owned writes drain before
        // outer cleanup; an undefined rejection must also stop the next batch.
        await Promise.all(
          batch.map(async (file) => {
            const ordinal = ++fileIndex
            let filePhase = `read-${kind}`
            let pendingBody: ReadableStream<Uint8Array> | undefined
            let transfer: ReturnType<typeof verifiedPythonFileStream> | undefined
            try {
              check()
              const body = await step(
                read(file.path, signal).then((body) => {
                  if (signal.aborted) {
                    void body.cancel(signal.reason).catch(() => {})
                    throw signal.reason
                  }
                  pendingBody = body
                  return body
                }),
              )
              transfer = verifiedPythonFileStream({
                body,
                bytes: file.bytes,
                sha256: file.sha256,
                signal,
              })
              pendingBody = undefined
              check()
              const slash = file.path.lastIndexOf('/')
              filePhase = `mkdir-${kind}-parent`
              if (slash >= 0)
                await step(
                  sandbox.mkdir(`${cwd}/${kind}/${file.path.slice(0, slash)}`, { recursive: true }),
                )
              check()
              filePhase = `write-${kind}`
              await step(
                Promise.all([
                  sandbox.writeFile(`${cwd}/${kind}/${file.path}`, transfer.stream),
                  transfer.complete,
                ]),
              )
            } catch (error) {
              outcome.failure ??= { error, phase: filePhase, fileIndex: ordinal, bytes: file.bytes }
              recordFailurePhase(error, filePhase)
              transfer?.cancel(error)
              if (pendingBody) void pendingBody.cancel(error).catch(() => {})
            }
          }),
        )
        if (outcome.failure) {
          phase = outcome.failure.phase
          fileIndex = outcome.failure.fileIndex
          bytes = outcome.failure.bytes
          throw outcome.failure.error
        }
      }
    }
    check()
    phase = 'run'
    const result = await step(task({ sandbox, cwd, snapshot, deployment, signal, step, check }))
    check()
    return result
  } catch (error) {
    recordFailurePhase(error, phase)
    // Deliberately exclude paths, source, command output and arbitrary error text.
    console.error('[studio-python] isolated phase failed', {
      phase,
      fileIndex,
      bytes,
      elapsedMs: Math.max(0, Date.now() - started),
      cancelled: signal.aborted,
    })
    throw error
  } finally {
    await cleanup()
  }
}

/** Compilation remains a distinct phase, without importing or executing learner modules. */
export function preparedPythonBrowserOptions(project: PreparedPythonProject) {
  const { deployment, snapshot } = project
  const hash = deployment.release.manifestSha256
  return {
    version: 1,
    runtimeManifestSha256: hash,
    runtimeContentSecurityPolicy: pythonFrameContentSecurityPolicy(
      `https://studio-python-runtime.invalid${studioPythonRuntimeRoute(hash)}`,
    ),
    runtimeFiles: studioPythonLogicalFiles(deployment.distribution),
    runtimeDeployment: { release: deployment.release, distribution: deployment.distribution },
    payload: { version: 1, name: '', snapshot },
  }
}

export async function inspectPreparedPythonProject(
  project: PreparedPythonProject,
  structureRequested: boolean,
) {
  const { sandbox, cwd, snapshot, step, check } = project
  let operation: 'inspect-options' | 'inspect-execute' | 'inspect-report' = 'inspect-options'
  try {
    check()
    await step(
      sandbox.writeFile(
        `${cwd}/python-inspection-options.json`,
        JSON.stringify({
          ...preparedPythonBrowserOptions(project),
          structure: structureRequested,
        }),
        { encoding: 'utf-8' },
      ),
    )
    check()
    const processFailure = (stderr: unknown) => {
      const phase =
        typeof stderr === 'string'
          ? /STUDIO_PYTHON_INSPECTION_PHASE:(options|resources|launch|context|navigation|wait|result|write-report)\b/.exec(
              stderr,
            )?.[1]
          : undefined
      console.error('[studio-python] inspection process failed', { phase: phase ?? 'unknown' })
      return phase ?? 'unknown'
    }
    let executed: Awaited<ReturnType<PythonInspectionSandbox['exec']>>
    operation = 'inspect-execute'
    try {
      executed = await step(
        sandbox.exec('node /opt/sz-runtime/python-inspect.mjs', {
          cwd,
          timeout: 115_000,
        }),
      )
    } catch (error) {
      const phase = processFailure(
        error && typeof error === 'object' && 'stderr' in error ? error.stderr : undefined,
      )
      recordFailurePhase(error, `inspect-${phase}`)
      throw error
    }
    check()
    if (!executed.success) {
      const phase = processFailure(executed.stderr)
      const error = new Error('A inspeção Python isolada não pôde ser concluída.')
      recordFailurePhase(error, `inspect-${phase}`)
      throw error
    }
    operation = 'inspect-report'
    const result = await step(
      sandbox.readFile(`${cwd}/python-inspection-result.json`, {
        encoding: 'utf-8',
      }),
    )
    check()
    if (
      new TextEncoder().encode(result.content).byteLength >
      STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes
    )
      throw new Error('O relatório de inspeção Python excede o limite.')
    const report = await verifyStudioPythonInspectionReport(JSON.parse(result.content), snapshot)
    if (structureRequested && report.status === 'passed')
      await verifyStudioPythonStructureEvidence(report, snapshot)
    check()
    return report
  } catch (error) {
    throwPythonInspectionFailure(error, operation)
  }
}

/** Explicit compilation or structural inspection owns its complete isolated lifecycle. */
export async function runIsolatedPythonInspection(
  options: PythonProjectPreparationOptions & { structure: boolean },
) {
  if (typeof options.structure !== 'boolean')
    throw new Error('A inspeção exige uma escolha explícita de estrutura.')
  const structure = options.structure
  return withIsolatedPythonProject(options, (project) =>
    inspectPreparedPythonProject(project, structure),
  )
}
