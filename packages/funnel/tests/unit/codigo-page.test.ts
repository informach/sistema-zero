import { beforeEach, describe, expect, test } from 'bun:test'
import { TERMOS_PLANO_CODIGO } from '../../src/content/termos-plano-codigo'
import { type CatalogOfferView, clearOfferCache } from '../../src/server/catalog'
import {
  CODIGO_TEXTOS,
  type CodePlanPrices,
  type CodigoPageView,
  codePlanPrices,
  codigoPage,
  handleCodigoSubmit,
  type InstitutionCodeLookup,
  institutionInitials,
  kidsCodeLinks,
  parseInstitutionCodeLookup,
  readCodePlanPrices,
  readCommunityMonthlyCents,
} from '../../src/server/codigo-page'
import { clearPrimaryOfferCache } from '../../src/server/page-offer'
import { createFakeGateway } from '../fakes/fake-gateway'

// Lote 14 (Famílias e Escolas): a página do código, seções 7.1 a 7.3 do contrato.

const KIDS = 'https://kids.example'
const PRICES: CodePlanPrices = {
  monthlyCents: 6990,
  pixCents: 39900,
  pixMonths: 6,
  guaranteeDays: 7,
}

function found(
  institutionKind: 'escola' | 'clinica' | 'parceira',
  state: 'disponivel' | 'preparando' | 'pausada' | 'encerrada' | 'sem-plano' = 'disponivel',
  institutionName = 'Clínica Girassol',
): InstitutionCodeLookup {
  return {
    kind: 'found',
    code: { kind: 'instituicao', code: 'GIRASSOL-CRIAR', institutionName, institutionKind, state },
  }
}

function page(
  lookup: InstitutionCodeLookup,
  overrides: Partial<Parameters<typeof codigoPage>[0]> = {},
) {
  return codigoPage({
    lookup,
    prices: PRICES,
    communityMonthlyCents: 9700,
    kidsUrl: KIDS,
    ...overrides,
  })
}

/** O `Intl` separa o "R$" do valor com espaço não separável: os testes comparam com espaço. */
function disponivel(view: CodigoPageView) {
  if (view.kind !== 'disponivel') throw new Error(`esperava disponível, veio ${view.kind}`)
  return JSON.parse(JSON.stringify(view).replaceAll(' ', ' ')) as typeof view
}

/** Todo o texto que a página mostra (para as varreduras). */
function textoDe(view: CodigoPageView): string {
  return JSON.stringify(view)
}

beforeEach(() => {
  clearOfferCache()
  clearPrimaryOfferCache()
})

