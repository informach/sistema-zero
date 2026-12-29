import { LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'

/** O quadro "O que continua só seu" (a privacidade entre os adultos da casa), na entrada e no aceite. */
export function OQueContinuaSoSeu({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="convite-so-seu"
      className="flex flex-col gap-2 rounded-[20px] bg-(--parte-conta-suave) p-6"
    >
      <div className="flex items-center gap-2 text-(--parte-conta)">
        <LockKeyhole aria-hidden="true" className="size-5" />
        <h2 id="convite-so-seu" className="sz-h4 text-(--parte-conta)">
          O que continua só seu
        </h2>
      </div>
      <p className="m-0 text-xs">{children}</p>
    </section>
  )
}
