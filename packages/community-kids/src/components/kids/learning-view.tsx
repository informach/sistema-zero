'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'

export function LearningView({
  initialView,
  viewerId,
  readOnly,
  path,
  list,
}: {
  initialView: 'path' | 'list'
  viewerId: string
  readOnly: boolean
  path: ReactNode
  list: ReactNode
}) {
  const [view, setView] = useState(initialView)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function choose(value: 'path' | 'list') {
    setView(value)
    if (readOnly) return
    setPending(true)
    setError('')
    try {
      await savePlatformPreference(viewerId, { trackView: value })
    } catch {
      setError('A visualização mudou nesta página. Não conseguimos guardar a preferência agora.')
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Visualização do curso" className="flex justify-end gap-2">
        {(['path', 'list'] as const).map((value) => (
          <button
            key={value}
            type="button"
            disabled={pending}
            aria-pressed={view === value}
            onClick={() => void choose(value)}
            className={`min-h-11 rounded-full border-2 px-5 font-bold ${view === value ? 'border-primary bg-primary text-primary-foreground' : 'border-muted bg-background'}`}
          >
            {value === 'path' ? 'Mapa' : 'Lista'}
          </button>
        ))}
      </div>
      {error ? <p role="status">{error}</p> : null}
      {view === 'path' ? path : list}
    </div>
  )
}
