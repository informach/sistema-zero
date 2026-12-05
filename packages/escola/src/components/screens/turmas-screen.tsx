import {
  SCHOOL_CLASS_SHIFT_LABELS,
  SCHOOL_ZAPPY_RULE_LABELS,
  type SchoolClassView,
  type SchoolYearView,
} from '@sistemazero/core/institutions'
import { joinNames, plural } from '@/lib/escola-format'
import { classesSummary, type TeacherOption, teachersOf } from '@/lib/school-classes'
import { Chip, EmptyCard, ErrorCard, Line, PageHead } from '../escola-ui'
import { ClassActions, CreateClassForm, CreateYearForm } from './turmas-actions'

/**
 * G7 Turmas (gestão e coordenação): as turmas do ano letivo com quem dá aula, os alunos, a regra do
 * Zappy e a Biblioteca Escolar; criar turma; a planilha das turmas do ano para baixar.
 */
export interface ClassesData {
  now: string
  year: SchoolYearView | null
  /** `false` quando os anos letivos não carregaram. */
  yearsRead: boolean
  classes: SchoolClassView[] | null
  teachers: TeacherOption[] | null
}

export function TurmasView({ data }: { data: ClassesData }) {
  const year = data.year
  if (!data.yearsRead)
    return (
      <>
        <PageHead title="Turmas" />
        <ErrorCard title="As turmas não carregaram agora." />
      </>
    )
  if (!year)
    return (
      <>
        <PageHead title="Turmas" subtitle="Comece pelo ano letivo: as turmas ficam dentro dele." />
        <div className="escola-cols">
          <div className="escola-wide">
            <EmptyCard
              title="Nenhum ano letivo ainda"
              text="Crie o ano letivo com o começo e o fim das aulas. Depois, crie as turmas e escolha quem dá aula em cada uma."
            />
          </div>
          <div className="escola-narrow">
            <CreateYearForm defaultLabel={data.now.slice(0, 4)} />
          </div>
        </div>
      </>
    )
  const classes = data.classes
  const active = classes?.filter((c) => c.status === 'ativa') ?? []
  const summary = classesSummary(classes ?? [])
  return (
    <>
      <PageHead
        title="Turmas"
        subtitle={`Ano letivo de ${year.label} · ${plural(summary.classes, 'turma', 'turmas')} · ${plural(summary.students, 'aluno', 'alunos')}`}
        actions={
          <a className="escola-btn2" href="/alunos/importar">
            Importar alunos
          </a>
        }
      />
      <div className="escola-cols">
        <div className="escola-wide">
          {classes === null ? (
            <ErrorCard title="As turmas não carregaram agora." />
          ) : active.length === 0 ? (
            <EmptyCard
              title="Nenhuma turma neste ano letivo"
              text="Crie a primeira turma ao lado. Cabem até 40 alunos por turma."
            />
          ) : (
            <div className="escola-g2">
              {active.map((klass) => {
                const teachers = teachersOf(klass)
                return (
                  <section
                    className="escola-card"
                    key={klass.id}
                    aria-labelledby={`turma-${klass.id}`}
                  >
                    <div className="escola-spread">
                      <h2 id={`turma-${klass.id}`}>{klass.name}</h2>
                      <Chip tone="mute">{SCHOOL_CLASS_SHIFT_LABELS[klass.shift]}</Chip>
                    </div>
                    <Line label="Quem dá aula">
                      {teachers.length ? joinNames(teachers) : 'Ninguém ainda'}
                    </Line>
                    <Line label="Alunos">{`${klass.students} de ${klass.capacity}`}</Line>
                    <Line label="Conversa com o Zappy">
                      {SCHOOL_ZAPPY_RULE_LABELS[klass.zappy]}
                    </Line>
                    <Line label="Biblioteca Escolar">
                      {klass.libraryCovered ? 'Contratada' : 'Não contratada'}
                    </Line>
                    <a className="escola-link" href={`/turmas/${klass.id}`}>
                      Abrir a turma
                    </a>
                    <ClassActions klass={klass} teachers={data.teachers} />
                  </section>
                )
              })}
            </div>
          )}
          <section className="escola-card" aria-labelledby="turmas-fim">
            <div className="escola-spread">
              <h2 id="turmas-fim">Fim do ano letivo</h2>
              <Chip tone="mute">{`Termina em ${year.endsOn.split('-').reverse().join('/')}`}</Chip>
            </div>
            <p className="escola-sub">
              No fim do ano você monta as turmas do ano seguinte. Quem continua na escola só muda de
              turma e leva tudo junto. As turmas que se encerram têm os registros apagados 90 dias
              depois; antes disso, a escola baixa a planilha das turmas. O que cada aluno criou
              continua com a família.
            </p>
            <div className="escola-wrap">
              <a className="escola-btn2" href={`/api/escola/anos/${year.id}/planilha`} download>
                Baixar a planilha das turmas
              </a>
            </div>
          </section>
        </div>
        <div className="escola-narrow">
          <CreateClassForm schoolYearId={year.id} teachers={data.teachers} />
        </div>
      </div>
    </>
  )
}
