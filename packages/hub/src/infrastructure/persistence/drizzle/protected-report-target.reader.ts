import { sha256Hex } from '@sistemazero/core/security'
import { ProtectedHubTargetEvidenceSchema } from '@sistemazero/helpdesk-contracts/protected-reports'
import { and, eq, sql } from 'drizzle-orm'
import { ThreadNotFoundError } from '../../../domain/hub-errors'
import type { ProtectedReportTargetReader } from '../../../domain/ports/protected-report-target.port'
import { ProtectedReportUnavailableError } from '../../../domain/protected-report-errors'
import type { Database } from './db'
import { readGeneralContentSubject } from './general-subject-context'
import { channels, comments, spaces, threads } from './schema'
import { toChannel, toSpace } from './space-mapping'

/** Snapshot RR e prazo da identidade original; nenhuma denúncia é gravada ou recebida aqui. */
export class DrizzleProtectedReportTargetReader implements ProtectedReportTargetReader {
  constructor(private readonly db: Database) {}
  async read(
    context: Parameters<ProtectedReportTargetReader['read']>[0],
    target: Parameters<ProtectedReportTargetReader['read']>[1],
  ) {
    try {
      context.assertCurrent()
      const result = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Date.parse(context.validUntil) - context.assertCurrent())
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            context.assertCurrent()
          }
          await budget()
          const [comment] =
            target.kind === 'comment'
              ? await tx.select().from(comments).where(eq(comments.id, target.id)).limit(1)
              : []
          if (target.kind === 'comment' && comment?.status !== 'visible')
            throw new ThreadNotFoundError()
          await budget()
          const [thread] = await tx
            .select()
            .from(threads)
            .where(eq(threads.id, comment?.threadId ?? target.id))
            .limit(1)
          if (thread?.status !== 'visible') throw new ThreadNotFoundError()
          await budget()
          const [channel] = await tx
            .select()
            .from(channels)
            .where(and(eq(channels.id, thread.channelId), eq(channels.status, 'active')))
            .limit(1)
          if (!channel) throw new ThreadNotFoundError()
          await budget()
          const [space] = await tx
            .select()
            .from(spaces)
            .where(and(eq(spaces.id, channel.spaceId), eq(spaces.status, 'active')))
            .limit(1)
          if (!space) throw new ThreadNotFoundError()
          await budget()
          const author = await readGeneralContentSubject(tx, target)
          const row = comment ?? thread
          if (!author || author.subjectId !== row.authorId)
            throw new ProtectedReportUnavailableError()
          const mappedSpace = toSpace(space),
            mappedChannel = toChannel(channel)
          const evidence = ProtectedHubTargetEvidenceSchema.parse({
            target,
            version: row.version,
            threadId: thread.id,
            channelId: channel.id,
            spaceId: space.id,
            spaceAudience: space.audience,
            owner: mappedSpace.institution
              ? { kind: 'institution', institutionId: mappedSpace.institution.id }
              : { kind: 'platform' },
            author,
            bodySha256: sha256Hex(row.body),
            excerpt: row.body.slice(0, 1000),
          })
          context.assertCurrent()
          return {
            evidence,
            space: mappedSpace,
            channel: mappedChannel,
            parentPublication: { publishedKidsBand: thread.publishedKidsBand },
            visibleAuthors: comment ? [thread.authorId, comment.authorId] : [thread.authorId],
          }
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      context.assertCurrent()
      return result
    } catch (error) {
      if (error instanceof ThreadNotFoundError || error instanceof ProtectedReportUnavailableError)
        throw error
      throw new ProtectedReportUnavailableError()
    }
  }
}
