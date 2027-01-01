'use client'
import {
  answersSchema,
  applyToolCommand,
  type Child,
  type CourseToolView,
  currentChild,
  type ToolCommand,
  type ToolState,
  tools,
} from '@sistemazero/core/course-tools'
import { ToolCards } from '@sistemazero/ui/course-tools'
import { Dialog } from '@sistemazero/ui/dialog'
import { ArrowRight, Check, ChevronDown, Minus, Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { cursoHref } from '@/lib/familia-routes'

export interface Suggestion {
  key: string
  first: string
  age?: number
}
export function useProfiles(slug: string, preview = false) {
  const url = '/api/members/courses/' + encodeURIComponent(slug) + '/tools'
  const [state, update] = useState<ToolState>()
  const [error, setError] = useState(false)
  const queue = useRef(Promise.resolve())
  const local = useRef<ToolState>({ children: [] })
  const load = useCallback(() => {
    setError(false)
    if (preview) {
      update(local.current)
      return
    }
    void apiGet<ToolState>(url)
      .then(update)
      .catch(() => setError(true))
  }, [url, preview])
  useEffect(load, [load])
  const send = useCallback(
    (cmd: ToolCommand) => {
      const result = queue.current
        .then(() => {
          if (!preview) return apiSend<ToolState>(url, 'PUT', cmd)
          local.current = applyToolCommand(
            structuredClone(local.current),
            cmd,
            new Date().toISOString(),
            () => {
              throw new Error('Confira os dados.')
            },
          )
          return local.current
        })
        .then((next) => {
          update(next)
          return next
        })
      queue.current = result.then(
        () => {},
        () => {},
      )
      return result
    },
    [url, preview],
  )
  return { state, child: state && currentChild(state), send, error, load }
}
type Profiles = ReturnType<typeof useProfiles>
export function ChildForm({
  profile,
  child,
  done,
  example = false,
  suggestions = [],
}: {
  example?: boolean
  profile: Profiles
  child?: Child
  done?: () => void
  suggestions?: Suggestion[]
}) {
  const [chosen, choose] = useState<Suggestion | undefined>(
    !child && suggestions.length === 1 ? suggestions[0] : undefined,
  )
  const [first, name] = useState(child?.answers.nome?.first ?? chosen?.first ?? '')
  const [pronoun, gender] = useState(child?.answers.nome?.pronoun)
  const [age, set] = useState(child?.answers.idade ?? chosen?.age ?? 8)
  const [busy, wait] = useState(false),
    [error, notice] = useState('')
  async function submit() {
    const parsed = answersSchema
      .pick({ nome: true, idade: true })
      .safeParse({ nome: { first, pronoun }, idade: age })
    if (!parsed.success) {
      notice('Confira o primeiro nome e escolha menino ou menina.')
      return
    }
    wait(true)
    try {
      await profile.send(
        child
          ? { action: 'edit', child: child.id, data: parsed.data }
          : { action: 'add', data: parsed.data },
      )
      done?.()
    } catch {
      notice('Não deu pra guardar agora. Tente de novo.')
    } finally {
      wait(false)
    }
  }
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      {!child && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((x) => (
            <button
              type="button"
              key={x.key}
              className="sz-btn-outline"
              aria-pressed={chosen === x}
              onClick={() => {
                choose(x)
                name(x.first)
                set(x.age ?? 8)
              }}
            >
              {x.first}
              {x.age != null ? ', ' + x.age + (x.age === 1 ? ' ano' : ' anos') : ''}
            </button>
          ))}
          <button
            type="button"
            className="sz-btn-outline"
            onClick={() => {
              choose(undefined)
              name('')
            }}
          >
            Outro nome
          </button>
        </div>
      )}
      {!chosen && (
        <label className="block font-bold">
          Primeiro nome
          <input
            className="my-2 block min-h-14 w-full rounded-2xl border p-3 text-lg"
            value={first}
            autoComplete="off"
            maxLength={40}
            onChange={(e) => name(e.target.value)}
            required
          />
          <span className="text-[15px] font-normal">
            Pode ser o apelido que vocês usam em casa.
          </span>
        </label>
      )}
      <fieldset>
        <legend className="mb-2 font-bold">É menino ou menina?</legend>
        <div className="flex gap-2">
          {(['ele', 'ela'] as const).map((v) => (
            <button
              key={v}
              className="sz-btn-outline min-h-14 flex-1 aria-pressed:bg-blue-50 aria-pressed:ring-2"
              type="button"
              aria-pressed={v === pronoun}
              onClick={() => gender(v)}
            >
              {pronoun === v && <Check size={18} />}
              {v === 'ele' ? 'Menino' : 'Menina'}
            </button>
          ))}
        </div>
      </fieldset>
      {chosen?.age === undefined && (
        <div>
          <p className="mb-2 font-bold">Quantos anos {pronoun ?? 'ele'} tem?</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="sz-btn-outline min-h-12"
              disabled={age <= 0}
              aria-label="Diminuir idade"
              onClick={() => set(age - 1)}
            >
              <Minus size={18} />
            </button>
            <output className="whitespace-nowrap text-2xl font-black">
              {age} {age === 1 ? 'ano' : 'anos'}
            </output>
            <button
              type="button"
              className="sz-btn-outline min-h-12"
              disabled={age >= 17}
              aria-label="Aumentar idade"
              onClick={() => set(age + 1)}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
      )}
      {example && (
        <div className="fa-info fa-stack">
          <b>O curso vai falar assim com você</b>
          <p className="fa-paper">
            “Peça {pronoun === 'ela' ? 'pra' : 'pro'} {first.trim() || 'seu filho'} voltar o vídeo e
            te mostrar a parte preferida.”
          </p>
          <p>
            O nome serve pra escrever os textos do curso pra você. Dá pra mudar ou apagar quando
            quiser.
          </p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="sz-btn">
        {child ? 'Guardar' : 'Continuar'} <ArrowRight size={18} />
      </button>
    </form>
  )
}
export function ChildSelector({
  profile,
  suggestions,
  question = 'Pra quem é o jogo?',
}: {
  profile: Profiles
  question?: string
  suggestions?: Suggestion[]
}) {
  const { child, state, send } = profile
  const [open, toggle] = useState(false),
    [mode, change] = useState<'list' | 'edit' | 'remove' | 'add'>('list')
  const [error, fail] = useState(false)
  if (!child?.answers.nome) return null
  const { first } = child.answers.nome
  const label = first + ', ' + child.answers.idade + (child.answers.idade === 1 ? ' ano' : ' anos')
  const close = () => {
    toggle(false)
    change('list')
    fail(false)
  }
  const apply = (cmd: ToolCommand) =>
    void send(cmd)
      .then(close)
      .catch(() => fail(true))
  return (
    <>
      <button
        className="sz-btn-outline child-pill flex min-h-11 items-center gap-2 rounded-full bg-white px-3"
        type="button"
        aria-label={label}
        onClick={() => toggle(true)}
      >
        <span className="child-pill-face grid size-8 flex-none place-items-center rounded-full bg-emerald-700 font-bold text-white">
          {first[0]}
        </span>
        <span className="child-pill-name">
          {first}
          <span className="child-pill-age">{label.slice(first.length)}</span>
        </span>
        <ChevronDown size={18} className="flex-none" />
      </button>
      <Dialog open={open} onClose={close} title={mode === 'remove' ? 'Apagar a ficha?' : question}>
        {mode === 'list' ? (
          <div className="flex flex-col gap-3">
            {state?.children.map((x) => (
              <button
                type="button"
                className="sz-btn-outline"
                aria-pressed={x.id === child.id}
                key={x.id}
                onClick={() => apply({ action: 'select', child: x.id })}
              >
                {x.id === child.id && <Check size={18} />}
                {x.answers.nome?.first}, {x.answers.idade} {x.answers.idade === 1 ? 'ano' : 'anos'}
              </button>
            ))}
            <button type="button" className="sz-btn" onClick={() => change('add')}>
              Acrescentar outro filho
            </button>
            <button type="button" className="sz-btn-outline" onClick={() => change('edit')}>
              Mudar
            </button>
            <button className="min-h-11" type="button" onClick={() => change('remove')}>
              Apagar as respostas {child.answers.nome.pronoun === 'ela' ? 'da' : 'do'} {first}
            </button>
          </div>
        ) : mode === 'remove' ? (
          <div className="space-y-3">
            <p>
              Apagar o que você contou {child.answers.nome.pronoun === 'ela' ? 'da' : 'do'} {first}{' '}
              neste curso? Os jogos e o plano{' '}
              {child.answers.nome.pronoun === 'ela' ? 'dela' : 'dele'} também saem. Não dá pra
              desfazer.
            </p>
            <button className="sz-btn-outline" type="button" onClick={close}>
              Deixar como está
            </button>{' '}
            <button
              type="button"
              className="sz-btn"
              onClick={() => apply({ action: 'remove', child: child.id })}
            >
              Apagar
            </button>
          </div>
        ) : (
          <ChildForm
            profile={profile}
            suggestions={suggestions}
            child={mode === 'edit' ? child : undefined}
            done={close}
          />
        )}
        {error && <p role="alert">Não deu pra mudar a ficha. Tente de novo.</p>}
      </Dialog>
    </>
  )
}
export function CourseTools({
  slug,
  config,
  preview,
}: {
  slug: string
  config: CourseToolView
  preview?: boolean
}) {
  const profile = useProfiles(slug, preview)
  return (
    <ToolCards
      title={config.title}
      child={profile.child?.answers.nome}
      items={config.enabled.flatMap((id) =>
        tools.filter((t) => t.id === id).map((t) => ({ ...t, gate: config.gates[id] })),
      )}
      selector={
        profile.error ? (
          <button type="button" className="sz-btn-outline" onClick={profile.load}>
            Tentar de novo
          </button>
        ) : (
          <ChildSelector profile={profile} question="Pra quem é?" />
        )
      }
      base={cursoHref(slug) + '/ferramentas'}
    />
  )
}
