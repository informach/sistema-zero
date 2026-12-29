/** Local QA adapter only. Production hosts use their authenticated preference BFF. */
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorPresentationSupports,
  creatorPedagogicalPresentation,
  type PedagogicalCreatorTool,
} from '@sistemazero/core/creator-tools'
import { useMemo, useState } from 'react'
import type { CreatorPresentationController } from '../src/components/ui/creator-presentation'
export function usePlaygroundCreatorPresentation(
  tool: PedagogicalCreatorTool,
  band: AgeBand | null,
) {
  const key = `qa-creator-supports:${tool}:${band}`
  const [supports, setSupports] = useState<CreatorPresentationSupports | undefined>(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? 'null')
      return value &&
        ['words', 'narration', 'largeControls', 'reducedMotion'].every(
          (k) => typeof value[k] === 'boolean',
        )
        ? value
        : undefined
    } catch {
      return undefined
    }
  })
  const presentation = useMemo(
    () => creatorPedagogicalPresentation(tool, band, supports),
    [tool, band, supports],
  )
  const controls = useMemo<CreatorPresentationController>(
    () => ({
      scopeKey: key,
      status: 'ready',
      canSave: true,
      readOnly: false,
      error: null,
      async save(value) {
        localStorage.setItem(key, JSON.stringify({ ...presentation.supports, ...value }))
        setSupports({ ...presentation.supports, ...value })
        return true
      },
      async reset() {
        localStorage.removeItem(key)
        setSupports(undefined)
        return true
      },
      reload() {},
    }),
    [key, presentation.supports],
  )
  return { presentation, controls }
}
