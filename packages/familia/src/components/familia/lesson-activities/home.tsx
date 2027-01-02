import type { ActivityIdeas, Takeaway, ToolState } from '@sistemazero/core/course-tools'
import { Check, RefreshCw } from 'lucide-react'
import { createContext, useContext, useEffect, useState } from 'react'
import { apiSend } from '@/lib/api'
import { describe, ideaList } from './ideas'
import { ideas as memory } from './o-que-entrou-em-acao/content'
import { practice } from './practice'
import { Art, Listen, Outcome, type Profile, type Props } from './shared'
import { days } from './tres-jeitos-de-ajudar/content'
export const FamilyContext = createContext<{ profile: Profile; index: number } | null>(null)

export function useCatalog(activity: Props, profile: Profile) {
  const { child, state } = profile
  const loaded = !!state
  const key = JSON.stringify([activity.courseSlug, child?.id, child?.answers, state?.legacy])
  const [result, set] = useState<{ key: string; data?: ActivityIdeas }>()
  const [retry, again] = useState(0)
  const slug = activity.courseSlug
  const preview = activity.preview
  useEffect(() => {
    if (!loaded) return
    let active = true
    async function read() {
      try {
        const data = preview
          ? (await import('./preview-ideas.json')).default
          : (
              await apiSend<ToolState>(
                '/api/members/courses/' + encodeURIComponent(slug) + '/tools',
                'PUT',
                { action: 'ideas' },
              )
            ).ideas
        if (active) set({ key, data })
      } catch {
        if (active) set({ key })
      }
    }
    void read()
    return () => {
      active = false
    }
  }, [key, slug, preview, retry, loaded])
  return {
    data: result?.key === key ? result.data : undefined,
    failed: result?.key === key && !result.data,
    reload: () => {
      set(undefined)
      again(retry + 1)
    },
  }
}
export function Home({ activity }: { activity: Props }) {
  const context = useContext(FamilyContext)
  if (!context || context.index === 10 || (context.index !== 1 && context.index < 5)) return null
  return <Ideas key={context.profile.child?.id ?? 'guest'} activity={activity} {...context} />
}
function Ideas({ activity, profile, index }: { activity: Props; profile: Profile; index: number }) {
  const { data, failed, reload } = useCatalog(activity, profile)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<() => void>()
  const { child } = profile
  const girl = child?.answers.nome?.pronoun === 'ela'
  const of = child?.answers.nome
    ? (girl ? 'da ' : 'do ') + child.answers.nome.first
    : 'do seu filho'
  const { answers, lessonId } = activity
  const same = answers.ideaOwner === (child?.id ?? null)
  const partner = same ? Number(answers.partner) || 0 : 0
  const workshop = index === 9
  const start =
    index === 1
      ? Number(answers.lastUse) || 0
      : index === 6 && answers.genre === 5
        ? 0
        : ([0, 1, 2, 3, 4][index - 5] ?? 0)
  if (failed)
    return (
      <p role="alert">
        Não deu pra abrir a atividade agora.{' '}
        <button type="button" onClick={reload}>
          Tentar de novo
        </button>
      </p>
    )
  if (!data) return <p role="status">Buscando uma ideia…</p>
  const ids = (child?.answers.assunto ?? profile.state?.legacy ?? []).filter((t) => data.topics[t])
  if (index === 1 && ids.includes(Number(answers.topic)))
    ids.unshift(...ids.splice(ids.indexOf(Number(answers.topic)), 1))
  const ideas = ideaList(ids, start, workshop, lessonId, partner)
  const pos = same ? Number(answers.idea) || 0 : 0
  const idea = ideas[pos] ?? ideas[0]!
  const { subject, phrase, after, notice, allows, ability, help } = describe(
    data,
    idea,
    girl,
    child?.answers.idade ?? 8,
  )
  const agreed = same && answers.agreed === true
  async function change(next: number, person: number, agree = false) {
    if (busy) return
    setError(undefined)
    if (agree || agreed) {
      setBusy(true)
      try {
        await profile.send({
          action: 'takeaway',
          child: child?.id ?? null,
          idea,
          operation: agree ? 'agree' : 'cancel',
        })
      } catch {
        setError(() => () => change(next, person, agree))
        return
      } finally {
        setBusy(false)
      }
    }
    activity.onChange({
      ...answers,
      idea: next,
      ideaOwner: child?.id ?? null,
      partner: person,
      agreed: agree,
      ...(workshop ? { completed: true } : {}),
    })
  }
  const who = girl ? 'ela' : 'ele'
  return (
    <>
      {workshop && (
        <>
          {ids.length > 0 && (
            <>
              <h3>Um assunto {of}</h3>
              <div className="fa-line">
                {ids.map((id, i) => (
                  <button
                    type="button"
                    className="fa-chip fa-subject"
                    key={id}
                    aria-pressed={idea.topic === id}
                    disabled={busy}
                    onClick={() => change(i, partner)}
                  >
                    <Art id={'assuntos/' + id} size={28} />
                    {data.topics[id]?.name}
                  </button>
                ))}
              </div>
            </>
          )}
          <h3>Com quem {who} testa</h3>
          <div className="fa-line">
            {['A avó', 'Alguém de casa', girl ? 'Uma amiga' : 'Um amigo', 'Você'].map(
              (label, i) => (
                <button
                  className="fa-chip fa-partner"
                  type="button"
                  key={label}
                  disabled={busy}
                  aria-pressed={partner === i}
                  onClick={() => change(pos, i)}
                >
                  {partner === i && <Check size={18} />}
                  {label}
                </button>
              ),
            )}
          </div>
        </>
      )}
      <div className="fa-home fa-stack">
        <div className="fa-line">
          <Art id={workshop ? 'coracao' : 'lar'} />
          <div style={{ flex: '1 1 160px' }}>
            <h3>{workshop ? 'O pedido de hoje' : 'Leve pra casa'}</h3>
            {subject && (
              <p>
                {workshop ? subject : 'Com ' + subject.toLocaleLowerCase('pt-BR')}, do mapa {of}.
              </p>
            )}
          </div>
        </div>
        <div className="fa-paper fa-stack">
          <h3 data-idea="">“{phrase.replace(/\.$/, '')}”</h3>
          <div className="fa-two">
            <p>
              <b>Depois</b>
              {after}
            </p>
            <p>
              <b>Repare se</b>
              {notice}
            </p>
          </div>
          <div className="fa-line">
            <button
              disabled={busy || agreed}
              type="button"
              className="sz-btn"
              onClick={() => change(pos, partner, true)}
            >
              <Check size={18} />
              {agreed ? 'Combinado. A gente pergunta como foi.' : 'Vou tentar'}
            </button>
            {ideas.length > 1 && (
              <button
                type="button"
                className="sz-btn-outline"
                disabled={busy}
                onClick={() => change((pos + 1) % ideas.length, partner)}
              >
                <RefreshCw size={18} />
                Outra ideia
              </button>
            )}
            <Listen read={() => [phrase, after, notice].join('. ')} />
          </div>
          {error && (
            <p role="alert">
              Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
              <button type="button" onClick={error}>
                Tentar guardar
              </button>
            </p>
          )}
        </div>
      </div>
      {(workshop || !subject) && (
        <Outcome
          labels={['A tela permite', girl ? 'Ela exercita' : 'Ele exercita', 'Onde isso ajuda']}
          skill={ability + '.'}
          texts={[
            allows,
            workshop
              ? ability + '. A tela ajuda, e a ideia é ' + (girl ? 'dela.' : 'dele.')
              : ability + '. ' + practice[ability],
            help,
          ]}
        />
      )}
    </>
  )
}

