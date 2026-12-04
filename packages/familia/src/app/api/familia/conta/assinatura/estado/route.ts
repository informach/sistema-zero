import { familySubscribe } from '@/server/family-subscribe-routes'

/** O andamento de um pedido da própria conta, com o Pix enquanto não for pago. */
export const POST = familySubscribe.status.POST
