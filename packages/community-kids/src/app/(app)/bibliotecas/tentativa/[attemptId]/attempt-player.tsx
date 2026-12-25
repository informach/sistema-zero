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
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ehSimuladoDoArquiteto } from '@/components/kids/arquiteto/simulado'
import { SimuladoDoArquitetoNaTentativa } from '@/components/kids/arquiteto/simulado-tela'
import { KidsBackButton } from '@/components/kids/back-button'
import { FinanceAttempt } from '@/components/kids/construtor/financeira'
import { financeGame } from '@/components/kids/construtor/financeira-progress'
import { ehSimuladoDoConstrutor } from '@/components/kids/construtor/simulado'
import { SimuladoDoConstrutorNaTentativa } from '@/components/kids/construtor/simulado-tela'
import { ehSimuladoDoExplorador } from '@/components/kids/explorador/simulado'
import { SimuladoNaTentativa } from '@/components/kids/explorador/simulado-tela'
import { VilaAttempt } from '@/components/kids/explorador/vila'
import { vilaGame } from '@/components/kids/explorador/vila-progress'
import {
  enderecoDaTentativa,
  origemDaAtividade,
  voltaDaAtividade,
  voltaDeAprender,
} from '@/components/kids/explorador/volta-ao-mapa'
import {
  FaiscaTelaDeJogo,
  faiscaGameMechanic,
  faiscaTelaDoJogo,
} from '@/components/kids/faisca/faisca-jogos'
import { ehSimuladoDoInventor } from '@/components/kids/inventor/simulado'
import { SimuladoDoInventorNaTentativa } from '@/components/kids/inventor/simulado-tela'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsBand } from '@/components/kids/kids-band'
import { usePlatformBand } from '@/components/kids/platform-supports'
import { ehSimuladoDoRealizador } from '@/components/kids/realizador/simulado'
import { SimuladoDoRealizadorNaTentativa } from '@/components/kids/realizador/simulado-tela'
import { ehSimuladoDoVisionario } from '@/components/kids/visionario/simulado'
import { SimuladoDoVisionarioNaTentativa } from '@/components/kids/visionario/simulado-tela'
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
  /** Os pais permitem gravar a voz (o "Falar" do item c do simulado do Inventor e do Arquiteto). */
  gravarFala?: boolean
}) {
  const router = useRouter()
  // O "Como você conferiu?" junto da resposta é da faixa Arquiteto (proposta visual de 11/12/2026).
  const band = usePlatformBand()
  const comoConferiu = bandTheme(band) === 'arquiteto' ? { viewerId } : undefined
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setView(await api.get(attemptId))
    } catch (error) {
      setFailure(
        error instanceof ActivityRequestError
          ? error.message
          : 'Não deu para abrir a atividade agora.',
      )
    }
  }, [api, attemptId])
  useEffect(() => {
    void load()
  }, [load])
  const origin = origemDaAtividade(from)
  const courseBack = voltaDeAprender(origin)
  if (failure || !view)
    return (
      <KidsBand tone="creme">
        {courseBack ? (
          <KidsBackButton
            href={courseBack.href}
            label={courseBack.label}
            showLabel
            className="mb-4"
          />
        ) : null}
        {failure ? (
          <KidsAccessUnavailable
            title={failure}
            onRetry={load}
            faiscaTitulo="A atividade não abriu"
          />
        ) : (
          <EsperaDaFaixa ferramenta="atividade" />
        )}
      </KidsBand>
    )
  const player = (game?: Parameters<typeof ActivityPlayer>[0]['game']) => (
    <ActivityPlayer
      key={view.attempt.id}
      initial={view}
      api={api}
      workspace={ActivityStudioWorkspace}
      playStage={ActivityStudioPlayStage}
      onRestarted={(next) => router.push(enderecoDaTentativa(next, from))}
      comoConferiu={comoConferiu}
      game={game}
    />
  )
  // O Simulado do Explorador: as seis telas do protótipo (abertura, questão, pausa, revisar,
  // resultado e correção). `?rodada=1` vem da ficha, que já mostrou a abertura.
  const simuladoAberto =
    !view.attempt.sharedSessionId &&
    !view.revisionWithdrawn &&
    ['created', 'in_progress', 'paused', 'ready_for_review', 'completed'].includes(
      view.attempt.state,
    )
  // O segundo botão do resultado, em todas as faixas: a mesma prova de novo ou a outra forma dela.
  const outraProva = () =>
    acharOutraProva(api, view.attempt, (id) => router.push(enderecoDaTentativa(id, origin, 0)))
  if (simuladoAberto && ehSimuladoDoExplorador(view.content))
    return (
      <SimuladoNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        outraProva={outraProva}
      />
    )
  // O Simulado do Construtor: a casca do Construtor (plano da prova, bandeirinha, rabisco e a
  // questão de número), nas mesmas condições.
  if (simuladoAberto && ehSimuladoDoConstrutor(view.content))
    return (
      <SimuladoDoConstrutorNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        outraProva={outraProva}
      />
    )
  // O Simulado do Inventor: a casca do Inventor ("Conferi" e "Vou verificar", o relógio escondido,
  // a 2ª fase em itens com o desenho e a fala), nas mesmas condições.
  if (simuladoAberto && ehSimuladoDoInventor(view.content))
    return (
      <SimuladoDoInventorNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        viewerId={viewerId}
        gravarFala={gravarFala}
        outraProva={outraProva}
      />
    )
  // O Simulado do Arquiteto: a casca do Arquiteto (o plano da prova, riscar, "Conferi por", duas
  // voltas e o item c em três partes), nas mesmas condições.
  if (simuladoAberto && ehSimuladoDoArquiteto(view.content))
    return (
      <SimuladoDoArquitetoNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        viewerId={viewerId}
        gravarFala={gravarFala}
        outraProva={outraProva}
      />
    )
  // O Simulado do Visionário: a casca do Arquiteto no modo Visionário (a folha de consulta, a
  // estimativa, pular com motivo, o plano do dia, o que o adulto vê e o Investigue).
  if (simuladoAberto && ehSimuladoDoVisionario(view.content))
    return (
      <SimuladoDoVisionarioNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        viewerId={viewerId}
        gravarFala={gravarFala}
        outraProva={outraProva}
      />
    )
  // O Simulado do Realizador: a casca do Visionário um degrau acima (a calculadora, "Ler em
  // partes", a meta opcional, "Onde isso aparece" e o resumo da pessoa, com o link para quem
  // acompanha).
  if (simuladoAberto && ehSimuladoDoRealizador(view.content))
    return (
      <SimuladoDoRealizadorNaTentativa
        initial={view}
        api={api}
        back={voltaDaAtividade(view.attempt.libraryId, origin).href}
        pularAbertura={level !== undefined}
        viewerId={viewerId}
        gravarFala={gravarFala}
        outraProva={outraProva}
      />
    )
  // Os jogos da Faísca: a tela de jogo na cor da ilha, com a barra, a gaveta do adulto e o fim.
  const mechanic = faiscaGameMechanic(view.content)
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
  const game = mechanic === 'vila' ? vilaGame(view.content) : undefined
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
  if (
    mechanic &&
    mechanic !== 'vila' &&
    mechanic !== 'fin_construtor' &&
    mechanic !== 'fin_realizador' &&
    mechanic !== 'fin_visionario' &&
    mechanic !== 'fin_arquiteto' &&
    mechanic !== 'fin_inventor'
  ) {
    const libraryBack = voltaDaAtividade(view.attempt.libraryId, origin)
    const back = origin ? libraryBack : { ...libraryBack, label: 'Voltar ao mapa da trilha' }
    const tela = faiscaTelaDoJogo(view, mechanic, {
      back,
      onExit: () => router.push(back.href),
    })
    return <FaiscaTelaDeJogo cores={tela.cores}>{player(tela.game)}</FaiscaTelaDeJogo>
  }
  return (
    <KidsBand tone="creme">
      {courseBack ? (
        <KidsBackButton
          href={courseBack.href}
          label={courseBack.label}
          showLabel
          className="mb-4"
        />
      ) : null}
      {player()}
    </KidsBand>
  )
}
