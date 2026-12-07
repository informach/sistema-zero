import {
  AGE_BAND_DEFINITIONS,
  type AgeBand,
  ageBandForBirthDate,
  ageInFullYears,
  type LearnerAgeBandView,
  nextAgeBandChangeOn,
} from '@sistemazero/core/age-bands'

/** O nome da faixa como as telas mostram (o padrão do core). */
export function bandLabel(band: AgeBand): string {
  return AGE_BAND_DEFINITIONS[band].defaultName
}

/** A cor da faixa (fundo escuro com texto branco). */
export function bandColor(band: AgeBand): string {
  return AGE_BAND_DEFINITIONS[band].defaultColor
}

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
 * o responsável já tem, e só quando a faixa é a da idade: a da turma muda com a turma.
 */
export function childBandLine(
  view: LearnerAgeBandView,
  birthDate: string | null,
  today: string,
): string | null {
  if (view.band === null) return null
  const own = `Faixa ${bandLabel(view.band)} (${AGE_BAND_DEFINITIONS[view.band].ageLabel})`
  if (bandFromClass(view)) return `${own}, pela turma da escola.`
  const changeOn = birthDate ? nextAgeBandChangeOn(birthDate, today) : null
  const next = changeOn && birthDate ? ageBandForBirthDate(birthDate, changeOn) : null
  const age = changeOn && birthDate ? ageInFullYears(birthDate, changeOn) : null
  if (!changeOn || !next || next === view.band || age === null) return `${own}.`
  return `${own}. Passa para a faixa ${bandLabel(next)} em ${dateBr(changeOn)}, quando faz ${age} anos.`
}
