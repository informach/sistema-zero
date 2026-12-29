'use client'

import {
  type LearningAnswers,
  type ProjectPlayActivity,
  projectPlayComplete,
} from '@sistemazero/core/learning'
import {
  projectUses3DArrows,
  StudioProjectPlayer,
  useTouchInput,
  VirtualGamepad,
} from '@sistemazero/studio/player'
import { sanitizeProjectForHost } from '@sistemazero/studio/project-validation'
import { Botao, BotaoComFigura, RotuloDaAtividade, usePecasDoKids } from '@sistemazero/ui/kids'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Check, Expand, Gamepad2, Minimize2, RotateCcw } from 'lucide-react'
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { inertOutside } from '../lib/inert-outside'
import { useReportActivityExpanded } from '../lib/lesson-activity-expansion'
import { BotaoDaBarra } from './atividade/botao'
import { useLearningPresentation } from './learning-execution-context'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'
import { EXPANDED_EXIT_ATTR, LESSON_FLOAT_ROOT_ATTR, LessonVideoToggle } from './lesson-video-float'

export function clickedProjectPlayTarget(
  activity: ProjectPlayActivity,
  message: unknown,
): string | null {
  if (typeof message !== 'object' || message === null || !('type' in message)) return null
  if (message.type !== 'sz:g2d:group-click' || !('x' in message) || !('y' in message)) return null
  const x = message.x
  const y = message.y
  if (typeof x !== 'number' || typeof y !== 'number') return null
  const target = activity.targets.find(
    (item) => x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height,
  )
  return target?.id ?? null
}

function foundIds(activity: ProjectPlayActivity, answers: LearningAnswers): string[] {
  const saved = answers.foundTargets
  return Array.isArray(saved)
    ? activity.targets.filter((target) => saved.includes(target.id)).map((target) => target.id)
    : []
}

