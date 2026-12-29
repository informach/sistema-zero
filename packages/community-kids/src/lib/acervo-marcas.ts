import { z } from 'zod'

const PostsDoAcervo = z.object({
  items: z.array(
    z.object({
      projectId: z.string().min(1),
      threadId: z.string().uuid(),
      status: z.string(),
      wall: z.object({ slug: z.string().min(1) }),
    }),
  ),
})

/**
 * Projeto do Estúdio → endereço do post no Mural, da resposta do hub. Só o post NO AR (`visible`)
 * vira "Publicado": o que espera a moderação ou foi escondido não é mostrado como publicado.
 * Resposta torta = nenhum selo (lança, e o leitor do acervo segue sem o selo).
 */
export function acervoPublicados(
  body: unknown,
  wallUrl: (slug: string, threadId: string) => string,
): Map<string, string> {
  const parsed = PostsDoAcervo.safeParse(body)
  if (!parsed.success) throw new Error('Os posts do Mural vieram num formato desconhecido.')
  return new Map(
    parsed.data.items
      .filter((item) => item.status === 'visible')
      .map((item) => [item.projectId, wallUrl(item.wall.slug, item.threadId)]),
  )
}
