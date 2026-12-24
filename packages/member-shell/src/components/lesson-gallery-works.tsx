'use client'

import type { GalleryDeliveryConfig } from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Check, Images, Send } from 'lucide-react'
import { useRef, useState } from 'react'
import { apiSend } from '../lib/api'
import { LessonDraftOutdatedError } from '../lib/lesson-draft-cloud'
import { type LessonGalleryWork, lessonGalleryWorkDeliverable } from '../lib/lesson-gallery-works'
import type { LessonBlockView } from '../lib/types'
import { EsqueletoDeCriacoes } from './estados/esqueletos-de-lista'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'

/**
 * Um trabalho desta aula na lista: a revisão guardada (`null` = ainda nada guardado) e se ela pode
 * ser escolhida (revisão do D3: a régua do Members, `lessonGalleryWorkDeliverable`).
 */
interface WorkChoice extends LessonGalleryWork {
  name: string
  revision: number | null
  deliverable: boolean
}

/** Revisão do D3: a escolha guarda a revisão vista; se ela mudar, a escolha sai e a criança confirma. */
interface WorkSelection {
  blockId: string
  revision: number
}

/** A escolha ainda vale: a lista mostra o mesmo trabalho, na mesma revisão, pronto para entregar. */
function current(choices: readonly WorkChoice[], selection: WorkSelection): boolean {
  return choices.some(
    (choice) =>
      choice.blockId === selection.blockId &&
      choice.deliverable &&
      choice.revision === selection.revision,
  )
}

/** Os textos da galeria da aula na escola (o tablet e a casa do perfil que veio da escola). */
export const LESSON_GALLERY_WORKS_COPY = {
  instrucaoPinta: 'Escolha os desenhos que você fez nesta aula e envie.',
  instrucaoEstudio: 'Escolha o projeto que você fez nesta aula e envie.',
  escolher: 'Escolher nesta aula',
  janela: 'Meus trabalhos desta aula',
  vazio: (ferramenta: string) =>
    `Ainda não há trabalho guardado nesta aula. Faça a parte do ${ferramenta} e volte aqui.`,
  /** Revisão do D3: menos trabalhos guardados do que a galeria pede. */
  faltam: (pedidos: number, guardados: number, ferramenta: string) =>
    `Esta entrega pede ${pedidos} trabalhos guardados nesta aula. Você tem ${guardados}. Faça as outras partes do ${ferramenta} e volte aqui.`,
  naoGuardado: 'Ainda não guardado. Termine esta parte para poder escolher.',
  abrindo: 'Abrindo os seus trabalhos',
  erroLista: 'Não foi possível abrir seus trabalhos agora. Tente de novo.',
  atualizar: 'Atualizar lista',
} as const

/**
 * D3 (Sistema Zero Escola): a galeria da aula no tablet e em casa do perfil que veio da escola. A
 * criança escolhe entre os trabalhos DESTA aula: o rascunho guardado de cada editor do Estúdio ou do
 * Pinta da aula (a nuvem canônica `lessonDrafts`, a mesma do C1 e do C3b), nunca as criações livres.
 * Antes de listar, os editores abertos guardam o que está na tela. A entrega leva só o bloco e a
 * revisão de cada trabalho; o servidor confere a aula, o perfil, a revisão e os bytes. Sem o recado
 * da galeria de casa: na escola, a conversa com a professora é o "Chamar a professora" e os Recados.
 */
