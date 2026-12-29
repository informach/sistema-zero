/**
 * O modelo do Sprite real da criança no pygame-ce, para a camada da partida (execução protegida do
 * Multiplayer). Não é autoridade de sala nem recibo de adoção: diz só QUAL Sprite (o `id` do objeto
 * Python, conferido pelo dono do motor). A pose nunca vem daqui: vem do estado confirmado.
 *
 * O pygame-ce desenha em software e manda a tela inteira em pixels: o Sprite vinculado continua
 * sendo desenhado pelo jogo da criança, na pose confirmada que o dono escreve no `rect`. A camada
 * da partida, ao adotá-lo, deixa de pintar o corpo daquele ator (fica o anel e o nome da vaga),
 * porque a imagem dele já está nos pixels. Nenhuma Surface atravessa para o navegador.
 */
import { PGZERO_PRESENTATION_LIMITS } from '../pgzero/presentationProtocol'

export const PYGAME_NATIVE_MODEL_LIMITS = Object.freeze({
  /** Atores da partida ao mesmo tempo (o teto de entidades da camada). */
  models: PGZERO_PRESENTATION_LIMITS.actors,
  /** O modelo serializado: um inteiro e o nome do campo. */
  chars: 64,
  /** A maior coordenada que a pose confirmada escreve no `rect` (pixels da tela do jogo). */
  coordinate: PGZERO_PRESENTATION_LIMITS.coordinate,
})

export interface PygameNativeAppearance {
  readonly spriteId: number
}

export class PygameNativeAppearanceError extends Error {
  constructor() {
    super('Este Sprite não está disponível para a partida.')
    this.name = 'PygameNativeAppearanceError'
  }
}

function fail(): never {
  throw new PygameNativeAppearanceError()
}

/** Lê só JSON: getters, serializadores e objetos do autor nunca passam por aqui. */
export function readPygameNativeAppearance(raw: unknown): PygameNativeAppearance {
  if (typeof raw !== 'string' || raw.length > PYGAME_NATIVE_MODEL_LIMITS.chars) fail()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    fail()
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) fail()
  const keys = Object.keys(parsed)
  if (keys.length !== 1 || keys[0] !== 'spriteId') fail()
  const { spriteId } = parsed as Record<string, unknown>
  if (typeof spriteId !== 'number' || !Number.isSafeInteger(spriteId) || spriteId < 1) fail()
  return Object.freeze({ spriteId })
}
