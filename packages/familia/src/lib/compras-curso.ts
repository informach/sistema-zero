export interface CursoComprado {
  paymentId: string
  slug: string
  title: string
  app: 'familia' | 'kids'
  entry: string
  expiresAt: string | null
}
export function cursosDaCompra(
  items: readonly CursoComprado[],
  payment: { id: string; status: string; isMine?: boolean },
  now: number,
) {
  if (payment.status !== 'PAID' || payment.isMine === false) return []
  return items.filter(
    (course) =>
      course.paymentId === payment.id && (!course.expiresAt || Date.parse(course.expiresAt) > now),
  )
}
export function enderecoDaCompra(course: CursoComprado) {
  return (
    '/cursos/' +
    encodeURIComponent(course.slug) +
    '/compra?entrada=' +
    encodeURIComponent(course.entry)
  )
}
