import { createHash } from 'node:crypto'

/** Uma entrada do anel de chaves do diário para testes: 32 bytes fixos derivados do id. */
export function journalRing(id: string): string {
  return `${id}:${createHash('sha256').update(`chave-de-teste:${id}`).digest('base64')}`
}
