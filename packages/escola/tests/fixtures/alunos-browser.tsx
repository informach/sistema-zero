import { AlunosView, type StudentsFilter } from '../../src/components/screens/alunos-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G9 Alunos e famílias: a lista, os filtros e o aluno escolhido (`?aluno=`).
const params = new URLSearchParams(window.location.search)
mountEscolaScreen(
  <AlunosView
    data={{
      students: data.students,
      counts: { solicitada: 1, ativa: 3, arquivada: 1 },
      nextCursor: null,
      classes: data.classes,
      filter: (params.get('situacao') as StudentsFilter | null) ?? 'abertas',
      classId: params.get('turma'),
      selectedId: params.get('aluno'),
    }}
  />,
  { pathname: '/alunos' },
)
