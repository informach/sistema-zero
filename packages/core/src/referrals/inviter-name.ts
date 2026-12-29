/**
 * MP-47 (29/12/2026): o primeiro nome de quem convidou, para o cartão das salas da criança dizer
 * "pelo convite de Pedro". É a ÚNICA coisa de quem convidou que sai do serviço de indicações e
 * fica guardada com a concessão do presente no Members: nunca o sobrenome, o e-mail nem um id.
 *
 * A mesma régua nas três pontas (quem manda, quem guarda e quem mostra):
 * - só a primeira palavra do nome, sem os espaços das pontas, em NFC;
 * - nome com caractere de controle ou de formatação (inclusive os que invertem a direção do
 *   texto) não vale nada: a tela diz "por um convite", nunca um nome remendado;
 * - o nome longo é cortado em `INVITER_FIRST_NAME_MAX` pontos de código, sem partir um caractere
 *   (o corte é por grafema: um acento combinado ou um emoji composto fica inteiro ou sai inteiro).
 */
export const INVITER_FIRST_NAME_MAX = 40

/** Controle, formatação (inclui as marcas de direção e o ZWJ), uso privado e metade de par. */
const FORBIDDEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/u

// A primeira palavra também pode ser um contato, inclusive quando o @ está depois
// do limite de exibição. Não cortar um endereço para fazê-lo parecer um nome.
const CONTACT = /[\p{N}@＠./:\\]/u
const PERSONAL_NAME = /^\p{L}[\p{L}\p{M}]*(?:['’‐‑-]\p{L}[\p{L}\p{M}]*)*$/u

let segmenter: Intl.Segmenter | null = null
function graphemes(text: string): Iterable<string> {
  segmenter ??= new Intl.Segmenter('pt-BR', { granularity: 'grapheme' })
  return Array.from(segmenter.segment(text), (part) => part.segment)
}

/** O primeiro nome que pode ser mostrado, ou `null` quando não há nome que valha. */
export function inviterFirstNameOf(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  if (raw.length > 4 * 1024) return null
  if (FORBIDDEN.test(raw)) return null
  const first = raw.normalize('NFC').trim().split(/\s+/u)[0] ?? ''
  if (!first || CONTACT.test(first)) return null
  if (first.length <= INVITER_FIRST_NAME_MAX) return PERSONAL_NAME.test(first) ? first : null
  let name = ''
  let points = 0
  for (const grapheme of graphemes(first)) {
    const size = [...grapheme].length
    if (points + size > INVITER_FIRST_NAME_MAX) break
    name += grapheme
    points += size
  }
  return PERSONAL_NAME.test(name) ? name : null
}

/** O nome já está na forma que se guarda e se mostra (a régua aplicada não o muda). */
export function isInviterFirstName(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && inviterFirstNameOf(value) === value
}
