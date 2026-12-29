import 'server-only'
import {
  LESSON_LEARNER_DRAWING_HEIGHT,
  LESSON_LEARNER_DRAWING_MAX_BYTES,
  LESSON_LEARNER_DRAWING_WIDTH,
} from '@sistemazero/core/learning/lesson-learner-notes'
import sharp from 'sharp'

/** O arquivo que chegou não é um desenho do quadro (culpa da entrada: vira 400, não 500). */
export class DesenhoInvalidoError extends Error {
  readonly code = 'INVALID_DRAWING'
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
/** O quadro manda 640 × 400; um aparelho com outra escala cabe no dobro, nunca mais que isso. */
const MAX_WIDTH = LESSON_LEARNER_DRAWING_WIDTH * 2
const MAX_HEIGHT = LESSON_LEARNER_DRAWING_HEIGHT * 2

export interface DesenhoRefeito {
  buffer: Buffer
  width: number
  height: number
  bytes: number
}

/**
 * O desenho da aula refeito no servidor (11/12/2026), como os outros uploads de imagem da criança:
 * o arquivo que vai ao bucket é o que o sharp EMITIU, nunca os bytes de quem enviou. Só PNG, com o
 * tamanho do quadro (até o dobro na entrada), fundo branco, no máximo 640 × 400 e 256 KB na saída.
 */
export async function refazerDesenhoDaAula(input: Uint8Array): Promise<DesenhoRefeito> {
  if (input.length < PNG.length || PNG.some((byte, i) => input[i] !== byte))
    throw new DesenhoInvalidoError('O desenho precisa ser um PNG.')
  const source = Buffer.from(input.buffer, input.byteOffset, input.byteLength)
  let probe: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>
  try {
    probe = await sharp(source, {
      failOn: 'error',
      limitInputPixels: MAX_WIDTH * MAX_HEIGHT,
    }).metadata()
  } catch {
    throw new DesenhoInvalidoError('Não consegui ler o desenho. Tente guardar de novo.')
  }
  if (probe.format !== 'png' || (probe.pages ?? 1) > 1)
    throw new DesenhoInvalidoError('O desenho precisa ser um PNG.')
  if (!probe.width || !probe.height || probe.width > MAX_WIDTH || probe.height > MAX_HEIGHT)
    throw new DesenhoInvalidoError('O desenho passou do tamanho do quadro.')
  const { data, info } = await sharp(source, {
    failOn: 'error',
    limitInputPixels: MAX_WIDTH * MAX_HEIGHT,
  })
    .flatten({ background: '#ffffff' })
    .resize({
      width: LESSON_LEARNER_DRAWING_WIDTH,
      height: LESSON_LEARNER_DRAWING_HEIGHT,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .png({ palette: true, compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true })
  if (info.size > LESSON_LEARNER_DRAWING_MAX_BYTES)
    throw new DesenhoInvalidoError('O desenho ficou grande demais para guardar.')
  return { buffer: data, width: info.width, height: info.height, bytes: info.size }
}
