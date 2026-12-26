'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ACTIVITY_FORMAT_LABELS, activityLevelsLabel } from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { EstadoDoGuardado } from '@sistemazero/ui/kids'
import { Folha } from '@sistemazero/ui/kids/jogo'
import { ArrowRight, BookOpen, Pause, Play } from 'lucide-react'
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'
import type { TrainingRound } from '../../../lib/training-round'
import { Botao, BotaoComFigura, Guardado } from '../../kids'
import { ActivityInteractiveWorkspace } from '../activity-interactive-workspace'
import type { ActivityPlayStageProps, ActivityWorkspaceProps } from '../activity-player'
import type { SavedProject } from '../activity-player-api'
import { ComputingAssessmentReview } from '../computing-assessment-review'
import {
  FaltaUmaParte,
  FimDaAtividade,
  MudouEmOutroLugar,
  RecomecarDoZero,
  SairSemGuardar,
} from './avisos'
import { EtapaDeContar, EtapaDeJogar, EtapaDeMontar, OQueVoceConseguiu } from './etapas'
import type { Partida } from './partida'
import {
  type AtividadeNaTela,
  BarraDaAtividade,
  ehJovem,
  etapasDaAtividade,
  type MolduraDaAtividade,
  type RespostaFalada,
  TelaDaAtividade,
  VoltarDaAtividade,
} from './tela'

function oQueFalta(
  view: ActivityPlayerView,
  item: ActivityPlayerView['missing'][number],
  jovem: boolean,
): string {
  const criterio = item.criterionId
    ? view.content.criteria.find((entry) => entry.id === item.criterionId)?.statement
    : null
  switch (item.kind) {
    case 'authored_revision':
      return 'Mude o projeto do seu jeito.'
    case 'system_check':
      return 'Confira a versão mais recente do projeto.'
    case 'playtest':
      return `${jovem ? 'Teste' : 'Jogue'} a versão mais recente do projeto.`
    case 'learner_declaration':
      return criterio ? `Conte se conseguiu: ${criterio}` : 'Conte como foi a atividade.'
    case 'authorized_confirmation':
      return 'Um profissional precisa confirmar esta parte.'
    case 'interactive_response':
      return 'Resolva e confira a sua resposta.'
  }
}

/** Por que a tentativa não muda mais. */
function comoTerminou({ attempt }: ActivityPlayerView, comProjeto: boolean): string {
  if (attempt.state === 'completed')
    return comProjeto
      ? 'Você concluiu esta atividade. O projeto continua guardado.'
      : 'Você concluiu esta atividade. As suas respostas continuam guardadas.'
  if (attempt.state === 'closed_pending_validation')
    return 'Esta atividade está guardada, esperando a confirmação de um profissional.'
  return 'Esta tentativa foi encerrada. O que você fez continua guardado.'
}

/**
 * A atividade que não é jogo de rodadas: montar, jogar, contar ou responder, uma etapa por vez, com a
 * barra, a fala, o palco e o pé do design system. A conferência e a conclusão são do servidor. Aqui
 * não aparecem XP, posto nem ranking: o reconhecimento é o projeto e o relato da criança.
 */
