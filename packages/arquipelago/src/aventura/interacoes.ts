import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import { atracoes, type Brinquedo } from './passeios'

export function direcao(io: Readonly<Record<string, number>>, x: number, z: number) {
  return {
    x: x + (io.d || io.arrowright || 0) - (io.a || io.arrowleft || 0),
    z: z + (io.s || io.arrowdown || 0) - (io.w || io.arrowup || 0),
  }
}

export function podeAndar(
  uso: unknown,
  editando: boolean,
  missao: unknown,
  passeio: unknown,
  projetos: { ocupado: boolean; correndo: boolean },
) {
  return !uso && !editando && !missao && !passeio && (!projetos.ocupado || projetos.correndo)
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
