import { MinhasTurmasView } from '../../src/components/screens/minhas-turmas-screen'
import { formationFocus, progressSummary, teacherAttention } from '../../src/lib/teaching'
import { mountEscolaScreen } from './escola-frame'
import { attention as wallAttention } from './mural-data.mjs'
import * as data from './professor-data'

// P1 Minhas turmas: as duas turmas da Paula com o andamento e os jogos esperando o mural (C4);
// `?vazio=1` sem turma.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(
  <MinhasTurmasView
    data={{
      today: 'Terça, 9 de março',
      personName: 'Paula',
      schoolName: 'Escola Ipê Amarelo',
      cards: vazio
        ? []
        : [
            {
              klass: data.myClasses[0] as never,
              activity: data.open5A,
              summary: progressSummary(data.results5A),
            },
            {
              klass: data.myClasses[1] as never,
              activity: data.open5B,
              summary: progressSummary(data.results5B),
            },
          ],
      attention: teacherAttention(vazio ? { items: [] } : data.attention),
      attentionPartial: false,
      wall: vazio ? { pending: 0, classes: [] } : wallAttention,
      before: vazio
        ? null
        : {
            lessonId: data.AULA_3,
            courseSlug: 'a-chave-do-farol',
            number: 3,
            courseTitle: 'A Chave do Farol',
            minutes: 40,
            open: true,
          },
      formation: formationFocus(data.formation),
    }}
  />,
  { pathname: '/turmas', role: 'professor', personName: 'Paula' },
)
