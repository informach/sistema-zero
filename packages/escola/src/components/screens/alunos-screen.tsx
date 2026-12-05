import {
  INSTITUTION_GRADE_LABELS,
  SCHOOL_ENROLLMENT_END_REASON_LABELS,
  SCHOOL_ZAPPY_RULE_LABELS,
  type SchoolClassView,
  type SchoolEnrollmentView,
  type SchoolStudentView,
  schoolBadgeNickname,
} from '@sistemazero/core/institutions'
import { firstName, formatDay, formatShortDay, initialOf } from '@/lib/escola-format'
import { Chip, type ChipTone, EmptyCard, ErrorCard, Line, PageHead, Tip } from '../escola-ui'
import { ClassFilter, StudentActions } from './alunos-actions'

/**
 * G9 Alunos e famílias (gestão e coordenação): os alunos com a matrícula de agora, os filtros por
 * situação e turma, e o aluno escolhido com o que dá para fazer (abrir o acesso, reimprimir o
 * crachá, mudar de turma, encerrar a matrícula).
 */
export type StudentsFilter = 'abertas' | 'ativa' | 'solicitada' | 'encerrada'

export interface StudentsData {
  students: SchoolStudentView[] | null
  counts: { solicitada: number; ativa: number; arquivada: number } | null
  nextCursor: string | null
  classes: SchoolClassView[] | null
  filter: StudentsFilter
  classId: string | null
  selectedId: string | null
}

export function enrollmentChip(enrollment: SchoolEnrollmentView | null): {
  tone: ChipTone
  text: string
} {
  if (!enrollment) return { tone: 'mute', text: 'Sem matrícula' }
  if (enrollment.status === 'ativa')
    return {
      tone: 'ok',
      text: enrollment.activatedAt
        ? `Ativa desde ${formatShortDay(enrollment.activatedAt)}`
        : 'Ativa',
    }
  if (enrollment.status === 'solicitada') return { tone: 'wait', text: 'Esperando o acesso' }
  return {
    tone: 'mute',
    text: enrollment.endedAt ? `Encerrada em ${formatShortDay(enrollment.endedAt)}` : 'Encerrada',
  }
}

function hrefWith(
  data: StudentsData,
  change: Partial<Record<'situacao' | 'turma' | 'aluno' | 'depois', string | null>>,
) {
  const params = new URLSearchParams()
  const situacao =
    'situacao' in change ? change.situacao : data.filter === 'abertas' ? null : data.filter
  const turma = 'turma' in change ? change.turma : data.classId
  const aluno = 'aluno' in change ? change.aluno : null
  if (situacao) params.set('situacao', situacao)
  if (turma) params.set('turma', turma)
  if (aluno) params.set('aluno', aluno)
  if (change.depois) params.set('depois', change.depois)
  const query = params.toString()
  return query ? `/alunos?${query}` : '/alunos'
}

const PILLS: {
  filter: StudentsFilter
  label: string
  count: (c: NonNullable<StudentsData['counts']>) => number
}[] = [
  { filter: 'abertas', label: 'Todos', count: (c) => c.ativa + c.solicitada },
  { filter: 'ativa', label: 'Com acesso', count: (c) => c.ativa },
  { filter: 'solicitada', label: 'Esperando o acesso', count: (c) => c.solicitada },
  { filter: 'encerrada', label: 'Saíram', count: (c) => c.arquivada },
]

