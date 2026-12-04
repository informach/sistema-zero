import { createRoot } from 'react-dom/client'
import { WelcomeClient } from '../../src/app/boas-vindas/welcome-client'

/** 1.8: a tela real das boas-vindas, sem apelido ainda (o primeiro acesso). */
function Fixture() {
  return (
    <WelcomeClient
      viewerId="22222222-aaaa-4222-8222-222222222222"
      firstName="Mariana"
      lastName="Costa"
      identity={{ nickname: null, welcomeAudience: null, nicknameModerated: false, version: 0 }}
    />
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
