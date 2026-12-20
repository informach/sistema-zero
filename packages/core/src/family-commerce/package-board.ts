import { FAMILY_EXTRA_PROFILES_MAX } from './family-quote'

/**
 * O quadro do pacote da família (proposta Família, 03/12/2026: "Um único pacote, vendido por
 * duas portas"; "Conteúdo e ordem diferentes; o quadro do pacote e o preço são idênticos nas
 * duas"). Fatos públicos do pacote, a ÚNICA fonte das duas páginas de venda: preço, quem cabe e o
 * que está incluído. A cobrança continua sendo a cotação do Catalog no checkout; este quadro só
 * mostra o mesmo número.
 *
 * O Catalog prova que estes números são os da tabela oficial (`family-pricing.source.json`:
 * `family_package` e `extra_profile`); mudou lá, mude aqui.
 */
export const FAMILY_PACKAGE_BOARD: Readonly<{
  monthlyCents: number
  annualCents: number
  adults: number
  children: number
  extraChildren: Readonly<{ max: number; monthlyCents: number; annualCents: number }>
  includes: Readonly<{
    digitalCatalog: true
    libraries: true
    freeTools: true
    arquipelago: true
  }>
  workshopsIncluded: false
}> = Object.freeze({
  monthlyCents: 29_700,
  annualCents: 319_000,
  adults: 2,
  children: 2,
  extraChildren: Object.freeze({
    max: FAMILY_EXTRA_PROFILES_MAX,
    monthlyCents: 4_990,
    annualCents: 53_900,
  }),
  includes: Object.freeze({
    digitalCatalog: true,
    libraries: true,
    freeTools: true,
    arquipelago: true,
  }),
  workshopsIncluded: false,
})

const BRL0 = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})
const BRL2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Reais inteiros sem centavos ("R$ 297", "R$ 3.190"); com centavos, os dois ("R$ 49,90"). */
export function familyPackagePrice(cents: number): string {
  const formato = cents % 100 === 0 ? BRL0 : BRL2
  return formato.format(cents / 100).replace(/ /g, ' ')
}

/**
 * A anual dividida em 12 meses, arredondada para baixo no centavo (Mesa da família, lote 6,
 * 16/12/2026: a prancha do Pacote mostra "R$ 265,83 por mês"). Só para mostrar: a cobrança da
 * anual continua sendo o valor cheio de `annualCents`.
 */
export const FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS = Math.floor(FAMILY_PACKAGE_BOARD.annualCents / 12)
/** Quanto a anual sai mais barata que 12 mensalidades ("R$ 374 a menos no ano"). */
export const FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS =
  FAMILY_PACKAGE_BOARD.monthlyCents * 12 - FAMILY_PACKAGE_BOARD.annualCents

/**
 * O quadro do pacote por extenso: o MESMO objeto nas duas portas do funil e no cadeado do app
 * Família ("O cadeado que mostra valor": "Para o comprador avulso, o cadeado apresenta o pacote e o
 * crédito elegível"). Só fatos de `FAMILY_PACKAGE_BOARD` e regras da proposta; nada de promessa do
 * que ainda não existe. `botao` é o texto do botão de cada condição.
 */
