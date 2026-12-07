import type {
  FamilyAccountLibraryOffersView,
  FamilyAccountLibraryQuoteView,
  FamilyAccountSubscribeOrderView,
  FamilyAccountSubscribeQuoteView,
  FamilyAccountWorkshopGroupQuoteView,
  FamilyAccountWorkshopQuoteView,
} from '@sistemazero/core/commerce/family-order'

/** Cotação e pedido de exemplo da assinatura pela conta (dados fictícios). */
export const viewerId = '33333333-aaaa-4333-8333-333333333333'
export const orderId = '66666666-aaaa-4666-8666-666666666666'
export const sourcePaymentId = '55555555-aaaa-4555-8555-555555555555'

const terms = {
  version: 'termos-familia-2026-12',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://sistemazero.example/termos/familia',
}

export const libraryId = 'bbbbbbbb-aaaa-4bbb-8bbb-bbbbbbbbbbbb'

/** A vitrine de bibliotecas avulsas de quem não assina (dados fictícios). */
export function libraryOffersView(
  over: Partial<FamilyAccountLibraryOffersView> = {},
): FamilyAccountLibraryOffersView {
  return {
    includedInSubscription: false,
    hasMore: false,
    nextCursor: null,
    items: [
      {
        libraryId,
        slug: 'school',
        title: 'Atividades escolares',
        mensal: { priceCents: 2_990 },
        anual: { priceCents: 19_900 },
      },
    ],
    ...over,
  }
}

export function libraryQuoteView(
  over: Partial<FamilyAccountLibraryQuoteView> = {},
): FamilyAccountLibraryQuoteView {
  return {
    libraryId,
    plano: 'anual',
    quoteId: '77777777-bbbb-4777-8777-777777777777',
    checkoutContextId: '88888888-bbbb-4888-8888-888888888888',
    expiresAt: '2099-12-04T15:00:00.000Z',
    component: {
      componentId: '99999999-bbbb-4999-8999-999999999999',
      description: 'Biblioteca Atividades escolares por 12 meses',
      grossCents: 19_900,
      discountCents: 0,
      netCents: 19_900,
      recurring: false,
      terms,
      guaranteeDays: 7,
      paymentMethods: ['pix', 'card'],
    },
    totalCents: 19_900,
    paymentMethods: ['pix', 'card'],
    ...over,
  }
}

export function quoteView(
  over: Partial<FamilyAccountSubscribeQuoteView> = {},
): FamilyAccountSubscribeQuoteView {
  return {
    plano: 'anual',
    quoteId: '77777777-aaaa-4777-8777-777777777777',
    checkoutContextId: '88888888-aaaa-4888-8888-888888888888',
    expiresAt: '2099-12-04T15:00:00.000Z',
    components: [
      {
        componentId: '99999999-aaaa-4999-8999-999999999999',
        kind: 'base',
        description: 'Pacote da família por 12 meses',
        quantity: 1,
        grossCents: 319_000,
        discountCents: 0,
        netCents: 319_000,
        recurring: false,
        endsWithBase: false,
        renewal: null,
        terms,
        guaranteeDays: 7,
        paymentMethods: ['pix', 'card'],
      },
    ],
    totalCents: 319_000,
    paymentMethods: ['pix', 'card'],
    courseCredits: [
      {
        sourcePaymentId,
        owner: 'self',
        name: 'Transformando o vilão em aliado',
        accessEndsAt: '2027-03-01T15:00:00.000Z',
        creditCents: 19_700,
        unusedCents: 19_700,
        coversFirstMonth: false,
        refusal: null,
      },
    ],
    ...over,
  }
}

export function orderView(
  over: Partial<FamilyAccountSubscribeOrderView> = {},
): FamilyAccountSubscribeOrderView {
  return {
    orderId,
    state: 'awaiting_payment',
    inReview: false,
    saleTotalCents: 319_000,
    appliedCreditCents: 19_700,
    newMoneyCents: 299_300,
    components: [
      {
        componentId: '99999999-aaaa-4999-8999-999999999999',
        description: 'Pacote da família por 12 meses',
        recurring: false,
        paid: false,
        delivered: false,
        inReview: false,
        period: null,
      },
    ],
    charges: [
      {
        kind: 'one_time',
        state: 'dispatched',
        amountCents: 299_300,
        pix: {
          copiaECola: '00020126580014BR.GOV.BCB.PIX0136exemplo',
          qrCodeBase64: null,
          expiresAt: '2099-12-04T16:00:00.000Z',
        },
      },
    ],
    ...over,
  }
}

export const payer = {
  name: 'Mariana Costa',
  document: '52998224725',
  phone: '11999998888',
  birth: '1988-05-20',
  address: {
    street: 'Rua das Flores',
    number: '10',
    neighborhood: 'Centro',
    zipcode: '01001000',
    city: 'São Paulo',
    state: 'SP',
  },
}

export const cohortId = 'cccccccc-aaaa-4ccc-8ccc-cccccccccccc'
export const childId = 'dddddddd-aaaa-4ddd-8ddd-dddddddddddd'
export const workshopOperationId = 'eeeeeeee-aaaa-4eee-8eee-eeeeeeeeeeee'

/** A cotação do ingresso: a vaga da criança reservada, dois encontros e o texto aceito. */
export function workshopQuoteView(
  over: Partial<FamilyAccountWorkshopQuoteView> = {},
): FamilyAccountWorkshopQuoteView {
  return {
    operationId: workshopOperationId,
    holdId: 'ffffffff-aaaa-4fff-8fff-ffffffffffff',
    cohortId,
    title: 'Jogos de sábado',
    timeZone: 'America/Sao_Paulo',
    expiresAt: '2099-12-05T13:00:00.000Z',
    occurrences: [
      {
        occurrenceId: '11111111-bbbb-4111-8111-111111111111',
        startsAt: '2099-12-12T17:00:00.000Z',
        endsAt: '2099-12-12T18:00:00.000Z',
      },
      {
        occurrenceId: '22222222-bbbb-4222-8222-222222222222',
        startsAt: '2099-12-19T17:00:00.000Z',
        endsAt: '2099-12-19T18:00:00.000Z',
      },
    ],
    occurrencePriceCents: 8990,
    totalCents: 17980,
    guaranteeDays: 7,
    terms: {
      version: 'oficina-ingresso-2026-12-v2',
      sha256: 'b'.repeat(64),
      text: 'Ingresso da oficina ao vivo "Jogos de sábado": 2 encontro(s), R$ 89,90 cada.',
    },
    ...over,
  }
}

/** A cotação da turma exclusiva: a turma inteira reservada para quem compra. */
export function workshopGroupQuoteView(
  over: Partial<FamilyAccountWorkshopGroupQuoteView> = {},
): FamilyAccountWorkshopGroupQuoteView {
  const { holdId: _holdId, occurrencePriceCents: _price, ...base } = workshopQuoteView()
  return {
    ...base,
    groupBookingId: '99999999-aaaa-4999-8999-999999999999',
    capacity: 6,
    groupOccurrencePriceCents: 39900,
    totalCents: 79800,
    terms: {
      version: 'oficina-turma-exclusiva-2026-12-v2',
      sha256: 'c'.repeat(64),
      text: 'Turma exclusiva da oficina ao vivo "Jogos de sábado": 2 encontro(s), R$ 399,00 cada, para até 6 criança(s).',
    },
    ...over,
  }
}
