import type {
  SchoolActivityDetailView,
  SchoolActivityResultRowView,
  SchoolActivityStudentView,
  SchoolThreadView,
} from '@sistemazero/core/institutions'
import { PedagogicalObservations } from '@sistemazero/ui/pedagogical-observations'
import { firstName, formatShortDay, formatWhen } from '@/lib/escola-format'
import { conversationOrder, isHelpCall, progressTone, teacherActivityTitle } from '@/lib/teaching'
import { Chip, Line, PageHead, ProgressBar, Tip } from '../escola-ui'
import { MarkThreadRead, MessageForm } from './trabalho-actions'

/**
 * P8 Trabalho do aluno: o que o aluno fez nesta atividade (a situação e os objetivos da aula), a
 * instrução que ele vê e a conversa da atividade com ele (os recados da professora e do aluno; a
 * família lê no Família). O "Chamar a professora" do lote K entra nesta mesma conversa, marcado.
 */
export interface TrabalhoData {
  now: string
  activity: SchoolActivityDetailView
  recipient: SchoolActivityStudentView
  /** A linha do resultado deste aluno (`null` quando o resultado não carregou). */
  row: SchoolActivityResultRowView | null
  /** A conversa (`null` quando não carregou). */
  thread: SchoolThreadView | null
  /**
   * Abrir a conversa marca os recados do aluno como lidos só para quem dá aula (o vínculo
   * `professor`). A gestão e a coordenação leem sem marcar (revisão da A3).
   */
  markRead: boolean
}

export function TrabalhoView({ data }: { data: TrabalhoData }) {
  const { activity, recipient, row, thread } = data
  const now = new Date(data.now)
  const student = firstName(recipient.name) || recipient.name
  const messages = thread ? conversationOrder(thread.messages) : null
  const subtitle = [
    teacherActivityTitle(activity.content),
    row?.completedAt ? `concluiu em ${formatShortDay(row.completedAt)}` : null,
    row?.updatedAt && !row.completedAt ? `mexeu ${formatWhen(row.updatedAt, now)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <PageHead
        crumb={{
          href: `/atividades/${activity.id}`,
          label: `${activity.className} › ${activity.content.title}`,
        }}
        title={recipient.name}
        subtitle={subtitle}
        actions={row ? <Chip tone={progressTone(row.progress)}>{row.label}</Chip> : null}
      />
      <div className="escola-cols">
        <div className="escola-wide">
          <PedagogicalObservations
            key={`${activity.id}:${recipient.enrollmentId}`}
            appearance="school"
            endpoint={`/api/escola/atividades/${activity.id}/alunos/${recipient.enrollmentId}/observacoes`}
          />

          <section className="escola-card" aria-labelledby="p8-pede">
            <h2 id="p8-pede">
              {activity.content.kind === 'jornada_aula'
                ? 'O que a aula pede'
                : 'O que a atividade pede'}
            </h2>
            {row === null ? (
              <p className="escola-sub">O que o aluno fez não carregou agora.</p>
            ) : row.objectives && row.objectives.total > 0 ? (
              <>
                <ProgressBar
                  value={row.objectives.passed}
                  max={row.objectives.total}
                  label={`${row.objectives.passed} de ${row.objectives.total} objetivos`}
                />
                <p className="escola-sm">
                  {`${row.objectives.passed} de ${row.objectives.total} objetivos obrigatórios da aula cumpridos.`}
                </p>
              </>
            ) : (
              <p className="escola-sm">{`Situação: ${row.label}.`}</p>
            )}
            <Line label="Recebeu em">{formatShortDay(recipient.addedAt)}</Line>
            <Line label="Abriu a atividade">
              {recipient.firstOpenedAt
                ? formatShortDay(recipient.firstOpenedAt)
                : 'Ainda não abriu'}
            </Line>
            {recipient.lateJoin ? <Line label="Entrou na turma">Depois de atribuir</Line> : null}
          </section>
          <section className="escola-card" aria-labelledby="p8-instrucao">
            <h2 id="p8-instrucao">A instrução que o aluno vê</h2>
            <p style={{ whiteSpace: 'pre-line' }}>
              {activity.instruction?.text ?? 'Sem instrução escrita. O aluno vê só a atividade.'}
            </p>
            {activity.instruction ? (
              <p className="escola-xs escola-sub">
                {recipient.seenInstructionVersion === null
                  ? `O aluno ainda não abriu a versão ${activity.instruction.version}.`
                  : recipient.seenInstructionVersion >= activity.instruction.version
                    ? `O aluno já viu a versão ${activity.instruction.version}, a de agora.`
                    : `O aluno viu a versão ${recipient.seenInstructionVersion}. A de agora é a ${activity.instruction.version}.`}
              </p>
            ) : null}
          </section>
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="p8-recados">
            <h2 id="p8-recados">{`Recados com ${student}`}</h2>
            {/* Só marca o que apareceu na tela: a conversa que não carregou não vira lida. */}
            {messages !== null && data.markRead ? (
              <MarkThreadRead
                activityId={activity.id}
                enrollmentId={recipient.enrollmentId}
                unread={recipient.unreadMessages}
              />
            ) : null}
            {messages === null ? (
              <p className="escola-sub">Os recados não carregaram agora.</p>
            ) : messages.length === 0 ? (
              <p className="escola-sm escola-sub">
                Nenhum recado ainda. O seu recado aparece para o aluno na atividade.
              </p>
            ) : (
              <div className="escola-msgs">
                {messages.map((message) => {
                  const help = isHelpCall(message)
                  return (
                    <div
                      key={message.id}
                      className="escola-msg"
                      data-from={message.author}
                      data-kind={help ? 'ajuda' : undefined}
                    >
                      <p className="escola-xs escola-b">
                        {`${help ? 'Chamou a professora · ' : ''}${message.authorName ?? (message.author === 'aluno' ? student : 'Equipe da escola')} · ${formatWhen(message.createdAt, now)}`}
                      </p>
                      <p>{message.body}</p>
                    </div>
                  )
                })}
              </div>
            )}
            <MessageForm
              activityId={activity.id}
              enrollmentId={recipient.enrollmentId}
              studentName={student}
            />
          </section>
          <Tip>
            {`Você vê só o que o aluno fez nesta atividade. A família de ${student} lê estes recados no Família, sem responder por aqui.`}
          </Tip>
        </div>
      </div>
    </>
  )
}
