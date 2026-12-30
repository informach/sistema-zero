import type { RoomOutputProjection } from '@sistemazero/core/multiplayer/output-projection'

/**
 * MP-58: a saída da sala online de um jogo, pela projeção do Core (`projectRoomOutput`, com deltas).
 * O servidor recusa abrir a sala do jogo que passa do teto (`savedProjectRules`,
 * `ROOM_OUTPUT_EXCEEDED`); o laboratório de quatro telas roda o jogo e avisa antes, com a mesma conta.
 */

/** O detalhe para o registro e para quem quer saber os números (a tela usa a frase curta). */
export function roomOutputDetail(projection: RoomOutputProjection): string {
  const kib = (bytes: number) => Math.ceil(bytes / 1024)
  const heaviest = projection.definitions
    .slice(0, 3)
    .map(
      (share) => `${share.definitionId} (${share.instances}, ${kib(share.bytesPerSecond)} KiB/s)`,
    )
    .join(', ')
  return `A sala mandaria ${kib(projection.bytesPerSecond)} KiB/s às telas, acima de ${kib(projection.limitBytesPerSecond)} KiB/s. O que mais pesa: ${heaviest}.`
}

/** O aviso do laboratório: a sala online não abriria este jogo. `null` quando cabe. */
export interface RoomOutputNotice {
  readonly code: 'output'
  readonly params: { readonly modelo: string }
  readonly detail: string
}

export function roomOutputNotice(projection: RoomOutputProjection): RoomOutputNotice | null {
  if (projection.fits) return null
  return {
    code: 'output',
    params: { modelo: projection.definitions[0]?.definitionId ?? '' },
    detail: roomOutputDetail(projection),
  }
}
