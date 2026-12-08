import { createMultiplayerDatabaseRig } from './database-rig'
import { type RigNodeFactory, RigServiceNodes } from './service-nodes'

export { OWNED_RIG_CLEANUP_TIMEOUT_MS } from './database-rig'
export type MultiplayerDatabaseRig = Awaited<ReturnType<typeof createMultiplayerDatabaseRig>>

export interface RigDomainFixtures<Binding, Manifest, Interval, Publication, Grant> {
  seedPublication(binding: Binding, manifest: Manifest): Promise<Publication>
  grantInterval(profileId: string, interval: Interval): Promise<Grant>
}
export interface RigServices<Binding, Manifest, Interval, Publication, Grant> {
  readonly nodes: ReadonlyMap<string, RigNodeFactory>
  readonly fixtures?: RigDomainFixtures<Binding, Manifest, Interval, Publication, Grant>
}
export type RigContext = Pick<MultiplayerDatabaseRig, 'authorProfileId' | 'clock' | 'db'> & {
  /** Register a resource as soon as it is acquired, including during failed setup. */
  own(dispose: () => Promise<void>): void
  readonly signal: AbortSignal
}

/** A failed setup must retain a way to retire resources whose first cleanup failed. */
export class RigSetupCleanupError extends AggregateError {
  constructor(
    original: unknown,
    cleanup: unknown,
    readonly retryCleanup: () => Promise<void>,
  ) {
    super([original, cleanup], 'Falha ao preparar e limpar o rig integrado.')
  }
}

export type MultiplayerRig = Awaited<ReturnType<typeof createMultiplayerRig>>

/** SQL is always real. Consumers register their actual application factories and domain seeds;
 * absent capabilities fail explicitly, and never produce fake HTTP or permission decisions. */
export async function createMultiplayerRig<
  Binding = never,
  Manifest = never,
  Interval = never,
  Publication = never,
  Grant = never,
>(
  options: {
    isolatedDatabase?: boolean
    services?: (
      context: RigContext,
    ) => Promise<RigServices<Binding, Manifest, Interval, Publication, Grant>>
  } = {},
) {
  const database = await createMultiplayerDatabaseRig(options)
  const resources = new Set<() => Promise<void>>()
  const operations = new Set<Promise<unknown>>()
  const controller = new AbortController()
  let closing = false
  let disposal: Promise<void> | undefined
  let nodes = new RigServiceNodes(new Map())
  const dispose = (): Promise<void> => {
    if (disposal) return disposal
    closing = true
    controller.abort(new Error('O rig está encerrando.'))
    disposal = (async () => {
      const failures: unknown[] = []
      try {
        await nodes.dispose()
      } catch (error) {
        failures.push(error)
      }
      await Promise.allSettled([...operations])
      for (const close of [...resources].reverse()) {
        try {
          await close()
          resources.delete(close)
        } catch (error) {
          failures.push(error)
        }
      }
      // A listener/pool that failed to close must not be hidden by dropping its database.
      if (failures.length) throw new AggregateError(failures, 'Falha ao limpar os serviços do rig.')
      await database.dispose()
    })().catch((error) => {
      disposal = undefined
      throw error
    })
    return disposal
  }
  try {
    const services = await options.services?.({
      authorProfileId: database.authorProfileId,
      clock: database.clock,
      db: database.db,
      signal: controller.signal,
      own(close) {
        if (closing) throw new Error('O rig está encerrando.')
        resources.add(close)
      },
    })
    nodes = new RigServiceNodes(new Map(services?.nodes ?? []))
    const fixtures = services?.fixtures
    function run<T>(work: () => Promise<T>): Promise<T> {
      if (closing) return Promise.reject(new Error('O rig está encerrando.'))
      const operation = Promise.resolve().then(work)
      operations.add(operation)
      return operation.finally(() => {
        operations.delete(operation)
      })
    }
    return {
      ...database,
      api: { request: nodes.request.bind(nodes) },
      startNode: nodes.startNode.bind(nodes),
      stopNode: nodes.stopNode.bind(nodes),
      seedPublication(binding: Binding, manifest: Manifest): Promise<Publication> {
        return run(() => {
          if (!fixtures) throw new Error('Registre a factory real de publicação neste rig.')
          return fixtures.seedPublication(binding, manifest)
        })
      },
      grantInterval(profileId: string, interval: Interval): Promise<Grant> {
        return run(() => {
          if (!fixtures) throw new Error('Registre a factory real de direitos neste rig.')
          return fixtures.grantInterval(profileId, interval)
        })
      },
      dispose,
    }
  } catch (error) {
    try {
      await dispose()
    } catch (cleanup) {
      throw new RigSetupCleanupError(error, cleanup, dispose)
    }
    throw error
  }
}
