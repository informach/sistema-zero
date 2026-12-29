'use client'

import {
  CertificateDownloadError,
  downloadCertificateFile,
} from '@sistemazero/member-shell/lib/certificate-download'
import { useState } from 'react'

/**
 * P9: baixar o certificado da trilha da formação pela leitura própria do member-shell
 * (`/api/certificates/:id/download`, o mesmo do Família). Baixar nunca emite um certificado novo.
 */
export function CertificateDownload({ certificateId }: { certificateId: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function download() {
    setLoading(true)
    setError(null)
    try {
      await downloadCertificateFile(
        `/api/certificates/${encodeURIComponent(certificateId)}/download`,
        'GET',
        () => true,
      )
    } catch (cause) {
      setError(
        cause instanceof CertificateDownloadError && cause.code === 'CERTIFICATE_REVOKED'
          ? 'Este certificado foi cancelado.'
          : 'O certificado não baixou agora. Tente de novo em instantes.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="escola-btn2"
        data-size="sm"
        disabled={loading}
        onClick={download}
      >
        {loading ? 'Baixando...' : 'Baixar o certificado'}
      </button>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}
