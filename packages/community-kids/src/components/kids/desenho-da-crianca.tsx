'use client'

import {
  LESSON_LEARNER_DRAWING_HEIGHT,
  LESSON_LEARNER_DRAWING_WIDTH,
  LessonLearnerDrawingResponseSchema,
  type LessonLearnerDrawingView,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { QuadroDeDesenho, type QuadroDeDesenhoHandle } from '@sistemazero/pinta/quadro'
import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { apiGet } from '@/lib/api'

const enderecoDoDesenho = (lessonId: string) =>
  `/api/members/lessons/${encodeURIComponent(lessonId)}/learner-drawing`

/** Lê a resposta do BFF do desenho; fora do contrato ou de outra aula, nada. */
function lerResposta(body: unknown, lessonId: string) {
  const lida = LessonLearnerDrawingResponseSchema.safeParse(body)
  return lida.success && lida.data.lessonId === lessonId.toLowerCase() ? lida.data : null
}

/**
 * Manda o PNG do quadro para a conta (o BFF refaz a imagem e guarda no bucket privado). Devolve o
 * desenho como ficou, com o link curto; falhou, lança (a tela diz e o quadro continua aberto).
 */
export async function enviarDesenho(
  lessonId: string,
  viewerId: string,
  png: Blob,
): Promise<LessonLearnerDrawingView> {
  const resposta = await sessionFetch(enderecoDoDesenho(lessonId), {
    method: 'PUT',
    headers: { 'content-type': 'image/png', 'x-sz-viewer': viewerId },
    body: png,
  })
  if (!resposta.ok) throw new Error(`O desenho não foi guardado (${resposta.status}).`)
  const lida = lerResposta(await resposta.json().catch(() => null), lessonId)
  if (!lida?.drawing) throw new Error('O desenho não foi confirmado.')
  return lida.drawing
}

type EstadoDoDesenho = 'livre' | 'guardando' | 'guardado' | 'erro'

/**
 * O DESENHO como resposta do "Conte o que você mudou" (Explorador, prancha P7, 11/12/2026): a
 * criança abre o quadro pequeno do Pinta (`@sistemazero/pinta/quadro`), desenha e guarda na conta.
 * O desenho guardado aparece no lugar do botão, com "Desenhar de novo". Sem perfil, nada aparece.
 * Sem desenho, a reflexão escrita ou falada segue como sempre.
 */
export function DesenhoNoFim({
  lessonId,
  viewerId,
  dentro,
}: {
  lessonId: string
  viewerId: string | null
  /**
   * Dentro do cartão do "Conte o que você mudou" (Explorador, 24/12/2026): quem abre e fecha é o
   * botão Desenhar de lá, e aqui ficam só o quadro e o desenho guardado.
   */
  dentro?: { aberto: boolean; onAberto: (aberto: boolean) => void }
}) {
  const [salvo, setSalvo] = useState<LessonLearnerDrawingView | null>(null)
  const [abertoAqui, setAbertoAqui] = useState(false)
  const aberto = dentro ? dentro.aberto : abertoAqui
  const setAberto = dentro ? dentro.onAberto : setAbertoAqui
  const [vazio, setVazio] = useState(true)
  const [estado, setEstado] = useState<EstadoDoDesenho>('livre')
  const quadro = useRef<QuadroDeDesenhoHandle | null>(null)

  useEffect(() => {
    setSalvo(null)
    if (!viewerId) return
    const controller = new AbortController()
    apiGet<unknown>(
      enderecoDoDesenho(lessonId),
      { 'x-sz-viewer': viewerId },
      { signal: controller.signal },
    )
      .then((body) => setSalvo(lerResposta(body, lessonId)?.drawing ?? null))
      // Sem a leitura, o botão Desenhar continua: o desenho novo troca o da conta.
      .catch(() => {})
    return () => controller.abort()
  }, [lessonId, viewerId])

  if (!viewerId) return null

  async function guardar() {
    if (!viewerId || estado === 'guardando') return
    setEstado('guardando')
    try {
      const png = await quadro.current?.png()
      if (!png) throw new Error('O quadro está vazio.')
      setSalvo(await enviarDesenho(lessonId, viewerId, png))
      setAberto(false)
      setEstado('guardado')
    } catch {
      setEstado('erro')
    }
  }

  if (dentro && !aberto && !salvo) return null
  return (
    <section
      className={
        dentro ? 'flex flex-col gap-3' : 'fx-carta flex w-full max-w-3xl flex-col gap-3 p-5'
      }
      aria-label="Desenhar"
    >
      {dentro ? null : <h3 className="font-black text-lg">Ou desenhe o que mudou</h3>}
      {aberto ? (
        <>
          <QuadroDeDesenho
            rotulo="Seu desenho"
            largura={LESSON_LEARNER_DRAWING_WIDTH}
            altura={LESSON_LEARNER_DRAWING_HEIGHT}
            onMudar={setVazio}
            handleRef={quadro}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={vazio || estado === 'guardando'}
              onClick={() => void guardar()}
              className="fx-botao fx-botao--co fx-botao--branco min-h-11 px-4 text-base disabled:opacity-55"
            >
              Guardar desenho
            </button>
            <button
              type="button"
              disabled={estado === 'guardando'}
              onClick={() => {
                setAberto(false)
                setEstado('livre')
              }}
              className="min-h-11 rounded-xl px-4 font-bold text-(--sz-ink-muted) text-base"
            >
              Cancelar
            </button>
            {estado === 'guardando' || estado === 'erro' ? (
              <span role="status" className="font-bold text-(--sz-ink-muted) text-sm">
                {estado === 'guardando'
                  ? 'Guardando…'
                  : 'Não deu para guardar o desenho agora. Toque em Guardar desenho de novo.'}
              </span>
            ) : null}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          {salvo ? (
            <img
              src={salvo.url}
              alt="Seu desenho guardado"
              width={salvo.width}
              height={salvo.height}
              className="w-full max-w-sm rounded-2xl bg-white shadow-[inset_0_0_0_2px_var(--sz-line)]"
            />
          ) : null}
          {dentro ? null : (
            <button
              type="button"
              onClick={() => {
                setVazio(true)
                setEstado('livre')
                setAberto(true)
              }}
              className="fx-botao fx-botao--branco flex min-h-11 items-center gap-3 px-4 text-base"
            >
              <span
                aria-hidden
                className="grid size-11 place-items-center rounded-full bg-[#6d3bf5] text-white"
              >
                <Pencil className="size-6" />
              </span>
              {salvo ? 'Desenhar de novo' : 'Desenhar'}
            </button>
          )}
          {estado === 'guardado' ? (
            <span role="status" className="font-bold text-(--sz-ink-muted) text-sm">
              Desenho guardado.
            </span>
          ) : null}
        </div>
      )}
    </section>
  )
}
