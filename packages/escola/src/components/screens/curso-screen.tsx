import {
  lessonNumbers,
  moduleDoneCount,
  moduleNumber,
  nextLessonOf,
} from '@sistemazero/member-shell/lib/course-outline'
import type { LessonOutlineView, StudyCourseDetailView } from '@sistemazero/member-shell/lib/types'
import { type CourseSection, escolaLessonHref, sectionBack } from '@/lib/escola-course'
import { Chip, EmptyCard, ErrorCard, PageHead, ProgressBar } from '../escola-ui'

/**
 * O curso no Escola (A4): o curso da Jornada (a Jornada do professor) ou a trilha da formação, com o
 * progresso da própria conta, as aulas na ordem e o "Continuar". A trava das aulas é do servidor:
 * aula travada não é link. Abrir uma aula leva ao player com as peças do member-shell.
 */
export type CursoData =
  | { section: CourseSection; state: 'ok'; course: StudyCourseDetailView }
  /** A conta não abre o curso agora (sem a licença do professor, sem o contrato em vigor). */
  | { section: CourseSection; state: 'forbidden' }
  /** A Jornada adulta ainda não abriu este curso (o 423 do Members). */
  | { section: CourseSection; state: 'locked'; lock: { title: string; message: string } }
  | { section: CourseSection; state: 'error' }

const KIND: Record<CourseSection, string> = { jornada: 'Jornada', formacao: 'Formação' }

/** O texto do estado de uma aula, sempre em palavras (nunca só a cor). */
export function lessonState(
  lesson: Pick<LessonOutlineView, 'completed' | 'locked' | 'estimatedMinutes'>,
  here: boolean,
): string {
  const parts = [
    lesson.completed
      ? 'Você fez'
      : lesson.locked
        ? 'Abre quando a anterior for concluída'
        : here
          ? 'Continue aqui'
          : 'Você ainda não fez',
  ]
  if (lesson.estimatedMinutes) parts.push(`cerca de ${lesson.estimatedMinutes} min`)
  return parts.join(' · ')
}

/** O botão do topo: começar, continuar ou rever (curso concluído). */
export function courseAction(course: Pick<StudyCourseDetailView, 'progress'>): string {
  if (course.progress.totalLessons > 0 && course.progress.percent >= 100) return 'Ver de novo'
  return course.progress.completedLessons > 0 ? 'Continuar' : 'Começar'
}

