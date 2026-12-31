import type { Camera, InstancedMesh, Material, Matrix4 } from 'three'
import { amostras } from '../../engine/medidas'

interface Item {
  id: string
  x: number
  y: number
  z: number
  m: Matrix4
  w: number
  d: number
  h: number
  dist: number
  funcao?: string
}
interface Lote {
  items: Item[]
  mesh?: InstancedMesh
  troncos?: InstancedMesh
}
interface Forma {
  x: number
  z: number
  w: number
  d: number
  height: number
  base: number
  ang: number
  circular: boolean
}
type Conjuntos = Record<string, Lote>
const mm = (v: number) => Math.round(v * 1000)
const quantizar = (n: number) => Math.round(n * 1e5)
function material(m: Material | Material[]) {
  const p = Array.isArray(m) ? m[0] : m
  return p
    ? [
        p.type,
        p.transparent,
        p.depthTest,
        p.depthWrite,
        p.polygonOffset,
        p.polygonOffsetFactor,
        p.opacity,
        p.side,
      ]
    : []
}

// Gerado somente ao exportar um ensaio na ferramenta de inspeção.
// Sem IDs de contas, criações da criança ou conteúdo de textos.
export function referencia(batch: Conjuntos, solidos: Forma[]) {
  const itens = Object.entries(batch).flatMap(([modelo, lote]) =>
    lote.items.map((v, i) => [
      modelo + ':' + i,
      v.z < -323 ? 1 : 0,
      v.funcao,
      ...[v.x, v.y, v.z, v.w, v.h, v.d, v.dist].map(mm),
      ...v.m.elements.slice(0, 3).map(quantizar),
    ]),
  )
  const formas = solidos.map((a) => [
    a.circular ? 1 : 0,
    ...[a.x, a.base, a.z, a.w, a.height, a.d].map(mm),
    quantizar(a.ang),
  ])
  return { itens, formas }
}

// Segue apenas o modelo selecionado. O objeto original é a identidade,
// pois a posição no buffer varia quando o campo de visão muda.
export function acompanhar(batch: Conjuntos, chave: string | null) {
  const [modelo, numero = '0'] = chave?.split(':') ?? []
  if (!modelo || !Object.hasOwn(batch, modelo)) return
  const lote = batch[modelo]!
  const item = lote.items[Number(numero)]
  if (!item) return
  const dados = amostras<unknown>(900)
  let estado: 'oculto' | 'tronco' | 'inteiro' = 'oculto'
  return {
    item,
    limpar() {
      estado = 'oculto'
    },
    mostrar(tronco: boolean) {
      estado = tronco ? 'tronco' : 'inteiro'
    },
    registrar(passo: number, cam: Camera) {
      const o = estado === 'tronco' && lote.troncos ? lote.troncos : lote.mesh
      if (!o) return
      const m = cam.matrixWorldInverse.elements
      const z = m[2]! * item.x + m[6]! * item.y + m[10]! * item.z + m[14]!
      dados.adicionar({
        passo,
        estado,
        profundidade: mm(-z),
        material: material(o.material),
        sombra: o.castShadow,
        ordem: o.renderOrder,
      })
    },
    exportar: () => ({ chave, amostras: dados.valores() }),
  }
}
