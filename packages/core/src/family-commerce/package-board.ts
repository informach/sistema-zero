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
