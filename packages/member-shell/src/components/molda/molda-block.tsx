'use client'

import { creatorBandVisual } from '@sistemazero/core/creator-tools/band-visual'
import { lessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { useCreatorPresentationState } from '../creator/use-creator-presentation-state'

/**
 * Bloco de aula do MOLDA (29/11/2026): a oficina 3D embarcada, com UM modelo por bloco + perfil.
 * Espelha o `pinta-block` (rascunho local e na conta, "Outra versão", enviar com recado, expandir,
 * selo de conferido) e deixa de fora a galeria e a cadeia entre aulas (o bloco não tem `chain`).
 *
 * ⭐ **O rascunho é o próprio banco do bloco.** O `<MoldaLesson>` guarda o modelo num banco próprio
 * (`namespace`, um por bloco + perfil) e a semeadura dele é condicional: o que o banco tem vence o
 * documento inicial. Por isso a ordem daqui é **rascunho local → entrega → começo do professor**,
 * e a versão da conta entra gravando no banco ANTES de a oficina montar.
 *
 * ⚠️ Sem a trava da Jornada do Criador (`toolAccess`): numa aula, a criança do Construtor pode
 * ainda não ter liberado o Molda livre, e o bloco vale assim mesmo. Quem corta as ferramentas é a
 * faixa do professor (`allowTools`).
 */

import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useBodyScrollLock } from '@sistemazero/ui/scroll-lock'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  ArrowLeftRight,
  Box,
  CheckCheck,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Send,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '../../lib/api'
import { cn } from '../../lib/cn'
import { useLearningRequestInstance } from '../../lib/learning-request-instance'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import type { LessonDraftConflictOutcome, LessonDraftRemote } from '../../lib/lesson-draft-cloud'
import {
  moldaLessonDocumentId,
  moldaLessonNamespace,
  prepareMoldaSubmission,
  resolveMoldaLessonSeed,
} from '../../lib/molda-lesson'
import { measureMoldaLessonGlb } from '../../lib/molda-lesson-glb'
import { PendingLearningOperation } from '../../lib/pending-learning-operation'
import { requestPersistentStorage } from '../../lib/persistent-storage'
import type { MoldaBlock, MoldaStateView, MoldaSubmissionResultView } from '../../lib/types'
import { renderZappyPlatformListen } from '../creator/zappy-platform-listen'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { useLessonCopy } from '../lesson-copy-context'
import {
  LessonDraftStatus,
  useLessonDraftEditor,
  useLessonDraftRetry,
  useLessonDraftState,
} from '../lesson-draft-status'
import { useLessonPlayer } from '../lesson-player-context'
import { useLessonSection } from '../lesson-section-context'
import { EXPANDED_EXIT_ATTR, EXPANDED_EXIT_EDITOR, LessonVideoToggle } from '../lesson-video-float'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import {
  createMoldaLessonStore,
  type MoldaDraftDeps,
  moldaDraftProducer,
  prepareMoldaLessonDraft,
  resolveMoldaConflict,
  swapOtherModel,
} from './lesson-molda-draft'
import { loadMoldaLessonModule, type MoldaLessonModule } from './molda-loader'

// Só o Explorador vê as duas versões lado a lado: as outras faixas não pagam por ela.
const DuasVersoesDoExplorador = dynamic(
  () => import('../lesson-ui/duas-versoes-explorador').then((m) => m.DuasVersoesDoExplorador),
  { ssr: false },
)

type MoldaComponent = MoldaLessonModule['MoldaLesson']
type MoldaHandle = import('@sistemazero/molda/lesson').MoldaLessonHandle

const MESSAGE_MAX = 1000

/**
 * As frases do servidor que já falam com a criança (o resto vira o recado genérico): o teto de
 * triângulos ("O modelo passou de…") e a página de outra geração ("Atualize a página…"). Só o
 * começo exato: "O modelo é inválido em /nodes/3" é recado técnico e não pode ir para a tela.
 */
const FRASE_DO_SERVIDOR = /^(O modelo passou|Atualize a página)/

/**
 * "Expandir" sobrevive ao `router.refresh()` que o envio dispara (mesma solução do Pinta e do
 * Estúdio: Map de MÓDULO, limpo por um F5 real).
 */
const expandedByBlock = new Map<string, boolean>()