export const FAMILY_PACKAGE_BOARD_TEXT = Object.freeze({
  titulo: 'O pacote da família',
  texto:
    'Um pacote só, para os adultos e as crianças da casa. Mesmo preço e mesmos direitos, venha de onde vier.',
  planos: Object.freeze([
    Object.freeze({
      plano: 'mensal' as FamilyPackagePlan,
      nome: 'Por mês',
      preco: familyPackagePrice(FAMILY_PACKAGE_BOARD.monthlyCents),
      periodo: 'por mês',
      nota: 'Renova todo mês. Dá para pausar a renovação quando quiser.',
      botao: 'Assinar por mês',
    }),
    Object.freeze({
      plano: 'anual' as FamilyPackagePlan,
      nome: 'Por 12 meses',
      preco: familyPackagePrice(FAMILY_PACKAGE_BOARD.annualCents),
      periodo: 'por 12 meses',
      nota: 'Avisamos 30 e 7 dias antes do fim. Para continuar, você aceita de novo.',
      botao: 'Assinar por 12 meses',
    }),
  ]),
  quem: `${FAMILY_PACKAGE_BOARD.adults} adultos responsáveis e ${FAMILY_PACKAGE_BOARD.children} crianças, cada pessoa com a própria conta.`,
  /** Lote 6: quem cabe, curto, para o destaque do Pacote ("2 adultos e 2 crianças"). */
  capacidade: `${FAMILY_PACKAGE_BOARD.adults} adultos e ${FAMILY_PACKAGE_BOARD.children} crianças`,
  /** Lote 6: a anual em 12 vezes, só para comparar ("R$ 265,83 por mês"). */
  anualPorMes: `${familyPackagePrice(FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS)} por mês`,
  /** Lote 6: a economia da anual sobre 12 mensalidades ("R$ 374 a menos no ano"). */
  economiaNoAno: `${familyPackagePrice(FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS)} a menos no ano`,
  inclui: Object.freeze([
    'Todo o catálogo digital publicado e o que sair durante a assinatura: cursos, bibliotecas de atividades e experiências.',
    'Escola de Pais completa durante a assinatura, com espaço para dúvidas nas aulas.',
    'Comunidade entre famílias.',
    'Criação de jogos para adultos e crianças, com Estúdio, Pinta, Molda e Pensa.',
  ]),
  /**
   * Lote 6 (Mesa da família, prancha `Pacote`): o que o pacote inclui, em título e detalhe, para as
   * telas do app Família (o cadeado do Pacote). Os mesmos fatos de `inclui`, que o funil lê e não
   * muda, ditos sem "pais" (as telas do Família falam com "você") e com quem cabe no fim.
   */
  itensDoPacote: Object.freeze([
    Object.freeze({
      titulo: 'Todo o catálogo digital',
      detalhe: 'Cursos e trilhas para a família, incluindo os lançamentos durante a assinatura',
    }),
    Object.freeze({
      titulo: 'Bibliotecas de atividades',
      detalhe: 'Com guias para acompanhar a criança',
    }),
    Object.freeze({
      titulo: 'Comunidade',
      detalhe: 'Conversas com outras famílias e o Mural dos Criadores',
    }),
    Object.freeze({
      titulo: 'As quatro ferramentas',
      detalhe: 'Pensa, Pinta, Molda e Estúdio, para você e para as crianças',
    }),
    Object.freeze({
      titulo: `${FAMILY_PACKAGE_BOARD.adults} adultos e ${FAMILY_PACKAGE_BOARD.children} crianças`,
      detalhe: 'Cada pessoa com a própria conta e o próprio progresso',
    }),
  ]) as readonly Readonly<{ titulo: string; detalhe: string }>[],
  extras: `Mais crianças: até ${FAMILY_PACKAGE_BOARD.extraChildren.max} extras, cada uma por ${familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.monthlyCents)} por mês ou ${familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.annualCents)} por 12 meses, terminando junto com o pacote.`,
  aParte: 'Oficinas ao vivo e presenciais são vendidas à parte, por vaga.',
  credito:
    'Já comprou um curso avulso? O valor dele pode abater a primeira cobrança da assinatura, dentro do limite e do prazo do curso.',
  arrependimento: '7 dias para desistir da compra.',
})

/** As duas condições do pacote, na ordem do quadro. */
export type FamilyPackagePlan = 'mensal' | 'anual'

export function isFamilyPackagePlan(value: unknown): value is FamilyPackagePlan {
  return value === 'mensal' || value === 'anual'
}

/**
 * Os códigos das ofertas do pacote no Catalog, por condição: a base da família e a criança extra.
 * A tabela comercial do Catalog (`pricing-table.ts`) gera as ofertas com estes códigos, e o funil
 * os procura pelo slug de `familyOfferSlug` para cotar a assinatura pela conta. Nunca vêm do
 * navegador.
 */
export const FAMILY_PACKAGE_OFFER_CODES: Readonly<
  Record<FamilyPackagePlan, Readonly<{ base: string; extra: string }>>
> = Object.freeze({
  mensal: Object.freeze({ base: 'familia-completa-mensal-v2', extra: 'perfil-extra-mensal-v2' }),
  anual: Object.freeze({
    base: 'familia-completa-12-meses-v2',
    extra: 'perfil-extra-12-meses-v2',
  }),
})

/** O slug público da oferta familiar V2 no Catalog, o mesmo que a preparação grava. */
export function familyOfferSlug(code: string): string {
  return `family-v2-${code.replaceAll('_', '-')}`
}

/**
 * Os códigos das duas condições de UMA biblioteca avulsa no Catalog (proposta Família: "avulsos
 * para não assinantes"). A tabela do Catalog gera as ofertas com eles e o funil procura a oferta
 * pelo `familyOfferSlug` deles: fonte única, como `FAMILY_PACKAGE_OFFER_CODES`.
 */
export function familyLibraryOfferCodes(
  libraryId: string,
): Readonly<Record<FamilyPackagePlan, string>> {
  return Object.freeze({
    mensal: `biblioteca-${libraryId}-mensal-v2`,
    anual: `biblioteca-${libraryId}-12-meses-v2`,
  })
}
