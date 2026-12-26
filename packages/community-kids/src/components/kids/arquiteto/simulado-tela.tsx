'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { midiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import type {
  AcaoDaProva,
  AcharOutraProva,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/outra-prova'
import { planoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/plano-do-simulado'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { useRouter } from 'next/navigation'
import { type ReactNode, useMemo } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'
import { jogosDeComputacao, jogosDeMatematica, missoesDeFinancas } from '@/lib/simulado-treino'

/**
 * A tela cheia do simulado do Arquiteto, sem o menu do Kids: a casca do player já desenha o chão
 * (#e9eef6), a barra branca de borda a borda e o plano da prova.
 */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ background: '#e9eef6' }}
      data-simulado-arquiteto-tela
    >
      {children}
    </div>
  )
}

/**
 * A tentativa do simulado do Arquiteto: as telas, o Sair que guarda, o treino no jogo do Básico do
 * Arquiteto, o plano da prova (`/api/bibliotecas/tentativas/<id>/plano`, com a sessão) e, no item c
 * da 2ª fase, o desenho e a fala pela rota da criança. Falar só com a permissão dos pais.
 */
export function SimuladoDoArquitetoNaTentativa({
  initial,
  api,
  back,
  pularAbertura,
  viewerId,
  gravarFala,
  outraProva,
}: {
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  back: string
  pularAbertura: boolean
  viewerId: string | null
  gravarFala: boolean
  /** O segundo botão do resultado: "Fazer de novo" ou "Fazer outra prova". */
  outraProva?: AcharOutraProva
}) {
  const router = useRouter()
  const attemptId = initial.attempt.id
  const midia = useMemo(
    () =>
      viewerId ? midiaDaExplicacao({ base: '/api/bibliotecas', attemptId, viewerId }) : undefined,
    [attemptId, viewerId],
  )
  const plano = useMemo(() => planoDoSimulado({ base: '/api/bibliotecas', attemptId }), [attemptId])
  return (
    <TelaDoSimulado>
      <SimuladoDoExplorador
        key={attemptId}
        faixa="arquiteto"
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('arquiteto')
            : prova.financas
              ? missoesDeFinancas('arquiteto')
              : jogosDeMatematica('arquiteto', prova.niveis)
        }
        abrirTreino={(href) => router.push(href)}
        outraProva={outraProva}
        midia={midia}
        gravarFala={gravarFala}
        plano={plano}
      />
    </TelaDoSimulado>
  )
}

/** A ficha do simulado do Arquiteto: os cartões, com Começar, Continuar ou Ver o resultado. */
export function SimuladoDoArquitetoNaFicha({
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
        faixa="arquiteto"
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
      />
    </TelaDoSimulado>
  )
}
