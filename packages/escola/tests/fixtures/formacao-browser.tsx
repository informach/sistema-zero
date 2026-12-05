import { FormacaoView } from '../../src/components/screens/formacao-screen'
import { mountEscolaScreen } from './escola-frame'
import * as data from './professor-data'

// P9 Formação: as trilhas, os encontros e o certificado; `?vazio=1` sem trilha publicada.
const vazio = new URLSearchParams(window.location.search).get('vazio') === '1'
mountEscolaScreen(
  <FormacaoView
    data={{
      courses: vazio ? [] : data.formation,
      meetings: data.meetings,
      journey: { stage: 'Faísca', done: 2, total: 8 },
      certificates: vazio ? [] : (data.certificates as never),
    }}
  />,
  { pathname: '/formacao', role: 'professor', personName: 'Paula' },
)
