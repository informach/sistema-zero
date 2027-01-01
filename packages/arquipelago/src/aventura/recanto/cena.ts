import { type Suporte, suportes } from '@sistemazero/arquipelago-contracts/recanto'
import * as T from 'three'
import type { Ponto, Terreno } from '../contratos'
import type { objetosDaIlha } from '../ilhas/objetos'
import { pincel2D, texturaDeCor } from '../recursos/canvas'
import type origens from './origens.json'
import { encontro, ganchos, patrulha } from './planta'

type Objetos = ReturnType<typeof objetosDaIlha>
type Modelo = keyof typeof origens.modelos
type Peca = readonly [Modelo, number, number, number, number, number?]

export function comporRecanto(put: Objetos['put']) {
  // Boca do ramal, recanto à sombra e fundo alto. O meio das duas curvas fica livre.
  for (const [id, x, z, h, giro, bloqueio = 0] of [
    ['recantoCopa', -142.35, -91.65, 6.65, -0.52],
    ['recantoCopa', -139.4, -88.95, 5.1, 1.15],
    ['recantoPinheiro', -144.5, -95.6, 5.7, 0.3],
    ['recantoPinheiro', -141.2, -95.15, 6.4, -0.6],
    ['recantoPinheiro', -138.3, -93, 5.15, -1.2],
    ['recantoFloracao', -150, -76.05, 4.5, 0.35],
    ['recantoCopa', -168.85, -90.05, 6.15, -0.28],
    ['recantoCopa', -170.1, -85.95, 4.85, 1.42],
    ['recantoPinheiro', -171.0, -94.85, 5.4, -0.3],
    ['recantoPinheiro', -172.12, -97.3, 6.2, 0.7],
    ['recantoCopa', -140.75, -80.0, 5.25, 0.62],
    ['recantoMesa', -143.2, -86.6, 2.69, -1.44, 0.92],
    ['recantoLivro', -143.7, -86.2, 0.063, 0.22],
    ['recantoBanco', -145.8, -90.25, 0.9, 0.03, 0.72],
    ['recantoRocha', -151.9, -95.7, 0.85, -0.55, 0.55],
    ['recantoSeixo', -151, -95.85, 0.27, 0.66],
    ['recantoSeixo', -153.6, -77.0, 0.31, 0.62],
    ['recantoSetas', -154.7, -95.8, 2.48, 0.36, 0.18],
    ['recantoSetas', -161.3, -72.9, 2.48, 2.82, 0.18],
  ] as const satisfies readonly Peca[]) {
    if (id === 'recantoLivro') put(id, x, z, h, giro, 0, 0.83)
    else {
      const copa = id === 'recantoCopa' || id === 'recantoPinheiro' || id === 'recantoFloracao'
      const tronco = copa ? 0.17 : 0
      const item = put(id, x, z, h, giro, bloqueio || tronco)
      item.copa = copa
    }
  }
  // Maciços baixos nas bordas: entrada, assento e saída. Cada grupo tem uma âncora.
  for (const [x, z, giro, flor] of [
    [-152.7, -94.55, -0.54, 'recantoFlores'],
    [-146.5, -91.15, 0.38, 'recantoFlores'],
    [-156.45, -88.95, -0.22, 'recantoFlores'],
    [-154.9, -87.25, 0.42, 'recantoFlores'],
    [-155.4, -86.5, 0.26, 'recantoFlores'],
    [-167.85, -87.1, 0.91, 'recantoFlores'],
    [-142.05, -89.65, 0.76, 'recantoFlores'],
    [-144.15, -81.75, -0.32, 'recantoFlores'],
    [-151.45, -76.85, 0.78, 'recantoFlores'],
    [-159.4, -73.25, 0.23, 'recantoFlores'],
  ] as const) {
    put('recantoArbusto', x, z, 0.69, giro)
    put(flor, x + 0.43, z + 0.27, 0.5, giro)
    put(flor, x + 0.75, z + 0.38, 0.36, giro + 0.4)
    put('recantoRelva', x - 0.35, z + 0.25, 0.34, giro)
  }
  for (const { x, z, rumo } of Object.values(ganchos)) put('recantoGancho', x, z, 1.68, rumo, 0.4)
}

