import {
  DirectionalLight,
  HemisphereLight,
  type Object3D,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { ALTURA_AVATAR } from '../motor'

// Uma captura por troca de visual, antes do primeiro passo do avatar.
// O grupo ainda não pertence à cena da ilha. Usa o mesmo contexto WebGL.
export function retrato(
  renderer: WebGLRenderer,
  grupo: Object3D,
  tela: HTMLCanvasElement,
  corpoInteiro = false,
) {
  const tamanho = 192
  const ctx = tela.getContext('2d')
  if (!ctx || renderer.getContext().isContextLost()) return
  const alpha = renderer.getClearAlpha()
  const anterior = renderer.getRenderTarget()
  const alvo = new WebGLRenderTarget(tamanho, tamanho, { colorSpace: SRGBColorSpace })
  const cena = new Scene()
  const h = corpoInteiro ? 1.67 : ALTURA_AVATAR,
    r = h * (corpoInteiro ? 0.55 : 0.38)
  cena.background = null
  const camera = new OrthographicCamera(-r, r, r, -r, 0.01, 10 * h)
  camera.position.set(0, h * (corpoInteiro ? 0.5 : 0.69), 3 * h)
  const luz = new DirectionalLight(0xfffae4, 2.2)
  luz.position.set(-3, 5, 4)
  const recorte = new DirectionalLight(0xfff3ce, 2.4)
  recorte.position.set(3, 3, -4)
  cena.add(luz, recorte, new HemisphereLight(0xffffff, 0xffe1ee, 1.84), grupo)
  try {
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(alvo)
    renderer.render(cena, camera)
    const pixels = new Uint8Array(tamanho * tamanho * 4)
    renderer.readRenderTargetPixels(alvo, 0, 0, tamanho, tamanho, pixels)
    const foto = ctx.createImageData(tamanho, tamanho)
    const linha = tamanho * 4
    for (let y = 0; y < tamanho; y++)
      foto.data.set(pixels.subarray(y * linha, (y + 1) * linha), (tamanho - 1 - y) * linha)
    ctx.putImageData(foto, 0, 0)
    tela.hidden = false
  } finally {
    cena.remove(grupo)
    renderer.setClearAlpha(alpha)
    renderer.setRenderTarget(anterior)
    alvo.dispose()
  }
}
