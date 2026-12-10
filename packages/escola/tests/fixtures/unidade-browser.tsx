import { UnidadeView } from '../../src/components/screens/unidade-screens'
import { mountEscolaScreen } from './escola-frame'
import { unitData } from './unidade-data'

// G3 Visão da unidade: a escola em uso; `?falha=1` mostra as partes que não carregaram.
const falha = new URLSearchParams(window.location.search).get('falha') === '1'
mountEscolaScreen(
  <UnidadeView
    data={unitData(falha ? { classes: null, activities: null, devices: null, people: null } : {})}
  />,
  { pathname: '/unidade' },
)
