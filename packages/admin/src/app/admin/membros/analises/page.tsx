import { redirect } from 'next/navigation'

/**
 * As análises por curso viraram a aba Saúde do editor do curso (melhoria do admin, Lote 11). O
 * endereço antigo continua abrindo e leva à lista de cursos.
 */
export default function AnalisesPage(): never {
  redirect('/admin/membros/cursos')
}
