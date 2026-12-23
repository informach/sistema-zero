/**
 * MP-47: o cartão "Salas de jogo de <nome>" de verdade, montado na página do ensaio
 * (`multiplayer/tests/e2e/supervision-stack.ts`) com o BFF, a borda e o serviço de salas reais.
 * A configuração (a criança e os irmãos) vem da própria página.
 */
import { createRoot } from 'react-dom/client'
import { SalasDeJogo } from '@/components/familia/multiplayer/salas-de-jogo'

interface Config {
  profileId: string
  name: string
  irmaos: { id: string; name: string }[]
}

const raw = document.getElementById('ensaio')?.textContent ?? '{}'
const config = JSON.parse(raw) as Config
const root = document.getElementById('raiz')
if (root) createRoot(root).render(<SalasDeJogo {...config} />)
