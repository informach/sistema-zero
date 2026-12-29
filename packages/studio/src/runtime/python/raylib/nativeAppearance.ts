/**
 * O modelo do personagem real da criança no Raylib, para a camada da partida (execução protegida
 * do Multiplayer, MP-42 e MP-43). Não é autoridade de sala nem recibo de adoção: diz só QUAL struct
 * do pyray (o `id` do objeto Python, conferido pelo dono do motor). A pose nunca vem daqui: vem do
 * estado confirmado.
 *
 * O Raylib não tem objetos de jogo: a criança guarda o lugar do personagem num `Vector2` ou num
 * `Rectangle` (Raylib 2D) ou num `Vector3` (Raylib 3D) e desenha a partir dele a cada quadro. O jogo
 * continua desenhando o personagem vinculado, na pose confirmada que o dono escreve no struct; a
 * camada da partida, ao adotá-lo, deixa de pintar o corpo daquele ator (fica o anel e o nome da
 * vaga). Nenhuma textura ou modelo do jogo atravessa para a camada.
 */
import { PGZERO_PRESENTATION_LIMITS } from '../pgzero/presentationProtocol'

export const RAYLIB_NATIVE_MODEL_LIMITS = Object.freeze({
  /** Atores da partida ao mesmo tempo (o teto de entidades da camada). */
  models: PGZERO_PRESENTATION_LIMITS.actors,
  /** O modelo serializado: um inteiro e o nome do campo. */
  chars: 64,
  /** A maior coordenada que a pose confirmada escreve no struct (pixels no 2D, unidades no 3D). */
  coordinate: PGZERO_PRESENTATION_LIMITS.coordinate,
})

export interface RaylibNativeAppearance {
  readonly objectId: number
}

export class RaylibNativeAppearanceError extends Error {
  constructor() {
    super('Este personagem não está disponível para a partida.')
    this.name = 'RaylibNativeAppearanceError'
  }
}

function fail(): never {
  throw new RaylibNativeAppearanceError()
}

/** Lê só JSON: getters, serializadores e objetos do autor nunca passam por aqui. */
export function readRaylibNativeAppearance(raw: unknown): RaylibNativeAppearance {
  if (typeof raw !== 'string' || raw.length > RAYLIB_NATIVE_MODEL_LIMITS.chars) fail()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    fail()
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) fail()
  const keys = Object.keys(parsed)
  if (keys.length !== 1 || keys[0] !== 'objectId') fail()
  const { objectId } = parsed as Record<string, unknown>
  if (typeof objectId !== 'number' || !Number.isSafeInteger(objectId) || objectId < 1) fail()
  return Object.freeze({ objectId })
}
