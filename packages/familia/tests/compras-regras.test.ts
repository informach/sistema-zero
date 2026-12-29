import { describe, expect, test } from 'bun:test'
import {
  assinaturaEmDestaque,
  assinaturasNaTela,
  criancasNoPlanoTexto,
  enderecoDoHistorico,
  erroDaAcao,
  erroDaExtra,
  FILTROS_DO_HISTORICO,
  fraseDosAdultos,
  juntarNomes,
  nomesDosAdultos,
  podeIncluirExtra,
  prazoDaRenovacao,
  rotaDaAssinatura,
  vagasDaCrianca,
} from '../src/lib/compras'
import type { FamilySubscriptionsView, MySubscriptionView } from '../src/lib/types'

/** Compras e assinatura da Mesa da família (lote 6, prancha `Compras`): as regras puras. */
const sub = (id: string, over: Partial<MySubscriptionView> = {}): MySubscriptionView => ({
  id,
  status: 'ACTIVE',
  amountInCents: '29700',
  currency: 'BRL',
  card: { brand: 'visa', last4: '4242' },
  intervalMonths: 1,
  repeats: null,
  cyclesCompleted: 1,
  lastChargeAt: null,
  description: 'Pacote da família · mensal',
  createdAt: '2026-11-15T12:00:00.000Z',
  canceledAt: null,
  cancelRequestedAt: null,
  pendingOperation: null,
  billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
  ...over,
})

const familia = (over: Partial<FamilySubscriptionsView> = {}): FamilySubscriptionsView => ({
  items: [{ ...sub('fam'), payerFirstName: 'Mariana', isMine: true, canManageCard: true }],
  adults: [
    { firstName: 'Mariana', isYou: true },
    { firstName: 'Rafael', isYou: false },
  ],
  principalFirstName: 'Mariana',
  callerCanManageBilling: true,
  ...over,
})

describe('Compras: as assinaturas na tela', () => {
  test('a da família vence a mesma da conta; as antigas da conta seguem com a troca do cartão', () => {
    const lista = assinaturasNaTela(familia(), [sub('fam'), sub('antiga', { status: 'EXPIRED' })])
    expect(lista.map((item) => [item.id, item.daFamilia, item.podeTrocarCartao])).toEqual([
      ['fam', true, true],
      ['antiga', false, true],
    ])
    expect(assinaturaEmDestaque(lista)?.id).toBe('fam')
    expect(assinaturasNaTela(null, [sub('a')])[0]?.daFamilia).toBe(false)
    expect(assinaturaEmDestaque([])).toBeNull()
  })

  test('o anual pago sem recorrência oferece a extra só após ocupar as vagas', () => {
    expect(podeIncluirExtra(null)).toBe(false)
    expect(podeIncluirExtra(null, false)).toBe(false)
    expect(podeIncluirExtra(null, true)).toBe(true)
    const mensal = assinaturasNaTela(familia(), [])[0]!
    expect(podeIncluirExtra(mensal, false)).toBe(false)
    expect(podeIncluirExtra(mensal, true)).toBe(true)
    expect(podeIncluirExtra({ ...mensal, cyclesCompleted: 0 }, true)).toBe(false)
    expect(podeIncluirExtra({ ...mensal, podeTrocarCartao: false }, true)).toBe(false)
  })

  test('pausar e cancelar pela rota da família ou pela da conta', () => {
    expect(rotaDaAssinatura({ id: 'x/y', daFamilia: true })).toBe(
      '/api/payments/my/family-subscriptions/x%2Fy',
    )
    expect(rotaDaAssinatura({ id: 'a', daFamilia: false })).toBe('/api/payments/my/subscriptions/a')
  })

  test('os nomes dos adultos e das crianças', () => {
    expect(nomesDosAdultos(familia().adults)).toBe('Mariana e Rafael')
    expect(nomesDosAdultos([{ firstName: null, isYou: true }])).toBe('Você')
    expect(nomesDosAdultos([{ firstName: null, isYou: false }])).toBeNull()
    expect(juntarNomes(['Theo', 'Sofia', 'Lia'])).toBe('Theo, Sofia e Lia')
    expect(criancasNoPlanoTexto({ usadas: 2, limite: 2, nomes: [] })).toBe('2 de 2')
    expect(criancasNoPlanoTexto({ usadas: 3, limite: null, nomes: [] })).toBe('3')
  })

  test('a faixa de quem mais vê: para quem paga e para o outro adulto', () => {
    const lista = assinaturasNaTela(familia(), [])
    const pagante = lista[0]
    if (!pagante) throw new Error('sem assinatura')
    expect(fraseDosAdultos(familia(), pagante)).toEqual({
      destaque: 'Rafael também vê o que a família contratou',
      resto:
        ' e pode pausar ou cancelar a renovação. Os dois recebem o aviso. A pausa não reativa a cobrança automaticamente.',
    })
    const outro = familia({
      items: [{ ...sub('fam'), payerFirstName: 'Mariana', isMine: false, canManageCard: false }],
      adults: [
        { firstName: 'Mariana', isYou: false },
        { firstName: 'Rafael', isYou: true },
      ],
    })
    const vista = assinaturasNaTela(outro, [])[0]
    if (!vista) throw new Error('sem assinatura')
    expect(fraseDosAdultos(outro, vista)?.destaque).toBe('Mariana paga a assinatura da família.')
    expect(fraseDosAdultos({ adults: [{ firstName: 'Mariana', isYou: true }] }, pagante)).toBeNull()
  })

  test('as recusas de pausar e cancelar', () => {
    expect(erroDaAcao('pausar', 'PARENT_REAUTH_REQUIRED').reauth).toBe(true)
    expect(erroDaAcao('cancelar', 'FAMILY_SUBSCRIPTION_ACTION_TAKEN').texto).toContain(
      'Outro adulto da família já pediu',
    )
    expect(erroDaAcao('cancelar', null).texto).toContain('cancelamento')
    expect(erroDaAcao('pausar', 'SUBSCRIPTION_PAUSE_UNAVAILABLE').texto).toContain('mensal')
  })
})

