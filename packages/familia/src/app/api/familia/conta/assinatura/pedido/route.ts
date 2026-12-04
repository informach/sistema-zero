import { familySubscribe } from '@/server/family-subscribe-routes'

/** O pedido da assinatura: a mesma chave e o mesmo corpo retomam o mesmo pedido. */
export const POST = familySubscribe.order.POST
