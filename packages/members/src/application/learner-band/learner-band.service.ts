import { type LearnerAgeBandView, PROFILE_AGE_BANDS_MAX } from '@sistemazero/core/age-bands'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  ADULT_LEARNER_BAND_READING,
  type LearnerBandReading,
  type LearnerBandSnapshot,
  learnerBandReading,
  nextLearnerBandSnapshot,
  UNKNOWN_LEARNER_BAND_READING,
} from '../../domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../domain/ports/learner-band-snapshot-repository.port'
import type {
  ProfileAgeBandSource,
  ProfileClassBandSource,
} from '../../domain/ports/learner-band-sources.port'

/** O lote das duas fontes (o teto dos dois contratos). */
const BATCH = PROFILE_AGE_BANDS_MAX
/** Retrato relido há menos que isto, no mesmo dia, vale sem perguntar às fontes. */
export const LEARNER_BAND_FRESH_MS = 15 * 60_000
// Enquanto a admissão está pendente o Auth não informa a faixa. Na sessão já aberta,
// reaproveita o resultado vazio só por alguns segundos para agrupar as leituras da tela.
const SESSION_EMPTY_BAND_MS = 5_000

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let index = 0; index < items.length; index += size)
    out.push(items.slice(index, index + size))
  return out
}

/** Como gravar: o pedido e a carga inicial criam o retrato; a varredura só relê o que existe. */
type WriteMode = 'upsert' | 'update-only'

/**
 * Trilhas por faixa (T4): a faixa efetiva de quem aprende.
 * - Adulto: Realizador, sem consulta.
 * - Criança: o retrato guardado vale enquanto é fresco (`LEARNER_BAND_FRESH_MS`, no mesmo dia).
 *   Senão, o Auth (a faixa pela idade) e o serviço das escolas (a turma vigente e o piso), em lotes
 *   de até 100, compostos pela regra do core e gravados.
 * - Se qualquer fonte falha ou o prazo de quem chama acaba, vale o retrato guardado (`stale`) e nada
 *   é gravado: uma fonte sozinha daria a faixa errada. Sem retrato, nenhuma faixa (só os itens
 *   livres). Nada aqui lança: a faixa nunca derruba quem a pede.
 */
export class LearnerBandService {
  private readonly clock: () => Date

  constructor(
    private readonly deps: {
      snapshots: LearnerBandSnapshotRepository
      ages: ProfileAgeBandSource
      classes: ProfileClassBandSource
      logger: Pick<Logger, 'warn'>
      clock?: () => Date
      freshMs?: number
    },
  ) {
    this.clock = deps.clock ?? (() => new Date())
  }

  /** A faixa de cada perfil pedido (a vista publicada). `signal` encurta o prazo das fontes. */
  async ofProfiles(
    profileIds: readonly string[],
    options: { signal?: AbortSignal; mode?: WriteMode } = {},
  ): Promise<Map<string, LearnerAgeBandView>> {
    const views = new Map<string, LearnerAgeBandView>()
    for (const [id, reading] of await this.readings(profileIds, options))
      views.set(id, reading.view)
    return views
  }

  /**
   * A faixa de cada perfil pedido com a faixa pela idade (`LearnerBandReading`), para as regras do
   * servidor: o Zappy e o padrão do ranking em casa seguem a idade.
   */
  async readings(
    profileIds: readonly string[],
    options: { signal?: AbortSignal; mode?: WriteMode } = {},
  ): Promise<Map<string, LearnerBandReading>> {
    const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const views = new Map<string, LearnerBandReading>()
    for (const batch of chunks(ids, BATCH))
      for (const [id, view] of await this.batch(batch, options)) views.set(id, view)
    return views
  }

