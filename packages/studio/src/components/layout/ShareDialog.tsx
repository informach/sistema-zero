import { aiQuotaScopeOf, isAiQuotaError } from '@sistemazero/core/ai-credits'
import { COMBINADOS_DO_MURAL } from '@sistemazero/core/mural/pedidos'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Botao, Escolhas, Pergunta, usePecasDoKids } from '@sistemazero/ui/kids'
import { ArrowLeft, Camera, Copy, Images, Play, School, Send, Sparkles, Upload } from 'lucide-react'
import type { ChangeEvent, JSX, ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  CaixinhaDaJanela,
  CampoDaJanela,
  IconCheckCircle,
  IconLink,
  Modal,
  NotaDaJanela,
  useRotuloDaJanela,
} from '#ui'
import { isPythonProject } from '../../core/editableProject'
import {
  juntarTestei,
  origemParaOPost,
  origensDoProjeto,
  semOrigem,
  separarTestei,
  TESTEI_SEPARADOR,
} from '../../core/projectOrigin'
import { projectPublicationId } from '../../core/projectPublication'
import { withoutProjectSession } from '../../core/projectSession'
import { contarMarcasDoZappy } from '../../core/zappyApoio'
import { captureCoverFromProject } from '../../cover/coverCapture'
import { flushProjectOperations } from '../../state/projectOperations'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useStudioPersistence, useStudioRuntimeCapture } from '../../state/studioStores'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { useStudioExecution } from '../../studio/observation'
import {
  STUDIO_CREATORS_WALL_ID,
  type StudioShareAdapter,
  type StudioShareResult,
  type StudioShareStatus,
  type StudioShareWall,
  type StudioShareWalls,
} from '../../studio/share'
import { INVENTOR_COPY } from '../inventor/inventorCopy'
import { OuvirFrase } from '../OuvirFrase'
import { Spinner } from './LoadingViews'
import { ProPublicationHistory } from './ProPublicationHistory'

export interface ShareDialogProps {
  open: boolean
  onClose: () => void
  /** Adapter do host. Quando `null` o dialog não renderiza (botão também some). */
  adapter: StudioShareAdapter | null
}

const MAX_DESCRIPTION = 280
/** O "O que você fez e testou" do Inventor: curto, para caber com o Como jogar e o De onde veio. */
const LIMITE_DO_TESTEI = 100
const MAX_TITLE = 120
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024
/**
 * Teto de gerações de IA POR abertura do modal (conta a automática + os cliques em
 * "Regerar"). Evita a criança "brincar" no botão e queimar IA. Reseta ao reabrir; o
 * servidor (`/api/studio/describe`) ainda tem o backstop de 10/min por sessão.
 */
const MAX_AI_GENERATIONS = 3

/**
 * Capa escolhida: imagem (print automático OU upload), a padrão do curso, a do jogo
 * verificado (Pro) ou, ao ATUALIZAR, a que o post já tem.
 */
type Cover =
  | { kind: 'image'; dataUrl: string }
  | { kind: 'preset' }
  | { kind: 'model' }
  | { kind: 'verified' }
  | { kind: 'current' }

/**
 * A lista de murais que o host devolveu, conferida (lote 17). Forma estranha = `null`, que o
 * diálogo trata como sem `walls` (o host publica no mural de sempre). Repetidos saem.
 */
function readShareWalls(value: unknown): StudioShareWalls | null {
  if (typeof value !== 'object' || value === null) return null
  const raw = (value as { walls?: unknown }).walls
  if (!Array.isArray(raw)) return null
  const walls: StudioShareWall[] = []
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue
    const { id, name, audience } = entry as Record<string, unknown>
    if (typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim()) continue
    if (walls.some((wall) => wall.id === id)) continue
    walls.push({ id, name: name.trim(), audience: typeof audience === 'string' ? audience : '' })
  }
  const defaultWall = (value as { defaultWall?: unknown }).defaultWall
  return { walls, defaultWall: typeof defaultWall === 'string' ? defaultWall : null }
}

/** Sem mural escolhido (o host sem `walls`) ou o Mural dos Criadores: os textos de sempre. */
function isCreatorsWall(wall: StudioShareWall | null): boolean {
  return wall === null || wall.id === STUDIO_CREATORS_WALL_ID
}

/**
 * Fluxo de COMPARTILHAR (publicar no Mural) — UX do Studio, I/O do host.
 *
 * UM MODAL só (redesenho 06/2026): texto do que vai acontecer → título quando o
 * host permite edição → resumo (pré-carregado do admin ou da IA, editável) → capa
 * (botão "Gerar capa" que tenta o print; se falhar, usa a do curso; senão a criança
 * envia a sua) → Publicar (só habilita quando os campos necessários estão prontos).
 * A imutabilidade do post é garantida no SERVIDOR; aqui só avisamos.
 */
