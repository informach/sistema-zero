import { ChevronLeft } from 'lucide-react'
import { createRoot } from 'react-dom/client'
import { RoomBuilder } from '../../src/components/cosmetics/room/room-builder'
import { AdultRoomBuilder } from '../../src/components/cosmetics/room/room-builder-adult'

const element = document.getElementById('root')
if (!element) throw new Error('Falta a raiz do editor de conferência.')
const adult = new URLSearchParams(location.search).get('adulto') === '1'
createRoot(element).render(
  adult ? (
    <div className="sz-cos-room-page">
      <AdultRoomBuilder
        header={
          <>
            <a href="/" className="sz-cos-back">
              <ChevronLeft aria-hidden="true" />
              Seu progresso
            </a>
            <h1 className="sz-cos-room-title">Meu espaço 3D</h1>
          </>
        }
      />
    </div>
  ) : (
    <RoomBuilder onSair={() => location.assign('/')} />
  ),
)
