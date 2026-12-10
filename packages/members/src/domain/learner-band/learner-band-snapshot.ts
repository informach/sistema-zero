import {
  ADULT_AGE_BAND,
  ADULT_LEARNER_AGE_BAND,
  type AgeBand,
  type EffectiveAgeBandSource,
  effectiveAgeBand,
  type LearnerAgeBandView,
  UNKNOWN_LEARNER_AGE_BAND,
} from '@sistemazero/core/age-bands'
import type { ProfileActiveClass, SchoolClassAgeBand } from '@sistemazero/core/institutions'

/**
 * Trilhas por faixa (T4): o retrato da faixa de uma criança, guardado no members. É a fonte das
 * leituras rápidas (ranking e liga por faixa, a varredura do dia) e do piso que nunca se perde.
 */
export interface LearnerBandSnapshot {
  readonly profileId: string
  /** A faixa efetiva (`effectiveAgeBand`); `null` sem data de nascimento e sem turma. */
  readonly band: AgeBand | null
  readonly source: EffectiveAgeBandSource
  /**
   * A faixa pela IDADE (o Auth), mesmo quando vale a da turma ou o piso; `null` sem data de
   * nascimento. Decide, em casa, o Zappy e o padrão do ranking (decisão de 07/12/2026).
   */
  readonly ageBand: AgeBand | null
  /**
   * O piso guardado: a faixa da última turma que terminou. O serviço das escolas esquece a matrícula
   * encerrada em 90 dias; o retrato não: só troca por uma turma terminada mais nova.
   */
  readonly classFloorBand: SchoolClassAgeBand | null
  /** A turma vigente no dia do retrato (a da faixa, quando `source` é `class`). */
  readonly activeClass: ProfileActiveClass | null
  /**
   * A última faixa já celebrada (o presente de faixa nova, lote G2). No primeiro retrato vale a faixa
   * de agora: chegar à plataforma não é "faixa nova".
   */
  readonly celebratedBand: AgeBand | null
  /** O dia (São Paulo) em que as fontes responderam. */
  readonly computedOn: string
  /** O instante em que as fontes responderam (ordena gravações concorrentes; frescor do retrato). */
  readonly computedAt: string
}

/** O que as duas fontes responderam para o perfil. */
export interface LearnerBandFacts {
  readonly ageBand: AgeBand | null
  readonly activeClass: ProfileActiveClass | null
  readonly lastEndedClassBand: SchoolClassAgeBand | null
}

/**
 * O retrato novo a partir do anterior e dos fatos de agora.
 * - Piso: a última turma terminada que a escola informa; sem informação (a escola esqueceu a
 *   matrícula encerrada depois de 90 dias), o piso guardado. Só a escola diz o que terminou de
 *   verdade: a turma que some do retrato sem ter terminado (matrícula desfeita antes das aulas) não
 *   vira piso.
 * - Faixa: `effectiveAgeBand` com esse piso (turma vigente > maior entre piso e idade > nada).
 */
export function nextLearnerBandSnapshot(
  profileId: string,
  previous: LearnerBandSnapshot | null,
  facts: LearnerBandFacts,
  at: Date,
  today: string,
): LearnerBandSnapshot {
  const classFloorBand = facts.lastEndedClassBand ?? previous?.classFloorBand ?? null
  const effective = effectiveAgeBand({
    ageBand: facts.ageBand,
    activeClassBand: facts.activeClass?.ageBand ?? null,
    lastEndedClassBand: classFloorBand,
  })
  return {
    profileId,
    band: effective.band,
    source: effective.source,
    ageBand: facts.ageBand,
    classFloorBand,
    activeClass: facts.activeClass,
    celebratedBand: previous?.celebratedBand ?? effective.band,
    computedOn: today,
    computedAt: at.toISOString(),
  }
}

/**
 * A faixa de quem aprende para as regras do servidor: a vista publicada (a faixa efetiva, que decide
 * o conteúdo) e a faixa pela IDADE, que decide em casa o Zappy e o padrão do ranking (decisão de
 * 07/12/2026, proteção do menor). A faixa da idade nunca sai na resposta: ela, com a data da troca,
 * diria a idade da criança.
 */
export interface LearnerBandReading {
  readonly view: LearnerAgeBandView
  /** `null` sem data de nascimento, sem retrato, ou no retrato de antes da coluna (até reler). */
  readonly ageBand: AgeBand | null
}

/** A criança sem retrato e sem fontes: nenhuma faixa, nem a da idade. */
export const UNKNOWN_LEARNER_BAND_READING: LearnerBandReading = Object.freeze({
  view: UNKNOWN_LEARNER_AGE_BAND,
  ageBand: null,
})

/** O adulto: Realizador nas duas. */
export const ADULT_LEARNER_BAND_READING: LearnerBandReading = Object.freeze({
  view: ADULT_LEARNER_AGE_BAND,
  ageBand: ADULT_AGE_BAND,
})

export function learnerBandReading(
  snapshot: LearnerBandSnapshot,
  stale: boolean,
): LearnerBandReading {
  return { view: learnerBandView(snapshot, stale), ageBand: snapshot.ageBand }
}

/** A vista publicada. `stale` quando as fontes não responderam e valeu o retrato guardado. */
export function learnerBandView(snapshot: LearnerBandSnapshot, stale: boolean): LearnerAgeBandView {
  return {
    band: snapshot.band,
    source: snapshot.source,
    classEndsOn: snapshot.source === 'class' ? (snapshot.activeClass?.endsOn ?? null) : null,
    stale,
  }
}
