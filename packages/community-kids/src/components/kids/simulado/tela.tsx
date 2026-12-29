'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { resumoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { midiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import type {
  AcaoDaProva,
  AcharOutraProva,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/outra-prova'
import { planoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/plano-do-simulado'
import {
  AberturaDoSimulado,
  type FaixaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { Botao, desde } from '@sistemazero/member-shell/components/kids'
import { Target } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo } from 'react'
import { ehProvaIntermediaria, SONDAGEM_DO_REALIZADOR } from '@/components/kids/realizador/provas'
import {
  fichaDaProvaDoRealizador,
  jogosDeComputacao,
  jogosDeMatematica,
  missoesDeFinancas,
} from '@/lib/simulado-treino'

const BASE = '/api/bibliotecas'

/**
 * A tentativa do simulado, nas seis faixas: o Sair que guarda e o treino no jogo da mesma ideia. Do
 * Inventor em diante, o desenho e a fala do item explicado; do Arquiteto em diante, o plano da
 * prova; no Realizador, o resumo para quem acompanha e a questão aberta.
 */
export function SimuladoNaTentativa({
  faixa,
  initial,
  api,
  back,
  pularAbertura,
  viewerId = null,
  gravarFala = false,
  outraProva,
}: {
  faixa: FaixaDoSimulado
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  back: string
  pularAbertura: boolean
  /** A sessão, para o desenho e a fala do item explicado. */
  viewerId?: string | null
  /** O adulto permitiu gravar a voz (a mesma régua do Estúdio). */
  gravarFala?: boolean
  /** O segundo botão do resultado: "Fazer de novo" ou "Fazer outra prova". */
  outraProva?: AcharOutraProva
}) {
  const router = useRouter()
  const attemptId = initial.attempt.id
  const realizador = faixa === 'realizador'
  const comPlano = desde(faixa, 'arquiteto')
  const comMidia = desde(faixa, 'inventor')
  const midia = useMemo(
    () =>
      comMidia && viewerId ? midiaDaExplicacao({ base: BASE, attemptId, viewerId }) : undefined,
    [comMidia, attemptId, viewerId],
  )
  const plano = useMemo(
    () => (comPlano ? planoDoSimulado({ base: BASE, attemptId }) : undefined),
    [comPlano, attemptId],
  )
  const resumo = useMemo(
    () => (realizador ? resumoDoSimulado({ base: BASE, attemptId }) : undefined),
    [realizador, attemptId],
  )
  const intermediaria =
    realizador && ehProvaIntermediaria(initial.content.variantTitle || initial.content.title)
  const questaoAberta = useCallback(() => fichaDaProvaDoRealizador('aberta'), [])
  return (
    <SimuladoDoExplorador
      key={attemptId}
      faixa={faixa}
      initial={initial}
      api={api}
      pularAbertura={pularAbertura}
      onSair={() => router.push(back)}
      treinos={(prova) =>
        prova.computacao
          ? jogosDeComputacao(faixa)
          : prova.financas
            ? missoesDeFinancas(faixa)
            : jogosDeMatematica(faixa, prova.niveis)
      }
      abrirTreino={(href) => router.push(href)}
      outraProva={outraProva}
      midia={midia}
      gravarFala={gravarFala}
      plano={plano}
      resumo={resumo}
      enderecoDoResumo={
        realizador ? `/bibliotecas/tentativa/${encodeURIComponent(attemptId)}/resumo` : undefined
      }
      questaoAberta={intermediaria ? questaoAberta : undefined}
    />
  )
}

/** A ficha do simulado: a mesma abertura, com Começar, Continuar ou Ver o resultado. */
export function SimuladoNaFicha({
  faixa,
  content,
  acao,
  outraProva,
  mensagem,
  back,
}: {
  faixa: FaixaDoSimulado
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem: string | null
  back: string
}) {
  const router = useRouter()
  return (
    <AberturaDoSimulado
      faixa={faixa}
      content={content}
      acao={acao}
      outraProva={outraProva}
      mensagem={mensagem}
      onSair={() => router.push(back)}
      rodape={
        faixa === 'realizador' ? (
          <Botao como={Link} href={SONDAGEM_DO_REALIZADOR} papel="outro" icone={Target}>
            Não sabe por onde começar? Faça a sondagem
          </Botao>
        ) : null
      }
    />
  )
}
