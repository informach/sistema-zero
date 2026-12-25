'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { resumoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { midiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import type {
  AcaoDaProva,
  AcharOutraProva,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/outra-prova'
import { C } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/pecas-construtor'
import { planoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/plano-do-simulado'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useCallback, useMemo } from 'react'
import { useTelaCheia } from '@/components/kids/faisca/faisca-jogos'
import {
  fichaDaProvaDoRealizador,
  jogosDeComputacao,
  jogosDeMatematica,
  missoesDeFinancas,
} from '@/lib/simulado-treino'
import { ehProvaIntermediaria, SONDAGEM_DO_REALIZADOR } from './provas'

/**
 * A tela cheia do simulado do Realizador, sem o menu: a casca do player já desenha o chão
 * (#e9eef6), a barra branca de borda a borda e o plano da prova (ou a calculadora e a consulta).
 */
function TelaDoSimulado({ children }: { children: ReactNode }) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ background: '#e9eef6' }}
      data-simulado-realizador-tela
    >
      {children}
    </div>
  )
}

/** O endereço da página do resumo da tentativa (na área da pessoa). */
export const enderecoDoResumoDaTentativa = (attemptId: string) =>
  `/bibliotecas/tentativa/${encodeURIComponent(attemptId)}/resumo`

/**
 * A tentativa do simulado do Realizador: as telas, o Sair que guarda, o treino no jogo do Básico do
 * Realizador, o plano da prova (com a meta opcional e, na olímpica, a calculadora), os links do
 * resumo para quem acompanha, "Depois:" (a questão aberta, na intermediária, e o resumo) e, na
 * questão aberta, o desenho e a fala pela rota da pessoa (a fala, só com a permissão).
 */
export function SimuladoDoRealizadorNaTentativa({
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
  const resumo = useMemo(
    () => resumoDoSimulado({ base: '/api/bibliotecas', attemptId }),
    [attemptId],
  )
  const intermediaria = ehProvaIntermediaria(initial.content.variantTitle || initial.content.title)
  const questaoAberta = useCallback(() => fichaDaProvaDoRealizador('aberta'), [])
  return (
    <TelaDoSimulado>
      <SimuladoDoExplorador
        key={attemptId}
        faixa="realizador"
        initial={initial}
        api={api}
        pularAbertura={pularAbertura}
        onSair={() => router.push(back)}
        treinos={(prova) =>
          prova.computacao
            ? jogosDeComputacao('realizador')
            : prova.financas
              ? missoesDeFinancas('realizador')
              : jogosDeMatematica('realizador', prova.niveis)
        }
        abrirTreino={(href) => router.push(href)}
        outraProva={outraProva}
        midia={midia}
        gravarFala={gravarFala}
        plano={plano}
        resumo={resumo}
        enderecoDoResumo={enderecoDoResumoDaTentativa(attemptId)}
        questaoAberta={intermediaria ? questaoAberta : undefined}
      />
    </TelaDoSimulado>
  )
}

/** "Não sabe por onde começar? Faça a sondagem" (embaixo do Começar, na ficha das provas). */
export function LinkDaSondagem() {
  return (
    <p data-link-da-sondagem="" style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
      Não sabe por onde começar?{' '}
      <Link href={SONDAGEM_DO_REALIZADOR} style={{ color: C.acao }}>
        Faça a sondagem
      </Link>
    </p>
  )
}

/** A ficha do simulado do Realizador: os cartões, com Começar, Continuar ou Ver o resultado. */
export function SimuladoDoRealizadorNaFicha({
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
        faixa="realizador"
        content={content}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        onSair={() => router.push(back)}
        rodape={<LinkDaSondagem />}
      />
    </TelaDoSimulado>
  )
}
