import * as T from 'three'
import { navegavel, nivel, onda, passeio } from './aguas'

export function criarCanoa({ scene, shape, land }) {
  const casco = new T.Group()
  scene.add(casco)
  shape('casco', 0, 0, 0, 0.86, 0, casco)
  const remo = shape('remoTemplo', 0.66, 0.73, 0.25, 0.1, 0, casco)
  const banco = new T.Vector3()
  const eixo = new T.Vector3()
  casco.visible = false
  function iniciar(i, reduzir) {
    return { type: 'sail', i, fase: 0, rumo: 0, vel: 0, guiado: !reduzir, bloqueado: false }
  }
  function atualizar({ u, hero, cam, ride, t, dt, reduzir, io, joy, aviso }) {
    const { i } = ride
    const x = joy[0] + (io.d || io.arrowright || 0) - (io.a || io.arrowleft || 0)
    const z = joy[1] + (io.s || io.arrowdown || 0) - (io.w || io.arrowup || 0)
    const d = Math.hypot(x, z)
    const anterior = ride.rumo
    if (ride.guiado) {
      const antes = passeio(i, ride.fase)
      ride.fase += dt
      const alvo = passeio(i, ride.fase)
      const frente = passeio(i, ride.fase + 0.06)
      ride.rumo = Math.atan2(frente.x - alvo.x, frente.z - alvo.z)
      ride.vel = Math.hypot(alvo.x - antes.x, alvo.z - antes.z) / Math.max(0.001, dt)
      u.x = alvo.x
      u.z = alvo.z
    } else {
      const vel = Math.min(1, d) * 5.4
      ride.vel += (vel - ride.vel) * Math.min(1, dt * 6)
      if (d > 0.06) {
        const giro = Math.atan2(x, z) - ride.rumo
        ride.rumo += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 9)
      }
      const nx = u.x + Math.sin(ride.rumo) * ride.vel * dt,
        nz = u.z + Math.cos(ride.rumo) * ride.vel * dt
      if (navegavel(nx, nz, i, land)) {
        u.x = nx
        u.z = nz
        ride.bloqueado = false
      } else {
        if (!ride.bloqueado) aviso('Água rasa. Vire a canoa para continuar.')
        ride.bloqueado = true
        ride.vel = 0
      }
    }
    const tempo = reduzir ? 0 : t
    u.y = nivel(u.x, u.z) + onda(u.x, u.z, tempo, i === 1)
    u.angle = ride.rumo
    const a = tempo * 2.42
    casco.visible = true
    casco.position.set(u.x, u.y - 0.07 + 0.026 * Math.sin(a), u.z)
    const curva = Math.sin(ride.rumo - anterior)
    casco.rotation.set(
      reduzir ? 0 : Math.cos(a) * 0.021,
      ride.rumo + Math.PI,
      reduzir ? 0 : 0.04 * Math.sin(a) - 0.11 * curva,
      'YXZ',
    )
    remo.rotation.x = ride.vel > 0.15 ? -0.69 + Math.sin(tempo * 4) * 0.55 : 0
    remo.rotation.y = ride.vel > 0.15 ? 0.25 * Math.cos(tempo * 4) : 0
    // Assento dianteiro no sistema local do casco. Inclinação e movimento juntos.
    banco.set(0, 0.506, -0.85).applyQuaternion(casco.quaternion).add(casco.position)
    hero.position.copy(banco)
    hero.quaternion.copy(casco.quaternion).multiply(eixoQuat)
    const recuo = cam.aspect < 0.84 ? 10.8 : 8.5
    // Contorna as curvas fechadas do rio sem giro brusco da câmera.
    ride.camera ??= ride.rumo
    const dif = ride.rumo - ride.camera
    ride.camera += T.MathUtils.clamp(
      Math.atan2(Math.sin(dif), Math.cos(dif)) * dt * 4,
      -1.55 * dt,
      1.55 * dt,
    )
    const ang = ride.guiado && !reduzir ? ride.camera + 0.54 : 0
    eixo.set(
      -Math.sin(ang) * recuo,
      ride.guiado ? 3.85 : 5.4,
      ride.guiado && !reduzir ? -Math.cos(ang) * recuo : recuo,
    )
    cam.position.copy(eixo).add(casco.position)
    cam.position.y = Math.max(cam.position.y, land(cam.position.x, cam.position.z) + 1.2)
    cam.lookAt(u.x, u.y + (cam.aspect < 0.84 ? -0.38 : 0.24), u.z)
  }
  const eixoQuat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
  return { casco, iniciar, atualizar }
}
