'use client'

import { useRouter } from 'next/navigation'
import type { BandVisual } from '@/lib/band-visual'
import { FaiscaNaoAbriu } from '../faisca/faisca-estados'
import { useFaixaDosEstados } from '../faixa/estados-da-faixa-kids'
import { KidsRecado } from '../kids-recado'
import { KidsMascot } from '../mascot'

/** A falha do Como fazer na Faísca. */
export const AJUDA_NAO_ABRIU = 'Os vídeos de ajuda não abriram'

/**
 * O members não respondeu. É o irmão do `KidsAccessUnavailable`, mas SEM a frase "se está
 * liberado pra você": o Como fazer não tem gate nenhum, então falar de liberação aqui
 * sugeriria à criança que a biblioteca pode estar trancada para ela. Renderizado SOZINHO na
 * página (sem o `KidsPageHeader`), porque o recado já traz o título da tela.
 *
 * Na Faísca, a peça "não abriu" (parte 2 dos estados, 16/12/2026). A página que já sabe a faixa
 * passa `visual` (o servidor desenha a peça certa de primeira); sem ele, a faixa da raiz.
 */
export function HelpUnavailable({ visual }: { visual?: BandVisual | null }) {
  const router = useRouter()
  const daRaiz = useFaixaDosEstados()
  if ((visual === undefined ? daRaiz : visual) === 'faisca')
    return (
      <FaiscaNaoAbriu
        titulo={AJUDA_NAO_ABRIU}
        tentarDeNovo={() => router.refresh()}
        className="min-h-[50dvh]"
      />
    )
  return (
    <KidsRecado
      // Zappy pensativo, como no `KidsAccessUnavailable` e nas outras telas de "a gente
      // tropeçou": a cena `alivio` (sorriso com coração) contradizia o recado de problema.
      art={<KidsMascot expression="thinking" className="kid-float size-24" />}
      title="Como fazer"
      actions={
        <button type="button" onClick={() => router.refresh()} className="sz-btn-gradient">
          Tentar de novo
        </button>
      }
    >
      <p>
        Não consegui abrir os tutoriais agora. Pode ter sido um tropeço na conexão. Tenta de novo?
      </p>
    </KidsRecado>
  )
}
