import { poseEscorregador } from '../escorregador'
import { saltoNaLona } from '../pulaPula'

const { hypot } = Math
export function poseDoAvatar({
  uso,
  ride,
  mission,
  editing,
  time,
  trocaAgua,
  nadando,
  molhado,
  velocity,
}) {
  if (uso?.jeito === 'sentar' && (uso.livre || uso.id === 'parasol')) return 'sentado_no_barco'
  if (uso)
    return { deitar: 'deitado', sentar: 'sentado', brincar: 'dancar', comer: 'comemorar' }[
      uso.jeito
    ]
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
  if (ride.type === 'pulo') return saltoNaLona(ride.fracao).pose
  if (ride.type === 'toboga') return poseEscorregador(ride.fracao)
  return 'sentado'
}
