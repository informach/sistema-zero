import { MinhasTurmasView } from '../../src/components/screens/minhas-turmas-screen'
import { progressSummary, teacherAttention } from '../../src/lib/teaching'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P1 Minhas turmas: as duas turmas da Paula com o andamento; `?vazio=1` sem turma.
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
      attention: vazio
        ? { toLook: [], unread: [] }
        : teacherAttention([
            { activity: data.open5A, results: data.results5A },
            { activity: data.open5B, results: data.results5B },
          ]),
      before: vazio
        ? null
        : { lessonId: data.AULA_3, number: 3, courseTitle: 'A Chave do Farol', minutes: 40 },
      formation: {
        title: 'Mediador de criação',
        done: 1,
        total: 4,
        next: 'Perguntar em vez de resolver',
      },
    }}
  />,
  { pathname: '/turmas', role: 'professor', personName: 'Paula' },
)