  private async batch(
    ids: readonly string[],
    options: { signal?: AbortSignal; mode?: WriteMode; session?: boolean },
  ): Promise<Map<string, LearnerBandReading>> {
    const views = new Map<string, LearnerBandReading>()
    let stored: LearnerBandSnapshot[] = []
    try {
      stored = await this.deps.snapshots.find(ids)
    } catch (error) {
      this.deps.logger.warn('members.learner_band.read_failed', { error: errorName(error) })
    }
    const previous = new Map(stored.map((snapshot) => [snapshot.profileId, snapshot]))
    const now = this.clock()
    const today = saoPauloDayKey(now)
    const freshMs = this.deps.freshMs ?? LEARNER_BAND_FRESH_MS
    const pending: string[] = []
    for (const id of ids) {
      const snapshot = previous.get(id)
      const ageMs = snapshot ? now.getTime() - Date.parse(snapshot.computedAt) : NaN
      if (
        options.mode !== 'update-only' &&
        snapshot &&
        snapshot.computedOn === today &&
        ageMs >= 0 &&
        ageMs < freshMs &&
        (!options.session || snapshot.source !== 'none' || ageMs < SESSION_EMPTY_BAND_MS)
      )
        views.set(id, learnerBandReading(snapshot, false))
      else pending.push(id)
    }
    if (pending.length === 0) return views
    const [ages, classes] = await Promise.all([
      this.deps.ages.read(pending, options.signal).catch(() => null),
      this.deps.classes.read(pending, options.signal).catch(() => null),
    ])
    const at = this.clock()
    // Idade e turma precisam ter sido consultadas no mesmo dia de São Paulo. Uma resposta da
    // véspera (ou uma consulta que atravessou a meia-noite) não pode virar cache fresco de hoje.
    const sameDay = ages?.today === today && saoPauloDayKey(at) === today
    if (!ages || !classes || !sameDay || options.signal?.aborted) {
      this.deps.logger.warn('members.learner_band.sources_unavailable', {
        profiles: pending.length,
        auth: Boolean(ages),
        institutions: Boolean(classes),
        sameDay,
      })
      for (const id of pending) {
        const snapshot = previous.get(id)
        views.set(id, snapshot ? learnerBandReading(snapshot, true) : UNKNOWN_LEARNER_BAND_READING)
      }
      return views
    }
    const ageBy = new Map(ages.bands.map((fact) => [fact.profileId, fact.band]))
    const classBy = new Map(classes.bands.map((fact) => [fact.profileId, fact]))
    const next = pending.map((id) =>
      nextLearnerBandSnapshot(
        id,
        previous.get(id) ?? null,
        {
          ageBand: ageBy.get(id) ?? null,
          activeClass: classBy.get(id)?.activeClass ?? null,
          lastEndedClassBand: classBy.get(id)?.lastEndedClassBand ?? null,
        },
        at,
        saoPauloDayKey(at),
      ),
    )
    try {
      await this.deps.snapshots.save(next, { insert: options.mode !== 'update-only' })
    } catch (error) {
      // A faixa lida agora continua certa; o próximo pedido tenta gravar de novo.
      this.deps.logger.warn('members.learner_band.save_failed', { error: errorName(error) })
    }
    for (const snapshot of next) views.set(snapshot.profileId, learnerBandReading(snapshot, false))
    return views
  }

  /** Presentation only: use the last authoritative snapshot without a network refresh or writes.
   * A missing snapshot remains unknown; this method never grants a capability. */
  async presentationOf(identity: LearningStorageIdentity): Promise<LearnerAgeBandView> {
    if (identity.kind === 'adult_account') return ADULT_LEARNER_BAND_READING.view
    try {
      const snapshot = (await this.deps.snapshots.find([identity.profileId])).find(
        (item) => item.profileId.toLowerCase() === identity.profileId.toLowerCase(),
      )
      return snapshot ? learnerBandReading(snapshot, true).view : UNKNOWN_LEARNER_BAND_READING.view
    } catch {
      return UNKNOWN_LEARNER_BAND_READING.view
    }
  }

  /** A faixa de quem está na sessão (a identidade do armazenamento da aprendizagem). */
  async readingOf(
    identity: LearningStorageIdentity,
    signal?: AbortSignal,
  ): Promise<LearnerBandReading> {
    if (identity.kind === 'adult_account') return ADULT_LEARNER_BAND_READING
    return this.readProfile(identity.profileId, signal)
  }

  /** As trilhas do Kids e o resumo autorizado no Família usam a mesma janela da sessão. */
  async profileView(profileId: string, signal?: AbortSignal): Promise<LearnerAgeBandView> {
    return (await this.readProfile(profileId, signal)).view
  }

  private async readProfile(profileId: string, signal?: AbortSignal): Promise<LearnerBandReading> {
    const id = profileId.toLowerCase()
    const readings = await this.batch([id], { signal, session: true })
    return readings.get(id) ?? UNKNOWN_LEARNER_BAND_READING
  }

  /**
   * A varredura: relê os retratos de antes de hoje (só os que existem; o apagamento da criança não é
   * desfeito) e cria os das crianças que ainda não têm, para o ranking, a liga, o piso e o presente
   * de faixa nova valerem também para quem não abriu o app. Devolve quantos foram lidos com as
   * fontes de pé.
   */
  async sweep(limit: number): Promise<number> {
    const today = saoPauloDayKey(this.clock())
    const stale = await this.deps.snapshots.staleProfileIds(today, limit)
    const missing =
      stale.length < limit ? await this.deps.snapshots.missingProfileIds(limit - stale.length) : []
    const refreshed = await this.ofProfiles(stale, { mode: 'update-only' })
    const created = await this.ofProfiles(missing, { mode: 'upsert' })
    return [...refreshed.values(), ...created.values()].filter((view) => !view.stale).length
  }
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'unknown'
}
