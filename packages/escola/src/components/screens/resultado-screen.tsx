import {
  SCHOOL_ACTIVITY_CONTENT_KIND_LABELS,
  type SchoolActivityDetailView,
  type SchoolActivityResultsView,
  type SchoolLessonCardView,
} from '@sistemazero/core/institutions'
import { formatShortDay, plural } from '@/lib/escola-format'
import { dueText, progressTone, resultKpis, teacherActivityTitle } from '@/lib/teaching'
import { Chip, ErrorCard, Line, PageHead, Tip } from '../escola-ui'
import { PedagogicalPlan } from './pedagogical-plan'
import {
  CloseActivity,
  DraftActions,
  InstructionForm,
  JoinersCard,
  ResultHeaderActions,
} from './resultado-actions'

/**
 * P7 Resultado da atividade: o que cada aluno fez nesta atividade da escola (não é nota), com o
 * filtro "Para você olhar", os números da turma, a instrução com as versões, quem entrou depois e as
 * ações (prazo, planilha, encerrar). O rascunho mostra atribuir ou descartar. A aula de curso que
 * não conclui no tablet da escola diz isso em texto (não é falha do aluno).
 */
export interface ResultadoData {
  activity: SchoolActivityDetailView
  /** `null` quando o resultado não carregou (ou no rascunho, que não tem resultado). */
  results: SchoolActivityResultsView | null
  /** O cartão da aula do curso (para "conclui no tablet"); `null` na biblioteca ou sem leitura. */
  lesson: SchoolLessonCardView | null
  filter: 'todos' | 'olhar'
  /**
   * A página da turma abre para quem lê (revisão da A3). A turma de um ano encerrado sai das turmas
   * do professor, mas a atividade continua lida: aí a volta é para as Turmas, não um 404.
   */
  classReachable: boolean
}