describe('a consulta do código', () => {
  test('200 com a vista pública vira a instituição', () => {
    const lookup = parseInstitutionCodeLookup(
      {
        status: 200,
        body: {
          code: {
            kind: 'instituicao',
            code: 'GIRASSOL-CRIAR',
            institutionName: 'Clínica Girassol',
            institutionKind: 'clinica',
            state: 'disponivel',
          },
        },
      },
      'GIRASSOL-CRIAR',
    )
    expect(lookup.kind).toBe('found')
  })

  test('404 do serviço é "não encontramos"; o 404 da borda (rota ausente) é fora do ar', () => {
    expect(
      parseInstitutionCodeLookup(
        { status: 404, body: { error: { code: 'INSTITUTION_CODE_NOT_FOUND', message: 'x' } } },
        'X-Y-Z',
      ).kind,
    ).toBe('not-found')
    expect(
      parseInstitutionCodeLookup(
        { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Rota não encontrada' } } },
        'X-Y-Z',
      ).kind,
    ).toBe('unavailable')
    expect(parseInstitutionCodeLookup({ status: 502, body: null }, 'X-Y-Z').kind).toBe(
      'unavailable',
    )
    expect(parseInstitutionCodeLookup({ status: 429, body: null }, 'X-Y-Z').kind).toBe(
      'rate-limited',
    )
  })

  test('kind desconhecido (o bilhete do lote 28) é "não encontramos"; corpo torto é fora do ar', () => {
    expect(
      parseInstitutionCodeLookup(
        { status: 200, body: { code: { kind: 'bilhete', code: 'ABC-123' } } },
        'ABC-123',
      ).kind,
    ).toBe('not-found')
    expect(
      parseInstitutionCodeLookup(
        { status: 200, body: { code: { kind: 'instituicao', code: 'ABC-123' } } },
        'ABC-123',
      ).kind,
    ).toBe('unavailable')
  })
})

describe('os estados da 7.3', () => {
  test('não encontrado, limite e fora do ar', () => {
    expect(page({ kind: 'not-found' })).toEqual({
      kind: 'nao-encontrado',
      status: 404,
      titulo: 'Não encontramos este código',
      texto:
        'Confira o código com quem passou para você. Ele tem letras, números e hífen, como GIRASSOL-CRIAR.',
    })
    expect(page({ kind: 'rate-limited' })).toEqual({
      kind: 'limite',
      status: 429,
      texto: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
    })
    expect(page({ kind: 'unavailable' })).toEqual({
      kind: 'fora-do-ar',
      status: 503,
      texto: 'Não conseguimos conferir o código agora. Tente de novo em instantes.',
    })
  })

  test('preparando, pausada, encerrada e sem plano: a frase do core, sem preço', () => {
    const textos = {
      preparando:
        'As inscrições pelo código da Clínica Girassol ainda não começaram. A Clínica Girassol avisa quando começarem.',
      pausada:
        'As inscrições pelo código da Clínica Girassol estão pausadas. Fale com Clínica Girassol para saber quando voltam.',
      encerrada: 'Este código não vale mais.',
      'sem-plano':
        'Este código não dá acesso ao plano da família. Fale com quem passou o código para você.',
    } as const
    for (const [state, texto] of Object.entries(textos)) {
      const view = page(found('clinica', state as keyof typeof textos))
      expect(view).toEqual({
        kind: 'estado',
        status: 200,
        selo: { iniciais: 'CG', nome: 'Clínica Girassol' },
        texto,
      })
      expect(textoDe(view)).not.toContain('R$')
    }
  })

  test('sem as ofertas do catálogo a página não abre (nunca sem preço)', () => {
    expect(page(found('clinica'), { prices: null })).toEqual({
      kind: 'fora-do-ar',
      status: 503,
      texto: CODIGO_TEXTOS.foraDoAr,
    })
  })
})

describe('a E1 (clínica e parceira) e a B3 (escola) da 7.2', () => {
  test('clínica: textos, passo do código, cartão do plano e os links do app Kids', () => {
    const view = disponivel(page(found('clinica')))
    expect(view.h1).toBe('A Clínica Girassol convidou a sua família para o Sistema Zero')
    expect(view.texto).toBe(
      'Aqui a criança aprende a pensar criando os próprios jogos. Quem atende a criança na Clínica Girassol combina um plano com vocês e acompanha o que a criança pratica. A participação é opcional.',
    )
    expect(view.passoCodigo).toEqual({
      titulo: '1. O código da clínica',
      linha: 'Código que a clínica passou: GIRASSOL-CRIAR',
      ok: 'Tudo certo: Clínica Girassol.',
    })
    expect(view.continuar).toEqual({
      href: 'https://kids.example/codigo/GIRASSOL-CRIAR',
      label: 'Continuar a inscrição',
      nota: 'Você entra com a sua conta do Sistema Zero ou cria uma. Depois cadastra a criança, autoriza o acompanhamento e escolhe como pagar.',
    })
    expect(view.cartao).toEqual({
      titulo: 'O plano da família, com o código da clínica',
      preco: 'R$ 69,90 por mês',
      alternativa: 'ou 6 meses por R$ 399 no Pix',
      itens: [
        'Todos os cursos da Jornada do Criador',
        'Estúdio, Pinta, Pensa e Molda livres, para criar à vontade',
        'O acompanhamento da Clínica Girassol, com o que vocês combinarem',
        'Os cursos para pais e a área dos pais para você',
        'O mesmo valor cobre até 2 filhos',
      ],
    })
    expect(view.jaTemPlano).toEqual({
      titulo: 'Já tem o plano da família?',
      texto:
        'Entre com a sua conta. Quem já tem o plano pelo código de uma escola ou instituição não paga de novo. Quem paga R$ 97 continua nos R$ 97 e não paga nada a mais. Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.',
      link: {
        href: 'https://kids.example/login/responsavel?next=%2Fpais%2Fcodigo%2FGIRASSOL-CRIAR',
        label: 'Entrar com a minha conta',
      },
    })
    expect(view.pagamento).toEqual({
      titulo: 'Para onde vai o pagamento',
      texto:
        'O pagamento é feito ao Sistema Zero. A Clínica Girassol não recebe nenhum valor pela sua inscrição.',
    })
    expect(view.letraMiuda).toBe(
      'Você pode cancelar quando quiser, na área dos pais, e a criança usa até o fim do mês pago. Nos primeiros 7 dias, devolvemos o valor inteiro. No Pix, o acesso vale pelos 6 meses pagos.',
    )
  })

  test('parceira: "Quem acompanha" e "do projeto"; nome fora da tabela fica sem artigo', () => {
    const view = disponivel(page(found('parceira', 'disponivel', 'Girassol Criativo')))
    expect(view.h1).toBe('Girassol Criativo convidou a sua família para o Sistema Zero')
    expect(view.texto).toContain('Quem acompanha a criança em Girassol Criativo combina')
    expect(view.passoCodigo?.titulo).toBe('1. O código do projeto')
    expect(view.passoCodigo?.linha).toBe('Código que o projeto passou: GIRASSOL-CRIAR')
    expect(view.cartao.titulo).toBe('O plano da família, com o código do projeto')
    expect(view.cartao.itens[2]).toBe(
      'O acompanhamento de Girassol Criativo, com o que vocês combinarem',
    )
  })

  test('escola: sem o passo do código, o encontro semanal e "Já paga os R$ 97?"', () => {
    const view = disponivel(page(found('escola', 'disponivel', 'Escola Monteiro Lobato')))
    expect(view.h1).toBe('Criação de Jogos no contraturno da Escola Monteiro Lobato')
    expect(view.texto).toBe(
      'As crianças aprendem a pensar criando os próprios jogos. A participação é opcional.',
    )
    expect(view.passoCodigo).toBeNull()
    expect(view.cartao.titulo).toBe('O plano da família, com o código da escola')
    expect(view.cartao.itens[2]).toBe('O encontro semanal na escola e o uso em casa')
    expect(view.jaTemPlano.titulo).toBe('Já paga os R$ 97?')
    expect(view.jaTemPlano.texto).toBe(
      'Você continua nos R$ 97, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.',
    )
    expect(view.pagamento.texto).toBe(
      'O pagamento é feito ao Sistema Zero. A Escola Monteiro Lobato não recebe nenhum valor pela sua inscrição.',
    )
  })

  test('sem a oferta principal da Comunidade, a frase diz "o plano completo"', () => {
    const clinica = disponivel(page(found('clinica'), { communityMonthlyCents: null }))
    expect(clinica.jaTemPlano.texto).toContain(
      'Quem paga o plano completo continua nele e não paga nada a mais.',
    )
    expect(textoDe(clinica)).not.toContain('R$ 97')
    const escola = disponivel(page(found('escola'), { communityMonthlyCents: null }))
    expect(escola.jaTemPlano.titulo).toBe('Já paga o plano completo?')
  })

  test('preço, garantia e prazo vêm das ofertas: nada escrito à mão', () => {
    const view = disponivel(
      page(found('clinica'), {
        prices: { monthlyCents: 7490, pixCents: 42000, pixMonths: 3, guaranteeDays: null },
      }),
    )
    expect(view.cartao.preco).toBe('R$ 74,90 por mês')
    expect(view.cartao.alternativa).toBe('ou 3 meses por R$ 420 no Pix')
    expect(view.letraMiuda).toBe(
      'Você pode cancelar quando quiser, na área dos pais, e a criança usa até o fim do mês pago. No Pix, o acesso vale pelos 3 meses pagos.',
    )
  })

  test('a página pública não mostra pessoas nem usa pronome para a criança', () => {
    for (const kind of ['escola', 'clinica', 'parceira'] as const) {
      const texto = textoDe(page(found(kind)))
      for (const proibido of [' ele ', ' ela ', ' dele ', ' dela ', 'profissional'])
        expect(texto).not.toContain(proibido)
    }
  })
})

describe('as ofertas do plano no catálogo', () => {
  const offer = (patch: Partial<CatalogOfferView>): CatalogOfferView => ({
    offerId: 'x',
    slug: 'plano-familia-codigo-mensal',
    name: 'Plano',
    priceCents: 6990,
    compareAtPriceCents: null,
    currency: 'BRL',
    guaranteeDays: 7,
    installmentsMax: 1,
    productName: 'Plano',
    productSku: 'plano-familia-codigo',
    allowsCoupon: false,
    pricingMode: 'subscription',
    accessMode: 'billing_cycle',
    accessDurationValue: null,
    accessDurationUnit: null,
    billingIntervalMonths: 1,
    altOffer: null,
    pageSellable: false,
    paymentMethods: null,
    includes: [],
    ...patch,
  })
  const pix = offer({
    slug: 'plano-familia-codigo-6-meses',
    priceCents: 39900,
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    billingIntervalMonths: null,
  })

  test('a mensal e a irmã de 6 meses dão os preços; qualquer outra coisa, null', () => {
    expect(codePlanPrices(offer({}), pix)).toEqual(PRICES)
    expect(codePlanPrices(null, pix)).toBeNull()
    expect(codePlanPrices(offer({}), null)).toBeNull()
    expect(codePlanPrices(offer({ productSku: 'comunidade-dos-criadores' }), pix)).toBeNull()
    expect(codePlanPrices(offer({ billingIntervalMonths: 12 }), pix)).toBeNull()
    expect(codePlanPrices(offer({}), { ...pix, accessDurationUnit: 'days' })).toBeNull()
  })

  test('readCodePlanPrices lê a mensal e a irmã do alternador dela no catálogo', async () => {
    const gw = createFakeGateway()
    gw.setOfferConfig('plano-familia-codigo-mensal', {
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      productSku: 'plano-familia-codigo',
      altOffer: { slug: 'plano-familia-codigo-6-meses' },
    })
    gw.setOfferConfig('plano-familia-codigo-6-meses', {
      priceCents: 39900,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      productSku: 'plano-familia-codigo',
    })
    expect(await readCodePlanPrices(gw.gateway)).toEqual(PRICES)
  })

  test('o "R$ 97" é a principal mensal da Comunidade Kids; sem ela, null', async () => {
    const gw = createFakeGateway()
    gw.setProductPrimary('comunidade-dos-criadores', 'comunidade-dos-criadores-mensal')
    gw.setOfferConfig('comunidade-dos-criadores-mensal', {
      priceCents: 9700,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      productSku: 'comunidade-dos-criadores',
    })
    expect(await readCommunityMonthlyCents(gw.gateway)).toBe(9700)
    clearPrimaryOfferCache()
    const sem = createFakeGateway()
    expect(await readCommunityMonthlyCents(sem.gateway)).toBeNull()
  })
})

describe('peças menores', () => {
  test('as iniciais do selo saem das duas primeiras palavras', () => {
    expect(institutionInitials('Clínica Girassol')).toBe('CG')
    expect(institutionInitials('Escola Estadual Monteiro Lobato')).toBe('EE')
    expect(institutionInitials('Girassol')).toBe('G')
  })

  test('os links do app Kids respeitam a barra no fim da variável', () => {
    expect(kidsCodeLinks('https://kids.example/', 'ABC-123')).toEqual({
      conta: 'https://kids.example/codigo/ABC-123',
      entrar: 'https://kids.example/login/responsavel?next=%2Fpais%2Fcodigo%2FABC-123',
    })
  })
})

describe('POST /api/codigo', () => {
  const post = (body: string, type: string) =>
    handleCodigoSubmit(
      new Request('http://funnel/api/codigo', {
        method: 'POST',
        headers: { 'content-type': type },
        body,
      }),
    )

  test('JSON: normaliza e devolve a página do código; formato impossível dá a frase da 7.1', async () => {
    const ok = await post(JSON.stringify({ codigo: ' girassol criar ' }), 'application/json')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ location: '/codigo/GIRASSOL-CRIAR' })
    const bad = await post(JSON.stringify({ codigo: '!' }), 'application/json')
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({
      error: {
        code: 'INVALID_CODE',
        message: 'Confira o código: ele tem letras, números e hífen, como GIRASSOL-CRIAR.',
      },
    })
  })

  test('formulário sem script: 303 para a página do código, ou de volta ao campo', async () => {
    const ok = await post('codigo=girassol-criar', 'application/x-www-form-urlencoded')
    expect(ok.status).toBe(303)
    expect(ok.headers.get('location')).toBe('/codigo/GIRASSOL-CRIAR')
    const bad = await post('codigo=%21', 'application/x-www-form-urlencoded')
    expect(bad.status).toBe(303)
    expect(bad.headers.get('location')).toBe('/codigo?erro=formato')
  })
})

