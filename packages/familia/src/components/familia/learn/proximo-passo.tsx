'use client'

import {
  COURSE_NEXT_STEP_MAX,
  CourseNextStepResponseSchema,
} from '@sistemazero/core/learning-identity'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, Pause, Type } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

const TEXTO_MAIOR = 'sz:familia:texto-maior'

/**
 * "Texto maior" na aula do adulto (redesenho pelo perfil Realizador, 12/12/2026): aumenta as
 * letras da aula inteira. A escolha fica neste aparelho; "Como prefiro usar", em Conta, guarda
 * para a conta.
 */
export function TextoMaiorButton() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const html = document.documentElement
    const sync = () => setOn(html.dataset.szTextoMaior === 'true')
    const observer = new MutationObserver(sync)
    observer.observe(html, { attributes: true, attributeFilter: ['data-sz-texto-maior'] })
    let salvo = html.dataset.szTextoMaior === 'true'
    try {
      salvo = window.localStorage.getItem(TEXTO_MAIOR) === '1' || salvo
    } catch {
      // A política do navegador pode negar até a leitura; conserva a escolha da conta.
    }
    if (salvo) html.dataset.szTextoMaior = 'true'
    sync()
    return () => observer.disconnect()
  }, [])
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        const html = document.documentElement
        const next = html.dataset.szTextoMaior !== 'true'
        if (next) html.dataset.szTextoMaior = 'true'
        else delete html.dataset.szTextoMaior
        setOn(next)
        try {
          window.localStorage.setItem(TEXTO_MAIOR, next ? '1' : '0')
        } catch {
          // Sem armazenamento: vale só nesta visita.
        }
      }}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-[0.6rem] border border-border bg-card px-3 font-bold text-sm aria-pressed:bg-(--acao-tint) aria-pressed:text-(--acao-texto)"
    >
      <Type className="size-4" aria-hidden />
      Texto maior
    </button>
  )
}

/**
 * O próximo passo do adulto (Guia de Perfis Pedagógicos, Realizador: pausas e retomada com o
 * próximo passo registrado). Na aula, "Parar e anotar onde parei"; no fim, "Leve uma ideia para
 * casa". A frase é opcional, escrita ou falada, e aparece no Início e no Aprender.
 */
export function ProximoPasso({
  courseSlug,
  lessonId,
  viewerId,
  variant,
}: {
  courseSlug: string
  lessonId: string
  viewerId: string | null
  variant: 'parar' | 'fim'
}) {
  const ids = useId()
  const [open, setOpen] = useState(variant === 'fim')
  const [text, setText] = useState('')
  const [spoken, setSpoken] = useState(false)
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle')
  const [saving, setSaving] = useState(false)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const draftRevision = useRef(0)
  const writing = useRef(false)

  function updateText(next: string) {
    draftRevision.current++
    setText(next)
    setState('idle')
  }

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const revision = draftRevision.current
    fetch(`/api/members/courses/${encodeURIComponent(courseSlug)}/next-step`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const parsed = CourseNextStepResponseSchema.safeParse(
          response.ok ? await response.json() : null,
        )
        if (
          parsed.success &&
          parsed.data.nextStep &&
          !controller.signal.aborted &&
          draftRevision.current === revision
        )
          setText((current) => current || (parsed.data.nextStep?.text ?? ''))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [open, courseSlug])

  async function save() {
    if (writing.current || voiceBusy) return
    writing.current = true
    setSaving(true)
    setState('idle')
    const revision = ++draftRevision.current
    try {
      const response = await fetch(
        `/api/members/courses/${encodeURIComponent(courseSlug)}/next-step`,
        {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text, lessonId, spoken }),
        },
      ).catch(() => null)
      if (draftRevision.current === revision) setState(response?.ok ? 'saved' : 'error')
    } finally {
      writing.current = false
      setSaving(false)
    }
  }

  if (variant === 'parar' && !open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-[0.6rem] border border-border bg-card px-3 font-bold text-sm"
      >
        <Pause className="size-4" aria-hidden />
        Parar e anotar onde parei
      </button>
    )

  const titulo = variant === 'fim' ? 'Leve uma ideia para casa' : 'Parar e anotar onde parei'
  const dica =
    variant === 'fim'
      ? 'Opcional. Uma frase sobre o que você quer testar ou lembrar. Ela vira o seu próximo passo no Início.'
      : 'O ponto da aula fica guardado. Anote o próximo passo para retomar sem esforço quando voltar.'
  return (
    <section
      aria-labelledby={`${ids}-titulo`}
      className="mx-auto flex w-full max-w-[860px] flex-col gap-3 rounded-[0.75rem] border border-border bg-card p-4"
    >
      <h2 id={`${ids}-titulo`} className="sz-display text-lg">
        {titulo}
      </h2>
      <p className="text-muted-foreground text-sm">{dica}</p>
      <label htmlFor={`${ids}-texto`} className="sr-only">
        Seu próximo passo
      </label>
      <textarea
        id={`${ids}-texto`}
        value={text}
        maxLength={COURSE_NEXT_STEP_MAX}
        rows={2}
        onChange={(event) => updateText(event.target.value)}
        placeholder="Ex.: testar o combinado no fim de semana e voltar para a próxima aula"
        className="w-full rounded-[0.6rem] border border-input bg-card px-3 py-2"
      />
      <div className="flex flex-wrap items-center gap-3">
        <VoiceInputButton
          viewerId={viewerId}
          value={text}
          maxLength={COURSE_NEXT_STEP_MAX}
          onChange={updateText}
          onSpoken={() => {
            draftRevision.current++
            setSpoken(true)
            setState('idle')
          }}
          onBusyChange={setVoiceBusy}
          disabled={saving}
          textareaId={`${ids}-texto`}
        />
        <span className="flex-1" />
        {variant === 'parar' ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-10 px-3 font-bold text-sm"
          >
            Fechar
          </button>
        ) : null}
        <button
          type="button"
          onClick={save}
          disabled={saving || voiceBusy || (text.trim() === '' && variant === 'fim')}
          className="sz-btn-gradient h-10"
        >
          {state === 'saved' ? <Check className="size-4" aria-hidden /> : null}
          {state === 'saved' ? 'Anotado' : 'Guardar o próximo passo'}
        </button>
      </div>
      <p role="status" className="text-sm">
        {state === 'saved'
          ? 'Pronto. Ele aparece no Início, em "Continue de onde parou".'
          : state === 'error'
            ? 'Não deu para guardar agora. Tente de novo.'
            : ''}
      </p>
    </section>
  )
}
