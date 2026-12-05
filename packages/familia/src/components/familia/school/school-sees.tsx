import { Check, X } from 'lucide-react'

/**
 * O que a escola vê e o que não vê (lote F, F3 e F5), com o nome do filho. O texto é o do canvas e
 * é o que o sistema faz: a escola lê só a atividade dela, os recados da atividade e o cadastro que
 * ela mesma fez. O "Feita antes" (as aulas da Jornada feitas em casa) só com a família deixando.
 */
export function SchoolSeesCards({ name }: { name: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="escola-ve" className="sz-card flex flex-col gap-3 p-5 sm:p-6">
        <h2 id="escola-ve" className="sz-h3">
          A escola vê
        </h2>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[0.9375rem]">
          {[
            `O que ${name} faz nas atividades da escola, na escola ou em casa`,
            `Os recados entre ${name} e a professora`,
            'O cadastro que a escola fez: nome, turma, nascimento e o seu e-mail',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <Check className="mt-0.5 size-5 shrink-0 text-(--pen-ok-texto)" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="escola-nao-ve" className="sz-card flex flex-col gap-3 p-5 sm:p-6">
        <h2 id="escola-nao-ve" className="sz-h3">
          A escola não vê
        </h2>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[0.9375rem]">
          {[
            `O que ${name} faz em casa por conta própria`,
            'Suas perguntas, conversas e cursos',
            'Limites e aparelhos de casa, e as suas compras',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <X className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/** A versão curta, na coluna da aba Escola (F5). */
export function SchoolSeesNote({ name }: { name: string }) {
  return (
    <section aria-labelledby="escola-ve-curto" className="sz-card flex flex-col gap-2 p-5">
      <h3 id="escola-ve-curto" className="font-extrabold">
        A escola vê
      </h3>
      <p className="text-muted-foreground text-sm">
        As atividades da escola, os recados com a professora e o cadastro que ela fez.
      </p>
      <h3 className="mt-2 font-extrabold">A escola não vê</h3>
      <p className="text-muted-foreground text-sm">
        O que {name} faz em casa por conta própria, suas perguntas e cursos, limites, aparelhos e
        compras.
      </p>
    </section>
  )
}
