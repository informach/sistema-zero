import {
  INSTITUTION_GRADE_LABELS,
  type InstitutionGrade,
  type InstitutionPersonView,
  isHighSchoolGrade,
  type SchoolClassView,
  schoolClassZappyRule,
} from '@sistemazero/core/institutions'

/**
 * As regras da tela das turmas (G7). Puro: a dica do Zappy de cada ano escolar, quem pode dar aula
 * e as contas do cabeçalho.
 */

/** A dica do Zappy no formulário da turma (a regra vale em qualquer aparelho, também em casa). */
export function zappyTip(grade: InstitutionGrade): string {
  const label = INSTITUTION_GRADE_LABELS[grade]
  if (isHighSchoolGrade(grade))
    return 'No ensino médio, a escola escolhe a regra da conversa com o Zappy de cada turma. A regra vale em qualquer aparelho, também em casa.'
  if (schoolClassZappyRule(grade, null) === 'desligado')
    return `No ${label}, a conversa com o Zappy fica desligada, em qualquer aparelho, também em casa.`
  return `No ${label}, a conversa com o Zappy fica desligada e só funciona quando o professor liga durante a aula. A regra vale em qualquer aparelho, também em casa.`
}

export interface TeacherOption {
  userId: string
  name: string
  role: 'professor' | 'coordenacao'
}

/** Quem pode dar aula numa turma: professor e coordenação com o convite aceito. */
export function teacherOptions(people: readonly InstitutionPersonView[]): TeacherOption[] {
  return people
    .filter(
      (p): p is InstitutionPersonView & { userId: string } =>
        p.status === 'active' &&
        p.userId !== null &&
        (p.role === 'professor' || p.role === 'coordenacao'),
    )
    .map((p) => ({
      userId: p.userId,
      name: p.name ?? p.email,
      role: p.role as 'professor' | 'coordenacao',
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

/** "Professora", "Professor" ou "Professores" não dá para saber; a linha diz "Quem dá aula". */
export function teachersOf(klass: SchoolClassView): string[] {
  return klass.teachers.filter((t) => t.active).map((t) => t.name ?? 'Sem nome')
}

/** "4 turmas · 88 alunos". */
export function classesSummary(classes: readonly SchoolClassView[]): {
  classes: number
  students: number
} {
  const active = classes.filter((c) => c.status === 'ativa')
  return { classes: active.length, students: active.reduce((sum, c) => sum + c.students, 0) }
}
