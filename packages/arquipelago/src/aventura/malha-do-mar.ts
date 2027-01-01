import * as T from 'three'

export const AMPLITUDE_MAXIMA_DO_MAR = 0.114
const LADO_DO_SETOR = 64

/**
 * Preserva as coordenadas globais e a diagonal dos triângulos da malha de água.
 * Cada setor recebe seus próprios limites para o Three.js rejeitar partes
 * fora do campo de visão antes de enviar vértices ao renderizador.
 */
export function* setoresDoMar(
  plano: T.PlaneGeometry,
  fundos: Float32Array,
): Generator<T.BufferGeometry | undefined> {
  const { widthSegments, heightSegments } = plano.parameters
  const colunas = widthSegments + 1
  const vertices = plano.getAttribute('position')
  const fonte = plano.index!.array
  for (let linha = 0; linha < heightSegments; linha += LADO_DO_SETOR) {
    for (let coluna = 0; coluna < widthSegments; coluna += LADO_DO_SETOR) {
      const largura = Math.min(LADO_DO_SETOR, widthSegments - coluna)
      const altura = Math.min(LADO_DO_SETOR, heightSegments - linha)
      const passo = largura + 1
      const indices: number[] = []
      for (let y = linha; y < linha + altura; y++) {
        const fim = (y * widthSegments + coluna + largura) * 6
        for (let j = (y * widthSegments + coluna) * 6; j < fim; j += 3) {
          const a = fonte[j]!,
            b = fonte[j + 1]!,
            c = fonte[j + 2]!
          if (Math.max(fundos[a]!, fundos[b]!, fundos[c]!) < -1) continue
          for (const k of [a, b, c])
            indices.push((Math.floor(k / colunas) - linha) * passo + (k % colunas) - coluna)
        }
      }
      if (!indices.length) {
        yield undefined
        continue
      }
      const total = (altura + 1) * passo
      const posicoes = new Float32Array(total * 3)
      const profundidades = new Float32Array(total)
      for (let y = 0; y <= altura; y++) {
        for (let x = 0; x <= largura; x++) {
          const j = y * passo + x
          const k = (linha + y) * colunas + coluna + x
          posicoes[j * 3] = vertices.getX(k)
          posicoes[j * 3 + 1] = vertices.getY(k)
          posicoes[j * 3 + 2] = vertices.getZ(k)
          profundidades[j] = fundos[k]!
        }
      }
      const setor = new T.BufferGeometry()
      setor.setIndex(new T.Uint16BufferAttribute(indices, 1))
      setor.setAttribute('position', new T.BufferAttribute(posicoes, 3))
      setor.setAttribute('fundo', new T.BufferAttribute(profundidades, 1))
      setor.computeBoundingSphere()
      setor.boundingSphere!.radius += AMPLITUDE_MAXIMA_DO_MAR
      yield setor
    }
  }
}
