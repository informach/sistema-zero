import type {
  SchoolActivityResultsView,
  SchoolActivityView,
  SchoolClassSessionView,
  SchoolClassView,
} from '@sistemazero/core/institutions'
import { formatHour, plural } from '@/lib/escola-format'
import {
  progressSummary,
  progressTone,
  sessionZappyText,
  teacherActivityTitle,
} from '@/lib/teaching'
import { Chip, IconList, Kpi, PageHead } from '../escola-ui'
import { CloseSessionButton, StartSessionForm, ZappySwitch } from './em-sala-actions'

/**
 * P6 Em sala: a aula em sala da turma (E4). Sem aula aberta, começar (a duração, a atividade e o
 * Zappy). Com a aula aberta, o horário, quem concluiu e quem está fazendo a atividade da aula, o
 * interruptor do Zappy (só do 6º ao 9º e no médio que escolheu assim, desliga sozinho no fim) e
 * encerrar.
 */
export interface EmSalaData {
  klass: SchoolClassView
  /** "Terça, 9 de março". */
  today: string
  /** `undefined` quando a aula não carregou; `null` sem aula aberta. */
  session: SchoolClassSessionView | null | undefined
  /** As atividades abertas da turma (para escolher ao começar). */
  activities: SchoolActivityView[]
  /** A atividade da aula aberta (a marcada, ou a aberta mais nova da turma) e o resultado. */
  activity: SchoolActivityView | null
  results: SchoolActivityResultsView | null
}

const DURING = [
  'O recado que você escreve no trabalho do aluno aparece para ele na atividade.',
  'A conversa com o Zappy, quando a turma tem, desliga sozinha no fim da aula.',
  'Sem câmera, sem microfone e sem lista de colegas na tela do aluno.',
]

export function EmSalaView({ data }: { data: EmSalaData }) {
  const { klass, session, activity, results } = data
  const crumb = { href: `/turmas/${klass.id}`, label: klass.name }
  const title = `Em sala · ${klass.name}`
  if (session === undefined)
    return (
      <>
        <PageHead crumb={crumb} title={title} />
        <section className="escola-card" role="alert">
          <h2>A aula em sala não carregou agora.</h2>
          <p className="escola-sub">Recarregue a página em instantes.</p>
        </section>
      </>
    )
  if (session === null)
    return (
      <>
        <PageHead
          crumb={crumb}
          title={title}
          subtitle={`${data.today} · comece quando a turma estiver nos tablets`}
        />
        <div className="escola-cols">
          <div className="escola-wide">
            <StartSessionForm
              classId={klass.id}
              activities={data.activities}
              zappyWindowAllowed={klass.zappy === 'em_aula'}
            />
          </div>
          <div className="escola-narrow">
            <section className="escola-card" aria-labelledby="p6-zappy-regra">
              <h2 id="p6-zappy-regra">Zappy nesta aula</h2>
              <p className="escola-sm escola-sub">{sessionZappyText(klass.zappy, null)}</p>
            </section>
            <section className="escola-card" aria-labelledby="p6-durante">
              <h3 id="p6-durante">Durante a aula</h3>
              <IconList items={DURING} icon="seta" />
            </section>
          </div>
        </div>
      </>
    )
  const summary = results ? progressSummary(results) : null
  const ends = formatHour(session.closesAt)
  const subtitle = [
    data.today,
    `${formatHour(session.openedAt)} às ${ends}`,
    activity ? teacherActivityTitle(activity.content) : 'sem atividade marcada',
  ].join(' · ')
  return (
    <>
      <PageHead
        crumb={crumb}
        title={title}
        subtitle={subtitle}
        actions={<CloseSessionButton sessionId={session.id} />}
      />
      {summary ? (
        <div className="escola-g4">
          <Kpi cap="Concluíram" value={summary.done} note="até agora." />
          {/* Fazendo: em andamento ou parou no meio; o "para olhar" tem o número dele (revisão da A3). */}
          <Kpi cap="Fazendo" value={summary.doing} note="começaram e não concluíram." />
          <Kpi
            cap="Não começaram"
            value={results?.counts.nao_comecou ?? 0}
            note="ainda não abriram a atividade."
          />
          <Kpi cap="Para você olhar" value={summary.toLook} note="trabalhos prontos." />
        </div>
      ) : null}
      <div className="escola-cols">
        <div className="escola-wide">
          <section className="escola-card" aria-labelledby="p6-turma">
            <div className="escola-spread">
              <h2 id="p6-turma">A turma agora</h2>
              <span className="escola-sm escola-sub">
                {plural(klass.students, 'aluno', 'alunos')}
              </span>
            </div>
            {!activity ? (
              <p className="escola-sub">
                A aula está sem atividade marcada. Atribua uma atividade para acompanhar a turma
                aqui.
              </p>
            ) : results === null ? (
              <p className="escola-sub">O andamento dos alunos não carregou agora.</p>
            ) : results.rows.length === 0 ? (
              <p className="escola-sub">Nenhum aluno recebeu a atividade da aula ainda.</p>
            ) : (
              <>
                <div className="escola-g4">
                  {results.rows.map((row) => (
                    <a
                      key={row.enrollmentId}
                      className="escola-kid"
                      href={`/atividades/${activity.id}/alunos/${row.enrollmentId}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      <span className="escola-b">{row.name}</span>
                      <span style={{ alignSelf: 'flex-start' }}>
                        <Chip tone={progressTone(row.progress)}>{row.label}</Chip>
                      </span>
                    </a>
                  ))}
                </div>
                <p className="escola-xs escola-sub">
                  {`Mostrando ${results.rows.length} de ${results.total}. Cada aluno vê só o próprio projeto.`}
                </p>
              </>
            )}
          </section>
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="p6-zappy">
            <h2 id="p6-zappy">Zappy nesta aula</h2>
            {session.zappyWindowAllowed ? (
              <ZappySwitch sessionId={session.id} on={session.zappyWindow} />
            ) : null}
            <p className="escola-sm escola-sub">{sessionZappyText(session.zappy, ends)}</p>
          </section>
          <section className="escola-card" aria-labelledby="p6-durante">
            <h3 id="p6-durante">Durante a aula</h3>
            <IconList items={DURING} icon="seta" />
          </section>
        </div>
      </div>
    </>
  )
}
