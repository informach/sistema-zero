import { familySubscribe } from '@/server/family-subscribe-routes'

/** A turma exclusiva: reserva a turma inteira e devolve o preço do grupo e o texto. */
export const POST = familySubscribe.workshopGroupQuote.POST
