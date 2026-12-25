'use client'

import { usePecasDoKids } from '@sistemazero/ui/kids'
import { Award, Download, Loader2, Lock } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '../lib/api'
import { CertificateDownloadError, downloadCertificateFile } from '../lib/certificate-download'
import { CertificateStateSchema } from '../lib/certificate-state'
import { useLearningRequestInstance } from '../lib/learning-request-instance'
import type { CertificateBlock, CertificateStateView } from '../lib/types'
import { CertificadoDoKids, type SituacaoDoCertificado } from './certificado-do-kids'
import { EsperaDaFaixa } from './estados/estados-da-faixa'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'

/**
 * Bloco CERTIFICADO (pode ficar em qualquer aula do curso). Lê o estado no members
 * (`GET …/certificate`): bloqueado até concluir as aulas anteriores; elegível → "Emitir";
 * já emitido → "Baixar (PDF)" + nº de série + link de validação. Emitir/baixar é um POST
 * que devolve o PDF em STREAM (mesma origem) — o navegador baixa o blob; a 1ª vez emite,
 * as próximas rebaixam o MESMO certificado (idempotente no members).
 */
function CertificateBlockForTarget({
  blockId,
  content,
}: {
  blockId: string
  content: CertificateBlock
}) {
  // A voz vem do app (`LessonCopy.certificado`): o adulto "emite", o Kids "pega" o certificado,
  // sem jargão e sem travessão. A semântica e os estados são os mesmos nos dois.
  const copy = useLessonCopy().certificado
  const player = useLessonPlayer()
  const lessonId = player?.lessonId ?? null
  const [state, setState] = useState<CertificateStateView | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [semNome, setSemNome] = useState(false)
  const noKids = usePecasDoKids()
  const [sessionChanged, setSessionChanged] = useState(false)

  const path = lessonId
    ? `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/certificate`
    : null

  const capture = useLearningRequestInstance(
    `${player?.viewerId ?? 'preview'}:${lessonId}:${blockId}`,
    () => {
      setState(null)
      setLoading(false)
      setBusy(false)
      setSessionChanged(true)
      setError('A sessão mudou. Atualize a página para consultar seus certificados.')
    },
  )
  const load = useCallback(
    async (isCurrent: () => boolean) => {
      if (!path || sessionChanged) return
      const value = CertificateStateSchema.parse(await apiGet<unknown>(path))
      if (isCurrent()) setState(value)
    },
    [path, sessionChanged],
  )
  useEffect(() => {
    if (!path) return
    const isCurrent = capture()
    let alive = true
    const current = () => alive && isCurrent()
    setLoading(true)
    load(current)
      .catch(() => {
        if (current()) setError('Não foi possível consultar o certificado agora. Tente novamente.')
      })
      .finally(() => {
        if (current()) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [path, capture, load])

  const download = useCallback(async () => {
    if (!path || state?.viewMode !== 'study' || busy) return
    const isCurrent = capture()
    setBusy(true)
    setError(null)
    try {
      const issued = state.issued && state.certificateId,
        downloadPath = issued
          ? `/api/certificates/${encodeURIComponent(state.certificateId ?? '')}/download`
          : path,
        saved = await downloadCertificateFile(downloadPath, issued ? 'GET' : 'POST', isCurrent)
      if (!saved || !isCurrent()) return
      setSemNome(false)
      // O estado vem do servidor, inclusive referência/série: um PDF recebido não inventa estes fatos.
      await load(isCurrent)
      if (isCurrent() && !issued) player?.refreshAfterLearning?.()
    } catch (error) {
      if (!isCurrent()) return
      const code = error instanceof CertificateDownloadError ? error.code : null
      setSemNome(code === 'PROFILE_IDENTITY_REQUIRED')
      setError(
        code === 'CERTIFICATE_REVOKED'
          ? 'Este certificado foi revogado e não está mais disponível.'
          : code === 'PROFILE_IDENTITY_REQUIRED'
            ? 'Antes de emitir, peça ao responsável para abrir Família e confirmar seu nome completo e apelido público.'
            : code === 'CERTIFICATE_NOT_ELIGIBLE'
              ? copy.notEligible
              : code === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED'
                ? 'Seu histórico precisa ser conferido pela equipe antes da emissão.'
                : 'Não foi possível baixar o certificado agora. Tente novamente.',
      )
    } finally {
      if (isCurrent()) setBusy(false)
    }
  }, [path, state, busy, capture, load, copy.notEligible, player])

  const relerEstado = () => {
    const isCurrent = capture()
    load(isCurrent)
      .then(() => {
        if (isCurrent()) setError(null)
      })
      .catch(() => {})
  }

  if (noKids && (!player || !loading)) {
    const situacao: SituacaoDoCertificado =
      !player || state?.viewMode === 'content_preview'
        ? 'previa'
        : !state
          ? 'falhou'
          : state.revoked
            ? 'cancelado'
            : semNome
              ? 'sem-nome'
              : state.issued || state.eligible
                ? 'pronto'
                : 'trancado'
    return (
      <div aria-live="polite">
        <CertificadoDoKids
          situacao={situacao}
          titulo={content.title?.trim() || undefined}
          numero={state?.viewMode === 'study' ? state.serial : null}
          falha={error}
          baixando={busy}
          parado={sessionChanged}
          onBaixar={download}
          onDeNovo={situacao === 'falhou' ? relerEstado : download}
        />
      </div>
    )
  }

  const title = content.title?.trim() || 'Certificado de Conclusão'
  if (!player || state?.viewMode === 'content_preview')
    return (
      <section className="rounded-xl border border-border bg-card p-6 text-center">
        <Award className="mx-auto size-8 text-primary" aria-hidden />
        <h3 className="sz-display mt-3 text-lg">{title}</h3>
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          Prévia do certificado. A equipe não emite certificados como aluno nesta consulta.
        </p>
      </section>
    )

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-border bg-card py-6">
        <EsperaDaFaixa lugar="linha" frase="Buscando o certificado" />
      </div>
    )
  }

  if (!state)
    return (
      <p role="alert" className="rounded-xl border border-border bg-card p-6 text-center">
        {error ?? 'Não foi possível consultar o certificado agora.'}
        <button
          type="button"
          className="ml-2 font-bold underline"
          disabled={sessionChanged}
          onClick={relerEstado}
        >
          Tentar novamente
        </button>
      </p>
    )
  const eligible = state.eligible
  const issued = state?.issued ?? false
  const revoked = state?.revoked ?? false

  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        {eligible || issued ? (
          <Award className="size-6" aria-hidden />
        ) : (
          <Lock className="size-6" aria-hidden />
        )}
      </div>
      <h3 className="sz-display text-lg font-bold text-foreground">{title}</h3>

      {/* Região viva: a virada bloqueado→elegível→emitido é anunciada ao leitor de tela. */}
      <div aria-live="polite">
        {revoked ? (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Este certificado foi revogado e não está disponível para download.
            </p>
            {state?.serial ? (
              <p className="mt-3 text-xs text-muted-foreground">Nº {state.serial}</p>
            ) : null}
          </>
        ) : issued ? (
          <>
            <p className="mt-1 text-sm text-muted-foreground">{copy.issuedDesc}</p>
            <button
              type="button"
              onClick={download}
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Download className="size-4" aria-hidden />
              )}
              {copy.issuedBtn}
            </button>
            {state?.serial ? (
              <p className="mt-3 text-xs text-muted-foreground">Nº {state.serial}</p>
            ) : null}
          </>
        ) : eligible ? (
          <>
            <p className="mt-1 text-sm text-muted-foreground">{copy.eligibleDesc}</p>
            <button
              type="button"
              onClick={download}
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Award className="size-4" aria-hidden />
              )}
              {copy.eligibleBtn}
            </button>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{copy.locked}</p>
        )}
      </div>

      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Uma troca de criança/aula descarta também os pedidos de download e a leitura anterior. */
export function CertificateBlockView(props: { blockId: string; content: CertificateBlock }) {
  const player = useLessonPlayer()
  return (
    <CertificateBlockForTarget
      key={`${player?.viewerId ?? 'preview'}:${player?.lessonId ?? ''}:${props.blockId}`}
      {...props}
    />
  )
}