export function AtividadeEmEtapas({
  partida,
  naTela,
  workspace: Workspace,
  playStage: PlayStage,
  measureRound,
  onRestarted,
  comoConferiu,
}: Readonly<{
  partida: Partida
  naTela: AtividadeNaTela
  workspace: ComponentType<ActivityWorkspaceProps>
  playStage: ComponentType<ActivityPlayStageProps>
  measureRound: (stepId: string, round: TrainingRound) => void
  onRestarted?: (attemptId: string) => void
  comoConferiu?: { viewerId: string | null }
}>) {
  const {
    api,
    view,
    busy,
    message,
    setMessage,
    interactionDirty,
    versionConflict,
    reloadKey,
    current,
    run,
    attempt,
    open,
    step,
    progress,
    rounds,
  } = partida
  const jovem = ehJovem(naTela.faixa)
  const [saved, setSaved] = useState<Record<string, SavedProject>>({})
  const [guardado, setGuardado] = useState<EstadoDoGuardado>('guardado')
  const [projetoMudou, setProjetoMudou] = useState(false)
  const [comAjuda, setComAjuda] = useState(false)
  const [janela, setJanela] = useState<'falta' | 'fim' | 'semGuardar' | 'zerar' | null>(null)
  const respostaMudou = useRef(false)
  const pausada = attempt.state === 'paused'
  const etapas = etapasDaAtividade(
    view.content.steps,
    naTela.faixa,
    (id) => view.steps.find((entry) => entry.stepId === id)?.stage,
  )
  const etapa = (id: string) => etapas.find((entry) => entry.id === id)
  const posicao = etapas.findIndex((entry) => entry.id === current)
  const comProjeto = view.content.steps.some((item) => item.workspace.kind === 'project')

  const irPara = (id: string) => {
    setMessage(null)
    setJanela(null)
    setGuardado('guardado')
    partida.setCurrent(id)
  }

  const workspace = step?.workspace
  const projectStepId =
    workspace?.kind === 'project'
      ? step?.id
      : workspace?.kind === 'playtest'
        ? workspace.projectStepId
        : null
  const latest = projectStepId ? saved[projectStepId] : undefined

  // Retomar direto em "Jogar": busca a revisão salva do projeto jogado.
  const playtestStepId = workspace?.kind === 'playtest' ? workspace.projectStepId : null
  const semProjeto = playtestStepId !== null && !saved[playtestStepId]
  const [abertura, setAbertura] = useState({ vez: 0, falhou: false })
  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` é o "Tentar de novo"
  useEffect(() => {
    if (!playtestStepId || !semProjeto) return
    let viva = true
    api
      .loadProject(attempt.id, playtestStepId)
      .then(({ revision, text }) => {
        if (viva) setSaved((all) => ({ ...all, [playtestStepId]: { revision, sha256: '', text } }))
      })
      .catch(() => {
        if (viva) setAbertura((antes) => ({ ...antes, falhou: true }))
      })
    return () => {
      viva = false
    }
  }, [api, attempt.id, playtestStepId, semProjeto, abertura.vez])
  // O projeto jogado, lido uma vez por revisão (o palco remonta quando a revisão muda).
  const jogado = useMemo(
    () => (playtestStepId && latest && latest.revision > 0 ? JSON.parse(latest.text) : null),
    [playtestStepId, latest],
  )

  // Partida contada pelo jogo: na primeira rodada jogada da revisão atual, registra a partida
  // como a criança faria em "Joguei esta versão". Uma vez por (tentativa, etapa, revisão);
  // falhou, a próxima rodada tenta de novo. Nunca conclui nada sozinho.
  const playedByGame = useRef(new Set<string>())
  const partidaPendente =
    workspace?.kind === 'playtest' &&
    view.missing.some((item) => item.kind === 'playtest' && item.stepId === step?.id)
  const rodadaDoJogo = (round: TrainingRound) => {
    // Toda rodada nova conta na medição (também depois de concluir: "voltou para jogar?").
    if (step?.workspace.kind === 'playtest') measureRound(step.id, round)
    if (!open || !partidaPendente || busy || !step || !latest || latest.revision === 0) return
    const key = `${attempt.id}:${step.id}:${latest.revision}`
    if (playedByGame.current.has(key)) return
    playedByGame.current.add(key)
    void run(
      () =>
        api.declare(attempt.id, {
          stepId: step.id,
          criterionId: null,
          projectRevision: latest.revision,
          statement: 'Partida registrada pelo jogo',
          withSupport: comAjuda,
        }),
      'O jogo registrou a sua partida.',
    ).then((next) => {
      if (!next) playedByGame.current.delete(key)
    })
  }

  /** A resposta pela metade vai ao servidor antes. `null`: não foi, e a tela diz por quê. */
  const guardarAntes = async () => {
    respostaMudou.current = false
    return interactionDirty ? ((await partida.saveOnExit.current?.()) ?? null) : view
  }
  const sair = async () => {
    if (busy) return
    setJanela(null)
    if (await guardarAntes()) naTela.sair()
    // Com a atividade mudada em outra tela, a pergunta é outra: "Seguir de lá".
    else if (!respostaMudou.current) setJanela('semGuardar')
  }
  const recomecar = async () => {
    const agora = await guardarAntes()
    if (agora) {
      const next = await run(() => api.restart(agora.attempt.id, agora.attempt.version))
      if (next) onRestarted?.(next.attempt.id)
    }
    setJanela(null)
  }
  const concluir = async () => {
    // O projeto guardado depois da última leitura muda o que falta: pergunta ao servidor.
    const velha = view.steps.some(
      ({ stepId, latestRevision }) => (saved[stepId]?.revision ?? 0) > latestRevision,
    )
    const agora = velha ? await run(() => api.get(attempt.id)) : view
    if (!agora) return
    if (agora.missing.length) return setJanela('falta')
    const next = await run(() => api.complete(agora.attempt.id, agora.attempt.version))
    if (next?.attempt.state === 'completed') setJanela('fim')
  }

  /** O projeto ganhou uma revisão que esta etapa ainda não viu. */
  const versaoNova = !!latest && latest.revision > (progress?.latestRevision ?? 0)
  const depois = rounds.slice(posicao + 1).find((entry) => !entry.done)
  const pronta = (progress?.done || view.missing.length === 0) && !interactionDirty && !versaoNova
  const adiante = !open ? (
    <VoltarDaAtividade naTela={naTela} />
  ) : pausada ? (
    <Botao
      papel="seguir"
      icone={Play}
      ocupado={busy && 'Abrindo'}
      onClick={() => run(() => api.resume(attempt.id, attempt.version))}
    >
      Continuar
    </Botao>
  ) : !pronta ? undefined : view.missing.length && depois ? (
    <Botao papel="seguir" icone={ArrowRight} iconeNoFim onClick={() => irPara(depois.item.id)}>
      Próxima etapa
    </Botao>
  ) : (
    <Botao papel="terminar" ocupado={busy && 'Guardando'} onClick={concluir}>
      Concluir atividade
    </Botao>
  )

  const recado: RespostaFalada | null = pausada
    ? { texto: 'A atividade está em pausa. O que você fez está guardado.' }
    : guardado === 'falhou'
      ? { tipo: 'quase', texto: 'Não deu para guardar agora. O que você fez continua na tela.' }
      : message && !versionConflict
        ? { tipo: message.tone === 'error' ? 'quase' : 'certa', texto: message.text }
        : null

  const naEtapa = view.missing.find((item) => item.stepId === current)
  const fala = open && naEtapa ? oQueFalta(view, naEtapa, jovem) : null
  const varias = etapas.length > 1
  const moldura: MolduraDaAtividade = {
    barra: (
      <BarraDaAtividade
        nome={activityLearnerTitle(view.activityTitle)}
        lugar={
          varias
            ? `Etapa ${posicao + 1} de ${etapas.length}`
            : [
                ACTIVITY_FORMAT_LABELS[view.content.format],
                view.content.levels ? activityLevelsLabel(view.content.levels) : null,
              ]
                .filter(Boolean)
                .join(' · ')
        }
        etapas={etapas.map(({ cor: _, ...entry }, i) => ({
          ...entry,
          titulo: rounds[i]?.item.title,
          feita: rounds[i]?.done === true,
        }))}
        agora={current}
        abrir={irPara}
        desligadas={busy || interactionDirty}
        onSair={() => void sair()}
      >
        {open && !interactionDirty ? <Guardado estado={guardado} naBarra /> : null}
        {open && !pausada ? (
          <Botao
            papel="outro"
            icone={Pause}
            emPeNoCelular
            disabled={busy || interactionDirty}
            onClick={() => run(() => api.pause(attempt.id, attempt.version))}
          >
            Pausar
          </Botao>
        ) : null}
      </BarraDaAtividade>
    ),
    antes: varias ? step?.title : undefined,
    recado,
    adiante,
    apoios: (
      <>
        {step?.learnerDocument ? (
          <Botao
            como="a"
            papel="outro"
            icone={BookOpen}
            href={api.materialUrl(attempt.id, step.learnerDocument.materialId)}
            target="_blank"
            rel="noreferrer"
          >
            Ver as instruções
          </Botao>
        ) : null}
        {open && (workspace?.kind === 'project' || workspace?.kind === 'interactive') ? (
          <BotaoComFigura acao="recomecar" disabled={busy} onClick={() => setJanela('zerar')} />
        ) : null}
      </>
    ),
    avisos: (
      <>
        {open ? null : <Folha role="status">{comoTerminou(view, comProjeto)}</Folha>}
        {view.revisionWithdrawn ? (
          <Folha role="status">
            Esta atividade ganhou uma versão nova. Você continua nesta, com tudo o que já fez.
          </Folha>
        ) : null}
        <ComputingAssessmentReview view={view} />
      </>
    ),
    depois:
      open && step ? (
        <OQueVoceConseguiu
          desligados={busy || pausada || (projectStepId !== null && !latest)}
          itens={view.missing.flatMap((item) =>
            item.stepId === current && item.kind === 'learner_declaration' && item.criterionId
              ? [{ criterionId: item.criterionId, texto: oQueFalta(view, item, jovem) }]
              : [],
          )}
          onConsegui={(criterionId) =>
            run(() =>
              api.declare(attempt.id, {
                stepId: step.id,
                criterionId,
                projectRevision: projectStepId ? (latest?.revision ?? null) : null,
                statement: 'Consegui',
                withSupport: comAjuda,
              }),
            )
          }
        />
      ) : null,
  }

  const jogar = view.content.steps.find((item) => item.workspace.kind === 'playtest')
  const pendente = view.missing.find((item) => item.stepId !== current) ?? view.missing[0]
  const chave = `${attempt.id}:${current}:${reloadKey}`
  return (
    <>
      {!step || !workspace ? null : workspace.kind === 'interactive' ? (
        <ActivityInteractiveWorkspace
          key={chave}
          attemptId={attempt.id}
          stepId={step.id}
          expectedVersion={attempt.version}
          interaction={workspace.interaction}
          response={view.interactions?.find((item) => item.stepId === step.id)}
          api={api}
          readOnly={!open || pausada}
          feedbackMode={partida.feedbackMode}
          busy={busy}
          onView={partida.setView}
          onBusy={partida.setBusy}
          onDirty={(mudou) => {
            if (mudou) setMessage(null)
            partida.setInteractionDirty(mudou)
          }}
          onConflict={() => {
            respostaMudou.current = true
          }}
          saveOnExit={partida.saveOnExit}
          comoConferiu={comoConferiu}
          moldura={moldura}
          // Uma rodada de jogo no meio de uma atividade de outras etapas.
          tela={{
            barra: () => moldura.barra,
            adiante,
            falha: recado?.tipo === 'quase' ? { texto: recado.texto } : null,
            comDesfazer: true,
          }}
        />
      ) : workspace.kind === 'project' ? (
        <EtapaDeMontar
          moldura={moldura}
          fala={fala ?? step.title}
          conferidos={view.checks.filter((check) => check.stepId === projectStepId)}
          criterios={view.content.criteria}
          ocupado={busy}
          aberta={open && !pausada && workspace.tool === 'studio'}
          onConferir={() => {
            if (!latest || latest.revision === 0)
              setMessage({ tone: 'info', text: 'Mude alguma coisa para poder conferir.' })
            else
              void run(
                () => api.verify(attempt.id, step.id, latest),
                'Pronto! Veja embaixo o que já funciona.',
              )
          }}
        >
          {workspace.tool === 'studio' ? (
            <Workspace
              key={chave}
              attemptId={attempt.id}
              stepId={step.id}
              tool={workspace.tool}
              api={api}
              readOnly={!open}
              studio={view.content.studio}
              onRevision={(revision) => setSaved((all) => ({ ...all, [step.id]: revision }))}
              onConflict={() => setProjetoMudou(true)}
              onEstado={setGuardado}
            />
          ) : (
            <p role="status">
              Esta etapa usa uma ferramenta que ainda não abre aqui. O que você fez está guardado.
            </p>
          )}
        </EtapaDeMontar>
      ) : workspace.kind === 'playtest' ? (
        <EtapaDeJogar
          moldura={moldura}
          fala={fala ?? step.title}
          jovem={jovem}
          jogo={
            latest && jogado ? (
              <PlayStage
                key={`${attempt.id}:${step.id}:${projectStepId}:${latest.revision}`}
                project={jogado}
                title={activityLearnerTitle(view.activityTitle)}
                onRoundPlayed={rodadaDoJogo}
              />
            ) : null
          }
          semVersao={
            jogado
              ? null
              : latest
                ? 'montar'
                : abertura.falhou
                  ? { tentar: () => setAbertura(({ vez }) => ({ vez: vez + 1, falhou: false })) }
                  : 'abrindo'
          }
          comAjuda={comAjuda}
          onAjuda={setComAjuda}
          ocupado={busy}
          aberta={open && !pausada}
          onMudarOsBlocos={open ? () => irPara(workspace.projectStepId) : undefined}
          onJoguei={() => {
            if (latest)
              void run(
                () =>
                  api.declare(attempt.id, {
                    stepId: step.id,
                    criterionId: null,
                    projectRevision: latest.revision,
                    statement: 'Joguei',
                    withSupport: comAjuda,
                  }),
                'Partida registrada.',
              )
          }}
        />
      ) : workspace.kind === 'reflection' ? (
        <EtapaDeContar
          key={step.id}
          moldura={moldura}
          fala={fala ?? step.title}
          frases={workspace.statements ?? []}
          soRespostas={!comProjeto}
          jaContou={pronta && !pausada}
          falar={naTela.falar}
          comAjuda={comAjuda}
          onAjuda={setComAjuda}
          ocupado={busy}
          aberta={open && !pausada}
          onContar={async (relato) => {
            const next = await run(
              () =>
                api.declare(attempt.id, {
                  stepId: step.id,
                  criterionId: null,
                  projectRevision: null,
                  statement: relato,
                  withSupport: comAjuda,
                }),
              'Guardado!',
            )
            if (next?.missing.length && !next.missing.some((item) => item.stepId === step.id))
              setJanela('falta')
            return next !== null
          }}
        />
      ) : (
        <TelaDaAtividade moldura={moldura} fala={step.title}>
          {null}
        </TelaDaAtividade>
      )}

      {versionConflict ? (
        <MudouEmOutroLugar ocupado={busy} onSeguir={partida.seguirDeLa} />
      ) : projetoMudou ? (
        <MudouEmOutroLugar
          frase="O que você fez lá está guardado. Seguindo de lá, o que mudou nesta tela sai."
          ocupado={busy}
          onSeguir={async () => {
            const seguiu = await partida.seguirDeLa()
            if (seguiu) {
              setProjetoMudou(false)
              setGuardado('guardado')
            }
            return seguiu
          }}
        />
      ) : janela === 'falta' && pendente ? (
        <FaltaUmaParte
          item={pendente}
          etapa={etapa(pendente.stepId)?.nome ?? 'Continuar'}
          so={view.missing.length === 1}
          jovem={jovem}
          onIr={() => irPara(pendente.stepId)}
          onFechar={() => setJanela(null)}
        />
      ) : janela === 'fim' ? (
        <FimDaAtividade
          naTela={naTela}
          comProjeto={comProjeto}
          onVer={() => irPara(jogar?.id ?? current)}
        />
      ) : janela === 'zerar' ? (
        <RecomecarDoZero
          ocupado={busy}
          onFicar={() => setJanela(null)}
          onRecomecar={() => void recomecar()}
        />
      ) : janela === 'semGuardar' ? (
        <SairSemGuardar
          onTentar={() => void sair()}
          onSair={naTela.sair}
          onFicar={() => setJanela(null)}
        />
      ) : null}
    </>
  )
}
