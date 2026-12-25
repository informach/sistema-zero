'use client'

import { useEffect } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { HubCommentView, HubMyThreadView, HubThreadView } from '@/lib/types'
import { type ConversaNova, ExploradorClube, type MensagemNova } from '../explorador/convivio-clube'
import { KidsBand } from '../kids-band'
import type { KidsSpaceContentProps } from '../kids-space-content'
import { Mural } from '../mural/mural'
import { postingError } from '../space-posting-error'
import type { ConvivioComum, ConvivioDoMural } from './tipos'

/** Os pedidos do endereço já atendidos: uma tela remontada (tentar de novo) não reabre a mesma. */
const atendidos = new WeakSet<object>()

/**
 * O Mural da Faísca e do Explorador, e o Clube do Explorador, sobre o MESMO estado do espaço das outras
 * faixas (`KidsSpaceViewClient`): aqui moram só o que o endereço pede para abrir e os envios que já
 * vêm prontos da tela (uma frase, uma fala, um jogo).
 */
export function EspacoDaCrianca({
  conteudo,
  convivio,
  onRecarregar,
  onRecarregarRespostas,
}: {
  conteudo: KidsSpaceContentProps
  convivio: ConvivioComum | ConvivioDoMural
  /** Busca de novo as publicações do canal aberto. */
  onRecarregar: () => void
  /** Busca de novo as respostas de uma publicação. */
  onRecarregarRespostas: (threadId: string) => Promise<void>
}) {
  const { context, navigation, discussion, feed } = conteudo

  /** "Ver no Mural": abre a publicação de um jogo da criança, mesmo fora da primeira página. */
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
      // Sem a lista dos jogos dela, a criança fica no Mural, que já está na tela.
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

  async function responder({ texto, playId }: MensagemNova): Promise<string | null> {
    const { thread } = discussion
    if (!thread) return 'Esta conversa não está mais aberta.'
    try {
      await apiSend<HubCommentView>(
        `/api/hub/threads/${encodeURIComponent(thread.id)}/comments`,
        'POST',
        { body: texto, attachmentIds: [], ...(playId ? { playId } : {}) },
      )
    } catch (err) {
      return postingError(err as ApiError)
    }
    await onRecarregarRespostas(thread.id)
    return null
  }

  async function comecar({ canal, titulo, texto, playId }: ConversaNova): Promise<string | null> {
    try {
      await apiSend<HubThreadView>(
        `/api/hub/channels/${encodeURIComponent(canal.id)}/threads`,
        'POST',
        { title: titulo, body: texto, playId, attachmentIds: [] },
      )
    } catch (err) {
      return postingError(err as ApiError)
    }
    if (canal.id === navigation.channel?.id) onRecarregar()
    else navigation.onSelectChannel(canal)
    return null
  }

  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      {'pedidos' in convivio ? (
        <Mural
          conteudo={conteudo}
          convivio={convivio}
          onRecarregar={onRecarregar}
          onAbrirJogo={(playId) => void abrirJogo(playId)}
        />
      ) : (
        <ExploradorClube
          conteudo={conteudo}
          voz={convivio.voz}
          onResponder={responder}
          onComecar={comecar}
        />
      )}
    </KidsBand>
  )
}
