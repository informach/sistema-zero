import { createHash } from 'node:crypto'
import { studioPublicationOwnerMaterial } from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createStudioOwnershipRig } from '../../../auth/tests/helpers/studio-ownership'
import { createHubProvenanceRig } from '../../../hub/tests/helpers/studio-provenance'
import { PublicationBindingService } from '../../../members/src/application/studio/publication-binding.service'
import { StudioProfileOwnershipGateway } from '../../../members/src/infrastructure/gateways/auth-profile-ownership.gateway'
import { StudioPublicationProofGateway } from '../../../members/src/infrastructure/gateways/studio-publication-proof.gateway'
import { StudioRevisionProofGateway } from '../../../members/src/infrastructure/gateways/studio-revision-proof.gateway'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleStudioPublicationBindingRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-publication-binding.repository'
import { createMultiplayerPublicationRig } from '../../../studio-runtime/tests/helpers/multiplayer-publication'
import { applyMembersHistory } from './members-history'
import { createMultiplayerRig } from './rig'

export const publicationOwnerHash = (authorId: string, accountId: string) =>
  createHash('sha256').update(studioPublicationOwnerMaterial(authorId, accountId)).digest('hex')

/** Actual SQL owners, actual identity/Hub HTTP and the production Worker in native workerd/R2. */
export async function createPublicationBindingRig() {
  const closers = new Set<() => Promise<void>>()
  let disposal: Promise<void> | undefined
  const dispose = (): Promise<void> => {
    if (disposal) return disposal
    disposal = (async () => {
      const errors: unknown[] = []
      for (const close of [...closers].reverse()) {
        try {
          await close()
          closers.delete(close)
        } catch (error) {
          errors.push(error)
        }
      }
      if (errors.length) throw new AggregateError(errors, 'Falha ao descartar o rig de autoria.')
    })().catch((error) => {
      disposal = undefined
      throw error
    })
    return disposal
  }
  try {
    const environment = assertDisposableEnvironment(process.env),
      master = await createMultiplayerRig()
    closers.add(() => master.dispose())
    await applyMembersHistory(master.db.sql)
    const auth = await createStudioOwnershipRig()
    closers.add(() => auth.dispose())
    const hub = await createHubProvenanceRig()
    closers.add(() => hub.dispose())
    const runtime = await createMultiplayerPublicationRig()
    closers.add(() => runtime.dispose())
    const authNode = await auth.listen(),
      hubNode = await hub.listen()
    const connections = [
      createDbConnection(environment.databaseUrl, { max: 3 }),
      createDbConnection(environment.databaseUrl, { max: 3 }),
    ]
    for (const connection of connections) closers.add(() => connection.close())
    const authorities = {
      source: new StudioPublicationProofGateway({ baseUrl: hubNode.url, secret: hubNode.secret }),
      revisions: new StudioRevisionProofGateway({ baseUrl: runtime.url, token: runtime.token }),
      profiles: new StudioProfileOwnershipGateway({
        baseUrl: authNode.url,
        internalToken: authNode.token,
      }),
    }
    const services = connections.map(
      (connection) =>
        new PublicationBindingService({
          ...authorities,
          bindings: new DrizzleStudioPublicationBindingRepository(connection.db),
        }),
    )
    return {
      sql: master.db.sql,
      auth,
      hub,
      runtime,
      services,
      authorities,
      hostingConfig: {
        AUTH_BASE_URL: authNode.url,
        AUTH_INTERNAL_TOKEN: authNode.token,
        AUTH_REQUEST_TIMEOUT_MS: 8000,
        HUB_BASE_URL: hubNode.url,
        GATEWAY_HMAC_SECRET: hubNode.secret,
        STUDIO_PRO_RUNTIME_URL: runtime.url,
        STUDIO_PRO_RUNTIME_TOKEN: runtime.token,
      },
      dispose,
      async publishOwnedFixture(options: { audience?: 'kids' | 'adult'; code?: string } = {}) {
        const publication = await hub.publishFixture({ audience: options.audience })
        await auth.seedIdentity(publication.input.accountId, publication.input.authorId)
        const ownerHash = publicationOwnerHash(
          publication.input.authorId,
          publication.input.accountId,
        )
        const state = await runtime.promote({
          publicationId: publication.publicationId,
          ownerHash,
          code: options.code,
        })
        return { publication, ownerHash, state }
      },
    }
  } catch (error) {
    try {
      await dispose()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha ao preparar e descartar o rig de autoria.')
    }
    throw error
  }
}
