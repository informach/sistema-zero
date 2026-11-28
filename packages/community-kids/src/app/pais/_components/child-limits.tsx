'use client'

import type { ParentControls, ParentControlsPatch } from '@sistemazero/core/parent-controls'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Flame, HeartHandshake, MessageCircle } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { toast } from 'sonner'

/**
 * A aba Limites da página do filho (tela B12 da proposta Famílias e Escolas). As chaves valem só
 * para esta criança e gravam ao tocar; se não gravar, voltam ao que eram. Lote 2: a conversa com o
 * Zappy. Lote 3: os dias seguidos e o recado de que a criança sabe que os pais acompanham.
 */
export function ChildLimits({ profileId, name }: { profileId: string; name: string }) {
  const [controls, setControls] = useState<ParentControls | null>(null)
  /** `missing` = o perfil não foi achado (tentar de novo não resolve); `transient` = falha passageira. */
  const [failed, setFailed] = useState<'missing' | 'transient' | null>(null)
  const [saving, setSaving] = useState<keyof ParentControls | null>(null)

  useEffect(() => {
    let alive = true
    fetch(`/api/parents/children/${encodeURIComponent(profileId)}/controls`)
      .then(async (res) => {
        if (!alive) return
        if (res.status === 404) return setFailed('missing')
        if (!res.ok) throw new Error(`limites ${res.status}`)
        setControls(((await res.json()) as { controls: ParentControls }).controls)
      })
      .catch(() => {
        if (alive) setFailed('transient')
      })
    return () => {
      alive = false
    }
  }, [profileId])

  // Uma gravação por vez: enquanto uma chave grava, as outras esperam. Com duas no ar, a que
  // falhasse voltaria a foto de antes por cima da outra, e a tela mostraria o que não foi salvo.
  async function save(patch: ParentControlsPatch, key: keyof ParentControls) {
    if (!controls || saving) return
    const before = controls
    setControls({ ...controls, ...patch })
    setSaving(key)
    try {
      const res = await fetch(`/api/parents/children/${encodeURIComponent(profileId)}/controls`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('save failed')
      setControls(((await res.json()) as { controls: ParentControls }).controls)
    } catch {
      setControls(before)
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSaving(null)
    }
  }

  if (failed === 'missing')
    return (
      <p className="kids-carta p-5 text-muted-foreground text-sm">
        Os limites deste perfil ainda não estão disponíveis. Se precisar, fale com o Atendimento em
        Ajuda.
      </p>
    )
  if (failed)
    return (
      <p className="kids-carta p-5 text-muted-foreground text-sm">
        Não foi possível abrir os limites agora. Tente de novo daqui a pouco.
      </p>
    )
  if (controls === null)
    return (
      <p className="kids-carta p-5 text-muted-foreground text-sm" aria-busy="true">
        Abrindo os limites…
      </p>
    )
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="limites-zappy" className="flex flex-col gap-3">
        <h2 id="limites-zappy" className="sz-display font-extrabold text-lg">
          Conversa com o Zappy
        </h2>
        <LimitSwitch
          icon={<MessageCircle className="size-4" aria-hidden="true" />}
          label={`Deixar ${name} conversar com o Zappy`}
          hint="Vale para a ajuda do Zappy no Estúdio, para o Pensa e para a descrição do jogo escrita com ajuda do Zappy. As falas do Zappy dentro das aulas não dependem desta chave."
          on={controls.aiChat}
          busy={saving !== null}
          onChange={(on) => void save({ aiChat: on }, 'aiChat')}
        />
      </section>

      <section aria-labelledby="limites-sequencia" className="flex flex-col gap-3">
        <h2 id="limites-sequencia" className="sz-display font-extrabold text-lg">
          Dias seguidos
        </h2>
        <LimitSwitch
          icon={<Flame className="size-4" aria-hidden="true" />}
          label={`Mostrar a sequência de dias para ${name}`}
          hint="Falhar um dia não tira nada: a contagem recomeça, e XP, moedas e conquistas ficam. Não há aviso de perda. Desligada, a sequência some da tela e volta quando você ligar de novo."
          on={controls.streak}
          busy={saving !== null}
          onChange={(on) => void save({ streak: on }, 'streak')}
        />
      </section>

      <div className="kids-carta flex items-start gap-3 p-5 text-sm">
        <HeartHandshake className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="min-w-0">
          <span className="block font-extrabold">{name} sabe que você acompanha</span>
          <span className="mt-1 block text-muted-foreground">
            {`No Início da área da criança aparece um aviso de que você vê o que ${name} faz aqui.`}
          </span>
        </p>
      </div>
    </div>
  )
}

function LimitSwitch({
  icon,
  label,
  hint,
  on,
  busy,
  onChange,
}: {
  icon: ReactNode
  label: string
  hint: string
  on: boolean
  busy: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <label className="kids-carta flex cursor-pointer items-start justify-between gap-4 p-5 text-sm">
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-extrabold">
          {icon} {label}
        </span>
        <span className="mt-1 block text-muted-foreground">{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          aria-checked={on}
          checked={on}
          disabled={busy}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className="h-7 w-12 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-focus-visible:outline-offset-2 peer-disabled:opacity-60"
        />
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 size-5 rounded-full bg-card shadow transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  )
}
