import { UnauthorizedError } from '@sistemazero/core/http'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { type AuthReadWindow, readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type OwnRegularReadWindow = AuthReadWindow

/** Uma sessão própria atual no mesmo snapshot e prazo original, inclusive após o commit. */
export function readForOwnRegularSession<T>(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  read: (tx: Transaction, window: OwnRegularReadWindow) => Promise<T>,
): Promise<T> {
  return readAuthSnapshot(db, clock, async (tx, window) => {
    const session = await readCurrentRegularSession(tx, { actor }, window.now)
    if (
      !session ||
      session.app === 'escola' ||
      (session.authenticatedAt && session.authenticatedAt > window.now)
    )
      throw new UnauthorizedError('Entre novamente na sua conta.')
    window.narrow(session.expiresAt)
    return read(tx, window)
  })
}
