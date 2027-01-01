'use client'

import {
  confirmedFamilyInterests,
  evaluateLearning,
  type InteractiveBlock,
  isLearningAnswers,
  isPublicInteractiveBlock,
  type LearningAnswers,
  type PublicInteractiveBlock,
  projectPlayComplete,
} from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { CheckCircle2, Gamepad2, Hand, Lightbulb, NotebookPen } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ehFacaVoce } from '../lib/passos-da-parte'
import type { LessonBlockView } from '../lib/types'
import { FaiscaGameMomentos } from './faisca-game-lesson'
import { useLearningExecution } from './learning-execution-context'
import { LearningHtml } from './learning-html'
import { useLessonContentLocation } from './lesson-content-location'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'
import { useLessonPreview } from './lesson-preview-context'
import { PlatformActivityView } from './platform-activity'
import { ProjectPlayActivityView } from './project-play-activity'
import { SceneActivityView } from './scene-activity'

const PREVIA = 'Prévia: nada é guardado.'

const NAO_SALVOU = 'Não foi possível salvar. Suas respostas continuam neste navegador.'
export function InteractiveLessonBlock({
  block,
  previewContent,
}: {
  block: LessonBlockView
  previewContent?: InteractiveBlock
}) {
  const execution = useLearningExecution()
  if (!isPublicInteractiveBlock(block.content))
    return <p role="alert">Este bloco precisa de uma configuração válida.</p>
  const activity = block.content.activity
  if (activity.type === 'experimentation')
    return (
      <SceneActivityView
        key={`${execution?.viewerId}:${execution?.scopeId}:${block.id}:${block.blockRevision}:${execution ? '' : JSON.stringify(activity)}`}
        block={block}
        content={block.content}
        activity={activity}
        previewContent={previewContent}
      />
    )
  return (
    <Activity
      key={`${execution?.viewerId}:${execution?.scopeId}:${block.id}:${block.blockRevision}:${execution ? '' : JSON.stringify(block.content.activity)}`}
      block={block}
      content={block.content}
      previewContent={previewContent}
    />
  )
}

