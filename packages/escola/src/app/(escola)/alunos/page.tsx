import { AlunosView, type StudentsFilter } from '@/components/screens/alunos-screen'
import { requireEscolaSection } from '@/server/escola'
import { currentYear, readClasses, readStudents, readYears } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Alunos e famílias' }

type Search = Record<'situacao' | 'turma' | 'aluno' | 'depois', string | string[] | undefined>

const FILTERS: readonly StudentsFilter[] = ['ativa', 'solicitada', 'encerrada']

/** G9 Alunos e famílias (gestão e coordenação), com os filtros no endereço. */
export default async function AlunosPage({ searchParams }: { searchParams: Promise<Search> }) {
  const access = await requireEscolaSection('alunos')
  if (!access) return null
  const id = access.link.institutionId
  const params = await searchParams
  const text = (value: string | string[] | undefined) => (typeof value === 'string' ? value : null)
  const filter = (FILTERS as readonly string[]).includes(text(params.situacao) ?? '')
    ? (text(params.situacao) as StudentsFilter)
    : 'abertas'
  const classId = isUuid(text(params.turma)) ? (text(params.turma) as string).toLowerCase() : null
  const selectedId = isUuid(text(params.aluno))
    ? (text(params.aluno) as string).toLowerCase()
    : null
  const cursor = text(params.depois)?.slice(0, 1000) ?? undefined
  const years = await readYears(id)
  const year = years.ok ? currentYear(years.data.years) : null
  const [students, classes] = await Promise.all([
    readStudents(id, classId ?? undefined, filter === 'abertas' ? undefined : filter, cursor),
    readClasses(id, year?.id),
  ])
  return (
    <AlunosView
      data={{
        students: students.ok ? students.data.students : null,
        counts: students.ok ? students.data.counts : null,
        nextCursor: students.ok ? students.data.nextCursor : null,
        classes: classes.ok ? classes.data.classes : null,
        filter,
        classId,
        selectedId,
      }}
    />
  )
}
