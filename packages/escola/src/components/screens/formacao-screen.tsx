import type {
  SchoolFormationCourseView,
  SchoolImplantationStepView,
} from '@sistemazero/core/institutions'
import type { CertificateView } from '@sistemazero/member-shell/lib/types'
import { escolaCourseHref, escolaLessonHref } from '@/lib/escola-course'
import { formatMeeting, formatShortDay } from '@/lib/escola-format'
import { formationFocus } from '@/lib/teaching'
import { Chip, EmptyCard, ErrorCard, PageHead, ProgressBar } from '../escola-ui'
import { CertificateDownload } from './certificate-download'

/**
 * P9 Formação: as trilhas da formação (cursos específicos do Escola, publicados pela equipe do
 * Sistema Zero) com o progresso da própria conta, os encontros da implantação, a Jornada do
 * professor e os certificados das trilhas concluídas. A4: "Continuar" e "Começar" abrem a próxima
 * aula da trilha no Escola (`/formacao/cursos/<trilha>/aulas/<aula>`), pela licença do professor.
 */
export interface FormacaoData {
  /** `null` quando as trilhas não carregaram. */
  courses: SchoolFormationCourseView[] | null
  /** Os encontros da implantação; `null` quando não carregaram. */
  meetings: SchoolImplantationStepView[] | null
  /** A Jornada do professor no primeiro posto ("Faísca · 2 de 8 aulas"); `null` sem leitura. */
  journey: { stage: string; done: number; total: number } | null
  /** Os certificados das trilhas da formação; `null` quando não carregaram. */
  certificates: CertificateView[] | null
}

const SUBTITLE =
  'Para mediar a criação dos alunos: perguntar em vez de resolver, testar junto e olhar o processo, não só o jogo pronto.'
const SHOWN_STEPS = 6

/**
 * O botão de cada trilha (A4): "Começar" (nenhuma feita) e "Continuar" (em andamento) abrem a próxima
 * aula; a trilha concluída abre a página do curso ("Ver a trilha").
 */
export function trackAction(course: SchoolFormationCourseView): { label: string; href: string } {
  const next = course.lessons.find((lesson) => lesson.completedAt === null)
  if (!next) return { label: 'Ver a trilha', href: escolaCourseHref('formacao', course.slug) }
  const started = course.lessons.some((lesson) => lesson.completedAt !== null)
  return {
    label: started ? 'Continuar' : 'Começar',
    href: escolaLessonHref('formacao', course.slug, next.lessonId),
  }
}

function courseChip(course: SchoolFormationCourseView): {
  tone: 'ok' | 'run' | 'mute'
  text: string
} {
  const done = course.lessons.filter((lesson) => lesson.completedAt !== null).length
  const total = course.lessons.length
  if (total > 0 && done === total) return { tone: 'ok', text: 'Concluída' }
  return { tone: done > 0 ? 'run' : 'mute', text: `${done} de ${total}` }
}

