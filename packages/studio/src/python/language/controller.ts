import { selectStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import type { PythonProjectDocument } from '../../core/editableProject'
import type { StudioRuntimeEnvironment } from '../../runtime/environment'
import { type PythonAnalysisSession, preparePythonAnalysisSession } from './session'

interface Owner {
  projectId: string
  manifest: string
  environment: StudioRuntimeEnvironment
  epoch: number | null
  abort: AbortController
  ready?: Promise<PythonAnalysisSession>
  session?: PythonAnalysisSession
  release?: () => void
  releaseAuthority?: () => void
}
interface Job {
  owner: Owner
  /** Vezes que o pedido começou (a primeira e as refeitas depois de um cancelamento por fora). */
  attempts: number
  settled: boolean
  current(): boolean
  reject(error: unknown): void
  execute(session: Pick<PythonAnalysisSession, 'parse' | 'render'>): Promise<void>
}
const cancelled = () =>
  new DOMException('Análise substituída por uma edição mais recente.', 'AbortError')
/** O pedido que segue valendo e é cancelado por fora começa de novo até esta conta. */
const MAX_ATTEMPTS = 3
const isAbort = (error: unknown) =>
  error !== null && typeof error === 'object' && (error as { name?: unknown }).name === 'AbortError'
/** O ambiente encerrado diz o motivo dele; sem motivo próprio, este. Nunca um `AbortError`. */
function closedEnvironment(environment: StudioRuntimeEnvironment) {
  const reason: unknown = environment.signal?.reason
  return reason instanceof Error && !isAbort(reason)
    ? reason
    : new Error('O ambiente Python deste editor foi encerrado. Reabra o Estúdio para continuar.')
}

function abortable<T>(
  promise: Promise<T>,
  signal: AbortSignal,
  late?: (value: T) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(cancelled())
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
    promise.then(
      (value) => {
        signal.removeEventListener('abort', abort)
        if (signal.aborted) late?.(value)
        else resolve(value)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', abort)
        reject(error)
      },
    )
  })
}

/**
 * One parser per editor, one operation in flight and at most one waiting gesture.
 * New typing supersedes work without terminating/reloading CPython for every key.
 * Cancellation of the owner (project/host/writer/unmount) still destroys the parser.
 *
 * `run` só rejeita com `AbortError` quando o pedido deixou de valer para quem pediu: um pedido
 * mais novo dele, o `current()` falso, a troca do dono ou o controlador descartado. Quem pede
 * ignora esse erro e espera a análise nova (o `refresh` do `PythonBlocklyEditor` fica em
 * "Atualizando os blocos a partir do código…" até ela). Na troca do dono (projeto, manifesto,
 * ambiente, vez de escrever) quem pede é remontado com o dono novo. O pedido que segue valendo
 * e é cancelado POR FORA com o mesmo dono (o ambiente descartou a autorização da análise porque
 * outra mais nova, de execução por exemplo, chegou antes: `contextEnvironmentCore`) começa de
 * novo, até `MAX_ATTEMPTS` vezes. O ambiente encerrado recusa com o motivo (`closedEnvironment`).
 * Sem isso a Ponte ficava parada sem erro (FALHAS-STAGING-20261230, 1b).
 */
