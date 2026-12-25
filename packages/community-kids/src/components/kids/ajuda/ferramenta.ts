import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreativeToolState } from '@sistemazero/core/creator-tools'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { defaultBandName } from '@sistemazero/member-shell/lib/learner-tools'
import { HELP_TOOL_INFO } from '@/lib/help-collections'

/** Abre para esta pessoa (o botão leva até lá) ou não abre ainda (a página diz isso, e só). */
export type SobreAFerramenta =
  | { abre: true; tool: CreativeToolId }
  | { abre: false; oQueHouve: string; frase: string }

interface EstadoDaFerramenta {
  state: CreativeToolState['state']
  /** A faixa em que ela chega (`band-locked`). */
  opensAt?: AgeBand | null
  studioCurriculum?: 'ready' | 'empty' | 'unavailable'
}

const LER = 'Você pode ler o passo a passo mesmo assim'

/**
 * O que a explicação diz da ferramenta de que ela fala. O aviso é FACTUAL, sem oferta nem pedido de
 * compra: quem decide isso é a família, no app dela. A régua é a MESMA do menu (`getCreativeTools`,
 * resolvida no servidor). Quando a consulta falhou, nada aparece: um soluço de rede não pode dizer
 * que a pessoa não tem a ferramenta.
 */
export function sobreAFerramenta(
  tool: CreativeToolId | null | undefined,
  dela: EstadoDaFerramenta | null | undefined,
): SobreAFerramenta | null {
  if (!tool || !dela || dela.state === 'unavailable') return null
  const { state, opensAt, studioCurriculum } = dela
  const { label } = HELP_TOOL_INFO[tool]
  if (state === 'available') {
    if (!studioCurriculum || studioCurriculum === 'ready') return { abre: true, tool }
    return {
      abre: false,
      oQueHouve: 'O Estúdio já faz parte das suas ferramentas.',
      frase: `${
        studioCurriculum === 'empty'
          ? 'Os blocos para criar vêm dos seus cursos.'
          : 'Não foi possível consultar seus blocos agora.'
      } ${LER}.`,
    }
  }
  return {
    abre: false,
    oQueHouve:
      state === 'band-locked' && opensAt
        ? `O ${label} chega na faixa ${defaultBandName(opensAt)}.`
        : `O ${label} ainda não está liberado neste perfil.`,
    frase: `${LER}, para quando ele estiver liberado.`,
  }
}
