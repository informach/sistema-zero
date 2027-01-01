import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Solido, Terreno } from '../contratos'
import type { Ramal } from '../ilhas/caminhos'
import type { objetosDaIlha } from '../ilhas/objetos'
import { retirarInstancias } from '../ilhas/reserva'
import { pincel2D, texturaDeCor } from '../recursos/canvas'
import planta from './implantacao.json'

type Peca = readonly [
  modelo: string,
  x: number,
  z: number,
  altura: number,
  rumo: number,
  largura: number,
  profundidade: number,
  base?: number | null,
  inclinacao?: number,
  letreiro?: readonly string[],
]
type Retirada = readonly [x: number, z: number, raio: number, modelos: readonly string[]]
type Area = { id: string; ilha: number; pecas: readonly Peca[]; retirar: readonly Retirada[] }

const areas = planta.areas as unknown as readonly Area[]
export const ramaisDosCenarios: Ramal[] = planta.ramais.map(({ pontos, largura }) => ({
  pontos: pontos.map(([x, z]) => [x!, z!]),
  largura,
}))
export const farolDaFaisca = {
  x: planta.farol.emissor[0]!,
  z: planta.farol.emissor[1]!,
  altura: planta.farol.emissor[2]!,
  raio: planta.farol.raio,
}
const copas = new Set(['arvore', 'copa', 'pinheiro'])
const volume = new Map([
  ['arvore', 0.13],
  ['copa', 0.13],
  ['pinheiro', 0.14],
  ['banco', 0.65],
  ['pedra', 0.58],
  ['muretaPedra', 0.88],
  ['farolFaixa', 0.65],
  ['farol', 0.63],
  ['baseFriso', 0.85],
  ['celeiro', 0.76],
  ['moinho', 0.68],
  ['estufaVazia', 0.72],
  ['casaCogumelo', 0.72],
  ['casaCogumeloLilas', 0.72],
  ['quiosque', 0.68],
  ['guiche', 0.68],
  ['barracaPraia', 0.63],
  ['barracaAmarela', 0.67],
  ['barracaVerde', 0.67],
  ['fogueira', 0.5],
  ['mapa', 0.46],
  ['mesaTrabalho', 0.79],
  ['fonte', 0.84],
])
type Objetos = ReturnType<typeof objetosDaIlha>

export function implantarCenarios(
  ilha: number,
  deslocamento: number,
  cena: T.Scene,
  land: Terreno,
  solid: Solido,
  objetos: Pick<Objetos, 'batch' | 'shadows' | 'put'>,
  colisao: Parameters<typeof retirarInstancias>[1],
  navegante: Parameters<typeof retirarInstancias>[2],
) {
  const locais = areas.filter((area) => area.ilha === ilha)
  const retirar = new Map<string, [x: number, z: number, raioAoQuadrado: number][]>()
  for (const area of locais)
    for (const [x, z, raio, ids] of area.retirar)
      for (const id of ids) {
        if (id === 'setas' && !area.pecas.some((peca) => peca[0] === 'mapa')) continue
        const pontos = retirar.get(id) ?? []
        pontos.push([x, z + deslocamento, raio * raio])
        retirar.set(id, pontos)
      }
  retirarInstancias(
    objetos,
    colisao,
    navegante,
    (id, item) =>
      retirar.get(id)?.some(([x, z, raio]) => (item.x - x) ** 2 + (item.z - z) ** 2 <= raio) ??
      false,
  )
  for (const area of locais)
    for (const [
      modelo,
      x,
      localZ,
      h,
      angulo,
      largura,
      profundidade,
      base,
      inclinacao,
      texto,
    ] of area.pecas) {
      const z = localZ + deslocamento
      const solo = land(x, z)
      const item = objetos.put(
        'cenario_' + modelo,
        x,
        z,
        h,
        angulo,
        volume.get(modelo) ?? 0,
        base == null ? -0.018 : base - solo,
        0,
        { largura, profundidade, inclinacao, copa: copas.has(modelo) },
      )
      if (texto) letreiro(cena, x, item.y, z, angulo, h, texto)
      if (modelo === 'portaoAberto') {
        // Apoios laterais, fora da abertura usada para entrar e sair do Parque.
        for (const lado of [-1, 1])
          solid(
            x + lado * largura * 0.39,
            z,
            largura * 0.14,
            profundidade * 0.65,
            angulo,
            false,
            item.y,
            h,
          )
      }
    }
}

function letreiro(
  cena: T.Scene,
  x: number,
  y: number,
  z: number,
  rumo: number,
  altura: number,
  linhas: readonly string[],
) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 240
  const q = pincel2D(canvas)
  q.fillStyle = '#082a58'
  q.fillRect(0, 0, 384, 240)
  q.strokeStyle = '#ffc03b'
  q.lineWidth = 6
  q.strokeRect(6, 6, 372, 228)
  q.fillStyle = '#fff8e4'
  q.font = '900 53px Nunito, sans-serif'
  q.textBaseline = 'middle'
  q.textAlign = 'center'
  for (const [i, linha] of linhas.entries())
    q.fillText(linha, 192, 120 + (i - (linhas.length - 1) / 2) * 65, 350)
  // A estampa nova ocupa o encaixe da face no modelo painel_mapa_trilha.
  const escala = altura / 2.193
  const face = new T.Mesh(
    new T.PlaneGeometry(1.2 * escala, 0.75 * escala),
    new T.MeshBasicMaterial({ map: texturaDeCor(canvas) }),
  )
  const frente = 0.029 * escala
  face.position.set(x + Math.sin(rumo) * frente, y + 1.29 * escala, z + Math.cos(rumo) * frente)
  face.rotation.y = rumo
  cena.add(face)
}

export function pintarPatiosDosCenarios(ilha: number, q: CanvasRenderingContext2D) {
  if (ilha !== 0) return
  for (const { x, z, largura, profundidade, raio } of planta.patios)
    for (const [margem, cor] of [
      [0, '#e9b75e'],
      [0.38, '#ffd98d'],
    ] as const) {
      q.fillStyle = cor
      q.beginPath()
      q.roundRect(
        x - largura / 2 + margem,
        z - profundidade / 2 + margem,
        largura - margem * 2,
        profundidade - margem * 2,
        raio - margem,
      )
      q.fill()
    }
}

export function* montarTabuleiroDaPonte(
  cena: T.Scene,
  files: Record<string, { d: number[]; frames: T.BufferGeometry[] }>,
  material: T.Material,
) {
  const tabuleiro = planta.ponte as unknown as readonly Peca[]
  for (let i = 0; i < tabuleiro.length; i += 4) {
    const grupo = new T.Group()
    const centroZ = tabuleiro[i + 2]![2]
    const geometria = tabuleiro.slice(i, i + 4).map(([id, x, z, h, rumo, w, d, y, inclinacao]) => {
      const modelo = files['cenario_' + id]!
      const transformacao = new T.Object3D()
      transformacao.position.set(x, y!, z - centroZ)
      transformacao.rotation.set(inclinacao ?? 0, rumo, 0, id === 'guarda7' ? 'XYZ' : 'YXZ')
      transformacao.scale.set(w / modelo.d[0]!, h / modelo.d[1]!, d / modelo.d[2]!)
      transformacao.updateMatrix()
      return modelo.frames[0]!.clone().applyMatrix4(transformacao.matrix)
    })
    const malha = new T.Mesh(mergeGeometries(geometria)!, material)
    malha.castShadow = malha.receiveShadow = true
    for (const item of geometria) item.dispose()
    grupo.position.z = centroZ
    grupo.add(malha)
    cena.add(grupo)
    yield grupo
  }
}
