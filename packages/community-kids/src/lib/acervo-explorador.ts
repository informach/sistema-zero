import type { CreativeTool } from '@sistemazero/core/creator-tools'
import { z } from 'zod'
import { creationThumb } from './creation-thumb'
import type { HomeCreationRead } from './home-model'
import { TOOL_SIGNATURE } from './tool-signature'

/**
 * As criações das quatro ferramentas juntas (Explorador, prancha Acervo): os três índices da conta
 * (Estúdio, Pinta e Molda, cada um com o seu cursor) e as ideias do Pensa, da mais nova para a mais
 * antiga. Só metadados. O "Ver mais" pede a próxima página de cada índice que ainda tem.
 */
export const FERRAMENTAS_DO_ACERVO = [
  { id: 'estudio-completo', rota: 'studio', parametro: 'projeto' },
  { id: 'pinta', rota: 'pinta', parametro: 'desenho' },
  { id: 'molda', rota: 'molda', parametro: 'criacao' },
] as const
export type RotaDoAcervo = (typeof FERRAMENTAS_DO_ACERVO)[number]['rota']

export interface CriacaoDoAcervo {
  chave: string
  ferramenta: CreativeTool
  titulo: string
  capa: string | null
  /** `null`: a ferramenta não abre agora para a criança; o cartão aparece, sem levar a nada. */
  href: string | null
  quando: string
}

export interface AcervoDoExplorador {
  itens: CriacaoDoAcervo[]
  cursores: Partial<Record<RotaDoAcervo, string>>
  /** Alguma ferramenta não respondeu. */
  falhou: boolean
}

export const PaginaDoAcervo = z.object({
  items: z.array(
    z.union([
      z.object({
        itemId: z.string().min(1),
        name: z.string(),
        itemUpdatedAt: z.string(),
        deletedAt: z.string().nullable().optional(),
        thumb: z.string().nullable().optional(),
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
  nextCursor: z.string().nullable().optional(),
  /** O índice recomeçou (mudou por baixo): a página que veio é a primeira de novo. */
  restarted: z.boolean().optional(),
})

const doMaisNovo = (a: CriacaoDoAcervo, b: CriacaoDoAcervo) =>
  Date.parse(b.quando) - Date.parse(a.quando)

export function itensDaPagina(
  rota: RotaDoAcervo,
  pagina: z.infer<typeof PaginaDoAcervo>,
  abre: boolean,
): CriacaoDoAcervo[] {
  const ferramenta = FERRAMENTAS_DO_ACERVO.find((item) => item.rota === rota)
  if (!ferramenta) return []
  return pagina.items.flatMap((item) =>
    'name' in item && !item.deletedAt
      ? [
          {
            chave: `${rota}:${item.itemId}`,
            ferramenta: ferramenta.id,
            titulo: item.name,
            capa: creationThumb(item.thumb),
            href: abre
              ? `${TOOL_SIGNATURE[ferramenta.id].href}?${ferramenta.parametro}=${encodeURIComponent(item.itemId)}`
              : null,
            quando: item.itemUpdatedAt,
          },
        ]
      : [],
  )
}

/** Soma uma página nova, sem repetir criação e na ordem da data. */
export function somarAoAcervo(
  itens: readonly CriacaoDoAcervo[],
  novos: readonly CriacaoDoAcervo[],
  recomecou?: RotaDoAcervo,
): CriacaoDoAcervo[] {
  const base = recomecou ? itens.filter((item) => !item.chave.startsWith(`${recomecou}:`)) : itens
  return [...new Map([...base, ...novos].map((item) => [item.chave, item])).values()].sort(
    doMaisNovo,
  )
}

export async function lerAcervoDoExplorador({
  indice,
  ideias,
  abertas,
  limite = 24,
}: {
  indice: (rota: RotaDoAcervo, limite: number) => Promise<{ status: number; body: unknown }>
  /** As ideias e os planos do Pensa (o mesmo leitor da grade do Criar). */
  ideias: () => Promise<HomeCreationRead>
  abertas: ReadonlySet<CreativeTool>
  limite?: number
}): Promise<AcervoDoExplorador> {
  const [pensa, ...paginas] = await Promise.all([
    ideias().catch((): HomeCreationRead => ({ items: [], complete: false })),
    ...FERRAMENTAS_DO_ACERVO.map(async ({ id, rota }) => {
      const lida = await indice(rota, limite).catch(() => null)
      const pagina = PaginaDoAcervo.safeParse(lida?.status === 200 ? lida.body : null)
      return pagina.success
        ? {
            rota,
            itens: itensDaPagina(rota, pagina.data, abertas.has(id)),
            cursor: pagina.data.nextCursor ?? null,
          }
        : null
    }),
  ])
  const doPensa = pensa.items.map(
    (item): CriacaoDoAcervo => ({
      chave: `pensa:${item.href}:${item.updatedAt}`,
      ferramenta: 'pensa',
      titulo: item.title,
      capa: item.coverImageUrl,
      href: abertas.has('pensa') ? item.href : null,
      quando: item.updatedAt,
    }),
  )
  return {
    itens: somarAoAcervo([], [...doPensa, ...paginas.flatMap((pagina) => pagina?.itens ?? [])]),
    cursores: Object.fromEntries(
      paginas.flatMap((pagina) => (pagina?.cursor ? [[pagina.rota, pagina.cursor]] : [])),
    ),
    // O Pensa que ainda não abre para a criança não responder não é falha do acervo.
    falhou: (abertas.has('pensa') && !pensa.complete) || paginas.some((pagina) => pagina === null),
  }
}

/** "14 guardadas": com mais páginas por ler, diz que passa disso; sem a leitura, não inventa. */
export function fraseDoAcervo(acervo: AcervoDoExplorador): string {
  const total = acervo.itens.length
  if (acervo.falhou) return 'Tudo o que você fez'
  if (Object.keys(acervo.cursores).length) return `Mais de ${total} guardadas`
  if (!total) return 'Nenhuma ainda'
  return total === 1 ? '1 guardada' : `${total} guardadas`
}
