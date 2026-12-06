/**
 * Plano de conteúdo por encontro (proposta Família, Etapa 4; decisão preservada 3). Cada encontro
 * fixa a aula, a revisão da estrutura publicada e as partes que ele dá, cada uma obrigatória ou de
 * enriquecimento. Publicar a aula de novo NÃO muda o encontro: a sala segue o plano fixado, a
 * equipe vê que a aula mudou e só troca o plano por uma revisão explícita. A reposição de um
 * encontro mantém o plano (é o mesmo encontro em outra data, sem outra tentativa).
 *
 * A ordem das partes é a da publicação: quem monta a oficina escolhe o recorte e a finalidade,
 * nunca reordena nem edita o conteúdo do Sistema Zero.
 */
export const LIVE_CONTENT_PURPOSES = ['required', 'enrichment'] as const
export type LiveContentPurpose = (typeof LIVE_CONTENT_PURPOSES)[number]

export const LIVE_CONTENT_PURPOSE_LABELS: Readonly<Record<LiveContentPurpose, string>> =
  Object.freeze({ required: 'Obrigatória', enrichment: 'Enriquecimento' })

export interface LiveContentPlanPart {
  sectionId: string
  /** O título da parte quando o plano foi fixado (a vitrine mostra antes da compra). */
  title: string
  purpose: LiveContentPurpose
}

export interface LiveSessionContentPlan {
  lessonId: string
  /** A revisão de `lesson_structures` fixada; `null` = aula de parte única, sem estrutura. */
  structureRevision: string | null
  parts: LiveContentPlanPart[]
  pinnedAt: string
}

/** A escolha de quem monta a oficina, para um encontro. Ausente = todas as partes, obrigatórias. */
export interface LiveContentPlanChoice {
  sectionId: string
  purpose: LiveContentPurpose
}

/** A aula publicada, como o members a lê agora. */
export interface LivePublishedLessonParts {
  lessonId: string
  structureRevision: string | null
  sections: { id: string; title: string }[]
}

export const LIVE_CONTENT_PLAN_MAX_PARTS = 60

export function isLiveContentPurpose(value: unknown): value is LiveContentPurpose {
  return typeof value === 'string' && (LIVE_CONTENT_PURPOSES as readonly string[]).includes(value)
}

export type LiveContentPlanResult =
  | { ok: true; plan: LiveSessionContentPlan }
  | { ok: false; issue: string }

/** Fixa o plano de um encontro sobre a aula publicada agora. */
export function liveContentPlanFor(
  published: LivePublishedLessonParts,
  choice: readonly LiveContentPlanChoice[] | null | undefined,
  pinnedAt: string,
): LiveContentPlanResult {
  if (!published.sections.length)
    return { ok: false, issue: 'A aula ainda não tem partes publicadas.' }
  let parts: LiveContentPlanPart[]
  if (choice === undefined || choice === null) {
    parts = published.sections.map((section) => ({
      sectionId: section.id,
      title: section.title,
      purpose: 'required',
    }))
  } else {
    if (!Array.isArray(choice) || choice.length === 0)
      return { ok: false, issue: 'Escolha ao menos uma parte da aula para o encontro.' }
    if (choice.length > LIVE_CONTENT_PLAN_MAX_PARTS)
      return { ok: false, issue: 'O encontro tem partes demais.' }
    const chosen = new Map<string, LiveContentPurpose>()
    for (const item of choice) {
      if (!item || typeof item.sectionId !== 'string' || !isLiveContentPurpose(item.purpose))
        return { ok: false, issue: 'Escolha se cada parte é obrigatória ou de enriquecimento.' }
      if (chosen.has(item.sectionId))
        return { ok: false, issue: 'Uma parte aparece duas vezes no plano do encontro.' }
      chosen.set(item.sectionId, item.purpose)
    }
    const known = new Set(published.sections.map((section) => section.id))
    if ([...chosen.keys()].some((id) => !known.has(id)))
      return { ok: false, issue: 'Uma parte escolhida não está na aula publicada.' }
    parts = published.sections
      .filter((section) => chosen.has(section.id))
      .map((section) => ({
        sectionId: section.id,
        title: section.title,
        purpose: chosen.get(section.id)!,
      }))
  }
  if (!parts.some((part) => part.purpose === 'required'))
    return { ok: false, issue: 'O encontro precisa de ao menos uma parte obrigatória.' }
  return {
    ok: true,
    plan: {
      lessonId: published.lessonId,
      structureRevision: published.structureRevision,
      parts,
      pinnedAt,
    },
  }
}

/** As partes que o encontro dá, na ordem fixada. */
export function liveContentPlanSectionIds(plan: LiveSessionContentPlan): string[] {
  return plan.parts.map((part) => part.sectionId)
}

/** A aula foi publicada de novo depois do plano (ou saiu do ar): a equipe precisa revisar. */
export function liveContentPlanStale(
  plan: LiveSessionContentPlan,
  current: Pick<LivePublishedLessonParts, 'structureRevision'> | null,
): boolean {
  return !current || current.structureRevision !== plan.structureRevision
}
