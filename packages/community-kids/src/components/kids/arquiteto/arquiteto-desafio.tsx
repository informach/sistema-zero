import type { LearnerChallengeItemView } from '@sistemazero/core/band-tracks'
import { ArrowLeft, Play, Trophy } from 'lucide-react'
import Link from 'next/link'
import { itemHref, itemStatus } from '@/lib/band-tracks'
import { FROM_CHALLENGES } from '@/lib/course-return'

const COMO_FUNCIONA = [
  'Leia o desafio e escreva o critério de pronto antes de começar.',
  'Planeje no Pensa: as partes, os eventos e o que muda entre eles.',
  'Monte no Estúdio e teste os casos normais, os limites e os inesperados.',
  'Entregue com o que decidiu e o que ainda não funciona.',
]

function temas(item: LearnerChallengeItemView): string[] {
  return (item.pedagogicalClassifications ?? []).map((c) => c.topic).slice(0, 2)
}

/**
 * O Desafio no Arquiteto (proposta visual de 11/12/2026, prancha P4c): o desafio em destaque com os
 * temas, "Aceitar o desafio" e, ao lado, as "Situações e mudanças" que a autora escreveu no curso;
 * "Como funciona" em quatro passos e os outros desafios em lista.
 */
export function ArquitetoDesafio({
  voltar,
  destaque,
  situacoes,
  outros,
}: {
  voltar: { href: string; label: string }
  destaque: LearnerChallengeItemView
  /** As linhas do curso (`situations`); vazio esconde o quadro. */
  situacoes: readonly string[]
  outros: readonly LearnerChallengeItemView[]
}) {
  const href = itemHref(destaque, FROM_CHALLENGES)
  const status = itemStatus(destaque)
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={voltar.href}
        prefetch={false}
        className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
      >
        <ArrowLeft className="size-5" aria-hidden />
        {voltar.label}
      </Link>
      <section className="aq-carta flex flex-col overflow-hidden lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
          <span className="aq-rotulo text-[#c8246f]">Para quem quer ir além</span>
          <h1 className="sz-display text-[2.125rem] leading-tight">{destaque.title}</h1>
          {destaque.subtitle ? (
            <p className="font-bold text-(--sz-ink-muted)">{destaque.subtitle}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {temas(destaque).map((tema) => (
              <span key={tema} className="aq-etq">
                {tema}
              </span>
            ))}
            <span className="aq-etq">XP em dobro</span>
            <span className="aq-etq">Opcional</span>
          </div>
          {href ? (
            <Link href={href} prefetch={false} className="aq-botao mt-1 w-fit">
              <Play className="size-5" fill="currentColor" aria-hidden />
              {status.action === 'Começar' ? 'Aceitar o desafio' : status.action}
            </Link>
          ) : null}
        </div>
        {situacoes.length ? (
          <div className="flex flex-col gap-2.5 bg-(--chao-alt) p-5 lg:w-[20rem]">
            <h2 className="font-black">Situações e mudanças</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {situacoes.map((linha) => (
                <li
                  key={linha}
                  className="rounded-xl bg-(--card) px-3 py-2.5 font-extrabold text-sm shadow-[inset_0_0_0_2px_var(--pen-linha)]"
                >
                  {linha}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
      <section aria-labelledby="aq-como-funciona" className="aq-carta flex flex-col gap-3 p-5">
        <h2 id="aq-como-funciona" className="sz-display text-[1.3125rem]">
          Como funciona
        </h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {COMO_FUNCIONA.map((passo, index) => (
            <li key={passo} className="flex items-start gap-3 font-bold">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-(--sz-over-action) font-black text-(--sz-action)"
              >
                {index + 1}
              </span>
              <span className="pt-1">{passo}</span>
            </li>
          ))}
        </ol>
        <p className="font-bold text-(--sz-ink-muted) text-sm">
          Você escolhe se quer fazer, pode parar no meio e o que fizer aqui não se perde: na próxima
          faixa estes desafios já aparecem prontos na sua trilha.
        </p>
      </section>
      {outros.length ? (
        <section aria-labelledby="aq-outros" className="aq-carta flex flex-col gap-2.5 p-5">
          <h2 id="aq-outros" className="sz-display text-[1.3125rem]">
            Outros desafios
          </h2>
          {outros.map((item) => {
            const link = itemHref(item, FROM_CHALLENGES)
            const corpo = (
              <>
                <Trophy className="size-5 shrink-0 text-[#b98100]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <b className="block font-extrabold">{item.title}</b>
                  {item.subtitle ? (
                    <span className="font-bold text-(--sz-ink-muted) text-sm">{item.subtitle}</span>
                  ) : null}
                </span>
                {temas(item)[0] ? <span className="aq-etq shrink-0">{temas(item)[0]}</span> : null}
              </>
            )
            return link ? (
              <Link
                key={`${item.kind}:${item.id}`}
                href={link}
                prefetch={false}
                className="aq-lin shadow-[inset_0_0_0_2px_var(--pen-linha)]"
              >
                {corpo}
              </Link>
            ) : (
              <div key={`${item.kind}:${item.id}`} className="aq-lin">
                {corpo}
              </div>
            )
          })}
        </section>
      ) : null}
    </div>
  )
}
