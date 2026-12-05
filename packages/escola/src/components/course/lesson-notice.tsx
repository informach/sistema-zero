import { EscolaIcon } from '../escola-icon'

/**
 * O recado no lugar da aula (A4): aula travada pela anterior, curso que a Jornada ainda não abriu,
 * aula que a conta não abre agora ou leitura que falhou. Na página da aula vale o tema das aulas
 * (`sz-lesson-ui`), então o recado usa as utilitárias e o botão `sz-btn` desse tema, como o
 * `LockedNotice` do Família. Estado sempre em texto.
 */
export function LessonNotice({
  kicker,
  title,
  message,
  href,
  cta,
  tone = 'lock',
}: {
  kicker: string
  title: string
  message: string
  href: string
  cta: string
  tone?: 'lock' | 'alert'
}) {
  return (
    <section
      role={tone === 'alert' ? 'alert' : 'status'}
      className="mx-auto my-10 flex w-full max-w-xl flex-col items-start gap-4 rounded-3xl border border-border bg-card p-7 md:p-9"
    >
      {tone === 'lock' ? (
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-2xl bg-muted text-foreground"
        >
          <EscolaIcon name="cadeado" className="size-7" />
        </span>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <span className="font-bold text-muted-foreground text-sm uppercase tracking-wide">
          {kicker}
        </span>
        <h1 className="font-extrabold text-2xl">{title}</h1>
        <p className="m-0 text-muted-foreground">{message}</p>
      </div>
      <a href={href} className="sz-btn">
        {cta} <EscolaIcon name="seta" className="size-5" />
      </a>
    </section>
  )
}