export function createPythonAnalysisController(options: {
  project(): PythonProjectDocument | null
  environment(): StudioRuntimeEnvironment | null
  writerEpoch?(): number | null
  mountFrame(): { frame: HTMLIFrameElement; release(): void }
  prepareSession?: typeof preparePythonAnalysisSession
}) {
  let owner: Owner | undefined
  let pending: Job | undefined
  let active: Job | undefined
  let pumping = false
  let disposed = false
  const epoch = () => options.writerEpoch?.() ?? null
  function owns(current: Owner) {
    const project = options.project()
    const environment = options.environment()
    const writerEpoch = epoch()
    return (
      !disposed &&
      owner === current &&
      !current.abort.signal.aborted &&
      !current.environment.signal?.aborted &&
      environment === current.environment &&
      writerEpoch === current.epoch &&
      project?.id === current.projectId &&
      project.runtime.manifestSha256 === current.manifest
    )
  }
  function check(job: Job) {
    if (!owns(job.owner) || active !== job || pending || !job.current()) throw cancelled()
    const project = options.project()!
    if (job.owner.environment.access(project).releaseStatus === 'revoked')
      throw new Error('O analisador deste ambiente foi desativado. O código continua disponível.')
    // A host policy/current callback can synchronously retire this owner.
    if (!owns(job.owner) || active !== job || pending) throw cancelled()
  }
  function retire(reason: () => unknown = cancelled) {
    const previous = owner
    owner = undefined
    pending?.reject(reason())
    pending = undefined
    active?.reject(reason())
    previous?.releaseAuthority?.()
    previous?.abort.abort()
    previous?.session?.dispose()
    previous?.release?.()
  }
  /** O pedido ainda vale para quem pediu (o `current` dele pode lançar: aí não vale). */
  function wanted(job: Job) {
    try {
      return job.current()
    } catch {
      return false
    }
  }
  function failWaiting(current: Owner, error: unknown) {
    if (pending?.owner !== current) return
    pending.reject(error)
    pending = undefined
  }
  function getOwner(): Owner {
    const project = options.project()
    const environment = options.environment()
    if (disposed || !project || !environment) throw cancelled()
    if (environment.signal?.aborted) throw closedEnvironment(environment)
    if (owner && owns(owner)) return owner
    retire()
    const release = selectStudioRuntimeRelease(environment.catalog, project.runtime)
    if (
      release?.manifest.programmingLanguage !== 'python' ||
      !release.manifest.kinds.includes(project.kind)
    )
      throw new Error('O analisador Python não pertence ao catálogo aprovado.')
    if (environment.access(project).releaseStatus === 'revoked')
      throw new Error('O analisador deste ambiente foi desativado. O código continua disponível.')
    const current: Owner = {
      projectId: project.id,
      manifest: project.runtime.manifestSha256,
      environment,
      epoch: epoch(),
      abort: new AbortController(),
    }
    owner = current
    const authorityLost = () => {
      if (owner === current) retire(() => closedEnvironment(environment))
    }
    environment.signal?.addEventListener('abort', authorityLost, { once: true })
    current.releaseAuthority = () => environment.signal?.removeEventListener('abort', authorityLost)
    return current
  }
  async function session(current: Owner) {
    if (!current.ready) {
      current.ready = (async () => {
        const project = options.project()
        if (!project || !owns(current)) throw cancelled()
        const resolved = await abortable(
          current.environment.resolvePythonAnalysis(project, current.abort.signal),
          current.abort.signal,
        )
        if (!owns(current)) throw cancelled()
        const mounted = options.mountFrame()
        if (!owns(current)) {
          mounted.release()
          throw cancelled()
        }
        current.release = mounted.release
        const prepared = await abortable(
          (options.prepareSession ?? preparePythonAnalysisSession)({
            frame: mounted.frame,
            ...resolved,
            runtimeManifestSha256: current.manifest,
            signal: current.abort.signal,
          }),
          current.abort.signal,
          (late) => late.dispose(),
        )
        if (!owns(current)) {
          prepared.dispose()
          throw cancelled()
        }
        current.session = prepared
        return prepared
      })()
    }
    return current.ready
  }
  async function pump() {
    if (pumping) return
    pumping = true
    try {
      while (pending) {
        const job = pending
        pending = undefined
        active = job
        try {
          check(job)
          const parser = await session(job.owner)
          check(job)
          const guarded: Pick<PythonAnalysisSession, 'parse' | 'render'> = {
            async parse(identity, source, _signal, parseOptions) {
              check(job)
              const result = await parser.parse(
                identity,
                source,
                job.owner.abort.signal,
                parseOptions,
              )
              check(job)
              return result
            },
            async render(node) {
              check(job)
              const result = await parser.render(node, job.owner.abort.signal)
              check(job)
              return result
            },
          }
          await abortable(job.execute(guarded), job.owner.abort.signal)
        } catch (error) {
          // Cancelado por fora (o dono continua o mesmo e o pedido ainda vale): ninguém mais vai
          // pedir esta análise. A troca do dono continua cancelando: quem pede é remontado com o
          // dono novo (o `PythonBlocklyEditor` depende do ambiente, da vez de escrever e do
          // projeto).
          const again =
            isAbort(error) &&
            !job.settled &&
            !disposed &&
            !pending &&
            owns(job.owner) &&
            wanted(job)
          if (!again) job.reject(error)
          else if (job.attempts >= MAX_ATTEMPTS)
            job.reject(
              new Error('A análise do código foi interrompida mais de uma vez. Tente de novo.'),
            )
          // A transport failure can close its session. Do not keep a rejected boot
          // promise or a dead parser forever; a later gesture may explicitly retry.
          if ((!job.owner.session || job.owner.session.closed) && owns(job.owner)) {
            failWaiting(job.owner, error)
            job.owner.releaseAuthority?.()
            job.owner.abort.abort()
            job.owner.session?.dispose()
            job.owner.release?.()
            owner = undefined
          }
          if (again && !job.settled) {
            // O mesmo dono refaz o pedido (com autorização e sessão novas se o começo caiu).
            active = undefined
            try {
              job.owner = getOwner()
            } catch (cause) {
              job.reject(cause)
              continue
            }
            job.attempts++
            pending = job
          }
        } finally {
          if (active === job) active = undefined
        }
      }
    } finally {
      pumping = false
    }
  }
  return {
    run<T>(request: {
      current(): boolean
      execute(analysis: Pick<PythonAnalysisSession, 'parse' | 'render'>): Promise<T>
      /** Synchronous publication, guarded after computation and without another await. */
      commit?(result: T): undefined
    }): Promise<T> {
      return new Promise((resolve, reject) => {
        let currentOwner: Owner
        try {
          currentOwner = getOwner()
        } catch (error) {
          reject(error)
          return
        }
        pending?.reject(cancelled())
        const job: Job = {
          owner: currentOwner,
          attempts: 1,
          settled: false,
          current: request.current,
          reject(error) {
            job.settled = true
            reject(error)
          },
          async execute(parser) {
            const result = await request.execute(parser)
            check(job)
            request.commit?.(result)
            job.settled = true
            resolve(result)
          },
        }
        pending = job
        void pump()
      })
    },
    reset() {
      retire()
    },
    dispose() {
      disposed = true
      retire()
    },
  }
}

export type PythonAnalysisController = ReturnType<typeof createPythonAnalysisController>