describe('lote 15: as frases da troca voltam (seção 9.4)', () => {
  test('E1 e B3 dizem que a troca para o plano pelo código fica em Conta e acontece no fim do período pago', () => {
    const frase =
      'Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.'
    expect(disponivel(page(found('clinica'))).jaTemPlano.texto.endsWith(frase)).toBe(true)
    expect(disponivel(page(found('parceira'))).jaTemPlano.texto.endsWith(frase)).toBe(true)
    expect(disponivel(page(found('escola'))).jaTemPlano.texto.endsWith(frase)).toBe(true)
    const semPreco = disponivel(page(found('escola'), { communityMonthlyCents: null }))
    expect(semPreco.jaTemPlano.texto.endsWith(frase)).toBe(true)
  })
})

describe('o termo do plano pelo código (acerto 2)', () => {
  const texto = JSON.stringify(TERMOS_PLANO_CODIGO)

  test('diz o que existe: 7 dias, cartão até o fim do mês, Pix de 6 meses, até 2 crianças', () => {
    for (const trecho of [
      '7 (sete) dias',
      'reembolso integral',
      'até o fim do mês já pago',
      '6 (seis) meses',
      'não há devolução',
      'até 2 (dois) perfis',
      'A Instituição não recebe nenhum valor pela Inscrição.',
      'encerrar o acompanhamento quando quiser, na área dos pais',
    ])
      expect(texto).toContain(trecho)
  })

  test('não promete o preço "enquanto durar" nem escreve valor à mão', () => {
    for (const proibido of ['enquanto durar', 'R$']) expect(texto).not.toContain(proibido)
  })

  test('lote 15: a compra pela tela Planos, a troca, o crédito, o pedido guardado e a renovação', () => {
    for (const trecho of [
      'pela tela Planos',
      'Encerrar a Inscrição não cancela a assinatura mensal em andamento',
      'Nenhuma troca acontece sem o pedido do Responsável.',
      'a primeira cobrança do plano novo desconta a parte do valor já pago',
      'arredondada a favor do Responsável',
      'A assinatura anterior é cancelada assim que esse pagamento é confirmado',
      'por pedido guardado',
      'a assinatura atual deixa de renovar na hora',
      'Se o Responsável não assinar, o acesso termina no fim do período pago.',
      'desfazer o pedido não reativa a assinatura anterior',
      'Sem compra, o pedido vence 30 (trinta) dias depois do dia da troca.',
      'O período novo começa no fim do período atual, sem perder nenhum dia já pago.',
      'Numa troca de plano, a garantia vale para o valor cobrado pela troca.',
    ])
      expect(texto).toContain(trecho)
  })
})
