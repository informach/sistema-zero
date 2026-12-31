import * as T from 'three'
import { alturaDaAgua, navegavel, passeio, perfilDaAgua } from './aguas'
import { montarRemo } from './apresentacao/remada'
import type * as C from './contratos'
import { direcao } from './interacoes'

export function trajetoLivre(u: C.Ponto, x: number, z: number, i: number, land: C.Terreno) {
  const n = Math.max(1, Math.ceil(Math.hypot(x - u.x, z - u.z) / 0.16))
  for (let j = 1; j <= n; j++)
    if (!navegavel(u.x + ((x - u.x) * j) / n, u.z + ((z - u.z) * j) / n, i, land)) return false
  return true
}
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
  function iniciar(i: number, reduzir: boolean): C.Barca {
    // O passeio do rio começa junto ao ponto de visita, acima da passarela.
    const fase = i === 2 ? 19.9 : 0
    const inicio = passeio(i, fase)
    const proximo = passeio(i, fase + 0.06)
    const rumo = Math.atan2(proximo.x - inicio.x, proximo.z - inicio.z)
    return {
      type: 'sail',
      i,
      fase,
      rumo,
      vel: 0,
      guiado: !reduzir,
      bloqueado: false,
      volta: [],
      camera: reduzir ? 0 : rumo + 0.54 + Math.PI,
      altura: reduzir ? 5.4 : 3.85,
    }
  }
  // Guarda o caminho realmente percorrido. Ao ligar o guia, volta pela água
  // conhecida até o ponto de pausa, inclusive nas curvas estreitas do rio.
  function registrar(ride: C.Barca, u: C.Jogador) {
    const caminho = ride.volta
    const ultimo = caminho.at(-1)
    if (ultimo && Math.hypot(ultimo.x - u.x, ultimo.z - u.z) < 0.5) return
    const chave = Math.round(u.x) * 1000 + Math.round(u.z)
    const indice = caminho.findIndex((p) => p.chave === chave)
    if (indice >= 0) caminho.length = indice + 1
    else caminho.push({ x: u.x, z: u.z, chave })
  }
  function retomar(ride: C.Barca, u: C.Jogador, dt: number) {
    let restante = dt * 5
    const inicioX = u.x,
      inicioZ = u.z
    while (restante > 0 && ride.volta.length) {
      const p = ride.volta.at(-1)
      if (!p) break
      const distancia = Math.hypot(p.x - u.x, p.z - u.z)
      if (distancia <= restante) {
        u.x = p.x
        u.z = p.z
        restante -= distancia
        ride.volta.pop()
      } else {
        u.x += ((p.x - u.x) * restante) / distancia
        u.z += ((p.z - u.z) * restante) / distancia
        restante = 0
      }
    }
    ride.vel = Math.hypot(u.x - inicioX, u.z - inicioZ) / Math.max(dt, 0.001)
    if (ride.vel > 0.01) {
      const dif = Math.atan2(u.x - inicioX, u.z - inicioZ) - ride.rumo
      ride.rumo += Math.atan2(Math.sin(dif), Math.cos(dif)) * Math.min(1, dt * 9)
    }
  }
  function simular({
    u,
    ride,
    t,
    dt,
    reduzir,
    io,
    joy,
    aviso,
  }: {
    u: C.Jogador
    ride: C.Barca
    t: number
    dt: number
    reduzir: boolean
    io: Record<string, number>
    joy: [number, number]
    aviso: (s: string) => void
  }) {
    const { i } = ride
    const { x, z } = direcao(io, joy[0], joy[1])
    const d = Math.hypot(x, z)
    const anterior = ride.rumo
    if (ride.guiado && ride.volta.length) retomar(ride, u, dt)
    else if (ride.guiado) {
      const antes = passeio(i, ride.fase)
      ride.fase += dt
      const alvo = passeio(i, ride.fase)
      const frente = passeio(i, ride.fase + 0.06)
      const alvoRumo = Math.atan2(frente.x - alvo.x, frente.z - alvo.z) - ride.rumo
      ride.rumo += T.MathUtils.clamp(
        Math.atan2(Math.sin(alvoRumo), Math.cos(alvoRumo)),
        -dt * 5,
        dt * 5,
      )
      ride.vel = Math.hypot(alvo.x - antes.x, alvo.z - antes.z) / Math.max(0.001, dt)
      u.x = alvo.x
      u.z = alvo.z
    } else {
      registrar(ride, u)
      // A direção das setas acompanha a tela também durante a transição da câmera.
      const vel = d > 0.06 ? Math.min(1, d) * 5.4 : 0
      ride.vel += (vel - ride.vel) * Math.min(1, dt * 6)
      if (d > 0.06) {
        const giro = Math.atan2(x, z) + (reduzir ? 0 : ride.camera) - ride.rumo
        ride.rumo += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 9)
      }
      const nx = u.x + Math.sin(ride.rumo) * ride.vel * dt,
        nz = u.z + Math.cos(ride.rumo) * ride.vel * dt
      if (ride.vel < 0.001) ride.vel = 0
      else if (trajetoLivre(u, nx, nz, i, land)) {
        u.x = nx
        u.z = nz
        ride.bloqueado = false
      } else {
        if (!ride.bloqueado) aviso('Vire a canoa para continuar em águas livres.')
        ride.bloqueado = true
        ride.vel = 0
      }
    }
    const tempo = reduzir ? 0 : t
    u.y = alturaDaAgua(perfilDaAgua(u.x, u.z), u.x, u.z, tempo)
    u.angle = ride.rumo
    ride.curva = Math.sin(ride.rumo - anterior)
    // Contorna as curvas fechadas do rio sem giro brusco da câmera.
    const dif = (ride.guiado ? ride.rumo + 0.54 + Math.PI : 0) - ride.camera
    ride.camera += T.MathUtils.clamp(
      Math.atan2(Math.sin(dif), Math.cos(dif)) * dt * 4,
      -1.55 * dt,
      1.55 * dt,
    )
    if (reduzir) ride.camera = 0
    ride.altura += ((ride.guiado && !reduzir ? 3.85 : 5.4) - ride.altura) * Math.min(1, dt * 5)
  }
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
    const tipo = perfilDaAgua(u.x, u.z)
    const tempo = reduzir ? 0 : t
    const dx = Math.sin(ride.rumo),
      dz = Math.cos(ride.rumo)
    const altura = (f: number, l: number) =>
      alturaDaAgua(tipo, u.x + dx * f + dz * l, u.z + dz * f - dx * l, tempo)
    const proa = altura(1.85, 0),
      popa = altura(-1.85, 0),
      direita = altura(0, 0.55),
      esquerda = altura(0, -0.55)

    casco.visible = true
    casco.position.set(u.x, (proa + popa + direita + esquerda) / 4 - 0.07, u.z)
    const curva = ride.curva ?? 0
    casco.rotation.set(
      reduzir ? 0 : Math.atan2(proa - popa, 3.7),
      ride.rumo + Math.PI,
      reduzir ? 0 : Math.atan2(esquerda - direita, 1.1) - 0.11 * curva,
      'YXZ',
    )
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
