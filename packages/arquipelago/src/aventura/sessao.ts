import type { AvatarDoJogo, AventuraDasIlhas, Plataforma } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'
export interface PerfilAventura {
  composicao?: Awaited<ReturnType<typeof import('./cenarios/publicada').lerComposicao>>
  patio?: Awaited<ReturnType<typeof import('./patio/montagem').prepararPatio>>
  faixa: Faixa
  signal: AbortSignal
  lerAparencia?: Plataforma['lerAparencia']
  listarCriacoesQueCabem?: Plataforma['listarCriacoesQueCabem']
  avatar: AvatarDoJogo
  falhar: (erro: unknown) => void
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
}
