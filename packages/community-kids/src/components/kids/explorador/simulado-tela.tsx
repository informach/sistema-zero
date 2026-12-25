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
import type { CSSProperties, ReactNode } from 'react'
import { FaiscaTelaDeJogo } from '@/components/kids/faisca/faisca-jogos'
import { jogosDeComputacao, jogosDeMatematica, missoesDeFinancas } from '@/lib/simulado-treino'

/** O azul do Explorador do protótipo do simulado (fundo #dde7fb). */
const CORES = {
  '--fg-ilha': '#1b5cf3',
  '--fg-ilha-escura': '#1343b8',
  '--fg-ilha-clara': '#dde7fb',
  '--fg-ilha-linha': '#a9c0f0',
} as CSSProperties

/** A tela cheia, sem o menu do Kids (a mesma da tela de jogo). */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  return <FaiscaTelaDeJogo cores={CORES}>{children}</FaiscaTelaDeJogo>
}

/** A tentativa do simulado: as seis telas, o Sair que guarda e o treino no jogo da mesma aula. */
export function SimuladoNaTentativa({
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
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('explorador')
            : prova.financas
              ? missoesDeFinancas('explorador')
              : jogosDeMatematica('explorador', prova.niveis)
        }
        abrirTreino={(href) => router.push(href)}
        outraProva={outraProva}
      />
    </TelaDoSimulado>
  )
}

/** A ficha do simulado: a mesma abertura, com Começar, Continuar ou Ver o resultado. */
export function SimuladoNaFicha({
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
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
      />
    </TelaDoSimulado>
  )
}
