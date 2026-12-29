/**
 * O Worker do leitor da colisão do cenário do Molda no editor (MP-36): o motor dos cenários (GLB,
 * árvores e o descompressor) roda aqui, fora do pacote do editor. Uma leitura por Worker: a página
 * cria um, manda os materiais e o nome do cenário e encerra o Worker com a resposta.
 */
import { readMoldaSceneCollision } from '../moldaSceneReader'

self.onmessage = async (event: MessageEvent<{ assets: unknown; sceneId: string }>) => {
  const { assets, sceneId } = event.data
  try {
    const read = await readMoldaSceneCollision(assets, sceneId, new AbortController().signal)
    if (!read.ok) {
      self.postMessage(read)
      return
    }
    const triangulos = Float64Array.from(read.collision.triangulos)
    const campo = read.collision.campo
    const alturas = campo ? Float64Array.from(campo.alturas) : null
    const buracos = campo?.buracos ? Uint8Array.from(campo.buracos) : null
    self.postMessage(
      {
        ok: true,
        name: read.name,
        collision: {
          triangulos,
          campo: campo
            ? {
                origem: { x: campo.origem.x, z: campo.origem.z },
                passo: campo.passo,
                colunas: campo.colunas,
                linhas: campo.linhas,
                alturas,
                ...(buracos ? { buracos } : {}),
              }
            : null,
          // O Mundo 3D (MP-38): o chão mais baixo e as águas da cena (o resgate do cenário).
          limiteInferior: read.collision.limiteInferior ?? null,
          aguas: read.collision.aguas ?? [],
          laminas: read.collision.laminas ?? [],
        },
      },
      {
        transfer: [
          triangulos.buffer,
          ...(alturas ? [alturas.buffer] : []),
          ...(buracos ? [buracos.buffer] : []),
        ],
      },
    )
  } catch (error) {
    self.postMessage({ failed: error instanceof Error ? error.message : String(error) })
  }
}