describe('Compras: histórico, vagas e extras', () => {
  test('os filtros e o endereço do histórico (um tipo por vez, a família só quando há)', () => {
    expect(FILTROS_DO_HISTORICO.map((filtro) => filtro.kind)).toEqual([
      null,
      'subscription',
      'course',
    ])
    expect(enderecoDoHistorico({ limit: 20, offset: 0, kind: null, familia: false })).toBe(
      '/api/payments/my?limit=20&offset=0',
    )
    expect(enderecoDoHistorico({ limit: 20, offset: 40, kind: 'course', familia: true })).toBe(
      '/api/payments/my?limit=20&offset=40&kind=course&scope=family',
    )
  })

  test('as vagas de uma criança: a origem e o desde, sem repetir', () => {
    expect(
      vagasDaCrianca([
        { source: { kind: 'purchase' }, startsAt: '2026-11-15T12:00:00.000Z' },
        { source: { kind: 'purchase' }, startsAt: '2026-11-15T12:00:00.000Z' },
        { source: { kind: 'institution_contract' } },
      ]),
    ).toEqual([
      { origem: 'Compra da família', desde: '2026-11-15T12:00:00.000Z' },
      { origem: 'Escola', desde: null },
    ])
  })

  test('a recusa de incluir a criança extra usa a frase do funil', () => {
    expect(
      erroDaExtra('FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE', 'A próxima mensalidade sai amanhã.'),
    ).toBe('A próxima mensalidade sai amanhã.')
    expect(erroDaExtra('PARENT_REAUTH_REQUIRED', 'x')).toContain('confirme que é você')
    expect(erroDaExtra('FAMILY_EXTRA_LIMIT', null)).toContain('máximo')
  })
})

test('prazo da mensalidade aparece só para quem paga, do fim pago até o limite de Brasília', () => {
  const base = assinaturasNaTela(familia(), [])[0]!
  const item = {
    ...base,
    billing: {
      ...base.billing!,
      paidPeriod: { startsAt: '2027-03-28T03:00:00Z', endsAt: '2027-04-28T03:00:00Z' },
    },
  }
  const fim = Date.parse('2027-05-05T03:00:00Z')
  expect(prazoDaRenovacao(item, Date.parse(item.billing.paidPeriod.endsAt) - 1)).toBeNull()
  expect(prazoDaRenovacao(item, fim - 1)?.encerrada).toBe(false)
  expect(prazoDaRenovacao(item, fim)?.encerrada).toBe(true)
  expect(prazoDaRenovacao(item, fim)?.data).toContain('00:00')
  expect(prazoDaRenovacao({ ...item, minha: false }, fim)).toBeNull()
  expect(prazoDaRenovacao({ ...item, intervalMonths: 12 }, fim)).toBeNull()
  expect(prazoDaRenovacao({ ...item, status: 'CANCELED' }, fim)).toBeNull()
})
