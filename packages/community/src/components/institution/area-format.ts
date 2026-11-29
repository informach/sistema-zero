import {
  AREA_TEXTS,
  type AssignmentPhase,
  childFirstName,
  courtesyDayLabel,
  type InstitutionChildRowView,
  shortPersonName,
} from '@sistemazero/core/institutions'

/**
 * Os pedaços de frase das telas da área das instituições (lote 19, seção 12.2) que o core não
 * monta inteiros. Puro: as páginas do servidor e os componentes do navegador leem daqui. Nenhuma
 * frase usa artigo ou pronome para a criança ou o profissional.
 */

/** O nome curto ("Davi Pereira" → "Davi P."); sem dar para encurtar, o nome aparado. */
export function shortName(name: string): string {
  return shortPersonName(name) ?? name.trim()
}

/** O primeiro nome ("Theo M." → "Theo"); sem nome, o curto. */
export function firstName(name: string): string {
  return childFirstName(name) || shortName(name)
}

/** "3 de outubro" (dia civil ou instante lido em São Paulo); vazio quando não é data. */
export function dayText(value: string | null | undefined): string {
  return courtesyDayLabel(value ?? null) ?? ''
}

/** "2 aulas por semana" | "1 aula por semana" | "Sem ritmo combinado". */
export function rhythmLabel(weeklyLessons: number | null | undefined): string {
  if (!weeklyLessons || weeklyLessons < 1) return AREA_TEXTS.noRhythm
  return weeklyLessons === 1 ? '1 aula por semana' : `${weeklyLessons} aulas por semana`
}

/** "1 criança" | "2 crianças" (o número sempre escrito). */
export function countLabel(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** A coluna "Plano combinado" da coordenação: "Em andamento" | "Rascunho" | "Ainda não". */
export function planCellText(phase: AssignmentPhase | null): string {
  if (phase === null || phase === 'encerrada') return AREA_TEXTS.planNone
  return phase === 'rascunho' ? AREA_TEXTS.planDraft : AREA_TEXTS.planActive
}

/** A coluna "Profissional": "Camila L." | "Ainda sem profissional" | "Camila L., que saiu da equipe". */
export function professionalCellText(
  professional: InstitutionChildRowView['professional'],
): string {
  if (professional === null) return AREA_TEXTS.noProfessional
  const name = shortName(professional.shortName)
  return professional.active ? name : `${name}, que saiu da equipe`
}

/** O recado que a ficha mostra depois do E3 (`?recado=`), com o primeiro nome da criança. */
export function planNoticeText(code: string | undefined, childName: string): string | null {
  switch (code) {
    case 'combinado':
      return `Plano combinado. A família e ${firstName(childName)} já veem o plano.`
    case 'rascunho':
      return AREA_TEXTS.planSavedDraft
    case 'mudancas':
      return AREA_TEXTS.changesSaved
    case 'encerrado':
      return AREA_TEXTS.planEnded
    case 'descartado':
      return AREA_TEXTS.draftDiscarded
    default:
      return null
  }
}

export type PlanNoticeCode = 'combinado' | 'rascunho' | 'mudancas' | 'encerrado' | 'descartado'
