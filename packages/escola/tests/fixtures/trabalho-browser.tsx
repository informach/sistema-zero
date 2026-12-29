import { TrabalhoView } from '../../src/components/screens/trabalho-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P8 Trabalho do aluno: o Theo na aula 3 do 5º B, com os recados.
const recipient = data.detail5B.recipients[5]
if (!recipient) throw new Error('fixture')
mountEscolaScreen(
  <TrabalhoView
    data={{
      now: '2027-03-10T15:00:00.000Z',
      activity: data.detail5B,
      recipient,
      row: data.results5B.rows[5] ?? null,
      thread: data.thread,
      markRead: true,
    }}
  />,
  {
    pathname: `/atividades/${data.ATIVIDADE_5B}/alunos/${data.THEO}`,
    role: 'professor',
    personName: 'Paula',
  },
)
