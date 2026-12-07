import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CourseAudience } from '../course/course'

export interface RankingCursorPayload {
  audience: CourseAudience
  viewerUserId: string
  /** Snapshot MVCC opaco devolvido pelo repositório na primeira página. */
  snapshot: string
  xp: number
  userId: string
  /** Trilhas por faixa (G1): o mês do ranking (`m:YYYY-MM`) e a faixa da primeira página. */
  monthKey: string
  band: AgeBand | null
}

/** Cursor público opaco: o identificador interno nunca pode ficar legível no browser. */
export interface RankingCursorCodec {
  encode(payload: RankingCursorPayload): string
  decode(token: string): RankingCursorPayload | null
}
