'use client'

import { faixaWorkSummary } from '@sistemazero/core/creations/faixa-work-summary'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { useMemo } from 'react'

const FAIXA_NOME = { arquiteto: 'Arquiteto', visionario: 'Visionário' } as const

/**
 * O trabalho da faixa (Arquiteto e Visionário) na entrega do Pinta e do Molda, só para ler (plano
 * "Pinta e Molda do Visionário", seção 6, 18/12/2026): a Proposta, os critérios, os testes com
 * pessoas, as decisões, os créditos com a licença, os limites e os marcos, montados pelo
 * `faixaWorkSummary` do core. Sem trabalho da faixa no documento, não aparece. Os textos são de
 * quem criou e saem como texto.
 */
export function FaixaWorkPanel({ document }: { document: unknown }) {
  const summary = useMemo(() => faixaWorkSummary(document), [document])
  if (!summary) return null
  return (
    <Card aria-label="Trabalho da faixa">
      <CardHeader>
        <CardTitle>Trabalho da faixa {FAIXA_NOME[summary.faixa]}</CardTitle>
        <CardDescription>O que a pessoa registrou junto da entrega. Só para ler.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary.secoes.map((secao) => (
          <section key={secao.titulo} className="space-y-1">
            <h3 className="text-sm font-semibold">{secao.titulo}</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {secao.linhas.map((linha, index) => (
                // A mesma linha pode se repetir (dois testes iguais): a posição completa a chave.
                // biome-ignore lint/suspicious/noArrayIndexKey: lista só de leitura, sem reordenar.
                <li key={`${index}:${linha}`}>{linha}</li>
              ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  )
}
