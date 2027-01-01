import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import { atracoes, type Brinquedo } from './passeios'

export function direcao(io: Readonly<Record<string, number>>, x: number, z: number) {
  return {
    x: x + (io.d || io.arrowright || 0) - (io.a || io.arrowleft || 0),
    z: z + (io.s || io.arrowdown || 0) - (io.w || io.arrowup || 0),
  }
}

// As regras físicas são escolhidas uma vez por tipo de interação.
// Títulos de atrações continuam sendo fornecidos pelo próprio programa.
export const modos = {
  livre: { andar: true, controle: true },
  nadar: { andar: true, controle: true },
  corrida: { andar: true, controle: true },
  oficina: { andar: false, controle: false },
  construir: { andar: false, controle: false },
  missão: { andar: false, controle: false },
  móvel: { andar: false, controle: false },
  passeio: { andar: false, controle: true },
} as const
export type ModoAventura = keyof typeof modos
export function modoAventura(
  uso: unknown,
  editando: boolean,
  missao: unknown,
  passeio: unknown,
  projetos: { ocupado: boolean; correndo: boolean },
  nadando = false,
): ModoAventura {
  if (passeio) return 'passeio'
  if (editando) return 'construir'
  if (missao) return 'missão'
  if (uso) return 'móvel'
  if (projetos.ocupado) return projetos.correndo ? 'corrida' : 'oficina'
  return nadando ? 'nadar' : 'livre'
}
export function podeAndar(...args: Parameters<typeof modoAventura>) {
  return modos[modoAventura(...args)].andar
}

interface Passeio {
  fracao: number
  lento: boolean
  atracao: { segundos: number }
}
export function proximaFracao(p: Passeio, dt: number) {
  const f = p.fracao + dt / (p.atracao.segundos * (p.lento ? 1.55 : 1))
  return f > 1 - 1e-10 ? 1 : f
}

export const patamarDaTorre = { x: 122, z: -106.6, altura: 9.06 } as const
export const inicioDaSubida = 0.16
export const fimDaSubida = 0.84
export function progressoTorre(segundos: number, cansado: boolean, reduzir: boolean) {
  const pausa = cansado ? Math.max(0, Math.min(1.45, segundos - 1.65)) : 0
  return reduzir ? 1 : Math.max(0, Math.min(1, (segundos - pausa) / 3.3))
}

export function registrarPasseio(g: Pick<AventuraDasIlhas, 'rides' | 'brinquedos'>, id: Brinquedo) {
  const i = atracoes.findIndex((a) => a.id === id)
  if (i < 0) throw new Error('Atração sem identificador')
  g.rides++
  g.brinquedos ??= []
  if (g.brinquedos.includes(i)) return false
  g.brinquedos.push(i)
  return true
}

// O veículo, o passageiro e a câmera leem o mesmo instante entre passos.
export function fracaoDoQuadro(p: { fracaoAnterior?: number; fracao?: number }, alpha: number) {
  const atual = p.fracao ?? 0
  const anterior = p.fracaoAnterior ?? atual
  return anterior + (atual - anterior) * alpha
}
