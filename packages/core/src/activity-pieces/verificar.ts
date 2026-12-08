// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import {
  area,
  celulasNaPose,
  chaveCelula,
  distanciaSolida,
  partesNaPose,
  verticesNaPose,
} from './geometria'
import { piecePolygonIntersectionArea, piecePolygonTolerance } from './polygon-geometry'
import { pieceConvexSolid, pieceSolidsOverlap } from './solid-geometry'
import {
  type Desafio,
  type DesafioLivreEspaco,
  type DesafioLivrePlano,
  type DesafioMalha,
  ehMalha,
  type Montagem,
  type Ponto,
} from './tipos'

export type Resultado = { montado: boolean; encaixadas: number }

/**
 * Regra pura da validação editorial e do avaliador do servidor. O player apenas desenha
 * e movimenta peças; não calcula resultado nem recebe a montagem de referência.
 */
export function verificar(desafio: Desafio, montagem: Montagem): Resultado {
  if (ehMalha(desafio)) {
    if (montagem.tipo !== 'malha') return { montado: false, encaixadas: 0 }
    return verificarMalha(desafio, montagem.poses)
  }
  if (desafio.tipo === 'livre-plano') {
    if (montagem.tipo !== 'livre-plano') return { montado: false, encaixadas: 0 }
    return verificarPlano(desafio, montagem.poses)
  }
  if (montagem.tipo !== 'livre-espaco') return { montado: false, encaixadas: 0 }
  return verificarEspaco(desafio, montagem.poses)
}

function verificarMalha(
  desafio: DesafioMalha,
  poses: Extract<Montagem, { tipo: 'malha' }>['poses'],
): Resultado {
  const plano = desafio.tipo === 'malha-plano'
  const alvo = new Set(desafio.alvo.map(chaveCelula))
  const ocupadas = new Set<string>()
  let encaixadas = 0
  let valido = true
  for (const peca of desafio.pecas) {
    const pose = poses[peca.id]
    if (!pose || (plano && (pose.z !== 0 || pose.o > 7)) || pose.o < 0 || pose.o > 23) {
      valido = false
      continue
    }
    const celulas = celulasNaPose(peca, pose, plano).map(chaveCelula)
    const dentro = celulas.every((c) => alvo.has(c))
    if (dentro && celulas.every((c) => !ocupadas.has(c))) encaixadas += 1
    else valido = false
    for (const c of celulas) {
      if (ocupadas.has(c)) valido = false
      ocupadas.add(c)
    }
  }
  return { montado: valido && ocupadas.size === alvo.size, encaixadas }
}

function verificarPlano(
  desafio: DesafioLivrePlano,
  poses: Extract<Montagem, { tipo: 'livre-plano' }>['poses'],
): Resultado {
  const pecas: Ponto[][][] = []
  for (const peca of desafio.pecas) {
    const pose = poses[peca.id]
    if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.y))
      return { montado: false, encaixadas: 0 }
    if (Math.abs(pose.angulo % desafio.giro) > 1e-6 || (pose.espelho && !desafio.espelho))
      return { montado: false, encaixadas: 0 }
    pecas.push(partesNaPose(peca, pose))
  }
  // Recorte geométrico: uma peça não pode "sumir" entre amostras da mesa.
  // As partes do alvo e de cada peça são disjuntas, conferidas pelo schema.
  const encaixadas = pecas.filter((partes) =>
    partes.every((parte) => {
      const covered = desafio.alvo.reduce(
        (sum, target) => sum + piecePolygonIntersectionArea(parte, target),
        0,
      )
      return area(parte) - covered <= piecePolygonTolerance(parte)
    }),
  ).length
  if (encaixadas !== pecas.length) return { montado: false, encaixadas }
  for (let i = 0; i < pecas.length; i++)
    for (const first of pecas[i] ?? [])
      for (const second of pecas.slice(i + 1).flat())
        if (
          piecePolygonIntersectionArea(first, second) >
          Math.min(piecePolygonTolerance(first), piecePolygonTolerance(second))
        )
          return { montado: false, encaixadas }
  const targetArea = desafio.alvo.reduce((sum, part) => sum + area(part), 0)
  const piecesArea = pecas.flat().reduce((sum, part) => sum + area(part), 0)
  const complete =
    desafio.modo === 'caber' || Math.abs(targetArea - piecesArea) <= targetArea * 1e-8
  return { montado: complete, encaixadas }
}

function verificarEspaco(
  desafio: DesafioLivreEspaco,
  poses: Extract<Montagem, { tipo: 'livre-espaco' }>['poses'],
): Resultado {
  const solidos = []
  for (const peca of desafio.pecas) {
    const pose = poses[peca.id]
    if (!pose || pose.o < 0 || pose.o > 23 || ![pose.x, pose.y, pose.z].every(Number.isFinite))
      return { montado: false, encaixadas: 0 }
    solidos.push(pieceConvexSolid(verticesNaPose(peca, pose)))
  }
  const alvo = pieceConvexSolid(desafio.alvo)
  const encaixadas = solidos.filter((solid) =>
    solid.vertices.every(
      (vertex) =>
        distanciaSolida(alvo.planes, vertex) >= -Math.min(alvo.tolerance, solid.tolerance),
    ),
  ).length
  if (encaixadas !== solidos.length) return { montado: false, encaixadas }
  for (let i = 0; i < solidos.length; i++) {
    const first = solidos[i]
    if (!first) continue
    if (solidos.slice(i + 1).some((second) => pieceSolidsOverlap(first, second)))
      return { montado: false, encaixadas }
  }
  // Convexos dentro do alvo, sem interseção interna e de mesmo volume o preenchem.
  const totalVolume = solidos.reduce((sum, solid) => sum + solid.volume, 0)
  return { montado: Math.abs(alvo.volume - totalVolume) <= alvo.volume * 1e-8, encaixadas }
}
