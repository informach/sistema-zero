import * as T from 'three'
import { montarRemo } from './apresentacao/remada'
import type * as C from './contratos'

import { amostrarCasco } from './fisica/casco'
import { iniciar, simuladorDeCanoa } from './fisica/remar'

export { trajetoLivre } from './fisica/casco'
export function criarCanoa({
  scene,
  shape,
  land,
  enquadrar,
}: {
  scene: T.Scene
  shape: C.Shape
  land: C.Terreno
  enquadrar: (cam: T.PerspectiveCamera, u: Omit<C.Jogador, 'vy'>) => void
}) {
  const casco = new T.Group()
  scene.add(casco)
  shape('casco', 0, 0, 0, 0.86, 0, casco)
  const remar = montarRemo(shape('remoTemplo', 0, 0, 0, 0.1, 0, casco))
  const banco = new T.Vector3()
  const eixo = new T.Vector3()
  casco.visible = false
  const simular = simuladorDeCanoa(land)
  function apresentar({
    u,
    hero,
    cam,
    ride,
    t,
    reduzir,
    maos,
  }: {
    u: Omit<C.Jogador, 'vy'>
    hero: C.Objeto
    cam: T.PerspectiveCamera
    ride: C.Barca
    t: number
    reduzir: boolean
    maos: C.Avatar['maos']
  }) {
    const tempo = reduzir ? 0 : t
    const pose = amostrarCasco(u, ride.rumo, t, reduzir, ride.curva ?? 0)
    casco.visible = true
    casco.position.set(u.x, pose.altura, u.z)
    casco.rotation.set(pose.arfagem, ride.rumo + Math.PI, pose.rolagem, 'YXZ')
    // Assento dianteiro no sistema local do casco. Inclinação e movimento juntos.
    banco.set(0, 0.506, -0.85).applyQuaternion(casco.quaternion).add(casco.position)
    hero.position.copy(banco)
    hero.quaternion.copy(casco.quaternion).multiply(eixoQuat)
    remar(tempo, ride.vel, reduzir, maos)
    const recuo = cam.aspect < 0.84 ? 10.8 : 8.5
    eixo.set(Math.sin(ride.camera) * recuo, ride.altura, Math.cos(ride.camera) * recuo)
    cam.position.copy(eixo).add(casco.position)
    cam.position.y = Math.max(cam.position.y, land(cam.position.x, cam.position.z) + 1.2)
    enquadrar(cam, u)
    cam.lookAt(u.x, u.y + (cam.aspect < 0.84 ? -0.38 : 0.24), u.z)
  }
  const eixoQuat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
  return {
    casco,
    iniciar,
    simular,
    apresentar,
    atualizar(dados: Parameters<typeof simular>[0] & Parameters<typeof apresentar>[0]) {
      simular(dados)
      apresentar(dados)
    },
  }
}
