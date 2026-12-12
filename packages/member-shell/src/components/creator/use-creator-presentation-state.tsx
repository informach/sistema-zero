'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  creatorPedagogicalPresentation,
  creatorPresentationPresetForBand,
  type PedagogicalCreatorTool,
} from '@sistemazero/core/creator-tools'
import type { CreatorPresentationController } from '@sistemazero/ui/creator-presentation'
import { useMemo } from 'react'
import type { CreatorToolPreferencesEndpoint } from '../../lib/creator-tool-preferences-client'
import { useLessonPreview } from '../lesson-preview-context'
import { useCreatorToolPreference } from './use-creator-tool-preference'

export function useCreatorPresentationState({
  tool,
  band,
  viewerId,
  readOnly = false,
  endpoint,
}: {
  tool: PedagogicalCreatorTool
  band: AgeBand | null
  viewerId: string | null
  readOnly?: boolean
  endpoint?: CreatorToolPreferencesEndpoint
}) {
  const preview = useLessonPreview()
  if (preview) {
    band = preview.band ?? null
    viewerId = null
    endpoint = undefined
    readOnly = true
  }
  const preference = useCreatorToolPreference({ viewerId, tool, readOnly, endpoint })
  const presentation = useMemo(
    () => creatorPedagogicalPresentation(tool, band, preference.preference?.supports),
    [tool, band, preference.preference],
  )
  const {
    scopeKey,
    status,
    canSave,
    readOnly: controllerReadOnly,
    error,
    reload,
    save: savePreference,
    preference: confirmed,
  } = preference
  const controls = useMemo<CreatorPresentationController>(
    () => ({
      scopeKey,
      status,
      canSave,
      readOnly: controllerReadOnly,
      error,
      reload,
      save: (supports) =>
        savePreference({
          ...confirmed,
          presetRef: confirmed?.presetRef ?? creatorPresentationPresetForBand(tool, band).ref,
          detail: confirmed?.detail ?? 'initial',
          supports,
        }),
      reset: () => savePreference(null),
    }),
    [
      scopeKey,
      status,
      canSave,
      controllerReadOnly,
      error,
      reload,
      savePreference,
      confirmed,
      tool,
      band,
    ],
  )
  return { presentation, controls: viewerId ? controls : undefined, preference }
}
