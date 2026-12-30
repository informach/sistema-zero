import type { AvatarDoJogo, AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'
export function montarIlhas(
  el: HTMLElement,
  perfil: {
    faixa: Faixa
    signal: AbortSignal
    avatar: AvatarDoJogo
    falhaAvatar: (e: unknown) => void
    estado?: AventuraDasIlhas
    pausa: () => boolean
    cabe?: (dados: AventuraDasIlhas) => boolean
    guardar: (dados: AventuraDasIlhas) => boolean
    confirmar: () => Promise<boolean>
    sair: (classico: boolean) => Promise<void>
    somenteLeitura: boolean
  },
): Promise<void>
