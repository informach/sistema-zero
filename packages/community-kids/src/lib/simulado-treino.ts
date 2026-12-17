import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type LearnerLibraryPage,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { faiscaTrilha } from './faisca-biblioteca'

type Buscar = (url: string, init?: RequestInit) => Promise<Response>
/** Teto de leituras: a criança tem poucas bibliotecas; isto só evita um laço sem fim. */
const PAGINAS_DE_BIBLIOTECAS = 5
const PAGINAS_DO_ACERVO = 3

async function pagina<T>(buscar: Buscar, url: string, ler: (body: unknown) => T): Promise<T> {
  const response = await buscar(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Leitura indisponível.')
  return ler(await response.json())
}

/**
 * Os jogos do Explorador Básico que a criança alcança, por aula (`aula → ficha do jogo`), para o
 * "Treinar: jogo NN" da correção do simulado. A biblioteca é a que tem SÓ jogos da trilha pública
 * do Explorador Básico (as 18 paradas, uma por aula do curso), reconhecidos pelo título, como no
 * mapa da biblioteca. Nada achado (sem a biblioteca, rede caída) = `{}`: o botão some.
 */
export async function jogosDoExploradorBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const trilha = faiscaTrilha('explorador', 'basico')
  if (!trilha) return {}
  const porTitulo = new Map(trilha.stops.map((stop) => [stop.title, stop.number]))
  const bibliotecas: { libraryId: string; title: string }[] = []
  let cursor: ActivityCatalogueCursor | null = null
  for (let n = 0; n < PAGINAS_DE_BIBLIOTECAS; n++) {
    const body: LearnerLibraryPage = await pagina(
      buscar,
      `/api/bibliotecas?${cataloguePageQuery(cursor)}`,
      (b) => LearnerLibraryPageSchema.parse((b as { libraries?: unknown }).libraries),
    )
    bibliotecas.push(...body.items)
    cursor = body.nextCursor
    if (!cursor) break
  }
  // As que dizem "Explorador" no nome primeiro: costuma bastar uma leitura.
  bibliotecas.sort(
    (a, b) => Number(/explorador/i.test(b.title)) - Number(/explorador/i.test(a.title)),
  )
  for (const biblioteca of bibliotecas) {
    const jogos: Record<number, string> = {}
    let acervo: ActivityCatalogueCursor | null = null
    let daTrilha = true
    for (let n = 0; n < PAGINAS_DO_ACERVO && daTrilha; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${biblioteca.libraryId}?${cataloguePageQuery(acervo)}`,
        (b) => ActivityCataloguePageSchema.parse(b),
      ).catch(() => null)
      if (!body?.items.length) {
        daTrilha = Object.keys(jogos).length > 0 && !!body
        break
      }
      for (const item of body.items) {
        const numero = porTitulo.get(item.title)
        if (!numero) {
          daTrilha = false
          break
        }
        jogos[numero] =
          `/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${biblioteca.libraryId}`
      }
      acervo = body.nextCursor
      if (!acervo) break
    }
    if (daTrilha && Object.keys(jogos).length) return jogos
  }
  return {}
}
