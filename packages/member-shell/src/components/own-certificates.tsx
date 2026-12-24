'use client'

import { Award, Download, Link2, Loader2 } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from '../lib/api'
import { CertificateDownloadError, downloadCertificateFile } from '../lib/certificate-download'
import {
  type PublicOwnCertificateList,
  PublicOwnCertificateListSchema,
} from '../lib/certificate-state'
import { useLearningRequestInstance } from '../lib/learning-request-instance'

/** O estado da lista para quem desenha a própria tela (`render`; o Explorador, 24/12/2026). */
export interface OwnCertificatesView {
  /** `null` enquanto nada chegou. */
  certificates:
    | readonly {
        id: string
        courseTitle: string
        studentName: string
        issuedAt: string
        /** Dá para baixar (não foi cancelado nem recusado no download). */
        available: boolean
      }[]
    | null
  /** Há certificado antigo esperando a conferência da equipe. */
  pendingReview: boolean
  busy: boolean
  failed: boolean
  sessionChanged: boolean
  hasMore: boolean
  downloading: string | null
  reload: () => void
  loadMore: () => void
  download: (id: string) => void
}

/** Leitura própria paginada. A fonte decide o sujeito; o navegador não manda proprietário ou papel. */
export function OwnCertificates({
  skin = 'adult',
  buttonClassName,
  copyLink = false,
  render,
}: {
  skin?: 'adult' | 'kids' | 'parents'
  buttonClassName?: string
  /**
   * "Copiar link de validação" (proposta visual do Arquiteto, prancha M4): o endereço público
   * `/validar/:id` deste app, para mandar a quem quiser conferir o certificado.
   */
  copyLink?: boolean
  /** Desenha a lista no lugar do desenho comum; a leitura e o download continuam daqui. */
  render?: (view: OwnCertificatesView) => ReactNode
}) {
  const [copied, setCopied] = useState<string | null>(null)
  async function copyValidation(id: string) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/validar/${encodeURIComponent(id)}`,
      )
      setCopied(id)
    } catch {
      setCopied(null)
    }
  }
  const cardClass = skin === 'adult' ? 'sz-card' : 'kids-carta'
  const buttonClass = buttonClassName ?? (skin === 'adult' ? 'sz-btn' : 'sz-btn-gradient')
  const [data, setData] = useState<PublicOwnCertificateList | null>(null),
    [busy, setBusy] = useState(false),
    [downloading, setDownloading] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null),
    [sessionChanged, setSessionChanged] = useState(false),
    [unavailableIds, setUnavailableIds] = useState<ReadonlySet<string>>(new Set()),
    requestPending = useRef(false),
    records = useRef<PublicOwnCertificateList | null>(null),
    capture = useLearningRequestInstance('own-certificates', () => {
      records.current = null
      requestPending.current = false
      setData(null)
      setBusy(false)
      setDownloading(null)
      setSessionChanged(true)
      setError('A sessão mudou. Atualize a página para consultar seus certificados.')
    })
  const load = useCallback(
    async (append: boolean) => {
      if (requestPending.current || sessionChanged) return
      const isCurrent = capture(),
        previous = records.current,
        cursor = append ? previous?.nextCursor : null
      if (append && !cursor) return
      requestPending.current = true
      setBusy(true)
      setError(null)
      try {
        const query = cursor
            ? `?${new URLSearchParams({ afterIssuedAt: cursor.issuedAt, afterId: cursor.id })}`
            : '',
          next = PublicOwnCertificateListSchema.parse(
            await apiGet<unknown>(`/api/certificates${query}`),
          )
        if (!isCurrent()) return
        if (
          (cursor &&
            next.nextCursor?.id === cursor.id &&
            next.nextCursor.issuedAt === cursor.issuedAt) ||
          (append &&
            next.certificates.some((certificate) =>
              previous?.certificates.some((old) => old.id === certificate.id),
            ))
        )
          throw new Error('Página de certificados inconsistente.')
        const result = {
          ...next,
          certificates: append
            ? [...(previous?.certificates ?? []), ...next.certificates]
            : next.certificates,
          legacyState:
            next.legacyState === 'classification_pending' ||
            previous?.legacyState === 'classification_pending'
              ? ('classification_pending' as const)
              : ('known' as const),
        }
        records.current = result
        setData(result)
      } catch {
        if (isCurrent())
          setError('Não foi possível consultar os certificados agora. Tente novamente.')
      } finally {
        if (isCurrent()) {
          requestPending.current = false
          setBusy(false)
        }
      }
    },
    [capture, sessionChanged],
  )
  useEffect(() => {
    void load(false)
  }, [load])

  const download = async (id: string) => {
    if (downloading || sessionChanged) return
    const isCurrent = capture()
    setDownloading(id)
    setError(null)
    try {
      await downloadCertificateFile(
        `/api/certificates/${encodeURIComponent(id)}/download`,
        'GET',
        isCurrent,
      )
    } catch (failure) {
      if (!isCurrent()) return
      if (
        failure instanceof CertificateDownloadError &&
        ['CERTIFICATE_REVOKED', 'CERTIFICATE_NOT_FOUND'].includes(failure.code)
      ) {
        setUnavailableIds((previous) => new Set([...previous, id]))
        setError(
          'Este certificado não está disponível para download. Atualize a consulta para conferir seu estado.',
        )
      } else setError('Não foi possível baixar o certificado agora. Tente novamente.')
    } finally {
      if (isCurrent()) setDownloading(null)
    }
  }
  if (render)
    return render({
      certificates:
        data?.certificates.map((certificate) => ({
          id: certificate.id,
          courseTitle: certificate.courseTitle,
          studentName: certificate.studentName,
          issuedAt: certificate.issuedAt,
          available: !certificate.revokedAt && !unavailableIds.has(certificate.id),
        })) ?? null,
      pendingReview: data?.legacyState === 'classification_pending',
      busy,
      failed: error !== null,
      sessionChanged,
      hasMore: Boolean(data?.nextCursor) && !sessionChanged,
      downloading,
      reload: () => void load(false),
      loadMore: () => void load(true),
      download: (id) => void download(id),
    })
  return (
    <section className="flex w-full flex-col gap-5" aria-label="Meus certificados">
      <p className="text-muted-foreground">
        Os certificados já emitidos ficam aqui, mesmo depois do fim do acesso ao curso.
      </p>
      {data?.legacyState === 'classification_pending' ? (
        <p role="status" className="rounded-xl border border-border bg-card p-4">
          Alguns certificados antigos precisam ser conferidos pela equipe. Os registros confirmados
          aparecem abaixo.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl border border-border bg-card p-4">
          {error}
        </p>
      ) : null}
      {!sessionChanged && !data && !busy ? (
        <button
          type="button"
          className={`${buttonClass} self-start`}
          onClick={() => void load(false)}
        >
          Tentar novamente
        </button>
      ) : null}
      {data?.certificates.length === 0 && data.legacyState === 'known' ? (
        <p role="status">Nenhum certificado emitido foi encontrado.</p>
      ) : null}
      <ul className="flex flex-col gap-4">
        {data?.certificates.map((certificate) => (
          <li key={certificate.id} className={`${cardClass} flex flex-col items-start gap-3 p-6`}>
            <Award className="size-7 text-primary" aria-hidden />
            <h2 className={`${skin === 'adult' ? 'sz-h3' : 'sz-display text-xl'} break-words`}>
              {certificate.courseTitle}
            </h2>
            <p className="text-sm">{certificate.studentName}</p>
            <p className="text-xs text-muted-foreground">
              Emitido em{' '}
              {new Date(certificate.issuedAt).toLocaleDateString('pt-BR', {
                timeZone: 'America/Sao_Paulo',
              })}{' '}
              · Nº {certificate.serial}
            </p>
            {certificate.revokedAt || unavailableIds.has(certificate.id) ? (
              <p role="status">Certificado indisponível para download.</p>
            ) : (
              <button
                type="button"
                className={buttonClass}
                disabled={downloading !== null || sessionChanged}
                onClick={() => void download(certificate.id)}
              >
                {downloading === certificate.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="size-4" aria-hidden />
                )}{' '}
                Baixar PDF
              </button>
            )}
            {copyLink && !certificate.revokedAt ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={`${buttonClass} sz-btn-contorno`}
                  onClick={() => void copyValidation(certificate.id)}
                >
                  <Link2 className="size-4" aria-hidden /> Copiar link de validação
                </button>
                <span role="status" className="text-sm">
                  {copied === certificate.id ? 'Link copiado.' : ''}
                </span>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {busy ? (
        <p role="status">
          <Loader2 className="mr-2 inline size-4 animate-spin" aria-hidden />
          Consultando certificados…
        </p>
      ) : null}
      {data?.nextCursor && !sessionChanged ? (
        <button
          type="button"
          className={`${buttonClass} self-start`}
          disabled={busy}
          onClick={() => void load(true)}
        >
          Carregar mais certificados
        </button>
      ) : null}
    </section>
  )
}
