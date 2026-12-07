import type { SchoolJourneyView, SchoolLessonCardView } from '@sistemazero/core/institutions'
import { escolaCourseHref, escolaLessonHref } from '@/lib/escola-course'
import { journeyCourseTitle, lessonLine, stageProgress } from '@/lib/teaching'
import { Chip, EmptyCard, ErrorCard, Line, PageHead, ProgressBar } from '../escola-ui'

/**
 * P4 Jornada: a Jornada do Criador, posto por posto, pelo currículo publicado (os nomes de lá). Em
 * cada aula, o que a própria conta já fez (a Jornada do professor), o que as turmas fazem com ela e
 * "Atribuir". O cartão ao lado mostra a aula escolhida (pelo título): tempo, BNCC e se conclui no
 * tablet da escola. A4: "Fazer a aula" (ainda não feita) e "Ver aula" (feita) abrem a aula no Escola,
 * com a conta da professora (`/jornada/cursos/<curso>/aulas/<aula>`). Revisão da A4: só a aula que
 * abre para a conta leva à aula; a travada (a anterior por fazer) leva ao curso ("Ver o curso").
 */
export interface JornadaData {
  /** `null` quando a Jornada não carregou. */
  journey: SchoolJourneyView | null
  /** O cartão da aula escolhida (ou da primeira do posto); `null` sem aula ou sem leitura. */
  lesson: SchoolLessonCardView | null
  /** O que as turmas de quem lê fazem com cada aula (pela id da aula). */
  use: Record<string, { assigned: string[]; running: string[] }>
  /** A turma de onde a pessoa veio (`?turma=`): segue nos links até o P5 (revisão da A3). */
  classId: string | null
  /**
   * Revisão da A4: as aulas que abrem para a conta agora (o curso lido de cada uma diz que ela não
   * está travada). As outras, ou de curso que não carregou, levam ao curso, não à aula travada.
   */
  open: string[]
}

/** O botão da aula: a aula, quando abre para a conta; senão, o curso (que mostra a ordem). */
function LessonButton(props: { open: boolean; slug: string; lessonId: string; done: boolean }) {
  return props.open ? (
    <a
      className="escola-btn2"
      data-size="sm"
      href={escolaLessonHref('jornada', props.slug, props.lessonId)}
    >
      {props.done ? 'Ver aula' : 'Fazer a aula'}
    </a>
  ) : (
    <a className="escola-btn2" data-size="sm" href={escolaCourseHref('jornada', props.slug)}>
      Ver o curso
    </a>
  )
}

const SUBTITLE =
  'A Jornada do Criador, posto por posto. Veja cada aula, acompanhe a sua Jornada do professor e atribua às suas turmas.'

