'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorPedagogicalPresentation,
  creatorPedagogicalPresentation,
  creatorPresentationPresetForBand,
  creatorToolIsOriginalForBand,
  type PedagogicalCreatorTool,
} from '@sistemazero/core/creator-tools'
import { apoiosDeUso, apoiosParaFerramenta } from '@sistemazero/core/kids-platform'
import type { CreatorPresentationController } from '@sistemazero/ui/creator-presentation'
import { useMemo } from 'react'
import type { CreatorToolPreferencesEndpoint } from '../../lib/creator-tool-preferences-client'
import { useLessonPreview } from '../lesson-preview-context'
import { useCreatorToolPreference } from './use-creator-tool-preference'

/** O Pensa sempre tem apresentação; o Pinta, o Molda e o Estúdio não têm na faixa Realizador. */
type PresentationFor<T extends PedagogicalCreatorTool> = T extends 'pensa'
  ? CreatorPedagogicalPresentation
  : CreatorPedagogicalPresentation | undefined

export function useCreatorPresentationState<T extends PedagogicalCreatorTool>({
  tool,
  band,
  viewerId,
  readOnly = false,
  endpoint,
}: {
  tool: T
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
  // Os apoios de uso são do PERFIL (12/12/2026): o mesmo menu na plataforma e nas quatro
  // ferramentas. A escolha antiga desta ferramenta só é lida enquanto o perfil não tem a sua.
  const apoios = useMemo(
    () => apoiosDeUso(preference.platform, band, preference.preference?.supports),
    [preference.platform, band, preference.preference],
  )
  // A faixa Realizador abre o Pinta, o Molda e o Estúdio ORIGINAIS (18/12/2026, Kids e Família):
  // sem apresentação, o editor e a galeria ficam como antes das faixas (`creatorToolIsOriginalForBand`).
  const original = creatorToolIsOriginalForBand(tool, band)
  const presentation = useMemo(
    () =>
      (original
        ? undefined
        : creatorPedagogicalPresentation(
            tool,
            band,
            apoiosParaFerramenta(apoios),
          )) as PresentationFor<T>,
    [original, tool, band, apoios],
  )
  const {
    scopeKey,
    status,
    canSave,
    readOnly: controllerReadOnly,
    error,
    reload,
    save: savePreference,
    savePlatform,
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
      apoios,
      mudarApoios: (patch) => savePlatform(patch),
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
      apoios,
      savePlatform,
    ],
  )
  return {
    presentation,
    controls: viewerId && !original ? controls : undefined,
    preference,
    /** A faixa que vale para quem cria, mesmo quando a ferramenta abre original. */
    band,
  }
}
