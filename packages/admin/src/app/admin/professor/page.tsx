import { redirect } from 'next/navigation'

/** O Hoje mudou de endereço (proposta de melhoria do admin, 03/12/2026). */
export default function ProfessorHomeRedirect() {
  redirect('/admin/hoje')
}
