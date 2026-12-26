'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Check } from 'lucide-react'

export interface PassoDoPlano {
  texto: string
  estado: 'feito' | 'agora' | 'depois'
}

/**
 * O plano da parte (os objetivos obrigatórios), sempre à vista e marcando o que já foi feito. O
 * guia: "Use uma lista visual que permaneça acessível; deixe que marque as etapas concluídas."
 */
export function planoDaParte({
  objetivos,
  guardados,
  resposta,
}: {
  objetivos: readonly { id: string; label: string; optional?: boolean }[]
  /** O resultado guardado da última verificação desta revisão (por id). */
  guardados: SectionProgressView['sections'][number]['objectives']
  /** A verificação feita agora nesta tela (por rótulo, como vem no resultado). */
  resposta: ProjectCheckOutcome | null
}): PassoDoPlano[] {
  const feitos = new Set<string>()
  for (const resultado of guardados ?? []) if (resultado.passed) feitos.add(resultado.id)
  const feitosAgora = new Set(
    (resposta?.objectives ?? []).filter((o) => o.passed).map((o) => o.label),
  )
  let agora = false
  return objetivos
    .filter((objetivo) => !objetivo.optional)
    .map((objetivo) => {
      if (feitos.has(objetivo.id) || feitosAgora.has(objetivo.label))
        return { texto: objetivo.label, estado: 'feito' as const }
      if (!agora) {
        agora = true
        return { texto: objetivo.label, estado: 'agora' as const }
      }
      return { texto: objetivo.label, estado: 'depois' as const }
    })
}

export function ExploradorPlano({ passos }: { passos: readonly PassoDoPlano[] }) {
  if (!passos.length) return null
  return (
    <section
      aria-label="Seu plano"
      className="fx-carta-plana mx-auto flex w-full max-w-[1100px] flex-col gap-3 p-4 md:p-5"
    >
      <div className="flex items-center gap-3">
        <h2 className="font-black text-(--sz-ink-muted) text-sm uppercase tracking-[0.08em]">
          Seu plano
        </h2>
        <ZappyOuvirButton textos={passos.map((passo, index) => `${index + 1}. ${passo.texto}`)} />
      </div>
      <ol className="m-0 grid list-none gap-2 p-0 md:grid-cols-2 xl:grid-cols-3">
        {passos.map((passo, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos objetivos é a da autoria
            key={index}
            className="fx-passo"
            data-estado={passo.estado}
            aria-current={passo.estado === 'agora' ? 'step' : undefined}
          >
            <span className="fx-passo-bola" aria-hidden>
              {passo.estado === 'feito' ? <Check className="size-5" strokeWidth={3} /> : index + 1}
            </span>
            <span className="text-base leading-snug">
              {passo.texto}
              {passo.estado === 'feito' ? <span className="sr-only"> (feito)</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
