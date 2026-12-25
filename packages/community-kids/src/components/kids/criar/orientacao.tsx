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
    <Cartao
      como="section"
      aria-labelledby="orientacao"
      className="grid grid-cols-[auto_1fr] items-center gap-x-(--fx-vao) gap-y-3 lg:grid-cols-[auto_1fr_auto]"
    >
      <Figura className="max-sm:[--kz-vezes:0.7] sm:row-span-2">
        <Zappy pose="speaking" />
      </Figura>
      <TituloDaParte id="orientacao" ouvir={[title, ...steps]}>
        {title}
      </TituloDaParte>
      <ol className="m-0 grid list-none gap-[calc(var(--fx-vao)*0.6)] p-0 max-sm:col-span-2 lg:col-span-2 lg:col-start-2 lg:grid-cols-3">
        {steps.map((passo, i) => (
          <li key={passo} className="flex items-start gap-2.5">
            <b
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-(--kz-acao-suave) text-(--sz-action)"
            >
              {i + 1}
            </b>
            <span>{passo}</span>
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
          className="justify-self-start max-sm:col-span-2 sm:max-lg:col-start-2 lg:col-start-3 lg:row-start-1"
        >
          Ver exemplos e pedir ajuda
        </Botao>
      )}
    </Cartao>
  )
}
