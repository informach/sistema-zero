'use client'

import { useEffect } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { HubCommentView, HubMyThreadView, HubThreadView } from '@/lib/types'
import { Clube } from '../clube/clube'
import { KidsBand } from '../kids-band'
import { Mural } from '../mural/mural'
import { postingError } from '../space-posting-error'
import type {
  ConversaNova,
  ConvivioComum,
  ConvivioDoMural,
  Enviado,
  EstadoDoEspaco,
  MensagemNova,
} from './tipos'

/** Os pedidos do endereço já atendidos: uma tela remontada (tentar de novo) não reabre a mesma. */
const atendidos = new WeakSet<object>()

/**
 * O Mural e o Clube, nas sete faixas, sobre o estado do `KidsSpaceViewClient`: aqui moram o que o
 * endereço pede para abrir e os envios, que já vêm prontos da tela.
 */
export function Espaco({
  estado,
  convivio,
  onRecarregarRespostas,
}: {
  estado: EstadoDoEspaco
  convivio: ConvivioComum | ConvivioDoMural
  /** Busca de novo as respostas de uma publicação. */
  onRecarregarRespostas: (threadId: string) => Promise<void>
}) {
  const { context, navigation, discussion, feed } = estado

  /** "Ver no Mural": abre a publicação de um jogo de quem lê, mesmo fora da primeira página. */
  async function abrirJogo(playId: string) {
    const daLista = [...feed.threads, ...feed.challengeThreads].find(
      (item) => item.playId === playId,
    )
    if (daLista) {
      feed.onOpenThread(daLista)
      return
    }
    try {
      const meus = await apiGet<{ items: HubMyThreadView[] }>('/api/hub/my-threads')
      const meu = meus.items.find((item) => item.playId === playId)
      if (meu) context.onOpenThreadById(meu.id)
    } catch {
      // Sem a lista dos jogos, a pessoa fica no Mural, que já está na tela.
    }
  }

  // O que o endereço pede (`?jogo=` e `?thread=`), uma vez por visita e depois da primeira lista: ele
  // volta a ser o da página, para "Voltar" e recarregar não reabrirem a mesma publicação.
  const { abrir } = convivio
  const lendo = feed.state === 'loading'
  // biome-ignore lint/correctness/useExhaustiveDependencies: as funções são refeitas a cada render; quem manda é o pedido do endereço.
  useEffect(() => {
    if (lendo || (!abrir.thread && !abrir.jogo) || atendidos.has(abrir)) return
    atendidos.add(abrir)
    window.history.replaceState(window.history.state, '', window.location.pathname)
    if (abrir.thread) context.onOpenThreadById(abrir.thread)
    else if (abrir.jogo) void abrirJogo(abrir.jogo)
  }, [abrir, lendo])

  async function responder({ texto, playId, anexos = [] }: MensagemNova): Promise<Enviado> {
    const { thread } = discussion
    if (!thread) return { erro: 'Esta conversa não está mais aberta.' }
    let resposta: HubCommentView
    try {
      resposta = await apiSend<HubCommentView>(
        `/api/hub/threads/${encodeURIComponent(thread.id)}/comments`,
        'POST',
        { body: texto, attachmentIds: anexos, ...(playId ? { playId } : {}) },
      )
    } catch (err) {
      return { erro: postingError(err as ApiError) }
    }
    await onRecarregarRespostas(thread.id)
    return { erro: null, conferindo: resposta.pending === true }
  }

  async function comecar(conversa: ConversaNova): Promise<Enviado> {
    const { canal, titulo, texto, playId = null, anexos = [], faixa } = conversa
    let nova: HubThreadView
    try {
      nova = await apiSend<HubThreadView>(
        `/api/hub/channels/${encodeURIComponent(canal.id)}/threads`,
        'POST',
        {
          title: titulo,
          body: texto,
          playId,
          attachmentIds: anexos,
          ...(faixa ? { targetAgeBand: faixa } : {}),
        },
      )
    } catch (err) {
      return { erro: postingError(err as ApiError) }
    }
    if (canal.id === navigation.channel?.id) feed.onRetry()
    else navigation.onSelectChannel(canal)
    return { erro: null, conferindo: nova.pending === true }
  }

  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      {'pedidos' in convivio ? (
        <Mural
          estado={estado}
          convivio={convivio}
          onAbrirJogo={(playId) => void abrirJogo(playId)}
          onResponder={responder}
          onComecar={comecar}
        />
      ) : (
        <Clube estado={estado} voz={convivio.voz} onResponder={responder} onComecar={comecar} />
      )}
    </KidsBand>
  )
}
