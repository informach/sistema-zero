'use client'
import {
  type LiveCohort,
  type LiveCohortSale,
  liveCohortSaleIssue,
  liveFormationState,
} from '@sistemazero/core/live'
import { useId } from 'react'

/** Referência do preço do ingresso online (hipótese da tabela preparada, não uma regra). */
export const DEFAULT_OCCURRENCE_PRICE = '89,90'

/** "89,90" → 8990 centavos; `null` = valor ilegível. */
export function priceCents(text: string): number | null {
  const clean = text
    .replace(/\s|R\$/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  return Math.round(Number(clean) * 100)
}

/** "8990" centavos → "89,90" (para preencher o campo de novo). */
export const priceText = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

export function saleOf(
  enabled: boolean,
  text: string,
  /** O preço da turma inteira por encontro; vazio = a turma não é vendida inteira. */
  groupText = '',
  /** O mínimo de crianças pagas; vazio = a turma não depende de formação. */
  minimumText = '',
): { ok: true; sale: LiveCohortSale | null } | { ok: false; error: string } {
  if (!enabled) return { ok: true, sale: null }
  const cents = priceCents(text)
  const group = groupText.trim() ? priceCents(groupText) : undefined
  const minimum = minimumText.trim()
    ? /^\d+$/.test(minimumText.trim())
      ? Number(minimumText.trim())
      : null
    : undefined
  const sale: LiveCohortSale = {
    occurrencePriceCents: cents ?? 0,
    ...(group !== undefined ? { groupOccurrencePriceCents: group ?? 0 } : {}),
    ...(minimum !== undefined ? { minimumPaidSeats: minimum ?? 0 } : {}),
  }
  const issue =
    cents === null
      ? 'Escreva o preço como 89,90.'
      : group === null
        ? 'Escreva o preço da turma inteira como 399,00, ou deixe em branco.'
        : minimum === null
          ? 'Escreva o mínimo de crianças como um número inteiro, ou deixe em branco.'
          : liveCohortSaleIssue(sale)
  return issue ? { ok: false, error: issue } : { ok: true, sale }
}

/**
 * O estado da formação da turma vendida com mínimo, para a equipe (técnica 08, seção 11). `null` =
 * a turma não depende de formação.
 */
export function formationStatusText(
  cohort: Pick<LiveCohort, 'sale' | 'formation' | 'timeZone'>,
): string | null {
  const minimum = cohort.sale?.minimumPaidSeats
  if (!minimum) return null
  const state = liveFormationState({ minimumPaidSeats: minimum, formation: cohort.formation })
  const when = cohort.formation?.decidedAt
    ? new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: cohort.timeZone,
      }).format(new Date(cohort.formation.decidedAt))
    : null
  const paid = cohort.formation?.paidSeats ?? null
  if (state === 'confirmed')
    return `Turma confirmada${when ? ` em ${when}` : ''}${paid !== null ? `, com ${paid} criança(s) paga(s)` : ''}.`
  if (state === 'canceled')
    return `Turma cancelada${when ? ` em ${when}` : ''} por não juntar o mínimo de ${minimum}${paid !== null ? ` (${paid} paga(s))` : ''}. O funil devolve cada pagamento.`
  return `Turma formando: precisa de ${minimum} criança(s) paga(s) até 72 horas antes do primeiro encontro.`
}

/**
 * Venda da oficina às famílias (proposta Família, Etapa 4): o ingresso é avulso, por vaga, e o
 * preço é de cada encontro, definido pela equipe. Sem venda, só a equipe inscreve.
 */
export function SaleFields({
  enabled,
  price,
  groupPrice,
  minimum,
  disabled,
  onEnabled,
  onPrice,
  onGroupPrice,
  onMinimum,
}: {
  enabled: boolean
  price: string
  /** O preço da turma inteira por encontro (vazio = não vende inteira). */
  groupPrice: string
  /** O mínimo de crianças pagas (vazio = sem formação). */
  minimum: string
  disabled?: boolean
  onEnabled(value: boolean): void
  onPrice(value: string): void
  onGroupPrice(value: string): void
  onMinimum(value: string): void
}) {
  const id = useId()
  const groupId = useId()
  const minimumId = useId()
  return (
    <fieldset className="space-y-2 rounded-lg border p-3 text-sm">
      <legend className="px-1 font-medium">Venda às famílias</legend>
      <label className="flex min-h-10 items-center gap-2">
        <input
          type="checkbox"
          data-sale-toggle
          checked={enabled}
          disabled={disabled}
          onChange={(event) => onEnabled(event.target.checked)}
        />
        Vender ingressos desta turma no Família
      </label>
      {enabled ? (
        <label htmlFor={id} className="flex flex-wrap items-center gap-2">
          Preço de cada encontro (R$)
          <input
            id={id}
            inputMode="decimal"
            className="min-h-10 w-28 rounded-lg border bg-background p-2"
            value={price}
            disabled={disabled}
            onChange={(event) => onPrice(event.target.value)}
          />
          <span className="text-xs text-muted-foreground">
            O ingresso cobre todos os encontros da turma. Assinar o pacote não inclui vagas.
          </span>
        </label>
      ) : null}
      {enabled ? (
        <label htmlFor={groupId} className="flex flex-wrap items-center gap-2">
          Turma inteira, preço de cada encontro (R$, opcional)
          <input
            id={groupId}
            inputMode="decimal"
            className="min-h-10 w-28 rounded-lg border bg-background p-2"
            value={groupPrice}
            disabled={disabled}
            onChange={(event) => onGroupPrice(event.target.value)}
          />
          <span className="text-xs text-muted-foreground">
            Uma família compra a turma toda e convida as outras. Em branco, só por vaga.
          </span>
        </label>
      ) : null}
      {enabled ? (
        <label htmlFor={minimumId} className="flex flex-wrap items-center gap-2">
          Mínimo de crianças pagas (opcional)
          <input
            id={minimumId}
            inputMode="numeric"
            className="min-h-10 w-20 rounded-lg border bg-background p-2"
            value={minimum}
            disabled={disabled}
            onChange={(event) => onMinimum(event.target.value)}
          />
          <span className="text-xs text-muted-foreground">
            Sem o mínimo pago até 72 horas antes do primeiro encontro, a turma é cancelada e cada
            família recebe o valor de volta. Em branco, a turma acontece com qualquer número.
          </span>
        </label>
      ) : null}
    </fieldset>
  )
}
