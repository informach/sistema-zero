import * as T from 'three'

// Somente a primeira vista aérea, sem colisor nem passeio. A cena 3D permanece
// montada para editar, inspecionar ou girar. Não há leitura de pixels na CPU.
export class QuadrosIniciais {
  private readonly imagens = new Map<string, T.FramebufferTexture>()
  private readonly cena = new T.Scene()
  private readonly camera = new T.Camera()
  private readonly imagem = { value: null as T.FramebufferTexture | null }
  private readonly tela = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { imagem: this.imagem },
      vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader:
        'uniform sampler2D imagem; void main(){ gl_FragColor=texelFetch(imagem,ivec2(gl_FragCoord.xy),0); }',
      depthTest: false,
      depthWrite: false,
    }),
  )
  private largura = 0
  private altura = 0
  constructor() {
    this.tela.frustumCulled = false
    this.cena.add(this.tela)
  }
  desenhar(renderer: T.WebGLRenderer, chave: string, original: () => void) {
    const { width, height } = renderer.domElement
    if (width !== this.largura || height !== this.altura) {
      this.limpar()
      this.largura = width
      this.altura = height
    }
    const limite = Math.min(4, Math.floor((6 * 1024 * 1024) / (width * height * 4)))
    if (limite < 2 || renderer.getContext().isContextLost()) return original()
    let quadro = this.imagens.get(chave)
    if (quadro) {
      this.imagens.delete(chave)
      this.imagem.value = quadro
      renderer.render(this.cena, this.camera)
    } else {
      original()
      if (this.imagens.size >= limite) {
        const [antiga, textura] = this.imagens.entries().next().value!
        this.imagens.delete(antiga)
        quadro = textura
      } else quadro = new T.FramebufferTexture(width, height)
      renderer.copyFramebufferToTexture(quadro)
    }
    this.imagens.set(chave, quadro)
  }
  limpar = () => {
    for (const quadro of this.imagens.values()) quadro.dispose()
    this.imagens.clear()
    this.imagem.value = null
  }
  liberar() {
    this.limpar()
    this.tela.geometry.dispose()
    this.tela.material.dispose()
  }
}
