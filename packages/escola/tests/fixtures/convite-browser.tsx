import { InviteView } from '../../src/components/screens/convite-screen'
import { mountEscolaScreen } from './escola-frame'

// G1 Aceitar o convite: o convite válido, o vencido (`?estado=expired`) e o que não existe.
const state = new URLSearchParams(window.location.search).get('estado')
mountEscolaScreen(
  state === 'not_found' ? (
    <InviteView state={{ kind: 'not_found' }} />
  ) : (
    <InviteView
      state={{
        kind: 'ok',
        token: 'a'.repeat(43),
        invitation: {
          institutionName: 'Escola Ipê Amarelo',
          institutionKind: 'escola',
          role: 'gestao',
          emailHint: 're***@ipeamarelo.edu.br',
          state: state === 'expired' ? 'expired' : 'valid',
          unitName: 'Unidade Centro',
          expiresAt: '2026-12-18T15:00:00.000Z',
        },
      }}
    />
  ),
  { pathname: '/convite/instituicao', shell: false },
)
