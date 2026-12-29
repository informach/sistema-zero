import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { and, eq, not, or, sql } from 'drizzle-orm'
import type { ListThreadsOpts } from '../../../domain/ports/thread-repository.port'
import { threads } from './schema'

// A marca é interna ao Hub. Um apelido ou um perfil público não comprovam autoria.
const official = sql`(${threads.isShowcase} and ${threads.playId} is not null and coalesce(${threads.studioMeta}->'teamGame' = 'true'::jsonb,false))`
export const publicTeamGame = sql`(${official} and ${threads.status}='visible' and ${threads.channelId} in (
  select c.id from hub.channels c join hub.spaces s on s.id=c.space_id
  where c.slug='parede' and c.status='active' and s.status='active' and s.institution_id is null
  and ((s.slug=${CREATOR_SHOWCASE_SLUGS.kids} and s.audience='kids') or (s.slug=${CREATOR_SHOWCASE_SLUGS.adult} and s.audience='adult'))
))`

/** O mesmo escopo para totais, fixados e todas as ordens, sempre antes do cursor. */
export function threadListScope(channelId: string, opts: ListThreadsOpts) {
  const local = and(
    eq(threads.channelId, channelId),
    opts.publishedKidsBand ? eq(threads.publishedKidsBand, opts.publishedKidsBand) : undefined,
  )!
  if (!opts.creatorGames) return local
  if (opts.creatorGames === 'community') return and(local, not(official))!
  const current = opts.creatorGames === 'team' ? and(local, official) : local
  // Turmas, posts próprios e desafios continuam presos ao recorte original.
  if (
    opts.authorIds ||
    opts.authorId ||
    opts.challengeKey ||
    opts.participantsOfSpace ||
    opts.grade
  )
    return current!
  return or(current, publicTeamGame)!
}
