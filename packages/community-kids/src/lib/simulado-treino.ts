import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type LearnerLibraryPage,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  type FaixaComTreino,
  JOGOS_DE_MATEMATICA,
  type NivelDeMatematica,
} from '@sistemazero/core/activity-games/jogos-de-matematica'
import {
  cataloguePageQuery,
  libraryItemsPageQuery,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { chaveDoJogo } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/treino-computacao'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { PROVAS_DO_REALIZADOR, type ProvaDoRealizador } from '@/components/kids/realizador/provas'
import { faiscaTrilha } from './faisca-biblioteca'

type Buscar = (url: string, init?: RequestInit) => Promise<Response>
/** Teto de leituras: a criança tem poucas bibliotecas; isto só evita um laço sem fim. */
const PAGINAS_DE_BIBLIOTECAS = 5
const PAGINAS_DO_ACERVO = 2

async function pagina<T>(buscar: Buscar, url: string, ler: (body: unknown) => T): Promise<T> {
  const response = await buscar(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Leitura indisponível.')
  return ler(await response.json())
}

/**
 * Os jogos de Matemática do Explorador que a criança alcança nos níveis pedidos, para o "Treinar: jogo
 * NN" da correção. Aqui cada jogo é uma atividade com ficha própria: a biblioteca de um nível é a que
 * tem SÓ jogos da trilha dele, reconhecidos pelo título, como no mapa. A posição é a de `chaveDoJogo`;
 * os do Básico têm também o número sozinho, para a prova antiga, que não traz o destino. Nível que a
 * criança não alcança fica de fora: o botão some.
 */
async function jogosDoExplorador(
  niveis: readonly NivelDeMatematica[],
  buscar: Buscar,
): Promise<Readonly<Record<number, string>>> {
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  const achados = await Promise.all(
    [...new Set(niveis)].map(async (nivel) => {
      const pontos = (b: BibliotecaDaCrianca) =>
        Number(/explorador/i.test(identidade(b))) * 2 +
        Number(NOME_DO_NIVEL[nivel].test(identidade(b)))
      const jogos = await jogosDaTrilha(
        nivel,
        [...bibliotecas].sort((a, b) => pontos(b) - pontos(a)),
        buscar,
      )
      return Object.entries(jogos).flatMap(([numero, endereco]) => {
        const n = Number(numero)
        const doNivel = [chaveDoJogo(nivel, n), endereco] as const
        return nivel === 'basico' ? [[n, endereco] as const, doNivel] : [doNivel]
      })
    }),
  )
  return Object.fromEntries(achados.flat())
}

/** `jogo → ficha`, da primeira biblioteca que só tem jogos da trilha do nível; nenhuma = `{}`. */
async function jogosDaTrilha(
  nivel: NivelDeMatematica,
  bibliotecas: readonly { libraryId: string }[],
  buscar: Buscar,
): Promise<Readonly<Record<number, string>>> {
  const trilha = faiscaTrilha('explorador', nivel)
  if (!trilha) return {}
  const porTitulo = new Map(trilha.stops.map((stop) => [stop.title, stop.number]))
  for (const biblioteca of bibliotecas) {
    const jogos: Record<number, string> = {}
    let acervo: ActivityCatalogueCursor | null = null
    let daTrilha = true
    for (let n = 0; n < PAGINAS_DO_ACERVO && daTrilha; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${biblioteca.libraryId}?${libraryItemsPageQuery(acervo)}`,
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

type BibliotecaDaCrianca = Readonly<{ libraryId: string; slug?: string; title: string }>
/**
 * O que identifica a biblioteca para o código: o endereço fixo (`matematica-construtor-basico`). O
 * nome é da criança ("Oficina dos Quebra-Cabeças") e pode mudar no Admin.
 */
const identidade = ({ slug, title }: BibliotecaDaCrianca) => `${slug ?? ''} ${title}`

async function bibliotecasDaCrianca(buscar: Buscar) {
  const bibliotecas: BibliotecaDaCrianca[] = []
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
  return bibliotecas
}

type ItemDoAcervo = Readonly<{ activityId: string; title: string }>
type AcervoDoMapa = Readonly<{
  ehItem: (item: ItemDoAcervo) => boolean
  ehAcervo: (itens: readonly ItemDoAcervo[]) => boolean
  /** Quantos jogos este acervo tem; sem isto, todos os da faixa. */
  quantosJogos?: (itens: readonly ItemDoAcervo[]) => number
}>
type Catalogo = readonly { id: string }[]

/** O maior acervo de um nível tem 287 atividades (3 páginas de 100); folga para mudanças. */
const PAGINAS_DE_MATEMATICA = 5

/** O acervo que o mapa reconhece: todas as atividades do catálogo, pela identidade. */
function acervoDoCatalogo(catalogo: Catalogo): AcervoDoMapa {
  const indice = new Set(catalogo.map((item) => item.id))
  const ehItem = (item: ItemDoAcervo) => indice.has(item.activityId)
  return {
    ehItem,
    ehAcervo: (itens) =>
      itens.length === indice.size &&
      new Set(itens.map((item) => item.activityId)).size === indice.size &&
      itens.every(ehItem),
  }
}

/**
 * O acervo do Construtor: as atividades do quadro e, quando já foram publicadas, as dos 14 jogos do
 * conteúdo do ano. Sem elas, o "Treinar" oferece só os 25 do quadro.
 */
async function acervoDoConstrutor(
  nivel: NivelDeMatematica,
  quadro: AcervoDoMapa,
): Promise<AcervoDoMapa> {
  const { ehJogoDoAno, jogosDoAno, PRIMEIRO_JOGO_DO_ANO, semOsJogosDoAno } = await import(
    '@/components/kids/construtor/matematica/jogos-do-ano'
  )
  return {
    ehItem: (item) => quadro.ehItem(item) || ehJogoDoAno(nivel, item),
    ehAcervo: (itens) => {
      const doQuadro = semOsJogosDoAno(nivel, itens)
      return !!doQuadro && quadro.ehAcervo(doQuadro)
    },
    quantosJogos: (itens) => PRIMEIRO_JOGO_DO_ANO - 1 + jogosDoAno(nivel, itens).length,
  }
}

/** As faixas cujo nível é um mapa só (`?jogo=NN`); no Explorador cada jogo tem a sua ficha. */
type FaixaComCatalogo = Exclude<FaixaComTreino, 'explorador'>

/** Os catálogos dos mapas de Matemática (os de `niveis.ts`), carregados só quando a prova pede. */
const CATALOGOS: Readonly<
  Record<FaixaComCatalogo, Readonly<Record<NivelDeMatematica, () => Promise<AcervoDoMapa>>>>
> = {
  construtor: {
    basico: async () => {
      const { isConstructorBasicItem, isConstructorBasicLibrary } = await import(
        '@/components/kids/construtor/matematica/catalogo-basico'
      )
      return acervoDoConstrutor('basico', {
        ehItem: isConstructorBasicItem,
        ehAcervo: isConstructorBasicLibrary,
      })
    },
    intermediario: async () =>
      acervoDoConstrutor(
        'intermediario',
        acervoDoCatalogo(
          (await import('@/components/kids/construtor/matematica/intermediario.json')).default,
        ),
      ),
    avancado: async () =>
      acervoDoConstrutor(
        'avancado',
        acervoDoCatalogo(
          (await import('@/components/kids/construtor/matematica/avancado.json')).default,
        ),
      ),
  },
  inventor: {
    basico: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/inventor.json')).default,
      ),
    intermediario: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/inventor-intermediario.json'))
          .default,
      ),
    avancado: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/inventor-avancado.json')).default,
      ),
  },
  arquiteto: {
    basico: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/arquiteto-basico.json')).default,
      ),
    intermediario: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/arquiteto-intermediario.json'))
          .default,
      ),
    avancado: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/arquiteto-avancado.json')).default,
      ),
  },
  visionario: {
    basico: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/visionario-basico.json')).default,
      ),
    intermediario: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/visionario-intermediario.json'))
          .default,
      ),
    avancado: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/visionario-avancado.json')).default,
      ),
  },
  realizador: {
    basico: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/realizador-basico.json')).default,
      ),
    intermediario: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/realizador-intermediario.json'))
          .default,
      ),
    avancado: async () =>
      acervoDoCatalogo(
        (await import('@/components/kids/construtor/matematica/realizador-avancado.json')).default,
      ),
  },
}

const NOME_DA_FAIXA: Readonly<Record<FaixaComCatalogo, RegExp>> = {
  construtor: /construtor/i,
  inventor: /inventor/i,
  arquiteto: /arquiteto/i,
  visionario: /vision[aá]rio/i,
  realizador: /realizador/i,
}
const NOME_DO_NIVEL: Readonly<Record<NivelDeMatematica, RegExp>> = {
  basico: /b[aá]sico/i,
  intermediario: /intermedi[aá]rio/i,
  avancado: /avan[cç]ado/i,
}

/**
 * Os jogos de Matemática que a pessoa alcança nos níveis pedidos (os que a correção usa), para o
 * "Treinar: jogo NN" do Explorador ao Realizador. A posição é a do jogo escrito na questão
 * (`chaveDoJogo`: nível e número); os do Básico têm também o número sozinho, que a prova sem destino
 * acha pela aula. Cada nível é uma biblioteca, reconhecida como no mapa (o acervo inteiro), e o
 * endereço é o dela com `?jogo=NN` (no Explorador, o da ficha do jogo). Nível que a pessoa não
 * alcança fica de fora: o botão some.
 */
export async function jogosDeMatematica(
  faixa: FaixaComTreino,
  niveis: readonly NivelDeMatematica[] = ['basico'],
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  if (faixa === 'explorador') return jogosDoExplorador(niveis, buscar)
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  const achados = await Promise.all(
    [...new Set(niveis)].map(async (nivel) => {
      const acervo = await CATALOGOS[faixa][nivel]()
      // As que dizem o nome da faixa e o do nível primeiro: costuma bastar uma biblioteca.
      const pontos = (b: BibliotecaDaCrianca) =>
        Number(NOME_DA_FAIXA[faixa].test(identidade(b))) * 2 +
        Number(NOME_DO_NIVEL[nivel].test(identidade(b)))
      const biblioteca = await bibliotecaDoMapa(
        buscar,
        [...bibliotecas].sort((a, b) => pontos(b) - pontos(a)),
        { ...acervo, paginas: PAGINAS_DE_MATEMATICA },
      )
      if (!biblioteca) return []
      const titulos = JOGOS_DE_MATEMATICA[faixa][nivel]
      const total = acervo.quantosJogos?.(biblioteca.itens) ?? titulos.length
      return titulos.slice(0, total).flatMap((_, i) => {
        const endereco = `/bibliotecas/${biblioteca.libraryId}?jogo=${i + 1}`
        const doNivel = [chaveDoJogo(nivel, i + 1), endereco] as const
        return nivel === 'basico' ? [[i + 1, endereco] as const, doNivel] : [doNivel]
      })
    }),
  )
  return Object.fromEntries(achados.flat())
}

/** Educação financeira tem de 44 a 48 missões por nível (1 página de 100); folga para mudanças. */
const PAGINAS_DE_FINANCAS = 2
/** O nome da faixa na biblioteca e a edição do Básico que o mapa reconhece. */
const FINANCAS = {
  explorador: { nome: /explorador/i, edicao: null },
  construtor: { nome: /construtor/i, edicao: 'basico' },
  inventor: { nome: /inventor/i, edicao: 'inventor' },
  arquiteto: { nome: /arquiteto/i, edicao: 'arquiteto' },
  visionario: { nome: /vision[aá]rio/i, edicao: 'visionario' },
  realizador: { nome: /realizador/i, edicao: 'realizador' },
} as const

/**
 * As missões do Básico de Educação financeira que a criança alcança, por MISSÃO (`jogo → mapa aberto
 * na missão`), para o "Treinar" do simulado final da faixa. O reconhecimento é o dos próprios mapas:
 * a Vila das Moedas no Explorador e o `financeLibrary` do Construtor em diante. Nada achado = `{}`.
 */
export async function missoesDeFinancas(
  faixa: keyof typeof FINANCAS,
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const { nome, edicao } = FINANCAS[faixa]
  if (edicao === null) {
    const { vilaTier } = await import('@/components/kids/explorador/vila-progress')
    return jogosDoBasicoPorJogo(buscar, {
      nome,
      paginas: PAGINAS_DE_FINANCAS,
      jogos: 44,
      ehItem: (item) => vilaTier([item]) === 'basico',
      ehAcervo: (itens) => itens.length === 44 && vilaTier(itens) === 'basico',
    })
  }
  const { financeLibrary, financeSize } = await import(
    '@/components/kids/construtor/financeira-progress'
  )
  const jogos = financeSize(edicao)
  return jogosDoBasicoPorJogo(buscar, {
    nome,
    paginas: PAGINAS_DE_FINANCAS,
    jogos,
    ehItem: (item) => financeLibrary([item]) === edicao,
    ehAcervo: (itens) => itens.length === jogos && financeLibrary(itens) === edicao,
  })
}

/** Os três níveis de Computação de uma faixa. */
const NIVEIS_DE_COMPUTACAO = ['basico', 'intermediario', 'avancado'] as const

/**
 * Os jogos de Computação que a pessoa alcança nos três níveis da faixa, pela chave do jogo
 * (`chaveDoJogo`: nível e lugar no mapa), para o "Treinar" do simulado final de Computação. Cada
 * nível é uma biblioteca, reconhecida como no mapa: pelo conjunto de títulos dos jogos. O endereço é
 * o da biblioteca com `?jogo=N`. Nível que a pessoa não alcança fica de fora e o botão some.
 */
export async function jogosDeComputacao(
  faixa: 'explorador' | 'construtor' | 'inventor' | 'arquiteto' | 'visionario' | 'realizador',
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const { mapaDeComputacao } = await import('@/components/kids/computacao/catalogo')
  const bibliotecas = (await bibliotecasDaCrianca(buscar)).filter((b) =>
    /computa[cç][aã]o/i.test(identidade(b)),
  )
  const nome = faixa === 'visionario' ? /vision[aá]rio/i : new RegExp(faixa, 'i')
  bibliotecas.sort((a, b) => Number(nome.test(identidade(b))) - Number(nome.test(identidade(a))))
  const jogos: Record<number, string> = {}
  const faltam = new Set<string>(NIVEIS_DE_COMPUTACAO.map((nivel) => `${faixa}-${nivel}`))
  for (const biblioteca of bibliotecas) {
    if (!faltam.size) break
    // Um nível tem no máximo 10 jogos: cabe na primeira página.
    const body = await pagina(
      buscar,
      `/api/bibliotecas/acervo/${biblioteca.libraryId}?${libraryItemsPageQuery(null)}`,
      (b) => ActivityCataloguePageSchema.parse(b),
    ).catch(() => null)
    const mapa = body && !body.nextCursor ? mapaDeComputacao(body.items) : null
    if (!body || !mapa || !faltam.delete(mapa)) continue
    const nivel = NIVEIS_DE_COMPUTACAO.find((n) => mapa === `${faixa}-${n}`)
    if (!nivel) continue
    for (let n = 1; n <= body.items.length; n++)
      jogos[chaveDoJogo(nivel, n)] = `/bibliotecas/${biblioteca.libraryId}?jogo=${n}`
  }
  return jogos
}

/**
 * A ficha de uma prova do Realizador (`/bibliotecas/atividade/<id>?revisao=…&biblioteca=…`): a
 * biblioteca da prova no catálogo da pessoa (pelo mapa único `PROVAS_DO_REALIZADOR`) e a atividade
 * dela (cada prova é uma biblioteca de uma atividade). Sem a biblioteca, ou com a rede caída: null.
 */
export async function fichaDaProvaDoRealizador(
  prova: ProvaDoRealizador,
  buscar: Buscar = sessionFetch,
): Promise<string | null> {
  const { slug, titulo } = PROVAS_DO_REALIZADOR[prova]
  const bibliotecas = await bibliotecasDaCrianca(buscar).catch(() => [])
  const biblioteca = bibliotecas.find((b) => (b.slug ? b.slug === slug : b.title === titulo))
  if (!biblioteca) return null
  const body = await pagina(
    buscar,
    `/api/bibliotecas/acervo/${biblioteca.libraryId}?${libraryItemsPageQuery(null)}`,
    (b) => ActivityCataloguePageSchema.parse(b),
  ).catch(() => null)
  const atividade = body?.items[0]
  return atividade
    ? `/bibliotecas/atividade/${atividade.activityId}?revisao=${atividade.revisionId}&biblioteca=${biblioteca.libraryId}`
    : null
}

/**
 * As missões do Básico da faixa (as bibliotecas que têm o nome da faixa primeiro) →
 * `missão → /bibliotecas/<id>?jogo=NN`.
 */
async function jogosDoBasicoPorJogo(
  buscar: Buscar,
  faixa: AcervoDoMapa & Readonly<{ nome: RegExp; paginas: number; jogos: number }>,
): Promise<Readonly<Record<number, string>>> {
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  // As que dizem o nome da faixa primeiro: costuma bastar uma biblioteca.
  bibliotecas.sort(
    (a, b) => Number(faixa.nome.test(identidade(b))) - Number(faixa.nome.test(identidade(a))),
  )
  const biblioteca = await bibliotecaDoMapa(buscar, bibliotecas, faixa)
  if (!biblioteca) return {}
  return Object.fromEntries(
    Array.from({ length: faixa.jogos }, (_, i) => [
      i + 1,
      `/bibliotecas/${biblioteca.libraryId}?jogo=${i + 1}`,
    ]),
  )
}

/**
 * A biblioteca cujo acervo inteiro é o do mapa; desiste de cada uma na primeira página com item de
 * fora. Nenhuma = null.
 */
async function bibliotecaDoMapa(
  buscar: Buscar,
  bibliotecas: readonly { libraryId: string }[],
  mapa: AcervoDoMapa & Readonly<{ paginas: number }>,
): Promise<{ libraryId: string; itens: readonly ItemDoAcervo[] } | null> {
  for (const { libraryId } of bibliotecas) {
    const itens: ActivityCataloguePage['items'] = []
    let acervo: ActivityCatalogueCursor | null = null
    let completo = false
    for (let n = 0; n < mapa.paginas; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${libraryId}?${libraryItemsPageQuery(acervo)}`,
        (b) => ActivityCataloguePageSchema.parse(b),
      ).catch(() => null)
      if (!body) break
      itens.push(...body.items)
      acervo = body.nextCursor
      if (!acervo) {
        completo = true
        break
      }
      // Já não é o acervo do mapa: nem lê o resto.
      if (!body.items.every(mapa.ehItem)) break
    }
    if (completo && mapa.ehAcervo(itens)) return { libraryId, itens }
  }
  return null
}
