import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

function bytes(a: ArrayBufferView) {
  const dados = new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
  let texto = ''
  for (let i = 0; i < dados.length; i += 8192)
    texto += String.fromCharCode(...dados.subarray(i, i + 8192))
  return btoa(texto)
}

const loader = new GLTFLoader()
const posicao = new T.Vector3()
const normal = new T.Vector3()
const matrizNormal = new T.Matrix3()
const uv = new T.Vector2()
const cor = new T.Color()
const amostra = new T.Color()

function textura(map: T.Texture) {
  const imagem = map.image
  if (!(imagem instanceof ImageBitmap || imagem instanceof HTMLImageElement))
    throw Error('Formato de imagem do GLB incompatível')
  const canvas = document.createElement('canvas')
  canvas.width = imagem.width
  canvas.height = imagem.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(imagem, 0, 0)
  map.updateMatrix()
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

async function preparar(fonte: string, portaoAberto: boolean) {
  const { scene } = await loader.loadAsync('/glb/' + fonte + '.glb')
  scene.updateMatrixWorld(true)
  const posicoes: number[] = []
  const normais: number[] = []
  const indices: number[] = []
  const cores: number[] = []
  const caixas = new T.Box3()
  let abriuPortao = false
  const mapas = new Map<T.Texture, ImageData>()

  scene.traverseVisible((m) => {
    if (!(m instanceof T.Mesh) || /^(col[_ -]|colisao|collider|ucx[_ -])/i.test(m.name)) return
    const material = m.material
    if (!(material instanceof T.MeshStandardMaterial))
      throw Error('Material inesperado em ' + fonte)
    const { position, normal: atributoNormal, uv: texturaUV, color } = m.geometry.attributes
    const mapa = material.map
    if (mapa && !mapas.has(mapa)) mapas.set(mapa, textura(mapa))
    const dados = mapa && mapas.get(mapa)
    const anterior = posicoes.length / 3
    matrizNormal.getNormalMatrix(m.matrixWorld)
    for (let i = 0; i < position.count; i++) {
      m.getVertexPosition(i, posicao).applyMatrix4(m.matrixWorld)
      caixas.expandByPoint(posicao)
      posicoes.push(posicao.x, posicao.y, posicao.z)
      normal.fromBufferAttribute(atributoNormal, i).applyNormalMatrix(matrizNormal)
      normais.push(normal.x, normal.y, normal.z)
      cor.copy(material.color)
      if (color) cor.multiply(amostra.fromBufferAttribute(color, i))
      if (mapa && dados && texturaUV && !material.name.startsWith('estampa_')) {
        mapa.transformUv(uv.fromBufferAttribute(texturaUV, i))
        const x = T.MathUtils.clamp(Math.floor(uv.x * dados.width), 0, dados.width - 1)
        const y = T.MathUtils.clamp(Math.floor(uv.y * dados.height), 0, dados.height - 1)
        const k = (x + y * dados.width) * 4
        amostra.setRGB(
          dados.data[k]! / 255,
          dados.data[k + 1]! / 255,
          dados.data[k + 2]! / 255,
          T.SRGBColorSpace,
        )
        cor.multiply(amostra)
      }
      cor.convertLinearToSRGB()
      for (const canal of [cor.r, cor.g, cor.b])
        cores.push(Math.round(T.MathUtils.clamp(canal, 0, 1) * 255))
    }

    m.geometry.computeBoundingBox()
    const caixa = m.geometry.boundingBox!
    const recortar = portaoAberto && material.name === 'atlas' && caixa.max.x - caixa.min.x >= 15
    const indice = m.geometry.index
    for (let i = 0; i < (indice?.count ?? position.count); i += 3) {
      const a = indice?.getX(i) ?? i
      const b = indice?.getX(i + 1) ?? i + 1
      const c = indice?.getX(i + 2) ?? i + 2
      if (recortar) {
        // Recorte autorado da catraca no espaço original da malha do portão.
        const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3
        const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
        if (Math.abs(x) < 4.9 && y < 3.2) {
          abriuPortao = true
          continue
        }
      }
      indices.push(anterior + a, anterior + b, anterior + c)
    }
  })
  if (!indices.length || (portaoAberto && !abriuPortao)) throw Error('Malha inválida: ' + fonte)
  const centro = caixas.getCenter(posicao).toArray()
  const d = caixas.getSize(normal).toArray()
  const escala = 39000 / Math.max(...d)
  const pos = Int16Array.from(posicoes, (p, i) => Math.round((p - centro[i % 3]!) * escala))
  return {
    d,
    v: [bytes(pos)],
    n: [bytes(Int8Array.from(normais, (n) => Math.round(127 * n)))],
    c: bytes(Uint8Array.from(cores)),
    i: bytes(posicoes.length / 3 > 65535 ? Uint32Array.from(indices) : Uint16Array.from(indices)),
  }
}

Object.assign(globalThis, { preparar })
