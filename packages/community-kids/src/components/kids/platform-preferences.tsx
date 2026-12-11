'use client'

import { useState } from 'react'
import { bandTheme } from '@/lib/band-visual'
import { jaProgramouDe } from './arquiteto/ja-programou-resposta'
import { usePlatformSupports } from './platform-supports'

/** Apoios permanecem disponíveis independentemente da faixa, inclusive para adultos iniciantes. */
export function PlatformPreferences() {
  const { band, preferences, readOnly, save } = usePlatformSupports()
  const arquiteto = bandTheme(band) === 'arquiteto'
  const jaCriou = jaProgramouDe(preferences)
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
        {arquiteto ? (
          <>
            {/* Proposta visual do Arquiteto (11/12/2026, prancha M1): a posição na liga só para
                si continua calculada; os colegas veem a linha sem nome nem foto. */}
            <label className="flex flex-wrap items-center gap-3">
              Mostrar minha posição na liga para a turma
              <select
                className="min-h-12 rounded-xl border px-3"
                value={preferences?.leagueSelfOnly ? 'eu' : 'turma'}
                onChange={(event) => void change({ leagueSelfOnly: event.target.value === 'eu' })}
              >
                <option value="turma">Mostrar</option>
                <option value="eu">Só para mim</option>
              </select>
            </label>
            <label className="flex flex-wrap items-center gap-3">
              O que você já criou até aqui?
              <select
                className="min-h-12 rounded-xl border px-3"
                value={jaCriou ?? ''}
                onChange={(event) => {
                  const valor = event.target.value
                  if (valor)
                    void change({ priorBlocks: valor !== 'nunca', priorCode: valor === 'codigo' })
                }}
              >
                {jaCriou ? null : <option value="">Escolha uma resposta</option>}
                <option value="nunca">Nunca programei</option>
                <option value="blocos">Já montei jogos com blocos</option>
                <option value="codigo">Já escrevi código</option>
              </select>
            </label>
          </>
        ) : null}
      </fieldset>
      <p className="text-sm text-muted-foreground">
        O ranking mensal e a liga semanal ficam no Meu espaço. A participação segue as permissões do
        perfil; os responsáveis podem desativá-la sem perder XP ou trabalhos.
      </p>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </section>
  )
}
