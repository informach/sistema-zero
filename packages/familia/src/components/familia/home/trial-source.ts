'use client'

import { useEffect, useState } from 'react'
import type { Semana } from '@/lib/semana-em-familia'

async function activeTrial(signal: AbortSignal) {
  try {
    const r = await fetch('/api/familia/experimentar?status=1', { cache: 'no-store', signal })
    if (!r.ok) return
    const trial: Semana = await r.json()
    if (trial.state === 'active' && Date.parse(trial.endsAt) > Date.now()) return trial
  } catch {
    return
  }
}
export async function readTrialSource(signal: AbortSignal) {
  return (await activeTrial(signal))?.sourceId
}
export function useActiveTrial() {
  const [trial, setTrial] = useState<Awaited<ReturnType<typeof activeTrial>>>()
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    void activeTrial(controller.signal).then((value) => {
      if (controller.signal.aborted || !value) return
      setTrial(value)
      timer = setTimeout(
        () => setTrial(undefined),
        Math.max(0, Date.parse(value.endsAt) - Date.now()),
      )
    })
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [])
  return trial
}
export function useTrialSource() {
  return useActiveTrial()?.sourceId
}
