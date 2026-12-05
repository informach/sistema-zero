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
      // Revisão da A4: as aulas que abrem para a conta (as feitas e a próxima de cada curso).
      open: [data.AULA_1, data.AULA_2, data.AULA_3, data.AULA_ILHA],
    }}
  />,
  { pathname: '/jornada', role: 'professor', personName: 'Paula' },
)
