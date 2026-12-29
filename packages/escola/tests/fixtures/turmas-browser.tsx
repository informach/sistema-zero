import { TurmasView } from '../../src/components/screens/turmas-screen'
import { teacherOptions } from '../../src/lib/school-classes'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G7 Turmas: as turmas do ano e criar turma; `?vazio=1` sem ano letivo.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(
  <TurmasView
    data={{
      now: data.NOW,
      year: vazio ? null : data.year,
      yearsRead: true,
      classes: vazio ? [] : data.classes,
      teachers: teacherOptions(data.people),
    }}
  />,
  { pathname: '/turmas' },
)