export function FormacaoView({ data }: { data: FormacaoData }) {
  const focus = data.courses ? formationFocus(data.courses) : null
  return (
    <>
      <PageHead title="Formação" subtitle={SUBTITLE} />
      {focus?.next ? (
        <section
          className="escola-card"
          data-tone="dark"
          aria-labelledby="p9-proxima"
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}
        >
          <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="escola-cap">
              {focus.done > 0 ? 'Continue de onde parou' : 'Comece por aqui'}
            </span>
            <h2 id="p9-proxima" style={{ fontSize: 28 }}>
              {`${focus.title} · aula ${focus.done + 1}: ${focus.next}`}
            </h2>
            <p>{`${focus.done} de ${focus.total} aulas feitas nesta trilha.`}</p>
          </div>
          {focus.nextLessonId ? (
            <a
              className="escola-btn"
              data-tone="brand"
              href={escolaLessonHref('formacao', focus.slug, focus.nextLessonId)}
            >
              {focus.done > 0 ? 'Continuar' : 'Começar'}
            </a>
          ) : null}
        </section>
      ) : null}
      <div className="escola-cols">
        <div className="escola-wide">
          {data.courses === null ? (
            <ErrorCard title="As trilhas da formação não carregaram agora." />
          ) : data.courses.length === 0 ? (
            <EmptyCard
              title="As trilhas da formação ainda não foram publicadas"
              text="A equipe do Sistema Zero publica aqui as trilhas para mediar a criação dos alunos. Os encontros da implantação aparecem ao lado."
            />
          ) : (
            <div className="escola-g2">
              {data.courses.map((course) => {
                const chip = courseChip(course)
                const firstOpen = course.lessons.findIndex((lesson) => lesson.completedAt === null)
                return (
                  <section
                    className="escola-card"
                    key={course.courseId}
                    aria-labelledby={`p9-trilha-${course.courseId}`}
                  >
                    <div className="escola-spread">
                      <h2 id={`p9-trilha-${course.courseId}`}>{course.title}</h2>
                      <Chip tone={chip.tone}>{chip.text}</Chip>
                    </div>
                    {course.description ? (
                      <p className="escola-sm escola-sub">{course.description}</p>
                    ) : null}
                    {course.lessons.length === 0 ? (
                      <p className="escola-sm escola-sub">
                        As aulas desta trilha ainda não estão no ar.
                      </p>
                    ) : (
                      <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                        {course.lessons.slice(0, SHOWN_STEPS).map((lesson, index) => (
                          <li className="escola-step" key={lesson.lessonId}>
                            <span
                              className="escola-dot"
                              data-state={
                                lesson.completedAt
                                  ? 'done'
                                  : index === firstOpen
                                    ? 'now'
                                    : undefined
                              }
                              aria-hidden="true"
                            >
                              {index + 1}
                            </span>
                            <p className="escola-sm escola-grow">
                              {lesson.title}
                              <span className="escola-sr">
                                {lesson.completedAt ? ' (feita)' : ' (ainda não feita)'}
                              </span>
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}
                    {course.lessons.length > SHOWN_STEPS ? (
                      <p className="escola-xs escola-sub">
                        {`E mais ${course.lessons.length - SHOWN_STEPS} aulas.`}
                      </p>
                    ) : null}
                    {course.lessons.length > 0 ? (
                      <a
                        className="escola-btn2"
                        data-size="sm"
                        href={trackAction(course).href}
                        style={{ alignSelf: 'flex-start' }}
                      >
                        {trackAction(course).label}
                      </a>
                    ) : null}
                  </section>
                )
              })}
            </div>
          )}
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="p9-encontros">
            <h2 id="p9-encontros">Encontros</h2>
            {data.meetings === null ? (
              <p className="escola-sub">Os encontros não carregaram agora.</p>
            ) : data.meetings.length === 0 ? (
              <p className="escola-sm escola-sub">
                Nenhum encontro marcado ainda. A equipe do Sistema Zero marca a formação e as
                revisões com a escola.
              </p>
            ) : (
              data.meetings.map((meeting) => (
                <div className="escola-row" key={meeting.id}>
                  <Chip tone={meeting.doneAt ? 'ok' : 'mute'}>
                    {meeting.doneAt
                      ? 'Feito'
                      : meeting.scheduledAt
                        ? formatShortDay(meeting.scheduledAt)
                        : 'Sem data'}
                  </Chip>
                  <div className="escola-grow">
                    <p className="escola-b escola-sm">{meeting.title}</p>
                    <p className="escola-xs escola-sub">
                      {[
                        meeting.scheduledAt ? formatMeeting(meeting.scheduledAt) : null,
                        meeting.detail,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </section>
          <section className="escola-card" aria-labelledby="p9-jornada">
            <h2 id="p9-jornada">Sua Jornada do professor</h2>
            {data.journey ? (
              <>
                <ProgressBar
                  value={data.journey.done}
                  max={data.journey.total}
                  label={`${data.journey.done} de ${data.journey.total} aulas de ${data.journey.stage}`}
                />
                <p className="escola-sm escola-sub">
                  {`${data.journey.stage} · ${data.journey.done} de ${data.journey.total} aulas. Fazer a aula antes da turma ajuda a prever onde ela trava.`}
                </p>
              </>
            ) : (
              <p className="escola-sm escola-sub">A sua Jornada não carregou agora.</p>
            )}
            <a className="escola-link" href="/jornada">
              Ir para a Jornada
            </a>
          </section>
          <section className="escola-card" aria-labelledby="p9-certificado">
            <h3 id="p9-certificado">Certificado</h3>
            {data.certificates && data.certificates.length > 0 ? (
              data.certificates.map((certificate) => (
                <div className="escola-row" key={certificate.id}>
                  <div className="escola-grow">
                    <p className="escola-b escola-sm">{certificate.courseTitle}</p>
                    <p className="escola-xs escola-sub">
                      {certificate.revokedAt
                        ? 'Cancelado'
                        : `Emitido em ${formatShortDay(certificate.issuedAt)}`}
                    </p>
                  </div>
                  {certificate.revokedAt ? null : (
                    <CertificateDownload certificateId={certificate.id} />
                  )}
                </div>
              ))
            ) : (
              <p className="escola-sm escola-sub">
                Cada trilha concluída gera um certificado de formação com o seu nome, para você
                baixar.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
