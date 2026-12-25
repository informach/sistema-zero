'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { midiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import type {
  AcaoDaProva,
  AcharOutraProva,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/outra-prova'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { useRouter } from 'next/navigation'
import { type ReactNode, useMemo } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'
import { jogosDeComputacao, jogosDeMatematica, missoesDeFinancas } from '@/lib/simulado-treino'

/**
 * A tela cheia do simulado do Inventor, sem o menu do Kids: a casca do player já desenha o chão
 * (#e9eef6), a barra branca de borda a borda e o plano da prova.
 */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ background: '#e9eef6' }}
      data-simulado-inventor-tela
    >
      {children}
    </div>
  )
}

/**
 * A tentativa do simulado do Inventor: as telas, o Sair que guarda, o treino no jogo do Básico do
 * Inventor e, no item c da 2ª fase, o desenho e a fala pela rota da criança (`x-sz-viewer` = a
 * sessão). Falar só com a permissão dos pais (`gravarFala`, a mesma régua do Estúdio).
 */
export function SimuladoDoInventorNaTentativa({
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
  return (
    <TelaDoSimulado>
      <SimuladoDoExplorador
        key={attemptId}
        faixa="inventor"
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('inventor')
            : prova.financas
              ? missoesDeFinancas('inventor')
              : jogosDeMatematica('inventor', prova.niveis)
        }
        abrirTreino={(href) => router.push(href)}
        outraProva={outraProva}
        midia={midia}
        gravarFala={gravarFala}
      />
    </TelaDoSimulado>
  )
}

/** A ficha do simulado do Inventor: a abertura, com Começar, Continuar ou Ver o resultado. */
export function SimuladoDoInventorNaFicha({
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
        faixa="inventor"
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
      />
    </TelaDoSimulado>
  )
}
