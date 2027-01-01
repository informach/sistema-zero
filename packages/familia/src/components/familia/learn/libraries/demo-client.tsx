'use client'

import type { GuardianActivityDemo } from '@sistemazero/core/activity-guidance'
import type { ActivityInteractionState } from '@sistemazero/core/activity-interactions'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import {
  ActivityRequestError,
  createGuardianDemoApi,
  type SavedProject,
} from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import {
  type ActivityProjectSource,
  ActivityStudioEditor,
  ActivityStudioPlayStage,
} from '@sistemazero/member-shell/components/activity-library/activity-studio-workspace'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { triggerDownload } from '@sistemazero/studio/project-download'
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { LibraryChild } from '@/lib/activity-libraries'
import { cn } from '@/lib/cn'

const loadFields = () =>
  import('@sistemazero/member-shell/components/activity-library/demo-interaction-fields')
type Fields = Awaited<ReturnType<typeof loadFields>>

const demoDate = (instant: string | null) =>
  instant
    ? new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(instant))
    : 'o prazo informado na sua conta'

function liveDemoDeadlines(capabilities: GuardianActivityDemo['capabilities']): number[] {
  return [
    capabilities.canEdit || capabilities.canExecute ? capabilities.editUntil : null,
    capabilities.canRead || capabilities.canExport ? capabilities.readUntil : null,
  ]
    .filter((value): value is string => value !== null)
    .map(Date.parse)
}
const staleDemoCapabilities = (capabilities: GuardianActivityDemo['capabilities']) =>
  liveDemoDeadlines(capabilities).some((deadline) => deadline <= Date.now())

// A demonstração do responsável não tem o botão Conferir da partida da criança.
function instrucaoDaDemonstracao(prompt: string) {
  return prompt === 'Faça suas escolhas e toque em Conferir. Dá para mudar e tentar de novo.'
    ? 'Faça suas escolhas. Você pode mudar de ideia e tentar de novo.'
    : prompt
}

const FAILURE = 'Não deu para abrir a atividade agora. Tente de novo.'
const errorText = (error: unknown) =>
  error instanceof ActivityRequestError ? error.message : FAILURE

const EXTENSIONS: Record<string, string> = {
  'application/json': 'json',
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'text/html': 'html',
  'text/plain': 'txt',
}
/** Nome do arquivo baixado: o título da etapa sem acento nem símbolo e a extensão do tipo. */
export function materialFileName(title: string, mime: string) {
  const base =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'instrucoes'
  const extension = EXTENSIONS[mime.split(';')[0]?.trim() ?? '']
  return extension ? `${base}.${extension}` : base
}

/**
 * "Experimentar como adulto" (proposta Família, Etapa 3): a demonstração é do responsável, na
 * própria conta. Abre a versão para casa: o Estúdio salva revisões do adulto; desafios interativos
 * permitem explorar localmente, sem salvar respostas. Não há conferência, jogada registrada,
 * conclusão nem progresso: nada aqui conta como trabalho da criança. O servidor decide o acesso.
 */
type DemoProps = Readonly<{
  viewerId: string
  child: LibraryChild
  revisionId: string
  variantId: string | null
  backHref: string
}>

export function DemoClient(props: DemoProps) {
  const scope = `${props.viewerId}:${props.child.id}:${props.revisionId}:${props.variantId ?? ''}`
  return <CurrentDemoClient key={scope} {...props} />
}

