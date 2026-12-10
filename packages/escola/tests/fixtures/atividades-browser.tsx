import { AtividadesView } from '../../src/components/screens/atividades-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P3 Atividades: a Biblioteca Escolar do 5º A e do 5º B; `?sem=1` a turma sem a biblioteca.
const query = new URLSearchParams(window.location.search)
const sem = query.get('sem') === '1'
mountEscolaScreen(
  <AtividadesView
    data={{
      library: sem ? null : data.library,
      classes: sem ? [data.sixth] : data.myClasses,
      activities: [data.open5A],
      selectedId: query.get('atividade'),
      time: query.get('tempo'),
      classId: null,
    }}
  />,
  { pathname: '/atividades', role: 'professor', personName: 'Paula' },
)
