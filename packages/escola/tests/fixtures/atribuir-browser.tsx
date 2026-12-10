import { AtribuirView } from '../../src/components/screens/atribuir-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P5 Atribuir atividade: a Biblioteca Escolar para o 5º A (a turma toda ou alguns alunos).
mountEscolaScreen(
  <AtribuirView
    data={{
      state: 'pronto',
      content: {
        kind: 'biblioteca_atividade',
        id: data.GRUPOS,
        label: 'Biblioteca Escolar · Grupos que multiplicam',
        title: 'Grupos que multiplicam',
        meta: '40 min · tablet',
        tabletCompletion: null,
        tablet: true,
      },
      classes: data.myClasses.map((c) => ({ id: c.id, name: c.name, students: c.students })),
      classId: data.T5A,
      students: data.roster,
      baseHref: `/atividades/atribuir?atividade=${data.GRUPOS}`,
    }}
  />,
  { pathname: '/atividades/atribuir', role: 'professor', personName: 'Paula' },
)
