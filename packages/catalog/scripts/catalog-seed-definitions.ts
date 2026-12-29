import type { CreateOfferCommand } from '../src/application/create-offer/create-offer.service'
import type { CreateProductCommand } from '../src/application/create-product/create-product.service'

/** Approved payloads extracted unchanged from seed.ts (SHA-256 4f2b8694a02b1c570a5a041d3abf3b4b80585d54ce24ffb22bee270cea8f4e8f).
 * References use SKU until application; this module performs no I/O. */
export type CatalogSeedProduct = Omit<CreateProductCommand, 'components'> & {
  components?: { productSku: string; sortOrder?: number; isPrimary?: boolean }[]
}
export type CatalogSeedOffer = Omit<CreateOfferCommand, 'productId' | 'items'> & {
  productSku: string
  items?: { productSku: string; sortOrder?: number }[]
}

export const CATALOG_SEED_PRODUCTS: readonly CatalogSeedProduct[] = [
  {
    audience: 'kids',
    sku: 'estudio-completo',
    slug: 'estudio-completo',
    name: 'Estúdio Completo',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'O editor completo do Sistema Zero (blocos, ponte e código) liberado para a criança criar seus próprios jogos e apps na comunidade kids.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'estudio-completo',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'pensa',
    slug: 'pensa',
    name: 'Pensa',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'O app de planejamento do Sistema Zero: a criança clareia a ideia com o Zappy, enxerga o jogo, transforma tudo em missões e lança de verdade, versão por versão.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'pensa',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'pinta',
    slug: 'pinta',
    name: 'Pinta',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'O ateliê do Sistema Zero: a criança desenha os personagens (com animações!), cenários e peças dos próprios jogos, em pixel art e desenho livre, e usa tudo direto no Estúdio.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'pinta',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'molda',
    slug: 'molda',
    name: 'Molda',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'A oficina 3D do Sistema Zero: a criança monta modelos com caixas, rampas, cilindros e bolas, pinta direto na superfície, cria texturas e céus 360°, e usa tudo nos jogos 3D do Estúdio.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'molda',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'clube-dos-criadores',
    slug: 'clube-dos-criadores',
    name: 'Clube dos Criadores',
    kind: 'community',
    status: 'active',
    sellable: true,
    description:
      'Acesso ao Clube dos Criadores: o fórum da comunidade kids para conversar com os colegas e mostrar os projetos.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'clube-dos-criadores',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'mural-dos-criadores',
    slug: 'mural-dos-criadores',
    name: 'Mural dos Criadores',
    kind: 'community',
    status: 'active',
    sellable: true,
    description:
      'Acesso ao Mural dos Criadores: a vitrine onde a galera vê e curte os jogos criados pela comunidade kids.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'mural-dos-criadores',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'desafio-primeiro-jogo',
    slug: 'desafio-primeiro-jogo',
    name: 'Desafio do Primeiro Jogo',
    kind: 'course',
    status: 'active',
    sellable: true,
    description:
      'O desafio que leva a criança a criar o seu PRIMEIRO jogo, do zero, no Estúdio do Sistema Zero — passo a passo, com direito a publicar no Mural dos Criadores.',
    fulfillment: {
      accessType: 'course',
      courseRef: 'desafio-primeiro-jogo',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'todos-os-cursos-kids',
    slug: 'todos-os-cursos-kids',
    name: 'Todos os cursos kids',
    kind: 'course',
    status: 'active',
    sellable: false,
    description:
      'Chave-mestra da trilha kids: libera todos os cursos infantis publicados, os de hoje e os que ainda vão entrar. Entregue apenas dentro da Comunidade dos Criadores.',
    fulfillment: {
      accessType: 'all_kids_courses',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'kids',
    sku: 'comunidade-dos-criadores',
    slug: 'comunidade-dos-criadores',
    name: 'Comunidade dos Criadores',
    kind: 'bundle',
    status: 'active',
    sellable: true,
    description:
      'A assinatura da plataforma kids inteira: todos os cursos com professor acompanhando, o Clube e o Mural dos Criadores, e o kit de criação livre (Estúdio Completo, Pensa, Pinta e Molda).',
    components: [
      {
        isPrimary: true,
        sortOrder: 0,
        productSku: 'todos-os-cursos-kids',
      },
      {
        sortOrder: 1,
        productSku: 'clube-dos-criadores',
      },
      {
        sortOrder: 2,
        productSku: 'mural-dos-criadores',
      },
      {
        sortOrder: 3,
        productSku: 'estudio-completo',
      },
      {
        sortOrder: 4,
        productSku: 'pensa',
      },
      {
        sortOrder: 5,
        productSku: 'pinta',
      },
      {
        sortOrder: 6,
        productSku: 'molda',
      },
    ],
  },
  // O PLANO PELO CÓDIGO (29/11/2026, Famílias e Escolas, lote 13; regras 3 e 8): o molde da
  // Comunidade Kids sem o Clube e sem o Mural dos Criadores. A chave-mestra Kids é a principal e
  // abre também os cursos para pais, como na Comunidade. O SKU é o `CODE_PLAN_PRODUCT_SKU` de
  // `@sistemazero/core/family-tier`: a régua do degrau e o grupo de planos leem este nome.
  {
    audience: 'kids',
    sku: 'plano-familia-codigo',
    slug: 'plano-familia-codigo',
    name: 'Plano da família pelo código',
    kind: 'bundle',
    status: 'active',
    sellable: true,
    description:
      'O plano da família para quem chega pelo código de uma escola ou instituição parceira: todos os cursos kids, os cursos para pais e o kit de criação livre (Estúdio Completo, Pensa, Pinta e Molda).',
    components: [
      {
        isPrimary: true,
        sortOrder: 0,
        productSku: 'todos-os-cursos-kids',
      },
      {
        sortOrder: 1,
        productSku: 'estudio-completo',
      },
      {
        sortOrder: 2,
        productSku: 'pensa',
      },
      {
        sortOrder: 3,
        productSku: 'pinta',
      },
      {
        sortOrder: 4,
        productSku: 'molda',
      },
    ],
  },
  // O PERFIL EXTRA (lote 13, regra 5): cada criança além das duas do plano. A oferta SOMA uma
  // criança ao teto da conta (`content.extraProfiles`). A chave `perfil-extra` não abre curso,
  // ferramenta nem espaço do hub; na régua do degrau o SKU é neutro (`EXTRA_PROFILE_PRODUCT_SKU`).
  {
    audience: 'kids',
    sku: 'perfil-extra',
    slug: 'perfil-extra',
    name: 'Perfil extra',
    kind: 'service',
    status: 'active',
    sellable: true,
    description: 'Mais uma criança na conta da família, além das duas que o plano inclui.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'perfil-extra',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'todos-os-cursos-adultos',
    slug: 'todos-os-cursos-adultos',
    name: 'Todos os cursos adultos',
    kind: 'course',
    status: 'active',
    sellable: false,
    description:
      'Chave-mestra da área adulta: libera todos os cursos gravados adultos publicados, os de hoje e os que ainda vão entrar. Não concede vaga em oficina ao vivo. Entregue apenas dentro da Comunidade dos Criadores adulta.',
    fulfillment: {
      accessType: 'all_courses',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-estudio-completo',
    slug: 'adult-estudio-completo',
    name: 'Estúdio Completo (adultos)',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'O Estúdio livre da área adulta, com a paleta de blocos conquistada nos cursos concluídos.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-estudio-completo',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-pinta',
    slug: 'adult-pinta',
    name: 'Pinta (adultos)',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description: 'O editor de imagens dos jogos (pixel art, animações e cenários) da área adulta.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-pinta',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-molda',
    slug: 'adult-molda',
    name: 'Molda (adultos)',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description: 'A oficina 3D da área adulta: modelos low poly, texturas e céus para os jogos.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-molda',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-pensa',
    slug: 'adult-pensa',
    name: 'Pensa (adultos)',
    kind: 'tool',
    status: 'active',
    sellable: true,
    description:
      'O planejamento guiado de jogos da área adulta. O uso depende também da etapa da jornada que libera a formação avançada.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-pensa',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-clube-dos-criadores',
    slug: 'adult-clube-dos-criadores',
    name: 'Clube dos Criadores (adultos)',
    kind: 'community',
    status: 'active',
    sellable: true,
    description: 'O espaço de conversa da área adulta, separado do Clube kids.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-clube-dos-criadores',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'adult-mural-dos-criadores',
    slug: 'adult-mural-dos-criadores',
    name: 'Mural dos Criadores (adultos)',
    kind: 'community',
    status: 'active',
    sellable: true,
    description: 'A vitrine dos jogos publicados na área adulta, separada do Mural kids.',
    fulfillment: {
      accessType: 'community',
      courseRef: 'adult-mural-dos-criadores',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'comunidade-dos-criadores-adulto',
    slug: 'comunidade-dos-criadores-adulto',
    name: 'Comunidade dos Criadores (adultos)',
    kind: 'bundle',
    status: 'active',
    sellable: true,
    description:
      'A assinatura da área adulta: todos os cursos gravados adultos, o Clube e o Mural adultos e as ferramentas de criação livre (Estúdio, Pinta, Molda e Pensa), liberadas pela jornada.',
    components: [
      {
        isPrimary: true,
        sortOrder: 0,
        productSku: 'todos-os-cursos-adultos',
      },
      {
        sortOrder: 1,
        productSku: 'adult-clube-dos-criadores',
      },
      {
        sortOrder: 2,
        productSku: 'adult-mural-dos-criadores',
      },
      {
        sortOrder: 3,
        productSku: 'adult-estudio-completo',
      },
      {
        sortOrder: 4,
        productSku: 'adult-pinta',
      },
      {
        sortOrder: 5,
        productSku: 'adult-molda',
      },
      {
        sortOrder: 6,
        productSku: 'adult-pensa',
      },
    ],
  },
  {
    audience: 'adult',
    sku: 'desafio-primeiro-jogo-adulto',
    slug: 'desafio-primeiro-jogo-adulto',
    name: 'Desafio do Primeiro Jogo (adultos)',
    kind: 'course',
    status: 'active',
    sellable: true,
    description:
      'A trilha guiada em que a pessoa adulta monta o seu primeiro jogo, A Chave do Farol, no Estúdio do Sistema Zero e publica no Mural adulto.',
    fulfillment: {
      accessType: 'course',
      courseRef: 'desafio-primeiro-jogo-adulto',
      release: {
        mode: 'immediate',
      },
    },
  },
  // O curso Cadê Todo Mundo como produto (15/11/2026): o presente das campanhas passou a ser uma
  // oferta do catálogo, e a oferta precisa do produto do curso.
  {
    audience: 'kids',
    sku: 'cade-todo-mundo',
    slug: 'cade-todo-mundo',
    name: 'Cadê Todo Mundo?',
    kind: 'course',
    status: 'active',
    sellable: true,
    description:
      'O primeiro jogo da criança: um esconde-esconde num jardim, em que ela monta as regras com blocos e conta os personagens encontrados.',
    fulfillment: {
      accessType: 'course',
      courseRef: 'cade-todo-mundo',
      release: {
        mode: 'immediate',
      },
    },
  },
  {
    audience: 'adult',
    sku: 'cade-todo-mundo-adulto',
    slug: 'cade-todo-mundo-adulto',
    name: 'Cadê Todo Mundo? (adultos)',
    kind: 'course',
    status: 'active',
    sellable: true,
    description:
      'O primeiro jogo da pessoa adulta: um esconde-esconde num jardim, com as regras montadas em blocos no Estúdio do Sistema Zero.',
    fulfillment: {
      accessType: 'course',
      courseRef: 'cade-todo-mundo-adulto',
      release: {
        mode: 'immediate',
      },
    },
  },
]

export const CATALOG_SEED_OFFERS: readonly CatalogSeedOffer[] = [
  {
    code: 'estudio-padrao',
    slug: 'estudio-completo',
    name: 'Estúdio Completo · 6 meses',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (prazo único das compras avulsas; antes, vitalícia).
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    installmentsMax: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Crie seus próprios jogos',
      ctaLabel: 'Quero o Estúdio',
    },
    productSku: 'estudio-completo',
  },
  {
    code: 'pensa-padrao',
    slug: 'pensa',
    name: 'Pensa · 6 meses',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (prazo único das compras avulsas; antes, vitalícia).
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    installmentsMax: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Pense como um criador de jogos',
      ctaLabel: 'Quero o Pensa',
    },
    productSku: 'pensa',
  },
  {
    code: 'pinta-padrao',
    slug: 'pinta',
    name: 'Pinta · 6 meses',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (prazo único das compras avulsas; antes, vitalícia).
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    installmentsMax: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Desenhe os seus próprios jogos',
      ctaLabel: 'Quero o Pinta',
    },
    productSku: 'pinta',
  },
  {
    code: 'molda-padrao',
    slug: 'molda',
    name: 'Molda · 6 meses',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (prazo único das compras avulsas; antes, vitalícia).
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    installmentsMax: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Modele o mundo dos seus jogos',
      ctaLabel: 'Quero o Molda',
    },
    productSku: 'molda',
  },
  {
    code: 'desafio-padrao',
    slug: 'desafio-primeiro-jogo',
    name: 'Desafio do Primeiro Jogo — Oferta padrão',
    priceCents: 3700,
    currency: 'BRL',
    pricingMode: 'one_time',
    accessMode: 'lifetime',
    installmentsMax: 12,
    guaranteeDays: 7,
    // Pausada desde 27/11/2026: o Desafio tem uma oferta só (`desafio-primeiro-jogo-30-dias`).
    status: 'paused',
    content: {
      badge: 'Crie seu primeiro jogo',
      ctaLabel: 'Topar o desafio',
    },
    items: [
      {
        productSku: 'mural-dos-criadores',
      },
    ],
    productSku: 'desafio-primeiro-jogo',
  },
  {
    code: 'desafio-30-dias',
    slug: 'desafio-primeiro-jogo-30-dias',
    name: 'Desafio do Primeiro Jogo · 6 meses',
    priceCents: 6700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (antes, 30 dias); o slug fica, links e pagamentos o citam.
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    guaranteeDays: 7,
    status: 'draft',
    content: {
      badge: 'Primeiro jogo em cinco dias',
      ctaLabel: 'Topar o desafio',
      allowsCoupon: true,
    },
    items: [
      {
        productSku: 'mural-dos-criadores',
      },
    ],
    productSku: 'desafio-primeiro-jogo',
  },
  {
    code: 'comunidade-mensal',
    slug: 'comunidade-dos-criadores-mensal',
    name: 'Comunidade dos Criadores — Assinatura mensal',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'A plataforma inteira numa assinatura',
      allowsCoupon: true,
      ctaLabel: 'Quero que meu filho comece a criar',
      maxProfiles: 2,
      altOffer: {
        slug: 'comunidade-dos-criadores-anual',
        label: 'Economize no anual',
      },
    },
    productSku: 'comunidade-dos-criadores',
  },
  {
    code: 'comunidade-anual',
    slug: 'comunidade-dos-criadores-anual',
    name: 'Comunidade dos Criadores — Assinatura anual',
    priceCents: 97000,
    compareAtPriceCents: 116400,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'A plataforma inteira numa assinatura',
      allowsCoupon: true,
      ctaLabel: 'Garantir 1 ano de criação',
      maxProfiles: 2,
      altOffer: {
        slug: 'comunidade-dos-criadores-mensal',
        label: 'Prefiro começar no mensal',
      },
    },
    productSku: 'comunidade-dos-criadores',
  },
  {
    code: 'comunidade-adulto-mensal',
    slug: 'comunidade-dos-criadores-adulto-mensal',
    name: 'Comunidade dos Criadores adultos · Assinatura mensal',
    priceCents: 9700,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Todos os cursos e ferramentas numa assinatura',
      allowsCoupon: true,
      ctaLabel: 'Quero fazer o meu primeiro jogo',
      altOffer: {
        slug: 'comunidade-dos-criadores-adulto-anual',
        label: 'Economize no anual',
      },
    },
    productSku: 'comunidade-dos-criadores-adulto',
  },
  {
    code: 'comunidade-adulto-anual',
    slug: 'comunidade-dos-criadores-adulto-anual',
    name: 'Comunidade dos Criadores adultos · Assinatura anual',
    priceCents: 97000,
    compareAtPriceCents: 116400,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 12,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Todos os cursos e ferramentas numa assinatura',
      allowsCoupon: true,
      ctaLabel: 'Garantir 1 ano de criação',
      altOffer: {
        slug: 'comunidade-dos-criadores-adulto-mensal',
        label: 'Prefiro começar no mensal',
      },
    },
    productSku: 'comunidade-dos-criadores-adulto',
  },
  {
    code: 'desafio-adulto-30-dias',
    slug: 'desafio-primeiro-jogo-adulto-30-dias',
    name: 'Desafio do Primeiro Jogo (adultos) · 6 meses',
    priceCents: 6700,
    currency: 'BRL',
    pricingMode: 'one_time',
    // 6 meses desde 27/11/2026 (antes, 30 dias); o slug fica, links e pagamentos o citam.
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'Seu primeiro jogo',
      ctaLabel: 'Quero fazer meu primeiro jogo',
      allowsCoupon: true,
    },
    items: [
      {
        productSku: 'adult-mural-dos-criadores',
      },
    ],
    productSku: 'desafio-primeiro-jogo-adulto',
  },
  // Cadê Todo Mundo por 7 dias (15/11/2026, decisão da dona): o curso + o Mural completo de bônus
  // pelo mesmo prazo; depois do prazo fica a visita ao Mural (regra do members para oferta de prazo
  // fixo com o Mural). É a oferta que as campanhas dão de presente, sem cobrar; comprada, custa R$ 37.
  {
    code: 'cade-7-dias',
    slug: 'cade-todo-mundo-7-dias',
    name: 'Cadê Todo Mundo? · 7 dias',
    priceCents: 3700,
    currency: 'BRL',
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 7,
    accessDurationUnit: 'days',
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'O primeiro jogo',
      ctaLabel: 'Quero o Cadê Todo Mundo',
      maxProfiles: 1,
    },
    items: [
      {
        productSku: 'mural-dos-criadores',
      },
    ],
    productSku: 'cade-todo-mundo',
  },
  {
    code: 'cade-adulto-7-dias',
    slug: 'cade-todo-mundo-adulto-7-dias',
    name: 'Cadê Todo Mundo? (adultos) · 7 dias',
    priceCents: 3700,
    currency: 'BRL',
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 7,
    accessDurationUnit: 'days',
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'O primeiro jogo',
      ctaLabel: 'Quero o Cadê Todo Mundo',
    },
    items: [
      {
        productSku: 'adult-mural-dos-criadores',
      },
    ],
    productSku: 'cade-todo-mundo-adulto',
  },
  // O plano pelo código (29/11/2026, Famílias e Escolas, lote 13; regra 3): R$ 69,90 por mês no
  // cartão OU 6 meses por R$ 399 no Pix, até 2 crianças, ligadas pelo alternador nos dois
  // sentidos. ⚠️ Os slugs são contrato: a régua do degrau (lote 12) reconhece o plano pelo prefixo
  // `plano-familia-codigo-` da OFERTA, porque cada componente do combo leva o SKU dele. Sem
  // `pageSellable` e sem `memberPromotion`: a oferta só é vendida com um código válido (lote 14).
  // `paymentMethods` limita o meio no SERVIDOR do funil; sem cupom (a regra não prevê).
  {
    code: 'plano-codigo-mensal',
    slug: 'plano-familia-codigo-mensal',
    name: 'Plano da família pelo código · Assinatura mensal',
    priceCents: 6990,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'O plano da família pelo código',
      ctaLabel: 'Assinar o plano da família',
      maxProfiles: 2,
      paymentMethods: ['card'],
      altOffer: {
        slug: 'plano-familia-codigo-6-meses',
        label: '6 meses no Pix',
      },
    },
    productSku: 'plano-familia-codigo',
  },
  {
    code: 'plano-codigo-6-meses',
    slug: 'plano-familia-codigo-6-meses',
    name: 'Plano da família pelo código · 6 meses',
    priceCents: 39900,
    currency: 'BRL',
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    guaranteeDays: 7,
    status: 'active',
    content: {
      badge: 'O plano da família pelo código',
      ctaLabel: 'Pagar 6 meses no Pix',
      maxProfiles: 2,
      paymentMethods: ['pix'],
      altOffer: {
        slug: 'plano-familia-codigo-mensal',
        label: 'Prefiro o mensal no cartão',
      },
    },
    productSku: 'plano-familia-codigo',
  },
  // O perfil extra (lote 13, regra 5): R$ 39,90 por mês no cartão, uma criança a mais no teto da
  // conta por assinatura ativa. Sem `maxProfiles` (a oferta SOMA, não define o teto).
  {
    code: 'perfil-extra-mensal',
    slug: 'perfil-extra-mensal',
    name: 'Perfil extra · Assinatura mensal',
    priceCents: 3990,
    currency: 'BRL',
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    guaranteeDays: 7,
    status: 'active',
    content: {
      ctaLabel: 'Acrescentar uma criança',
      extraProfiles: 1,
      paymentMethods: ['card'],
    },
    productSku: 'perfil-extra',
  },
]
