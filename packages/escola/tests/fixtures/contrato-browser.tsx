import { ContratoView } from '../../src/components/screens/contrato-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G5 Contrato e vagas: em vigor com as cobranças; `?vazio=1` sem contrato em vigor.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(
  <ContratoView
    data={{
      now: data.NOW,
      yearLabel: '2027',
      contract: vazio ? null : data.contract,
      contractRead: true,
      charges: vazio ? [] : data.charges,
      classes: data.classes,
    }}
  />,
  { pathname: '/contrato' },
)
