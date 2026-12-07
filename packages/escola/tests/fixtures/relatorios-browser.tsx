import { RelatoriosView } from '../../src/components/screens/relatorios-screen'
import { aggregateReport } from '../../src/lib/school-report'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G12 Relatórios (prancha Esc-Relatorio): as habilidades com o filtro (`?componente=`), com dados de
// exemplo.
const params = new URLSearchParams(window.location.search)
const row = (id: string, progress: 'concluiu' | 'em_andamento' | 'nao_comecou') => ({
  enrollmentId: id,
  name: id,
  active: true,
  progress,
  label: progress,
  objectives: null,
  completedAt: null,
  updatedAt: null,
  unreadMessages: 0,
})
const report = aggregateReport({
  schoolName: 'Escola Ipê Amarelo',
  className: '4º A',
  students: 24,
  from: '2027-02-02',
  to: '2027-03-12',
  activities: [
    {
      activity: data.activities[0]!,
      rows: [row('a', 'concluiu'), row('b', 'em_andamento'), row('c', 'nao_comecou')],
    },
  ],
  refs: new Map([
    [
      data.activities[0]!.content.id,
      {
        refs: [
          {
            code: 'EF04CO01',
            text: 'Reconhecer e usar sequências de passos para resolver problemas, em linguagem oral, escrita ou pictográfica.',
            position: 0,
          },
        ],
        socioSkills: ['persistir-diante-do-erro' as const],
      },
    ],
  ]),
  challengeContent: new Set<string>(),
})
mountEscolaScreen(
  <RelatoriosView
    data={{
      classes: data.classes.map((c) => ({ id: c.id, name: c.name, ageBand: c.ageBand })),
      classId: data.T4A,
      from: '2027-02-02',
      to: '2027-03-12',
      periods: [
        { label: '1º trimestre', from: '2027-02-02', to: '2027-03-12' },
        { label: 'Ano todo', from: '2027-02-02', to: '2027-03-12' },
      ],
      filter: params.get('componente'),
      report,
      error: null,
    }}
  />,
  { pathname: '/relatorios' },
)
