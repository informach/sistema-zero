import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import { conviteDoJogo } from '@sistemazero/core/mural/triagem'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { dataUrlBase64ToBlob } from '@sistemazero/member-shell/lib/data-url'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { showcaseErrorMessage } from '@sistemazero/member-shell/lib/showcase-failure'

/** O jogo que a criança mandou para o Mural. */
export interface JogoNoAr {
  titulo: string
  capa: string | null
  /** Só existe com o jogo no ar; `null` enquanto a equipe confere. */
  playUrl: string | null
  playId: string | null
}

/** O resumo do post (o hub pede um). O Explorador não escreve: a frase é a mesma para todos. */
export const DESCRICAO_DO_JOGO = 'Um jogo para você jogar.'

const FALHA = 'Não deu para pôr o jogo no Mural agora. Tente de novo.'

/** O id público do jogo a partir do endereço de jogar. */
export function playIdDoEndereco(playUrl: string): string | null {
  const id = /\/jogar\/([0-9a-f-]{36})(?:[/?#]|$)/i.exec(playUrl)?.[1]
  return id ?? null
}

/**
 * "Pôr no Mural" do Explorador (24/12/2026): o jogo que o adulto liberou sai da conta da criança
 * (o projeto guardado) e entra no Mural sem passar pelo Estúdio. É a MESMA rota de publicar do
 * Estúdio: quem confere o sim do adulto é o servidor, e este pedido não decide nada.
 */
export async function publicarPedido({
  pedido,
  viewerId,
  fonte,
  chave,
}: {
  pedido: Jogo
  viewerId: string
  fonte: CreationSource
  /** A mesma em cada nova tentativa do mesmo pedido: o servidor não cria dois jogos. */
  chave: string
}): Promise<JogoNoAr> {
  const form = await prepararPedido(pedido, viewerId, fonte, chave)
  let resposta: Response
  try {
    resposta = await fetch('/api/studio/publish-standalone', { method: 'POST', body: form })
  } catch {
    throw new Error(FALHA)
  }
  const corpo = (await resposta.json().catch(() => null)) as {
    playUrl?: string
    awaitingModeration?: boolean
    publicationId?: string
  } | null
  if (!resposta.ok && corpo && 'error' in corpo) {
    const code = (corpo.error as { code?: string } | null)?.code
    if (code === 'MURAL_AJUSTAR_JOGO')
      throw new Error(
        'Seu jogo ficou guardado. Por enquanto o Mural aceita modelos conferidos, sem gravações ou textos pessoais.',
      )
    if (code === 'SOCIAL_PUBLICATION_REFUSED')
      throw new Error('Sua família pode liberar o Mural em Permissões. Seu jogo continua guardado.')
  }
  if (!resposta.ok) throw new Error(showcaseErrorMessage(corpo, FALHA))
  // A família liberou e a equipe ainda olha: o endereço de jogar só nasce depois disso.
  if (corpo?.awaitingModeration === true)
    return {
      titulo: pedido.titulo,
      capa: pedido.capa,
      playUrl: null,
      playId: corpo.publicationId ?? null,
    }
  if (!corpo?.playUrl) throw new Error(FALHA)
  return {
    titulo: pedido.titulo,
    capa: pedido.capa,
    playUrl: corpo.playUrl,
    playId: playIdDoEndereco(corpo.playUrl),
  }
}

type Jogo = Pick<PedidoMural, 'projetoId' | 'titulo' | 'capa'>
async function prepararPedido(
  pedido: Jogo,
  viewerId: string,
  fonte: CreationSource,
  chave: string,
) {
  const [{ createStudioCloudTransport }, { resolveStudioCloudDocument }] = await Promise.all([
    import('@sistemazero/member-shell/lib/studio-cloud-transport'),
    import('@sistemazero/member-shell/lib/studio-cloud'),
  ])
  const nuvem = createStudioCloudTransport({ viewerId, source: fonte })
  let projeto: unknown
  try {
    const guardado = await nuvem.download(pedido.projetoId)
    if (!guardado) throw new Error('Este jogo não está mais guardado na sua conta.')
    projeto = await resolveStudioCloudDocument(guardado, [])
  } catch (causa) {
    throw causa instanceof Error && causa.message.startsWith('Este jogo') ? causa : new Error(FALHA)
  } finally {
    nuvem.dispose()
  }
  const form = new FormData()
  form.set('title', pedido.titulo)
  const piloto =
    typeof location !== 'undefined' && location.hostname === 'community-kids-staging.up.railway.app'
  form.set('description', piloto ? conviteDoJogo : DESCRICAO_DO_JOGO)
  if (piloto) form.set('fromGallery', '1')
  form.set('clientIdempotencyKey', chave)
  form.set(
    'project',
    new File([JSON.stringify(projeto)], 'project.json', { type: 'application/json' }),
  )
  if (pedido.capa && !piloto) {
    const blob = dataUrlBase64ToBlob(pedido.capa)
    form.set('cover', new File([blob], 'cover', { type: blob.type || 'image/png' }))
  }
  return form
}
