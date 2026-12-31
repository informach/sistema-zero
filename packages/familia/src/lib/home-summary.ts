import { greetingFor } from '@/lib/course-levels'
import type { Read } from '@/lib/home-data'

/**
 * O cabeçalho do Início (Mesa da família, lote 2), puro: o sobretítulo com a data, a saudação e a
 * frase-resumo. Os nomes e os números vêm da conta. A leitura que falhou nunca vira "nada": a frase
 * das decisões só aparece com a leitura delas, e a da semana só com a leitura da criança.
 */

const ZONA = 'America/Sao_Paulo'

/** Os números por extenso no feminino (decisão), de um a dez. */
const DECISOES = ['Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez']

/** "Três decisões esperam por você." / "Uma decisão espera por você." / sem nenhuma, o "nada". */
export function decisoesFrase(count: number): string {
  if (count <= 0) return 'Acompanhe as descobertas da sua família.'
  if (count === 1) return 'Uma decisão espera por você.'
  return `${DECISOES[count - 1] ?? count} decisões esperam por você.`
}

/** "Theo", "Theo e Sofia", "Theo, Sofia e Lia". */
export function juntarNomes(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

/** O que a frase precisa de cada criança: o resumo da semana e o tempo de uso. */
export interface ResumoCrianca {
  name: string
  stats: Read<{ week: { lessonsCompleted: number } }>
  usage: Read<{ activeDays: number }>
}

/** Estudou nesta semana: aula concluída ou um dia com uso. Sem a leitura, não se afirma nada. */
function estudou(child: ResumoCrianca): boolean {
  if (child.stats.state !== 'ok') return false
  return (
    child.stats.value.week.lessonsCompleted > 0 ||
    (child.usage.state === 'ok' && child.usage.value.activeDays > 0)
  )
}

/** "Theo usou o Kids em 4 dias nesta semana." / "Theo e Sofia usaram o Kids nesta semana." / `null`. */
export function semanaFrase(children: readonly ResumoCrianca[]): string | null {
  const studied = children.filter(estudou)
  const only = studied.length === 1 ? studied[0] : undefined
  if (only) {
    const days = only.usage.state === 'ok' ? only.usage.value.activeDays : 0
    return days > 0
      ? `${only.name} usou o Kids em ${days} ${days === 1 ? 'dia' : 'dias'} nesta semana.`
      : `${only.name} usou o Kids nesta semana.`
  }
  return studied.length > 1
    ? `${juntarNomes(studied.map((child) => child.name))} usaram o Kids nesta semana.`
    : null
}

/** "A semana de Sofia não carregou, tente de novo daqui a pouco." / `null` sem falha. */
export function falhaFrase(children: readonly ResumoCrianca[]): string | null {
  const failed = children.filter((child) => child.stats.state !== 'ok').map((child) => child.name)
  if (!failed.length) return null
  return failed.length === 1
    ? `A semana de ${failed[0]} não carregou, tente de novo daqui a pouco.`
    : `As semanas de ${juntarNomes(failed)} não carregaram, tente de novo daqui a pouco.`
}

/** A linha de quem não tem criança: o curso em andamento. */
export function cursoFrase(course: {
  hasNextLesson: boolean
  courseCount: number
  incomplete?: boolean
}): string {
  if (course.incomplete && !course.courseCount)
    return 'Não foi possível consultar todos os seus cursos.'
  if (course.hasNextLesson) return 'Seu curso continua de onde você parou.'
  if (course.courseCount === 1) return 'Seu curso está disponível para você estudar no seu ritmo.'
  return course.courseCount > 0
    ? 'Escolha um dos seus cursos para começar.'
    : 'Encontre cursos para estudar no seu ritmo em Aprender.'
}

/**
 * A frase-resumo do cabeçalho. Com criança: as decisões (`null` = a leitura falhou, a frase sai),
 * quem estudou e quem não carregou. Sem criança: a linha do curso.
 */
export function homeSummary(input: {
  decisions: number | null
  children: readonly ResumoCrianca[]
  course: { hasNextLesson: boolean; courseCount: number }
}): string {
  if (!input.children.length) return cursoFrase(input.course)
  return [
    input.decisions === null ? null : decisoesFrase(input.decisions),
    semanaFrase(input.children),
    falhaFrase(input.children),
  ]
    .filter((part): part is string => Boolean(part))
    .join(' ')
}

/** "Boa tarde, Mariana" (hora de São Paulo); sem apelido, só "Boa tarde". */
export function saudacao(now: Date, apelido: string | null | undefined): string {
  const name = apelido?.trim()
  return `${greetingFor(now)}${name ? `, ${name}` : ''}`
}

/** "Terça, 15 de dezembro": o dia de São Paulo, sem o "-feira". */
export function dataDoDia(now: Date): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: ZONA,
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''
  const weekday = part('weekday').replace(/-feira$/, '')
  return `${weekday.charAt(0).toLocaleUpperCase('pt-BR')}${weekday.slice(1)}, ${part('day')} de ${part('month')}`
}

/** "Que bom te ver, Mariana" (o Início da família que só tem o acesso da escola). */
export function queBomTeVer(apelido: string | null | undefined): string {
  const name = apelido?.trim()
  return `Que bom te ver${name ? `, ${name}` : ''}`
}
