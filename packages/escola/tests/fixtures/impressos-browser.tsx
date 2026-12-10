import { ImpressosView } from '../../src/components/screens/impressos-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G10 Bilhetes e crachás: a turma escolhida; `?vazio=1` sem turma com alunos.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(
  <ImpressosView
    data={{
      schoolName: 'Escola Ipê Amarelo',
      classes: vazio ? [] : data.classes,
      classId: data.T5B,
      enrollmentIds: [],
    }}
  />,
  { pathname: '/alunos/impressos' },
)
