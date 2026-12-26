'use client'

import {
  LESSON_LEARNER_DRAWING_HEIGHT,
  LESSON_LEARNER_DRAWING_WIDTH,
  LessonLearnerDrawingResponseSchema,
  type LessonLearnerDrawingView,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { QuadroDeDesenho, type QuadroDeDesenhoHandle } from '@sistemazero/pinta/quadro'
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
 * O desenho como resposta do "Conte o que você mudou" (Explorador): a criança abre o quadro pequeno
 * do Pinta (`@sistemazero/pinta/quadro`), desenha e guarda na conta. Quem abre e fecha é o botão
 * Desenhar do cartão; aqui ficam o quadro e o desenho guardado.
 */
export function DesenhoNoFim({
  lessonId,
  viewerId,
  aberto,
  onAberto,
}: {
  lessonId: string
  viewerId: string
  aberto: boolean
  onAberto: (aberto: boolean) => void
}) {
  const [salvo, setSalvo] = useState<LessonLearnerDrawingView | null>(null)
  const [vazio, setVazio] = useState(true)
  const [estado, setEstado] = useState<EstadoDoDesenho>('livre')
  const quadro = useRef<QuadroDeDesenhoHandle | null>(null)

  useEffect(() => {
    setSalvo(null)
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

  async function guardar() {
    if (estado === 'guardando') return
    setEstado('guardando')
    try {
      const png = await quadro.current?.png()
      if (!png) throw new Error('O quadro está vazio.')
      setSalvo(await enviarDesenho(lessonId, viewerId, png))
      onAberto(false)
      setEstado('guardado')
    } catch {
      setEstado('erro')
    }
  }

  if (!aberto)
    return salvo ? (
      <div className="kz-linha flex-wrap">
        <img
          src={salvo.url}
          alt="Seu desenho guardado"
          width={salvo.width}
          height={salvo.height}
          className="w-full max-w-sm rounded-(--fx-raio) bg-white shadow-[inset_0_0_0_2px_var(--sz-line)]"
        />
        {estado === 'guardado' ? (
          <span role="status" className="kz-apoio">
            Desenho guardado.
          </span>
        ) : null}
      </div>
    ) : null
  return (
    <section aria-label="Desenhar" className="flex flex-col gap-4">
      <QuadroDeDesenho
        rotulo="Seu desenho"
        largura={LESSON_LEARNER_DRAWING_WIDTH}
        altura={LESSON_LEARNER_DRAWING_HEIGHT}
        onMudar={setVazio}
        handleRef={quadro}
      />
      <div className="kz-linha flex-wrap">
        <Botao
          papel="terminar"
          disabled={vazio}
          ocupado={estado === 'guardando' && 'Guardando'}
          onClick={() => void guardar()}
        >
          Guardar desenho
        </Botao>
        <Botao
          papel="outro"
          disabled={estado === 'guardando'}
          onClick={() => {
            onAberto(false)
            setEstado('livre')
          }}
        >
          Cancelar
        </Botao>
        {estado === 'erro' ? (
          <span role="status" className="kz-apoio">
            Não deu para guardar o desenho agora. Toque em Guardar desenho de novo.
          </span>
        ) : null}
      </div>
    </section>
  )
}