export function ShareDialog({ open, onClose, adapter }: ShareDialogProps): JSX.Element | null {
  const t = useT()
  const execution = useStudioExecution()
  const runtimeCapture = useStudioRuntimeCapture()
  const persistence = useStudioPersistence()
  const store = useProjectStoreApi()
  const lifecycle = useRef({
    generation: 0,
    scope: captureProjectStorageScope(),
    open: false,
    projectId: undefined as string | undefined,
  })
  const pendingPublish = useRef<{
    identity: string
    requestId: string
    result?: StudioShareResult
    lifetime: typeof lifecycle.current
  } | null>(null)
  const publishingRef = useRef(false)
  // Projeto da store POR INSTÂNCIA (hook com seletor) — não a estática.
  const project = useProjectStore((s) => s.project)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  // A autoria do projeto no Arquiteto (prancha G4): o guia pede explicar decisões e creditar.
  const autoria = useCreatorPresentation()?.band === 'arquiteto'
  const [decision, setDecision] = useState('')
  const [nextTest, setNextTest] = useState('')
  const [credits, setCredits] = useState('')
  const [zappy, setZappy] = useState<'' | 'nenhuma' | 'ideias' | 'codigo'>('')
  // A faixa Construtor (prancha P10 da proposta de 11/12/2026): a conferência antes de mostrar e o
  // "De onde veio" dos recursos, que vai ao host como dado do post (`origem`), fora da descrição.
  const kids = usePecasDoKids()
  const rotulo = useRotuloDaJanela()
  const apoio = kids ? 'kz-apoio m-0' : 'm-0 text-sz-fg-mute text-xs'
  const construtor = useStudioConfig().construtor
  // O Inventor (prancha P11 da proposta dele): o resumo vira "Como jogar" e entra o "O que você
  // fez e testou", numa linha do post antes do "De onde veio".
  const inventor = useStudioConfig().inventor
  const [testei, setTestei] = useState('')
  const [conferido, setConferido] = useState({ own: false, origin: false, privacy: false })
  const [generating, setGenerating] = useState(false)
  const [aiUses, setAiUses] = useState(0)
  // Teto de IA da CONTA atingido (o host lança AI_QUOTA_EXCEEDED): esconde o
  // "Gerar" e orienta a escrever à mão — o fluxo manual já existe.
  // Guarda o ESCOPO junto: dizer 'de hoje' quando o teto estourado foi o do mês
  // manda a criança voltar amanhã para nada.
  const [aiExhausted, setAiExhausted] = useState<'day' | 'month' | null>(null)
  const [cover, setCover] = useState<Cover | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [coverNote, setCoverNote] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [result, setResult] = useState<StudioShareResult | null>(null)
  const [familyStep, setFamilyStep] = useState(false)
  const [checked, setChecked] = useState<boolean[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const [copied, setCopied] = useState(false)
  // Desafio do mês: opt-in EXPLÍCITO da criança (checkbox; só com adapter.challenge).
  const [joinChallenge, setJoinChallenge] = useState(false)
  // O post que o projeto já tem no Mural (republicar ATUALIZA) e a opção escondida
  // de publicar como jogo novo.
  const [status, setStatus] = useState<StudioShareStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [asNewPost, setAsNewPost] = useState(false)
  // Os murais em que a criança publica (lote 17): `null` = o host não passou `walls` ou a
  // leitura falhou, e o diálogo é o de sempre. `pickedWall` = a escolha da criança.
  const [walls, setWalls] = useState<StudioShareWalls | null>(null)
  const [wallsLoading, setWallsLoading] = useState(false)
  const [pickedWall, setPickedWall] = useState<string | null>(null)

  const fileRef = useRef<HTMLInputElement | null>(null)
  // Gera o rascunho da descrição UMA vez por abertura (quando não há preset).
  const describeStartedRef = useRef(false)
  // Síncrono com a abertura: a IA espera saber se o post já tem descrição.
  const statusPendingRef = useRef(false)
  const editedFields = useRef({ title: false, description: 0 })
  const origens = useMemo(() => origensDoProjeto(project?.assets), [project?.assets])
  // O Inventor: os blocos que vieram do Zappy e ainda estão no projeto (pranchas F4 e P11).
  const doZappy = useMemo(
    () => (inventor ? contarMarcasDoZappy(project?.blocksState) : 0),
    [inventor, project?.blocksState],
  )
  const linhasDaOrigem = [
    ...origens.map((origem) => t(origem.chave, { count: origem.count })),
    ...(doZappy > 0 ? [INVENTOR_COPY.mural.zappy(doZappy)] : []),
  ]
  // Os posts publicados até 11/12/2026 levavam o "De onde veio" no fim da descrição: ao atualizar
  // um deles, a frase sai da descrição (a origem agora vai como dado do post).
  const prefixoDaOrigem = t('share.origin.prefix')
  // No Inventor o "testei" divide o espaço da descrição com o "Como jogar".
  const limiteDaDescricao = inventor
    ? Math.max(60, MAX_DESCRIPTION - TESTEI_SEPARADOR.length - LIMITE_DO_TESTEI)
    : MAX_DESCRIPTION
  // Lido pelos efeitos da abertura sem refazê-los quando a faixa muda.
  const descricaoDaFaixa = useRef({ construtor, inventor, prefixoDaOrigem, limiteDaDescricao })
  descricaoDaFaixa.current = { construtor, inventor, prefixoDaOrigem, limiteDaDescricao }

  // Reseta tudo a cada abertura (o componente fica montado entre aberturas).
  useEffect(() => {
    const generation = lifecycle.current.generation + 1
    lifecycle.current = {
      generation,
      scope: captureProjectStorageScope(),
      open,
      projectId: project?.id,
    }
    if (!open) return
    editedFields.current = { title: false, description: 0 }
    // Preset do admin (aula): título/descrição já vêm prontos. Sem preset (Estúdio
    // Completo) → título = nome do projeto e descrição vazia (a IA tenta preencher).
    const editableTitle = adapter?.titleEditable !== false
    setTitle(
      adapter?.presetTitle?.trim() || (editableTitle ? (store.getState().project?.name ?? '') : ''),
    )
    setDescription(adapter?.presetDescription?.trim() ?? '')
    setGenerating(false)
    setAiUses(0)
    setAiExhausted(null)
    setCover(
      store.getState().project?.kind === 'pro' &&
        store.getState().project?.programmingLanguage !== 'python' &&
        adapter?.proVerifiedCover
        ? { kind: 'verified' }
        : null,
    )
    setCapturing(false)
    setCoverNote(null)
    setPublishing(false)
    setResult(null)
    setFamilyStep(false)
    setChecked([])
    setErrorMsg('')
    setCopied(false)
    setJoinChallenge(false)
    setConferido({ own: false, origin: false, privacy: false })
    setTestei('')
    setStatus(null)
    setAsNewPost(false)
    setDecision('')
    setNextTest('')
    setCredits('')
    setZappy('')
    setWalls(null)
    setPickedWall(null)
    pendingPublish.current = null
    describeStartedRef.current = false
    publishingRef.current = false
    const loadStatus = adapter?.status
    const opened = store.getState().project
    const abort = new AbortController()
    statusPendingRef.current = Boolean(loadStatus && opened)
    if (loadStatus && opened) {
      setStatusLoading(true)
      loadStatus({ project: structuredClone(opened), compare: true }, abort.signal)
        .then((value) => {
          if (abort.signal.aborted || !value.published) return
          setStatus(value)
          // Atualizar abre com o post de agora: a descrição e a capa que ele já tem.
          if (editedFields.current.description === 0 && value.description?.trim()) {
            const semAOrigem = descricaoDaFaixa.current.construtor
              ? semOrigem(value.description, descricaoDaFaixa.current.prefixoDaOrigem)
              : value.description
            const partes = descricaoDaFaixa.current.inventor
              ? separarTestei(semAOrigem)
              : { comoJogar: semAOrigem, testei: '' }
            setDescription(
              partes.comoJogar.trim().slice(0, descricaoDaFaixa.current.limiteDaDescricao),
            )
            if (partes.testei) setTestei(partes.testei.trim().slice(0, LIMITE_DO_TESTEI))
          }
          if (!editedFields.current.title && editableTitle && value.title?.trim())
            setTitle(value.title.trim().slice(0, MAX_TITLE))
          // A autoria do post de agora (Arquiteto): atualizar começa com ela.
          if (value.authorship) {
            setDecision(value.authorship.decision ?? '')
            setNextTest(value.authorship.nextTest ?? '')
            setCredits(value.authorship.credits ?? '')
            setZappy(value.authorship.zappy ?? '')
          }
          // Só quando a criança ainda não escolheu outra capa enquanto o status carregava.
          if (value.coverUrl)
            setCover((chosen) =>
              chosen === null || chosen.kind === 'verified' ? { kind: 'current' } : chosen,
            )
          // Descrição já existe: a IA não precisa rascunhar outra.
          describeStartedRef.current = true
        })
        .catch(() => {
          // Sem o status, o diálogo segue como uma publicação nova; o servidor decide.
        })
        .finally(() => {
          if (abort.signal.aborted) return
          statusPendingRef.current = false
          setStatusLoading(false)
        })
    } else setStatusLoading(false)
    const loadWalls = adapter?.walls
    if (loadWalls) {
      setWallsLoading(true)
      loadWalls(abort.signal)
        .then((value) => {
          if (!abort.signal.aborted) setWalls(readShareWalls(value))
        })
        .catch(() => {
          // Sem a lista, o diálogo é o de sempre e o host publica no mural de sempre.
        })
        .finally(() => {
          if (!abort.signal.aborted) setWallsLoading(false)
        })
    } else setWallsLoading(false)
    return () => {
      abort.abort()
      lifecycle.current.open = false
      lifecycle.current.generation++
    }
  }, [
    open,
    project?.id,
    adapter?.proVerifiedCover,
    adapter?.presetTitle,
    adapter?.presetDescription,
    adapter?.titleEditable,
    adapter?.status,
    adapter?.walls,
    store,
  ])

  const currentOperation = useCallback(() => {
    const captured = lifecycle.current
    return () =>
      lifecycle.current === captured &&
      captured.open &&
      captureProjectStorageScope() === captured.scope &&
      store.getState().project?.id === captured.projectId
  }, [store])

  // Rascunho da descrição na abertura (1x) SÓ quando há IA (Estúdio Completo) e o
  // admin não pré-definiu. Na AULA (sem `generateDescription`) NÃO gera nada.
  useEffect(() => {
    if (!open || describeStartedRef.current || statusLoading || statusPendingRef.current) return
    if (!adapter || !project) return
    describeStartedRef.current = true
    if (editedFields.current.description !== 0) return
    if (adapter.presetDescription?.trim()) return
    const generate = adapter.generateDescription
    if (!generate) return
    setGenerating(true)
    setAiUses((n) => n + 1) // a geração automática conta no teto de IA
    const current = currentOperation()
    const descriptionRevision = editedFields.current.description
    generate({ project, title: title.trim() || project.name })
      .then((draft) => {
        if (!current()) return
        const clean = (draft ?? '').trim().slice(0, MAX_DESCRIPTION)
        if (clean && editedFields.current.description === descriptionRevision) setDescription(clean)
      })
      .catch((error: unknown) => {
        if (current() && isAiQuotaError(error)) setAiExhausted(aiQuotaScopeOf(error))
      })
      .finally(() => {
        if (current()) setGenerating(false)
      })
  }, [open, adapter, project, title, currentOperation, statusLoading])

  if (!open || !adapter || !project) return null
  const titleEditable = adapter.titleEditable ?? true
  const convite = titleEditable && project ? adapter.apresentacaoDoModelo?.(project.name) : null
  /** O projeto já tem post e a criança não pediu um jogo novo: publicar ATUALIZA. */
  const updating = Boolean(status?.published) && !asNewPost
  // ── Os murais (lote 17) ── `wallList` nulo = sem escolha (o diálogo de sempre).
  const wallList = walls?.walls ?? null
  const findWall = (id: string | null | undefined): StudioShareWall | null =>
    (id ? wallList?.find((wall) => wall.id === id) : undefined) ?? null
  const currentWallId = status?.published ? (status.wall ?? null) : null
  // A escolha da criança; senão o mural do post de agora; senão o padrão do host; senão o 1º.
  const chosenWall: StudioShareWall | null =
    findWall(pickedWall) ??
    findWall(currentWallId) ??
    findWall(walls?.defaultWall) ??
    wallList?.[0] ??
    null
  const noWalls = wallList !== null && wallList.length === 0
  /** O post de agora está em outro mural: publicar aqui MUDA o jogo de mural. */
  const wallDiffers =
    chosenWall !== null && currentWallId !== null && chosenWall.id !== currentWallId
  const moving = updating && wallDiffers
  // Mudar de mural já é a mudança: o jogo igual não segura o botão.
  const gameUnchanged = updating && status?.unchanged === true && !moving
  const creatorsChosen = isCreatorsWall(chosenWall)
  // Com uma lista de murais, o pedido diz qual; com só o Mural dos Criadores (e sem troca), vai
  // o pedido de sempre, sem `wall` (os cursos gravados publicam como antes).
  const wallForPublish =
    chosenWall && wallList && (wallList.length > 1 || !creatorsChosen || moving)
      ? chosenWall.id
      : undefined
  const challengeOffered = Boolean(adapter.challenge) && !updating && creatorsChosen

  const regenerate = () => {
    const generate = adapter.generateDescription
    if (!generate || generating || aiExhausted || aiUses >= MAX_AI_GENERATIONS) return
    setGenerating(true)
    setAiUses((n) => n + 1)
    const current = currentOperation()
    const descriptionRevision = editedFields.current.description
    generate({ project, title: title.trim() || project.name })
      .then((draft) => {
        if (!current()) return
        const clean = (draft ?? '').trim().slice(0, MAX_DESCRIPTION)
        if (clean && editedFields.current.description === descriptionRevision) setDescription(clean)
      })
      .catch((error: unknown) => {
        if (current() && isAiQuotaError(error)) setAiExhausted(aiQuotaScopeOf(error))
      })
      .finally(() => {
        if (current()) setGenerating(false)
      })
  }

  // "Gerar capa": tenta o print do projeto rodando; se não der, usa a capa do
  // curso (admin); se não houver, pede o upload da criança.
  const generateCover = async () => {
    if (capturing) return
    if (project.kind === 'pro' && !isPythonProject(project)) {
      if (adapter.proVerifiedCover) {
        setCover({ kind: 'verified' })
        setCoverNote('A capa será criada a partir do jogo verificado ao publicar.')
      } else setCoverNote('Envie uma imagem do seu jogo para usar como capa.')
      return
    }
    const current = currentOperation()
    setCapturing(true)
    setCoverNote(null)
    try {
      const url = await captureCoverFromProject(project, {
        originAdapter: execution.originAdapter,
        requireIsolatedPreview: execution.requireIsolatedPreview,
        runtimeCapture,
      })
      if (!current()) return
      if (url) {
        setCover({ kind: 'image', dataUrl: url })
        return
      }
      if (adapter.presetCoverUrl) {
        setCover({ kind: 'preset' })
        setCoverNote(t('share.cover.failUsedAdmin'))
        return
      }
      setCoverNote(t('share.cover.failUpload'))
    } finally {
      if (current()) setCapturing(false)
    }
  }

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // permite re-selecionar o mesmo arquivo
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setCoverNote(t('share.cover.badType'))
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setCoverNote(t('share.cover.tooBig'))
      return
    }
    const current = currentOperation()
    const reader = new FileReader()
    reader.onload = () => {
      if (!current()) return
      setCover({ kind: 'image', dataUrl: String(reader.result) })
      setCoverNote(null)
    }
    reader.onerror = () => {
      if (current()) setCoverNote(t('share.cover.badType'))
    }
    reader.readAsDataURL(file)
  }

  const doPublish = async () => {
    if (publishingRef.current) return
    publishingRef.current = true
    const current = currentOperation()
    setPublishing(true)
    setErrorMsg('')
    try {
      await flushProjectOperations(store, project.id)
      if (!current()) return
      const latest = store.getState().project
      if (!latest) return
      const input = {
        ...(familyStep ? { familyRequest: true } : {}),
        project: structuredClone(withoutProjectSession(latest)),
        title: title.trim() || latest.name,
        description: inventor
          ? juntarTestei(description.trim().slice(0, limiteDaDescricao), testei).slice(
              0,
              MAX_DESCRIPTION,
            )
          : description.trim().slice(0, MAX_DESCRIPTION),
        ...(construtor
          ? {
              origem: [
                ...origemParaOPost(origens),
                ...(doZappy > 0 ? [{ tipo: 'zappy' as const, quantidade: doZappy }] : []),
              ],
            }
          : {}),
        coverDataUrl: cover?.kind === 'image' ? cover.dataUrl : null,
        useAdminCover: cover?.kind === 'preset',
        ...(updating && cover?.kind === 'current' ? { keepCover: true } : {}),
        ...(asNewPost ? { asNewPost: true } : {}),
        ...(adapter.challenge && joinChallenge && challengeOffered
          ? { challengeKey: adapter.challenge.key }
          : {}),
        ...(wallForPublish ? { wall: wallForPublish } : {}),
        ...(autoria &&
        !(decision.trim() || nextTest.trim() || credits.trim() || zappy) &&
        status?.authorship
          ? // Apagou tudo num post que tinha autoria: o quadro sai do post.
            { authorship: null }
          : autoria && (decision.trim() || nextTest.trim() || credits.trim() || zappy)
            ? {
                authorship: {
                  ...(decision.trim() ? { decision: decision.trim().slice(0, 400) } : {}),
                  ...(nextTest.trim() ? { nextTest: nextTest.trim().slice(0, 400) } : {}),
                  ...(credits.trim() ? { credits: credits.trim().slice(0, 400) } : {}),
                  ...(zappy ? { zappy } : {}),
                },
              }
            : {}),
      }
      const identity = JSON.stringify(input)
      if (pendingPublish.current?.lifetime !== lifecycle.current) pendingPublish.current = null
      if (!pendingPublish.current?.result && pendingPublish.current?.identity !== identity)
        pendingPublish.current = {
          identity,
          requestId: crypto.randomUUID(),
          lifetime: lifecycle.current,
        }
      const operation = pendingPublish.current!
      const res =
        operation.result ?? (await adapter.publish({ ...input, requestId: operation.requestId }))
      if (!current()) return
      if (res.familyReview) {
        pendingPublish.current = null
        setFamilyStep(res.familyReview === 'required')
        if (res.familyReview === 'requested') setResult({ familyReview: 'requested' })
        return
      }
      // Once the server commits, retry only the local link save. A disk failure
      // must not turn the same published revision into a second publication.
      operation.result = res
      if (res.publicationId && (latest.kind === 'pro' || isPythonProject(latest))) {
        const problem = store.getState().setPublication(res.publicationId)
        if (problem) throw new Error(problem)
        await persistence.save()
        if (!current()) return
      }
      pendingPublish.current = null
      if (res.awaitingModeration) {
        setResult({ awaitingModeration: true })
        return
      }
      adapter.onPublished?.(res ?? {})
      // Uma atualização mostra sempre a própria tela ("Seu jogo foi atualizado!").
      if (adapter.onPublished && !adapter.showPublishedScreen && !res?.updated) onClose()
      else setResult(res ?? {})
    } catch (error) {
      if (current()) setErrorMsg(error instanceof Error ? error.message : String(error))
    } finally {
      if (current()) {
        publishingRef.current = false
        setPublishing(false)
      }
    }
  }

  const copyLink = async () => {
    const url = result?.playUrl
    if (!url) return
    try {
      const abs = typeof window !== 'undefined' ? new URL(url, window.location.origin).href : url
      await navigator.clipboard?.writeText(abs)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard pode falhar (permissão) — silencioso.
    }
  }

  const coverPreviewSrc =
    cover?.kind === 'image'
      ? cover.dataUrl
      : cover?.kind === 'preset'
        ? (adapter.presetCoverUrl ?? null)
        : cover?.kind === 'current'
          ? (status?.coverUrl ?? null)
          : null
  const titleReady = titleEditable ? title.trim().length > 0 : true
  const ready =
    titleReady &&
    description.trim().length > 0 &&
    (!construtor || (conferido.own && conferido.origin && conferido.privacy)) &&
    cover !== null &&
    !statusLoading &&
    !wallsLoading &&
    !noWalls &&
    !gameUnchanged
  // O link com versões: o do post (servidor) ou o guardado no projeto (Pro/Python).
  const publicationId =
    (status?.history ? status.playId : undefined) ?? projectPublicationId(project)
  const primaryLabel = moving
    ? t('share.wall.moveAction')
    : updating
      ? t('share.update.action')
      : t(kids ? 'share.kids.publish' : 'share.publish')
  // O título fala do mural escolhido; sem escolha ou nos Criadores, as frases de sempre.
  const dialogTitle =
    updating && !moving
      ? creatorsChosen || !chosenWall
        ? t('share.update.title')
        : t('share.update.title.wall', { wall: chosenWall.name })
      : creatorsChosen || !chosenWall
        ? t(kids ? 'share.kids.title' : 'share.title')
        : t(kids ? 'share.kids.title.wall' : 'share.title.wall', { wall: chosenWall.name })
  const fromWall = findWall(currentWallId)
  const moveNote =
    moving && chosenWall
      ? fromWall
        ? t('share.wall.moveNote', { from: fromWall.name, to: chosenWall.name })
        : t('share.wall.moveNoteUnknown', { to: chosenWall.name })
      : null
  const chooseWall = (id: string) => {
    setPickedWall(id)
    // "Publicar como jogo novo" só vale no mural do post de agora (o hub recusaria).
    if (asNewPost && currentWallId !== null && id !== currentWallId) {
      setAsNewPost(false)
      if (status?.coverUrl && cover === null) setCover({ kind: 'current' })
    }
  }

  const pedido = (
    <Button
      key="pedido"
      variant="primary"
      size="sm"
      icone={Send}
      disabled={
        !ready || publishing || (familyStep && !COMBINADOS_DO_MURAL.every((_, i) => checked[i]))
      }
      onClick={() => void doPublish()}
      title={
        noWalls
          ? t('share.wall.none')
          : gameUnchanged
            ? (adapter.unchangedMessage ?? t('share.unchanged'))
            : !ready
              ? t('share.needAll')
              : undefined
      }
    >
      {publishing ? (
        <Ocupado>{updating ? t('share.update.publishing') : t('share.publishing')}</Ocupado>
      ) : familyStep ? (
        t('share.family.ask')
      ) : (
        primaryLabel
      )}
    </Button>
  )
  const desistir = (
    <Button key="desistir" variant="ghost" size="sm" onClick={onClose} disabled={publishing}>
      {t(kids ? 'share.kids.cancel' : 'share.cancel')}
    </Button>
  )

  if (result && kids)
    return (
      <JogoCompartilhado
        capa={coverPreviewSrc}
        result={result}
        mural={chosenWall && !creatorsChosen ? chosenWall.name : null}
        copied={copied}
        onCopy={() => void copyLink()}
        onClose={onClose}
      />
    )

  const intro = updating
    ? t('share.update.intro')
    : creatorsChosen || !chosenWall
      ? t(kids ? 'share.kids.intro' : 'share.intro')
      : t('share.intro.wall', { wall: chosenWall.name })

  /** Onde publicar (lote 17): só com dois murais ou mais. */
  const murais =
    wallList && wallList.length > 1 ? (
      kids ? (
        <Pergunta titulo={t('share.wall.heading')}>
          <Escolhas
            rotulo={t('share.wall.heading')}
            emLinha
            desligada={publishing}
            opcoes={wallList.map((wall) => ({
              id: wall.id,
              texto: wall.name,
              frase: wall.audience || undefined,
              figura:
                wall.id === STUDIO_CREATORS_WALL_ID
                  ? { icone: Images, cor: 'azul' as const }
                  : { icone: School, cor: 'verde' as const },
            }))}
            escolhidas={chosenWall ? [chosenWall.id] : []}
            onEscolher={chooseWall}
          />
        </Pergunta>
      ) : (
        <fieldset className="space-y-2">
          <legend className={rotulo}>{t('share.wall.heading')}</legend>
          {wallList.map((wall) => (
            <label
              key={wall.id}
              className="flex items-start gap-2 rounded-md border border-sz-border bg-sz-bg px-3 py-2"
            >
              <input
                type="radio"
                name="share-wall"
                value={wall.id}
                checked={chosenWall?.id === wall.id}
                onChange={() => chooseWall(wall.id)}
                disabled={publishing}
                className="mt-0.5"
              />
              <span>
                <span className="block font-medium text-sm text-sz-fg">{wall.name}</span>
                {wall.audience ? (
                  <span className="block text-sz-fg-mute text-xs">{wall.audience}</span>
                ) : null}
              </span>
            </label>
          ))}
        </fieldset>
      )
    ) : null

  const campoDoTitulo = titleEditable ? (
    <CampoDaJanela
      rotulo={t('share.step.title.label')}
      name="share-title"
      autoComplete="off"
      value={title}
      maxLength={MAX_TITLE}
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        editedFields.current.title = true
        setTitle(e.target.value)
      }}
    />
  ) : null

  /**
   * O botão de escrever só existe quando o host fornece `generateDescription` (Estúdio completo) e
   * a conta ainda tem créditos. Na aula não aparece: o resumo que veio do admin é só editado.
   */
  const resumo = (
    <div className={kids ? 'sz-publicar__parte' : undefined}>
      <CampoDaJanela
        rotulo={inventor ? INVENTOR_COPY.mural.comoJogar : t('share.field.summary')}
        nota={inventor ? INVENTOR_COPY.mural.comoJogarNota : undefined}
        conta={`${description.length}/${MAX_DESCRIPTION}`}
        linhas={3}
        name="share-description"
        autoComplete="off"
        value={description}
        maxLength={MAX_DESCRIPTION}
        placeholder={t('share.step.describe.placeholder')}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
          editedFields.current.description++
          setDescription(e.target.value.slice(0, MAX_DESCRIPTION))
        }}
        disabled={generating}
      />
      {adapter.generateDescription && !aiExhausted ? (
        <div className={kids ? undefined : 'mt-1 flex justify-end'}>
          <Button
            variant="ghost"
            size="sm"
            icone={Sparkles}
            onClick={regenerate}
            disabled={generating || aiUses >= MAX_AI_GENERATIONS}
            aria-label={t('share.ai.button')}
          >
            {generating ? (
              <Ocupado>{t('share.step.describe.generating')}</Ocupado>
            ) : description ? (
              t('share.step.describe.regenerate')
            ) : (
              t('share.step.describe.generate')
            )}
          </Button>
        </div>
      ) : null}
      {adapter.generateDescription && aiExhausted ? (
        <p className={apoio} role="status">
          {t(aiExhausted === 'month' ? 'share.ai.quota.month' : 'share.ai.quota.day')}
        </p>
      ) : null}
      {adapter.generateDescription &&
      !aiExhausted &&
      aiUses >= MAX_AI_GENERATIONS &&
      !generating ? (
        <p className={apoio} role="status">
          {t('share.ai.capped')}
        </p>
      ) : null}
    </div>
  )

  const oQueTestei = inventor ? (
    <div data-sz-share-inventor="">
      <CampoDaJanela
        rotulo={INVENTOR_COPY.mural.testei}
        conta={`${testei.length}/${LIMITE_DO_TESTEI}`}
        linhas={2}
        name="share-tested"
        autoComplete="off"
        value={testei}
        maxLength={LIMITE_DO_TESTEI}
        placeholder={INVENTOR_COPY.mural.testeiExemplo}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          setTestei(e.target.value.slice(0, LIMITE_DO_TESTEI))
        }
        disabled={publishing}
      />
    </div>
  ) : null

  /** A autoria do Arquiteto. */
  const sobreOProjeto = autoria ? (
    <fieldset className="sz-publicar__sobre" disabled={publishing}>
      <legend className={rotulo}>Sobre o seu projeto</legend>
      {(
        [
          ['O que você decidiu e por quê', decision, setDecision],
          ['O que ainda quer testar', nextTest, setNextTest],
          ['Créditos e referências', credits, setCredits],
        ] as const
      ).map(([nome, valor, mudar]) => (
        <CampoDaJanela
          key={nome}
          rotulo={nome}
          linhas={2}
          value={valor}
          maxLength={400}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => mudar(e.target.value)}
        />
      ))}
      <label className="kz-campo">
        <span>Teve ajuda do Zappy?</span>
        <select
          value={zappy}
          onChange={(e) => setZappy(e.target.value as typeof zappy)}
          className="kz-campo__caixa"
        >
          <option value="">Escolha</option>
          <option value="nenhuma">Não</option>
          <option value="ideias">Sim, com ideias e perguntas</option>
          <option value="codigo">Sim, com um trecho de código que eu adaptei</option>
        </select>
      </label>
    </fieldset>
  ) : null

  const conferencia = construtor ? (
    <div
      className={kids ? 'sz-publicar__dois' : 'grid gap-4 sm:grid-cols-2'}
      data-sz-share-construtor=""
    >
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={rotulo}>{t('share.check.title')}</legend>
        {(['own', 'origin', 'privacy'] as const).map((chave) => (
          <CaixinhaDaJanela
            key={chave}
            checked={conferido[chave]}
            disabled={publishing}
            onChange={(e) => setConferido((antes) => ({ ...antes, [chave]: e.target.checked }))}
          >
            {t(`share.check.${chave}`)}
          </CaixinhaDaJanela>
        ))}
      </fieldset>
      <div className={kids ? 'sz-publicar__origem' : 'space-y-1.5 text-sm text-sz-fg'}>
        <span className={rotulo}>{t('share.origin.title')}</span>
        <ul className="m-0 list-none space-y-1 p-0">
          {linhasDaOrigem.length ? (
            linhasDaOrigem.map((linha) => <li key={linha}>{linha}</li>)
          ) : (
            <li>{t('share.origin.none')}</li>
          )}
        </ul>
        <p className={apoio}>{t('share.origin.note')}</p>
      </div>
    </div>
  ) : null

  const capa = (
    <div className={kids ? 'sz-publicar__capa' : 'space-y-2'}>
      <span className={rotulo}>{t('share.cover.heading')}</span>
      {coverPreviewSrc ? (
        <img
          src={coverPreviewSrc}
          alt=""
          width={768}
          height={432}
          className={kids ? undefined : 'max-h-48 w-auto rounded-md border border-sz-border'}
        />
      ) : (
        <p
          className={
            kids
              ? 'sz-publicar__sem-capa'
              : 'rounded-md border border-sz-border border-dashed bg-sz-bg px-3 py-4 text-center text-sz-fg-mute text-sm'
          }
        >
          {cover?.kind === 'model'
            ? t('share.cover.modelReady')
            : cover?.kind === 'verified'
              ? 'A capa será criada a partir da versão verificada do jogo.'
              : t('share.cover.empty')}
        </p>
      )}
      {cover?.kind === 'preset' && !coverNote ? (
        <p className={apoio}>{t('share.cover.usingAdmin')}</p>
      ) : null}
      {cover?.kind === 'current' && !coverNote ? (
        <p className={apoio}>{t('share.cover.usingCurrent')}</p>
      ) : null}
      {coverNote ? (
        <p className={apoio} role="status">
          {coverNote}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={kids ? 'ghost' : 'primary'}
          size="sm"
          icone={Camera}
          onClick={() => void generateCover()}
          disabled={capturing}
        >
          {capturing ? (
            <Ocupado>{t('share.step.cover.capturing')}</Ocupado>
          ) : (
            t('share.cover.generate')
          )}
        </Button>
        {convite && project && !updating && creatorsChosen ? (
          <Button
            size="sm"
            variant="subtle"
            disabled={capturing || generating}
            onClick={() => {
              editedFields.current = {
                title: true,
                description: editedFields.current.description + 1,
              }
              setTitle(project.name)
              setDescription(convite)
              setCover({ kind: 'model' })
              setCoverNote(null)
            }}
          >
            {t('share.cover.model')}
          </Button>
        ) : null}
        <Button
          variant="subtle"
          size="sm"
          icone={Upload}
          onClick={() => fileRef.current?.click()}
          disabled={capturing}
        >
          {t('share.cover.upload')}
        </Button>
        {updating && status?.coverUrl && cover?.kind !== 'current' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCover({ kind: 'current' })
              setCoverNote(null)
            }}
            disabled={capturing}
          >
            {t('share.cover.keepCurrent')}
          </Button>
        ) : null}
        {adapter.presetCoverUrl && cover?.kind !== 'preset' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCover({ kind: 'preset' })
              setCoverNote(null)
            }}
            disabled={capturing}
          >
            {t('share.cover.useAdmin')}
          </Button>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          name="share-cover-file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={onPickFile}
        />
      </div>
    </div>
  )

  /**
   * O tema do mês (game jam), só com `adapter.challenge`. Atualizar não muda o tema: ele fica no
   * mês da primeira publicação.
   */
  const temaDoMes =
    adapter.challenge && challengeOffered ? (
      <CaixinhaDaJanela
        name="join-monthly-challenge"
        checked={joinChallenge}
        onChange={(e) => setJoinChallenge(e.target.checked)}
        disabled={publishing}
        ajuda={joinChallenge ? t('share.challenge.hint') : undefined}
        className="rounded-md border border-sz-border bg-sz-bg px-3 py-2"
      >
        {kids ? null : <span aria-hidden="true">🏆 </span>}
        {t('share.challenge.label', { title: adapter.challenge.title })}
      </CaixinhaDaJanela>
    ) : null

  const avisos = (
    <>
      {/* Um mural só, que não é o dos Criadores: quem vê aparece logo abaixo. */}
      {wallList && wallList.length === 1 && chosenWall && !creatorsChosen && !moving ? (
        <p className={apoio}>{chosenWall.audience}</p>
      ) : null}
      {noWalls ? <NotaDaJanela>{t('share.wall.none')}</NotaDaJanela> : null}
      {statusLoading ? (
        <p className={apoio} role="status">
          <Ocupado>{t('share.status.loading')}</Ocupado>
        </p>
      ) : null}
      {updating && status?.hidden ? (
        <p className={apoio} role="status">
          {t('share.update.hidden')}
        </p>
      ) : null}
      {gameUnchanged ? (
        <NotaDaJanela>{adapter.unchangedMessage ?? t('share.unchanged')}</NotaDaJanela>
      ) : null}
    </>
  )

  const oQueFica = (
    <NotaDaJanela tom="atencao">
      {moveNote ??
        t(
          updating
            ? 'share.update.keeps'
            : kids
              ? 'share.kids.keeps'
              : 'share.step.confirm.irreversible',
        )}
    </NotaDaJanela>
  )

  /** Opção escondida do Estúdio completo: um post novo em vez de atualizar. */
  const comoNovo =
    adapter.allowNewPost && status?.published && !wallDiffers ? (
      <details className="text-sm">
        <summary className="cursor-pointer text-sz-fg-soft text-xs">
          {t('share.newPost.more')}
        </summary>
        <CaixinhaDaJanela
          name="share-as-new-post"
          checked={asNewPost}
          onChange={(e) => {
            setAsNewPost(e.target.checked)
            if (e.target.checked && cover?.kind === 'current') setCover(null)
            if (!e.target.checked && status?.coverUrl && cover === null)
              setCover({ kind: 'current' })
          }}
          disabled={publishing}
          ajuda={t('share.newPost.hint')}
          className="mt-2"
        >
          {t('share.newPost.label')}
        </CaixinhaDaJanela>
      </details>
    ) : null

  const falha = errorMsg ? (
    <NotaDaJanela tom="falha">{t('share.error', { reason: errorMsg })}</NotaDaJanela>
  ) : null

  return (
    <Modal
      open={open}
      onClose={publishing ? () => {} : onClose}
      title={dialogTitle}
      closeLabel={result ? t('share.close') : undefined}
      footer={result ? undefined : kids ? [pedido, desistir] : [desistir, pedido]}
      kids={{ presa: publishing, frase: familyStep || moving ? undefined : intro }}
    >
      {publicationId && adapter.publication && !asNewPost && (
        <ProPublicationHistory
          adapter={adapter.publication}
          playId={publicationId}
          projectId={project.id}
        />
      )}
      {familyStep ? (
        <div className="space-y-3">
          <p className="font-bold">{t('share.family.intro')}</p>
          {COMBINADOS_DO_MURAL.map(({ titulo }, index) => (
            <CaixinhaDaJanela
              key={titulo}
              disabled={publishing}
              checked={!!checked[index]}
              onChange={(e) => {
                const next = checked.slice()
                next[index] = e.target.checked
                setChecked(next)
              }}
            >
              {titulo}
            </CaixinhaDaJanela>
          ))}
          {errorMsg ? <NotaDaJanela tom="falha">{errorMsg}</NotaDaJanela> : null}
        </div>
      ) : result?.familyReview === 'requested' ? (
        <p role="status">{t('share.family.sent')}</p>
      ) : result ? (
        <div className="space-y-3">
          <p className="flex items-center gap-2 font-medium text-sz-fg">
            <IconCheckCircle className="text-sz-success" />
            {result.awaitingModeration
              ? t('share.success.moderationHeading')
              : result.moved
                ? t('share.success.movedHeading')
                : result.updated
                  ? t('share.success.updatedHeading')
                  : t('share.success.heading')}
          </p>
          <p>
            {result.awaitingModeration
              ? t('share.success.moderationBody')
              : result.moved
                ? t('share.success.movedBody')
                : result.updated
                  ? t('share.success.updatedBody')
                  : creatorsChosen || !chosenWall
                    ? t('share.success.body')
                    : t('share.success.body.wall', { wall: chosenWall.name })}
          </p>
          {/* O aviso do host (lote 17): a troca entrou, a atualização do post não. */}
          {result.notice ? (
            <p
              role="status"
              className="rounded-md border border-sz-warn/40 bg-sz-warn/10 px-3 py-2 text-sz-warn text-xs"
            >
              {result.notice}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {result.muralUrl && (
              <a href={result.muralUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm">
                  {t('share.success.openMural')}
                </Button>
              </a>
            )}
            {result.playUrl && (
              <a href={result.playUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="primary" size="sm">
                  {t('share.success.openPlay')}
                </Button>
              </a>
            )}
            {result.playUrl && (
              <Button variant="subtle" size="sm" onClick={() => void copyLink()}>
                <span className="flex items-center gap-1.5">
                  <IconLink size={14} />
                  {copied ? t('share.success.copied') : t('share.success.copyLink')}
                </span>
              </Button>
            )}
          </div>
        </div>
      ) : kids ? (
        <div className="sz-publicar">
          {avisos}
          {murais}
          <div className="sz-publicar__dois">
            {capa}
            <div className="sz-publicar__parte">
              {campoDoTitulo}
              {resumo}
              {temaDoMes}
            </div>
          </div>
          {oQueTestei}
          {sobreOProjeto}
          {conferencia}
          {oQueFica}
          {comoNovo}
          {falha}
        </div>
      ) : (
        <div className="space-y-4">
          {moving ? null : <p className="text-sz-fg-soft text-sm">{intro}</p>}
          {avisos}
          {murais}
          {campoDoTitulo}
          {resumo}
          {oQueTestei}
          {sobreOProjeto}
          {conferencia}
          {capa}
          {temaDoMes}
          {oQueFica}
          {comoNovo}
          {falha}
        </div>
      )}
    </Modal>
  )
}

/** Enquanto faz: a rodinha e a palavra. No Kids o botão parado já diz. */
function Ocupado({ children }: { children: ReactNode }): JSX.Element {
  return (
    <span className="flex items-center gap-1.5">
      <Spinner className="h-3.5 w-3.5" />
      {children}
    </span>
  )
}

/** O fim, no Kids: a capa do jogo, o que aconteceu e para onde ir. */
function JogoCompartilhado({
  capa,
  result,
  mural,
  copied,
  onCopy,
  onClose,
}: {
  capa: string | null
  result: StudioShareResult
  /** O mural da escola ou da turma; `null` no Mural dos Criadores. */
  mural: string | null
  copied: boolean
  onCopy: () => void
  onClose: () => void
}): JSX.Element {
  const t = useT()
  const parado = result.awaitingModeration || result.familyReview === 'requested'
  const caso = result.familyReview === 'requested' ? 'family' : parado ? 'review' : 'done'
  const titulo =
    caso !== 'done'
      ? t(`share.kids.${caso}.title`)
      : result.moved
        ? t('share.kids.moved.title')
        : result.updated
          ? t('share.kids.updated.title')
          : mural
            ? t('share.kids.done.title.wall', { wall: mural })
            : t('share.kids.done.title')
  const frase = caso === 'done' ? t('share.kids.done.body') : t(`share.kids.${caso}.body`)
  return (
    <Modal
      open
      onClose={onClose}
      title={titulo}
      kids={{
        aEsquerda: false,
        frase,
        figura: capa ? <img src={capa} alt="" className="sz-publicar__foto" /> : undefined,
        figuraEhZappy: false,
        ouvir: mural ? undefined : <OuvirFrase texto={`${titulo} ${frase}`} />,
      }}
      footer={
        parado ? (
          <Botao papel="seguir" icone={ArrowLeft} onClick={onClose}>
            {t('share.kids.back')}
          </Botao>
        ) : (
          <>
            {result.muralUrl ? (
              <Botao
                papel="seguir"
                icone={Images}
                como="a"
                href={result.muralUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('share.success.openMural')}
              </Botao>
            ) : null}
            {result.playUrl ? (
              <>
                <Botao
                  papel="outro"
                  icone={Play}
                  como="a"
                  href={result.playUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('share.success.openPlay')}
                </Botao>
                <Botao papel="outro" icone={Copy} onClick={onCopy}>
                  {t(copied ? 'share.success.copied' : 'share.kids.copyLink')}
                </Botao>
              </>
            ) : null}
          </>
        )
      }
    >
      {result.notice ? <NotaDaJanela>{result.notice}</NotaDaJanela> : null}
    </Modal>
  )
}
