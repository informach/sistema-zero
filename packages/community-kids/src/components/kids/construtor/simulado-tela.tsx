'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import type {
  AcaoDaProva,
  AcharOutraProva,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/outra-prova'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'
import { jogosDeComputacao, jogosDeMatematica, missoesDeFinancas } from '@/lib/simulado-treino'

/**
 * A tela cheia do simulado do Construtor, sem o menu do Kids: a casca do player já desenha o chão
 * (#e9eef6), a barra branca de borda a borda e o plano da prova.
 */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ background: '#e9eef6' }}
      data-simulado-construtor-tela
    >
      {children}
    </div>
  )
}

/** A tentativa do simulado do Construtor: as telas, o Sair que guarda e o treino no jogo da aula. */
export function SimuladoDoConstrutorNaTentativa({
  initial,
  api,
  back,
  pularAbertura,
  outraProva,
}: {
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  back: string
  pularAbertura: boolean
  /** O segundo botão do resultado: "Fazer de novo" ou "Fazer outra prova". */
  outraProva?: AcharOutraProva
}) {
  const router = useRouter()
  return (
    <TelaDoSimulado>
      <SimuladoDoExplorador
        key={initial.attempt.id}
        faixa="construtor"
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('construtor')
            : prova.financas
              ? missoesDeFinancas('construtor')
              : jogosDeMatematica('construtor', prova.niveis)
        }
        abrirTreino={(href) => router.push(href)}
        outraProva={outraProva}
      />
    </TelaDoSimulado>
  )
}

/**
 * A ficha do simulado do Construtor: a abertura, com Começar, Continuar ou Ver o resultado. Com a
 * prova entregue, "Fazer de novo" ou "Fazer outra prova" vem ao lado.
 */
export function SimuladoDoConstrutorNaFicha({
  content,
  acao,
  outraProva,
  mensagem,
  back,
}: {
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem: string | null
  back: string
}) {
  const router = useRouter()
  return (
    <TelaDoSimulado>
      <AberturaDoSimulado
        faixa="construtor"
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
      />
    </TelaDoSimulado>
  )
}