export function AlunosView({ data }: { data: StudentsData }) {
  const counts = data.counts
  const open = counts ? counts.ativa + counts.solicitada : null
  const selected = data.students?.find((s) => s.registrationId === data.selectedId) ?? null
  const activeClasses = data.classes?.filter((c) => c.status === 'ativa') ?? []
  const printHref = data.classId ? `/alunos/impressos?turma=${data.classId}` : '/alunos/impressos'
  return (
    <>
      <PageHead
        title="Alunos e famílias"
        subtitle={
          counts && open !== null
            ? `${open === 1 ? '1 aluno' : `${open} alunos`} · ${counts.solicitada === 1 ? '1 esperando o acesso' : `${counts.solicitada} esperando o acesso`}`
            : undefined
        }
        actions={
          <>
            <a className="escola-btn2" href="/alunos/importar">
              Importar alunos
            </a>
            <a className="escola-btn" data-tone="brand" href={printHref}>
              Imprimir bilhetes e crachás
            </a>
          </>
        }
      />
      {data.students === null ? (
        <ErrorCard title="Os alunos não carregaram agora." />
      ) : (
        <>
          <div className="escola-spread">
            <nav className="escola-pills" aria-label="Situação da matrícula">
              {PILLS.map((pill) => (
                <a
                  key={pill.filter}
                  className="escola-pill"
                  aria-current={data.filter === pill.filter}
                  href={hrefWith(data, {
                    situacao: pill.filter === 'abertas' ? null : pill.filter,
                  })}
                >
                  {pill.label}
                  {counts ? ` · ${pill.count(counts)}` : ''}
                </a>
              ))}
            </nav>
            <ClassFilter
              classes={activeClasses.map((c) => ({ id: c.id, name: c.name }))}
              value={data.classId}
              baseHref={hrefWith(data, { turma: null })}
            />
          </div>
          <div className="escola-cols">
            <div className="escola-wide">
              {data.students.length === 0 ? (
                <EmptyCard
                  title={
                    data.filter === 'abertas' && !data.classId
                      ? 'Nenhum aluno ainda'
                      : 'Ninguém neste filtro'
                  }
                  text={
                    data.filter === 'abertas' && !data.classId
                      ? 'Os alunos entram pela planilha da secretaria, com prévia antes de salvar.'
                      : 'Troque a situação ou a turma para ver outros alunos.'
                  }
                  action={
                    data.filter === 'abertas' && !data.classId ? (
                      <a className="escola-btn" href="/alunos/importar">
                        Importar alunos
                      </a>
                    ) : undefined
                  }
                />
              ) : (
                <section className="escola-card" aria-label="Alunos">
                  <div className="escola-scroll">
                    <table className="escola-table">
                      <thead>
                        <tr>
                          <th scope="col">Aluno</th>
                          <th scope="col">Turma</th>
                          <th scope="col">Matrícula</th>
                          <th scope="col">Responsável no cadastro</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.students.map((student) => {
                          const chip = enrollmentChip(student.enrollment)
                          const current = student.registrationId === data.selectedId
                          return (
                            <tr
                              key={student.registrationId}
                              aria-current={current ? 'true' : undefined}
                            >
                              <td>
                                <a
                                  className="escola-link"
                                  href={hrefWith(data, { aluno: student.registrationId })}
                                >
                                  {student.fullName}
                                </a>
                                <br />
                                <span className="escola-sm escola-sub">
                                  Crachá: {schoolBadgeNickname(student.fullName)}
                                </span>
                              </td>
                              <td>{student.enrollment?.className ?? ''}</td>
                              <td>
                                <Chip tone={chip.tone}>{chip.text}</Chip>
                              </td>
                              <td className={student.guardianEmail ? undefined : 'escola-sub'}>
                                {student.guardianEmail ?? 'sem e-mail'}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {data.nextCursor ? (
                    <a className="escola-link" href={hrefWith(data, { depois: data.nextCursor })}>
                      Ver mais alunos
                    </a>
                  ) : null}
                </section>
              )}
            </div>
            <div className="escola-narrow">
              {selected ? (
                <StudentCard student={selected} classes={activeClasses} />
              ) : (
                <section className="escola-card">
                  <p className="escola-sub">
                    Escolha um aluno na lista para ver a matrícula e o que dá para fazer.
                  </p>
                </section>
              )}
              <section className="escola-card">
                <h3>Encerrar a matrícula</h3>
                <p className="escola-sm escola-sub">
                  Libera a vaga no mesmo dia. O aluno deixa de ver as atividades da escola, e tudo o
                  que ele criou continua com a família. Os registros da matrícula encerrada ficam
                  guardados por 90 dias e depois são apagados.
                </p>
              </section>
            </div>
          </div>
        </>
      )}
    </>
  )
}

function StudentCard({
  student,
  classes,
}: {
  student: SchoolStudentView
  classes: SchoolClassView[]
}) {
  const enrollment = student.enrollment
  const klass = classes.find((c) => c.id === enrollment?.classId) ?? null
  const chip = enrollmentChip(enrollment)
  const nick = schoolBadgeNickname(student.fullName)
  return (
    <section className="escola-card" aria-labelledby="aluno-escolhido">
      <div className="escola-row" style={{ paddingTop: 0 }}>
        <span className="escola-avatar-lg" aria-hidden="true">
          {initialOf(student.fullName)}
        </span>
        <div className="escola-grow">
          <h2 id="aluno-escolhido">{student.fullName}</h2>
          <p className="escola-sm escola-sub">
            Crachá: {nick}
            {enrollment ? ` · ${enrollment.className}` : ''} · nasceu em{' '}
            {formatDay(student.birthDate)}
          </p>
        </div>
      </div>
      <Line label="Matrícula">
        <Chip tone={chip.tone}>{chip.text}</Chip>
      </Line>
      <Line label="Responsável no cadastro">{student.guardianEmail ?? 'Sem e-mail'}</Line>
      {klass ? (
        <Line label="Conversa com o Zappy">
          {`${SCHOOL_ZAPPY_RULE_LABELS[klass.zappy]} (${INSTITUTION_GRADE_LABELS[klass.grade]})`}
        </Line>
      ) : null}
      {enrollment?.status === 'encerrada' ? (
        <p className="escola-sm escola-sub">
          {enrollment.endedReason
            ? `${SCHOOL_ENROLLMENT_END_REASON_LABELS[enrollment.endedReason]}. `
            : ''}
          {enrollment.deleteAfter
            ? `Os registros desta matrícula saem em ${formatDay(enrollment.deleteAfter)}.`
            : ''}
        </p>
      ) : enrollment ? (
        <StudentActions
          enrollmentId={enrollment.id}
          status={enrollment.status === 'solicitada' ? 'solicitada' : 'ativa'}
          name={firstName(student.fullName)}
          classId={enrollment.classId}
          classes={classes
            .filter((c) => c.id !== enrollment.classId)
            .map((c) => ({ id: c.id, name: c.name }))}
        />
      ) : null}
      <Tip>
        A escola vê o que {firstName(student.fullName)} fez nas atividades da escola. O que faz em
        casa fica com a família. Reimprimir o crachá cancela o anterior.
      </Tip>
    </section>
  )
}
