'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from './api'
import { CertificateDownloadError, downloadCertificateFile } from './certificate-download'
import { type PublicOwnCertificateList, PublicOwnCertificateListSchema } from './certificate-state'
import { useLearningRequestInstance } from './learning-request-instance'

export interface OwnCertificate {
  id: string
  serial: string
  courseTitle: string
  studentName: string
  issuedAt: string
  /** Dá para baixar (não foi cancelado nem recusado no download). */
  available: boolean
}

export interface OwnCertificatesView {
  /** `null` enquanto nada chegou. */
  certificates: readonly OwnCertificate[] | null
  /** Há certificado antigo esperando a conferência da equipe. */
  pendingReview: boolean
  busy: boolean
  failed: boolean
  /** A sessão mudou: a lista foi apagada e só volta recarregando a página. */
  sessionChanged: boolean
  hasMore: boolean
  downloading: string | null
  reload: () => void
  loadMore: () => void
  download: (id: string) => void
}

/** Leitura própria paginada. A fonte decide o sujeito; o navegador não manda proprietário ou papel. */
export function useOwnCertificates(): OwnCertificatesView {
  const [data, setData] = useState<PublicOwnCertificateList | null>(null),
    [busy, setBusy] = useState(false),
    [downloading, setDownloading] = useState<string | null>(null),
    [failed, setFailed] = useState(false),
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
      setFailed(false)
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
        if (isCurrent()) setFailed(true)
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
    setFailed(false)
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
      )
        setUnavailableIds((previous) => new Set([...previous, id]))
      setFailed(true)
    } finally {
      if (isCurrent()) setDownloading(null)
    }
  }
  return {
    certificates:
      data?.certificates.map((certificate) => ({
        id: certificate.id,
        serial: certificate.serial,
        courseTitle: certificate.courseTitle,
        studentName: certificate.studentName,
        issuedAt: certificate.issuedAt,
        available: !certificate.revokedAt && !unavailableIds.has(certificate.id),
      })) ?? null,
    pendingReview: data?.legacyState === 'classification_pending',
    busy,
    failed,
    sessionChanged,
    hasMore: Boolean(data?.nextCursor) && !sessionChanged,
    downloading,
    reload: () => void load(false),
    loadMore: () => void load(true),
    download: (id) => void download(id),
  }
}
