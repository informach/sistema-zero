'use client'

import { AREA_TEXTS } from '@sistemazero/core/institutions'

/** "Tentar de novo": lê a página de novo no servidor (navegação de documento). */
export function RetryButton() {
  return (
    <button type="button" onClick={() => window.location.reload()} className="sz-btn">
      {AREA_TEXTS.retry}
    </button>
  )
}
