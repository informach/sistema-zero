import { parseParentChildSchool } from '@sistemazero/core/institutions'

/** A resposta de `GET /members/parents/children/:id/controls`, como o leitor do servidor a recebe. */
export type ChildControlsRead = {
  status: number
  body?: { controls?: unknown; school?: unknown } | null
} | null

/**
 * Lote F (Família com escola): a vaga da escola de um filho, POR PERFIL, no campo `school` das chaves
 * dos pais (ausente = sem vaga). Puro. Revisão do lote F: só a vaga lida responde; a leitura que
 * falhou, o campo torto e a vaga que o Members não conseguiu ler (`seatUnavailable`) ficam
 * `undefined` (a linha da escola some), nunca "sem escola" nem "com escola".
 */
export function schoolSeatFromControls(read: ChildControlsRead): boolean | undefined {
  if (read?.status !== 200 || !read.body?.controls) return undefined
  if (read.body.school === undefined || read.body.school === null) return false
  const school = parseParentChildSchool(read.body.school)
  if (!school || school.seatUnavailable) return undefined
  return true
}
