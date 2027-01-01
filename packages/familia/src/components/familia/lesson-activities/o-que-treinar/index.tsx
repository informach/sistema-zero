import { Check } from 'lucide-react'
import { useState } from 'react'
import { activityPage, childInfo } from '../flow'
import { feminine } from '../language'
import { icons } from '../o-que-entrou-em-acao/summary'
import { Art, Outcome, type Profile, type Props, Reveal } from '../shared'
import { situations } from './content'
export function selectedSkills(ids: number[]) {
  return [...new Set(ids.flatMap((i) => situations[i]?.skill ?? []))]
}
function Choose({ activity, profile }: { activity: Props; profile: Profile }) {
  const { answers, onChange } = activity
  const { child } = profile
  const { girl, who } = childInfo(profile)
  const [limit, warn] = useState(false)
  const [failed, fail] = useState(false)
  const [pending, set] = useState<number[]>()
  const [busy, wait] = useState(false)
  const stored = answers['p' + (child?.id ?? 'guest')]
  const ids =
    pending ??
    (stored && typeof stored === 'object' && !Array.isArray(stored)
      ? Object.values(stored)
      : (child?.answers.exercitar
          ?.map((k) => situations.findIndex((x) => x.skill === k))
          .slice(0, 2) ?? []))
  const rows = ids.flatMap((i) => situations[i] ?? [])
  const gender = (text: string) => (girl ? feminine(text) : text)
  async function save(next: number[]) {
    if (busy) return
    warn(next.length > 2)
    if (next.length > 2) return
    fail(false)
    set(next)
    const nextState = {
      ...answers,
      selection: next.map(String),
      ['p' + (child?.id ?? 'guest')]: Object.fromEntries(next.map((n, i) => ['v' + i, n])),
      completed: next.length > 0,
    }
    if (child) {
      wait(true)
      try {
        await profile.send({
          action: 'activity',
          lessonId: activity.lessonId,
          blockId: activity.blockId,
          child: child.id,
          data: { exercitar: selectedSkills(next) },
        })
      } catch {
        fail(true)
        return
      } finally {
        wait(false)
      }
    }
    onChange(nextState)
  }
  return (
    <>
      <div className="fa-list fa-methods">
        {situations.map(({ label }, i) => (
          <button
            type="button"
            aria-pressed={ids.includes(i)}
            key={label}
            onClick={() => save(ids.includes(i) ? ids.filter((n) => n !== i) : [...ids, i])}
          >
            <Art id={icons[i] ?? 'busca'} />
            <span>
              <b>{gender(label)}</b>
            </span>
            {ids.includes(i) && <Check size={19} />}
          </button>
        ))}
      </div>
      {limit && <p role="status">Você já marcou duas. Tire uma pra trocar.</p>}
      {failed && (
        <p role="alert">
          Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
          <button type="button" onClick={() => save(ids)}>
            Tentar guardar
          </button>
        </p>
      )}
      {rows.length > 0 && (
        <Reveal>
          <div>
            <b>Vai pro seu plano</b>
            <h3>
              {[...new Set(rows.map((r) => r.name))]
                .map((s, i) => (i ? s.toLowerCase() : s))
                .join(' e ')}
            </h3>
            <p>
              {rows
                .map((r) =>
                  gender(r.desc).replace('{nome}', who.charAt(0).toUpperCase() + who.slice(1)),
                )
                .join(' ')}
            </p>
          </div>
          <Outcome
            labels={['A tela permite', girl ? 'Ela exercita' : 'Ele exercita', 'Onde isso ajuda']}
            texts={[0, 1, 2].map((i) => rows.map((r) => gender(r.texts[i] ?? '')).join(' '))}
          />
        </Reveal>
      )}
    </>
  )
}
export default function Training(activity: Props) {
  return activityPage(activity, 3, 'chave', (profile) => (
    <Choose key={profile.child?.id ?? 'guest'} activity={activity} profile={profile} />
  ))
}
