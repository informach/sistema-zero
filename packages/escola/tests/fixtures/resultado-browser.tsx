import { ResultadoView } from '../../src/components/screens/resultado-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P7 Resultado da atividade: a aula 3 no 5º B; `?filtro=olhar` e `?rascunho=1`.
const query = new URLSearchParams(window.location.search)
const rascunho = query.get('rascunho') === '1'
mountEscolaScreen(
  <ResultadoView
    data={{
      activity: rascunho ? data.draftDetail : data.detail5B,
      results: rascunho ? null : data.results5B,
      lesson: data.lessonCard,
      filter: query.get('filtro') === 'olhar' ? 'olhar' : 'todos',
      classReachable: true,
    }}
  />,
  { pathname: `/atividades/${data.ATIVIDADE_5B}`, role: 'professor', personName: 'Paula' },
)
