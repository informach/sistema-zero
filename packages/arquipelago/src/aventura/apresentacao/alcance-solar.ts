import { type Frustum, type Sphere, Vector3 } from 'three'

// Do alvo para a única luz direcional da ilha.
export const solDaIlha = new Vector3(23, 37, 18)
const raio = solDaIlha.clone().normalize().negate()

// Interseção do raio da sombra com os seis semiespaços da câmera, dilatados
// pelo limite real do modelo. A margem cobre o filtro PCF, o viés da normal
// e o movimento até a próxima seleção, inclusive na ponta distante da sombra.
export function sombraNoCampo(
  campo: Frustum,
  esfera: Sphere,
  distancia: number,
  deslocamento: number,
  giro: number,
) {
  let entrada = 0,
    saida = Infinity
  const folga = esfera.radius + 0.4 + deslocamento + giro * distancia
  for (const plano of campo.planes) {
    const d = plano.distanceToPoint(esfera.center) + folga
    const v = plano.normal.dot(raio) + giro
    if (v < 0) saida = Math.min(saida, -d / v)
    else if (d < 0) {
      if (v === 0) return false
      entrada = Math.max(entrada, -d / v)
    }
    if (entrada > saida) return false
  }
  return true
}
