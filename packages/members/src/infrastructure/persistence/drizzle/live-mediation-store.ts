import type { LiveOccurrence } from '@sistemazero/core/live'
import { sql } from 'drizzle-orm'
import type { Database } from './db'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Partes desta aula que a professora abriu num encontro ao vivo enquanto a criança estava
 * ADMITIDA na sala (instrução mediada; proposta Família, Etapa 4, decisão preservada 4). Só
 * encontros que aconteceram (`live` ou `ended`) de turmas em que a criança tem vaga ativa; a
 * abertura conta só depois de a criança entrar. Presença sozinha não conclui nada: isto só
 * substitui a trava de vídeo.
 */
export async function readLiveMediatedSections(
  tx: Transaction,
  learnerId: string,
  lessonId: string,
): Promise<Set<string>> {
  const rows = (await tx.execute(sql`
    select o.document as document
    from members.live_occurrences o
    join members.live_sessions s on s.id = o.session_id
    join members.live_enrollments e
      on e.cohort_id = s.cohort_id and e.learner_id = ${learnerId} and e.status = 'active'
    where s.document->>'lessonId' = ${lessonId}
      and o.document->>'state' in ('live', 'ended')
    limit 200`)) as unknown as { document: LiveOccurrence }[]
  const mediated = new Set<string>()
  for (const { document } of rows) {
    const participant = document.participants?.find(
      (item) => item.learnerId === learnerId && item.admission === 'admitted',
    )
    if (!participant) continue
    const joined = Date.parse(participant.joinedAt)
    for (const mark of document.marks ?? [])
      if (Number.isFinite(joined) && Date.parse(mark.at) >= joined) mediated.add(mark.sectionId)
  }
  return mediated
}
