import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { createStudioHostingPolicy } from '../../../members/src/studio-hosting-composition'
import { createStudioHostingNode } from '../../../members/tests/helpers/studio-hosting'
import { createHostingFactsFixture } from './hosting-facts'
import { createPublicationBindingRig } from './publication-binding'
import { createMultiplayerRig } from './rig'
import type { RigNodeFactory } from './service-nodes'

type IntervalFixture = Parameters<ReturnType<typeof createHostingFactsFixture>>[1]
const IndividualBindingFixtureSchema = z.strictObject({ audience: z.enum(['kids', 'adult']) })
const IndividualArtifactFixtureSchema = z.strictObject({ code: z.string().min(1) })

/** Real Auth + Hub + native workerd/R2 and Members composition, on disposable SQL.
 * Publication seeds use the existing individual Classic publisher. They are NOT approved
 * Multiplayer artifacts; their multiplayer execution must be denied by the real policy.
 * Interval seeds are controlled normalized manual/license facts, not purchase proofs. */
export async function createHostingRig() {
  const token = randomUUID() + randomUUID()
  const rig = await createMultiplayerRig({
    services: async (context) => {
      const publication = await createPublicationBindingRig()
      context.own(() => publication.dispose())
      const connection = createDbConnection(context.db.databaseUrl, { max: 3 })
      context.own(() => connection.close())
      const facts = createHostingFactsFixture(connection)
      const bindings = new Map<string, { publicationId: string; revision: string }>()
      const factory: RigNodeFactory = async () => {
        const pool = createDbConnection(context.db.databaseUrl, { max: 3 })
        let node: Awaited<ReturnType<typeof createStudioHostingNode>> | undefined
        const stop = async () => {
          // Do not close its database pool until the listener has actually retired.
          await node?.dispose()
          await pool.close()
        }
        try {
          const service = createStudioHostingPolicy({
            db: pool.db,
            env: publication.hostingConfig,
            clock: context.clock.now,
          })
          if (!service) throw new Error('Configuração real de hospedagem incompleta.')
          node = await createStudioHostingNode({ hostingPolicy: service, internalToken: token })
          return { url: node.url, stop }
        } catch (error) {
          try {
            await stop()
          } catch (cleanup) {
            throw new AggregateError([error, cleanup], 'Falha ao preparar e limpar Members.')
          }
          throw error
        }
      }
      return {
        nodes: new Map([
          ['members-one', factory],
          ['members-two', factory],
        ]),
        fixtures: {
          async seedPublication(
            binding: { audience: 'kids' | 'adult' },
            manifest: { code: string },
          ) {
            const owner = IndividualBindingFixtureSchema.parse(binding)
            const artifact = IndividualArtifactFixtureSchema.parse(manifest)
            const published = await publication.publishOwnedFixture({
              audience: owner.audience,
              code: artifact.code,
            })
            const resolved = await publication.services[0]!.resolveWithReceipt(
              published.publication.publicationId,
              published.state.activeRevision,
            )
            // Never retain the mutable object returned to the test caller as authority.
            bindings.set(resolved.binding.profileId, {
              publicationId: resolved.binding.publicationId,
              revision: resolved.binding.revision,
            })
            return resolved
          },
          async grantInterval(profileId: string, interval: IntervalFixture) {
            const binding = bindings.get(profileId)
            if (!binding) throw new Error('O perfil precisa de autoria provada neste rig.')
            // Recheck the actual authorities before writing a controlled source fact.
            const verified = await publication.services[0]!.resolveWithReceipt(
              binding.publicationId,
              binding.revision,
            )
            if (verified.binding.profileId !== profileId)
              throw new Error('A autoria atual diverge do perfil solicitado.')
            return facts(verified.binding, interval)
          },
        },
      }
    },
  })
  return { ...rig, actor: { headers: { 'x-internal-token': token } } }
}
