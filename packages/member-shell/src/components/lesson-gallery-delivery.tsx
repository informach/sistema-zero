'use client'

import type { GalleryDeliveryConfig, GallerySelection } from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Check, ExternalLink, Images, Send } from 'lucide-react'
import { useRef, useState } from 'react'
import { apiGet, apiSend } from '../lib/api'
import {
  type GalleryChoice,
  type GalleryCursor,
  type GalleryLoad,
  gallerySelectionOf,
  loadGalleryChoices,
  mergeGalleryChoices,
} from '../lib/gallery-choices'
import type { LessonBlockView } from '../lib/types'
import { EsqueletoDeCriacoes } from './estados/esqueletos-de-lista'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'
import { VoiceInputButton } from './voice-input/voice-input-button'

export function LessonGalleryDelivery({
  block,
  tool,
  config,
}: {
  block: LessonBlockView
  tool: 'studio' | 'pinta'
  config: GalleryDeliveryConfig
}) {
  const player = useLessonPlayer()
  const { galeria, erroDoServidor } = useLessonCopy()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<GalleryChoice[]>([])
  const [cursor, setCursor] = useState<GalleryCursor | null>(null)
  // Perfil adotado pelo Pinta causal: as próximas cargas vão direto à listagem causal.
  const listing = useRef<GalleryLoad['mode'] | undefined>(undefined)
  const [selected, setSelected] = useState<GallerySelection[]>([])
  const [message, setMessage] = useState('')
  // O recado tem texto que veio da fala (botão "Falar"): a equipe vê o chip "falado".
  const [messageSpoken, setMessageSpoken] = useState(false)
  // A fala ainda vira texto: o "Enviar" espera (senão o recado sai sem ela).
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const busy = useRef(false)
  const request = useRef<{ key: string; id: string } | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const submitted =
    confirmed || (tool === 'studio' ? block.studioState?.submitted : block.pintaState?.submitted)
  const label = tool === 'pinta' ? 'Pinta' : 'Estúdio'
  const permitted =
    player &&
    (!player.submissionAllowedBlockIds || player.submissionAllowedBlockIds.includes(block.id))
  async function load(next?: GalleryCursor) {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setError('')
    try {
      const result = await loadGalleryChoices({
        tool,
        viewerId: player?.viewerId ?? '',
        get: apiGet,
        // Virada, lote V6: a lista do armazenamento que a leitura da aula indicou.
        ...(player?.creationSource ? { source: player.creationSource } : {}),
        ...(listing.current ? { mode: listing.current } : {}),
        ...(next ? { cursor: next } : {}),
      })
      listing.current = result.mode
      setItems((previous) => mergeGalleryChoices(previous, result, !!next))
      setCursor(result.next)
      if (!next || result.restarted) {
        setSelected([])
        request.current = null
      }
    } catch (cause) {
      setError(erroDoServidor(cause, galeria.erro))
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
    busy.current = true
    setSending(true)
    setError('')
    const key = JSON.stringify({ selected, message, messageSpoken, revision: block.blockRevision })
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    try {
      await apiSend(
        `/api/members/lessons/${player.lessonId}/blocks/${block.id}/gallery-delivery`,
        'POST',
        {
          requestId: request.current.id,
          revision: block.blockRevision,
          items: selected,
          ...(message.trim() ? { message: message.trim() } : {}),
          ...(message.trim() && messageSpoken ? { messageSpoken: true } : {}),
        },
        { 'x-sz-viewer': player.viewerId ?? '' },
      )
      setConfirmed(true)
      setOpen(false)
      // O recado foi com a entrega: a próxima versão começa sem ele (e sem a marca de falado).
      setMessage('')
      setMessageSpoken(false)
      player.refreshAfterStudio?.()
      player.refreshAfterLearning?.()
    } catch (cause) {
      setError(erroDoServidor(cause, galeria.erro))
    } finally {
      busy.current = false
      setSending(false)
    }
  }
  function toggle(item: GalleryChoice) {
    if (item.needsPinta) return
    const choice = gallerySelectionOf(item)
    setSelected((previous) =>
      previous.some((entry) => entry.itemId === item.itemId)
        ? previous.filter((entry) => entry.itemId !== item.itemId)
        : config.maxItems === 1
          ? [choice]
          : previous.length < config.maxItems
            ? [...previous, choice]
            : previous,
    )
  }
  const instruction = tool === 'pinta' ? galeria.instrucaoPinta : galeria.instrucaoEstudio
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5">
      {player?.renderInstruction?.(instruction) ?? <p>{instruction}</p>}
      {submitted && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Check aria-hidden className="size-5" /> {galeria.recebido}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          disabled={!permitted}
          onClick={() => {
            setOpen(true)
            void load()
          }}
        >
          <Images aria-hidden className="size-5" />{' '}
          {submitted ? 'Enviar outra versão' : `Escolher no ${label}`}
        </Button>
        <a
          href={tool === 'pinta' ? '/pinta' : '/estudio'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 underline"
        >
          Abrir meu {label}
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>
      <Dialog
        open={open}
        onClose={() => {
          if (!busy.current) setOpen(false)
        }}
        title={galeria.janela(label)}
        description={
          config.maxItems === 1
            ? 'Escolha um projeto para enviar.'
            : `Escolha de ${config.minItems} a ${config.maxItems} desenhos para enviar.`
        }
        className="max-w-3xl"
        footer={
          <Button
            type="button"
            onClick={submit}
            disabled={loading || sending || voiceBusy || selected.length < config.minItems}
          >
            <Send aria-hidden className="size-4" />
            {sending ? 'Enviando…' : galeria.enviar(selected.length)}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex justify-between gap-3">
            <p className="text-sm text-muted-foreground">{galeria.guardados}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || sending}
              onClick={() => load()}
            >
              Atualizar galeria
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {loading ? <EsqueletoDeCriacoes frase="Abrindo a sua galeria" quantos={3} /> : null}
          {!loading && !error && items.length === 0 && <p>{galeria.vazio(label)}</p>}
          <div className="grid max-h-[45dvh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
            {items.map((item) => {
              const checked = selected.some((entry) => entry.itemId === item.itemId)
              const hint = item.needsPinta ? `gallery-hint-${block.id}-${item.itemId}` : undefined
              return (
                <label
                  key={item.itemId}
                  className={`space-y-2 rounded-xl border-2 p-3 ${item.needsPinta ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'} ${checked ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  {item.thumb ? (
                    <img
                      src={item.thumb}
                      alt=""
                      className="aspect-video w-full rounded-lg object-contain"
                    />
                  ) : (
                    <Images aria-hidden className="mx-auto my-5 size-10 text-muted-foreground" />
                  )}
                  <span className="flex items-start gap-2 text-sm">
                    <input
                      type={config.maxItems === 1 ? 'radio' : 'checkbox'}
                      name={`gallery-${block.id}`}
                      checked={checked}
                      disabled={
                        sending ||
                        loading ||
                        item.needsPinta ||
                        (!checked && config.maxItems > 1 && selected.length >= config.maxItems)
                      }
                      aria-describedby={hint}
                      onChange={() => toggle(item)}
                      className="mt-0.5 size-5 shrink-0 accent-primary"
                    />
                    <span className="break-words">{item.name}</span>
                  </span>
                  {hint && (
                    <span id={hint} className="block text-sm text-muted-foreground">
                      {galeria.abrirNoPinta}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
          {cursor && (
            <Button
              type="button"
              variant="outline"
              disabled={loading || sending}
              onClick={() => load(cursor)}
            >
              {galeria.maisItens}
            </Button>
          )}
          <label className="block space-y-1 text-sm">
            {galeria.recado}
            <textarea
              id={`gallery-teacher-message-${block.id}`}
              value={message}
              onChange={(event) => {
                setMessage(event.target.value)
                if (!event.target.value.trim()) setMessageSpoken(false)
              }}
              disabled={sending}
              // O teto da coluna do recado no banco (acima disso a entrega falhava).
              maxLength={1000}
              rows={2}
              className="mt-1 w-full rounded-lg border bg-background p-3"
            />
          </label>
          {player?.voiceInput ? (
            <VoiceInputButton
              teamMessage
              viewerId={player.viewerId}
              value={message}
              maxLength={1000}
              onChange={setMessage}
              onSpoken={() => setMessageSpoken(true)}
              onBusyChange={setVoiceBusy}
              textareaId={`gallery-teacher-message-${block.id}`}
              disabled={sending}
            />
          ) : null}
        </div>
      </Dialog>
    </div>
  )
}
