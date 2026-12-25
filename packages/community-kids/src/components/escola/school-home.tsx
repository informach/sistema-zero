import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import type { SchoolClassRooms } from '@sistemazero/core/multiplayer/school-rooms'
import { Gamepad2, MessageCircle, Users } from 'lucide-react'
import Link from 'next/link'
import { schoolActivityMeta, schoolActivityTitle } from '@/lib/school-tablet'

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 shadow-sm'

/**
 * Lote K (K2): o Início no tablet da escola. A saudação, o cartão "Da escola" no topo (a atividade
 * mais nova que o aluno recebeu), os recados novos da professora e o mural da escola. Sem o que o
 * tablet não lê (os cursos e o avatar do aluno ficam em casa).
 */
export function SchoolHome({
  nickname,
  activities,
  classRooms = null,
}: {
  nickname: string
  /** `null` quando a leitura não veio. */
  activities: SchoolStudentActivityView[] | null
  /**
   * Multiplayer na escola: as salas de jogo da turma. O cartão "Salas da turma" só aparece com o
   * combinado da turma ligado (`enabled`); sem a leitura, também não.
   */
  classRooms?: SchoolClassRooms | null
}) {
  const first = activities?.[0] ?? null
  const unread = (activities ?? []).filter((activity) => activity.unreadMessages > 0)
  const subtitle =
    activities === null
      ? 'As atividades da escola não carregaram agora.'
      : first
        ? `${first.teacherName ? `A professora ${first.teacherName}` : 'A sua professora'} deixou uma atividade para você.`
        : 'Nenhuma atividade da escola para fazer agora.'
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">{`Oi, ${nickname}!`}</h1>
        <p className="text-muted-foreground text-xl">{subtitle}</p>
      </div>
      {first ? (
        <Link
          href={`/escola/atividades/${first.id}`}
          prefetch={false}
          className={`${CARD} border-(--band-menta) border-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="self-start rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
              {first.teacherName ? `Da escola · Professora ${first.teacherName}` : 'Da escola'}
            </span>
            <h2 className="sz-display text-2xl sm:text-3xl">
              {schoolActivityTitle(first.content)}
            </h2>
            <p className="text-muted-foreground">{schoolActivityMeta(first)}</p>
          </div>
          <span className="kids-marca inline-flex min-h-14 items-center justify-center rounded-2xl px-6 font-bold text-lg">
            Continuar
          </span>
        </Link>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {unread.length ? (
          <div className={`${CARD} sm:flex-row sm:items-center`}>
            <span
              aria-hidden
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-(--band-menta)"
            >
              <MessageCircle className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                {unread[0]?.teacherName
                  ? `A professora ${unread[0].teacherName} respondeu`
                  : 'A sua professora respondeu'}
              </p>
              <p className="text-muted-foreground text-sm">
                {unread.length === 1
                  ? `Recado novo em ${activityLearnerTitle(unread[0]?.content.title ?? '')}.`
                  : `Recados novos em ${unread.length} atividades.`}
              </p>
            </div>
            <Link
              href={`/escola/recados?atividade=${unread[0]?.id}`}
              prefetch={false}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-border px-5 font-bold"
            >
              Ler recado
            </Link>
          </div>
        ) : null}
        {classRooms?.enabled === true ? (
          <Link href="/escola/salas" prefetch={false} className={CARD} data-salas-da-turma="">
            <span className="flex items-center gap-2 font-bold text-muted-foreground text-sm uppercase">
              <Gamepad2 className="size-4" aria-hidden />
              Salas da turma
            </span>
            <p className="font-bold text-lg">Jogar com a turma</p>
            <p className="text-muted-foreground text-sm">
              {classRooms.rooms.length === 0
                ? 'Nenhum colega abriu uma sala agora.'
                : classRooms.rooms.length === 1
                  ? '1 sala aberta agora. Peça para entrar.'
                  : `${classRooms.rooms.length} salas abertas agora. Peça para entrar.`}
            </p>
          </Link>
        ) : null}
        <Link href="/escola/mural" prefetch={false} className={CARD}>
          <span className="flex items-center gap-2 font-bold text-muted-foreground text-sm uppercase">
            <Users className="size-4" aria-hidden />
            Mural da escola
          </span>
          <p className="font-bold text-lg">Os jogos da sua escola</p>
          <p className="text-muted-foreground text-sm">
            Aparecem aqui depois que a professora aprova.
          </p>
        </Link>
      </div>
    </>
  )
}
