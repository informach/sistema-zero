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
