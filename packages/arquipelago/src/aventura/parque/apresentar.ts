import type * as T from 'three'
import type * as C from '../contratos'
import { FIM_ESCADA, passosEscada } from '../escorregador'
import {
  fimDaSubida,
  fracaoDoQuadro,
  inicioDaSubida,
  patamarDaTorre,
  progressoTorre,
} from '../interacoes'

const PI = Math.PI

export function apresentarPasseio({
  ride,
  parque,
  hero,
  cam,
  opts,
  time,
  alpha = 1,
  stepAnim,
  personalizado,
}: {
  ride: C.Passeio
  parque: ReturnType<typeof import('../brinquedos').construirParque>
  hero: C.Objeto
  cam: T.PerspectiveCamera
  opts: { fast: boolean; reduce: boolean }
  time: number
  alpha?: number
  stepAnim: (o: T.Object3D, moving: boolean) => void
  personalizado: C.Avatar
}) {
  if (ride.atracao) {
    const fracao = fracaoDoQuadro(ride, alpha)
    parque.animar(
      ride.atracao.id,
      fracao,
      ride.indice,
      hero,
      cam,
      opts.reduce,
      time,
      ride.lento,
      ride.giroDaVista,
      ride.alturaDaVista,
    )
    if (ride.type === 'toboga') {
      stepAnim(hero, false)
      if (fracao < FIM_ESCADA) {
        personalizado?.subirDegraus(passosEscada(fracao), 1, 0.27)
      }
    }
    if (ride.type === 'pulo') {
      stepAnim(hero, false)
      if (personalizado) hero.position.y -= personalizado.alturaDaSola()
    }
  } else if (ride.type === 'mirante') {
    hero.visible = false
    // A objetiva avança até depois do telhado da torre oeste.
    const azimute = -0.235 + (ride.giroDaVista ?? 0)
    cam.position.set(96, parque.piso + 15, -83)
    cam.lookAt(
      96 + 102 * Math.sin(azimute),
      11 - (ride.alturaDaVista ?? 0) * 4,
      -83 + 102 * Math.cos(azimute),
    )
  } else if (ride.type === 'trono') {
    hero.position.set(112, parque.piso + 1.01, -108.4)
    personalizado?.sentarNaSuperficie()
    hero.rotation.y = 0
    cam.position.set(113, parque.piso + 3.25, -103.8)
    cam.lookAt(112, parque.piso + 1.6, -109)
  } else {
    const f = progressoTorre(time - ride.t, ride.cansado, opts.reduce)
    const inicio = ride.inicioEscada
    const espera = inicio ? inicioDaSubida : 0
    const aproximacao = inicio ? Math.min(1, f / inicioDaSubida) : 1
    const subida = Math.max(0, Math.min(1, (f - espera) / (fimDaSubida - espera)))
    const travessia = Math.max(0, (f - fimDaSubida) / (1 - fimDaSubida))
    const altura = parque.piso + subida * patamarDaTorre.altura
    const x =
      patamarDaTorre.x + ((inicio?.x ?? patamarDaTorre.x) - patamarDaTorre.x) * (1 - aproximacao)
    const z =
      -104.5 +
      ((inicio?.z ?? -104.5) + 104.5) * (1 - aproximacao) +
      (patamarDaTorre.z + 104.5) * travessia
    hero.position.set(x, altura, z)
    hero.rotation.y = PI
    if (aproximacao === 1 && subida < 1) personalizado?.subirDegraus(subida * 21, -1, 0.15)
    // Siga o avanço da subida, sem copiar o balanço de cada passada.
    // Afastar em telas baixas preserva os pés acima do cartão de saída.
    const recuo = Math.min(8.5, 6.2 + Math.max(0, cam.aspect - 1.3) * 4)
    cam.position.set(118, parque.piso + f * patamarDaTorre.altura + 2.4, -104.5 + recuo - f * 2.1)
    cam.lookAt(x, altura + 0.78, z)
  }
}
