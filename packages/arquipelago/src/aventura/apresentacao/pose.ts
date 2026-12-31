import type * as C from '../contratos'
import { poseEscorregador } from '../escorregador'
import { fracaoDoQuadro } from '../interacoes'
import { saltoNaLona } from '../pulaPula'

const { hypot } = Math
export function poseDoAvatar({
  alpha = 1,
  uso,
  ride,
  mission,
  editing,
  time,
  trocaAgua,
  nadando,
  molhado,
  velocity,
}: {
  alpha?: number
  uso: C.Uso | null
  ride: { type: string; tipoParque?: boolean; fracao?: number; fracaoAnterior?: number } | null
  mission: boolean
  editing: boolean
  time: number
  trocaAgua: number
  nadando: boolean
  molhado: boolean
  velocity: C.Ponto
}) {
  if (uso?.jeito === 'sentar' && (uso.livre || uso.id === 'parasol')) return 'sentado_no_barco'
  if (uso)
    return {
      plantar: undefined,
      deitar: 'deitado',
      sentar: 'sentado',
      brincar: 'dancar',
      comer: 'comemorar',
    }[uso.jeito]
  if (ride?.type === 'sail') return 'sentado_no_barco'
  if (!ride && !mission && !editing) {
    if (time - trocaAgua < 0.36 && !nadando) return molhado ? 'entrar_na_agua' : 'sair_da_agua'
    if (nadando) return hypot(velocity.x, velocity.z) > 0.18 ? 'nadar' : 'boiar'
    if (molhado) return 'andar_na_agua'
  }
  if (!ride?.tipoParque) return
  if (ride.type === 'escada') return 'subir_escada'
  if (ride.type === 'baloes' || ride.type === 'mirante') return 'parado_relaxado'
  if (ride.type === 'carrossel') return 'montado_largo'
  if (ride.type === 'pulo') return saltoNaLona(fracaoDoQuadro(ride, alpha)).pose
  if (ride.type === 'toboga') return poseEscorregador(fracaoDoQuadro(ride, alpha))
  return 'sentado'
}
