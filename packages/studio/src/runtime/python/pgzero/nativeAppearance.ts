/**
 * O modelo do Actor real da criança no Pygame Zero, para a camada da partida (execução protegida
 * do Multiplayer). Não é autoridade de sala nem recibo de adoção: diz só QUAL Actor (o `id` do
 * objeto Python, conferido pelo dono do motor) e QUAL imagem ele mostra (o id que o registro de
 * imagens do Pygame Zero deu ao arquivo). A pose nunca vem daqui: vem do estado confirmado.
 *
 * O Pygame Zero desenha em modo imediato (o `draw()` da criança pinta a cada quadro), então não há
 * itens retidos para conferir como no Turtle. A imagem pode chegar ao navegador depois do vínculo
 * (anexos limitados por quadro): até lá a camada mostra o formato do collider.
 */
import { PGZERO_PRESENTATION_LIMITS } from './presentationProtocol'
import { PGZERO_LIMITS } from './protocol'

export const PGZERO_NATIVE_MODEL_LIMITS = Object.freeze({
  /** Atores da partida ao mesmo tempo (o teto de entidades da camada). */
  models: PGZERO_PRESENTATION_LIMITS.actors,
  /** O modelo serializado: dois inteiros e os nomes dos campos. */
  chars: 128,
  /** O maior id de imagem do registro do Pygame Zero. */
  images: PGZERO_LIMITS.images,
  /** A maior coordenada que a pose confirmada escreve no Actor (pixels da tela do jogo). */
  coordinate: PGZERO_PRESENTATION_LIMITS.coordinate,
})

export interface PgzeroNativeAppearance {
  readonly actorId: number
  readonly imageId: number
}

export class PgzeroNativeAppearanceError extends Error {
  constructor() {
    super('A imagem deste ator não está disponível para a partida.')
    this.name = 'PgzeroNativeAppearanceError'
  }
}

function fail(): never {
  throw new PgzeroNativeAppearanceError()
}

/** Lê só JSON: getters, serializadores e objetos do autor nunca passam por aqui. */
export function readPgzeroNativeAppearance(raw: unknown): PgzeroNativeAppearance {
  if (typeof raw !== 'string' || raw.length > PGZERO_NATIVE_MODEL_LIMITS.chars) fail()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    fail()
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) fail()
  const keys = Object.keys(parsed)
  if (keys.length !== 2 || !keys.includes('actorId') || !keys.includes('imageId')) fail()
  const { actorId, imageId } = parsed as Record<string, unknown>
  if (typeof actorId !== 'number' || !Number.isSafeInteger(actorId) || actorId < 1) fail()
  if (
    typeof imageId !== 'number' ||
    !Number.isSafeInteger(imageId) ||
    imageId < 1 ||
    imageId > PGZERO_NATIVE_MODEL_LIMITS.images
  )
    fail()
  return Object.freeze({ actorId, imageId })
}