export function ResultadoView({ data }: { data: ResultadoData }) {
  const { activity, results } = data
  const base = `/atividades/${activity.id}`
  const draft = activity.status === 'rascunho'
  const kind = SCHOOL_ACTIVITY_CONTENT_KIND_LABELS[activity.content.kind]
  const subtitle = [
    activity.content.kind === 'jornada_aula'
      ? `${kind} · ${activity.content.parentTitle}${activity.content.number ? ` · aula ${activity.content.number}` : ''}`
      : kind,
    activity.className,
    dueText(activity),
    draft ? 'rascunho' : plural(activity.students, 'aluno', 'alunos'),
  ].join(' · ')
  const rows = results
    ? data.filter === 'olhar'
      ? results.rows.filter((row) => row.progress === 'para_olhar')
      : results.rows
    : null
  const toLook = results?.counts.para_olhar ?? 0
  return (
    <>
      <PageHead
        crumb={
          data.classReachable
            ? { href: `/turmas/${activity.classId}`, label: activity.className }
            : { href: '/turmas', label: 'Turmas' }
        }
        title={activity.content.title}
        subtitle={subtitle}
        actions={
          draft ? (
            <Chip tone="mute">Rascunho</Chip>
          ) : (
            <ResultHeaderActions
              activityId={activity.id}
              dueOn={activity.dueOn}
              title={teacherActivityTitle(activity.content)}
              rows={results?.rows ?? null}
              editable={activity.status === 'ativa'}
            />
          )
        }
      />
      <PedagogicalPlan
        key={activity.id}
        activityId={activity.id}
        editable={activity.status !== 'encerrada'}
      />
      {activity.status === 'encerrada' ? (
        <Tip>{`Atividade encerrada em ${formatShortDay(activity.endedAt)}. Você ainda lê o que cada aluno fez e responde os recados.`}</Tip>
      ) : null}
      {data.lesson?.tabletCompletion && data.lesson.familyProfileTabletCompletion === false ? (
        <Tip tone="wait">
          Quem entra no tablet com o perfil da família ainda não guarda o Estúdio, o Pinta e o Molda
          desta aula lá. Para esses alunos, a conclusão fica para casa.
        </Tip>
      ) : null}
      {data.lesson && !data.lesson.tabletCompletion ? (
        <Tip tone="wait">
          No tablet da escola esta aula não é concluída: ela pede o que o tablet ainda não faz (o
          certificado, um material para baixar, uma ação na plataforma ou uma galeria sem trabalhos
          desta aula para escolher). Quem concluir em casa, no perfil da família, aparece aqui como
          concluiu.
        </Tip>
      ) : null}
      {draft ? null : results ? (
        <div className="escola-g4">
          {resultKpis(results).map((kpi) => (
            <section className="escola-card escola-kpi-card" key={kpi.label}>
              <span className="escola-kpi">{kpi.value}</span>
              <p className="escola-sm">{kpi.label}</p>
            </section>
          ))}
        </div>
      ) : null}
      <div className="escola-cols">
        <div className="escola-wide">
          {draft ? (
            <DraftActions activityId={activity.id} />
          ) : results === null || rows === null ? (
            <ErrorCard title="O resultado da atividade não carregou agora." />
          ) : (
            <section className="escola-card" aria-labelledby="p7-alunos">
              <div className="escola-spread">
                <h2 id="p7-alunos">Por aluno</h2>
                <nav className="escola-pills" aria-label="Filtro dos alunos">
                  <a
                    className="escola-pill"
                    href={base}
                    aria-current={data.filter === 'todos' ? 'true' : undefined}
                  >
                    Todos
                  </a>
                  <a
                    className="escola-pill"
                    href={`${base}?filtro=olhar`}
                    aria-current={data.filter === 'olhar' ? 'true' : undefined}
                  >
                    {`Para você olhar · ${toLook}`}
                  </a>
                </nav>
              </div>
              {results.progressUnavailable ? (
                <Tip tone="wait">
                  O andamento dos alunos não carregou agora. Quem aparece como "Sem informação
                  agora" volta a mostrar a situação na próxima leitura.
                </Tip>
              ) : null}
              {rows.length === 0 ? (
                <p className="escola-sub">
                  {data.filter === 'olhar'
                    ? 'Nenhum trabalho está esperando por você agora.'
                    : 'Nenhum aluno recebeu esta atividade ainda.'}
                </p>
              ) : (
                <div className="escola-scroll">
                  <table className="escola-table">
                    <thead>
                      <tr>
                        <th scope="col">Aluno</th>
                        <th scope="col">Onde está</th>
                        {activity.content.kind === 'jornada_aula' ? (
                          <th scope="col">Objetivos da aula</th>
                        ) : null}
                        <th scope="col">Recados</th>
                        <th scope="col">
                          <span className="escola-sr">Abrir</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.enrollmentId}>
                          <td className="escola-b">
                            {row.name}
                            {row.active ? null : (
                              <span className="escola-xs escola-sub"> · saiu da turma</span>
                            )}
                          </td>
                          <td>
                            <Chip tone={progressTone(row.progress)}>{row.label}</Chip>
                          </td>
                          {activity.content.kind === 'jornada_aula' ? (
                            <td>
                              {row.objectives && row.objectives.total > 0
                                ? `${row.objectives.passed} de ${row.objectives.total}`
                                : 'Sem objetivo marcado'}
                            </td>
                          ) : null}
                          <td>
                            {row.unreadMessages > 0
                              ? plural(row.unreadMessages, 'novo', 'novos')
                              : 'Nenhum novo'}
                          </td>
                          <td>
                            <a className="escola-link" href={`${base}/alunos/${row.enrollmentId}`}>
                              Abrir
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="escola-xs escola-sub">
                {`Mostrando ${rows.length} de ${results.total}. Mostra o que o aluno fez nesta atividade da escola; não é nota.`}
              </p>
            </section>
          )}
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="p7-instrucao-cap">
            <h3 id="p7-instrucao-cap">O que a turma faz</h3>
            <p className="escola-sm" style={{ whiteSpace: 'pre-line' }}>
              {activity.instruction?.text ?? 'Sem instrução escrita. O aluno vê só a atividade.'}
            </p>
            {activity.instruction ? (
              <p className="escola-xs escola-sub">
                {`Versão ${activity.instruction.version}, de ${formatShortDay(activity.instruction.createdAt)}. Cada aluno vê a de agora quando abre.`}
              </p>
            ) : null}
            {activity.status === 'encerrada' ? null : (
              <InstructionForm
                activityId={activity.id}
                current={activity.instruction?.text ?? ''}
              />
            )}
            <Line label="Onde">
              {activity.mayContinueAtHome ? 'Na escola e em casa' : 'Só na escola'}
            </Line>
          </section>
          {activity.status === 'ativa' && activity.joiners.length > 0 ? (
            <JoinersCard activityId={activity.id} joiners={activity.joiners} />
          ) : null}
          {activity.status === 'ativa' ? (
            <section className="escola-card" aria-labelledby="p7-encerrar">
              <h3 id="p7-encerrar">Fechar a atividade</h3>
              <CloseActivity activityId={activity.id} />
            </section>
          ) : null}
        </div>
      </div>
    </>
  )
}
