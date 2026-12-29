import { redirect } from 'next/navigation'

/**
 * A antiga Visão geral: o painel de vendas virou a aba Resumo de Vendas e a entrada do painel é
 * o Hoje (proposta de melhoria do admin, 03/12/2026).
 */
export default function AdminIndexRedirect() {
  redirect('/admin/hoje')
}
