import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import { Eye, type LucideIcon, MessageCircle, Smile, User } from 'lucide-react'

/** Uma resposta com figura: a palavra, o desenho e a cor dela. */
export interface RespostaComFigura<T extends string = string> {
  id: T
  texto: string
  icone: LucideIcon
  cor: CorDeFuncao
}

/** O que as `Escolhas` esperam de uma lista de respostas com figura. */
export const comoOpcoes = <T extends string>(respostas: readonly RespostaComFigura<T>[]) =>
  respostas.map(({ id, texto, icone, cor }) => ({ id, texto, figura: { icone, cor } }))

export const QUEM_PERGUNTA = 'Quem ou o que incomodou?'

/** De quem ou do que é o relato, com os nomes que o canal de proteção recebe. */
export const QUEM_INCOMODOU = [
  { id: 'adult', texto: 'Uma pessoa adulta', icone: User, cor: 'azul' },
  { id: 'child', texto: 'Outra criança', icone: Smile, cor: 'laranja' },
  { id: 'content', texto: 'Algo que vi aqui', icone: Eye, cor: 'roxo' },
  { id: 'other', texto: 'Outra coisa', icone: MessageCircle, cor: 'verde' },
] as const satisfies readonly RespostaComFigura[]