/** Deixa o React desmontar a oficina antes de gravar no banco dela. */
const proximoQuadro = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** A oficina tem edição que o armazenamento não confirmou: parar agora a perderia. */
class OficinaNaoSalvouError extends Error {
  constructor() {
    super('O modelo da oficina ainda não foi salvo')
  }
}

/** A impressão do que o banco do bloco guarda (depois de trocar o modelo de lá). */
async function lerImpressaoDoBanco(store: MoldaDraftDeps['store']): Promise<string | null> {
  const guardado = await store.read().catch(() => null)
  return guardado ? await moldaContentFingerprint(guardado.wire) : null
}

/**
 * O que a oficina mostra agora. Fechada = ainda abrindo, parada para gravar no banco ou sem módulo:
 * a tela não diz nada (antes de abrir, o `getDocument` devolve o documento INICIAL, que pode ser o
 * começo do professor) e a verdade é o banco do bloco. Aberta: `confirmado` diz se o
 * armazenamento confirmou o que está na tela (o `flush`).
 */
type EstadoDaOficina =
  | { aberta: false }
  | { aberta: true; confirmado: boolean; fingerprint: string }

/** A impressão de um JSON que trafega (o texto do `flush`, como no envio). */
async function impressaoDoTexto(json: string): Promise<string | null> {
  try {
    return await moldaContentFingerprint(JSON.parse(json))
  } catch {
    return null
  }
}

/** A impressão de um documento já lido (o `getDocument` da oficina). */
async function impressaoDoDocumento(
  mod: MoldaLessonModule,
  document: Parameters<MoldaLessonModule['sceneToJson']>[0] | null | undefined,
): Promise<string | null> {
  try {
    return document ? await moldaContentFingerprint(mod.sceneToJson(document)) : null
  } catch {
    return null
  }
}

/**
 * A impressão do documento INICIAL como a oficina o lê (o `getDocument` de antes de abrir devolve
 * exatamente essa leitura).
 */
async function impressaoDaSemente(
  mod: MoldaLessonModule,
  initial: unknown,
): Promise<string | null> {
  try {
    const read = mod.readSceneDocument(initial)
    return read.status === 'valid' ? await impressaoDoDocumento(mod, read.document) : null
  } catch {
    return null
  }
}

