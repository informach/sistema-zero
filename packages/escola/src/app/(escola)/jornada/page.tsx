import { JornadaView } from '@/components/screens/jornada-screen'
import { lessonUse } from '@/lib/teaching'
import { requireEscolaSection } from '@/server/escola'
import { readActivities } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readJourney, readLessonCards } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Jornada' }

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : null)

/**
 * P4 Jornada (A3): o mapa real do currículo publicado, posto por posto (`?posto=`), a aula escolhida
 * (`?aula=`) no cartão ao lado, a Jornada do professor (as conclusões da própria conta) e
 * "Atribuir", que leva ao P5 com a aula. Vindo de uma turma (`?turma=`, revisão da A3), a turma segue
 * nos links até o P5, que a escolhe se ela for de quem atribui.
 */
export default async function JornadaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const access = await requireEscolaSection('jornada')
  if (!access) return null
  const query = await searchParams
  const institutionId = access.link.institutionId
  const level = one(query.posto)
  const asked = one(query.aula)
  const classId = one(query.turma)
  const [journey, opens, ended] = await Promise.all([
    readJourney(level && /^[a-z]{1,40}$/.test(level) ? level : undefined),
    readActivities(institutionId, 'abertas'),
    readActivities(institutionId, 'encerradas'),
  ])
  const first = journey.ok
    ? journey.data.stage?.courses.flatMap((course) => course.lessons)[0]?.lessonId
    : undefined
  const lessonId = asked && isUuid(asked) ? asked.toLowerCase() : first
  const cards = lessonId ? await readLessonCards([lessonId]) : null
  const use = lessonUse([
    ...(opens.ok ? opens.data.items : []),
    ...(ended.ok ? ended.data.items : []),
  ])
  return (
    <JornadaView
      data={{
        journey: journey.ok ? journey.data : null,
        lesson: cards?.ok ? (cards.data.lessons[0] ?? null) : null,
        use: Object.fromEntries(use),
        classId: classId && isUuid(classId) ? classId.toLowerCase() : null,
      }}
    />
  )
}
