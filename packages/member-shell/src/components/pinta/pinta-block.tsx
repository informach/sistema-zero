'use client'

import { lessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import { useCreatorPresentationState } from '../creator/use-creator-presentation-state'

/**
 * Bloco de aula do PINTA: o ateliê de desenho embarcado, com o desenho já criado pelo professor.
 * Espelha o `studio-block` no que importa (rascunho local, enviar ao professor com recado,
 * expandir) e deixa de fora o que é do Estúdio (auto-correção, Compartilhar no Mural, runtime Pro).
 *
 * ⭐ **O rascunho é o próprio ARMAZENAMENTO injetado.** Diferente do Estúdio (que tem o store local
 * dele e é semeado por prop), aqui o `<PintaLesson>` recebe um banco PRÓPRIO por bloco + perfil, e
 * a regra "o que já está guardado vence o desenho inicial" mora dentro dele. Logo o rascunho local
 * não aparece na ordem de seed daqui: só decidimos qual desenho oferecer como INICIAL quando o
 * armazenamento ainda está vazio — e aí a ordem é entrega → cadeia → desenho do professor.
 */

import { isPintaLessonDelivery } from '@sistemazero/core/learning'
import {
  type PintaWorkshopAsset,
  pintaLessonDocumentFingerprint,
  workshopAssetBundleToJson,
} from '@sistemazero/pinta/assets/lesson'
import { Button } from '@sistemazero/ui/button'
import { useBodyScrollLock } from '@sistemazero/ui/scroll-lock'
import { Spinner } from '@sistemazero/ui/spinner'
import { ArrowLeftRight, Download, Pencil } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { apiGet, apiSend } from '../../lib/api'
import { cn } from '../../lib/cn'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import type { LessonDraftConflictOutcome, LessonDraftRemote } from '../../lib/lesson-draft-cloud'
import { requestPersistentStorage } from '../../lib/persistent-storage'
import { sendPintaDelivery } from '../../lib/pinta-delivery-send'
import {
  decodePintaLessonSeed,
  loadPintaLessonDelivery,
  loadPintaLessonModel,
} from '../../lib/pinta-lesson-document'
import { resolvePintaSeed } from '../../lib/pinta-seed'
import type { PintaBlock, PintaStateView, PintaSubmissionResultView } from '../../lib/types'
import { AcoesDaAtividade } from '../atividade/acoes'
import {
  EstadoDoEnvio,
  type FalhaDoEnvio,
  JanelaDeEnvio,
  quandoFoiEnviado,
} from '../atividade/enviar'
import { useFaixaDaAtividade } from '../atividade/faixa'
import { OutraVersao } from '../atividade/outra-versao'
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
import {
  migrateHistoricalPintaRecovery,
  type PintaDocumentDraftDeps,
  preparePintaDocumentDraft,
  resolvePintaDocumentConflict,
  seedPintaLessonDocument,
  swapPintaDocumentRecovery,
} from './lesson-pinta-document'
import { pintaDraftProducer } from './lesson-pinta-draft'
import { loadPintaLessonModule, type PintaLessonModule } from './pinta-loader'

/** O módulo do Pinta é carregado só no client (IndexedDB/canvas não existem no SSR). */
type PintaComponent = PintaLessonModule['PintaLesson']
type PintaHandle = import('@sistemazero/pinta/lesson').PintaHandle
type PintaPersistence = import('@sistemazero/pinta/lesson').PintaPersistence<PintaWorkshopAsset>
type DocumentContext = PintaDocumentDraftDeps & { rootId: string }

const MESSAGE_MAX = 1000

/**
 * "Expandir" precisa SOBREVIVER ao `router.refresh()` que o envio dispara (o bloco re-monta com
 * `submitted:true` e um `useState` comum voltaria a `false` — a criança caía da tela cheia).
 * Mesma solução do Estúdio: Map de MÓDULO, limpo por um F5 real.
 */
const expandedByBlock = new Map<string, boolean>()

/** Banco próprio por BLOCO + PERFIL: irmãos no mesmo navegador não misturam o rascunho. */
function draftNamespace(blockId: string, viewerId: string | undefined): string {
  return viewerId ? `aula-${blockId}-${viewerId}` : `aula-${blockId}`
}

export function PintaBlockView({
  blockId,
  blockRevision,
  content,
  pintaState,
  fillHeight = false,
  rotulo,
}: {
  blockId: string
  blockRevision?: string
  content: PintaBlock
  pintaState: PintaStateView | null
  /** A aula guiada do kids estica o editor; a página normal usa altura fixa. */
  fillHeight?: boolean
  /** O rótulo da parte: no Kids, ele divide a linha com os botões. */
  rotulo?: ReactNode
}) {
  const player = useLessonPlayer()
  const { kids } = useFaixaDaAtividade()
  const creatorPresentation = useCreatorPresentationState({
    tool: 'pinta',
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
  const { pinta, rascunho } = useLessonCopy()
  const lessonId = player?.lessonId ?? ''
  // O rascunho guardado na CONTA (10/10/2026), como no Estúdio da aula: só com o app que fala
  // com a nuvem (o Kids), com perfil e numa aula de verdade.
  const draftChannel = player?.lessonDrafts?.pinta
  const channel =
    draftChannel?.supported && player?.viewerId && player.lessonId ? draftChannel : null
  const draftState = useLessonDraftState(channel, blockId)

  const [mod, setMod] = useState<PintaLessonModule | null>(null)
  const [persistence, setPersistence] = useState<PintaPersistence | null>(null)
  const [initialDocument, setInitialDocument] = useState<string | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(pintaState?.submitted ?? false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(pintaState?.submittedAt ?? null)
  const [reviewed, setReviewed] = useState<boolean>(pintaState?.reviewed ?? false)
  const [error, setError] = useState<FalhaDoEnvio | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [message, setMessage] = useState('')
  // O recado tem texto que veio da fala (botão "Falar"): a equipe vê o chip "falado".
  const [messageSpoken, setMessageSpoken] = useState(false)
  // A fala ainda vira texto: o "Enviar" espera (senão o recado sai sem ela).
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [expanded, setExpanded] = useState(() => expandedByBlock.get(blockId) ?? false)
  // Trocar pela "outra versão" remonta o editor com o desenho novo.
  const [pintaVersion, setPintaVersion] = useState(0)
  const [draftDeps, setDraftDeps] = useState<DocumentContext | null>(null)
  const [hasOther, setHasOther] = useState(false)
  const [otherOpen, setOtherOpen] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [otherNote, setOtherNote] = useState<string | null>(null)
  // A conta tinha um desenho que este aparelho não conhecia e ele abriu por cima (primeiro contato).
  const [contaNote, setContaNote] = useState<string | null>(null)
  // Enquanto o desenho da conta sobe para cima, o editor fica parado e nada sobe (ver o Estúdio).
  const [trazendoDaConta, setTrazendoDaConta] = useState(false)
  const trazendoRef = useRef(false)
  const [sentFingerprint, setSentFingerprint] = useState<string | null>(
    pintaState?.contentFingerprint ?? null,
  )
  const [currentFingerprint, setCurrentFingerprint] = useState<string | null>(null)

  const handleRef = useRef<PintaHandle | null>(null)
  // O conflito na subida (`resolvePintaConflict`). Num ref porque a fila guarda o callback e ele
  // precisa do editor de agora. No primeiro contato a versão da conta passa para cima: guarda o
  // que está na tela antes e remonta o editor com ela.
  const conflitoRef = useRef<
    (
      deps: DocumentContext,
      remote: LessonDraftRemote,
      firstContact: boolean,
    ) => Promise<LessonDraftConflictOutcome | undefined>
  >(async () => undefined)
  conflitoRef.current = async (deps, remote, firstContact) => {
    trazendoRef.current = true
    setTrazendoDaConta(true)
    try {
      const outcome = await resolvePintaDocumentConflict(
        {
          ...deps,
          save: async () => (handleRef.current ? handleRef.current.save() : false),
        },
        remote,
        firstContact,
      )
      if (outcome.kept) setHasOther(true)
      if (outcome.document) {
        setInitialDocument(outcome.document)
        setDraftDeps({ ...deps, rootId: outcome.rootId })
        setPintaVersion((version) => version + 1)
        setContaNote(rascunho.trouxeDaConta)
        setCurrentFingerprint(
          await pintaLessonDocumentFingerprint(await decodePintaLessonSeed(outcome.document)),
        )
      }
      return outcome.adoptedAt === null ? undefined : { adopted: { updatedAt: outcome.adoptedAt } }
    } finally {
      trazendoRef.current = false
      setTrazendoDaConta(false)
    }
  }
  // Estável: só lê o ref, então a fila pode guardar o callback sem prendê-lo a um render velho.
  const aoConflitar = useCallback(
    (deps: DocumentContext) =>
      (remote: LessonDraftRemote, { firstContact }: { firstContact: boolean }) =>
        conflitoRef.current(deps, remote, firstContact),
    [],
  )
  // A subida do rascunho, num ref: o banco embrulhado é criado uma vez, na carga.
  const subirRef = useRef<() => void>(() => {})
  const subirRascunho = useCallback(() => {
    if (!draftDeps || trazendoRef.current) return
    if (!draftDeps.channel) return
    draftDeps.channel.enqueue(
      blockId,
      pintaDraftProducer(draftDeps, setCurrentFingerprint),
      aoConflitar(draftDeps),
    )
  }, [draftDeps, blockId, aoConflitar])
  subirRef.current = subirRascunho

  // As demais dependências (desenho inicial, estado da entrega, aula, perfil) são a SEMENTE:
  // re-executar com elas re-hidrataria o editor por cima do que a criança está desenhando.
  // biome-ignore lint/correctness/useExhaustiveDependencies: semeia UMA vez por bloco, de propósito
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    // O rascunho vive no IndexedDB: pede persistência p/ o navegador não despejá-lo
    // (Safari ~7 dias sem visita; pressão de disco). Best-effort, 1× por sessão.
    requestPersistentStorage()
    void (async () => {
      setLoadError(false)
      const result = await loadPintaLessonModule()
      if (!active) return
      if (!result.module) {
        console.error('Não foi possível carregar o Pinta do bloco.', result.error)
        setLoadError(true)
        return
      }
      const loaded = result.module
      if (!active) return
      try {
        const namespace = draftNamespace(blockId, player?.viewerId ?? undefined)
        const base = loaded.createWorkshopPintaPersistence({ namespace, lessonDocument: true })
        const path =
          '/api/members/lessons/' +
          encodeURIComponent(lessonId) +
          '/blocks/' +
          encodeURIComponent(blockId)
        const read = (route: string) => async () => {
          const view = await apiGet<{ asset: unknown | null }>(path + '/' + route, undefined, {
            signal: controller.signal,
          })
          if (!view.asset) return null
          if (!isPintaLessonDelivery(view.asset)) return view.asset
          if (!player?.viewerId) throw Error('Abra a aula na sua conta para retomar o desenho.')
          return (
            await loadPintaLessonDelivery(
              view,
              {
                userId: player.viewerId,
                ...(route === 'pinta-submission' ? { blockId } : {}),
              },
              { signal: controller.signal },
            )
          ).json
        }
        const model = PintaLessonModelSchema.safeParse(content.initialAsset)
        const original = loaded.pintaAssetFromWire(content.initialAsset)
        const historicalRootId = model.success ? model.data.root.id : original?.id
        const deps: PintaDocumentDraftDeps = {
          store: base,
          blockId,
          ...(channel ? { channel } : {}),
          ...(historicalRootId ? { historicalRootId } : {}),
        }
        const prepared = await preparePintaDocumentDraft({
          ...deps,
          signal: controller.signal,
          submission:
            pintaState?.submitted && pintaState.submittedAt
              ? {
                  at: Date.parse(pintaState.submittedAt),
                  fingerprint: pintaState.contentFingerprint ?? null,
                }
              : null,
          readSubmission: lessonId ? read('pinta-submission') : async () => null,
        })
        if (!active) return
        let document = prepared.document
        let rootId = prepared.rootId
        if (!document) {
          const seed = await resolvePintaSeed({
            initialAsset: content.initialAsset,
            ...(model.success
              ? {
                  loadInitial: async () => {
                    const view = await apiGet<unknown>(path + '/pinta-model', undefined, {
                      signal: controller.signal,
                    })
                    return (
                      await loadPintaLessonModel(view, model.data, { signal: controller.signal })
                    ).json
                  },
                }
              : {}),
            chain: content.chain,
            submitted: Boolean(lessonId) && Boolean(pintaState?.submitted),
            loadSubmission: lessonId ? read('pinta-submission') : async () => null,
            loadCarryover: lessonId ? read('pinta-carryover') : async () => null,
            aborted: () => !active,
          })
          if (!active) return
          const opened = await seedPintaLessonDocument(base, seed)
          document = opened.json
          rootId = opened.rootId
        }
        if (!document || !rootId || !base.lessonDocument) throw Error('O desenho está incompleto.')
        await migrateHistoricalPintaRecovery(
          deps,
          loaded.createWorkshopPintaPersistence({ namespace: namespace + '-outra' }),
        )
        if (!active) return
        const context: DocumentContext = { ...deps, rootId }
        setHasOther(!!(await base.lessonDocument.captureRecovery()))
        setCurrentFingerprint(
          await pintaLessonDocumentFingerprint(await decodePintaLessonSeed(document)),
        )
        setDraftDeps(context)
        setPersistence(() => base)
        setInitialDocument(document)
        setMod(loaded)
        if (prepared.fromCloud) setContaNote(rascunho.trouxeDaConta)
        if ((prepared.upload || !prepared.document) && channel && !prepared.outdated)
          channel.enqueue(
            blockId,
            pintaDraftProducer(context, setCurrentFingerprint),
            aoConflitar(context),
          )
      } catch {
        if (active) setLoadError(true)
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [blockId, loadAttempt])

  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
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
  // O vídeo da parte sai de baixo do Pinta expandido (o flutuante da aula).
  useReportActivityExpanded(expanded)

  const deliveryRequest = useRef<{ key: string; id: string } | null>(null)
  // `true` só quando enviou: o "Pronto!" da tela da faixa (`onFinish`) usa o mesmo caminho.
  const submit = useCallback(async (): Promise<boolean> => {
    const handle = handleRef.current
    if (!handle || !channel || !blockRevision || !player?.viewerId) return false
    setSubmitting(true)
    setError(null)
    let guardado = false
    try {
      const snapshot = await handle.captureDocument()
      if (!snapshot)
        throw Error('Não consegui guardar a edição aberta. Baixe uma cópia antes de sair.')
      const fingerprint = await pintaLessonDocumentFingerprint(
        await decodePintaLessonSeed(snapshot.json),
      )
      if (!fingerprint) throw Error('Não consegui conferir o desenho completo.')
      subirRef.current()
      await channel.confirm(blockId, 55_000)
      const confirmed = await channel.peek(blockId)
      if (
        !confirmed ||
        confirmed.formatVersion !== 8 ||
        confirmed.pintaLessonStorage !== 'pinta-lesson-sealed-v1' ||
        confirmed.fingerprint !== fingerprint
      )
        throw Error('O desenho da conta mudou. Confira antes de enviar de novo.')
      guardado = true
      const note = message.trim()
      const key = JSON.stringify({
        blockRevision,
        revision: confirmed.revision,
        fingerprint,
        note,
        messageSpoken,
      })
      if (deliveryRequest.current?.key !== key)
        deliveryRequest.current = { key, id: crypto.randomUUID() }
      const body = {
        requestId: deliveryRequest.current.id,
        revision: blockRevision,
        sourceRevision: confirmed.revision,
        ...(note ? { message: note } : {}),
        ...(note && messageSpoken ? { messageSpoken: true } : {}),
      }
      const viewerId = player.viewerId
      // Revisão do C3b: em casa, o perfil assumido da escola envia pelo BFF do objeto canônico.
      const deliveryUrl =
        player.pintaDeliveryUrl?.(lessonId, blockId) ??
        '/api/members/lessons/' +
          encodeURIComponent(lessonId) +
          '/blocks/' +
          encodeURIComponent(blockId) +
          '/pinta-document-delivery'
      // Revisão do C2b: o resultado incerto (o tablet da escola e, desde a revisão do C3b, a casa do
      // perfil assumido da escola) repete o MESMO pedido e recebe o recibo guardado; a entrega de
      // sempre da família nunca recebe esse estado.
      const response = await sendPintaDelivery(() =>
        apiSend<PintaSubmissionResultView>(deliveryUrl, 'POST', body, { 'x-sz-viewer': viewerId }),
      )
      setSentFingerprint(fingerprint)
      setCurrentFingerprint(fingerprint)
      setSubmitted(true)
      setSubmittedAt(response.submittedAt)
      setReviewed(false)
      setMessage('')
      setMessageSpoken(false)
      player.refreshAfterStudio?.()
      return true
    } catch (err) {
      setError({
        frase:
          err instanceof Error ? err.message : 'Não consegui enviar o seu desenho. Tente de novo.',
        guardado,
      })
      return false
    } finally {
      setSubmitting(false)
    }
  }, [lessonId, blockId, blockRevision, player, message, messageSpoken, channel])
  // O "Pronto!" da tela da faixa na aula (`FAIXA_NA_AULA`): o MESMO envio do botão do bloco
  // (impressão do conteúdo e "envio em dia" inclusos), sem a janela do recado. Estável (por ref)
  // para não refazer o contexto do Pinta a cada letra do recado.
  const submitRef = useRef(submit)
  submitRef.current = submit
  const aoTerminar = useCallback(() => submitRef.current(), [])
  // A sessão alcança o envio do desenho (a mesma régua do botão "Enviar").
  const podeEnviar =
    content.purpose !== 'experiment' &&
    !player?.deliveryUnavailable?.pinta &&
    (!player?.submissionAllowedBlockIds || player.submissionAllowedBlockIds.includes(blockId))

  const lerVersoes = useCallback(async () => {
    const porta = persistence?.lessonDocument
    const [daqui, outra] = await Promise.all([porta?.capture(), porta?.captureRecovery()])
    return {
      daqui: { quando: daqui?.root.updatedAt ?? null, capa: null },
      outra: { quando: outra?.root.updatedAt ?? null, capa: null },
    }
  }, [persistence])

  // Troca o desenho de agora com a "outra versão" guardada neste navegador.
  const doSwap = useCallback(async () => {
    if (!draftDeps) return
    setSwapping(true)
    setOtherNote(null)
    try {
      const aberto = await swapPintaDocumentRecovery({
        ...draftDeps,
        save: async () => (handleRef.current ? handleRef.current.save() : false),
      })
      if (!aberto) {
        setHasOther(false)
        setOtherOpen(false)
        return
      }
      setInitialDocument(aberto.json)
      const next = { ...draftDeps, rootId: aberto.rootId }
      setDraftDeps(next)
      setCurrentFingerprint(aberto.fingerprint)
      setPintaVersion((version) => version + 1)
      setContaNote(null)
      setOtherOpen(false)
      if (next.channel)
        next.channel.enqueue(
          blockId,
          pintaDraftProducer(next, setCurrentFingerprint),
          aoConflitar(next),
        )
    } catch {
      setOtherNote(rascunho.outraVersaoFalhou)
    } finally {
      setSwapping(false)
    }
  }, [draftDeps, blockId, aoConflitar, rascunho.outraVersaoFalhou])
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

  // Recovery uses the live root with the admitted dependencies, even when saving failed.
  const download = useCallback(async () => {
    const snapshot = await handleRef.current?.captureUnsavedDocument()
    if (!snapshot) {
      setError({
        frase: 'Não consegui conferir a cópia inteira. Mantenha esta aula aberta e tente de novo.',
        guardado: false,
      })
      return
    }
    const portable = await workshopAssetBundleToJson(snapshot.root, snapshot.assets)
    if (!portable.ok) {
      setError({ frase: 'Não consegui conferir todas as peças do desenho.', guardado: false })
      return
    }
    const url = URL.createObjectURL(new Blob([portable.json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = (snapshot.root.name || 'desenho') + '.pinta.json'
    link.click()
    URL.revokeObjectURL(url)
  }, [])

  const PintaLesson = mod?.PintaLesson
  const ready = Boolean(PintaLesson && persistence && initialDocument)
  const retryDraft = useLessonDraftRetry(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    blockId,
  )
  const savingDrafts = useLessonDraftEditor(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    'pinta',
    blockId,
    {
      // Editor fora do ar (carregando ou com falha): não há edição na tela para guardar.
      save: async () => {
        if (!ready || !handleRef.current) return
        if (!(await handleRef.current.save())) throw new Error('Não foi possível salvar o desenho')
        subirRef.current()
      },
      // Sem envio, o servidor pede o envio; envio sem impressão passa. Senão, o desenho da tela
      // decide (a mesma régua do envio; vale mesmo com o salvar falhando).
      matchesSubmission: async () => {
        if (!submitted || !sentFingerprint) return true
        const handle = handleRef.current
        if (!handle) return false
        const snapshot = await handle.captureUnsavedDocument()
        return (
          !!snapshot &&
          (await pintaLessonDocumentFingerprint(await decodePintaLessonSeed(snapshot.json))) ===
            sentFingerprint
        )
      },
    },
  )

  return (
    <div
      // Só o avanço da aula para a edição (a comunidade adulta nunca chega aqui).
      inert={savingDrafts || trazendoDaConta || submitting || swapping || undefined}
      aria-busy={savingDrafts || trazendoDaConta || submitting || swapping || undefined}
      className={cn(
        'flex flex-col gap-3',
        expanded && 'fixed inset-0 z-50 gap-2 bg-background p-3',
        !expanded && fillHeight && 'min-h-0 flex-1',
      )}
    >
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="mr-auto flex flex-wrap items-center gap-3">
          {kids ? rotulo : null}
          <LessonDraftStatus
            state={draftState}
            tool="pinta"
            onRetry={retryDraft}
            onReload={async () => {
              // A página nova junta a versão da conta com a daqui; o desenho da tela vai ao disco antes.
              // Com prazo: um IndexedDB travado deixava o botão desligado para sempre.
              const saved = await Promise.race([
                handleRef.current?.save().catch(() => false),
                new Promise<false>((resolve) => setTimeout(() => resolve(false), 3_000)),
              ])
              if (!saved) {
                setError({
                  frase:
                    'Não consegui guardar a edição aberta. Baixe o desenho antes de atualizar.',
                  guardado: false,
                })
                return
              }
              window.location.reload()
            }}
          />
        </div>
        <AcoesDaAtividade
          cheia={expanded}
          outras={[
            hasOther && {
              rotulo: rascunho.outraVersao,
              icone: ArrowLeftRight,
              parada: !ready || swapping,
              onClick: () => {
                setOtherNote(null)
                setOtherOpen(true)
              },
            },
            {
              rotulo: 'Baixar o desenho',
              icone: Download,
              parada: !ready,
              onClick: () => void download(),
            },
          ]}
          ampliar={{ onClick: () => setExpanded((v) => !v) }}
          enviar={
            podeEnviar
              ? {
                  rotulo: submitted ? 'Enviar de novo' : pinta.enviar,
                  enviando: submitting,
                  parada: !ready || !channel || !blockRevision,
                  onClick: () => setConfirmOpen(true),
                }
              : null
          }
        />
      </div>

      <div
        className={cn(
          'isolate overflow-hidden rounded-lg border border-border bg-muted',
          // Um degrau abaixo do Estúdio, como sempre foi. Encolheu junto com ele
          // (09/2026): com as partes, o ateliê mora numa coluna de metade da tela e
          // 832px de altura ali viravam um retângulo comprido. O piso do mobile é
          // 34rem — o mesmo que o app embarcado usa como mínimo utilizável.
          expanded || fillHeight ? 'min-h-0 flex-1' : 'h-[34rem] lg:h-[36rem]',
        )}
      >
        {loadError ? (
          <NaoAbriuDaFaixa
            ferramenta="pinta"
            titulo="Seu desenho não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => setLoadAttempt((attempt) => attempt + 1)}
            padrao={
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
                <p>Não consegui abrir o seu desenho.</p>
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
        ) : ready && PintaLesson && persistence && initialDocument ? (
          <PintaLesson
            presentation={creatorPresentation.presentation}
            presentationControls={creatorPresentation.controls}
            key={pintaVersion}
            handleRef={handleRef}
            initialDocument={initialDocument}
            onDocumentChange={subirRascunho}
            persistence={persistence}
            allowTools={content.allowTools}
            lessonBrief={lessonBrief}
            // Sem envio possível (experimentar, sessão sem envio), o "Pronto!" só faz a festa.
            {...(podeEnviar && channel && blockRevision ? { onFinish: aoTerminar } : {})}
            // A voz do Zappy no Ouvir da tela da faixa: só no Kids.
            {...(player?.creatorZappyVoice
              ? { renderPlatformListen: renderZappyPlatformListen }
              : {})}
          />
        ) : (
          <EsperaDaFaixa
            ferramenta="pinta"
            lugar="parte"
            padrao={
              <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                <Spinner /> Abrindo o seu desenho...
              </div>
            }
          />
        )}
      </div>

      <EstadoDoEnvio
        enviado={submitted}
        frase={
          submitted
            ? pinta.enviado(quandoFoiEnviado(submittedAt, kids))
            : player?.deliveryUnavailable?.pinta && content.purpose !== 'experiment'
              ? player.deliveryUnavailable.pinta
              : player?.submissionAllowedBlockIds &&
                  !player.submissionAllowedBlockIds.includes(blockId)
                ? pinta.continueDesenhando
                : pinta.paraConcluir
        }
        mudou={mudouDepoisDoEnvio ? rascunho.mudouDesenho : null}
        conta={contaNote}
        visto={reviewed ? pinta.visto : null}
        falha={error}
        onTentar={() => void submit()}
      />

      {otherOpen ? (
        <OutraVersao
          coisa="desenho"
          icone={Pencil}
          carregar={lerVersoes}
          trocando={swapping}
          aviso={otherNote}
          onTrocar={() => void doSwap()}
          onFechar={() => setOtherOpen(false)}
        />
      ) : null}

      {confirmOpen ? (
        <JanelaDeEnvio
          titulo={submitted ? pinta.confirmarReenviar : pinta.confirmarEnviar}
          frases={[submitted ? pinta.vaiVerDeNovo : pinta.vaiVer]}
          rotulo="Enviar"
          capa={async () => (await lerVersoes()).daqui.capa}
          recado={{
            id: `pinta-teacher-message-${blockId}`,
            pergunta: 'Quer escrever um recado?',
            exemplo: 'Ex.: desenhei o meu personagem com a capa vermelha!',
            texto: message,
            maximo: MESSAGE_MAX,
            onMudar: setMessage,
            onFalado: setMessageSpoken,
            onOcupado: setVoiceBusy,
            voz: player?.voiceInput ? { viewerId: player.viewerId, destaque: false } : null,
          }}
          enviando={submitting}
          parado={voiceBusy}
          onEnviar={() => {
            setConfirmOpen(false)
            void submit()
          }}
          onFechar={() => setConfirmOpen(false)}
        />
      ) : null}
    </div>
  )
}