interface MoldaBlockProps {
  blockId: string
  blockRevision?: string
  content: MoldaBlock
  moldaState: MoldaStateView | null
  /** A aula guiada Kids estica a oficina; a página normal mantém sua altura. */
  fillHeight?: boolean
}
export function MoldaBlockView(props: MoldaBlockProps) {
  const player = useLessonPlayer()
  return (
    <MoldaBlockSession
      key={`${player?.viewerId}:${player?.lessonId}:${props.blockId}`}
      {...props}
    />
  )
}
function MoldaBlockSession({
  blockId,
  blockRevision,
  content,
  moldaState,
  fillHeight = false,
}: MoldaBlockProps) {
  const player = useLessonPlayer()
  const explorador = creatorBandVisual(player?.creatorBand) === 'explorador'
  const creatorPresentation = useCreatorPresentationState({
    tool: 'molda',
    band: player?.creatorBand ?? null,
    viewerId: player?.viewerId ?? null,
    endpoint: player?.creatorPreferencesEndpoint,
    readOnly: player?.creatorPreferencesReadOnly ?? false,
  })
  // A Proposta da parte (Visionário, 18/12/2026): o objetivo é o título da parte (sem parte em
  // volta, vazio) e o resto vem do `brief` do bloco. Só a tela do Visionário a mostra.
  const tituloDaParte = useLessonSection()?.titulo ?? ''
  const lessonBrief = useMemo(
    () => lessonBriefView(tituloDaParte, content.brief),
    [tituloDaParte, content.brief],
  )
  const pendingDelivery = useRef(new PendingLearningOperation())
  const { molda, rascunho } = useLessonCopy()
  const lessonId = player?.lessonId ?? ''
  // O rascunho na CONTA: só com o app que fala com a nuvem (o Kids), com perfil e numa aula de
  // verdade, e só se esse app já conhece a fila do Molda.
  const draftChannel = player?.lessonDrafts?.molda
  const channel =
    draftChannel?.supported && player?.viewerId && player.lessonId ? draftChannel : null
  const draftState = useLessonDraftState(channel, blockId)
  const namespace = moldaLessonNamespace(blockId, player?.viewerId)

  const [mod, setMod] = useState<MoldaLessonModule | null>(null)
  const [initialDocument, setInitialDocument] = useState<unknown>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(moldaState?.submitted ?? false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(moldaState?.submittedAt ?? null)
  const [reviewed, setReviewed] = useState<boolean>(moldaState?.reviewed ?? false)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messageSpoken, setMessageSpoken] = useState(false)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [expanded, setExpanded] = useState(() => expandedByBlock.get(blockId) ?? false)
  // A oficina sai da tela enquanto o banco do bloco recebe outro modelo (conta, "outra versão").
  // Contador: duas gravações que se cruzam só remontam a oficina quando a última termina.
  const [paused, setPaused] = useState(false)
  const pausasRef = useRef(0)
  // Durante o envio a versão da conta não troca o modelo da tela (ver `conflitoRef`).
  const enviandoRef = useRef(false)
  const captureInstance = useLearningRequestInstance(
    `${player?.viewerId}:${lessonId}:${blockId}:${blockRevision}`,
    () => {
      enviandoRef.current = false
      setSubmitting(false)
    },
  )
  const [draftDeps, setDraftDeps] = useState<MoldaDraftDeps | null>(null)
  const [hasOther, setHasOther] = useState(false)
  const [otherOpen, setOtherOpen] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [otherNote, setOtherNote] = useState<string | null>(null)
  const [contaNote, setContaNote] = useState<string | null>(null)
  const [trazendoDaConta, setTrazendoDaConta] = useState(false)
  const trazendoRef = useRef(false)
  const [sentFingerprint, setSentFingerprint] = useState<string | null>(
    moldaState?.contentFingerprint ?? null,
  )
  const [currentFingerprint, setCurrentFingerprint] = useState<string | null>(null)
  // O banco do bloco guarda um modelo que esta página não lê (`onUnreadableDraft` da oficina).
  const [ilegivel, setIlegivel] = useState<'unsupported' | 'invalid' | null>(null)
  const [recomecoOpen, setRecomecoOpen] = useState(false)
  const [recomecando, setRecomecando] = useState(false)
  const [recomecoNote, setRecomecoNote] = useState<string | null>(null)
  // Remonta a oficina com uma `key` nova depois de recomeçar.
  const [geracao, setGeracao] = useState(0)

  const handleRef = useRef<MoldaHandle | null>(null)
  const modRef = useRef<MoldaLessonModule | null>(null)
  modRef.current = mod
  const initialDocumentRef = useRef<unknown>(null)
  initialDocumentRef.current = initialDocument

  /**
   * Lê a oficina sem confiar no `getDocument` de antes de ela abrir. O `flush` confirma o que está
   * na tela; sem confirmação, a tela igual ao documento inicial quer dizer "ainda abrindo" (ou
   * nada mudou), e só uma tela diferente dele é edição que o armazenamento recusou.
   */
  const lerOficina = useCallback(async (): Promise<EstadoDaOficina> => {
    const handle = handleRef.current
    const loaded = modRef.current
    if (!handle || !loaded) return { aberta: false }
    const flushed = await handle.flush().catch(() => null)
    if (flushed) {
      const fingerprint = await impressaoDoTexto(flushed.json)
      if (fingerprint) return { aberta: true, confirmado: true, fingerprint }
    }
    const [tela, semente] = await Promise.all([
      impressaoDoDocumento(loaded, handle.getDocument()),
      impressaoDaSemente(loaded, initialDocumentRef.current),
    ])
    if (!tela || tela === semente) return { aberta: false }
    return { aberta: true, confirmado: false, fingerprint: tela }
  }, [])

  /**
   * Grava no banco do bloco com a oficina DESMONTADA (o salvamento dela recusaria a revisão). Com
   * edição que o armazenamento não confirmou, NÃO para (lança `OficinaNaoSalvouError`): desmontar
   * agora jogaria fora o que a criança acabou de fazer.
   */
  const comOficinaParada = useCallback(
    async <T,>(work: () => Promise<T>): Promise<T> => {
      const oficina = await lerOficina()
      if (oficina.aberta && !oficina.confirmado) throw new OficinaNaoSalvouError()
      pausasRef.current += 1
      setPaused(true)
      await proximoQuadro()
      try {
        return await work()
      } finally {
        pausasRef.current -= 1
        if (pausasRef.current === 0) setPaused(false)
      }
    },
    [lerOficina],
  )

  const conflitoRef = useRef<
    (
      deps: MoldaDraftDeps,
      remote: LessonDraftRemote,
      firstContact: boolean,
    ) => Promise<LessonDraftConflictOutcome | undefined>
  >(async () => undefined)
  conflitoRef.current = async (deps, remote, firstContact) => {
    // Durante o envio a criança está mandando o que vê: a versão da conta fica como a "outra" (o
    // botão "Outra versão" traz depois) em vez de trocar o modelo da tela no meio do envio.
    const abrir = firstContact && !enviandoRef.current
    if (abrir) {
      trazendoRef.current = true
      setTrazendoDaConta(true)
    }
    try {
      // Fora do primeiro contato só o banco da "outra" muda: a oficina pode seguir montada.
      let desfecho: Awaited<ReturnType<typeof resolveMoldaConflict>>
      if (abrir) {
        try {
          desfecho = await comOficinaParada(() => resolveMoldaConflict(deps, remote, true))
        } catch (error) {
          if (!(error instanceof OficinaNaoSalvouError)) throw error
          // A tela tem edição sem salvar: ela fica aberta e a versão da conta vai para a "outra".
          desfecho = await resolveMoldaConflict(deps, remote, false)
          if (desfecho.kept) setContaNote(molda.contaFicouNaOutra)
        }
      } else {
        desfecho = await resolveMoldaConflict(deps, remote, false)
      }
      if (desfecho.kept) setHasOther(true)
      if (desfecho.opened) {
        setContaNote(rascunho.trouxeDaConta)
        // A oficina reabre com o modelo da conta: "mudou depois do envio" compara com ELE.
        setCurrentFingerprint(await lerImpressaoDoBanco(deps.store))
      }
      return desfecho.adoptedAt === null
        ? undefined
        : { adopted: { updatedAt: desfecho.adoptedAt } }
    } finally {
      if (abrir) {
        trazendoRef.current = false
        setTrazendoDaConta(false)
      }
    }
  }
  const aoConflitar = useCallback(
    (deps: MoldaDraftDeps) =>
      (remote: LessonDraftRemote, { firstContact }: { firstContact: boolean }) =>
        conflitoRef.current(deps, remote, firstContact),
    [],
  )
  const subirRef = useRef<() => void>(() => {})
  const subirRascunho = useCallback(() => {
    if (!draftDeps || trazendoRef.current) return
    draftDeps.channel.enqueue(
      blockId,
      moldaDraftProducer(draftDeps, setCurrentFingerprint),
      aoConflitar(draftDeps),
    )
  }, [draftDeps, blockId, aoConflitar])
  subirRef.current = subirRascunho

  // Semeia UMA vez por bloco: re-executar com o estado da entrega nas dependências gravaria por
  // cima do que a criança está modelando.
  // biome-ignore lint/correctness/useExhaustiveDependencies: semeia UMA vez por bloco, de propósito
  useEffect(() => {
    let active = true
    requestPersistentStorage()
    void (async () => {
      setLoadError(false)
      const result = await loadMoldaLessonModule()
      if (!active) return
      if (!result.module) {
        console.error('Não foi possível carregar o Molda do bloco.', result.error)
        setLoadError(true)
        return
      }
      const loaded = result.module
      const documentId = moldaLessonDocumentId(blockId)
      const store = createMoldaLessonStore(loaded, namespace, documentId)
      const deps: MoldaDraftDeps | null = channel
        ? {
            channel,
            blockId,
            store,
            backup: createMoldaLessonStore(loaded, `${namespace}-outra`, documentId),
          }
        : null
      const lerEntrega = async () =>
        lessonId
          ? ((
              await apiGet<{ scene: unknown | null }>(
                `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/molda-submission`,
              ).catch(() => null)
            )?.scene ?? null)
          : null

      // 1. O rascunho deste navegador (e, com a conta, a versão mais nova entre as três).
      let guardado = false
      if (deps) {
        try {
          const enviado =
            moldaState?.submitted && moldaState.submittedAt
              ? {
                  at: Date.parse(moldaState.submittedAt),
                  fingerprint: moldaState.contentFingerprint ?? null,
                }
              : null
          const preparo = await prepareMoldaLessonDraft({
            ...deps,
            submission: enviado,
            readSubmission: lerEntrega,
          })
          if (!active) return
          guardado = preparo.stored
          setHasOther(preparo.other)
          setCurrentFingerprint(preparo.fingerprint)
          if (preparo.upload)
            channel?.enqueue(
              blockId,
              moldaDraftProducer(deps, setCurrentFingerprint),
              aoConflitar(deps),
            )
        } catch (error) {
          console.warn('[rascunho-da-aula] não deu para trazer o modelo da conta', error)
        }
      }
      if (!guardado) guardado = (await store.read().catch(() => null)) !== null
      if (!active) return

      const comeco = () => {
        try {
          return loaded.createLessonSceneDocument({
            start: content.start,
            modelName: content.modelName,
            id: documentId,
          })
        } catch {
          // Começo que a oficina não monta: o `<MoldaLesson>` mostra o recado de autoria.
          return null
        }
      }
      // 2. Banco vazio: a entrega desta aula, senão o começo do professor. Com algo no banco o
      // documento inicial é só a identidade (o que está guardado vence).
      const semente = guardado
        ? comeco()
        : await resolveMoldaLessonSeed({
            submitted: Boolean(lessonId) && Boolean(moldaState?.submitted),
            loadSubmission: async () => {
              const entrega = await lerEntrega()
              return entrega && typeof entrega === 'object'
                ? { ...(entrega as Record<string, unknown>), id: documentId }
                : null
            },
            start: comeco,
          })
      if (!active) return
      setDraftDeps(deps)
      setInitialDocument(semente)
      setMod(loaded)
    })()
    return () => {
      active = false
    }
  }, [blockId, loadAttempt])

  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      // O Esc dentro da oficina é dela (soltar a ferramenta, desfazer a seleção, fechar um
      // painel): só recolhe o modo expandido o Esc que nasce fora dela.
      if ((e.target as Element | null)?.closest?.('[data-molda-lesson]')) return
      if (document.querySelector('[role="menu"],[role="dialog"]')) return
      setExpanded(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded])

  useEffect(() => {
    expandedByBlock.set(blockId, expanded)
  }, [blockId, expanded])

  useBodyScrollLock(expanded)
  useReportActivityExpanded(expanded)

  // `true` só quando enviou: o "Pronto!" da tela da faixa (`onFinish`) usa o mesmo caminho.
  const submit = useCallback(async (): Promise<boolean> => {
    const isCurrent = captureInstance()
    if (!isCurrent()) return false
    const handle = handleRef.current
    if (!handle) return false
    enviandoRef.current = true
    setSubmitting(true)
    setError(null)
    try {
      // ⚠️ GRAVA antes de ler (o autosave da oficina é adiado) e confere os tetos: o JSON sempre,
      // o GLB só quando o modelo vai para uma vaga de arte do Estúdio.
      const prepared = await prepareMoldaSubmission(handle, {
        ...(content.artSlot ? { measureGlb: measureMoldaLessonGlb } : {}),
      })
      if (!prepared.ok) {
        setError(
          prepared.reason === 'too-big'
            ? molda.grandeDemais
            : prepared.reason === 'glb-failed'
              ? molda.naoVirouArquivo
              : molda.naoSalvou,
        )
        return false
      }
      const fingerprint = await moldaContentFingerprint(prepared.scene)
      // O rascunho sobe junto, em tentativa: a entrega nunca depende da nuvem dele.
      if (channel) {
        subirRef.current()
        await channel.flush(4000).catch(() => {})
      }
      const note = message.trim()
      if (!isCurrent()) return false
      const command = pendingDelivery.current.capture(
        `${player?.viewerId}:${lessonId}:${blockId}`,
        {
          revision: blockRevision,
          scene: prepared.scene,
          ...(note ? { message: note } : {}),
          ...(note && messageSpoken ? { messageSpoken: true } : {}),
          ...(fingerprint ? { fingerprint } : {}),
        },
      )
      const res = await apiSend<MoldaSubmissionResultView>(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/molda-submission`,
        'POST',
        command,
        { 'x-sz-viewer': player?.viewerId ?? '' },
      )
      if (!isCurrent()) return false
      pendingDelivery.current.confirmed(command.operationId)
      setSentFingerprint(fingerprint)
      setCurrentFingerprint(fingerprint)
      setSubmitted(true)
      setSubmittedAt(res.submittedAt)
      setReviewed(false)
      setMessage('')
      setMessageSpoken(false)
      player?.refreshAfterStudio?.()
      return true
    } catch (err) {
      if (!isCurrent()) return false
      const apiErr = err as ApiError
      setError(
        apiErr?.code === 'PAYLOAD_TOO_LARGE'
          ? molda.grandeDemais
          : apiErr?.code === 'VALIDATION_ERROR'
            ? FRASE_DO_SERVIDOR.test(apiErr.message ?? '')
              ? apiErr.message
              : molda.recusado
            : molda.naoEnviou,
      )
      return false
    } finally {
      if (isCurrent()) {
        enviandoRef.current = false
        setSubmitting(false)
      }
    }
  }, [
    captureInstance,
    lessonId,
    blockId,
    blockRevision,
    player,
    message,
    messageSpoken,
    channel,
    content.artSlot,
    molda,
  ])

  const lerVersoes = useCallback(async () => {
    const [daqui, outra] = await Promise.all([draftDeps?.store.read(), draftDeps?.backup.read()])
    return {
      daqui: { quando: daqui?.updatedAt ?? null, capa: null },
      outra: { quando: outra?.updatedAt ?? null, capa: null },
    }
  }, [draftDeps])

  const doSwap = useCallback(async () => {
    if (!draftDeps) return
    setSwapping(true)
    setOtherNote(null)
    try {
      const trocou = await comOficinaParada(() => swapOtherModel(draftDeps))
      if (!trocou) {
        setHasOther(false)
        setOtherOpen(false)
        return
      }
      setContaNote(null)
      setOtherOpen(false)
      setCurrentFingerprint(await lerImpressaoDoBanco(draftDeps.store))
      subirRef.current()
    } catch (error) {
      setOtherNote(
        error instanceof OficinaNaoSalvouError ? molda.naoSalvou : rascunho.outraVersaoFalhou,
      )
    } finally {
      setSwapping(false)
    }
  }, [draftDeps, comOficinaParada, rascunho.outraVersaoFalhou, molda.naoSalvou])

  /**
   * Recomeçar um modelo que não abre: com a oficina desmontada, o começo do professor entra no
   * banco do bloco APAGANDO o registro ilegível (`force`), e a oficina remonta com `key` nova. Só
   * depois da confirmação da criança (destrói o que estava guardado neste aparelho).
   */
  const recomecar = useCallback(async () => {
    const loaded = modRef.current
    if (!loaded) return
    setRecomecando(true)
    setRecomecoNote(null)
    try {
      const comeco = loaded.createLessonSceneDocument({
        start: content.start,
        modelName: content.modelName,
        id: moldaLessonDocumentId(blockId),
      })
      await comOficinaParada(async () => {
        await loaded.replaceLessonSceneDraft(namespace, comeco, { force: true })
        setGeracao((g) => g + 1)
      })
      setIlegivel(null)
      setRecomecoOpen(false)
      setCurrentFingerprint(await impressaoDoDocumento(loaded, comeco))
    } catch {
      setRecomecoNote(molda.comecarDeNovoFalhou)
    } finally {
      setRecomecando(false)
    }
  }, [blockId, content.start, content.modelName, namespace, comOficinaParada, molda])

  const mudouDepoisDoEnvio = useMemo(
    () =>
      Boolean(
        submitted &&
          sentFingerprint &&
          currentFingerprint &&
          sentFingerprint !== currentFingerprint,
      ),
    [submitted, sentFingerprint, currentFingerprint],
  )

  const MoldaLesson = mod?.MoldaLesson as MoldaComponent | undefined
  const ready = Boolean(MoldaLesson) && !paused
  const retryDraft = useLessonDraftRetry(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    blockId,
  )
  const savingDrafts = useLessonDraftEditor(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    'molda',
    blockId,
    {
      // Oficina fechada (abrindo ou parada): nada na tela para gravar, e o banco é o que já sobe.
      // Só a edição que o armazenamento recusou é falha de salvar.
      save: async () => {
        const oficina = await lerOficina()
        if (!oficina.aberta) return
        if (!oficina.confirmado) throw new Error('Não foi possível salvar o modelo')
        subirRef.current()
      },
      // Sem envio, o servidor pede o envio; envio sem impressão passa. Com a oficina aberta, a tela
      // decide (a régua do envio, mesmo com o salvar falhando); fechada, o banco do bloco decide.
      // NUNCA o documento inicial de antes de a oficina abrir (o começo do professor diria "mudou").
      matchesSubmission: async () => {
        if (!submitted || !sentFingerprint) return true
        const oficina = await lerOficina()
        if (oficina.aberta) return oficina.fingerprint === sentFingerprint
        if (!draftDeps) return false
        return (await lerImpressaoDoBanco(draftDeps.store)) === sentFingerprint
      },
    },
  )
  const canSubmit =
    content.purpose !== 'experiment' &&
    (!player?.submissionAllowedBlockIds || player.submissionAllowedBlockIds.includes(blockId))
  // O "Pronto!" da tela da faixa na aula (`FAIXA_NA_AULA`): o MESMO envio do botão do bloco
  // (gravar, tetos, impressão e "envio em dia" inclusos), sem a janela do recado. Estável (por ref)
  // para não refazer a oficina a cada letra do recado.
  const submitRef = useRef(submit)
  submitRef.current = submit
  const aoTerminar = useCallback(() => submitRef.current(), [])

  return (
    <div
      inert={savingDrafts || trazendoDaConta || undefined}
      aria-busy={savingDrafts || trazendoDaConta || undefined}
      data-molda-block=""
      className={cn(
        'flex flex-col gap-3',
        expanded && 'fixed inset-0 z-50 gap-2 bg-background p-3',
        !expanded && fillHeight && 'min-h-0 flex-1',
      )}
    >
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto">
          <LessonDraftStatus
            state={draftState}
            tool="molda"
            onRetry={retryDraft}
            onReload={async () => {
              await Promise.race([
                handleRef.current?.flush().catch(() => null),
                new Promise((resolve) => setTimeout(resolve, 3_000)),
              ])
              window.location.reload()
            }}
          />
        </span>
        <LessonVideoToggle expanded={expanded} size="sm" />
        {hasOther ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOtherNote(null)
              setOtherOpen(true)
            }}
            disabled={!ready || swapping}
          >
            <ArrowLeftRight className="size-4" />
            {rascunho.outraVersao}
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setExpanded((v) => !v)}
          {...(expanded ? { [EXPANDED_EXIT_ATTR]: EXPANDED_EXIT_EDITOR } : {})}
        >
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          {expanded ? 'Reduzir' : 'Expandir'}
        </Button>
        {canSubmit && (
          <Button size="sm" onClick={() => setConfirmOpen(true)} disabled={submitting || !ready}>
            {submitting ? <Spinner /> : <Send className="size-4" />}
            {submitted ? 'Enviar de novo' : molda.enviar}
          </Button>
        )}
      </div>

      <div
        className={cn(
          'isolate overflow-hidden rounded-lg border border-border bg-muted',
          expanded || fillHeight ? 'min-h-0 flex-1' : 'h-[34rem] lg:h-[36rem]',
        )}
      >
        {loadError ? (
          <NaoAbriuDaFaixa
            ferramenta="molda"
            titulo="Seu modelo não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => setLoadAttempt((attempt) => attempt + 1)}
            padrao={
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
                <p>{molda.naoAbriu}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                >
                  Tentar novamente
                </Button>
              </div>
            }
          />
        ) : ready && MoldaLesson ? (
          <MoldaLesson
            presentation={creatorPresentation.presentation}
            presentationControls={creatorPresentation.controls}
            key={geracao}
            handleRef={handleRef}
            initialDocument={initialDocument}
            namespace={namespace}
            {...(content.allowTools ? { allowTools: content.allowTools } : {})}
            {...(content.maxTriangles ? { maxTriangles: content.maxTriangles } : {})}
            lessonBrief={lessonBrief}
            onChange={() => subirRef.current()}
            onUnreadableDraft={setIlegivel}
            // Sem envio (experimentar, parte sem envio), o "Pronto!" da faixa só faz a festa.
            {...(canSubmit ? { onFinish: aoTerminar } : {})}
            // A voz do Zappy no Ouvir da tela da faixa: só no Kids.
            {...(player?.creatorZappyVoice
              ? { renderPlatformListen: renderZappyPlatformListen }
              : {})}
          />
        ) : (
          <EsperaDaFaixa
            ferramenta="molda"
            lugar="parte"
            padrao={
              <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                <Spinner /> {molda.abrindo}
              </div>
            }
          />
        )}
      </div>

      {ilegivel ? (
        // A oficina já mostra o recado dela; aqui ficam as saídas (versão nova: atualizar antes).
        <div className="flex flex-wrap items-center gap-2">
          {ilegivel === 'unsupported' ? (
            <Button size="sm" onClick={() => window.location.reload()}>
              {rascunho.atualizarPagina}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={ilegivel === 'unsupported' ? 'outline' : 'default'}
            onClick={() => {
              setRecomecoNote(null)
              setRecomecoOpen(true)
            }}
            disabled={recomecando}
          >
            {molda.comecarDeNovo}
          </Button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {submitted ? (
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-sm text-accent dark:text-primary">
            <CheckCircle2 className="size-4" />
            {molda.enviado(submittedAt ? new Date(submittedAt).toLocaleString('pt-BR') : null)}
          </p>
          {mudouDepoisDoEnvio ? (
            <p className="sz-lesson-draft-outdated text-sm font-medium">{rascunho.mudouModelo}</p>
          ) : null}
          {reviewed ? (
            <p className="flex items-center gap-2 text-sm text-success">
              <CheckCheck className="size-4" />
              {molda.visto}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {player?.submissionAllowedBlockIds && !player.submissionAllowedBlockIds.includes(blockId)
            ? molda.continueModelando
            : molda.paraConcluir}
        </p>
      )}
      {/* A versão da conta (aberta ou guardada em "Outra versão") vale com ou sem envio. */}
      {contaNote ? <p className="text-sm text-muted-foreground">{contaNote}</p> : null}

      {explorador && otherOpen ? (
        <DuasVersoesDoExplorador
          titulo="Este modelo mudou em outro computador."
          icone={Box}
          carregar={lerVersoes}
          trocando={swapping}
          aviso={otherNote}
          onTrocar={() => void doSwap()}
          onFechar={() => setOtherOpen(false)}
        />
      ) : null}
      <Dialog
        open={otherOpen && !explorador}
        onClose={() => setOtherOpen(false)}
        title={rascunho.outraVersaoTitulo}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOtherOpen(false)}
              disabled={swapping}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={() => void doSwap()} disabled={swapping}>
              {swapping ? <Spinner /> : <ArrowLeftRight className="size-4" />}
              {rascunho.trazer}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">{rascunho.outraVersaoExplica}</p>
        {otherNote ? <p className="mt-2 text-sm text-destructive">{otherNote}</p> : null}
      </Dialog>

      <Dialog
        open={recomecoOpen}
        onClose={() => setRecomecoOpen(false)}
        title={molda.comecarDeNovoTitulo}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRecomecoOpen(false)}
              disabled={recomecando}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={() => void recomecar()} disabled={recomecando}>
              {recomecando ? <Spinner /> : null}
              {molda.comecarDeNovo}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          {ilegivel === 'unsupported' ? molda.comecarDeNovoVersaoNova : molda.comecarDeNovoExplica}
        </p>
        {recomecoNote ? <p className="mt-2 text-sm text-destructive">{recomecoNote}</p> : null}
      </Dialog>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={submitted ? molda.confirmarReenviar : molda.confirmarEnviar}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setConfirmOpen(false)
                void submit()
              }}
              disabled={submitting || voiceBusy}
            >
              <Send className="size-4" />
              Enviar
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">{submitted ? molda.vaiVerDeNovo : molda.vaiVer}</p>
          <label className="block space-y-1">
            <span className="font-medium">Quer escrever um recado? (opcional)</span>
            <Textarea
              id={`molda-teacher-message-${blockId}`}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value.slice(0, MESSAGE_MAX))
                if (!e.target.value.trim()) setMessageSpoken(false)
              }}
              rows={3}
              placeholder={molda.placeholderRecado}
            />
          </label>
          {player?.voiceInput ? (
            <VoiceInputButton
              teamMessage
              viewerId={player.viewerId}
              value={message}
              maxLength={MESSAGE_MAX}
              onChange={setMessage}
              onSpoken={() => setMessageSpoken(true)}
              onBusyChange={setVoiceBusy}
              textareaId={`molda-teacher-message-${blockId}`}
            />
          ) : null}
        </div>
      </Dialog>
    </div>
  )
}
