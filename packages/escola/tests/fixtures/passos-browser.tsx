import { PassosView } from '../../src/components/screens/unidade-screens'
import { mountEscolaScreen } from './escola-frame'
import { unitData } from './unidade-data'

// G2 Primeiros passos: a unidade em implantação (turmas criadas, ninguém importado, sem tablet).
mountEscolaScreen(
  <PassosView
    data={unitData({ counts: { solicitada: 0, ativa: 0, arquivada: 0 }, devices: [] })}
  />,
  { pathname: '/unidade' },
)
