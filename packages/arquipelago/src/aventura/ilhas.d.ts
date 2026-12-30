import type { AvatarDoJogo, AventuraDasIlhas, Plataforma } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'
export function montarIlhas(
  el: HTMLElement,
  perfil: {
    faixa: Faixa
    signal: AbortSignal
    lerAparencia?: Plataforma['lerAparencia']
    listarCriacoesQueCabem?: Plataforma['listarCriacoesQueCabem']
    avatar: AvatarDoJogo
    falhaAvatar: (e: unknown) => void
    estado?: AventuraDasIlhas
    pausa: () => boolean
    cabe?: (dados: AventuraDasIlhas) => boolean
    necessidades: import('../sistemas/necessidades').Necessidades
    guardar: (
      dados: AventuraDasIlhas,
      necessidades?: import('../sistemas/necessidades').Necessidades,
    ) => boolean
    confirmar: () => Promise<boolean>
    sair: (classico: boolean) => Promise<void>
    somenteLeitura: boolean
  },
): Promise<void>
