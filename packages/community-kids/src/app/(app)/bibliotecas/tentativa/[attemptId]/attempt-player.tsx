'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  ActivityRequestError,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import {
  ActivityStudioPlayStage,
  ActivityStudioWorkspace,
} from '@sistemazero/member-shell/components/activity-library/activity-studio-workspace'
import { acharOutraProva } from '@sistemazero/member-shell/components/activity-library/outra-prova'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Placa, Voltar } from '@sistemazero/member-shell/components/kids'
import { BarraDoJogo, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FinanceAttempt } from '@/components/kids/construtor/financeira'
import { financeGame } from '@/components/kids/construtor/financeira-progress'
import { VilaAttempt } from '@/components/kids/explorador/vila'
import { vilaGame } from '@/components/kids/explorador/vila-progress'
import {
  enderecoDaTentativa,
  origemDaAtividade,
  voltaDaAtividade,
  voltaDeAprender,
} from '@/components/kids/explorador/volta-ao-mapa'
import { ComAsCores, jogoNaTrilha, mecanicaDoJogo } from '@/components/kids/jogos/na-trilha'
import { partidaDoJogo } from '@/components/kids/jogos/partida'
import { AtividadeNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { usePlatformBand } from '@/components/kids/platform-supports'
import { faixaDoSimuladoNaTela } from '@/components/kids/simulado/faixa'
import { SimuladoNaTentativa } from '@/components/kids/simulado/tela'
import { SimuladoTrocado } from '@/components/kids/simulado/trocado'
import { bandTheme } from '@/lib/band-visual'

/** Player da tentativa no Kids, sobre o BFF `/api/bibliotecas`. */
export function AttemptPlayer({
  attemptId,
  level,
  from,
  viewerId = null,
  gravarFala = false,
}: {
  attemptId: string
  level?: number
  from?: string
  viewerId?: string | null
  /** Os pais permitem gravar a voz (o "Falar" do item explicado do simulado). */
  gravarFala?: boolean
}) {
  const router = useRouter()
  // O "Como você conferiu?" junto da resposta é da faixa Arquiteto (proposta visual de 11/12/2026).
  const band = usePlatformBand()
  const comoConferiu = bandTheme(band) === 'arquiteto' ? { viewerId } : undefined
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [failure, setFailure] = useState<{ motivo: string | null } | null>(null)
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setView(await api.get(attemptId))
    } catch (error) {
      setFailure({ motivo: error instanceof ActivityRequestError ? error.message : null })
    }
  }, [api, attemptId])
  useEffect(() => {
    void load()
  }, [load])
  const origin = origemDaAtividade(from)
  const courseBack = voltaDeAprender(origin)
  if (failure || !view) {
    const { href, label } = courseBack ?? {
      href: '/bibliotecas',
      label: 'Voltar para as bibliotecas',
    }
    return (
      <TelaDoJogo
        barra={
          <BarraDoJogo
            rotulo="Esta atividade"
            voltar={<Voltar como={Link} href={href} prefetch={false} rotulo={label} />}
            placa={<Placa cor="azul" nome="Atividade" />}
          />
        }
      >
        {failure ? (
          <AtividadeNaoAbriu
            motivo={failure.motivo}
            volta={{ href, label }}
            tentarDeNovo={() => void load()}
          />
        ) : (
          <EsperaDaFaixa ferramenta="atividade" />
        )}
      </TelaDoJogo>
    )
  }
  const daBiblioteca = voltaDaAtividade(view.attempt.libraryId, origin)
  const player = (
    voltar: { href: string; label: string },
    game?: Parameters<typeof ActivityPlayer>[0]['game'],
  ) => (
    <ActivityPlayer
      key={view.attempt.id}
      initial={view}
      api={api}
      atividade={{
        faixa: band,
        voltar,
        sair: () => router.push(voltar.href),
        // Quem ainda escreve devagar conta falando.
        falar: band === 'faisca' || band === 'explorador' ? { viewerId } : undefined,
      }}
      workspace={ActivityStudioWorkspace}
      playStage={ActivityStudioPlayStage}
      onRestarted={(next) => router.push(enderecoDaTentativa(next, from))}
      comoConferiu={comoConferiu}
      game={game}
    />
  )
  // O simulado da faixa. `?rodada=1` vem da ficha, que já mostrou a abertura.
  const simuladoAberto =
    !view.attempt.sharedSessionId &&
    !view.revisionWithdrawn &&
    ['created', 'in_progress', 'paused', 'ready_for_review', 'completed'].includes(
      view.attempt.state,
    )
  // O segundo botão do resultado, em todas as faixas: a mesma prova de novo ou a outra forma dela.
  const outraProva = () =>
    acharOutraProva(api, view.attempt, (id) => router.push(enderecoDaTentativa(id, origin, 0)))
  const ehSimulado = faixaDoSimuladoNaTela(view.content)
  // A prova que o servidor fechou porque saiu outra no lugar: não há o que responder nela.
  if (ehSimulado && view.attempt.state === 'blocked_by_policy')
    return <SimuladoTrocado volta={daBiblioteca} />
  const faixaDaProva = simuladoAberto ? ehSimulado : null
  if (faixaDaProva)
    return (
      <SimuladoNaTentativa
        faixa={faixaDaProva}
        initial={view}
        api={api}
        back={daBiblioteca.href}
        pularAbertura={level !== undefined}
        viewerId={viewerId}
        gravarFala={gravarFala}
        outraProva={outraProva}
      />
    )
  const finance = financeGame(view.content)
  if (
    finance &&
    !view.attempt.sharedSessionId &&
    !view.revisionWithdrawn &&
    ['created', 'in_progress', 'paused', 'ready_for_review', 'completed'].includes(
      view.attempt.state,
    )
  )
    return (
      <FinanceAttempt
        subjectKey={viewerId}
        key={view.attempt.id}
        initial={view}
        api={api}
        game={finance}
        origin={origin}
        level={level}
      />
    )
  const game = vilaGame(view.content)
  if (
    game &&
    !view.attempt.sharedSessionId &&
    !view.revisionWithdrawn &&
    ['created', 'in_progress', 'paused', 'ready_for_review', 'completed'].includes(
      view.attempt.state,
    )
  )
    return (
      <VilaAttempt
        initial={view}
        api={api}
        game={game.game}
        tier={game.tier}
        origin={origin}
        level={level}
      />
    )
  // Os jogos em que cada rodada é uma etapa: a barra, a fala, o palco e o pé do design system.
  const mecanica = mecanicaDoJogo(view.content)
  if (mecanica) {
    const { cores, desafio } = jogoNaTrilha(view.activityTitle, mecanica)
    // O desafio final não tem mapa: quem chega sem ser pela trilha volta para a biblioteca.
    const semOrigem = desafio ? 'Voltar para a biblioteca' : 'Voltar ao mapa'
    const voltar = origin ? daBiblioteca : { ...daBiblioteca, label: semOrigem }
    return (
      <ComAsCores cores={cores}>
        {player(
          voltar,
          partidaDoJogo(view, mecanica, {
            voltar,
            de: origin,
            sair: () => router.push(voltar.href),
          }),
        )}
      </ComAsCores>
    )
  }
  return player(origin ? daBiblioteca : { ...daBiblioteca, label: 'Voltar para a biblioteca' })
}
