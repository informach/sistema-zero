import { JornadaView } from '../../src/components/screens/jornada-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P4 Jornada: o Faísca com a trilha 2D e 3D, a Jornada do professor e o cartão da aula 3.
mountEscolaScreen(
  <JornadaView
    data={{
      journey: data.journey,
      lesson: data.lessonCard,
      use: {
        [data.AULA_1]: { assigned: ['5º A', '5º B'], running: [] },
        [data.AULA_3]: { assigned: ['5º B'], running: ['5º B'] },
      },
      classId: null,
    }}
  />,
  { pathname: '/jornada', role: 'professor', personName: 'Paula' },
)
