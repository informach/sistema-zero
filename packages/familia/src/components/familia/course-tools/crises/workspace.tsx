'use client'
import { crisisTools } from '@sistemazero/core/course-tools'
import {
  type CrisisEdit,
  type CrisisState,
  crisisCommand,
  emptyCrisis,
  fala,
  type ToolKey,
  updateCrisis,
  variants,
} from '@sistemazero/core/course-tools/crises'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { ChildForm, ChildSelector, useProfiles } from '../profiles'
import { ToolHeader, ToolPath } from '../tool-header'
import { Care } from './care'
import { Diary } from './diary'
import { Now } from './now'
import { Picture } from './parts'
import './style.css'
export interface Props {
  tool: ToolKey
  title: string
  slug: string
  preview: boolean
  viewer: string
  unlocked: string[]
  outline: string[]
}
export interface Context extends Props {
  id: string
  name: string
  age: number
  girl: boolean
  person: string
  state: CrisisState
  act: (edit: CrisisEdit) => Promise<boolean>
  say: (s: string) => string
  choose: () => void
  sync: number
}
export function Workspace(props: Props) {
  const profile = useProfiles(props.slug, props.preview)
  const { child, state } = profile
  const def = crisisTools[props.tool]
  const ready = child?.answers.nome && child.answers.idade !== undefined
  const memory = useRef(new Map<string, CrisisState>())
  return (
    <div className="sz-page crises">
      <ToolPath slug={props.slug} course={props.title} name={def.title} />
      <div className="sz-card cr-shell">
        <ToolHeader
          art={def.art}
          name={def.title}
          purpose=""
          child={ready ? <ChildSelector profile={profile} question="Pra quem é?" /> : null}
        />
        {profile.error ? (
          <button type="button" onClick={profile.load}>
            Tentar de novo
          </button>
        ) : !state ? (
          <p role="status">Buscando a ficha…</p>
        ) : !child?.answers.nome || child.answers.idade === undefined ? (
          <ChildForm profile={profile} child={child} />
        ) : (
          <Body
            key={child.id}
            {...props}
            memory={memory.current}
            id={child.id}
            name={child.answers.nome.first}
            age={child.answers.idade}
            girl={child.answers.nome.pronoun === 'ela'}
          />
        )}
      </div>
    </div>
  )
}
function Body(
  props: Props & {
    memory: Map<string, CrisisState>
    id: string
    name: string
    age: number
    girl: boolean
  },
) {
  const { tool, slug, preview, memory, id, name, girl, age } = props
  const [state, set] = useState<CrisisState>()
  const [error, fail] = useState(false)
  const [choosing, choose] = useState(false)
  const [more, expand] = useState(false)
  const group = variants(age, girl)
  const [picked, pick] = useState(group[1]!)
  const pending = useRef(false)
  const current = useRef<CrisisState | undefined>(undefined)
  const sync = useRef(0)
  const act = useCallback(
    async (edit: CrisisEdit) => {
      if (pending.current) return false
      pending.current = true
      fail(false)
      try {
        const cmd = crisisCommand.parse({
          action: 'crisis',
          tool,
          child: id,
          revision: current.current?.revision ?? null,
          edit,
        })
        const next = preview
          ? updateCrisis(memory.get(id) ?? emptyCrisis(Date.now()), cmd, Date.now())
          : await apiSend<CrisisState>(
              `/api/members/courses/${encodeURIComponent(slug)}/tools`,
              'PUT',
              cmd,
            )
        if (preview) memory.set(id, next)
        current.current = next
        sync.current = performance.now()
        set(next)
        return true
      } catch {
        fail(true)
        return false
      } finally {
        pending.current = false
      }
    },
    [preview, memory, id, slug, tool],
  )
  useEffect(() => {
    void act({ op: 'read' })
  }, [act])
  const say = (s: string) => fala(s, { nome: name, ela: girl })
  const person = state?.person ?? group[1]!
  const ctx = state
    ? {
        ...props,
        person,
        state,
        act,
        say,
        sync: sync.current,
        choose: () => {
          pick(person)
          choose(true)
        },
      }
    : null
  return (
    <div className="cr">
      {error && (
        <div role="alert">
          Não deu pra abrir ou guardar.{' '}
          <button type="button" onClick={() => act({ op: 'read' })}>
            Recarregar
          </button>
        </div>
      )}
      {!ctx ? (
        !error && <p role="status">Abrindo…</p>
      ) : choosing || (!state?.person && tool === 'agora') ? (
        <section>
          <h2>
            Quem mais parece com {girl ? 'a' : 'o'} {name}?
          </h2>
          <div className="cr-three">
            {(more ? ['m', 'f', 't', 'u'].flatMap((p) => [1, 2, 3].map((i) => p + i)) : group).map(
              (p) => (
                <button
                  type="button"
                  key={p}
                  aria-label={`Escolher desenho ${p}`}
                  aria-pressed={picked === p}
                  onClick={() => pick(p)}
                >
                  <Picture person={p} id="rosto" />
                </button>
              ),
            )}
          </div>
          <button className="cr-link" type="button" onClick={() => expand(!more)}>
            {more ? 'Ver menos' : 'Ver outras opções'}
          </button>
          <h2>Vai ficar assim</h2>
          <div className="cr-two">
            {['banho', 'comer', 'musica', 'blocos'].map((k) => (
              <Picture key={k} person={picked} id={k} />
            ))}
          </div>
          <button
            type="button"
            className="cr-primary"
            onClick={async () => {
              if (await act({ op: 'person', person: picked })) choose(false)
            }}
          >
            Usar esses desenhos
          </button>
        </section>
      ) : tool === 'agora' ? (
        <Now {...ctx} />
      ) : tool === 'diario' ? (
        <Diary {...ctx} />
      ) : (
        <Care {...ctx} />
      )}
    </div>
  )
}
