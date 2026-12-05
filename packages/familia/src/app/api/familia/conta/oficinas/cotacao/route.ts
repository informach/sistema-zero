import { familySubscribe } from '@/server/family-subscribe-routes'

/** Ingresso da oficina: reserva a vaga da criança escolhida e devolve o preço e o texto. */
export const POST = familySubscribe.workshopQuote.POST
