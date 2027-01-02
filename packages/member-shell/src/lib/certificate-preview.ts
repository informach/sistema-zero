import { loadPdfjs } from '../components/ebook/pdf-source'
import { sessionFetch } from './session-fetch'

/** Renderiza somente a primeira página do mesmo arquivo privado usado por Baixar PDF. */
export async function renderCertificatePreview(
  id: string,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  isCurrent: () => boolean,
) {
  const response = await sessionFetch(`/api/certificates/${encodeURIComponent(id)}/download`, {
    method: 'GET',
    cache: 'no-store',
    signal,
  })
  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/pdf'))
    throw new Error('CERTIFICATE_UNAVAILABLE')
  const [data, pdfjs] = await Promise.all([response.arrayBuffer(), loadPdfjs()])
  if (signal.aborted || !isCurrent()) return
  const task = pdfjs.getDocument({ data })
  const destroy = () => {
    void task.destroy().catch(() => undefined)
  }
  signal.addEventListener('abort', destroy, { once: true })
  try {
    const pdf = await task.promise
    const page = await pdf.getPage(1)
    if (signal.aborted || !isCurrent()) return
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: 1600 / Math.max(base.width, base.height) })
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const render = page.render({ canvas, viewport })
    const cancel = () => render.cancel()
    signal.addEventListener('abort', cancel, { once: true })
    try {
      await render.promise
    } finally {
      signal.removeEventListener('abort', cancel)
    }
  } finally {
    signal.removeEventListener('abort', destroy)
    if (!signal.aborted) destroy()
  }
}