function Activity({
  block,
  content,
  previewContent,
}: {
  block: LessonBlockView
  content: PublicInteractiveBlock
  previewContent?: InteractiveBlock
}) {
  const kids = usePecasDoKids()
  const player = useLessonPlayer()
  const location = useLessonContentLocation()
  const execution = useLearningExecution()
  const rehearsal = useLessonPreview()
  const { erroDoServidor } = useLessonCopy()
  const saved = execution?.progress.find(
    (p) => p.blockId === block.id && p.revision === block.blockRevision,
  )
  const initialSaved = useRef(saved)
  const initial = saved?.answers ?? rehearsal?.answers[block.id] ?? {}
  const [answers, setAnswers] = useState<LearningAnswers>(initial)
  const [hintsUsed, setHintsUsed] = useState(
    saved?.hintsUsed ?? rehearsal?.hintsUsed[block.id] ?? 0,
  )
  const [result, setResult] = useState(saved?.result ?? rehearsal?.results[block.id] ?? null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  // Já houve uma tentativa de guardar que TERMINOU: só depois dela o jogo pronto oferece "tentar de
  // novo". Antes, o botão aparecia durante a espera e sumia na resposta, e a tela tremia.
  const [tentouGuardar, setTentouGuardar] = useState(false)
  const id = useId()
  const key = execution?.viewerId
    ? `sz:learning:${execution.viewerId}:${execution.scopeId}:${block.id}:${block.blockRevision}`
    : null
  const persistent = Boolean(execution)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const current = useRef({ answers, hintsUsed, dirty: false })
  const pendingDraft = useRef<{ key: string | null; replaced: boolean } | null>(null)
  const callback = useRef(execution?.onProgress)
  callback.current = execution?.onProgress
  const requestId = useRef<string | null>(null)
  const checking = useRef(false)
  const mounted = useRef(false)
  const recordedGame = execution?.context === 'recorded' && content.activity.type === 'faisca-game'
  // A atualização da página que libera a próxima parte, uma vez por montagem (ver o envio).
  const atualizouAoPassar = useRef(false)
  const _automaticAttemptStarted = useRef(false)

  useEffect(() => {
    if (!key) return
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (
        typeof raw !== 'object' ||
        raw === null ||
        !('answers' in raw) ||
        !isLearningAnswers(raw.answers) ||
        !('hintsUsed' in raw) ||
        typeof raw.hintsUsed !== 'number' ||
        !Number.isInteger(raw.hintsUsed) ||
        raw.hintsUsed < 0 ||
        raw.hintsUsed > content.hints.length ||
        !('updatedAt' in raw) ||
        typeof raw.updatedAt !== 'string'
      )
        return
      if (initialSaved.current && raw.updatedAt <= initialSaved.current.updatedAt) return
      setAnswers(raw.answers)
      setHintsUsed(raw.hintsUsed)
      const pending =
        recordedGame &&
        'attemptId' in raw &&
        typeof raw.attemptId === 'string' &&
        /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(raw.attemptId)
          ? raw.attemptId
          : null
      requestId.current = pending
      current.current = { answers: raw.answers, hintsUsed: raw.hintsUsed, dirty: !pending }
      if (pending) setError('Sua jogada está aqui. Vamos conferir de novo?')
      setStatus('Respostas recuperadas deste navegador.')
    } catch {
      /* Private browsing can disable local storage. Server persistence remains available. */
    }
  }, [key, content.hints.length, recordedGame])

  // Repetir uma única vez com a mesma resposta. Um bloqueio de acesso,
  // uma nova edição ou uma troca de atividade nunca autoriza o reenvio.
  async function confirmarIdentidade<T>(send: () => Promise<T>, atual: () => boolean) {
    try {
      return await send()
    } catch (error) {
      if (
        !recordedGame ||
        !error ||
        typeof error !== 'object' ||
        !('status' in error && error.status === 503) ||
        !('code' in error && error.code === 'LEARNING_IDENTITY_UNAVAILABLE') ||
        !mounted.current ||
        !atual()
      )
        throw error
      await new Promise((resolve) => setTimeout(resolve, 350))
      if (!mounted.current || !atual()) throw error
      return send()
    }
  }

  const persistRef = useRef<() => void>(() => {})
  persistRef.current = () => {
    if (!execution || !block.blockRevision || !current.current.dirty) return
    // Cada rascunho contém a resposta completa. Substituir só o que ainda não saiu
    // para o mesmo perfil, aula, bloco e revisão. A tentativa continua aguardando a fila.
    const draft = current.current
    const snapshot = {
      revision: block.blockRevision,
      answers: draft.answers,
      hintsUsed: draft.hintsUsed,
      positionSeconds: null,
    }
    draft.dirty = false
    if (key && pendingDraft.current?.key === key) pendingDraft.current.replaced = true
    const entry = { key, replaced: false }
    pendingDraft.current = entry
    queue.current = queue.current.then(async () => {
      if (entry.replaced) return
      if (pendingDraft.current === entry) pendingDraft.current = null
      try {
        const data = await confirmarIdentidade(
          () => execution.saveProgress(block.id, snapshot),
          () => current.current === draft && !checking.current,
        )
        if (current.current !== draft) return
        callback.current?.(data)
        setStatus('Respostas salvas.')
        setError('')
      } catch (e) {
        if (current.current !== draft) return
        draft.dirty = true
        setError(erroDoServidor(e, NAO_SALVOU))
        setStatus('Salvo neste navegador.')
      }
    })
  }
  useEffect(() => {
    mounted.current = true
    const flush = () => {
      if (timer.current) clearTimeout(timer.current)
      persistRef.current()
    }
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      mounted.current = false
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
      flush()
    }
  }, [])
  function saveDraft(answers: LearningAnswers, hintsUsed: number, attemptId?: string) {
    if (key)
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            answers,
            hintsUsed,
            attemptId,
            updatedAt: new Date().toISOString(),
          }),
        )
      } catch {
        /* Server save still runs. */
      }
  }
  function change(next: LearningAnswers, nextHints = hintsUsed) {
    if ((busy && content.activity.type !== 'platform') || !isLearningAnswers(next)) return
    requestId.current = null
    setAnswers(next)
    setHintsUsed(nextHints)
    setError('')
    // ⚠️ A mesma língua da cena (review do lote 2): "Prévia de autoria. Nenhum progresso de aluno
    // foi registrado." e "Salvando…" eram as frases antigas que a moldura já tinha trocado.
    setStatus(persistent ? 'Guardando…' : PREVIA)
    current.current = { answers: next, hintsUsed: nextHints, dirty: true }
    if (!execution) rehearsal?.onChange(block.id, next, nextHints)
    saveDraft(next, nextHints)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => persistRef.current(), 500)
  }
  async function check() {
    if (!execution && previewContent) {
      if (checking.current) return
      checking.current = true
      setBusy(true)
      setError('')
      try {
        setResult(
          rehearsal
            ? await rehearsal.onAttempt(block.id, previewContent, current.current.answers)
            : evaluateLearning(previewContent, current.current.answers),
        )
        setStatus(PREVIA)
      } catch (e) {
        setError(erroDoServidor(e, NAO_SALVOU))
      } finally {
        checking.current = false
        setBusy(false)
        setTentouGuardar(true)
      }
      return
    }
    if (!execution || !block.blockRevision || checking.current) return
    checking.current = true
    setBusy(true)
    setError('')
    if (timer.current) clearTimeout(timer.current)
    // O servidor da aula gravada já grava as respostas do jogo na própria tentativa.
    // Aguarda gravações anteriores, sem mandar o mesmo toque como rascunho e tentativa.
    if (!recordedGame) persistRef.current()
    await queue.current
    requestId.current ??= crypto.randomUUID()
    const submitted = current.current
    const command = {
      id: requestId.current,
      revision: block.blockRevision,
      answers: submitted.answers,
      hintsUsed: submitted.hintsUsed,
    }
    if (recordedGame) {
      // Mesmo fechando a aba antes da resposta, retomar com o mesmo ID, sem nova tentativa.
      saveDraft(command.answers, command.hintsUsed, command.id)
      submitted.dirty = false
    }
    try {
      const data = await confirmarIdentidade(
        () => execution.attempt(block.id, command),
        () => current.current === submitted,
      )
      setError('')
      setResult(data.attempt.result)
      callback.current?.(data.progress)
      setStatus('Guardado.')
      // Só quando passa pela primeira vez (11/10/2026): é o que fecha a parte. O progresso já veio
      // na resposta, e uma atualização a cada tentativa refazia a aula no servidor.
      if (data.attempt.result.passed && !atualizouAoPassar.current) {
        atualizouAoPassar.current = true
        execution.refresh?.()
      }
      if (key && current.current.answers === submitted.answers)
        try {
          localStorage.removeItem(key)
        } catch {
          /* Storage failure must not hide a server acknowledgement. */
        }
    } catch (e) {
      setError(erroDoServidor(e, NAO_SALVOU))
    } finally {
      checking.current = false
      setBusy(false)
      setTentouGuardar(true)
    }
  }
  const checkRef = useRef(check)
  checkRef.current = check
  const a = content.activity
  const gameComplete =
    a.type === 'platform'
      ? answers.completed === true
      : a.type === 'project-play' && projectPlayComplete(a, answers)
  useEffect(() => {
    // Um navegador pode ser fechado depois do último achado, mas antes de o
    // servidor confirmar. Ao recuperar os achados, conclua a tentativa uma vez.
    if (!gameComplete || result?.passed || _automaticAttemptStarted.current) return
    _automaticAttemptStarted.current = true
    void checkRef.current()
  }, [gameComplete, result?.passed])
  const set = (value: LearningAnswers) => change(value)
  /** O jogo da Faísca (seção "Faça você"): a rodada tem Zappy, dica e conferência próprios. */
  const faisca = a.type === 'faisca-game'
  const facaVoce = faisca && (!kids || ehFacaVoce(a))
  // A missão usa o próprio rótulo Faça você na barra que acompanha a expansão. Quando só um dos
  // momentos é no computador, quem escolhe entre a barra e o cabeçalho é o momento aberto.
  const naBarra =
    kids &&
    faisca &&
    a.momentos.some(
      (m) =>
        m.interaction.config.mechanic === 'simulador' || m.interaction.config.mechanic === 'sonora',
    )
  const etapaFamilia =
    a.type === 'html' && content.title === 'Plano Telas Aliadas'
      ? /<main data-plano-telas="1" data-etapa="([1-9]|10)">/.exec(a.html)?.[1]
      : undefined
  const Icone = etapaFamilia ? NotebookPen : facaVoce ? Hand : Gamepad2
  const rotulo = (
    <p
      className={`sz-lesson-chip inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary${naBarra ? ' kids-unit-verde' : ''}`}
      data-chip={
        facaVoce ? 'faisca-game' : a.type === 'project-play' || faisca ? 'project-play' : 'html'
      }
    >
      <Icone size={14} aria-hidden />
      {etapaFamilia ? `Aula ${etapaFamilia}` : facaVoce ? 'Faça você' : 'Jogue'}
    </p>
  )
  const header = (
    <div className="space-y-2">
      {/* ⚠️ O chip diz o que FAZER, não se a atividade é obrigatória: isso já tem linha
            própria logo acima do bloco (`sz-lesson-requirement`, "Atividade obrigatória" ×
            "Atividade concluída"), e o texto antigo daqui era a segunda cópia dela. */}
      {rotulo}
      {/* "Faça você" já está no chip: o título igual fica só para o leitor de tela. */}
      <h3
        id={`${id}-title`}
        className={
          faisca && content.title === 'Faça você' ? 'sr-only' : 'sz-display font-semibold text-xl'
        }
      >
        {etapaFamilia === '1'
          ? 'Guardar meu mapa'
          : etapaFamilia && etapaFamilia !== '10'
            ? 'Respostas da família'
            : content.title}
      </h3>
      {a.type !== 'project-play' &&
        !faisca &&
        (player?.renderInstruction ? (
          player.renderInstruction(content.instructions)
        ) : (
          <p className="max-w-prose leading-relaxed text-muted-foreground">
            {content.instructions}
          </p>
        ))}
    </div>
  )
  // ⭐ O JOGO PRONTO não pode mexer o layout ao se guardar (04/10/2026, relato dela: no clique que
  // conclui o jogo, "Salvando atividade" aparecia embaixo e a tela dava uma tremida). Medido no
  // Chromium: o botão "Tentar guardar descoberta" entrava durante a espera do servidor e saía na
  // resposta, 32px que empurravam a linha de status (e, ampliado, encolhiam o PALCO). Hoje nada
  // entra nem sai nessa hora: o "tentar de novo" mora DENTRO da linha de status, que tem a altura
  // reservada desde o começo, e só aparece se a tentativa terminou sem guardar. E o bloco não fica
  // apagado durante a espera (o `fieldset` desligado piscava a pista); o `change` já ignora gestos
  // com uma tentativa em andamento.
  const jogo = a.type === 'project-play'
  const naoGuardou = jogo && gameComplete && !result?.passed && !busy && tentouGuardar
  const tentarDeNovo = () => {
    // Após conferir, o rascunho pode já estar salvo. Reenvie a tentativa que falhou.
    // Uma edição limpa o ID e volta a pedir apenas a gravação do novo rascunho.
    if (requestId.current || (jogo && gameComplete && !result?.passed)) void check()
    else persistRef.current()
  }
  // O responsável pode terminar o mapa com o registro da mesma aula já aberto.
  // Só o bloco do plano recebe os índices confirmados, nunca a resposta de outro exercício.
  const liveMap =
    etapaFamilia === '1'
      ? execution?.progress.map((p) => confirmedFamilyInterests(p.answers)).find(Boolean)
      : undefined
  if (a.type === 'platform')
    return (
      <fieldset className="min-w-0" aria-busy={busy}>
        <PlatformActivityView
          id={a.readyId}
          courseSlug={player?.courseSlug ?? location?.courseSlug ?? ''}
          lessonId={player?.lessonId ?? location?.lessonId ?? execution?.scopeId ?? ''}
          blockId={block.id}
          preview={!execution || Boolean(rehearsal)}
          instructions={content.instructions}
          answers={answers}
          onChange={set}
        />
        {(error || (gameComplete && tentouGuardar && !result?.passed && !busy)) && (
          <p role="alert">
            Não deu pra guardar agora. Suas escolhas continuam aqui.{' '}
            <button
              className="sz-btn-outline"
              type="button"
              onClick={() => {
                if (gameComplete && !result?.passed) void check()
                else tentarDeNovo()
              }}
            >
              Tentar guardar
            </button>
          </p>
        )}
      </fieldset>
    )
  const body = (
    <fieldset disabled={busy && !jogo && !faisca} className="min-w-0 space-y-5">
      {a.type === 'html' && (
        <LearningHtml
          html={a.html}
          courseSlug={execution?.courseSlug}
          lessonId={execution?.scopeId}
          blockId={block.id}
          collects={content.collects}
          title={content.title}
          answers={answers}
          familyInterests={
            liveMap ? { ...block.familyInterests, ...liveMap } : block.familyInterests
          }
          onChange={set}
        />
      )}
      {a.type === 'faisca-game' && (
        <FaiscaGameMomentos
          rotulo={naBarra ? rotulo : undefined}
          cabecalho={naBarra ? header : undefined}
          activity={a}
          answers={answers}
          result={result}
          busy={busy}
          podeConferir={persistent || Boolean(previewContent)}
          onAnswers={set}
          onCheck={() => void check()}
        />
      )}
      {content.checkpoint && (
        <fieldset disabled={busy} className="space-y-2 border-t border-border pt-5">
          <legend className="mb-3 font-medium">{content.checkpoint.prompt}</legend>
          {content.checkpoint.choices.map((choice) => (
            <label
              key={choice.id}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border p-3 has-checked:border-primary has-checked:bg-primary/5"
            >
              <input
                type="radio"
                name={`${id}-checkpoint`}
                value={choice.id}
                checked={answers.checkpoint === choice.id}
                onChange={() => set({ ...answers, checkpoint: choice.id })}
                className="accent-primary"
              />
              {choice.label}
            </label>
          ))}
        </fieldset>
      )}
      {content.hints.slice(0, hintsUsed).map((hint) => (
        <div key={hint}>
          {player?.renderInstruction ? (
            player.renderInstruction(hint, 'thinking')
          ) : (
            <p className="rounded-xl bg-muted/50 p-4 text-sm leading-relaxed">
              <Lightbulb className="mr-2 inline size-4 text-primary" />
              {hint}
            </p>
          )}
        </div>
      ))}
      {/* Sem pista, o jogo pronto não tem botão nesta linha: uma linha vazia seria um vão fixo
          embaixo do jogo. */}
      {!faisca && (!jogo || content.hints.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {content.hints.length > 0 && (
            <Button
              variant="ghost"
              disabled={(busy && !jogo) || hintsUsed >= content.hints.length}
              onClick={() => change(answers, hintsUsed + 1)}
            >
              <Lightbulb className="size-4" />
              {hintsUsed ? 'Outra pista' : 'Quero uma pista'}
            </Button>
          )}
          {!jogo && (
            <Button
              disabled={busy || (!persistent && !previewContent)}
              onClick={() => void check()}
            >
              {busy ? 'Guardando…' : 'Conferir minha descoberta'}
            </Button>
          )}
        </div>
      )}
      {result && !faisca && (a.type !== 'project-play' || !result.passed) && (
        <div role="status" className="rounded-xl bg-primary/5 p-4 leading-relaxed">
          {result.passed && <CheckCircle2 className="mr-2 inline size-5 text-primary" />}
          {player?.renderInstruction
            ? player.renderInstruction(result.feedback, result.passed ? 'celebrating' : 'thinking')
            : result.feedback}
        </div>
      )}
      {error ? (
        <p role="alert" className="min-h-5 text-sm text-destructive">
          {error}{' '}
          <button type="button" className="underline" onClick={tentarDeNovo}>
            Tentar salvar novamente
          </button>
        </p>
      ) : (
        <p role="status" className="min-h-5 text-xs text-muted-foreground">
          {naoGuardou ? (
            <>
              Sua descoberta ainda não foi guardada.{' '}
              <button
                type="button"
                className="underline"
                disabled={!persistent && !previewContent}
                onClick={tentarDeNovo}
              >
                Tentar guardar de novo
              </button>
            </>
          ) : (
            status
          )}
        </p>
      )}
    </fieldset>
  )
  if (naBarra) return <div className="sz-lesson-activity">{body}</div>
  return a.type === 'project-play' ? (
    <ProjectPlayActivityView activity={a} answers={answers} onChange={set} header={header}>
      {body}
    </ProjectPlayActivityView>
  ) : (
    /* `sz-lesson-activity` permite ao app estilizar a experiência em HTML. */
    <section aria-labelledby={`${id}-title`} className="sz-lesson-activity space-y-5">
      {header}
      {body}
    </section>
  )
}
