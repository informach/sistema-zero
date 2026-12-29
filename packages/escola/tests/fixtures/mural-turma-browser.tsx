import { TurmaView } from '../../src/components/screens/turma-screen'
import { mountEscolaScreen } from './escola-frame'
import { review } from './mural-data.mjs'
import * as data from './professor-data'

// C4, P2 A turma (5º B), aba "Mural da turma": dois jogos esperando a Paula, um que mudou depois
// do envio e um no mural da escola.
mountEscolaScreen(
  <TurmaView
    data={{
      klass: data.myClasses[1] as never,
      schoolName: 'Escola Ipê Amarelo',
      tab: 'mural',
      open: null,
      drafts: [],
      ended: [],
      students: null,
      wall: review,
    }}
  />,
  { pathname: `/turmas/${data.T5B}`, role: 'professor', personName: 'Paula' },
)
