'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorPresentationTool,
  type CreatorToolPreference,
  creatorPresentationPresetForBand,
  creatorPresentationPresets,
  creatorPresentationPresetsForBand,
} from '@sistemazero/core/creator-tools'
import { useId, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import {
  creatorPreferencesRequirePageReload,
  sameCreatorToolPreference,
} from '../../lib/creator-tool-preferences-client'
import type { CreatorToolPreferenceController } from './use-creator-tool-preference'

const TOOL_LABELS: Record<CreatorPresentationTool, string> = {
  studio: 'Estúdio',
  pinta: 'Pinta',
  molda: 'Molda',
  'molda-cenarios': 'Molda Cenários',
  pensa: 'Pensa',
}

function referenceKey(preference: CreatorToolPreference): string {
  return `${preference.presetRef.id}:${preference.presetRef.version}`
}

/** Escolhas de apresentação; o host continua conferindo oferta, repertório e autorização. */
export function CreatorToolPreferencePicker({
  controller,
  tool,
  band,
  readOnly = false,
  className,
}: {
  controller: CreatorToolPreferenceController
  tool: CreatorPresentationTool
  band: AgeBand | null
  readOnly?: boolean
  className?: string
}) {
  const id = useId()
  const currentScope = useRef(controller.scopeKey)
  currentScope.current = controller.scopeKey
  const presets = creatorPresentationPresetsForBand(tool, band)
  const fallback = creatorPresentationPresetForBand(tool, band)
  const confirmed: CreatorToolPreference = controller.preference ?? {
    presetRef: fallback.ref,
    detail: 'initial',
  }
  const draftKey = JSON.stringify([controller.scopeKey, band, confirmed])
  const [draft, setDraft] = useState<{ key: string; preference: CreatorToolPreference } | null>(
    null,
  )
  const [lastAttempt, setLastAttempt] = useState<{ key: string; reset: boolean } | null>(null)
  const selected = draft?.key === draftKey ? draft.preference : confirmed
  const dirty = !sameCreatorToolPreference(selected, confirmed)
  const readonly = readOnly || controller.readOnly
  const disabled = readonly || !controller.canSave || controller.tool !== tool
  const savedInOptions = presets.some(
    (preset) =>
      preset.ref.id === confirmed.presetRef.id &&
      preset.ref.version === confirmed.presetRef.version,
  )
  const unknownReference =
    controller.preference !== null &&
    !creatorPresentationPresets(tool).some(
      (preset) =>
        preset.ref.id === controller.preference!.presetRef.id &&
        preset.ref.version === controller.preference!.presetRef.version,
    )
  const pageReloadNeeded = creatorPreferencesRequirePageReload(controller.errorCode)

  function choose(preference: CreatorToolPreference) {
    setDraft({ key: draftKey, preference })
    setLastAttempt({ key: controller.scopeKey, reset: false })
  }

  function save(reset: boolean) {
    if (disabled) return
    const savingScope = controller.scopeKey
    setLastAttempt({ key: controller.scopeKey, reset })
    void controller.save(reset ? null : selected).then((confirmed) => {
      if (confirmed && currentScope.current === savingScope) setDraft(null)
    })
  }

  const statusText = readonly
    ? 'Nesta sessão, esta escolha está disponível só para leitura.'
    : controller.status === 'loading'
      ? 'Lendo sua escolha…'
      : controller.status === 'saving'
        ? 'Guardando sua escolha…'
        : dirty
          ? 'Há mudanças para guardar.'
          : unknownReference
            ? 'Sua escolha anterior está guardada. Por enquanto, a ferramenta usa a sugestão disponível.'
            : controller.saved
              ? controller.preference
                ? 'Escolha guardada.'
                : 'Sugestão da ferramenta restaurada.'
              : controller.preference
                ? 'Sua escolha está guardada.'
                : 'Usando a sugestão da ferramenta.'

  return (
    <details className={cn('rounded-xl border bg-card px-4 py-2 text-sm', className)}>
      <summary className="min-h-11 cursor-pointer py-3 font-medium">
        Como abrir o {TOOL_LABELS[tool]}
      </summary>
      <p id={`${id}-help`} className="mb-3 text-muted-foreground">
        Escolha o ponto de partida e quantas opções aparecem ao abrir esta ferramenta.
      </p>
      <fieldset disabled={disabled} aria-describedby={`${id}-help`} className="space-y-3">
        <legend className="sr-only">Preferências do {TOOL_LABELS[tool]}</legend>
        <div className="flex flex-wrap gap-3">
          <label className="flex min-w-0 flex-1 flex-col gap-1" htmlFor={`${id}-preset`}>
            <span className="font-medium">Ponto de partida</span>
            <select
              id={`${id}-preset`}
              className="min-h-11 rounded-md border bg-background px-3 py-2"
              value={referenceKey(selected)}
              onChange={(event) => {
                const preset = presets.find(
                  (option) => `${option.ref.id}:${option.ref.version}` === event.target.value,
                )
                const ref = preset?.ref ?? confirmed.presetRef
                choose({ ...selected, presetRef: ref })
              }}
            >
              {!savedInOptions ? (
                <option value={referenceKey(confirmed)}>Escolha anterior</option>
              ) : null}
              {presets.map((preset) => (
                <option
                  key={`${preset.ref.id}:${preset.ref.version}`}
                  value={`${preset.ref.id}:${preset.ref.version}`}
                >
                  {preset.replacements?.length ? 'Aprofundar' : 'Começar com o essencial'}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1" htmlFor={`${id}-detail`}>
            <span className="font-medium">Opções à vista</span>
            <select
              id={`${id}-detail`}
              className="min-h-11 rounded-md border bg-background px-3 py-2"
              value={selected.detail}
              onChange={(event) => {
                const detail = event.target.value
                if (detail === 'initial' || detail === 'expanded') choose({ ...selected, detail })
              }}
            >
              <option value="initial">Começar com poucas opções</option>
              <option value="expanded">Mostrar mais opções</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!dirty}
            onClick={() => save(false)}
            className="min-h-11 rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-50"
          >
            Guardar escolha
          </button>
          <button
            type="button"
            disabled={controller.preference === null && !dirty}
            onClick={() => save(true)}
            className="min-h-11 rounded-md border px-4 font-medium disabled:opacity-50"
          >
            Usar sugestão da ferramenta
          </button>
        </div>
      </fieldset>
      <p role="status" aria-live="polite" className="mt-2 min-h-5 text-muted-foreground">
        {statusText}
      </p>
      {controller.error ? (
        <div role="alert" className="mt-1 text-destructive">
          <p>{controller.error}</p>
          {!readonly ? (
            <button
              type="button"
              className="min-h-11 underline"
              onClick={() => {
                if (pageReloadNeeded) window.location.reload()
                else if (controller.errorKind === 'load') controller.reload()
                else save(lastAttempt?.key === controller.scopeKey && lastAttempt.reset)
              }}
            >
              {pageReloadNeeded ? 'Atualizar página' : 'Tentar de novo'}
            </button>
          ) : null}
        </div>
      ) : null}
    </details>
  )
}
