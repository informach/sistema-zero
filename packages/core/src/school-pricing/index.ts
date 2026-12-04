/**
 * Sistema Zero Escola: o preço do plano da escola (decisão da direção, 04/12/2026). Um plano só,
 * com os alunos incluídos; muda a quantidade de vagas. O mesmo cálculo no Admin (contrato) e no
 * app Escola (Contrato e vagas).
 *
 * - Preço por faixa, cada faixa com o seu preço: da 1ª à 20ª vaga R$ 149, da 21ª à 50ª R$ 129, da
 *   51ª à 100ª R$ 109, da 101ª à 200ª R$ 89 e da 201ª em diante R$ 69, por vaga, por mês.
 * - Mínimo de 20 vagas; até 4 professores no plano.
 * - Implantação de R$ 1.490, cobrada uma vez. Pagamento por Pix, com nota fiscal.
 *
 * Valores em centavos. O contrato guarda as faixas do dia em que foi feito (faixas congeladas): o
 * cálculo recebe as faixas do contrato, e as atuais são só o padrão.
 */

export interface SchoolPriceBand {
  /** Primeira vaga da faixa (1, 21, 51...). */
  from: number
  /** Última vaga da faixa; `null` na última faixa (dali em diante). */
  to: number | null
  /** Preço de cada vaga desta faixa, por mês, em centavos. */
  unitCents: number
}

export const SCHOOL_PRICE_BANDS: readonly SchoolPriceBand[] = [
  { from: 1, to: 20, unitCents: 14_900 },
  { from: 21, to: 50, unitCents: 12_900 },
  { from: 51, to: 100, unitCents: 10_900 },
  { from: 101, to: 200, unitCents: 8_900 },
  { from: 201, to: null, unitCents: 6_900 },
]
export const SCHOOL_MIN_SEATS = 20
/** Teto de vagas de um contrato (proteção contra erro de digitação). */
export const SCHOOL_MAX_SEATS = 5_000
export const SCHOOL_MAX_TEACHERS = 4
export const SCHOOL_IMPLANTATION_CENTS = 149_000
/** Teto do preço de uma vaga por mês, em qualquer faixa (R$ 10.000,00): contra erro de digitação. */
export const SCHOOL_MAX_UNIT_CENTS = 1_000_000
/** Teto da implantação de um contrato (R$ 100.000,00): contra erro de digitação. */
export const SCHOOL_MAX_IMPLANTATION_CENTS = 10_000_000
/**
 * O maior valor que uma cobrança guarda: a coluna é `integer` no Postgres (2^31 - 1 centavos). O
 * total do mês de um contrato nunca passa disso.
 */
export const SCHOOL_MAX_CHARGE_CENTS = 2_147_483_647

export interface SchoolPriceLine {
  from: number
  to: number
  seats: number
  unitCents: number
  subtotalCents: number
}
export interface SchoolMonthlyPrice {
  seats: number
  lines: SchoolPriceLine[]
  /** Total do mês, em centavos. */
  totalCents: number
  /** Preço médio por vaga, em centavos, arredondado para baixo. */
  averageCents: number
}

/** Por que as faixas guardadas não valem; `null` quando valem. */
export function schoolPriceBandsRefusal(bands: readonly SchoolPriceBand[]): string | null {
  if (!bands.length) return 'O contrato precisa de pelo menos uma faixa de preço.'
  let expected = 1
  for (const [index, band] of bands.entries()) {
    const last = index === bands.length - 1
    if (!Number.isSafeInteger(band.from) || band.from !== expected)
      return 'As faixas precisam começar na 1ª vaga e seguir sem buraco.'
    if (!Number.isSafeInteger(band.unitCents) || band.unitCents <= 0)
      return 'Cada faixa precisa de um preço maior que zero.'
    if (band.unitCents > SCHOOL_MAX_UNIT_CENTS)
      return `O preço de uma vaga vai até ${formatSchoolCents(SCHOOL_MAX_UNIT_CENTS)} por mês.`
    if (last) {
      if (band.to !== null) return 'A última faixa vale da vaga dela em diante.'
    } else {
      if (band.to === null || !Number.isSafeInteger(band.to) || band.to < band.from)
        return 'Cada faixa, menos a última, termina numa vaga depois do início.'
      expected = band.to + 1
    }
  }
  return null
}

/** O preço do mês para esta quantidade de vagas, faixa por faixa. */
export function schoolMonthlyPrice(
  seats: number,
  bands: readonly SchoolPriceBand[] = SCHOOL_PRICE_BANDS,
): SchoolMonthlyPrice {
  if (!Number.isSafeInteger(seats) || seats < SCHOOL_MIN_SEATS || seats > SCHOOL_MAX_SEATS)
    throw new RangeError(
      `O plano da escola vai de ${SCHOOL_MIN_SEATS} a ${SCHOOL_MAX_SEATS} vagas.`,
    )
  const refusal = schoolPriceBandsRefusal(bands)
  if (refusal) throw new RangeError(refusal)
  const lines: SchoolPriceLine[] = []
  for (const band of bands) {
    if (band.from > seats) break
    const to = band.to === null ? seats : Math.min(band.to, seats)
    const count = to - band.from + 1
    lines.push({
      from: band.from,
      to,
      seats: count,
      unitCents: band.unitCents,
      subtotalCents: count * band.unitCents,
    })
  }
  const totalCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0)
  return { seats, lines, totalCents, averageCents: Math.floor(totalCents / seats) }
}

/**
 * Por que o total do mês destas vagas não cabe numa cobrança (`SCHOOL_MAX_CHARGE_CENTS`); `null`
 * quando cabe. As vagas e as faixas já precisam valer (`schoolMonthlyPrice`).
 */
export function schoolMonthlyTotalRefusal(
  seats: number,
  bands: readonly SchoolPriceBand[],
): string | null {
  if (schoolMonthlyPrice(seats, bands).totalCents <= SCHOOL_MAX_CHARGE_CENTS) return null
  return `O total do mês passaria de ${formatSchoolCents(SCHOOL_MAX_CHARGE_CENTS)}, o máximo de uma cobrança. Revise as vagas e os preços das faixas.`
}

/** R$ em português (`R$ 1.490,00`), para telas e documentos da escola. */
export function formatSchoolCents(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(cents / 100)
    .replace(/ /g, ' ')
}