export function CursoView({ data }: { data: CursoData }) {
  const back = sectionBack(data.section)
  if (data.state === 'forbidden')
    return (
      <>
        <PageHead title={KIND[data.section]} crumb={back} />
        <EmptyCard
          title="Este curso não abre para a sua conta agora"
          text={
            data.section === 'formacao'
              ? 'As trilhas da formação abrem para a equipe da escola enquanto o contrato estiver em vigor. Se a sua escola tem contrato, fale com a gestão.'
              : 'Os cursos da Jornada abrem na sua Jornada do professor enquanto o contrato da escola estiver em vigor. Se a sua escola tem contrato, fale com a gestão.'
          }
          action={
            <a className="escola-btn2" href={back.href}>
              {back.label}
            </a>
          }
        />
      </>
    )
  if (data.state === 'locked')
    return (
      <>
        <PageHead title={KIND[data.section]} crumb={back} />
        <EmptyCard
          title={data.lock.title}
          text={data.lock.message}
          action={
            <a className="escola-btn2" href={back.href}>
              {back.label}
            </a>
          }
        />
      </>
    )
  if (data.state === 'error')
    return (
      <>
        <PageHead title={KIND[data.section]} crumb={back} />
        <ErrorCard title="O curso não carregou agora." />
      </>
    )

  const { course, section } = data
  const next = nextLessonOf(course)
  const numbers = lessonNumbers(course.modules)
  const materials = new Set(course.materialLessonIds ?? [])
  const { progress } = course
  const href = (lesson: LessonOutlineView) => escolaLessonHref(section, course.slug, lesson.id)
  return (
    <>
      <PageHead
        title={course.title}
        subtitle={course.subtitle ?? undefined}
        crumb={back}
        actions={
          next ? (
            <a className="escola-btn" href={href(next.lesson)}>
              {courseAction(course)}
            </a>
          ) : null
        }
      />
      <div className="escola-cols">
        <div className="escola-wide">
          {course.modules.length === 0 ? (
            <EmptyCard
              title="As aulas deste curso ainda não estão no ar"
              text="Elas aparecem aqui assim que a equipe do Sistema Zero publicar."
            />
          ) : (
            course.modules.map((module, moduleIndex) => {
              const done = moduleDoneCount(module)
              return (
                <section
                  className="escola-card"
                  key={module.id}
                  aria-labelledby={`curso-modulo-${module.id}`}
                >
                  <div className="escola-spread">
                    <h2 id={`curso-modulo-${module.id}`}>
                      {`${moduleNumber(moduleIndex)}. ${module.title}`}
                    </h2>
                    <Chip
                      tone={
                        module.lessons.length > 0 && done === module.lessons.length ? 'ok' : 'mute'
                      }
                    >
                      {`${done} de ${module.lessons.length}`}
                    </Chip>
                  </div>
                  {module.summary ? <p className="escola-sm escola-sub">{module.summary}</p> : null}
                  <div>
                    {module.lessons.map((lesson) => {
                      const here = next?.lesson.id === lesson.id && !lesson.completed
                      return (
                        <div className="escola-les" key={lesson.id}>
                          <span
                            className="escola-dot"
                            data-state={lesson.completed ? 'done' : here ? 'now' : undefined}
                            aria-hidden="true"
                          >
                            {numbers.get(lesson.id)}
                          </span>
                          <div className="escola-grow">
                            <p className="escola-b">{lesson.title}</p>
                            <p className="escola-sm escola-sub">
                              {lessonState(lesson, here)}
                              {materials.has(lesson.id) ? ' · material de apoio' : ''}
                            </p>
                          </div>
                          {lesson.locked ? (
                            <Chip tone="mute">Travada</Chip>
                          ) : (
                            <a
                              className={lesson.completed ? 'escola-btn2' : 'escola-btn'}
                              data-size="sm"
                              href={href(lesson)}
                              aria-current={here ? 'step' : undefined}
                            >
                              {lesson.completed ? 'Ver aula' : 'Fazer a aula'}
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })
          )}
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="curso-progresso">
            <h3 id="curso-progresso">Seu progresso</h3>
            <ProgressBar
              value={progress.completedLessons}
              max={progress.totalLessons}
              label={`${progress.completedLessons} de ${progress.totalLessons} aulas de ${course.title}`}
            />
            <p className="escola-sm escola-sub">
              {`${progress.completedLessons} de ${progress.totalLessons} ${progress.totalLessons === 1 ? 'aula concluída' : 'aulas concluídas'}`}
            </p>
          </section>
          {course.description ? (
            <section className="escola-card" aria-labelledby="curso-sobre">
              <h3 id="curso-sobre">Sobre o curso</h3>
              <p className="escola-sm escola-sub">{course.description}</p>
            </section>
          ) : null}
          <section className="escola-card" aria-labelledby="curso-conta">
            {section === 'formacao' ? (
              <>
                <h3 id="curso-conta">Certificado</h3>
                <p className="escola-sm escola-sub">
                  Cada trilha concluída gera um certificado de formação com o seu nome, para você
                  baixar na Formação.
                </p>
              </>
            ) : (
              <>
                <h3 id="curso-conta">Sua Jornada do professor</h3>
                <p className="escola-sm escola-sub">
                  Você faz as aulas como o aluno vai fazer, com as mesmas ferramentas. Seus projetos
                  ficam com você: a escola não vê.
                </p>
              </>
            )}
            <a className="escola-link" href={back.href}>
              {back.label}
            </a>
          </section>
        </div>
      </div>
    </>
  )
}
