import { EquipeView } from '../../src/components/screens/equipe-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G6 Equipe: as pessoas, o convite e tirar da equipe.
mountEscolaScreen(
  <EquipeView
    data={{
      userId: data.RENATA,
      people: data.people,
      classes: data.classes,
      teachers: { active: 3, invited: 1, max: 4 },
    }}
  />,
  { pathname: '/equipe' },
)
