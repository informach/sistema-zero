import { redirect } from 'next/navigation'
import { assinarHref, FAMILIA_ROUTES } from '@/lib/familia-routes'

/** Links antigos não reaproveitam o pedido, a criança ou o plano da venda descontinuada. */
export default function LibraryPurchasePage() {
  redirect(assinarHref(FAMILIA_ROUTES.bibliotecas))
}
