import { SoProfessoresView } from '../../src/components/screens/unidade-screens'
import { mountEscolaScreen } from './escola-frame'
import { unitData } from './unidade-data'

// G4 A unidade usando só com professores: as 20 vagas dos alunos reservadas no plano.
mountEscolaScreen(
  <SoProfessoresView
    data={unitData({
      schoolName: 'Colégio Jacarandá',
      personName: 'Sérgio',
      seats: { contracted: 20, used: 0, reserved: 0, free: 20 },
      teachers: { active: 4, invited: 0, max: 4 },
      counts: { solicitada: 0, ativa: 0, arquivada: 0 },
      classes: [],
      activities: [],
    })}
  />,
  { pathname: '/unidade' },
)