export function montarLuzes(
  scene: T.Scene,
  land: Terreno,
  { shape }: Pick<Objetos, 'shape'>,
  passosDaLia: readonly T.BufferGeometry[],
) {
  const grupo = new T.Group()
  grupo.name = 'recanto-do-mirante'
  scene.add(grupo)
  const placa = new T.PlaneGeometry(1, 1)
  function letreiro(texto: string, x: number, z: number, y: number, a: number, largura: number) {
    const tela = document.createElement('canvas')
    tela.width = 256
    tela.height = 96
    const q = pincel2D(tela)
    q.fillStyle = '#604028'
    q.beginPath()
    q.roundRect(0, 0, 256, 96, 13)
    q.fill()
    q.fillStyle = '#ffe3a3'
    q.beginPath()
    q.roundRect(6, 6, 244, 84, 10)
    q.fill()
    q.fillStyle = '#11335d'
    q.textAlign = 'center'
    q.textBaseline = 'middle'
    q.font = '900 28px Nunito, sans-serif'
    q.fillText(texto, 128, 50, 226)
    const material = new T.MeshBasicMaterial({
      map: texturaDeCor(tela),
      transparent: true,
      alphaTest: 0.45,
    })
    // Duas faces com o texto legível e a mesma marca nos dois sentidos.
    for (const lado of [-1, 1]) {
      const face = new T.Mesh(placa, material)
      face.scale.set(largura, (largura * 96) / 256, 1)
      face.rotation.y = a + (lado < 0 ? Math.PI : 0)
      face.position.set(
        x + Math.sin(a) * 0.035 * lado,
        land(x, z) + y,
        z + Math.cos(a) * 0.035 * lado,
      )
      grupo.add(face)
    }
  }
  letreiro('Recanto do Mirante', -154.7, -95.8, 2.23, -0.14, 2.3)
  letreiro('Recanto do Mirante', -161.3, -72.9, 2.23, 0.13, 2.3)

  const luzes = suportes.map((id) => {
    const { x, z, rumo, rotulo } = ganchos[id]
    const dx = 0.24 * Math.cos(rumo),
      dz = -0.24 * Math.sin(rumo)
    const modelo = shape('recantoLampiao', x + dx, land(x, z) + 1.29, z + dz, 0.48, rumo, grupo)
    modelo.visible = false
    letreiro(
      { curva: '★', retorno: '↶', recuo: '●', sombra: 'Folha' }[id] + '  ' + rotulo.split(' ')[0],
      x,
      z,
      1.36,
      rumo,
      0.87,
    )
    return modelo
  })
  const lia = shape(
    'recantoLia',
    encontro.x,
    land(encontro.x, encontro.z),
    encontro.z,
    1.13,
    -1.2,
    grupo,
  )
  // A caminhada é curta e fora da estrada. Conversar congela o roteiro no ponto atual.
  let relogio = 0,
    anterior = 0,
    demonstracao = 0
  const tramos = [0, 1, 2, 1, 0] as const
  function quadro(u: Ponto, agora: number, parar: boolean, reduzir: boolean) {
    grupo.visible = Math.hypot(u.x - encontro.x, u.z - encontro.z) < 94
    const dt = Math.min(0.1, Math.max(0, agora - anterior))
    anterior = agora
    if (!grupo.visible) return
    if (parar || reduzir) {
      lia.geometry = passosDaLia[0]!
      return
    }
    if (!demonstracao && Math.hypot(u.x - encontro.x, u.z - encontro.z) > 24) {
      lia.geometry = passosDaLia[0]!
      return
    }
    relogio += dt
    if (demonstracao) demonstracao = Math.max(0, demonstracao - dt)
    const avanco = relogio % 14
    const trecho = Math.min(3, Math.floor(avanco / 2.4))
    const a = patrulha[tramos[trecho]!]!,
      b = patrulha[tramos[trecho + 1]!]!
    const t = Math.min(1, (avanco - trecho * 2.4) / 1.85)
    const x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t
    lia.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
    lia.geometry = passosDaLia[t < 1 ? 1 + (Math.floor(relogio * 9) % 8) : 0]!
    lia.position.set(x, land(x, z), z)
  }
  return {
    quadro,
    animando: (u: Ponto, reduzir: boolean) =>
      !reduzir && Math.hypot(u.x - encontro.x, u.z - encontro.z) < 24,
    acender(instaladas: readonly Suporte[]) {
      luzes.forEach((luz, i) => {
        luz.visible = instaladas.includes(suportes[i]!)
      })
    },
    conferir() {
      relogio = 0
      demonstracao = 9.8
    },
  }
}
