import type * as T from 'three'
import type * as C from '../contratos'
import { FIM_ESCADA, passosEscada } from '../escorregador'
import { progressoTorre } from '../interacoes'

const PI = Math.PI
export function apresentarPasseio({
  ride,
  parque,
  hero,
  cam,
  opts,
  time,
  stepAnim,
  personalizado,
  desembarcar,
  chegarNaTorre,
}: {
  ride: C.Passeio
  parque: ReturnType<typeof import('../brinquedos').construirParque>
  hero: C.Objeto
  cam: T.PerspectiveCamera
  opts: { fast: boolean; reduce: boolean }
  time: number
  stepAnim: (o: T.Object3D, moving: boolean) => void
  personalizado: C.Avatar
  desembarcar: () => void
  chegarNaTorre: () => void
}) {
  if (ride.atracao) {
    if (ride.fracao >= 1) {
      desembarcar()
      return true
    }
    parque.animar(
      ride.atracao.id,
      ride.fracao,
      ride.indice,
      hero,
      cam,
      opts.reduce,
      time,
      ride.lento,
    )
    if (ride.type === 'toboga') {
      stepAnim(hero, false)
      if (ride.fracao < FIM_ESCADA) {
        personalizado?.subirDegraus(passosEscada(ride.fracao), 1, 0.27)
      }
    }
    if (ride.type === 'pulo') {
      stepAnim(hero, false)
      if (personalizado) hero.position.y -= personalizado.alturaDaSola()
    }
  } else if (ride.type === 'mirante') {
    hero.visible = false
    cam.position.set(101, parque.piso + 13, -104)
    cam.lookAt(68, 11, 14)
  } else if (ride.type === 'trono') {
    hero.position.set(112, parque.piso + 1.01, -108.4)
    personalizado?.sentarNaSuperficie()
    hero.rotation.y = 0
    cam.position.set(113, parque.piso + 3.25, -103.8)
    cam.lookAt(112, parque.piso + 1.6, -109)
  } else {
    const f = progressoTorre(time - ride.t, ride.cansado, opts.reduce)
    const altura = parque.piso + f * 9.1
    hero.position.set(122, altura, -104.5)
    hero.rotation.y = PI
    personalizado?.subirDegraus(f * 21, -1, 0.15)
    // Siga o avanço da subida, sem copiar o balanço de cada passada.
    // Afastar em telas baixas preserva os pés acima do cartão de saída.
    const recuo = Math.min(8.5, 6.2 + Math.max(0, cam.aspect - 1.3) * 4)
    cam.position.set(118, altura + 2.4, -104.5 + recuo)
    cam.lookAt(122, altura + 0.78, -104.5)
    if (f === 1) {
      chegarNaTorre()
      return true
    }
  }
  return false
}
