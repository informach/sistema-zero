import { CODIGO_SEM_ENVELOPE } from './api'
import { sessionFetch as fetch } from './session-fetch'

/**
 * Baixar um anexo da aula NA MESMA página.
 *
 * ⚠️ A rota autenticada demora alguns segundos aplicando a marca d'água, então `target="_blank"`
 * deixava uma guia em branco "morta" até o download começar. Aqui o arquivo vem por `fetch` e é
 * salvo por âncora programática — o aluno nunca sai da aula.
 *
 * ⚠️ Anexo EXTERNO (URL que a autora colou) responde 302 para outro domínio e o `fetch` morre no
 * CORS. Esse caso abre em nova guia, que é o comportamento de sempre; ele é indistinguível de uma
 * queda de rede aqui, e abrir a guia é a saída boa para os dois.
 */
export function lessonAttachmentUrl(
  courseSlug: string,
  lessonId: string,
  attachmentId: string,
  evidence?: { blockId: string; itemId: string; viewerId: string; blockRevision: string },
) {
  const path = `/api/cursos/${encodeURIComponent(courseSlug)}/aulas/${encodeURIComponent(
    lessonId,
  )}/anexos/${encodeURIComponent(attachmentId)}`
  return evidence ? `${path}?${new URLSearchParams(evidence)}` : path
}

export type AttachmentDownloadResult =
  | { ok: true }
  | { ok: false; reason: 'refused'; code: string; message: string }
  | { ok: false; reason: 'opened-tab' }
  | { ok: false; reason: 'stale' }

export async function downloadLessonAttachment(
  url: string,
  fallbackName: string,
  isCurrent: () => boolean = () => true,
): Promise<AttachmentDownloadResult> {
  try {
    const res = await fetch(url)
    if (!isCurrent()) return { ok: false, reason: 'stale' }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string }
      } | null
      // O `code` vai junto: é por ele que o `erroDoServidor` sabe que a frase é do servidor.
      return {
        ok: false,
        reason: 'refused',
        code: body?.error?.code ?? CODIGO_SEM_ENVELOPE,
        message: body?.error?.message ?? 'Não foi possível baixar o material.',
      }
    }
    const blob = await res.blob()
    if (!isCurrent()) return { ok: false, reason: 'stale' }
    saveBlob(blob, filenameFrom(res.headers.get('content-disposition')) ?? fallbackName)
    return { ok: true }
  } catch {
    if (!isCurrent()) return { ok: false, reason: 'stale' }
    window.open(url, '_blank', 'noopener,noreferrer')
    return { ok: false, reason: 'opened-tab' }
  }
}

/** Extrai o filename do Content-Disposition (a rota o monta com a extensão real). */
export function filenameFrom(disposition: string | null): string | null {
  const m = disposition?.match(/filename="([^"]+)"/)
  return m?.[1] ?? null
}

/** Salva o blob via âncora programática (sem navegar/abrir guia). */
function saveBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objectUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(objectUrl)
}
