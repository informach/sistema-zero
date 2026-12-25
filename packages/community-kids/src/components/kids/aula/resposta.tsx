'use client'

import { Botao, desde, FaixaDeResposta } from '@sistemazero/member-shell/components/kids'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { type ReactNode, useEffect, useRef } from 'react'
import { respostaDoProjeto } from '@/lib/resposta-do-projeto'
import { useFaixa } from '../moldura/faixa'

/**
 * A resposta de cada "Verificar projeto", presa acima do pé da aula: verde quando cumpriu, amarela
 * com o que falta quando ainda não. O botão é o próximo passo: seguir ou testar de novo.
 */
export function RespostaDoProjeto({
  resposta,
  onFechar,
  seguir,
}: {
  resposta: ProjectCheckOutcome
  onFechar: () => void
  /** A "Próxima parte" ou o "Concluir aula" do pé. */
  seguir: ReactNode
}) {
  const faixa = useFaixa() ?? 'construtor'
  const lugar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    lugar.current?.focus()
  }, [])
  const { titulo, porque } = respostaDoProjeto(faixa, resposta)
  return (
    <div ref={lugar} tabIndex={-1} className="kz-aula-resposta">
      <FaixaDeResposta
        certa={resposta.passed}
        titulo={titulo}
        ouvir={
          desde(faixa, 'arquiteto') ? null : (
            <ZappyOuvirButton
              textos={porque ? [titulo, porque] : [titulo]}
              compacto={faixa !== 'faisca'}
            />
          )
        }
        acao={
          resposta.passed ? (
            seguir
          ) : (
            <Botao papel="denovo" onClick={onFechar}>
              {desde(faixa, 'construtor') ? 'Testar de novo' : 'Tentar de novo'}
            </Botao>
          )
        }
      >
        {porque}
      </FaixaDeResposta>
    </div>
  )
}
