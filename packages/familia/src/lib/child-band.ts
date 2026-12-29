import { birthdayForAge, type LearnerAgeBandView, nextAgeBand } from '@sistemazero/core/age-bands'
import { type BandNames, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'

/** "da turma" quando a faixa vem da turma da escola (ou do piso depois dela). */
export function bandFromClass(view: LearnerAgeBandView): boolean {
  return view.source === 'class' || view.source === 'class-floor'
}

const dateBr = (day: string) => {
  const [year, month, date] = day.split('-')
  return `${date}/${month}/${year}`
}

/**
 * A frase da faixa na página do filho (prancha Fam-Progresso): "Faixa Explorador (7 e 8 anos). Passa
 * para a faixa Construtor em 14/05/2027, quando faz 9 anos." A data só sai da data de nascimento que
 * o responsável já tem, e só quando a faixa é a da idade: a da turma muda com a turma. A próxima é a
 * seguinte à faixa mostrada (nunca pula uma), e a data que já passou (o retrato ainda não virou) não
 * aparece.
 */
export function childBandLine(
  view: LearnerAgeBandView,
  birthDate: string | null,
  today: string,
  names: BandNames = DEFAULT_BAND_NAMES,
): string | null {
  if (view.band === null) return null
  const own = `Faixa ${names.label(view.band)} (${names.ageLabel(view.band)})`
  if (bandFromClass(view)) return `${own}, pela turma da escola.`
  const next = nextAgeBand(view.band)
  if (!birthDate || !next) return `${own}.`
  const age = names.minAge(next)
  const changeOn = birthdayForAge(birthDate, age)
  if (changeOn <= today) return `${own}.`
  return `${own}. Passa para a faixa ${names.label(next)} em ${dateBr(changeOn)}, quando faz ${age} anos.`
}

/**
 * Sem faixa (revisão do U2): só diz que falta a data de nascimento quando a faixa foi lida agora
 * (`stale: false`); se as fontes não responderam, diz isso. Pedir para informar a data só a quem
 * pode editar o perfil.
 */
export function childBandMissingLine(
  name: string,
  view: LearnerAgeBandView,
  options: { canEditDetails: boolean },
): string {
  if (view.stale) return `Não deu para ler a faixa de ${name} agora. Tente de novo daqui a pouco.`
  return options.canEditDetails
    ? `Sem a data de nascimento, ${name} vê só as trilhas livres. Informe a data em Perfil para as trilhas da faixa aparecerem.`
    : `Sem a data de nascimento no perfil, ${name} vê só as trilhas livres. Quem cuida do perfil pode informar a data.`
}
