import { createRoot } from 'react-dom/client'
import { BoasVindasTopo } from '../../src/app/boas-vindas/boas-vindas-topo'
import { WelcomeClient } from '../../src/app/boas-vindas/welcome-client'
import { boasVindasCurso } from '../../src/lib/entrada-curso'
import { safeLoginNext } from '../../src/lib/login-next'
import { origemDaEdicao } from '../../src/lib/welcome-next'

/** 1.8: a tela real das boas-vindas, sem apelido ainda (o primeiro acesso). */
function Fixture() {
  const next = safeLoginNext(new URLSearchParams(location.search).get('next'))
  return (
    <>
      <BoasVindasTopo />
      <main>
        <WelcomeClient
          origem={origemDaEdicao(new URLSearchParams(location.search).get('de'))}
          returnTo={next}
          curso={boasVindasCurso(next)}
          viewerId="22222222-aaaa-4222-8222-222222222222"
          firstName="Mariana"
          lastName="Costa"
          identity={
            new URLSearchParams(location.search).has('de')
              ? {
                  nickname: 'Lua Criadora',
                  welcomeAudience: 'child_later',
                  welcomePurposes: ['aprender', 'criar', 'acompanhar'],
                  nicknameModerated: false,
                  version: 1,
                }
              : { nickname: null, welcomeAudience: null, nicknameModerated: false, version: 0 }
          }
        />
      </main>
    </>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
