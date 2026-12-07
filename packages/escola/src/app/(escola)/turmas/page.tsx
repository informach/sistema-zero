import { MinhasTurmasView } from '@/components/screens/minhas-turmas-screen'
import { TurmasView } from '@/components/screens/turmas-screen'
import { formatWeekdayDay } from '@/lib/escola-format'
import { teacherOptions } from '@/lib/school-classes'
import {
  formationFocus,
  openActivityByClass,
  progressSummary,
  teacherAttention,
} from '@/lib/teaching'
import { readBandCatalog } from '@/server/band-catalog'
import { readOpenLessons } from '@/server/course-reads'
import { readSchoolUnit, requireEscolaSection } from '@/server/escola'
import {
  currentYear,
  readActivities,
  readClasses,
  readMyClasses,
  readPeople,
  readResults,
  readTeacherAttention,
  readWallAttention,
  readYears,
} from '@/server/school-reads'
import { readFormation, readLessonCards } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Turmas' }

/**
 * G7 Turmas para a gestão e a coordenação. O professor vê "Minhas turmas" (P1, A3): as turmas dele
 * (`class_teachers`), a atividade aberta de cada uma com o andamento, o que pede a atenção, a aula
 * de curso que vale fazer antes e a formação. "Pede sua atenção" vem contado no serviço das escolas
 * (revisão da A3): todas as abertas das turmas da pessoa e as encerradas com recado sem ler. C4: e os
 * jogos esperando o mural das turmas dela ("Olhar" leva à aba "Mural da turma").
 */
export default async function TurmasPage() {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  const id = access.link.institutionId
  if (access.link.role === 'professor') {
    const [mine, opens, formation, unit, attention, wall] = await Promise.all([
      readMyClasses(id),
      readActivities(id, 'abertas'),
      readFormation(),
      readSchoolUnit(id),
      readTeacherAttention(id),
      readWallAttention(id),
    ])
    const byClass = openActivityByClass(opens.ok ? opens.data.items : [])
    const items = mine.ok
      ? await Promise.all(
          mine.data.classes.map(async (klass) => {
            const activity = byClass.get(klass.id) ?? null
            const results = activity ? await readResults(id, activity.id) : null
            return { klass, activity, results: results?.ok ? results.data : null }
          }),
        )
      : null
    // A aula de curso em andamento que a pessoa ainda não fez com a própria conta.
    const lessonIds = (items ?? []).flatMap((item) =>
      item.activity?.content.kind === 'jornada_aula' ? [item.activity.content.id] : [],
    )
    const cards = await readLessonCards(lessonIds)
    const pending = cards.ok ? cards.data.lessons.find((card) => card.completedAt === null) : null
    // Revisão da A4: "Fazer a aula N" só leva à aula que abre para a conta (a anterior feita ou o
    // curso sem trava); senão, o botão leva ao curso.
    const open = pending ? await readOpenLessons([pending.courseSlug]) : []
    return (
      <MinhasTurmasView
        data={{
          today: formatWeekdayDay(new Date()),
          personName: access.user.firstName,
          schoolName: unit?.institution.name ?? null,
          cards:
            items?.map((item) => ({
              klass: item.klass,
              activity: item.activity,
              summary: item.results ? progressSummary(item.results) : null,
            })) ?? null,
          attention: attention.ok ? teacherAttention(attention.data) : null,
          attentionPartial: attention.ok && attention.data.progressUnavailable,
          wall: wall.ok ? wall.data : null,
          before: pending
            ? {
                lessonId: pending.lessonId,
                courseSlug: pending.courseSlug,
                number: pending.number,
                courseTitle: pending.courseTitle,
                minutes: pending.minutes,
                open: open.includes(pending.lessonId),
              }
            : null,
          formation: formation.ok ? formationFocus(formation.data.courses) : null,
        }}
      />
    )
  }
  const [years, people, bandCatalog] = await Promise.all([
    readYears(id),
    readPeople(id),
    readBandCatalog(),
  ])
  const year = years.ok ? currentYear(years.data.years) : null
  const classes = year ? await readClasses(id, year.id) : null
  return (
    <TurmasView
      data={{
        now: new Date().toISOString(),
        year,
        yearsRead: years.ok,
        classes: classes?.ok ? classes.data.classes : year ? null : [],
        teachers: people.ok ? teacherOptions(people.data.people) : null,
        bandCatalog,
      }}
    />
  )
}
