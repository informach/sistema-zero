import { notFound } from 'next/navigation'
import { ErrorCard, PageHead } from '@/components/escola-ui'
import { TurmaView } from '@/components/screens/turma-screen'
import { openActivityByClass } from '@/lib/teaching'
import { readBandCatalog } from '@/server/band-catalog'
import { readSchoolUnit, requireEscolaSection } from '@/server/escola'
import {
  readActivities,
  readClassGameRooms,
  readClassRanking,
  readClassStudents,
  readResults,
  readWallReview,
} from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClass } from '@/server/teaching-classes'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'A turma' }

/**
 * P2 A turma (A3). O professor só abre as turmas dele (a de outra pessoa é como não existir); a
 * gestão e a coordenação abrem qualquer turma da escola (G7 leva até aqui). C4: o mural da turma é
 * lido em toda aba (o número de "Mural da turma · N"); a aba `?parte=mural` mostra a lista.
 */
export default async function TurmaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ parte?: string | string[] }>
}) {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  const [{ id: raw }, query] = await Promise.all([params, searchParams])
  if (!isUuid(raw)) notFound()
  const classId = raw.toLowerCase()
  const institutionId = access.link.institutionId
  const klass = await readTeachingClass(access.link, classId)
  if (!klass.ok) {
    if (klass.status === 404) notFound()
    return (
      <>
        <PageHead crumb={{ href: '/turmas', label: 'Turmas' }} title="A turma" />
        <ErrorCard title="A turma não carregou agora." />
      </>
    )
  }
  const tab =
    query.parte === 'alunos'
      ? 'alunos'
      : query.parte === 'mural'
        ? 'mural'
        : query.parte === 'combinados'
          ? 'combinados'
          : query.parte === 'salas'
            ? 'salas'
            : 'atividades'
  const [opens, drafts, ended, unit, students, wall, ranking, bandCatalog, gameRooms] =
    await Promise.all([
      readActivities(institutionId, 'abertas', classId),
      readActivities(institutionId, 'rascunhos', classId),
      readActivities(institutionId, 'encerradas', classId, 20),
      readSchoolUnit(institutionId),
      tab === 'alunos' ? readClassStudents(institutionId, classId) : null,
      readWallReview(institutionId, classId),
      // Trilhas por faixa (U3): o ranking do mês, só na aba Combinados (desligado, `{enabled: false}`).
      tab === 'combinados' && klass.data.rankingEnabled
        ? readClassRanking(institutionId, classId)
        : null,
      readBandCatalog(),
      // Multiplayer na escola: o combinado e as salas abertas (o número da aba "Salas de jogo").
      // A gestão recebe 403 (ela vê só a Visão da unidade): sem a aba nem o combinado.
      readClassGameRooms(institutionId, classId),
    ])
  const activity = opens.ok ? (openActivityByClass(opens.data.items).get(classId) ?? null) : null
  const results = activity ? await readResults(institutionId, activity.id) : null
  return (
    <TurmaView
      data={{
        klass: klass.data,
        schoolName: unit?.institution.name ?? null,
        tab,
        open: activity ? { activity, results: results?.ok ? results.data : null } : null,
        drafts: drafts.ok ? drafts.data.items : null,
        ended: ended.ok ? ended.data.items : null,
        students: students?.ok ? students.data.students : null,
        wall: wall.ok ? wall.data : null,
        ranking: ranking === null ? { enabled: false } : ranking.ok ? ranking.data : null,
        bandCatalog,
        ...(gameRooms.ok
          ? { gameRooms: gameRooms.data }
          : gameRooms.status === 403
            ? {}
            : { gameRooms: null }),
      }}
    />
  )
}
