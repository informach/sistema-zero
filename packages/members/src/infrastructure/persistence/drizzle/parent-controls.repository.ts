import { pilotoMural } from '@sistemazero/core/mural/triagem'
import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  type ParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import { eq, sql } from 'drizzle-orm'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type {
  ParentControlsAuthorization,
  ParentControlsRepository,
} from '../../../domain/ports/parent-controls-repository.port'
import type { Database } from './db'
import { parentControls } from './schema'

type Row = typeof parentControls.$inferSelect
function toControls(row: Row): ParentControls {
  return {
    aiChat: row.aiChat,
    streak: row.streak,
    clube: row.clube,
    ranking: row.ranking,
    dailyLimitMinutes: row.dailyLimitMinutes,
    limitWarning: row.limitWarning,
    shareJourneyCompletionsWithSchool: row.shareJourneyCompletionsWithSchool,
    liveVoice: row.liveVoice,
    liveChat: row.liveChat,
    recordedVoices: row.recordedVoices,
    multiplayerParticipate: row.multiplayerParticipate,
    multiplayerHost: row.multiplayerHost,
    pintaPaperSize: row.pintaPaperSize,
  }
}

// Em homologação, a primeira escolha sobre a conversa pertence à família.
// Uma linha existente (inclusive uma negativa) continua prevalecendo.
function controlesIniciais() {
  return pilotoMural(process.env)
    ? { ...DEFAULT_PARENT_CONTROLS, aiChat: false }
    : DEFAULT_PARENT_CONTROLS
}

/** Profile-keyed facts, also usable inside the qualified access read transaction. */
export async function readParentControls(db: Pick<Database, 'select'>, userId: string) {
  const [row] = await db
    .select()
    .from(parentControls)
    .where(eq(parentControls.userId, userId))
    .limit(1)
  return row ? toControls(row) : pilotoMural(process.env) ? controlesIniciais() : null
}

/** Persistência por perfil. A autorização atual acontece no serviço antes desta fronteira. */
export class DrizzleParentControlsRepository implements ParentControlsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  async get(userId: string) {
    return readParentControls(this.db, userId)
  }

  private current(authorization: ParentControlsAuthorization, startedAt: Date) {
    const now = this.clock(),
      until = Date.parse(authorization.validUntil)
    if (
      !Number.isFinite(now.getTime()) ||
      !Number.isFinite(startedAt.getTime()) ||
      !Number.isFinite(until) ||
      now.getTime() < startedAt.getTime() ||
      until <= now.getTime() ||
      until > now.getTime() + 2_000 ||
      !Number.isInteger(authorization.authorizationVersion) ||
      authorization.authorizationVersion < 1
    )
      throw new ParentAuthorityUnavailableError()
    return now
  }
  async save(
    profileId: string,
    patch: ParentControlsPatch,
    updatedBy: string,
    startedAt: Date,
    authorization: ParentControlsAuthorization,
  ) {
    this.current(authorization, startedAt)
    try {
      return await this.db.transaction(async (tx) => {
        const remaining =
          Date.parse(authorization.validUntil) - this.current(authorization, startedAt).getTime()
        await tx.execute(sql`select set_config('lock_timeout', ${`${remaining}ms`}, true)`)
        // Serializa também a primeira gravação; não chama serviços externos sob locks.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`parent-controls:${profileId}`}, 0))`,
        )
        await tx
          .select({ id: parentControls.userId })
          .from(parentControls)
          .where(eq(parentControls.userId, profileId))
          .for('update')
        const now = this.current(authorization, startedAt)
        const [row] = await tx
          .insert(parentControls)
          .values({
            userId: profileId,
            ...controlesIniciais(),
            ...patch,
            updatedBy,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: parentControls.userId,
            set: { ...patch, updatedBy, updatedAt: now },
          })
          .returning()
        // Também cobre espera dentro do UPSERT/trigger: expiração aborta a transação inteira.
        this.current(authorization, startedAt)
        if (!row) throw new Error('A gravação dos controles não retornou o perfil.')
        return toControls(row)
      })
    } catch (cause) {
      const nested = cause && typeof cause === 'object' && 'cause' in cause ? cause.cause : cause
      if (
        nested &&
        typeof nested === 'object' &&
        'code' in nested &&
        ['55P03', '57014'].includes(String(nested.code))
      )
        throw new ParentAuthorityUnavailableError(cause)
      throw cause
    }
  }
}
