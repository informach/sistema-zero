'use client'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'

import { useEffect, useState } from 'react'
import type { Semana } from '@/lib/semana-em-familia'

async function trialSeat(signal: AbortSignal) {
  try {
    const r = await sessionFetch('/api/familia/experimentar?status=1', {
      cache: 'no-store',
      signal,
    })
    if (!r.ok) return
    const trial: Semana = await r.json()
    if (
      trial.state === 'hidden' &&
      trial.convertedUntil &&
      Date.parse(trial.convertedUntil) > Date.now()
    )
      return {
        state: 'converted' as const,
        sourceId: trial.sourceId,
        endsAt: trial.convertedUntil,
        needsSeat: trial.needsSeat,
      }
    if (trial.state === 'active' && Date.parse(trial.endsAt) > Date.now()) return trial
  } catch {
    return
  }
}
export async function readTrialSource(signal: AbortSignal) {
  return (await trialSeat(signal))?.sourceId
}
export function useTrialSeat() {
  const [trial, setTrial] = useState<Awaited<ReturnType<typeof trialSeat>>>()
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    void trialSeat(controller.signal).then((value) => {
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
  return useTrialSeat()?.sourceId
}

export function useActiveTrial() {
  const seat = useTrialSeat()
  return seat?.state === 'active' ? seat : undefined
}
