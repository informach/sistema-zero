'use client'

import { Linha, Lista, TituloDaParte } from '@sistemazero/member-shell/components/kids'
import { Layers } from 'lucide-react'
import type { ReactNode } from 'react'

/** Minhas criações do Visionário em diante: uma parte por ferramenta, lida depois do resto da página. */
export function SecaoPorFerramenta({ vazia, children }: { vazia: boolean; children: ReactNode }) {
  return (
    <section
      id="acervo"
      aria-labelledby="minhas-criacoes"
      className="flex scroll-mt-6 flex-col gap-[calc(var(--fx-vao)*0.7)]"
    >
      <TituloDaParte id="minhas-criacoes" ouvir={null}>
        Minhas criações
      </TituloDaParte>
      {vazia ? (
        <Lista>
          <Linha
            icone={Layers}
            cor="cinza"
            nome="Suas criações aparecem aqui, separadas por ferramenta."
          />
        </Lista>
      ) : (
        <>
          <p className="kz-apoio">
            Criações guardadas na conta e seus planos. O que ainda está só neste aparelho fica na
            galeria de cada ferramenta.
          </p>
          {children}
        </>
      )}
    </section>
  )
}
