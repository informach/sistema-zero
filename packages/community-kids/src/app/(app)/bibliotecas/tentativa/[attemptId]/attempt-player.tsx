'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import {
  ActivityRequestError,
  createActivityPlayerApi,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { acharOutraProva } from '@sistemazero/member-shell/components/activity-library/outra-prova'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Placa, Voltar } from '@sistemazero/member-shell/components/kids'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { BarraDoJogo, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { financeGame } from '@/components/kids/construtor/financeira-progress'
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
import { SimuladoTrocado } from '@/components/kids/simulado/trocado'
import { bandTheme } from '@/lib/band-visual'

// Cada faixa só baixa o que a atividade aberta usa.
const loading = () => <EsperaDaFaixa ferramenta="atividade" />
const ActivityStudioPlayStage = dynamic(
  () =>
    import('@sistemazero/member-shell/components/activity-library/activity-studio-workspace').then(
      (m) => m.ActivityStudioPlayStage,
    ),
  { loading },
)
const ActivityStudioWorkspace = dynamic(
  () =>
    import('@sistemazero/member-shell/components/activity-library/activity-studio-workspace').then(
      (m) => m.ActivityStudioWorkspace,
    ),
  { loading },
)
const FinanceAttempt = dynamic(
  () => import('@/components/kids/construtor/financeira').then((m) => m.FinanceAttempt),
  { loading },
)
const VilaAttempt = dynamic(
  () => import('@/components/kids/explorador/vila').then((m) => m.VilaAttempt),
  { loading },
)
const SimuladoNaTentativa = dynamic(
  () => import('@/components/kids/simulado/tela').then((m) => m.SimuladoNaTentativa),
  { loading },
)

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
  const entry = useLearningEntry()
  const reading = useRef<AbortController | null>(null)
  const load = useCallback(async () => {
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    setFailure(null)
    try {
      const next = await (entry?.attempt(attemptId, viewerId, controller.signal) ??
        api.get(attemptId, controller.signal))
      if (!controller.signal.aborted) setView(next)
    } catch (error) {
      if (controller.signal.aborted) return
      setFailure({ motivo: error instanceof ActivityRequestError ? error.message : null })
    }
  }, [api, attemptId, viewerId, entry])
  useEffect(() => {
    void load()
    return () => reading.current?.abort()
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
  function openAttempt(id: string, level?: number) {
    entry?.startAttempt(id, (signal) => api.get(id, signal))
    router.push(enderecoDaTentativa(id, origin, level))
  }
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
      onRestarted={(next) => openAttempt(next)}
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
  const outraProva = () => acharOutraProva(api, view.attempt, (id) => openAttempt(id, 0))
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
    const { cores, desafio } = jogoNaTrilha(view.activityTitle, mecanica, view.content)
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
