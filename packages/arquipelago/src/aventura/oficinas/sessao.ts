import type { Animal, Oficina, percurso } from '../autoria'
import type { Posicao } from '../contratos'
import type { Programa } from '../estreia'
import type { Pecas } from '../expedicoes'
export type Edicao = Oficina & {
  passo: number
  pecas: Pecas
  programa?: never
  acoes: Map<string, () => void>
  arte?: string | null
  original?: Edicao
  mais?: boolean
  mudou?: boolean
  sair?: string | null
  chao?: boolean
  recorde?: number
  visitas?: number
  elevador?: number | null
  tentativa?: number
  trajeto?: ReturnType<typeof percurso>
}
export type Corrida = Extract<Edicao, { id: 4 | 21 }>
export type Ativo =
  | Edicao
  | { id: -1; programa: Programa; passo: -1; tempo: number; visor: number; pausa?: boolean }
export const animal = (id: number): id is Animal => id >= 12 && id < 18
export function emPista(
  a: Ativo | null,
): a is Corrida & { rastro: Posicao[]; trajeto: ReturnType<typeof percurso> } {
  return !!a && (a.id === 4 || a.id === 21) && a.passo >= 0 && !!a.trajeto && !!a.rastro
}
export const ordem = [4, 1, 2, 0, 3, 5]
