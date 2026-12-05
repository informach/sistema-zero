import { TabletsView } from '../../src/components/screens/tablets-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G11 Tablets da escola: a lista com cada situação; `?vazio=1` sem tablet.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(<TabletsView data={{ now: data.NOW, devices: vazio ? [] : data.devices }} />, {
  pathname: '/tablets',
})
