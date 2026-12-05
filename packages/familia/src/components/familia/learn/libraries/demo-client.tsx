'use client'

import type { GuardianActivityDemo } from '@sistemazero/core/activity-guidance'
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
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LibraryChild } from '@/lib/activity-libraries'
import { cn } from '@/lib/cn'

const FAILURE = 'Não deu para abrir a atividade agora. Tente de novo.'
const errorText = (error: unknown) =>
  error instanceof ActivityRequestError ? error.message : FAILURE

const EXTENSIONS: Record<string, string> = {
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
 * própria conta. Abre a versão para casa da atividade, com o material da criança e o Estúdio
 * real; cada salvamento guarda a revisão dele. Não há conferência, jogada registrada, conclusão
 * nem progresso: nada aqui conta como trabalho da criança. O servidor decide tudo.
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
  const [failure, setFailure] = useState<string | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const [saved, setSaved] = useState<Record<string, SavedProject>>({})
  const [conflict, setConflict] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [closed, setClosed] = useState(false)
  const closedSession = useRef(false)
  const [playProject, setPlayProject] = useState<{ target: object; saved: SavedProject } | null>(
    null,
  )
  const [playFailure, setPlayFailure] = useState<string | null>(null)
  const [playRetry, setPlayRetry] = useState(0)
  const captureRequest = useLearningRequestInstance(
    `${viewerId}:${child.id}:${revisionId}:${variantId ?? ''}`,
    () => {
      closedSession.current = true
      setClosed(true)
      setDemo(null)
      setSaved({})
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
    setFailure(null)
    try {
      const opened = await api.open(revisionId, variantId)
      if (!currentRequest()) return
      setDemo(opened)
      setCurrent((value) => value ?? opened.content.steps[0]?.id ?? null)
    } catch (error) {
      if (currentRequest()) setFailure(errorText(error))
    }
  }, [api, revisionId, variantId, closed, captureRequest])
  useEffect(() => {
    void open()
  }, [open])

  const onRevision = useCallback(
    (stepId: string, revision: SavedProject) => {
      if (!closedSession.current && captureRequest()())
        setSaved((all) => ({ ...all, [stepId]: revision }))
    },
    [captureRequest],
  )

  const step = demo?.content.steps.find((item) => item.id === current)
  const workspace = step?.workspace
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
    if (!playTarget.demoId || !playTarget.projectStepId || closed) return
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
  }, [api, playTarget, closed, captureRequest])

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

  return (
    <section className="flex flex-col gap-4" aria-labelledby="demonstracao-titulo">
      <header className="flex flex-col gap-2">
        <span className="sz-kicker">Atividade da biblioteca de {child.name}</span>
        <h2 id="demonstracao-titulo" className="sz-h3">
          {demo.content.title}
        </h2>
        <p className="sz-card-sm p-3 text-sm">
          Você está experimentando como adulto. Nada daqui conta como trabalho de {child.name}: não
          vira tentativa, conclusão nem progresso, e {child.name} não vê o que você fizer.
        </p>
      </header>

      {demo.revisionCurrent ? null : (
        <p role="status" className="sz-card-sm p-3 text-sm">
          Esta atividade ganhou uma versão nova. Você continua nesta, com o que já salvou.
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
          <button
            type="button"
            className="self-start text-sm underline"
            disabled={downloading}
            aria-busy={downloading}
            onClick={() => void downloadMaterial(step.learnerDocument.materialId, step.title)}
          >
            {downloading ? 'Baixando as instruções...' : 'Baixar as instruções desta etapa'}
          </button>

          {workspace?.kind === 'project' ? (
            workspace.tool === 'studio' && source ? (
              <ActivityStudioEditor
                source={source}
                readOnly={false}
                idleText="O que você fizer fica salvo na sua conta enquanto trabalha."
                onRevision={(revision) => onRevision(step.id, revision)}
                onConflict={() => setConflict(true)}
              />
            ) : (
              <p role="status" className="text-sm">
                Esta etapa usa uma ferramenta que ainda não abre aqui.
              </p>
            )
          ) : null}

          {workspace?.kind === 'playtest' ? (
            playFailure ? (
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
                title={demo.content.title}
              />
            ) : (
              <p role="status" className="text-sm">
                Abra a etapa de construir e salve uma mudança para poder jogar.
              </p>
            )
          ) : null}

          {workspace?.kind === 'reflection' ? (
            <p className="text-sm">
              Nesta etapa, {child.name} conta o que criou e o que mudou. Na experiência do adulto
              não há nada para registrar.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
