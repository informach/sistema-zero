import { type EnrollmentFollowUpView, familyPlanTexts } from '@sistemazero/core/institutions'
import { HeartHandshake } from 'lucide-react'
import Link from 'next/link'
import { enrollmentHref } from '@/lib/codigo-inscricao'

/**
 * O plano combinado na aba Progresso da página do filho (29/11/2026, Famílias e Escolas, lote 19;
 * `Tela-Filho.txt`, textos da 12.3): a instituição, com quem foi combinado, o objetivo, o andamento
 * e "O que a clínica vê" (a B10). Sem plano, a frase de quem ainda vai combinar. Um bloco por
 * acompanhamento lido; a leitura que falha nem chega aqui (o bloco some).
 */
export function ChildPlanBlock({ view }: { view: EnrollmentFollowUpView }) {
  const texts = familyPlanTexts(view)
  const headingId = `plano-${view.enrollmentId}`
  return (
    <section aria-labelledby={headingId} className="kids-carta flex flex-col gap-3 p-6">
      <p className="m-0 flex items-center gap-2 font-bold text-muted-foreground text-sm">
        <HeartHandshake className="size-4 text-primary" aria-hidden="true" />
        {texts.institution}
      </p>
      <h2 id={headingId} className="sz-display text-xl">
        {texts.heading}
      </h2>
      {texts.empty ? (
        <p className="m-0 text-muted-foreground text-sm">{texts.empty}</p>
      ) : (
        <>
          {texts.objective ? <p className="m-0 font-semibold">{texts.objective}</p> : null}
          {texts.progress ? (
            <p className="m-0 text-sm">
              <strong>{texts.progress}</strong>
            </p>
          ) : null}
          {texts.lessons ? (
            <p className="m-0 text-muted-foreground text-sm">{texts.lessons}</p>
          ) : null}
        </>
      )}
      <Link
        href={enrollmentHref(view.enrollmentId)}
        className="inline-flex min-h-11 w-fit items-center font-bold text-primary text-sm underline underline-offset-4"
      >
        {texts.seeLink}
      </Link>
    </section>
  )
}
