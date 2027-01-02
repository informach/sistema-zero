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
  return alcanceNoCampo(campo, esfera, distancia, deslocamento, giro) !== 'fora'
}

// A esfera do Three cresce pelo maior eixo da escala, mesmo em peças muito
// achatadas. A caixa orientada conserva a dimensão de cada eixo. Projetar
// suas meias-arestas evita transformar oito cantos por plano e por quadro.
export function alcanceNoCampo(
  campo: Frustum,
  esfera: Sphere,
  distancia: number,
  deslocamento: number,
  giro: number,
  caixa?: import('three').Box3,
  matriz?: import('three').Matrix4,
) {
  const e = matriz?.elements
  const x = caixa ? (caixa.max.x - caixa.min.x) * 0.5 : 0,
    y = caixa ? (caixa.max.y - caixa.min.y) * 0.5 : 0,
    z = caixa ? (caixa.max.z - caixa.min.z) * 0.5 : 0
  const folga = deslocamento + giro * distancia + 0.01
  let entrada = 0,
    saida = Infinity,
    visivel = true
  for (const plano of campo.planes) {
    const n = plano.normal
    const r =
      e && caixa
        ? Math.min(
            esfera.radius,
            x * Math.abs(n.x * e[0] + n.y * e[1] + n.z * e[2]) +
              y * Math.abs(n.x * e[4] + n.y * e[5] + n.z * e[6]) +
              z * Math.abs(n.x * e[8] + n.y * e[9] + n.z * e[10]),
          )
        : esfera.radius
    const d = plano.distanceToPoint(esfera.center) + r + folga
    if (d < 0) visivel = false
    const v = n.dot(raio) + giro
    if (v < 0) saida = Math.min(saida, -(d + 0.4) / v)
    else if (d < -0.4) {
      if (!v) return 'fora'
      entrada = Math.max(entrada, -(d + 0.4) / v)
    }
    if (entrada > saida) return 'fora'
  }
  return visivel ? 'camera' : 'sombra'
}
