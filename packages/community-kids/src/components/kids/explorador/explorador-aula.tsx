'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { PassoDoProjeto, QuadroDaAula } from '../aula/quadro'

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
    <QuadroDaAula
      titulo="Seu plano"
      ouvir={
        <ZappyOuvirButton textos={passos.map((passo, index) => `${index + 1}. ${passo.texto}`)} />
      }
    >
      <ol className="grid gap-[.5em]">
        {passos.map((passo, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a autoria pode repetir o mesmo texto.
          <PassoDoProjeto key={index} numero={index + 1} estado={passo.estado}>
            {passo.texto}
          </PassoDoProjeto>
        ))}
      </ol>
    </QuadroDaAula>
  )
}
