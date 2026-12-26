import { isParentsCourse } from '@sistemazero/core/course/learner'
import { extraProfilesOf, type FulfillmentSpec } from '../../domain/entitlement/fulfillment'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LiveBenefitsPort } from '../../domain/ports/live-benefits.port'

export interface ProfileAllowance {
  /** Teto de perfis (estilo Netflix) que a CONTA pode criar na plataforma kids. */
  maxProfiles: number
}

export interface GetProfileAllowanceOptions {
  /**
   * Teto aplicado quando a conta TEM matrícula ativa mas nenhuma define
   * `maxProfiles` (compradores legados, anteriores ao campo). Protege a janela de
   * rollout até o admin preencher o campo no produto kids.
   */
  defaultMaxProfiles: number
}

/**
 * Resolve quantos PERFIS de criança a conta do responsável pode criar (consumido
 * S2S pelo `auth` ao criar um perfil — a fonte da verdade do teto é a matrícula).
 *
 * Um limite explícito prevalece. Sem ele, compras só para adultos, inclusive cursos
 * da Escola de Pais cadastrados em Kids, não liberam o teto histórico infantil.
 * O limite legado é para as demais matrículas sem vagas declaradas. Vagas de
 * oficina e perfis extras continuam independentes.
 *
 * PERFIL EXTRA (29/11/2026, Famílias e Escolas, lote 13; regra 5): a matrícula com
 * `snapshot.fulfillment.extraProfiles` SOMA esse número ao teto, uma vez por matrícula ativa (cada
 * assinatura do perfil extra é uma matrícula), por cima do resultado da régua acima. Ela fica FORA
 * da régua acima: não conta como "tem matrícula" (não dispara o teto do legado) nem entra no maior.
 * Assim o plano de 2 com um perfil extra dá 3, com dois dá 4; só o perfil extra, sem plano, dá 1.
 */
export class GetProfileAllowanceService {
  constructor(
    private readonly entitlements: EntitlementRepository,
    private readonly clock: () => Date,
    private readonly opts: GetProfileAllowanceOptions,
    private readonly live?: Pick<LiveBenefitsPort, 'maxProfiles'>,
    private readonly courses?: Pick<CourseRepository, 'findCoursesBySlugs'>,
  ) {}

  async execute(accountId: string): Promise<ProfileAllowance> {
    const now = this.clock()
    const [all, liveProfiles] = await Promise.all([
      this.entitlements.listActiveByUser(accountId, now),
      this.live?.maxProfiles(accountId, now) ?? 0,
    ])
    // O perfil extra SOMA por cima de tudo; o resto segue a régua de sempre, sem ele.
    let extra = 0
    const active = all.filter((e) => {
      const add = extraProfilesOf(e.snapshot.fulfillment)
      extra += add
      return add === 0
    })
    return { maxProfiles: (await this.baseAllowance(active, liveProfiles)) + extra }
  }

  /** A régua de antes do lote 13: o MAIOR teto entre as matrículas, as vagas e o legado. */
  private async baseAllowance(
    active: readonly {
      accessType: string
      courseRef: string | null
      snapshot: { fulfillment: FulfillmentSpec | null }
    }[],
    liveProfiles: number,
  ): Promise<number> {
    if (active.length === 0) return liveProfiles
    let max = 0
    for (const e of active) {
      const m = e.snapshot.fulfillment?.maxProfiles
      if (typeof m === 'number' && m > max) max = m
    }
    if (max > 0) return Math.max(liveProfiles, max)
    if (await this.onlyAdultCourses(active)) return liveProfiles
    return Math.max(liveProfiles, this.opts.defaultMaxProfiles)
  }

  /** Busca única, inclusive cursos fora da vitrine. Deixar a falha de leitura subir
   * para que a API não confirme uma vaga que não conseguiu verificar. */
  private async onlyAdultCourses(
    active: readonly { accessType: string; courseRef: string | null }[],
  ): Promise<boolean> {
    if (!this.courses) return false
    const slugs = new Set<string>()
    for (const entry of active) {
      if (entry.accessType !== 'course' || !entry.courseRef) return false
      slugs.add(entry.courseRef)
    }
    const courses = await this.courses.findCoursesBySlugs([...slugs])
    const adult = new Set(
      courses
        .filter((course) => course.audience === 'adult' || isParentsCourse(course))
        .map((course) => course.slug),
    )
    return [...slugs].every((slug) => adult.has(slug))
  }
}