export function LessonGalleryWorks({
  block,
  tool,
  config,
  works,
}: {
  block: LessonBlockView
  tool: 'studio' | 'pinta'
  config: GalleryDeliveryConfig
  works: readonly LessonGalleryWork[]
}) {
  const player = useLessonPlayer()
  const { galeria, erroDoServidor } = useLessonCopy()
  const copy = LESSON_GALLERY_WORKS_COPY
  const [open, setOpen] = useState(false)
  const [choices, setChoices] = useState<WorkChoice[]>([])
  const [selected, setSelected] = useState<WorkSelection[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const busy = useRef(false)
  const request = useRef<{ key: string; id: string } | null>(null)
  const submitted =
    confirmed || (tool === 'studio' ? block.studioState?.submitted : block.pintaState?.submitted)
  const label = tool === 'pinta' ? 'Pinta' : 'Estúdio'
  const permitted =
    player &&
    (!player.submissionAllowedBlockIds || player.submissionAllowedBlockIds.includes(block.id))

  async function load() {
    const cloud = player?.lessonDrafts
    if (busy.current || !player || !cloud) return
    busy.current = true
    setLoading(true)
    setError('')
    try {
      // Os editores abertos guardam o que está na tela antes da lista (o servidor só entrega a
      // revisão confirmada). Se guardar falhar, a lista mostra a última revisão guardada.
      await cloud.withSavedDrafts(player.lessonId, async () => undefined).catch(() => undefined)
      const channel = tool === 'studio' ? cloud.studio : cloud.pinta
      const listed = await Promise.all(
        works.map(async (work): Promise<WorkChoice> => {
          // Revisão do D3: o rascunho de um editor de outra versão (o transporte recusa ler) não
          // derruba a lista: aquele trabalho aparece sem poder ser escolhido.
          const remote = await channel.peek(work.blockId).catch((cause: unknown) => {
            if (cause instanceof LessonDraftOutdatedError) return null
            throw cause
          })
          return {
            ...work,
            name: remote?.name ?? work.label,
            revision: remote ? remote.revision : null,
            deliverable: lessonGalleryWorkDeliverable(tool, remote),
          }
        }),
      )
      setChoices(listed)
      // A escolha que mudou de revisão, sumiu ou não pode mais ser entregue sai da seleção: a
      // criança confirma de novo a revisão nova.
      setSelected((previous) => previous.filter((choice) => current(listed, choice)))
    } catch (cause) {
      setError(erroDoServidor(cause, copy.erroLista))
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  async function submit() {
    if (
      !player ||
      !permitted ||
      busy.current ||
      selected.length < config.minItems ||
      selected.length > config.maxItems
    )
      return
    // Só vai a revisão que a criança escolheu, e só se a lista ainda mostra essa mesma revisão.
    if (!selected.every((choice) => current(choices, choice))) return
    const items = selected.map((choice) => ({ itemId: choice.blockId, revision: choice.revision }))
    busy.current = true
    setSending(true)
    setError('')
    const key = JSON.stringify({ items, revision: block.blockRevision })
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    try {
      await apiSend(
        player.lessonGallery?.url?.(player.lessonId, block.id) ??
          `/api/members/lessons/${player.lessonId}/blocks/${block.id}/gallery-delivery`,
        'POST',
        {
          requestId: request.current.id,
          revision: block.blockRevision,
          items,
        },
        { 'x-sz-viewer': player.viewerId ?? '' },
      )
      setConfirmed(true)
      setOpen(false)
      player.refreshAfterStudio?.()
      player.refreshAfterLearning?.()
    } catch (cause) {
      setError(erroDoServidor(cause, galeria.erro))
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  function toggle(choice: WorkChoice) {
    const revision = choice.revision
    if (!choice.deliverable || !revision) return
    const picked: WorkSelection = { blockId: choice.blockId, revision }
    setSelected((previous) =>
      previous.some((item) => item.blockId === choice.blockId)
        ? previous.filter((item) => item.blockId !== choice.blockId)
        : config.maxItems === 1
          ? [picked]
          : previous.length < config.maxItems
            ? [...previous, picked]
            : previous,
    )
  }

  const instruction = tool === 'pinta' ? copy.instrucaoPinta : copy.instrucaoEstudio
  const saved = choices.filter((choice) => choice.deliverable)
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5" data-lesson-gallery-works>
      {player?.renderInstruction?.(instruction) ?? <p>{instruction}</p>}
      {submitted && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Check aria-hidden className="size-5" /> {galeria.recebido}
        </p>
      )}
      <Button
        type="button"
        disabled={!permitted || !player?.lessonDrafts}
        onClick={() => {
          setOpen(true)
          void load()
        }}
      >
        <Images aria-hidden className="size-5" />{' '}
        {submitted ? 'Enviar outra versão' : copy.escolher}
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          if (!busy.current) setOpen(false)
        }}
        title={copy.janela}
        description={
          config.maxItems === 1
            ? 'Escolha um trabalho para enviar.'
            : `Escolha de ${config.minItems} a ${config.maxItems} trabalhos para enviar.`
        }
        className="max-w-3xl"
        footer={
          <Button
            type="button"
            onClick={submit}
            disabled={loading || sending || selected.length < config.minItems}
          >
            <Send aria-hidden className="size-4" />
            {sending ? 'Enviando…' : galeria.enviar(selected.length)}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || sending}
              onClick={() => load()}
            >
              {copy.atualizar}
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {loading ? <EsqueletoDeCriacoes frase={copy.abrindo} quantos={3} /> : null}
          {!loading && !error && saved.length === 0 && <p>{copy.vazio(label)}</p>}
          {!loading && !error && saved.length > 0 && saved.length < config.minItems && (
            <p>{copy.faltam(config.minItems, saved.length, label)}</p>
          )}
          <div className="grid max-h-[45dvh] grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2">
            {choices.map((choice) => {
              const checked = selected.some((item) => item.blockId === choice.blockId)
              const hint = choice.deliverable
                ? undefined
                : `gallery-work-${block.id}-${choice.blockId}`
              return (
                <label
                  key={choice.blockId}
                  className={`space-y-1 rounded-xl border-2 p-3 ${choice.deliverable ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'} ${checked ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  <span className="flex items-start gap-2 text-sm">
                    <input
                      type={config.maxItems === 1 ? 'radio' : 'checkbox'}
                      name={`gallery-works-${block.id}`}
                      checked={checked}
                      disabled={
                        sending ||
                        loading ||
                        !choice.deliverable ||
                        (!checked && config.maxItems > 1 && selected.length >= config.maxItems)
                      }
                      aria-describedby={hint}
                      onChange={() => toggle(choice)}
                      className="mt-0.5 size-5 shrink-0 accent-primary"
                    />
                    <span className="break-words font-medium">{choice.name}</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">{choice.label}</span>
                  {hint && (
                    <span id={hint} className="block text-sm text-muted-foreground">
                      {copy.naoGuardado}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
        </div>
      </Dialog>
    </div>
  )
}
