import 'server-only'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { ExportacoesListaSchema } from '@sistemazero/core/creations/exportacoes'
import { wallUrl } from '@sistemazero/member-shell/lib/kids-walls'
import { acervoPublicados } from '@/lib/acervo-marcas'
import type { AcervoMarcas } from '@/lib/home-data-read'
import { shell } from './shell-context'

const options = { timeoutMs: 1500 }

/**
 * Os selos do Meu acervo do Construtor, cada um numa leitura só:
 * - "Publicado": o hub diz quais projetos do Estúdio livre da criança têm post no Mural
 *   (`/hub/internal/showcase-sources`, JWT + prova do BFF, sem gravar nada);
 * - "Imagem": o Members diz quais desenhos do Pinta ela baixou (`/members/creation-exports`).
 */
export const acervoMarcas: AcervoMarcas = {
  async publicados(projectIds) {
    const result = await shell.gateway.gatewayFetchDualReadonly('/hub/internal/showcase-sources', {
      ...options,
      method: 'POST',
      body: { spaceSlug: CREATOR_SHOWCASE_SLUGS.kids, projectIds: projectIds.slice(0, 50) },
    })
    return acervoPublicados(result.status === 200 ? result.body : null, wallUrl)
  },
  async imagens() {
    const result = await shell.gateway.gatewayFetchReadonly('/members/creation-exports', {
      ...options,
      query: { ferramenta: 'pinta' },
    })
    const parsed = ExportacoesListaSchema.safeParse(result.status === 200 ? result.body : null)
    if (!parsed.success) throw new Error('As imagens baixadas vieram num formato desconhecido.')
    return new Map(
      parsed.data.items.map((item) => [
        item.itemId,
        { formato: item.formato, exportadoEm: item.exportadoEm },
      ]),
    )
  },
}
