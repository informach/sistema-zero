'use client'

import { kidsRankingEligible } from '@sistemazero/core/kids-platform'
import { useState } from 'react'
import { usePlatformSupports } from './platform-supports'

/** Apoios permanecem disponíveis independentemente da faixa, inclusive para adultos iniciantes. */
export function PlatformPreferences() {
  const { band, preferences, readOnly, save } = usePlatformSupports()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  async function change(patch: Parameters<typeof save>[0]) {
    setPending(true)
    setMessage('')
    try {
      await save(patch)
      setMessage('Preferência guardada.')
    } catch {
      setMessage(
        'Não conseguimos guardar agora. Sua preferência anterior foi mantida. Tente novamente.',
      )
    } finally {
      setPending(false)
    }
  }
  return (
    <section
      className="kids-carta flex flex-col gap-4 p-5 md:p-7"
      aria-labelledby="platform-preferences"
    >
      <h2 id="platform-preferences" className="sz-display text-2xl">
        Do seu jeito
      </h2>
      <p>
        Escolha os apoios que ajudam você. Exemplos, explicações e ajuda continuam disponíveis em
        todas as idades.
      </p>
      {readOnly ? <p>Esta sessão permite apenas consultar as preferências.</p> : null}
      <fieldset disabled={readOnly || pending} className="grid gap-3">
        <legend className="sr-only">Apoios e apresentação</legend>
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            className="size-5"
            checked={preferences?.largeControls ?? false}
            onChange={(event) => void change({ largeControls: event.target.checked })}
          />
          Controles maiores
        </label>
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            className="size-5"
            checked={preferences?.reducedMotion ?? false}
            onChange={(event) => void change({ reducedMotion: event.target.checked })}
          />
          Menos movimento e animações
        </label>
        <label className="flex flex-wrap items-center gap-3">
          Ao abrir o Início
          <select
            className="min-h-12 rounded-xl border px-3"
            value={preferences?.goal ?? 'guided'}
            onChange={(event) => void change({ goal: event.target.value as 'guided' | 'explore' })}
          >
            <option value="guided">Ver uma proposta guiada</option>
            <option value="explore">Retomar minhas criações livres</option>
          </select>
        </label>
        {kidsRankingEligible(band) ? (
          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              className="size-5"
              checked={preferences?.ranking ?? false}
              onChange={(event) => void change({ ranking: event.target.checked })}
            />
            Quero participar do ranking opcional
          </label>
        ) : null}
      </fieldset>
      {kidsRankingEligible(band) ? (
        <p className="text-sm text-muted-foreground">
          A participação depende das permissões do perfil. Você pode desligar quando quiser; seu XP
          e seus trabalhos ficam guardados.
        </p>
      ) : null}
      <p role="status" aria-live="polite">
        {message}
      </p>
    </section>
  )
}
