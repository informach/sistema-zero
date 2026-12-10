import type { LearnerBandSnapshot } from '../learner-band/learner-band-snapshot'

/** Trilhas por faixa (T4): os retratos da faixa das crianças (`members.learner_band_snapshots`). */
export interface LearnerBandSnapshotRepository {
  find(profileIds: readonly string[]): Promise<LearnerBandSnapshot[]>
  /**
   * Grava os retratos. Nunca troca um retrato por outro lido ANTES dele (`computedAt`), nunca troca
   * a faixa celebrada (só preenche quando falta: quem celebra é o presente de faixa nova, no G2).
   * Com `insert`, cria o que falta, menos de perfil apagado ou cercado para apagar; sem ele, só
   * relê o que existe.
   */
  save(snapshots: readonly LearnerBandSnapshot[], options: { insert: boolean }): Promise<void>
  /** Até `limit` perfis com retrato de antes de `today`, os mais antigos primeiro (a varredura). */
  staleProfileIds(today: string, limit: number): Promise<string[]>
  /** Até `limit` crianças (perfis canônicos vivos) ainda sem retrato (a carga inicial). */
  missingProfileIds(limit: number): Promise<string[]>
}
