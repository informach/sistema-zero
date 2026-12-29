'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import {
  Botao,
  Cartao,
  Figura,
  TituloDaParte,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { CircleHelp } from 'lucide-react'
import Link from 'next/link'

/** Do Arquiteto em diante: os três passos que guiam um projeto, contados pelo Zappy. */
export function Orientacao({ faixa }: { faixa: AgeBand | null }) {
  const { title, steps } = kidsLearningGuidance(faixa)
  return (
    <Cartao como="section" aria-labelledby="orientacao" solto className="kz-orientacao">
      <Figura className="[--kz-vezes:0.8] sm:row-span-2 sm:[--kz-vezes:1.15]">
        <Zappy pose="speaking" />
      </Figura>
      <TituloDaParte id="orientacao" ouvir={[title, ...steps]}>
        {title}
      </TituloDaParte>
      <ol className="m-0 grid list-none gap-[calc(var(--fx-vao)*0.6)] p-0 col-span-full sm:col-start-2 lg:grid-cols-3">
        {steps.map((passo, i) => (
          <li key={passo} className="flex items-start gap-[0.6em]">
            <b
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-(--kz-acao-suave) text-(--sz-action)"
            >
              {i + 1}
            </b>
            <span>
              {passo}
              {faixa === 'realizador' && i === steps.length - 1
                ? ' Os exemplos e o apoio continuam disponíveis.'
                : null}
            </span>
          </li>
        ))}
      </ol>
      {faixa === 'arquiteto' ? null : (
        <Botao
          como={Link}
          papel="outro"
          icone={CircleHelp}
          href="/como-fazer"
          prefetch={false}
          className="justify-self-start max-sm:col-span-full sm:col-start-3 sm:row-start-1"
        >
          Ver exemplos e pedir ajuda
        </Botao>
      )}
    </Cartao>
  )
}
