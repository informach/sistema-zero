import { Botao, Recado } from '@sistemazero/member-shell/components/kids'
import { ListChecks } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { SchoolLessonPlayer } from '@/components/escola/school-lesson-player'
import { SCHOOL_LESSON_LOCKED_TEXT } from '@/lib/school-tablet'
import {
  readSchoolActivities,
  readSchoolClassRooms,
  readSchoolPlayer,
  readSchoolSession,
} from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * C2 (Sistema Zero Escola): a aula da Jornada no tablet com o player comum, pela vaga da escola da
 * sessão do crachá. A aula abre só pela atividade que o aluno recebeu (`?atividade=`): o curso vem
 * do id da atividade, e o Members confere a vaga e a regra real de cada parte. Revisão: a aula
 * trancada pela sequência (a professora não mandou esta aula) tem o texto próprio. Multiplayer na
 * escola: com o combinado da turma ligado, o Estúdio da aula ganha a aba "Jogar com a turma" (o
 * nome da turma vem da mesma leitura do cartão "Salas da turma"; o servidor decide de novo).
 */
export default async function SchoolLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>
  searchParams: Promise<{ atividade?: string }>
}) {
  const [{ lessonId }, { atividade }] = await Promise.all([params, searchParams])
  const lesson = z.string().uuid().safeParse(lessonId)
  if (!lesson.success) notFound()
  const [session, activities] = await Promise.all([readSchoolSession(), readSchoolActivities()])
  if (!session) notFound()
  const activity = (activities ?? []).find(
    (item) =>
      item.id === atividade?.toLowerCase() &&
      item.content.kind === 'jornada_aula' &&
      item.content.id === lesson.data.toLowerCase(),
  )
  if (!activity)
    return (
      <Recado
        daPagina="verde"
        titulo="Abra a aula pela atividade"
        ouvir={null}
        acoes={
          <Botao
            como={Link}
            papel="seguir"
            icone={ListChecks}
            href="/escola/atividades"
            prefetch={false}
          >
            Ver as atividades
          </Botao>
        }
      >
        No tablet da escola, a aula abre pela atividade que a professora mandou.
      </Recado>
    )
  const [read, classRooms] = await Promise.all([
    readSchoolPlayer(activity.content.parentId, lesson.data.toLowerCase()),
    readSchoolClassRooms(),
  ])
  if (read.state === 'missing') notFound()
  if (read.state !== 'ready')
    return (
      <Recado
        daPagina="verde"
        titulo={
          read.state === 'refused' || read.state === 'locked'
            ? 'Esta aula ainda não abriu para você'
            : 'A aula não abriu agora'
        }
        ouvir={null}
      >
        {read.state === 'refused'
          ? 'Ela ainda não está liberada na sua escola. Chame a professora.'
          : read.state === 'locked'
            ? SCHOOL_LESSON_LOCKED_TEXT
            : 'Tente de novo daqui a pouco ou chame a professora.'}
      </Recado>
    )
  return (
    <SchoolLessonPlayer
      key={`${session.sessionId}:${read.lesson.id}`}
      course={read.course}
      lesson={read.lesson}
      activityId={activity.id}
      sessionId={session.sessionId}
      classroom={classRooms?.enabled === true ? { className: classRooms.className } : null}
    />
  )
}
