import type { Movel } from '../construcao/catalogo'
import type { bracoCamera } from '../contato'
import type { Terreno } from '../contratos'
import type { Pose } from '../simulacao'

interface Edificio {
  plan: Pick<ReturnType<typeof A.planta>, 'dentro'>
  upper: T.Object3D
  group: T.Object3D
  tall: T.Object3D[]
  ocultarAte?: number
}
interface Quadro {
  dentroCastelo: boolean
  naTorre: boolean
  inHome: boolean
  zoom: number
  cam: T.PerspectiveCamera
  pitch: number
  nadando: boolean
  localAtual: string
  u: Pose
  yaw: number
  land: Terreno
  ride: { type: string } | null
  mission: boolean
  editing: boolean
  terrain: Terreno
  mix: (a: number, b: number, f: number) => number
  molhado: boolean
  aguas: { enquadrar(cam: T.PerspectiveCamera, u: Pose): void }
  localSinal: number
  offset: (i: number) => number
  smooth: (x: number) => number
  projetos: { ocupado: boolean; aerea: number }
  uso: object | null
  braco: ReturnType<typeof bracoCamera>
  dt: number
  lotX: number
  lotZ: (i: number) => number
  i: number
  buildings: Edificio[]
  time: number
}

import * as T from 'three'
import * as A from '../motor'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math

import { furniture } from '../construcao/catalogo'
import { lugares } from '../sinais'

const alvo = new T.Vector3()
export function enquadrar({
  dentroCastelo,
  naTorre,
  inHome,
  zoom,
  cam,
  pitch,
  nadando,
  localAtual,
  u,
  yaw,
  land,
  ride,
  mission,
  editing,
  terrain,
  mix,
  molhado,
  aguas,
  localSinal,
  offset,
  smooth,
  projetos,
  uso,
  braco,
  dt,
  lotX,
  lotZ,
  i,
  buildings,
  time,
}: Quadro) {
  const dst =
      (dentroCastelo ? (naTorre ? 10 : 12.8) : inHome ? 6.5 : zoom) *
      (cam.aspect < 0.88 ? 1.19 : 1),
    tilt = dentroCastelo ? max(0.75, pitch) : inHome ? max(0.61, pitch) : pitch
  const high = nadando
    ? 0.94
    : localAtual === 'castelo' && zoom > 20
      ? 5.8
      : cam.aspect < 0.88
        ? 1
        : 1.38
  cam.position.set(
    u.x + dst * sin(yaw) * cos(tilt),
    u.y + high + dst * sin(tilt),
    u.z + dst * cos(yaw) * cos(tilt),
  )
  cam.position.y = max(cam.position.y, land(cam.position.x, cam.position.z) + 1.25)
  if (!ride && !mission && !editing)
    for (let k = 0.2; k < 1; k += 0.14) {
      const h = terrain(mix(u.x, cam.position.x, k), mix(u.z, cam.position.z, k))
      cam.position.y = max(cam.position.y, u.y + high + (h + 0.58 - u.y - high) / k)
    }
  // O piso da passarela começa a 8,36 m. Sob ele a câmera fica abaixo
  // das tábuas e continua usando o braço de colisão contra as paredes.
  if (dentroCastelo && !naTorre && u.z < -97 && u.z > -115) {
    cam.position.y = Math.min(cam.position.y, u.y + 7.7)
  }
  // O vão livre sob o arco não possui colisor. Ao passar pela porta,
  // mantenha a lente abaixo da verga e, no salão, do lado de dentro.
  if (dentroCastelo && !naTorre && cam.position.z > -90.6) {
    const dentro = smooth((-u.z - 89) / 3)
    cam.position.z = mix(cam.position.z, -90.6, dentro)
    if (abs(u.x - 112) < 3) {
      const afastamento = smooth((-u.z - 92) / 4)
      cam.position.y = min(cam.position.y, u.y + mix(3.4, 7.7, afastamento))
    }
  }
  if (molhado) aguas.enquadrar(cam, u)
  cam.lookAt(u.x, u.y + high, u.z)
  if (!editing && !mission && !ride && localSinal >= 0) {
    const p = lugares[localSinal]!
    const z = p.z + offset(localSinal >> 1)
    const peso =
      1 - smooth(hypot(u.x - p.x, u.z - z) / 4 + abs(sin(yaw / 2)) * 3 + abs(pitch - 0.29) * 3)
    if (peso > 0) {
      const dist = max(zoom + 3, 12 / cam.aspect)
      cam.position.lerp(alvo.set(p.x, u.y + dist * 0.27 + 1.65, z + dist - 4), peso)
      cam.lookAt(
        mix(u.x, p.x, peso),
        u.y + mix(high, cam.aspect > 1.8 ? 0.5 : 0.72, peso),
        mix(u.z, z - 4, peso),
      )
    }
  }
  if (!editing && !mission && !ride && !projetos.ocupado && !uso && !inHome)
    braco.ajustar(cam, u, high, dt)
  else braco.reset()
  if (!editing) {
    let cut = inHome
    if (!cut && !ride && abs(u.x - lotX) < 40 && abs(u.z - lotZ(i)) < 40) {
      for (let t = 0.025; t < 1; t += 0.025) {
        if (mix(u.y + 1, cam.position.y, t) > u.y + 5.8) break
        const x = mix(u.x, cam.position.x, t) - lotX,
          z = mix(u.z, cam.position.z, t) - lotZ(i)
        if (buildings[i]!.plan.dentro.has(A.chaveDaCelula(A.celulaEm(x, z)))) {
          cut = true
          break
        }
      }
    }
    for (let j = 0; j < 2; j++) {
      const building = buildings[j]!
      if (cut && j === i) building.ocultarAte = time + 0.16
      building.upper.visible =
        projetos.aerea >= 0 || j !== i || (!cut && time >= (building.ocultarAte ?? 0))
      for (const tree of building.tall) {
        const x = tree.position.x + lotX - u.x,
          z = tree.position.z + lotZ(j) - u.z
        const dx = cam.position.x - u.x,
          dz = cam.position.z - u.z,
          f = (dx * x + dz * z) / (dx * dx + dz * dz)
        tree.visible =
          projetos.aerea >= 0 ||
          !(
            f > 0.01 &&
            f < 1.25 &&
            hypot(x - f * dx, z - f * dz) < (tree.visible ? 2.05 : 2.4) &&
            building.group.position.y + furniture[tree.name as Movel][0] >
              mix(u.y + 0.9, cam.position.y, f)
          )
      }
    }
  }
}
