import type { LearnerBandSnapshot } from '../learner-band/learner-band-snapshot'

/** Trilhas por faixa (T4): os retratos da faixa das crianças (`members.learner_band_snapshots`). */
export interface LearnerBandSnapshotRepository {
  find(profileIds: readonly string[]): Promise<LearnerBandSnapshot[]>
  /**
   * Grava (insere ou troca) os retratos. A faixa celebrada nunca é trocada por aqui: só preenche
   * quando ainda não existe (quem celebra é o presente de faixa nova, no lote G2).
   */
  save(snapshots: readonly LearnerBandSnapshot[]): Promise<void>
  /** Até `limit` perfis com retrato de antes de `today`, os mais antigos primeiro (a varredura). */
  staleProfileIds(today: string, limit: number): Promise<string[]>
}
