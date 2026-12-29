import { BotaoDeDesenho } from '@sistemazero/ui/kids'
import { Volume2, VolumeX } from 'lucide-react'
import type { JSX } from 'react'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'

/** Liga e desliga o som do jogo, ao lado da tela cheia (Faísca, F10 da proposta do canvas). */
export function SomDoJogo(): JSX.Element {
  const ui = useUIStoreApi()
  const desligado = useUIStore((s) => s.soundOff)
  return (
    <BotaoDeDesenho
      menor
      rotulo={desligado ? 'Ligar o som do jogo' : 'Desligar o som do jogo'}
      icone={desligado ? VolumeX : Volume2}
      onClick={() => ui.setState({ soundOff: !desligado })}
    />
  )
}
