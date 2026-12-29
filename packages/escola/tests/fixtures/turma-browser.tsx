import { TurmaView } from '../../src/components/screens/turma-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P2 A turma (5º B): a atividade atribuída, os rascunhos e as anteriores; `?parte=alunos` a aba Alunos.
const alunos = new URLSearchParams(window.location.search).get('parte') === 'alunos'
mountEscolaScreen(
  <TurmaView
    data={{
      klass: data.myClasses[1] as never,
      schoolName: 'Escola Ipê Amarelo',
      tab: alunos ? 'alunos' : 'atividades',
      open: { activity: data.open5B, results: data.results5B },
      drafts: [data.draft5B],
      ended: [data.ended5B],
      students: alunos ? data.roster : null,
    }}
  />,
  { pathname: `/turmas/${data.T5B}`, role: 'professor', personName: 'Paula' },
)
