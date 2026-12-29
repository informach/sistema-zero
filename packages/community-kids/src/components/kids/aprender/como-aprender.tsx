import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { VerMais } from '@sistemazero/member-shell/components/kids'
import { ChevronDown } from 'lucide-react'
import Link from 'next/link'

/** Os três passos que valem para qualquer projeto da faixa. */
export function TresPassos({ faixa }: { faixa: AgeBand | null }) {
  return (
    <ol className="kz-passos-aprender m-0 grid list-none p-0 md:grid-cols-3">
      {kidsLearningGuidance(faixa).steps.map((passo, i) => (
        <li key={passo} className="flex items-start">
          <b
            aria-hidden
            className="grid shrink-0 place-items-center rounded-full bg-(--kz-acao-suave) text-(--sz-action)"
          >
            {i + 1}
          </b>
          <span>{passo}</span>
        </li>
      ))}
    </ol>
  )
}

/**
 * Como aprender na faixa, num cartão que recolhe: no Aprender do Arquiteto em diante e no curso. O
 * título é o conselho; os passos vêm embaixo, com o caminho para os exemplos.
 */
export function ComoAprender({
  faixa,
  aberto = true,
}: {
  faixa: AgeBand | null
  aberto?: boolean
}) {
  return (
    <details open={aberto} className="kz-carta kz-carta--cheia kz-como-aprender group">
      <summary className="flex cursor-pointer list-none flex-wrap items-center [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="kz-apoio">Como aprender</span>
          <b className="kz-nome block">{kidsLearningGuidance(faixa).title}</b>
        </span>
        <span className="kz-botao kz-botao--branco">
          <span className="group-open:hidden">Mostrar</span>
          <span className="hidden group-open:inline">Recolher</span>
          <ChevronDown
            aria-hidden
            strokeWidth={2.6}
            className="transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </span>
      </summary>
      <div className="mt-[calc(var(--fx-vao)*0.6)] flex flex-col items-start gap-[calc(var(--fx-vao)*0.6)]">
        <TresPassos faixa={faixa} />
        <VerMais noCartao como={Link} href="/como-fazer" prefetch={false}>
          Ver exemplos e pedir ajuda
        </VerMais>
      </div>
    </details>
  )
}
