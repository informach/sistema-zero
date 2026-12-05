'use client'

import { useState } from 'react'
import { CONNECTION_MESSAGE, escolaErrorMessage } from '@/lib/escola-api'

/** O endereço do relatório para baixar (a rota confere a turma, o período e quem pede). */
export function reportDownloadHref(
  classId: string,
  from: string,
  to: string,
  format: 'csv' | 'pdf',
): string {
  const params = new URLSearchParams({ turma: classId, de: from, ate: to, formato: format })
  return `/api/escola/relatorios?${params.toString()}`
}

const EXPECTED: Record<'csv' | 'pdf', (type: string) => boolean> = {
  csv: (type) => type.startsWith('text/csv'),
  pdf: (type) => type === 'application/pdf',
}

/**
 * G12: baixar a planilha e o PDF do relatório. Revisão da A2: com `fetch`, como o PDF dos bilhetes
 * (G10): a recusa do serviço vira a frase na página, e não o JSON cru numa aba nova.
 */
export function ReportDownloads({
  classId,
  from,
  to,
}: {
  classId: string
  from: string
  to: string
}) {
  const [loading, setLoading] = useState<'csv' | 'pdf' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function download(format: 'csv' | 'pdf') {
    setLoading(format)
    setError(null)
    try {
      const res = await fetch(reportDownloadHref(classId, from, to, format))
      if (!res.ok || !EXPECTED[format](res.headers.get('content-type') ?? '')) {
        const body = await res.json().catch(() => null)
        setError(escolaErrorMessage(body, res.status, 'O relatório não saiu agora. Tente de novo.'))
      } else {
        const blob = await res.blob()
        const name =
          /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ??
          `relatorio.${format}`
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = name
        document.body.append(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
    } catch {
      setError(CONNECTION_MESSAGE)
    }
    setLoading(null)
  }

  return (
    <>
      <button
        type="button"
        className="escola-btn2"
        disabled={loading !== null}
        onClick={() => download('csv')}
      >
        {loading === 'csv' ? 'Baixando a planilha...' : 'Baixar a planilha'}
      </button>
      <button
        type="button"
        className="escola-btn2"
        disabled={loading !== null}
        onClick={() => download('pdf')}
      >
        {loading === 'pdf' ? 'Baixando o PDF...' : 'Baixar em PDF'}
      </button>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert" style={{ flexBasis: '100%' }}>
          {error}
        </p>
      ) : null}
    </>
  )
}
