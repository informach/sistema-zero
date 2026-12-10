import {
  type ParentChildSchoolView,
  type SchoolAiChatControl,
  type SchoolClassSessionStatusView,
  schoolAiChatControl,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import type { SchoolAccessRepository } from '../../domain/ports/school-access-repository.port'
import type { SchoolClassSessionSource } from '../../domain/ports/school-zappy.port'

/** Por quanto tempo a regra lida da escola vale no processo (a janela da aula muda em minutos). */
export const SCHOOL_ZAPPY_CACHE_MS = 15_000

/**
 * E6: a regra do Zappy da escola, junto das chaves dos pais. Vale para a criança que tem vaga numa
 * escola (a fonte `institution_contract`, em qualquer aparelho: no tablet da escola e em casa):
 * - nas faixas Faísca e Explorador, desligada;
 * - nas faixas Construtor, Inventor e Arquiteto, só com a aula em sala aberta e a janela ligada
 *   pela professora;
 * - na faixa Visionário, pela regra da turma.
 * A escola só desliga. Os pais também podem desligar (`aiChat` deles), e ninguém liga além da regra
 * da escola. Sem conseguir ler a regra, a conversa fica desligada (`indisponivel`).
 *
 * A leitura de cada escola fica 15 s no processo (por perfil e escola): a gamificação do Kids é lida
 * em toda página, e a janela da aula muda em minutos.
 */
export class SchoolZappyService {
  private readonly cache = new Map<
    string,
    { at: number; status: SchoolClassSessionStatusView | 'none' | null }
  >()

  constructor(
    private readonly deps: {
      seats: Pick<SchoolAccessRepository, 'seatInstitutions'>
      classes?: SchoolClassSessionSource
      clock: () => Date
      logger: Logger
    },
  ) {}

  /**
   * A regra da escola para o perfil (`null` = o perfil não tem vaga em escola nenhuma). Com a escola
   * da sessão do crachá, ela entra mesmo antes de a vaga chegar ao Members.
   */
  async control(
    profileId: string,
    sessionInstitutionId?: string,
  ): Promise<SchoolAiChatControl | null> {
    const institutions = new Set(
      await this.deps.seats.seatInstitutions(profileId, this.deps.clock()),
    )
    if (sessionInstitutionId) institutions.add(sessionInstitutionId)
    return this.controlFor(profileId, institutions)
  }

  /**
   * Lote F: a vaga da escola do filho para os pais (`null` = o perfil não tem vaga em escola
   * nenhuma), pela concessão efetiva do perfil. A regra do Zappy vem junto: sem regra lida (fora de
   * uma turma), a escola não desliga nada.
   */
  async parentView(profileId: string): Promise<ParentChildSchoolView | null> {
    const institutions = new Set(
      await this.deps.seats.seatInstitutions(profileId, this.deps.clock()),
    )
    if (institutions.size === 0) return null
    const control = await this.controlFor(profileId, institutions)
    return { aiChat: control?.aiChat ?? true, reason: control?.reason ?? null }
  }

  private async controlFor(
    profileId: string,
    institutions: ReadonlySet<string>,
  ): Promise<SchoolAiChatControl | null> {
    if (institutions.size === 0) return null
    const statuses: (SchoolClassSessionStatusView | null)[] = []
    for (const institutionId of [...institutions].sort()) {
      const status = await this.status(institutionId, profileId)
      // Fora de uma turma dessa escola (a matrícula saiu, a vaga ainda não foi solta): sem regra.
      if (status === 'none') continue
      statuses.push(status)
    }
    if (statuses.length === 0) return null
    return schoolAiChatControl(statuses)
  }

  /** A conversa com IA vale para o perfil agora, pela regra da escola? (sem escola, vale). */
  async allows(profileId: string, sessionInstitutionId?: string): Promise<boolean> {
    return (await this.control(profileId, sessionInstitutionId))?.aiChat ?? true
  }

  private async status(institutionId: string, profileId: string) {
    const now = this.deps.clock().getTime()
    const key = `${institutionId}:${profileId}`
    const cached = this.cache.get(key)
    if (cached && now - cached.at < SCHOOL_ZAPPY_CACHE_MS && now >= cached.at) return cached.status
    const status = this.deps.classes
      ? await this.deps.classes.status(institutionId, profileId)
      : null
    if (status === null)
      this.deps.logger.warn('members.school_zappy.unavailable', { institutionId })
    // Só guarda o que foi lido: a falha não fica 15 s presa (a próxima página tenta de novo).
    if (status !== null) {
      if (this.cache.size > 5_000) this.cache.clear()
      this.cache.set(key, { at: now, status })
    }
    return status
  }
}
