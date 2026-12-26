import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import type { SchoolClassRooms } from '@sistemazero/core/multiplayer/school-rooms'
import {
  Botao,
  Cabecalho,
  Destaque,
  Grade,
  Lembrete,
  Porta,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { Gamepad2, Mail, Play, Users } from 'lucide-react'
import Link from 'next/link'
import { schoolActivityMeta, schoolActivityTitle } from '@/lib/school-tablet'

/**
 * Lote K (K2): o Início no tablet da escola. A saudação, a atividade mais nova que o aluno recebeu no
 * destaque, os recados novos da professora e o mural da escola. Sem o que o tablet não lê (os cursos
 * e o avatar do aluno ficam em casa).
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
  const respondida = unread[0]
  const subtitle =
    activities === null
      ? 'As atividades da escola não carregaram agora.'
      : first
        ? `${first.teacherName ? `A professora ${first.teacherName}` : 'A sua professora'} deixou uma atividade para você.`
        : 'Nenhuma atividade da escola para fazer agora.'
  return (
    <>
      <Cabecalho titulo={`Oi, ${nickname}!`} frase={subtitle} ouvir={null} />
      {first ? (
        <Destaque
          id="k2-atividade"
          cor="verde"
          ouvir={null}
          placas={
            <Selo>
              {first.teacherName ? `Da escola · Professora ${first.teacherName}` : 'Da escola'}
            </Selo>
          }
          titulo={schoolActivityTitle(first.content)}
          acoes={
            <Botao
              como={Link}
              papel="seguir"
              icone={Play}
              grande
              href={`/escola/atividades/${first.id}`}
              prefetch={false}
            >
              Continuar
              <span className="sr-only">{` ${schoolActivityTitle(first.content)}`}</span>
            </Botao>
          }
        >
          <p>{schoolActivityMeta(first)}</p>
        </Destaque>
      ) : null}
      {respondida ? (
        <Lembrete
          icone={Mail}
          acoes={
            <Botao
              como={Link}
              papel="outro"
              href={`/escola/recados?atividade=${respondida.id}`}
              prefetch={false}
            >
              Ler recado
            </Botao>
          }
        >
          <b className="kz-nome block">
            {respondida.teacherName
              ? `A professora ${respondida.teacherName} respondeu`
              : 'A sua professora respondeu'}
          </b>
          {unread.length === 1
            ? `Recado novo em ${activityLearnerTitle(respondida.content.title)}.`
            : `Recados novos em ${unread.length} atividades.`}
        </Lembrete>
      ) : null}
      <Grade colunas={classRooms?.enabled === true ? 2 : 1} noTablet={1}>
        {classRooms?.enabled === true ? (
          <li>
            <Porta
              como={Link}
              href="/escola/salas"
              prefetch={false}
              data-salas-da-turma=""
              icone={Gamepad2}
              cor="roxo"
              nome="Salas da turma"
              frase={
                classRooms.rooms.length === 0
                  ? 'Nenhum colega abriu uma sala agora.'
                  : classRooms.rooms.length === 1
                    ? '1 sala aberta agora. Peça para entrar.'
                    : `${classRooms.rooms.length} salas abertas agora. Peça para entrar.`
              }
            />
          </li>
        ) : null}
        <li>
          <Porta
            como={Link}
            href="/escola/mural"
            prefetch={false}
            icone={Users}
            cor="rosa"
            nome="Mural da escola"
            frase="Os jogos da sua escola aparecem aqui depois que a professora aprova."
          />
        </li>
      </Grade>
    </>
  )
}
