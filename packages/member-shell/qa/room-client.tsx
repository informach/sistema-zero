/** A tela "Meu quarto" de verdade (pele Kids), com o servidor de mentira de `room-serve.ts`. */

import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { RoomBuilder } from '../src/components/cosmetics/room/room-builder'
import { MoradaPointerPreview } from './morada-pointer-preview'

const root = document.getElementById('root')
// Os testes do navegador leem a câmera da cena (projetar pontos do quarto na tela).
;(globalThis as { __moradaQAEnabled?: boolean }).__moradaQAEnabled = true
function PreviaDoQuarto() {
  const [aberto, setAberto] = useState(true)
  if (new URLSearchParams(location.search).has('pointer')) return <MoradaPointerPreview />
  return (
    <>
      <nav aria-label="Navegação da prévia" className="px-4 py-2">
        <button type="button" onClick={() => setAberto((atual) => !atual)}>
          {aberto ? 'Sair da prévia do quarto' : 'Voltar à prévia do quarto'}
        </button>
      </nav>
      {aberto ? <RoomBuilder onSair={() => setAberto(false)} /> : <p>Outra tela da prévia.</p>}
    </>
  )
}
if (root) createRoot(root).render(<PreviaDoQuarto />)