export function LastIdea({ activity, profile }: { activity: Props; profile: Profile }) {
  const [reply, set] = useState<number>()
  const pending = profile.child?.takeaway ?? (!profile.child ? profile.state?.guestIdea : undefined)
  if (reply !== undefined)
    return (
      <p className="fa-info" role="status">
        {
          [
            'Que bom! Use de novo quando aparecer uma hora parecida.',
            'Acontece. Tente numa hora em que ' +
              (profile.child?.answers.nome?.pronoun === 'ela' ? 'ela' : 'ele') +
              ' já esteja te contando alguma coisa, ou leve outra ideia daqui.',
            'Tudo bem. A frase continua valendo pra outro dia.',
          ][reply]
        }
      </p>
    )
  if (!pending || pending.lessonId === activity.lessonId) return null
  const list = profile.state?.activityLessons ?? []
  const previous = list.findIndex((x) => x.id === pending.lessonId)
  const here = list.findIndex((x) => x.id === activity.lessonId)
  if (previous < 0 || here <= previous) return null
  return <Recall idea={pending} profile={profile} activity={activity} done={set} />
}
function Recall({
  idea,
  activity,
  profile,
  done,
}: {
  idea: Takeaway
  activity: Props
  profile: Profile
  done: (i: number) => void
}) {
  const { data } = useCatalog(activity, profile)
  const [busy, set] = useState(false)
  const [error, fail] = useState<number>()
  const child = profile.child
  if (!data || (idea.topic !== null && !data.topics[idea.topic])) return null
  const girl = child?.answers.nome?.pronoun === 'ela'
  async function reply(i: number) {
    if (busy) return
    set(true)
    try {
      await profile.send({ action: 'takeaway', operation: 'reply', child: child?.id ?? null, idea })
      done(i)
    } catch {
      fail(i)
    } finally {
      set(false)
    }
  }
  return (
    <div className="fa-home fa-stack">
      <h3>Da última vez, você ia tentar</h3>
      <p>
        {idea.fixed === 'days'
          ? days[idea.variant]?.phrase
          : idea.fixed === 'memory'
            ? memory[idea.variant]?.[0]
            : idea.fixed === 'unknown'
              ? '“Do que você queria me mostrar outro dia?”'
              : '“' + describe(data, idea, girl, child?.answers.idade ?? 8).phrase + '”'}
      </p>
      <div className="fa-line">
        {['Deu certo', girl ? 'Ela não quis' : 'Ele não quis', 'Não deu tempo'].map((text, i) => (
          <button type="button" disabled={busy} key={text} onClick={() => reply(i)}>
            {text}
          </button>
        ))}
      </div>
      {error !== undefined && (
        <button type="button" onClick={() => reply(error)}>
          Tentar guardar
        </button>
      )}
    </div>
  )
}

export function useAgreement(
  profile: Profile,
  activity: Props,
  fixed: NonNullable<Takeaway['fixed']>,
) {
  const [retry, fail] = useState<() => void>()
  const [pending, set] = useState(false)
  async function remember(variant: number, agree: boolean, after: () => void) {
    if (pending) return
    set(true)
    fail(undefined)
    try {
      await profile.send({
        action: 'takeaway',
        operation: agree ? 'agree' : 'cancel',
        child: profile.child?.id ?? null,
        idea: {
          fixed,
          variant,
          lessonId: activity.lessonId,
          topic: null,
          use: 1,
          partner: 0,
          workshop: false,
        },
      })
      after()
    } catch {
      fail(() => () => remember(variant, agree, after))
    } finally {
      set(false)
    }
  }
  return {
    pending,
    remember,
    notice: retry ? (
      <p role="alert">
        Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
        <button type="button" onClick={retry}>
          Tentar guardar
        </button>
      </p>
    ) : null,
  }
}
