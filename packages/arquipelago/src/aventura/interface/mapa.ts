import type { Estado, Ponto } from '../contratos'
import * as A from '../motor'
import { pincel2D } from '../recursos/canvas'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2

import { centroDoRio } from '../aguas'
import { locaisDaAventura } from '../ilhas/geografia'
import { ponteAberta } from '../jornada'

import { atende, type PainelGuia } from '../missoes/paineis'
export function desenharAtlas({
  guia,
  atlas,
  $,
  activeMap,
  geo,
  imagemDoMapa,
  atSite,
  mission,
  island,
  user,
  offset,
  g,
  click,
}: {
  guia: PainelGuia
  atlas?: typeof import('../patio/atlas').atlas
  $: (seletor: string) => HTMLElement
  activeMap: number
  geo: (typeof A.ARQUIPELAGO)[number][]
  imagemDoMapa(i: number): CanvasImageSource
  atSite: string
  mission: boolean
  island: () => number
  user: Ponto
  offset: (i: number) => number
  g: Estado
  click: (id: string, v: string) => void
}) {
  const c = $('#atlas canvas')
  if (!(c instanceof HTMLCanvasElement)) throw Error('Canvas do atlas ausente')
  const q = pincel2D(c),
    i = activeMap,
    k = 0.82
  q.fillStyle = '#44cce3'
  q.fillRect(0, 0, 510, 510)
  q.translate(255, 255)
  q.scale(k, k)
  q.beginPath()
  for (let j = 0; j <= 146; j++) {
    const a = (j * TAU) / 146,
      r = A.raioDoContorno(geo[i]!, a) - 6
    q.lineTo(r * cos(a), r * sin(a))
  }
  q.closePath()
  q.strokeStyle = '#fff2aa'
  q.lineWidth = 12
  q.stroke()
  q.save()
  q.clip()
  q.drawImage(imagemDoMapa(i), -320, -320, 640, 640)
  if (!i) {
    q.beginPath()
    for (let z = 123; z < 239; z++) q.lineTo(centroDoRio(z), z)
    q.strokeStyle = '#30c4ce'
    q.lineWidth = 18
    q.lineCap = 'round'
    q.stroke()
    q.beginPath()
    q.moveTo(-73, 181.5)
    q.lineTo(-31, 190.5)
    q.strokeStyle = '#995636'
    q.lineWidth = 5
    q.stroke()
  }
  q.restore()
  const deslocamentos: Partial<Record<number, [number, number]>> = i
    ? {
        0: [-21, 10],
        7: [18, 4],
        8: [0, -8],
        12: [10, -1],
        2: [4, 1],
        13: [-1, -3],
        14: [5, 0],
      }
    : {
        0: [-20, 18],
        1: [9, 3],
        2: [17, 0],
        8: [0, -9],
        12: [0, -13],
        4: [0, 5],
        13: [-4, 2],
        14: [7, -4],
        17: [-21, -9],
      }
  const pins = (atlas?.locais ?? locaisDaAventura)[i]!.map(([_, x, z], j): [number, number] => {
    if (
      guia.filtro &&
      !guia.todos.some((o) => o.ilha === i && o.ponto === j && atende(o, guia.filtro))
    )
      return [Infinity, Infinity]
    const [dx, dz] = deslocamentos[j] ?? [0, 0]
    q.lineWidth = 3
    q.strokeStyle = 'white'
    q.beginPath()
    q.moveTo(x, z)
    q.lineTo(x + dx, z + dz)
    q.stroke()
    x += dx
    z += dz
    if (i === guia.foco.ilha && j === guia.foco.ponto) {
      q.beginPath()
      q.arc(x, z, 26, 0, TAU)
      q.fillStyle = '#ffc02e'
      q.fill()
      q.strokeStyle = '#002b71'
      q.stroke()
      q.strokeStyle = '#ffc02e'
    }
    q.fillStyle = atSite === i + ':' + j ? '#175bfa' : '#002b71'
    q.beginPath()
    q.arc(x, z, 18, 0, TAU)
    q.fill()
    q.stroke()
    q.font = '900 21px Nunito'
    q.textAlign = 'center'
    q.fillStyle = 'white'
    q.fillText(String(j + 1), x, z + 7)
    return [x, z]
  })
  if (!mission && island() === i) {
    q.fillStyle = '#175bfa'
    q.beginPath()
    q.arc(user.x, user.z - offset(i), 7, 0, TAU)
    q.fill()
    q.stroke()
  }
  c.style.cursor = 'pointer'
  c.onclick = (e) => {
    const rect = c.getBoundingClientRect(),
      x = (((e.clientX - rect.left) / rect.width) * 510 - 255) / k,
      z = (((e.clientY - rect.top) / rect.height) * 510 - 255) / k
    let j = -1,
      distancia = 22
    pins.forEach(([a, b], n) => {
      const d = hypot(x - a, z - b)
      if (d < distancia) {
        j = n
        distancia = d
      }
    })
    if (j >= 0) {
      if (activeMap && !ponteAberta(g)) return
      click('place', String(j))
    }
  }
}
