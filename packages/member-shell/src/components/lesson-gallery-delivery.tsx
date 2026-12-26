'use client'

import type { GalleryDeliveryConfig, GallerySelection } from '@sistemazero/core/learning'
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
import { Recado } from './atividade/enviar'
import { EntregaPelaGaleria, JanelaDaGaleria, nomeDaFerramenta } from './atividade/galeria'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'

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
  const label = nomeDaFerramenta(tool)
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
  const criacao = tool === 'pinta' ? 'desenho' : 'projeto'
  return (
    <EntregaPelaGaleria
      instrucao={player?.renderInstruction?.(instruction) ?? <p>{instruction}</p>}
      recebido={submitted ? galeria.recebido : null}
      escolher={`Escolher no ${label}`}
      parada={!permitted}
      onAbrir={() => {
        setOpen(true)
        void load()
      }}
      ferramenta={tool}
    >
      {open ? (
        <JanelaDaGaleria
          id={block.id}
          titulo={galeria.janela(label)}
          frase={
            config.maxItems === 1
              ? `Escolha um ${criacao} para enviar.`
              : `Escolha de ${config.minItems} a ${config.maxItems} ${criacao}s para enviar.`
          }
          nota={galeria.guardados}
          atualizar="Atualizar galeria"
          ferramenta={tool}
          trabalhos={items.map((item) => ({
            id: item.itemId,
            nome: item.name,
            foto: item.thumb ?? null,
            ...(item.needsPinta ? { travado: galeria.abrirNoPinta } : {}),
          }))}
          escolhidos={selected.map((entry) => entry.itemId)}
          minimo={config.minItems}
          maximo={config.maxItems}
          onEscolher={(itemId) => {
            const item = items.find((entry) => entry.itemId === itemId)
            if (item) toggle(item)
          }}
          abrindo="Abrindo a sua galeria"
          aviso={items.length === 0 ? galeria.vazio(label) : null}
          carregando={loading}
          enviando={sending}
          parada={voiceBusy}
          enviar={galeria.enviar(selected.length)}
          falha={error}
          onAtualizar={() => void load()}
          onMais={cursor ? () => void load(cursor) : null}
          mais={galeria.maisItens}
          onEnviar={() => void submit()}
          onFechar={() => {
            if (!busy.current) setOpen(false)
          }}
        >
          <Recado
            parado={sending}
            recado={{
              id: `gallery-teacher-message-${block.id}`,
              pergunta: galeria.recado,
              exemplo: '',
              texto: message,
              // O teto da coluna do recado no banco (acima disso a entrega falhava).
              maximo: 1000,
              onMudar: setMessage,
              onFalado: setMessageSpoken,
              onOcupado: setVoiceBusy,
              voz: player?.voiceInput ? { viewerId: player.viewerId, destaque: false } : null,
            }}
          />
        </JanelaDaGaleria>
      ) : null}
    </EntregaPelaGaleria>
  )
}
