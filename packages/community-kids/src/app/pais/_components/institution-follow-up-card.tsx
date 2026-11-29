import { FOLLOW_UP_TEXTS } from '@sistemazero/core/institutions'
import Link from 'next/link'
import type { FollowUpCard } from '@/lib/codigo-inscricao'

/**
 * "Quem acompanha" no Início dos pais (29/11/2026, Famílias e Escolas, lote 19; `Tela-Pais.txt`,
 * textos da 12.3): um cartão por inscrição confirmada de clínica ou projeto, com quem atende, o
 * que a pessoa vê, o link para a B10 e o atalho para encerrar. Os cartões vêm prontos de
 * `followUpCards` (sem chamada nova); sem nenhum, a seção some.
 */
export function InstitutionFollowUpSection({ cards }: { cards: readonly FollowUpCard[] }) {
  if (!cards.length) return null
  return (
    <section aria-labelledby="quem-acompanha" className="flex flex-col gap-4">
      <h2 id="quem-acompanha" className="sz-display text-[1.375rem]">
        {FOLLOW_UP_TEXTS.cardTitle}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {cards.map((card) => (
          <li key={card.id} className="kids-carta flex flex-col gap-3 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="kids-marca flex size-10 shrink-0 items-center justify-center rounded-full font-extrabold text-sm"
              >
                {card.initials}
              </span>
              <p className="m-0 flex min-w-0 flex-col">
                <strong className="font-extrabold">{card.title}</strong>
                <span className="text-muted-foreground text-sm">{card.subtitle}</span>
              </p>
            </div>
            <p className="m-0 text-sm">{card.text}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link
                href={card.href}
                className="inline-flex min-h-11 items-center font-bold text-primary text-sm underline underline-offset-4"
              >
                {card.seeLink}
              </Link>
              <Link
                href={card.endHref}
                className="inline-flex min-h-11 items-center font-bold text-sm underline underline-offset-4"
              >
                {FOLLOW_UP_TEXTS.end}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
