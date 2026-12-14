import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import type { CourseAudience } from '../../domain/course/course'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type {
  StudioBandGrantRepository,
  StudioBlockGrant,
  StudioUnlockRepository,
} from '../../domain/ports/studio-unlock-repository.port'
import type { LearnerBandService } from '../learner-band/learner-band.service'

export interface StudioUnlocksView {
  /** Repertório de curso/faixa; cada projeto ainda exige instalação e compatibilidade próprias. */
  blocks: string[]
}

/**
 * A paleta do Estúdio livre, montada pelo CURRÍCULO (08/2026).
 *
 * Antes o conjunto de blocos era fixo por NÍVEL da jornada. Agora cada curso declara
 * o que libera (`metadata.studioUnlockBlocks`) e o aluno tem a UNIÃO dos cursos
 * elegíveis: gravado Kids com posição exige conclusão + Mural; bônus Kids e Adult
 * exigem conclusão. Oficina exige `live_course_complete`, sem Mural. Recompensa de
 * blocos não concede produto nem capacidades de Jornada.
 *
 * A união tem duas metades, e as duas são necessárias:
 * - **atual** (`listStudioUnlocksByCourse`): lê o JSON ATUAL dos cursos elegíveis,
 *   então um bloco ACRESCENTADO chega sozinho em quem já atende ao critério atual;
 * - **congelada** (`listGrants`): o que já foi servido a este aluno, para que remover um
 *   bloco do JSON, despublicar ou apagar o curso NÃO tire a ferramenta da mão de quem já
 *   a tinha (nem de projetos que já a usam).
 *
 * Os marcos de curso congelam as concessões na mesma transação do award. Esta leitura
 * também reconcilia conquistas legadas e acréscimos posteriores no currículo, somente
 * quando a união cresceu. A conciliação aqui é best-effort: falhar não nega a paleta
 * atual, e a próxima visita pode tentar novamente. O fence de exclusão é uma recusa
 * de autorização e deve ser propagado.
 */
export class GetStudioUnlocksService {
  constructor(
    private readonly gamification: GamificationRepository,
    private readonly unlocks: StudioUnlockRepository,
    private readonly logger: Logger,
    private readonly essentials?: {
      bands: Pick<LearnerBandService, 'readings'>
      grants: StudioBandGrantRepository
      adult?: { actors: CurrentLearningActorAuthority; clock: () => Date }
    },
  ) {}

  private async bandRepertoire(
    userId: string,
    audience: CourseAudience,
    accountId?: string,
    actor?: LearningDeliveryActor,
  ): Promise<string[]> {
    if (!this.essentials) return []
    if (!accountId)
      return [
        ...new Set(
          (await this.essentials.grants.listBandGrants(userId, audience)).flatMap(
            (grant) => grant.blocks,
          ),
        ),
      ]
    const [readings, frozen] = await Promise.all([
      audience === 'adult' ? null : this.essentials.bands.readings([userId]),
      this.essentials.grants.listBandGrants(userId, audience),
    ])
    // Permanent grants reuse the PERSONAL age band, never the effective class or a UI preference.
    const band =
      audience === 'adult' ? 'realizador' : (readings?.get(userId.toLowerCase())?.ageBand ?? null)
    const pack = studioEssentialPackage(band)
    const previous = pack
      ? frozen.find((grant) => grant.band === pack.band && grant.version === pack.version)
      : null
    if (pack && accountId && pack.blocks.some((block) => !previous?.blocks.includes(block))) {
      // This grant must be confirmed before it can be offered as durable repertoire.
      // A primeira visita a Criar pode ser a primeira gravação do adulto no Members.
      // Consultar o Auth só quando a paleta cresceu, antes de adquirir as travas SQL.
      const adult = this.essentials.adult
      const context =
        audience === 'adult' && adult && actor
          ? LearningCreationContext.capture(await adult.actors.resolve(actor), adult.clock)
          : undefined
      await this.essentials.grants.freezeBandGrants(
        { userId, accountId },
        audience,
        [{ band: pack.band, version: pack.version, blocks: [...pack.blocks] }],
        context,
      )
    }
    return [...new Set([...frozen.flatMap((grant) => grant.blocks), ...(pack?.blocks ?? [])])]
  }

  /**
   * A mesma união (congelada + atual), SÓ leitura: nunca congela nada. É a leitura S2S do jogo,
   * que não pode virar escrita no banco a cada visita de outro serviço.
   */
  async read(
    userId: string,
    audience: CourseAudience,
    options?: { source: 'course' },
  ): Promise<StudioUnlocksView> {
    const [live, frozen, essential] = await Promise.all([
      this.gamification.listStudioUnlocksByCourse(userId, audience),
      this.unlocks.listGrants(userId, audience),
      // Course celebrations must not include silent grants, even at the next course revision.
      options?.source === 'course' ? [] : this.bandRepertoire(userId, audience),
    ])
    const blocks = new Set<string>(essential)
    for (const list of [...frozen, ...live]) for (const type of list.blocks) blocks.add(type)
    return { blocks: [...blocks] }
  }

  async execute(
    userId: string,
    audience: CourseAudience,
    accountId: string,
    actor?: LearningDeliveryActor,
  ): Promise<StudioUnlocksView> {
    // A reserva selada do Estúdio e a consulta da equipe do Pensa não trazem o SID
    // do adulto. Nesses casos a faixa fixa vale para o uso atual. A concessão
    // permanente continua exclusiva da visita com sessão própria.
    if (audience === 'adult' && this.essentials?.adult && !actor) {
      const confirmed = await this.read(userId, audience)
      if (userId !== accountId) return confirmed
      const current = studioEssentialPackage('realizador')
      return { blocks: [...new Set([...confirmed.blocks, ...(current?.blocks ?? [])])] }
    }
    const owner = { userId, accountId }
    const [live, frozen, essential] = await Promise.all([
      this.gamification.listStudioUnlocksByCourse(userId, audience),
      this.unlocks.listGrants(userId, audience),
      this.bandRepertoire(userId, audience, accountId, actor),
    ])

    const frozenByCourse = new Map(frozen.map((grant) => [grant.courseId, grant.blocks]))
    const merged = new Map<string, string[]>(frozenByCourse)
    const toFreeze: StudioBlockGrant[] = []

    for (const { courseId, blocks } of live) {
      const before = frozenByCourse.get(courseId) ?? []
      const union = [...new Set([...before, ...blocks])]
      merged.set(courseId, union)
      // Só grava o que cresceu — abrir o Estúdio não pode virar um UPDATE por visita.
      if (union.length > before.length) toFreeze.push({ courseId, blocks: union })
    }

    if (toFreeze.length > 0) {
      try {
        await this.unlocks.freezeGrants(owner, audience, toFreeze)
      } catch (error) {
        if (error instanceof ForbiddenError) throw error
        // Congelar é proteção contra uma edição FUTURA do currículo; falhar aqui não
        // pode custar a paleta de agora.
        this.logger.error('studio_unlocks.freeze_failed', {
          userId,
          courses: toFreeze.length,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }

    const blocks = new Set<string>(essential)
    for (const list of merged.values()) {
      for (const type of list) blocks.add(type)
    }
    return { blocks: [...blocks] }
  }
}
