'use client'

import { type MoldeDoVestuario, VESTUARIO_DAS_FESTAS } from '@sistemazero/arquipelago-contracts'
import { AVATAR_CATALOG as C } from '@sistemazero/core/avatar'
import { type AvatarShopItem, isAvatarItemOwned } from '../../../lib/avatar-pack'

/** As da festa (conquistadas no jogo) primeiro, depois as sugestões; só as que o pack tem. */
export function roupasDaFesta(
  festa: MoldeDoVestuario['festa'],
  owned: ReadonlySet<string>,
): { titulo: string; pecas: AvatarShopItem[] } {
  const colecao = VESTUARIO_DAS_FESTAS[festa]
  return {
    titulo: colecao.titulo,
    pecas: [...colecao.conquista, ...colecao.pecas].flatMap((id) => {
      const p = C.parts[id]
      if (!p) return []
      const { label, thumb, tier, price } = p
      const minha = isAvatarItemOwned(C, id, owned)
      return [{ id, kind: 'part' as const, label, thumb, tier, price, owned: minha }]
    }),
  }
}

/**
 * Na comunidade adulta: as sugestões da festa do jogo (o molde do vestuário), só com as peças que o catálogo do pack tem.
 * Escolher veste pela lógica do configurador (prévia e compra como sempre).
 */
export function SeasonalAvatarChoices({
  festa,
  owned,
  disabled,
  onSelect,
}: {
  festa: MoldeDoVestuario['festa']
  owned: ReadonlySet<string>
  disabled: boolean
  onSelect(partId: string): void
}) {
  const { titulo, pecas } = roupasDaFesta(festa, owned)
  if (!pecas.length) return null
  return (
    <details
      aria-label={titulo}
      className="mx-4 mb-2 shrink-0 rounded-2xl border border-border bg-card p-3 text-foreground"
    >
      <summary className="cursor-pointer font-bold text-sm">{titulo}</summary>
      <p className="mt-1 text-muted-foreground text-sm">
        São sugestões. Você pode escolher outras peças. Comprar continua sendo escolha sua.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {pecas.map((p) => (
          <button
            type="button"
            key={p.id}
            disabled={disabled}
            onClick={(e) => {
              onSelect(p.id)
              const detalhes = e.currentTarget.closest('details')
              if (detalhes) {
                detalhes.open = false
                detalhes.querySelector('summary')?.focus()
              }
            }}
            className="min-h-11 rounded-xl border border-border px-3 text-sm disabled:opacity-50"
          >
            {p.label}
            {p.owned ? '' : p.tier === 'festa' ? ' · vem da festa' : ` · ${p.price} moedas`}
          </button>
        ))}
      </div>
    </details>
  )
}
