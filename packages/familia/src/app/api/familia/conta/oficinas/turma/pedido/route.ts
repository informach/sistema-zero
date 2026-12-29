import { familySubscribe } from '@/server/family-subscribe-routes'

/** O pedido da turma exclusiva (Pix ou cartão); o estado é `/api/familia/conta/assinatura/estado`. */
export const POST = familySubscribe.workshopGroupOrder.POST
