import { ArrowRight } from 'lucide-react'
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
        {art === 'jogo' ? (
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
interface Card {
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
          <p>
            {items.length === 1
              ? 'Pra abrir quando quiser. Ela já sabe o que você contou nas aulas.'
              : (['', '', 'Duas', 'Três', 'Quatro'][items.length] ?? items.length) +
                ' ferramentas pra abrir quando quiser. Elas já sabem o que você contou nas aulas.'}
          </p>
        </div>
        {selector}
      </header>
      <div className="sz-tool-cards">
        {items.map((t) => (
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
              <small>{t.duration}</small>
            </footer>
          </article>
        ))}
      </div>
    </section>
  )
}
