import { EmSalaView } from '../../src/components/screens/em-sala-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P6 Em sala (6º A): a aula aberta com o Zappy; `?sem-aula=1` começar a aula.
const semAula = new URLSearchParams(window.location.search).get('sem-aula') === '1'
const activity = { ...data.open5B, classId: data.T6A, className: '6º A' }
mountEscolaScreen(
  <EmSalaView
    data={{
      klass: data.sixth,
      today: 'Terça, 9 de março',
      session: semAula ? null : data.session,
      activities: [activity],
      activity: semAula ? null : activity,
      results: semAula ? null : data.results5B,
    }}
  />,
  { pathname: `/turmas/${data.T6A}/aula`, role: 'professor', personName: 'Paula' },
)