export function JornadaView({ data }: { data: JornadaData }) {
  const { journey } = data
  if (journey === null)
    return (
      <>
        <PageHead title="Jornada" subtitle={SUBTITLE} />
        <ErrorCard title="A Jornada não carregou agora." />
      </>
    )
  if (!journey.stage)
    return (
      <>
        <PageHead title="Jornada" subtitle={SUBTITLE} />
        <EmptyCard
          title="A Jornada ainda não foi publicada"
          text="Os postos, os cursos e as aulas aparecem aqui assim que a equipe do Sistema Zero publicar a Jornada do Criador."
        />
      </>
    )
  const stage = journey.stage
  const position = journey.stages.findIndex((s) => s.level === stage.level) + 1
  const mine = stageProgress(stage)
  const open = new Set(data.open)
  const turma = data.classId ? `&turma=${data.classId}` : ''
  const href = (lessonId?: string) =>
    `/jornada?posto=${stage.level}${lessonId ? `&aula=${lessonId}` : ''}${turma}`
  return (
    <>
      <PageHead title="Jornada" subtitle={SUBTITLE} />
      <nav className="escola-tabs" aria-label="Postos">
        {journey.stages.map((s) => (
          <a
            key={s.level}
            className="escola-tab"
            href={`/jornada?posto=${s.level}${turma}`}
            aria-current={s.level === stage.level ? 'page' : undefined}
          >
            {s.title}
          </a>
        ))}
      </nav>
      <div className="escola-cols">
        <div className="escola-wide">
          <section
            className="escola-card"
            data-tone="dark"
            aria-labelledby="p4-posto"
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}
          >
            <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="escola-cap">
                {`Posto ${position}${stage.genre ? ` · ${stage.genre}` : ''}`}
              </span>
              <h2 id="p4-posto" style={{ fontSize: 28 }}>
                {stage.title}
              </h2>
              {stage.goal ? <p>{stage.goal}</p> : null}
            </div>
            <Chip tone="wait">{`Você: ${mine.done} de ${mine.total} aulas`}</Chip>
          </section>
          {stage.courses.length === 0 ? (
            <EmptyCard
              title="Os cursos deste posto ainda não estão no ar"
              text="Escolha outro posto acima. Os cursos aparecem aqui assim que forem publicados."
            />
          ) : (
            stage.courses.map((course) => (
              <section
                className="escola-card"
                key={course.courseId}
                aria-labelledby={`p4-curso-${course.courseId}`}
              >
                <div className="escola-spread">
                  <h2 id={`p4-curso-${course.courseId}`}>{journeyCourseTitle(course)}</h2>
                  <Chip tone="mute">
                    {course.lessons.length === 1 ? '1 aula' : `${course.lessons.length} aulas`}
                  </Chip>
                </div>
                <div>
                  {course.lessons.map((lesson) => {
                    const use = data.use[lesson.lessonId]
                    return (
                      <div className="escola-les" key={lesson.lessonId}>
                        <span
                          className="escola-dot"
                          data-state={
                            lesson.completedAt ? 'done' : use?.running.length ? 'now' : undefined
                          }
                          aria-hidden="true"
                        >
                          {lesson.number}
                        </span>
                        <div className="escola-grow">
                          <a
                            className="escola-b escola-les-title"
                            href={href(lesson.lessonId)}
                            aria-current={
                              data.lesson?.lessonId === lesson.lessonId ? 'true' : undefined
                            }
                          >
                            {lesson.title}
                          </a>
                          <p className="escola-sm escola-sub">{lessonLine(lesson, use)}</p>
                        </div>
                        <LessonButton
                          open={open.has(lesson.lessonId)}
                          slug={course.slug}
                          lessonId={lesson.lessonId}
                          done={Boolean(lesson.completedAt)}
                        />
                        <a
                          className="escola-btn"
                          data-size="sm"
                          href={`/atividades/atribuir?aula=${lesson.lessonId}${turma}`}
                        >
                          Atribuir
                        </a>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))
          )}
        </div>
        <div className="escola-narrow">
          {data.lesson ? (
            <LessonCard lesson={data.lesson} turma={turma} open={open.has(data.lesson.lessonId)} />
          ) : null}
          <section className="escola-card" aria-labelledby="p4-minha">
            <h3 id="p4-minha">Sua Jornada do professor</h3>
            <p className="escola-sm escola-sub">
              É o seu progresso nas mesmas aulas que os alunos fazem, com a sua conta. Seus projetos
              ficam com você: a escola não vê.
            </p>
            <ProgressBar
              value={mine.done}
              max={mine.total}
              label={`${mine.done} de ${mine.total} aulas de ${stage.title}`}
            />
            <p className="escola-xs escola-sub">{`${mine.done} de ${mine.total} aulas de ${stage.title}`}</p>
          </section>
        </div>
      </div>
    </>
  )
}

function LessonCard({
  lesson,
  turma,
  open,
}: {
  lesson: SchoolLessonCardView
  turma: string
  open: boolean
}) {
  return (
    <section className="escola-card" aria-labelledby="p4-aula">
      <h2 id="p4-aula">{lesson.title}</h2>
      <Line label="Curso">{`${lesson.courseTitle} · aula ${lesson.number}`}</Line>
      <Line label="Tempo">
        {lesson.minutes ? `cerca de ${lesson.minutes} min` : 'Sem tempo marcado'}
      </Line>
      <Line label="BNCC Computação">
        {lesson.refs.length
          ? lesson.refs.map((ref) => ref.code).join(', ')
          : 'Ainda sem referência'}
      </Line>
      <Line label="No tablet da escola">
        {lesson.tabletCompletion ? 'Conclui no tablet' : 'Não conclui no tablet'}
      </Line>
      <Line label="Na sua Jornada">{lesson.completedAt ? 'Você fez' : 'Você ainda não fez'}</Line>
      {lesson.refs.length ? (
        <p className="escola-sm escola-sub">{lesson.refs.map((ref) => ref.text).join(' ')}</p>
      ) : null}
      {lesson.tabletCompletion && lesson.familyProfileTabletCompletion === false ? (
        <p className="escola-sm escola-sub">
          Quem entra no tablet com o perfil da família ainda não guarda o Estúdio, o Pinta e o Molda
          desta aula lá. Para esses alunos, a conclusão fica para casa.
        </p>
      ) : null}
      {lesson.tabletCompletion ? null : (
        <p className="escola-sm escola-sub">
          Esta aula pede o que o tablet da escola ainda não faz (o certificado, um material para
          baixar, uma ação na plataforma ou uma galeria sem trabalhos desta aula para escolher). No
          tablet o aluno faz as outras partes; a conclusão fica para casa, no perfil da família.
        </p>
      )}
      <div className="escola-actions">
        <LessonButton
          open={open}
          slug={lesson.courseSlug}
          lessonId={lesson.lessonId}
          done={Boolean(lesson.completedAt)}
        />
        <a
          className="escola-btn"
          data-size="sm"
          href={`/atividades/atribuir?aula=${lesson.lessonId}${turma}`}
        >
          Atribuir esta aula
        </a>
      </div>
    </section>
  )
}
