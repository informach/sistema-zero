'use client'

import { type ParentChildSchoolView, parseParentChildSchool } from '@sistemazero/core/institutions'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { MessageCircleOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  schoolTurnsZappyOff,
  schoolZappyParentLine,
  schoolZappyUnconfirmed,
} from '@/lib/child-school'
import { cn } from '@/lib/cn'

type Read =
  | { state: 'loading' }
  | { state: 'failed'; forbidden: boolean }
  | { state: 'ready'; controls: ParentControls; school: ParentChildSchoolView | null }

/**
 * "Combinados com a escola" (lote F, F3 e F5): o "Feita antes" (a chave dos pais
 * `shareJourneyCompletionsWithSchool`, desligada até a família ligar) e a conversa com o Zappy
 * quando a regra da escola a desliga. A leitura é a das chaves dos pais
 * (`/api/familia/children/:id/controls`, com a vaga da escola no campo `school`); gravar é a mesma
 * rota. Sem a permissão de mudar os limites (o acompanhante), a chave aparece só para ler.
 */
export function SchoolAgreements({
  profileId,
  name,
  variant = 'full',
}: {
  profileId: string
  name: string
  /** `full` (F3, com a explicação) ou `compact` (a coluna da aba Escola, F5). */
  variant?: 'full' | 'compact'
}) {
  const [read, setRead] = useState<Read>({ state: 'loading' })
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let alive = true
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/controls`)
      .then(async (res) => {
        if (!alive) return
        if (!res.ok) return setRead({ state: 'failed', forbidden: res.status === 403 })
        const body = (await res.json()) as { controls?: ParentControls; school?: unknown }
        if (!body.controls) return setRead({ state: 'failed', forbidden: false })
        setRead({
          state: 'ready',
          controls: body.controls,
          school: parseParentChildSchool(body.school),
        })
      })
      .catch(() => {
        if (alive) setRead({ state: 'failed', forbidden: false })
      })
    return () => {
      alive = false
    }
  }, [profileId])

  async function toggle(on: boolean) {
    if (read.state !== 'ready' || saving) return
    const before = read
    setRead({ ...read, controls: { ...read.controls, shareJourneyCompletionsWithSchool: on } })
    setSaving(true)
    setNotice('')
    try {
      const res = await fetch(`/api/familia/children/${encodeURIComponent(profileId)}/controls`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ shareJourneyCompletionsWithSchool: on }),
      })
      if (!res.ok) throw new Error(`combinado ${res.status}`)
      const body = (await res.json()) as { controls?: ParentControls }
      if (body.controls) setRead({ ...before, controls: body.controls })
      setNotice(
        on
          ? `Pronto: a escola vai saber das aulas dos cursos que ${name} já fez em casa.`
          : 'Pronto: a escola não fica sabendo das aulas feitas em casa.',
      )
    } catch {
      setRead(before)
      setNotice('Não foi possível salvar agora. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  const titleId = `combinados-${profileId}`
  return (
    <section
      aria-labelledby={titleId}
      className={cn('sz-card flex flex-col gap-4', variant === 'full' ? 'p-5 sm:p-6' : 'p-5')}
    >
      <h2 id={titleId} className={variant === 'full' ? 'sz-h3' : 'font-extrabold text-lg'}>
        Combinados com a escola
      </h2>
      {read.state === 'loading' ? (
        <p className="text-muted-foreground text-sm" aria-busy="true">
          Abrindo os combinados…
        </p>
      ) : read.state === 'failed' ? (
        <p className="text-muted-foreground text-sm">
          {read.forbidden
            ? `Quem cuida dos limites de ${name} decide os combinados com a escola.`
            : 'Não foi possível abrir os combinados agora. Tente de novo daqui a pouco.'}
        </p>
      ) : (
        <>
          <label className="flex cursor-pointer items-start justify-between gap-4 text-sm">
            <span className="min-w-0">
              <span className="block font-extrabold">
                Contar para a escola as aulas dos cursos que {name} já fez em casa
              </span>
              {variant === 'full' ? (
                <span className="mt-1 block text-muted-foreground">
                  Só diz que a aula foi feita, sem o projeto. Assim {name} não precisa repetir uma
                  aula que a professora atribuir.
                </span>
              ) : null}
              <span className="mt-1 block font-bold text-muted-foreground">
                {read.controls.shareJourneyCompletionsWithSchool ? 'Ligado' : 'Desligado'}
              </span>
            </span>
            <span className="relative mt-0.5 inline-flex shrink-0">
              <input
                type="checkbox"
                role="switch"
                aria-checked={read.controls.shareJourneyCompletionsWithSchool}
                checked={read.controls.shareJourneyCompletionsWithSchool}
                disabled={saving}
                onChange={(event) => void toggle(event.target.checked)}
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
          <hr className="sz-divider" />
          <SchoolZappyState school={read.school} name={name} detailed={variant === 'full'} />
        </>
      )}
      <p role="status" className="text-sm empty:hidden">
        {notice}
      </p>
    </section>
  )
}

/**
 * A conversa com o Zappy pela regra da escola: o selo e a frase de quem desligou. A regra que não deu
 * para conferir (revisão do lote F) fica "Desligada até conferir", sem culpar a escola.
 */
export function SchoolZappyState({
  school,
  name,
  detailed = true,
}: {
  school: ParentChildSchoolView | null
  name: string
  detailed?: boolean
}) {
  const off = schoolTurnsZappyOff(school)
  const unconfirmed = off && schoolZappyUnconfirmed(school)
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
      <span className="min-w-0 flex-1 basis-56">
        <span className="block font-extrabold">Conversa com o Zappy</span>
        {detailed || off ? (
          <span className="mt-1 block text-muted-foreground">
            {off
              ? `${schoolZappyParentLine(school?.reason ?? null, name)} Os outros recursos de ${name} continuam iguais.`
              : `A escola não desliga a conversa agora. Quem decide são vocês, nos Limites de ${name}.`}
          </span>
        ) : null}
      </span>
      <span className={cn('sz-chip', off ? '' : 'sz-chip-ok')}>
        {off ? <MessageCircleOff aria-hidden="true" /> : null}
        {unconfirmed
          ? 'Desligada até conferir'
          : off
            ? 'Desligada pela escola'
            : 'Segue os limites da família'}
      </span>
    </div>
  )
}
