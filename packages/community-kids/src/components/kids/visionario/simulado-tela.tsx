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
 * A tela cheia do simulado do Visionário, sem o menu do Kids: a casca do player já desenha o chão
 * (#e9eef6), a barra branca de borda a borda e o plano da prova (ou a folha de consulta).
 */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ background: '#e9eef6' }}
      data-simulado-visionario-tela
    >
      {children}
    </div>
  )
}

/**
 * A tentativa do simulado do Visionário: as telas, o Sair (e o "Parar por hoje") que guarda, o
 * treino no jogo do Básico do Visionário, o plano da prova (`/api/bibliotecas/tentativas/<id>/plano`,
 * com a sessão: estratégia, meta, plano do dia e o que o adulto vê) e, no item c da 2ª fase, o
 * desenho e a fala pela rota da pessoa. Falar só com a permissão dos pais.
 */
export function SimuladoDoVisionarioNaTentativa({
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
        faixa="visionario"
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('visionario')
            : prova.financas
              ? missoesDeFinancas('visionario')
              : jogosDeMatematica('visionario', prova.niveis)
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

/** A ficha do simulado do Visionário: os cartões, com Começar, Continuar ou Ver o resultado. */
export function SimuladoDoVisionarioNaFicha({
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
        faixa="visionario"
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
      />
    </TelaDoSimulado>
  )
}
