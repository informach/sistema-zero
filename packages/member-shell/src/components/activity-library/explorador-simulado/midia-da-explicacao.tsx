// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`).
import {
  EXAM_DRAWING_HEIGHT,
  EXAM_DRAWING_WIDTH,
  type ExamDrawingRef,
  ExamDrawingUploadResponseSchema,
  type ExamVoiceFormat,
  type ExamVoiceRef,
  ExamVoiceUploadResponseSchema,
} from '@sistemazero/core/activity-interactions'
import { sessionFetch } from '../../../lib/session-fetch'

/**
 * O desenho e a fala do item c (a resposta explicada da 2ª fase do Inventor): o envio pela rota da
 * criança (`PUT|GET <base>/tentativas/<tentativa>/explicacao/<passo>/desenho|fala`, com o
 * `x-sz-viewer` da sessão, como as outras rotas do Kids) e o PNG do quadro, feito no aparelho. A
 * casca recebe isto pronto (os testes passam um falso): sem ele, o item c fica só com Escrever.
 */

/** Um traço do quadro, em pontos do quadro (640 × 400). */
export type TracoDoQuadro = readonly (readonly [number, number])[]

export type MidiaDaExplicacao = Readonly<{
  /** Envia o PNG; devolve a referência (para o estado da resposta) e um link curto. */
  enviarDesenho: (stepId: string, png: Blob) => Promise<{ ref: ExamDrawingRef; url: string }>
  enviarFala: (
    stepId: string,
    audio: Blob,
    segundos: number,
  ) => Promise<{ ref: ExamVoiceRef; url: string }>
  /** Um link curto para mostrar o desenho guardado. */
  linkDoDesenho: (stepId: string) => Promise<string>
  /** Um link curto para tocar a fala guardada. */
  linkDaFala: (stepId: string, formato: ExamVoiceFormat) => Promise<string>
  /** Os traços em PNG (no aparelho, num canvas); os testes trocam. */
  png?: (tracos: readonly TracoDoQuadro[]) => Promise<Blob>
}>

/** A cor e a espessura do traço do quadro (o rosa do rabisco). */
export const TINTA_DO_QUADRO = '#c8246f'
export const ESPESSURA_DO_QUADRO = 5

/** Os traços num PNG branco de 640 × 400 (canvas do navegador). */
export function pngDoQuadro(tracos: readonly TracoDoQuadro[]): Promise<Blob> {
  return new Promise((ok, falhou) => {
    const canvas = document.createElement('canvas')
    canvas.width = EXAM_DRAWING_WIDTH
    canvas.height = EXAM_DRAWING_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) return falhou(new Error('Sem canvas.'))
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = TINTA_DO_QUADRO
    ctx.lineWidth = ESPESSURA_DO_QUADRO
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const traco of tracos) {
      const [primeiro, ...resto] = traco
      if (!primeiro) continue
      ctx.beginPath()
      ctx.moveTo(primeiro[0], primeiro[1])
      if (!resto.length) ctx.lineTo(primeiro[0] + 0.1, primeiro[1])
      for (const [x, y] of resto) ctx.lineTo(x, y)
      ctx.stroke()
    }
    canvas.toBlob((blob) => (blob ? ok(blob) : falhou(new Error('Sem PNG.'))), 'image/png')
  })
}

type Buscar = (url: string, init?: RequestInit) => Promise<Response>

async function lerJson(resposta: Response) {
  const body = (await resposta.json().catch(() => null)) as {
    error?: { message?: unknown }
  } | null
  if (!resposta.ok)
    throw new Error(
      typeof body?.error?.message === 'string' ? body.error.message : 'Não deu para guardar agora.',
    )
  return body
}

/**
 * A mídia da explicação pela rota da criança. `base` é a mesma do player (`/api/bibliotecas`);
 * `viewerId` é o id da sessão (o `x-sz-viewer`).
 */
export function midiaDaExplicacao({
  base,
  attemptId,
  viewerId,
  buscar = sessionFetch,
}: Readonly<{
  base: string
  attemptId: string
  viewerId: string
  buscar?: Buscar
}>): MidiaDaExplicacao {
  const rota = (stepId: string, tipo: 'desenho' | 'fala') =>
    `${base}/tentativas/${encodeURIComponent(attemptId)}/explicacao/${encodeURIComponent(stepId)}/${tipo}`
  const cabecalho = { 'x-sz-viewer': viewerId }
  const link = async (url: string) => {
    const body = (await lerJson(await buscar(url, { headers: cabecalho, cache: 'no-store' }))) as {
      url?: unknown
    } | null
    if (typeof body?.url !== 'string') throw new Error('Sem link.')
    return body.url
  }
  return {
    enviarDesenho: async (stepId, png) => {
      const resposta = await buscar(rota(stepId, 'desenho'), {
        method: 'PUT',
        headers: { ...cabecalho, 'Content-Type': 'image/png' },
        body: png,
      })
      const lido = ExamDrawingUploadResponseSchema.parse(await lerJson(resposta))
      return { ref: lido.drawing, url: lido.url }
    },
    enviarFala: async (stepId, audio, segundos) => {
      const resposta = await buscar(
        `${rota(stepId, 'fala')}?segundos=${encodeURIComponent(segundos.toFixed(1))}`,
        {
          method: 'PUT',
          headers: { ...cabecalho, 'Content-Type': audio.type || 'audio/webm' },
          body: audio,
        },
      )
      const lido = ExamVoiceUploadResponseSchema.parse(await lerJson(resposta))
      return { ref: lido.voice, url: lido.url }
    },
    linkDoDesenho: (stepId) => link(rota(stepId, 'desenho')),
    linkDaFala: (stepId, formato) => link(`${rota(stepId, 'fala')}?formato=${formato}`),
    png: pngDoQuadro,
  }
}