export function ProjectPlayActivityView({
  activity,
  answers,
  onChange,
  header,
  children,
}: {
  activity: ProjectPlayActivity
  answers: LearningAnswers
  onChange: (answers: LearningAnswers) => void
  header?: ReactNode
  children?: ReactNode
}) {
  const { voltarDaAmpliacao } = useLessonCopy()
  const presentation = useLearningPresentation()
  const faisca = useLessonPlayer()?.creatorBand === 'faisca'
  const touch = useTouchInput()
  const iframe = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [inlineHeight, setInlineHeight] = useState<number | null>(null)
  const expanded = inlineHeight !== null
  const [round, setRound] = useState(0)
  const roundFound = useRef<string[]>([])
  const readyWindow = useRef<MessageEventSource | null>(null)
  const workspace = useModalA11y<HTMLElement>({
    open: expanded,
    onClose: () => setInlineHeight(null),
    // O vídeo flutuante da aula entra no Tab da tela ampliada.
    companions: true,
  })
  const current = useRef({ answers, onChange })
  current.current = { answers, onChange }
  // Preso na montagem (11/10/2026): o projeto chega com identidade NOVA a cada `router.refresh()`
  // da aula, e com `useMemo` o player recebia outro objeto e remontava o iframe, reiniciando o jogo
  // no meio da partida. Conteúdo novo de verdade muda a revisão do bloco, que está na `key` do pai.
  const [project] = useState(() => {
    try {
      return sanitizeProjectForHost(activity.project)
    } catch {
      return null
    }
  })
  const placar =
    usePecasDoKids() && activity.completion === 'participation' && project?.id === 'guarda-estrelas'
  const [estrelas, contar] = useState(0)
  const [conferiu, conferir] = useState(false)
  const [dica, mostrarDica] = useState(false)
  const [uses3DArrows] = useState(() => projectUses3DArrows(project?.ir ?? null))
  const sendPointer = useCallback(
    (target: ProjectPlayActivity['targets'][number]) => {
      iframe.current?.contentWindow?.postMessage(
        {
          type: 'sz:pointer-at',
          x: target.x + target.width / 2,
          y: target.y + target.height / 2,
          w: activity.stage.width,
          h: activity.stage.height,
        },
        '*',
      )
    },
    [activity.stage.width, activity.stage.height],
  )

  const recordParticipation = useCallback(() => {
    if (
      activity.completion !== 'participation' ||
      projectPlayComplete(activity, current.current.answers)
    )
      return
    const next = { ...current.current.answers, participated: true }
    current.current.answers = next
    current.current.onChange(next)
  }, [activity])

  useEffect(() => {
    const receive = (event: MessageEvent<unknown>) => {
      if (!iframe.current?.contentWindow || event.source !== iframe.current.contentWindow) return
      if (typeof event.data !== 'object' || event.data === null || !('type' in event.data)) return
      if (placar && event.data.type === 'sz:cena-viva-placar') {
        const valor = 'estrelas' in event.data ? event.data.estrelas : null
        if (typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0 && valor <= 3) {
          contar(valor)
          conferir(false)
          mostrarDica(false)
        }
        return
      }
      if (event.data.type === 'sz:escape') {
        setInlineHeight(null)
        return
      }
      if (activity.completion === 'participation') {
        if (event.data.type === 'sz:game-interaction') recordParticipation()
        return
      }
      if (event.data.type === 'sz:g2d:ready') {
        if (readyWindow.current === event.source) return
        readyWindow.current = event.source
        setReady(true)
        // Só a retomada restaura os achados. Jogar de novo começa uma partida vazia.
        roundFound.current = round === 0 ? foundIds(activity, current.current.answers) : []
        for (const id of roundFound.current) {
          const target = activity.targets.find((item) => item.id === id)
          if (target) sendPointer(target)
        }
        return
      }
      const id = clickedProjectPlayTarget(activity, event.data)
      if (!id || roundFound.current.includes(id)) return
      roundFound.current = [...roundFound.current, id]
      // Depois da primeira vitória, brincar novamente não desfaz a conclusão
      // nem altera a tentativa que pode ainda estar sendo salva no servidor.
      if (projectPlayComplete(activity, current.current.answers)) return
      const next = { ...current.current.answers, foundTargets: roundFound.current }
      current.current.answers = next
      current.current.onChange(next)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [activity, sendPointer, round, recordParticipation, placar])

  useReportActivityExpanded(expanded)
  useEffect(() => {
    if (!expanded || !workspace.current) return
    // O iframe tem navegação de teclado própria. Inert impede que o Tab saia
    // dele e alcance controles da aula que ficaram escondidos sob o modo ampliado.
    // O lugar do vídeo da parte fica de fora: é ele que flutua por cima do jogo.
    return inertOutside(workspace.current, `[${LESSON_FLOAT_ROOT_ATTR}]`)
  }, [expanded, workspace])

  function restart() {
    contar(0)
    conferir(false)
    mostrarDica(false)
    roundFound.current = []
    readyWindow.current = null
    setReady(false)
    setFailed(false)
    setRound((value) => value + 1)
    if (
      activity.completion !== 'participation' &&
      !projectPlayComplete(activity, current.current.answers)
    ) {
      const next = { ...current.current.answers, foundTargets: [] }
      current.current.answers = next
      current.current.onChange(next)
    }
  }

  if (!project) return <p role="alert">Não foi possível abrir este jogo.</p>

  return (
    // O espaçamento entre blocos pertence ao wrapper, não à seção fixa ampliada.
    <div style={{ minHeight: inlineHeight ?? undefined }}>
      <section
        ref={workspace}
        {...(expanded ? { role: 'dialog', 'aria-modal': true, tabIndex: -1 } : { role: 'region' })}
        aria-label={expanded ? 'Jogo ampliado' : 'Jogo pronto para brincar'}
        className={`sz-lesson-activity sz-project-play-workspace${expanded ? ' sz-activity-workspace--expanded' : ''}`}
      >
        <div className="sz-activity-workspace-card sz-project-play-card">
          {/* Título e ações na MESMA linha, como na cena e no Estúdio; quebra só sem espaço. */}
          <div className="sz-project-play-header">
            <div className="sz-project-play-heading">
              {placar ? (
                <>
                  <div aria-hidden="true">
                    <RotuloDaAtividade icone={Gamepad2} cor="verde">
                      Jogue
                    </RotuloDaAtividade>
                  </div>
                  <div className="sr-only">{header}</div>
                </>
              ) : (
                header
              )}
            </div>
            <div className="sz-project-play-actions">
              <LessonVideoToggle expanded={expanded} className="min-h-11" />
              {!placar && (
                <BotaoDaBarra icone={RotateCcw} disabled={!ready && !failed} onClick={restart}>
                  Jogar de novo
                </BotaoDaBarra>
              )}
              <BotaoDaBarra
                icone={expanded ? Minimize2 : Expand}
                aria-expanded={expanded}
                hidden={presentation.keepLessonVisible}
                // O vídeo flutuante da aula começa abaixo da saída, nunca por cima dela.
                {...(expanded ? { [EXPANDED_EXIT_ATTR]: '' } : {})}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true })
                  setInlineHeight(expanded ? null : (workspace.current?.offsetHeight ?? 0))
                }}
              >
                {expanded ? voltarDaAmpliacao : 'Ampliar jogo'}
              </BotaoDaBarra>
            </div>
          </div>
          <div className="sz-project-play-stage-area">
            <div
              className="sz-project-play-stage overflow-hidden rounded-xl border border-border bg-card"
              style={
                {
                  aspectRatio: `${activity.stage.width} / ${activity.stage.height}`,
                  '--sz-stage-aspect': activity.stage.width / activity.stage.height,
                } as CSSProperties
              }
            >
              <StudioProjectPlayer
                key={round}
                ref={iframe}
                tabIndex={0}
                project={project}
                originAdapter={presentation.projectOriginAdapter}
                title={project.name}
                // A aula manda tocar na bandeira verde: antes do toque, nada acontece.
                waitForFlag
                onError={() => setFailed(true)}
                onReady={() => setReady(true)}
              />
            </div>
          </div>
          {faisca && touch && uses3DArrows && ready && !failed && (
            <VirtualGamepad
              directionBar
              onTrustedPress={recordParticipation}
              onInput={(input) =>
                iframe.current?.contentWindow?.postMessage({ type: 'sz:gamepad', ...input }, '*')
              }
            />
          )}
          {failed && (
            <p role="alert">
              Não foi possível carregar o jogo. Aperte Jogar de novo para tentar novamente.
            </p>
          )}
          {placar && (
            <div className="kz-experimento">
              <p className="kz-nome text-center" aria-live="polite">
                {['Toque na estrela.', 'Mais duas!', 'Só mais uma!', 'Placar cheio!'][estrelas]}
              </p>
              <div className="kz-experimento__acoes">
                {estrelas < 3 && (
                  <Botao papel="outro" aria-expanded={dica} onClick={() => mostrarDica(!dica)}>
                    Dica
                  </Botao>
                )}
                <BotaoComFigura acao="recomecar" disabled={!ready && !failed} onClick={restart} />
                {!conferiu && estrelas < 3 && (
                  <Botao papel="terminar" icone={Check} onClick={() => conferir(true)}>
                    Conferir
                  </Botao>
                )}
              </div>
              {dica && (
                <p className="kz-apoio">
                  Toque na bandeira verde para começar. A estrela soma um ponto. O pássaro tira um.
                </p>
              )}
              {(conferiu || estrelas === 3) && (
                <div
                  role="status"
                  className="kz-experimento__resposta"
                  data-acerto={estrelas === 3}
                >
                  {estrelas === 3 ? (
                    <>
                      <strong>Isso!</strong> Três estrelas no placar.
                    </>
                  ) : (
                    <>
                      <strong>Quase!</strong>{' '}
                      {
                        ['Faltam três estrelas.', 'Faltam duas estrelas.', 'Falta uma estrela.'][
                          estrelas
                        ]
                      }
                      <Botao papel="denovo" onClick={() => conferir(false)}>
                        Tentar de novo
                      </Botao>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {children}
        </div>
      </section>
    </div>
  )
}
