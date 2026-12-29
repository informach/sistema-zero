import { sessionFetch } from './session-fetch'

export class CertificateDownloadError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

/** Só a instância ainda atual recebe o arquivo. Um download nunca emite um novo certificado. */
export async function downloadCertificateFile(
  path: string,
  method: 'GET' | 'POST',
  isCurrent: () => boolean,
) {
  const response = await sessionFetch(path, { method, cache: 'no-store' })
  if (!isCurrent()) return false
  if (!response.ok) {
    const value: unknown = await response.json().catch(() => null)
    if (!isCurrent()) return false
    const code =
      typeof value === 'object' &&
      value !== null &&
      'error' in value &&
      typeof value.error === 'object' &&
      value.error !== null &&
      'code' in value.error &&
      typeof value.error.code === 'string'
        ? value.error.code
        : 'CERTIFICATE_UNAVAILABLE'
    throw new CertificateDownloadError(code)
  }
  if (!response.headers.get('content-type')?.toLowerCase().startsWith('application/pdf'))
    throw new CertificateDownloadError('CERTIFICATE_UNAVAILABLE')
  const blob = await response.blob()
  if (!isCurrent()) return false
  const url = URL.createObjectURL(blob),
    anchor = document.createElement('a')
  try {
    anchor.href = url
    anchor.download =
      /filename="?([^";]+)"?/i
        .exec(response.headers.get('content-disposition') ?? '')?.[1]
        ?.trim() || 'certificado.pdf'
    document.body.appendChild(anchor)
    anchor.click()
  } finally {
    anchor.remove()
    URL.revokeObjectURL(url)
  }
  return true
}
