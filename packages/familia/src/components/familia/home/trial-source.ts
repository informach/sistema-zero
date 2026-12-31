'use client'

import { useEffect, useState } from 'react'
import type { Semana } from '@/lib/semana-em-familia'

export async function readTrialSource(signal: AbortSignal): Promise<string | undefined> {
  try {
    const r = await fetch('/api/familia/experimentar?status=1', { cache: 'no-store', signal })
    if (!r.ok) return
    const trial: Semana = await r.json()
    return trial.state === 'active' ? trial.sourceId : undefined
  } catch {
    return
  }
}
export function useTrialSource() {
  const [source, setSource] = useState<string>()
  useEffect(() => {
    const controller = new AbortController()
    void readTrialSource(controller.signal).then((id) => {
      if (!controller.signal.aborted) setSource(id)
    })
    return () => controller.abort()
  }, [])
  return source
}
