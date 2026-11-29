'use client'

import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { Link2 } from 'lucide-react'
import { useState } from 'react'

/**
 * "Copiar o link das famílias" (regra adotada 112): a página pública do código no site. Sem a área
 * de transferência, o link aparece para copiar à mão.
 */
export function CopyFamilyLink({
  url,
  variant = 'outline',
}: {
  url: string
  variant?: 'outline' | 'solid'
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void copy()}
        className={variant === 'solid' ? 'sz-btn' : 'sz-btn-outline'}
      >
        <Link2 aria-hidden />
        {AREA_TEXTS.copyFamilyLink}
      </button>
      <span aria-live="polite" className="text-[0.9rem]">
        {state === 'copied' ? AREA_TEXTS.linkCopied : null}
        {state === 'manual' ? <span className="break-all">{url}</span> : null}
      </span>
    </span>
  )
}
