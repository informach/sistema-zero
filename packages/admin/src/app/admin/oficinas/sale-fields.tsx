'use client'
import { type LiveCohortSale, liveCohortSaleIssue } from '@sistemazero/core/live'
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

export function saleOf(
  enabled: boolean,
  text: string,
): { ok: true; sale: LiveCohortSale | null } | { ok: false; error: string } {
  if (!enabled) return { ok: true, sale: null }
  const cents = priceCents(text)
  const sale = { occurrencePriceCents: cents ?? 0 }
  const issue = cents === null ? 'Escreva o preço como 89,90.' : liveCohortSaleIssue(sale)
  return issue ? { ok: false, error: issue } : { ok: true, sale }
}

/**
 * Venda da oficina às famílias (proposta Família, Etapa 4): o ingresso é avulso, por vaga, e o
 * preço é de cada encontro, definido pela equipe. Sem venda, só a equipe inscreve.
 */
export function SaleFields({
  enabled,
  price,
  disabled,
  onEnabled,
  onPrice,
}: {
  enabled: boolean
  price: string
  disabled?: boolean
  onEnabled(value: boolean): void
  onPrice(value: string): void
}) {
  const id = useId()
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
    </fieldset>
  )
}