function CurrentDemoClient({ viewerId, child, revisionId, variantId, backHref }: DemoProps) {
  const api = useMemo(
    () => createGuardianDemoApi(`/api/familia/children/${child.id}/bibliotecas`, viewerId),
    [child.id, viewerId],
  )
  const [demo, setDemo] = useState<GuardianActivityDemo | null>(null)
  const [fields, setFields] = useState<Fields | null>(null)
  const currentDemoId = useRef<string | null>(null)
  currentDemoId.current = demo?.demoId ?? null
  const [failure, setFailure] = useState<string | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const [saved, setSaved] = useState<Record<string, SavedProject>>({})
  // Adult exploration is local to this document, never an interaction in a child's attempt.
  const [interactiveWork, setInteractiveWork] = useState<Record<string, ActivityInteractionState>>(
    {},
  )
  const [conflict, setConflict] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [closed, setClosed] = useState(false)
  const closedSession = useRef(false)
  const [playProject, setPlayProject] = useState<{ target: object; saved: SavedProject } | null>(
    null,
  )
  const [playFailure, setPlayFailure] = useState<string | null>(null)
  const [playRetry, setPlayRetry] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [checking, setChecking] = useState(false)
  const refreshSequence = useRef(0)
  const opening = useRef<AbortController | null>(null)
  const captureRequest = useLearningRequestInstance(
    `${viewerId}:${child.id}:${revisionId}:${variantId ?? ''}`,
    () => {
      opening.current?.abort()
      closedSession.current = true
      setClosed(true)
      setDemo(null)
      setSaved({})
      setInteractiveWork({})
      setPlayProject(null)
      setPlayFailure(null)
      setMessage(null)
      setFailure(null)
    },
    'sz:familia:session-change',
  )

  const open = useCallback(async () => {
    const currentRequest = captureRequest()
    if (closed || !currentRequest()) return
    const sequence = ++refreshSequence.current
    opening.current?.abort()
    const controller = new AbortController()
    opening.current = controller
    setChecking(true)
    try {
      const active = () =>
        !controller.signal.aborted && currentRequest() && sequence === refreshSequence.current
      // Na retomada os controles podem baixar durante a validação do conteúdo.
      let controls: Promise<Fields | null> | undefined
      const loadControls = () => {
        if (active()) controls ??= loadFields().catch(() => null)
      }
      const { demo: existing } = await api.resume(
        revisionId,
        variantId,
        controller.signal,
        loadControls,
      )
      if (!active()) return
      // Na primeira visita, enviar a gravação antes de disputar a thread do
      // navegador com o código dos controles. A resposta continua obrigatória.
      const openingWork =
        existing === null ? api.open(revisionId, variantId, active, controller.signal) : existing
      if (existing === null) loadControls()
      const opened = await openingWork
      if (!active()) return
      // Na retomada já sabemos se a atividade precisa de controles.
      if (opened.content.steps.some((item) => item.workspace?.kind === 'interactive')) {
        const loaded = await (controls ?? loadFields())
        if (!active()) return
        if (!loaded) throw new Error(FAILURE)
        setFields(loaded)
      }
      setFailure(null)
      setSaved({})
      setInteractiveWork({})
      setPlayProject(null)
      setPlayRetry((value) => value + 1)
      setDemo(opened)
      setCurrent((value) => value ?? opened.content.steps[0]?.id ?? null)
    } catch (error) {
      controller.abort()
      if (currentRequest() && sequence === refreshSequence.current) setFailure(errorText(error))
    } finally {
      if (opening.current === controller) opening.current = null
      if (currentRequest() && sequence === refreshSequence.current) setChecking(false)
    }
  }, [api, revisionId, variantId, closed, captureRequest])
  useLayoutEffect(() => {
    void open()
    return () => opening.current?.abort()
  }, [open])

  const onRevision = useCallback(
    (ownerDemoId: string, stepId: string, revision: SavedProject) => {
      if (ownerDemoId === currentDemoId.current && !closedSession.current && captureRequest()())
        setSaved((all) => ({ ...all, [stepId]: revision }))
    },
    [captureRequest],
  )

  const step = demo?.content.steps.find((item) => item.id === current)
  const workspace = step?.workspace
  const learnerDocument = step?.learnerDocument
  const demoId = demo?.demoId ?? null
  const projectStepId =
    workspace?.kind === 'project'
      ? (step?.id ?? null)
      : workspace?.kind === 'playtest'
        ? workspace.projectStepId
        : null
  const playtestStepId = workspace?.kind === 'playtest' ? workspace.projectStepId : null
  const playTarget = useMemo(
    () => ({ demoId, projectStepId: playtestStepId, stepId: current, retry: playRetry }),
    [demoId, playtestStepId, current, playRetry],
  )
  const currentPlay = playProject?.target === playTarget ? playProject.saved : null
  const savedProject = projectStepId ? saved[projectStepId] : undefined
  const latest =
    currentPlay && savedProject && savedProject.revision > currentPlay.revision
      ? savedProject
      : currentPlay
  // Every play-step entry and retry reads the committed project afresh.
  useEffect(() => {
    if (!playTarget.demoId || !playTarget.projectStepId || closed || !demo?.capabilities.canExecute)
      return
    setPlayProject(null)
    setPlayFailure(null)
    let alive = true
    const currentRequest = captureRequest()
    api
      .loadProject(playTarget.demoId, playTarget.projectStepId)
      .then((loaded) => {
        if (alive && currentRequest())
          setPlayProject({
            target: playTarget,
            saved: { revision: loaded.revision, sha256: '', text: loaded.text },
          })
      })
      .catch((error) => {
        if (alive && currentRequest()) setPlayFailure(errorText(error))
      })
    return () => {
      alive = false
    }
  }, [api, playTarget, closed, demo?.capabilities.canExecute, captureRequest])

  // O material pede o cabeçalho da conta, então vem por fetch e é BAIXADO (`download`): aberto
  // como página da mesma origem, um documento HTML rodaria fora da caixa de areia do BFF.
  const [downloading, setDownloading] = useState(false)
  const downloadMaterial = useCallback(
    async (materialId: string, title: string) => {
      const currentRequest = captureRequest()
      if (!demoId || closed || !currentRequest()) return
      setDownloading(true)
      setMessage(null)
      try {
        const blob = await api.material(demoId, materialId)
        if (!currentRequest()) return
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = materialFileName(title, blob.type)
        link.rel = 'noopener'
        document.body.append(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 60_000)
      } catch (error) {
        if (currentRequest()) setMessage(errorText(error))
      } finally {
        if (currentRequest()) setDownloading(false)
      }
    },
    [api, demoId, closed, captureRequest],
  )

  const exportProject = useCallback(async () => {
    const currentRequest = captureRequest()
    if (!demo || !projectStepId || !demo.capabilities.canExport || closed || !currentRequest())
      return
    setExporting(true)
    setMessage(null)
    try {
      const loaded = await api.loadProject(demo.demoId, projectStepId)
      if (!currentRequest()) return
      if (loaded.revision < 1) {
        setMessage('Salve uma mudança antes de baixar seu projeto.')
        return
      }
      // Preserve the exact saved snapshot in the native, re-importable Studio format.
      triggerDownload(
        new Blob([loaded.text], { type: 'application/json' }),
        materialFileName(demo.content.title, 'application/json').replace(
          /\.json$/,
          '.szproject.json',
        ),
      )
    } catch (error) {
      if (currentRequest()) setMessage(errorText(error))
    } finally {
      if (currentRequest()) setExporting(false)
    }
  }, [api, demo, projectStepId, closed, captureRequest])

  // Requalify at the original commercial deadline and when this document regains focus.
  useEffect(() => {
    if (!demo || closed) return
    let pending: AbortController | undefined
    const refresh = async (deadlineReached = false) => {
      if (pending && !deadlineReached) return
      pending?.abort()
      const controller = new AbortController()
      pending = controller
      const currentRequest = captureRequest()
      const sequence = ++refreshSequence.current
      setChecking(true)
      try {
        const next = await api.get(demo.demoId, controller.signal)
        if (staleDemoCapabilities(next.capabilities))
          throw new Error('Não deu para conferir o prazo do trabalho. Tente de novo.')
        if (!controller.signal.aborted && currentRequest() && sequence === refreshSequence.current)
          setDemo(next)
      } catch (error) {
        if (!controller.signal.aborted && currentRequest() && sequence === refreshSequence.current)
          setFailure(errorText(error))
      } finally {
        if (pending === controller) pending = undefined
        if (!controller.signal.aborted && currentRequest() && sequence === refreshSequence.current)
          setChecking(false)
      }
    }
    const deadlines = liveDemoDeadlines(demo.capabilities)
    const timer = deadlines.length
      ? setTimeout(
          () => void refresh(true),
          Math.max(0, Math.min(Math.min(...deadlines) - Date.now() + 1, 2_147_000_000)),
        )
      : null
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => {
      pending?.abort()
      if (timer !== null) clearTimeout(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [api, demo, closed, captureRequest])

  const stepId = workspace?.kind === 'project' ? (step?.id ?? null) : null
  const source = useMemo<ActivityProjectSource | null>(
    () =>
      demoId && stepId
        ? {
            key: `${demoId}:${stepId}`,
            load: () => api.loadProject(demoId, stepId),
            save: (expectedRevision, project, operationId) =>
              api.saveProject(demoId, stepId, expectedRevision, project, operationId),
          }
        : null,
    [api, demoId, stepId],
  )

  if (closed)
    return (
      <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
        <p>A sessão mudou. Abra a atividade de novo para continuar.</p>
        <a href={backHref} className="sz-btn-outline">
          Voltar para as bibliotecas
        </a>
      </section>
    )
  if (checking)
    return (
      <p role="status" aria-busy="true">
        Conferindo o acesso ao seu trabalho...
      </p>
    )

  if (failure)
    return (
      <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
        <p>{failure}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sz-btn" onClick={() => void open()}>
            Tentar novamente
          </button>
          <a href={backHref} className="sz-btn-outline">
            Voltar para as bibliotecas
          </a>
        </div>
      </section>
    )
  if (!demo)
    return (
      <p role="status" aria-busy="true">
        Abrindo a atividade...
      </p>
    )

  if (staleDemoCapabilities(demo.capabilities))
    return (
      <p role="status" aria-busy="true">
        Conferindo o prazo do seu trabalho...
      </p>
    )

  if (!demo.capabilities.canRead)
    return (
      <section role="status" className="sz-card flex flex-col items-start gap-3 p-6">
        <p>Este trabalho não está disponível para consulta agora.</p>
        <a href={backHref} className="sz-btn-outline">
          Voltar para as bibliotecas
        </a>
      </section>
    )

  return (
    <section className="flex flex-col gap-4" aria-labelledby="demonstracao-titulo">
      <header className="flex flex-col gap-2">
        <span className="sz-kicker">Atividade da biblioteca de {child.name}</span>
        <h2 id="demonstracao-titulo" className="sz-h3">
          {activityLearnerTitle(demo.content.title)}
        </h2>
        <p className="sz-card-sm p-3 text-sm">
          Você está experimentando como adulto. Nada daqui conta como trabalho de {child.name}: não
          vira tentativa, conclusão nem progresso, e {child.name} não vê o que você fizer.
        </p>
      </header>

      {demo.capabilities.state === 'continuity' ? (
        <p role="status" className="sz-card-sm p-3 text-sm">
          {demo.content.modality === 'interactive' ? (
            <>
              {demo.capabilities.canEdit && demo.capabilities.canExecute
                ? `Seu acesso terminou. Você pode continuar explorando este desafio até ${demoDate(demo.capabilities.editUntil)}.`
                : 'O prazo para explorar terminou. O desafio está disponível somente para consulta.'}{' '}
              Você pode consultar esta demonstração até {demoDate(demo.capabilities.readUntil)}.
            </>
          ) : (
            <>
              {demo.capabilities.canEdit
                ? `Seu acesso terminou. Você pode continuar editando este trabalho até ${demoDate(demo.capabilities.editUntil)}.`
                : 'O prazo para editar terminou. Seu trabalho está disponível somente para consulta.'}{' '}
              Você pode consultar e baixar o que salvou até {demoDate(demo.capabilities.readUntil)}.
            </>
          )}
        </p>
      ) : null}

      {demo.revisionCurrent ? null : (
        <p role="status" className="sz-card-sm p-3 text-sm">
          {demo.content.modality === 'interactive'
            ? 'Esta atividade ganhou uma versão nova. Você está explorando a versão que abriu.'
            : 'Esta atividade ganhou uma versão nova. Você continua nesta, com o que já salvou.'}
        </p>
      )}
      {conflict ? (
        <p role="alert" className="sz-card-sm p-3 text-sm">
          O projeto foi salvo em outra tela. Recarregue a página para continuar de onde parou.
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="sz-card-sm p-3 text-sm">
          {message}
        </p>
      ) : null}

      <nav aria-label="Etapas da atividade">
        <ol className="flex flex-wrap gap-2">
          {demo.content.steps.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === current ? 'step' : undefined}
                className={cn('sz-chip min-h-11 px-4', item.id === current && 'sz-chip-acao')}
                onClick={() => {
                  if (item.id !== current) {
                    setPlayProject(null)
                    setPlayFailure(null)
                  }
                  setCurrent(item.id)
                  setMessage(null)
                }}
              >
                {index + 1}. {item.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {step ? (
        <div className="sz-card flex flex-col gap-3 p-5">
          <h3 className="sz-h4">{step.title}</h3>
          {learnerDocument ? (
            <button
              type="button"
              className="self-start text-sm underline"
              disabled={downloading || !demo.capabilities.canRead}
              aria-busy={downloading}
              onClick={() => void downloadMaterial(learnerDocument.materialId, step.title)}
            >
              {downloading ? 'Baixando as instruções...' : 'Baixar as instruções desta etapa'}
            </button>
          ) : null}

          {workspace?.kind === 'interactive' && fields ? (
            <Suspense fallback={<p role="status">Abrindo a atividade...</p>}>
              <div className="flex flex-col gap-3">
                <p className="text-base leading-relaxed">
                  {instrucaoDaDemonstracao(workspace.interaction.prompt)}
                </p>
                {workspace.interaction.hints.length ? (
                  <details className="sz-card-sm p-3 text-sm">
                    <summary className="cursor-pointer font-semibold">
                      Uma ajuda para explorar
                    </summary>
                    <ul className="mt-3 list-disc space-y-2 pl-5">
                      {workspace.interaction.hints.map((hint, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: dicas editoriais são texto estático e podem repetir.
                        <li key={index}>{hint}</li>
                      ))}
                    </ul>
                  </details>
                ) : null}
                <fields.DemoInteractionFields
                  id={`demo-${demo.demoId}-${step.id}`}
                  interaction={workspace.interaction}
                  state={interactiveWork[step.id]}
                  disabled={!demo.capabilities.canEdit || !demo.capabilities.canExecute}
                  onChange={(state) => {
                    if (
                      closedSession.current ||
                      !captureRequest()() ||
                      !demo.capabilities.canEdit ||
                      !demo.capabilities.canExecute
                    )
                      return
                    setInteractiveWork((all) => ({ ...all, [step.id]: state }))
                  }}
                />
                <p className="text-sm text-muted-foreground">
                  Esta demonstração permite explorar as opções. As respostas não são conferidas nem
                  salvas; suas escolhas ficam apenas nesta tela.
                </p>
              </div>
            </Suspense>
          ) : null}

          {workspace?.kind === 'project' ? (
            workspace.tool === 'studio' && source ? (
              <ActivityStudioEditor
                source={source}
                readOnly={!demo.capabilities.canEdit}
                readOnlyText="Somente consulta: o prazo para editar este trabalho terminou."
                studio={demo.content.studio}
                idleText="O que você fizer fica salvo na sua conta enquanto trabalha."
                onRevision={(revision) => onRevision(demo.demoId, step.id, revision)}
                onConflict={() => setConflict(true)}
              />
            ) : (
              <p role="status" className="text-sm">
                Esta etapa usa uma ferramenta que ainda não abre aqui.
              </p>
            )
          ) : null}

          {workspace?.kind === 'playtest' ? (
            !demo.capabilities.canExecute ? (
              <p className="text-sm">
                O prazo para jogar por aqui terminou. Você ainda pode baixar seu projeto durante o
                período de exportação.
              </p>
            ) : playFailure ? (
              <div role="alert" className="flex flex-col items-start gap-2">
                <p>{playFailure}</p>
                <button
                  type="button"
                  className="sz-btn-outline"
                  onClick={() => setPlayRetry((value) => value + 1)}
                >
                  Tentar abrir o jogo de novo
                </button>
              </div>
            ) : !currentPlay ? (
              <p role="status" aria-busy="true" className="text-sm">
                Carregando a revisão salva...
              </p>
            ) : latest && latest.revision > 0 ? (
              <ActivityStudioPlayStage
                project={JSON.parse(latest.text)}
                title={activityLearnerTitle(demo.content.title)}
              />
            ) : (
              <p role="status" className="text-sm">
                Abra a etapa de construir e salve uma mudança para poder jogar.
              </p>
            )
          ) : null}

          {projectStepId && demo.capabilities.canExport ? (
            <button
              type="button"
              className="sz-btn-outline self-start"
              disabled={exporting}
              aria-busy={exporting}
              onClick={() => void exportProject()}
            >
              {exporting ? 'Preparando seu projeto...' : 'Baixar meu projeto'}
            </button>
          ) : null}

          {workspace?.kind === 'reflection' ? (
            <p className="text-sm">
              Nesta etapa, {child.name}{' '}
              {demo.content.modality === 'interactive'
                ? 'conta como pensou para resolver o desafio'
                : 'conta o que criou e o que mudou'}
              . Na experiência do adulto não há nada para registrar.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
