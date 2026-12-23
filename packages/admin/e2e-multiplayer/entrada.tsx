/**
 * MP-48: o Admin › Conteúdo › Multiplayer de verdade, montado na página do ensaio
 * (`multiplayer/tests/e2e/supervision-stack.ts`) com o BFF do Admin, a borda e o serviço de salas
 * reais. A aba e o papel vêm da própria página.
 */
import { createRoot } from 'react-dom/client'
import {
  MultiplayerClient,
  type MultiplayerTab,
} from '@/app/admin/conteudo/multiplayer/multiplayer-client'

interface Config {
  tab: MultiplayerTab
  role: string
}

const raw = document.getElementById('ensaio')?.textContent ?? '{}'
const config = JSON.parse(raw) as Config
const root = document.getElementById('raiz')
if (root) createRoot(root).render(<MultiplayerClient tab={config.tab} currentRole={config.role} />)
