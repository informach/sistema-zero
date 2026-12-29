'use client'

import { COURSE_NEXT_STEP_MAX } from '@sistemazero/core/learning-identity'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, House, Pause, Type } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { cn } from '@/lib/cn'

const TEXTO_MAIOR = 'sz:familia:texto-maior'

/**
 * "Texto maior" na aula do adulto (redesenho pelo perfil Realizador, 12/12/2026): aumenta as
 * letras da aula inteira. A escolha fica neste aparelho; "Como prefiro usar", em Conta, guarda
 * para a conta.
 */
export function TextoMaiorButton({ className }: { className?: string } = {}) {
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
      className={cn(
        'inline-flex min-h-10 items-center gap-1.5 rounded-[0.6rem] border border-border bg-card px-3 font-bold text-sm aria-pressed:bg-(--acao-tint) aria-pressed:text-(--acao-texto)',
        className,
      )}
    >
      <Type className="size-4" aria-hidden />
      Texto maior
    </button>
  )
}

const ANOTACAO = {
  'onde-parei': {
    titulo: 'Parar e anotar onde parei',
    rotulo: 'Onde parei',
    placeholder: undefined,
    dica: 'Anote o que quer retomar. Ao salvar, você volta à página do curso.',
    botao: 'Salvar e sair',
    pronto: 'Anotado. Volta para você no Início.',
  },
  ideia: {
    titulo: 'Leve uma ideia para casa',
    rotulo: 'Uma coisa para tentar esta semana',
    placeholder: 'Por exemplo: o que vou fazer diferente amanhã',
    dica: 'Só você vê. Em Seu percurso, você pode marcar a ideia como feita.',
    botao: 'Guardar a ideia',
    pronto: 'Ideia guardada.',
  },
} as const

/**
 * Os dois cartões de anotação da aula (Mesa da família, lote 4, prancha Aula), lado a lado:
 * "Parar e anotar onde parei" (`PUT /api/members/courses/:slug/next-step` sem `kind`, e depois
 * sai da aula) e "Leve uma ideia para casa" (o mesmo `PUT` com `kind: 'ideia'`; o texto vazio
 * apaga a ideia). A frase pode ser escrita ou falada. O texto de antes chega lido pelo servidor.
 */
export function AnotacaoDaAula({
  kind,
  courseSlug,
  lessonId,
  viewerId,
  inicial,
  onSaved,
}: {
  kind: 'onde-parei' | 'ideia'
  courseSlug: string
  lessonId: string
  viewerId: string | null
  /** O que a pessoa já anotou neste curso (`null` = nada ainda). */
  inicial: string | null
  /** Depois de salvar (o "Salvar e sair" sai da aula). */
  onSaved?: () => void
}) {
  const ids = useId()
  const copy = ANOTACAO[kind]
  const [text, setText] = useState(inicial ?? '')
  const [guardado, setGuardado] = useState(inicial ?? '')
  const [spoken, setSpoken] = useState(false)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const vazio = text.trim() === ''
  // Onde parei precisa de texto; a ideia vazia só vale para apagar a que existe.
  const travado = state === 'saving' || (vazio && (kind === 'onde-parei' || guardado === ''))

  async function save() {
    setState('saving')
    const body =
      kind === 'ideia'
        ? { text: text.trim(), lessonId, spoken, kind: 'ideia' as const }
        : { text: text.trim(), lessonId, spoken }
    const response = await fetch(
      `/api/members/courses/${encodeURIComponent(courseSlug)}/next-step`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
    ).catch(() => null)
    if (!response?.ok) {
      setState('error')
      return
    }
    setGuardado(text.trim())
    setState('saved')
    onSaved?.()
  }

  return (
    <section
      aria-labelledby={`${ids}-titulo`}
      className="sz-card flex min-w-0 flex-col gap-2.5 p-5"
    >
      <div className="flex items-center gap-2.5">
        <span className={cn('sz-ico', kind === 'ideia' ? 'sz-parte-familia' : 'sz-parte-aprender')}>
          {kind === 'ideia' ? <House aria-hidden /> : <Pause aria-hidden />}
        </span>
        <h3 id={`${ids}-titulo`} className="sz-h3">
          {copy.titulo}
        </h3>
      </div>
      <label htmlFor={`${ids}-texto`} className="font-extrabold text-[0.9375rem]">
        {copy.rotulo}
      </label>
      <textarea
        id={`${ids}-texto`}
        value={text}
        maxLength={COURSE_NEXT_STEP_MAX}
        rows={3}
        placeholder={copy.placeholder}
        onChange={(event) => {
          setText(event.target.value)
          setState('idle')
        }}
        className="min-h-24 w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5"
      />
      <p className="text-[0.9375rem] text-muted-foreground">{copy.dica}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={travado} className="sz-btn-outline min-h-11">
          {state === 'saved' ? <Check aria-hidden /> : null}
          {copy.botao}
        </button>
        <VoiceInputButton
          viewerId={viewerId}
          value={text}
          maxLength={COURSE_NEXT_STEP_MAX}
          onChange={(next) => {
            setText(next)
            setState('idle')
          }}
          onSpoken={() => setSpoken(true)}
          textareaId={`${ids}-texto`}
        />
      </div>
      <p role="status" className="text-[0.9375rem]">
        {state === 'saved'
          ? copy.pronto
          : state === 'error'
            ? 'Não deu para guardar agora. Tente de novo.'
            : ''}
      </p>
    </section>
  )
}
