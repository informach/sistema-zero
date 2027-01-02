import { ArrowRight, LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'
import './course-tools.css'
export function ToolArt({ art }: { art: string }) {
  return (
    <span className="sz-tool-art">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        aria-hidden="true"
        stroke="#142d53"
        strokeWidth="1.4"
        strokeLinejoin="round"
      >
        {art === 'diario' || art === 'agoradepois' || art === 'hora' ? (
          <g
            transform="translate(0 3) scale(.333)"
            strokeWidth="3.4"
            fill="none"
            strokeLinecap="round"
          >
            {art === 'diario' ? (
              <>
                <path d="M22 8h60c5 0 8 3 8 8v56c0 5-3 8-8 8H22z" fill="#5B9BFF" />
                <path d="M22 8v72M14 22h14M14 38h14M14 54h14M14 68h14" />
                <path d="M40 20h38v20H40z" fill="#fff" />
                <path d="M42 54l8 8 22-16" stroke="#fff" strokeWidth="6" />
              </>
            ) : art === 'agoradepois' ? (
              <>
                <path d="M6 16h40v56H6z" fill="#FFD25A" />
                <path d="M62 16h40v56H62z" fill="#DDF3FF" />
                <path d="M6 46h40v26H6z" fill="#FF9F43" />
                <circle cx="82" cy="44" r="10" fill="#5B9BFF" />
                <path d="M49 44h10M55 39l5 5-5 5" />
              </>
            ) : (
              <>
                <path
                  d="M54 80C24 62 8 46 8 29 8 14 20 6 32 8c10 1 18 8 22 16 4-8 12-15 22-16 12-2 24 6 24 21 0 17-16 33-46 51z"
                  fill="#F76B61"
                />
                <path d="M34 42h12l6-12 8 24 6-12h10" stroke="#fff" strokeWidth="5.5" />
              </>
            )}
          </g>
        ) : art === 'fala' ? (
          <g
            transform="translate(0 3) scale(.333)"
            stroke="#142d53"
            strokeWidth="3.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              fill="#4279f5"
              d="M8 26Q8 12 23 12h34q13 0 13 13v13q0 14-13 14H33L18 64V52Q8 52 8 41Z"
            />
            <path stroke="white" d="M22 27h32M22 36h15" />
            <path
              fill="#ffd15d"
              d="M45 46q0-10 10-10h34q11 0 11 11v12q0 9-10 9v11L74 68H56q-11 0-11-11z"
            />
            <path d="M59 52h2m10 0h2m10 0h2" strokeWidth="5" />
          </g>
        ) : art === 'jogo' ? (
          <>
            <path fill="#72daca" d="M2 5h12a4 4 0 1 0 8 0h12v26H2Z" />
            <path fill="#b5a9ff" d="M2 18h12a4 4 0 1 0 8 0h12v13H2Z" />
            <path fill="none" d="M18 11v5m0 8v7" />
          </>
        ) : art === 'lupa' ? (
          <>
            <circle cx="14" cy="14" r="11" fill="#8ae3ed" />
            <path d="m22 22 10 9" strokeWidth="6" strokeLinecap="round" />
            <path d="M8 13q1-6 7-6" fill="none" stroke="white" strokeWidth="2" />
          </>
        ) : art === 'plano' ? (
          <>
            <path fill="white" d="M5 2h19l7 8v24H5Z" />
            <path fill="none" d="M24 2v8h7M10 15h16M10 20h16M10 25h11" />
          </>
        ) : (
          <path fill="#b5a9ff" d="M4 27 24 7l5 5L9 32ZM5 5v8M1 9h8m20 10v8m-4-4h8" />
        )}
      </svg>
    </span>
  )
}
interface Gate {
  open: boolean
  number?: number
  remaining?: number
  lessonTitle?: string
  nextId?: string
  sequential?: boolean
  started?: boolean
}
export function LockedArt({ art }: { art: string }) {
  return (
    <span className="sz-locked-art" aria-hidden="true">
      <ToolArt art={art} />
      <span>
        <LockKeyhole size={15} />
      </span>
    </span>
  )
}
export function continueText(g: Gate) {
  return g.sequential
    ? g.started
      ? 'Continuar o curso'
      : 'Começar a aula 1'
    : 'Ir para a aula ' + g.number
}
function intro(total: number, count: number) {
  const words = ['', 'Uma', 'Duas', 'Três', 'Quatro']
  if (!count)
    return total === 1
      ? 'É um bônus do curso. Você libera conforme conclui as aulas.'
      : 'São um bônus do curso. Você libera cada uma conforme conclui as aulas.'
  if (count === total)
    return total === 1
      ? 'Pra abrir quando quiser. Ela já sabe o que você contou nas aulas.'
      : (words[count] ?? count) +
          ' ferramentas pra abrir quando quiser. Elas já sabem o que você contou nas aulas.'
  return (
    (count === 1 ? 'Uma já abriu. ' : (words[count] ?? count) + ' já abriram. ') +
    (total - count === 1 ? 'A outra' : 'As outras') +
    ' você libera conforme conclui as aulas.'
  )
}
interface Card {
  gate?: Gate
  title: string
  description: string
  art: string
  duration: string
  slug: string
}
export function ToolCards({
  title,
  child,
  selector,
  items,
  base,
}: {
  title: string
  child?: { first: string; pronoun: 'ele' | 'ela' }
  selector?: ReactNode
  items: Card[]
  base?: string
}) {
  if (!items.length) return null
  const closed = items
    .filter((t) => t.gate?.open === false)
    .sort((a, b) => (a.gate?.number ?? Infinity) - (b.gate?.number ?? Infinity))
  const girl = child?.pronoun === 'ela'
  const named = child
    ? title
        .replace(/(do|da) (seu filho|sua filha)/gi, () => (girl ? 'da ' : 'do ') + child.first)
        .replace(/seu filho|sua filha/gi, () => (girl ? 'a ' : 'o ') + child.first)
    : title
  return (
    <section className="sz-tool-panel sz-card" aria-label={named}>
      <header>
        <div>
          <h2>{named}</h2>
          <p>{intro(items.length, items.length - closed.length)}</p>
        </div>
        {selector}
      </header>
      <div className="sz-tool-cards">
        {items.map((t) =>
          t.gate && !t.gate.open ? (
            <article
              key={t.slug}
              className="sz-locked-card"
              aria-label={
                t.title +
                ', fechada. Abre ao concluir a aula ' +
                t.gate.number +
                ' · ' +
                t.gate.lessonTitle
              }
            >
              <h3>
                <LockedArt art={t.art} />
                {t.title}
              </h3>
              <p>
                {girl
                  ? t.description.replace('seu filho', 'sua filha').replace('que ele', 'que ela')
                  : t.description}
              </p>
              <div className="sz-tool-condition">
                <p>
                  <strong title={t.gate.lessonTitle}>
                    Abre quando você concluir a aula {t.gate.number}.
                  </strong>
                  {closed[0] === t && t.gate.remaining !== undefined && (
                    <span className="sz-tool-remaining">
                      {t.gate.remaining === 1
                        ? 'Falta 1 aula.'
                        : 'Faltam ' + t.gate.remaining + ' aulas.'}
                    </span>
                  )}
                </p>
                {closed[0] === t && (
                  <footer>
                    {base && t.gate.nextId ? (
                      <a
                        className="sz-btn sz-btn-outline"
                        href={
                          base.replace(/\/ferramentas$/, '') +
                          '/aulas/' +
                          encodeURIComponent(t.gate.nextId)
                        }
                      >
                        {continueText(t.gate)} <ArrowRight size={18} />
                      </a>
                    ) : (
                      <span>
                        {continueText(t.gate)} <ArrowRight size={18} />
                      </span>
                    )}
                  </footer>
                )}
              </div>
            </article>
          ) : (
            <article key={t.slug}>
              <h3>
                <ToolArt art={t.art} />
                {t.title}
              </h3>
              <p>
                {girl
                  ? t.description.replace('seu filho', 'sua filha').replace('que ele', 'que ela')
                  : t.description}
              </p>
              <footer>
                {base ? (
                  <a
                    className="sz-btn sz-btn-outline"
                    href={base + '/' + t.slug}
                    aria-label={'Abrir ' + t.title}
                  >
                    Abrir <ArrowRight size={19} />
                  </a>
                ) : (
                  <span>
                    Abrir <ArrowRight size={19} />
                  </span>
                )}
                {t.duration && <small>{t.duration}</small>}
              </footer>
            </article>
          ),
        )}
      </div>
    </section>
  )
}
