'use client'

import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'
import { savePlatformPreference } from '@/lib/save-platform-preference'

/**
 * As aulas do curso no Arquiteto: a LISTA primeiro (o padrão da faixa) e o Caminho a um clique. A
 * escolha é a mesma preferência da trilha (`trackView`).
 */
export function ArquitetoVistaAulas({
  viewerId,
  initialView,
  readOnly,
  lista,
  caminho,
}: {
  viewerId: string
  initialView: 'path' | 'list' | undefined
  readOnly: boolean
  lista: ReactNode
  caminho: ReactNode
}) {
  const [vista, setVista] = useState(initialView ?? 'list')
  const [aviso, setAviso] = useState('')
  async function escolher(valor: 'path' | 'list') {
    setVista(valor)
    if (readOnly) return
    setAviso('')
    try {
      await savePlatformPreference(viewerId, { trackView: valor })
    } catch {
      setAviso('A vista mudou nesta página. Não conseguimos guardar a escolha agora.')
    }
  }
  return (
    <section aria-labelledby="aq-aulas" className="aq-carta flex flex-col gap-2 p-5">
      <div className="mb-1 flex items-center gap-3">
        <h2 id="aq-aulas" className="sz-display text-[1.3125rem]">
          Aulas
        </h2>
        <div
          role="group"
          aria-label="Vista das aulas"
          className="ml-auto flex rounded-xl bg-(--chao-alt) p-1"
        >
          {(['path', 'list'] as const).map((valor) => (
            <button
              key={valor}
              type="button"
              aria-pressed={vista === valor}
              onClick={() => void escolher(valor)}
              className={cn(
                'min-h-10 rounded-[0.625rem] px-4 font-extrabold text-[0.9375rem]',
                vista === valor
                  ? 'bg-(--card) text-(--sz-ink) shadow-[0_2px_0_var(--pen-degrau-cartao)]'
                  : 'text-(--sz-ink-muted)',
              )}
            >
              {valor === 'path' ? 'Caminho' : 'Lista'}
            </button>
          ))}
        </div>
      </div>
      {aviso ? <p role="status">{aviso}</p> : null}
      {vista === 'list' ? lista : caminho}
    </section>
  )
}
