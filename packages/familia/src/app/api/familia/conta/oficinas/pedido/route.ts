import { familySubscribe } from '@/server/family-subscribe-routes'

/** O pedido do ingresso da oficina (Pix ou cartão); o estado é `/api/familia/conta/assinatura/estado`. */
export const POST = familySubscribe.workshopOrder.POST
