import type { LiveEnrollment, LiveOccurrence, LiveSession } from './contracts'

/**
 * Evidência da oficina por vaga (proposta Família, Etapa 4; decisões preservadas 10 e 18). Cada
 * oficina guarda a sua: em que encontros a criança esteve (admitida na sala) e que partes a
 * professora conduziu com ela lá. A conclusão das aulas e o XP continuam GLOBAIS e únicos (por
 * aula, curso e encontro): duas oficinas do mesmo curso não contam duas vezes, e esta evidência
 * não abre a leitura de um contexto pelo outro.
 */
export interface LiveEnrollmentEvidence {
  enrollmentId: string
  sessionId: string
  occurrenceId: string
  attended: boolean
  /** Partes abertas pela professora depois de a criança entrar. */
  mediatedSectionIds: string[]
}

export function liveEnrollmentEvidence(
  enrollment: Pick<LiveEnrollment, 'id' | 'learnerId' | 'status'>,
  sessions: readonly Pick<LiveSession, 'id'>[],
  occurrences: readonly Pick<
    LiveOccurrence,
    'id' | 'sessionId' | 'state' | 'participants' | 'marks'
  >[],
): LiveEnrollmentEvidence[] {
  if (!enrollment.learnerId || enrollment.status !== 'active') return []
  const sessionIds = new Set(sessions.map((session) => session.id))
  return occurrences
    .filter((item) => sessionIds.has(item.sessionId) && ['live', 'ended'].includes(item.state))
    .map((occurrence) => {
      const participant = occurrence.participants.find(
        (item) => item.learnerId === enrollment.learnerId && item.admission === 'admitted',
      )
      const joined = participant ? Date.parse(participant.joinedAt) : Number.NaN
      return {
        enrollmentId: enrollment.id,
        sessionId: occurrence.sessionId,
        occurrenceId: occurrence.id,
        attended: Boolean(participant),
        mediatedSectionIds: participant
          ? [
              ...new Set(
                (occurrence.marks ?? [])
                  .filter((mark) => Date.parse(mark.at) >= joined)
                  .map((mark) => mark.sectionId),
              ),
            ]
          : [],
      }
    })
}

/**
 * "Você esteve" (Mesa da família, lote 4): a presença de UMA pessoa num encontro, pela mesma régua
 * da evidência (admitida na sala de uma ocorrência `live` ou `ended`). `true` = esteve; `false` =
 * o encontro terminou sem ela; `null` = ainda não se sabe (não aconteceu, foi cancelado ou está
 * acontecendo sem ela por enquanto).
 */
export function liveSessionAttendance(
  learnerId: string,
  sessionId: string,
  occurrences: readonly Pick<LiveOccurrence, 'sessionId' | 'state' | 'participants'>[],
): boolean | null {
  const mine = occurrences.filter((item) => item.sessionId === sessionId)
  if (
    mine.some(
      (item) =>
        ['live', 'ended'].includes(item.state) &&
        item.participants.some(
          (participant) =>
            participant.learnerId === learnerId && participant.admission === 'admitted',
        ),
    )
  )
    return true
  return mine.some((item) => item.state === 'ended') ? false : null
}
