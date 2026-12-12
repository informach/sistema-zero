import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/**
 * Marco B (B2, 12/12/2026): as atividades só se abrem pela trilha (sozinhas ou com a biblioteca
 * inteira) e pelo "Para fazer". O índice das bibliotecas leva ao Aprender; a biblioteca, a ficha
 * da atividade e a tentativa continuam abrindo pelos links da trilha e do "Para fazer".
 */
export default function BibliotecasPage(): never {
  redirect('/trilhas')
}
