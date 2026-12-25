import {
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type LearnerLibraryPage,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { PROVAS_DO_REALIZADOR, type ProvaDoRealizador } from '@/components/kids/realizador/provas'
import { faiscaTrilha } from './faisca-biblioteca'

type Buscar = (url: string, init?: RequestInit) => Promise<Response>
/** Teto de leituras: a criança tem poucas bibliotecas; isto só evita um laço sem fim. */
const PAGINAS_DE_BIBLIOTECAS = 5
const PAGINAS_DO_ACERVO = 3

/** O acervo do Básico do Construtor tem 120 atividades (6 páginas de 20); folga para mudanças. */
const PAGINAS_DO_CONSTRUTOR = 10
/** Os 25 jogos do mapa do Básico do Construtor (jogo NN = aula NN do curso). */
const JOGOS_DO_CONSTRUTOR = 25

async function pagina<T>(buscar: Buscar, url: string, ler: (body: unknown) => T): Promise<T> {
  const response = await buscar(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Leitura indisponível.')
  return ler(await response.json())
}

/**
 * Os jogos do Explorador Básico que a criança alcança, por aula (`aula → ficha do jogo`), para o
 * "Treinar: jogo NN" da correção do simulado. A biblioteca é a que tem SÓ jogos da trilha pública
 * do Explorador Básico (as 32 paradas, uma por aula do curso), reconhecidos pelo título, como no
 * mapa da biblioteca. Nada achado (sem a biblioteca, rede caída) = `{}`: o botão some.
 */
export async function jogosDoExploradorBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const trilha = faiscaTrilha('explorador', 'basico')
  if (!trilha) return {}
  const porTitulo = new Map(trilha.stops.map((stop) => [stop.title, stop.number]))
  const bibliotecas = await bibliotecasDaCrianca(buscar)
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

async function bibliotecasDaCrianca(buscar: Buscar) {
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
  return bibliotecas
}

/**
 * Os jogos do Básico do Construtor que a criança alcança, por aula (`aula → mapa aberto no jogo`),
 * para o "Treinar: jogo NN" da correção do simulado do Construtor. A biblioteca é a que o mapa do
 * Construtor reconhece como o Básico (`isConstructorBasicLibrary`:
 * o acervo inteiro com os títulos das atividades do Básico), e o endereço é o da biblioteca com
 * `?jogo=NN`, que o mapa repassa ao documento do iframe para abrir direto nesse jogo. Nada achado
 * (sem a biblioteca, rede caída) = `{}`: o botão some.
 */
export async function jogosDoConstrutorBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  // A correção precisa só do catálogo do Básico, carregado sob demanda.
  const { isConstructorBasicTitle, isConstructorBasicLibrary } = await import(
    '@/components/kids/construtor/matematica/catalogo-basico'
  )
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  // As que dizem "Construtor" no nome primeiro: costuma bastar uma biblioteca.
  bibliotecas.sort(
    (a, b) => Number(/construtor/i.test(b.title)) - Number(/construtor/i.test(a.title)),
  )
  for (const biblioteca of bibliotecas) {
    const itens: ActivityCataloguePage['items'] = []
    let acervo: ActivityCatalogueCursor | null = null
    let completo = false
    for (let n = 0; n < PAGINAS_DO_CONSTRUTOR; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${biblioteca.libraryId}?${cataloguePageQuery(acervo)}`,
        (b) => ActivityCataloguePageSchema.parse(b),
      ).catch(() => null)
      if (!body) break
      itens.push(...body.items)
      acervo = body.nextCursor
      if (!acervo) {
        completo = true
        break
      }
      // Já não é o acervo do Básico: nem lê o resto.
      if (!body.items.every((item) => isConstructorBasicTitle(item.title))) break
    }
    if (completo && isConstructorBasicLibrary(itens))
      return Object.fromEntries(
        Array.from({ length: JOGOS_DO_CONSTRUTOR }, (_, i) => [
          i + 1,
          `/bibliotecas/${biblioteca.libraryId}?jogo=${i + 1}`,
        ]),
      )
  }
  return {}
}

/** O acervo do Básico do Inventor tem 163 atividades (9 páginas de 20); folga para mudanças. */
const PAGINAS_DO_INVENTOR = 12
/** Os 25 jogos do mapa do Básico do Inventor. */
const JOGOS_DO_INVENTOR = 25

/**
 * Os jogos do Básico do Inventor que a criança alcança, por JOGO (`jogo → mapa aberto no jogo`),
 * para o "Treinar: jogo NN" da correção do simulado do Inventor (a casca leva a aula da questão ao
 * jogo pela tabela `JOGO_DA_AULA_DO_INVENTOR`). A biblioteca é a que o mapa reconhece como o
 * Básico do Inventor (o nível `inventor`: o acervo inteiro com os ids e os títulos do catálogo
 * `inventor.json`), e o endereço é o da biblioteca com `?jogo=NN`. Nada achado (sem a biblioteca,
 * rede caída) = `{}`: o botão some.
 */
export async function jogosDoInventorBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  // Só o reconhecimento do acervo, carregado sob demanda.
  const { isInventorBasicItem, isInventorBasicLibrary } = await import(
    '@/components/kids/construtor/matematica/catalogo-inventor'
  )
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  // As que dizem "Inventor" no nome primeiro: costuma bastar uma biblioteca.
  bibliotecas.sort((a, b) => Number(/inventor/i.test(b.title)) - Number(/inventor/i.test(a.title)))
  for (const biblioteca of bibliotecas) {
    const itens: ActivityCataloguePage['items'] = []
    let acervo: ActivityCatalogueCursor | null = null
    let completo = false
    for (let n = 0; n < PAGINAS_DO_INVENTOR; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${biblioteca.libraryId}?${cataloguePageQuery(acervo)}`,
        (b) => ActivityCataloguePageSchema.parse(b),
      ).catch(() => null)
      if (!body) break
      itens.push(...body.items)
      acervo = body.nextCursor
      if (!acervo) {
        completo = true
        break
      }
      // Já não é o acervo do Básico do Inventor: nem lê o resto.
      if (!body.items.every(isInventorBasicItem)) break
    }
    if (completo && isInventorBasicLibrary(itens))
      return Object.fromEntries(
        Array.from({ length: JOGOS_DO_INVENTOR }, (_, i) => [
          i + 1,
          `/bibliotecas/${biblioteca.libraryId}?jogo=${i + 1}`,
        ]),
      )
  }
  return {}
}

/** O acervo do Básico do Arquiteto tem 179 atividades (9 páginas de 20); folga para mudanças. */
const PAGINAS_DO_ARQUITETO = 12
/** Os 25 jogos do mapa do Básico do Arquiteto (e do Visionário). */
const JOGOS_DO_ARQUITETO = 25
/** O acervo do Básico do Visionário tem 244 atividades (13 páginas de 20); folga para mudanças. */
const PAGINAS_DO_VISIONARIO = 16

/**
 * Os jogos do Básico do Arquiteto que a criança alcança, por JOGO (`jogo → mapa aberto no jogo`),
 * para o "Treinar: jogo NN" da correção do simulado do Arquiteto (a casca leva a aula da questão
 * ao jogo pela tabela `JOGO_DA_AULA_DO_ARQUITETO` do core). A biblioteca é a que o mapa reconhece
 * como o Básico do Arquiteto (o nível `arquiteto-basico`: o acervo inteiro com os ids e os títulos
 * do catálogo `arquiteto-basico.json`), e o endereço é o da biblioteca com `?jogo=NN`. Nada achado
 * (sem a biblioteca, rede caída) = `{}`: o botão some.
 */
export async function jogosDoArquitetoBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  // Só o reconhecimento do acervo, carregado sob demanda.
  const { isArchitectBasicItem, isArchitectBasicLibrary } = await import(
    '@/components/kids/construtor/matematica/catalogo-arquiteto'
  )
  return jogosDoBasicoPorJogo(buscar, {
    nome: /arquiteto/i,
    paginas: PAGINAS_DO_ARQUITETO,
    ehItem: isArchitectBasicItem,
    ehAcervo: isArchitectBasicLibrary,
  })
}

/**
 * Os jogos do Básico do Visionário que a pessoa alcança, por JOGO (`jogo → mapa aberto no jogo`),
 * para o "Treinar: jogo NN" da correção do simulado do Visionário (a casca leva a aula da questão
 * ao jogo pela tabela `JOGO_DA_AULA_DO_VISIONARIO` do core). A biblioteca é a que o mapa reconhece
 * como o Básico do Visionário (o nível `visionario-basico`: o acervo inteiro com os ids e os
 * títulos do catálogo `visionario-basico.json`), e o endereço é o da biblioteca com `?jogo=NN`.
 * Nada achado = `{}`: o botão some.
 */
export async function jogosDoVisionarioBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const { isVisionaryBasicItem, isVisionaryBasicLibrary } = await import(
    '@/components/kids/construtor/matematica/catalogo-visionario'
  )
  return jogosDoBasicoPorJogo(buscar, {
    nome: /vision[aá]rio/i,
    paginas: PAGINAS_DO_VISIONARIO,
    ehItem: isVisionaryBasicItem,
    ehAcervo: isVisionaryBasicLibrary,
  })
}

/** O acervo do Básico do Realizador tem 200 atividades (10 páginas de 20); folga para mudanças. */
const PAGINAS_DO_REALIZADOR = 14

/**
 * Os jogos do Básico do Realizador que a pessoa alcança, por JOGO (`jogo → mapa aberto no jogo`),
 * para o "Treinar: jogo NN" da correção do simulado do Realizador (a casca leva a aula da questão
 * ao jogo pela tabela `JOGO_DA_AULA_DO_REALIZADOR` do core). A biblioteca é a que o mapa reconhece
 * como o Básico do Realizador (o nível `realizador-basico`, a biblioteca
 * `matematica-realizador-basico`: o acervo inteiro com os ids e os títulos de
 * `realizador-basico.json`), e o endereço é o da biblioteca com `?jogo=NN`. Nada achado = `{}`.
 */
export async function jogosDoRealizadorBasico(
  buscar: Buscar = sessionFetch,
): Promise<Readonly<Record<number, string>>> {
  const { isRealizadorBasicItem, isRealizadorBasicLibrary } = await import(
    '@/components/kids/construtor/matematica/catalogo-realizador'
  )
  return jogosDoBasicoPorJogo(buscar, {
    nome: /realizador/i,
    paginas: PAGINAS_DO_REALIZADOR,
    ehItem: isRealizadorBasicItem,
    ehAcervo: isRealizadorBasicLibrary,
  })
}

/** Educação financeira tem de 44 a 48 missões por nível (3 páginas de 20); folga para mudanças. */
const PAGINAS_DE_FINANCAS = 5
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

/**
 * A ficha de uma prova do Realizador (`/bibliotecas/atividade/<id>?revisao=…&biblioteca=…`): a
 * biblioteca da prova no catálogo da pessoa (pelo mapa único `PROVAS_DO_REALIZADOR`) e a atividade
 * dela (cada prova é uma biblioteca de uma atividade). Sem a biblioteca, ou com a rede caída: null.
 */
export async function fichaDaProvaDoRealizador(
  prova: ProvaDoRealizador,
  buscar: Buscar = sessionFetch,
): Promise<string | null> {
  const { titulo } = PROVAS_DO_REALIZADOR[prova]
  const bibliotecas = await bibliotecasDaCrianca(buscar).catch(() => [])
  const biblioteca = bibliotecas.find((b) => b.title === titulo)
  if (!biblioteca) return null
  const body = await pagina(
    buscar,
    `/api/bibliotecas/acervo/${biblioteca.libraryId}?${cataloguePageQuery(null)}`,
    (b) => ActivityCataloguePageSchema.parse(b),
  ).catch(() => null)
  const atividade = body?.items[0]
  return atividade
    ? `/bibliotecas/atividade/${atividade.activityId}?revisao=${atividade.revisionId}&biblioteca=${biblioteca.libraryId}`
    : null
}

/**
 * A biblioteca cujo acervo inteiro é o do Básico da faixa (as que têm o nome da faixa primeiro;
 * desiste da biblioteca na primeira página com item de fora) → `jogo → /bibliotecas/<id>?jogo=NN`.
 */
async function jogosDoBasicoPorJogo(
  buscar: Buscar,
  faixa: Readonly<{
    nome: RegExp
    paginas: number
    ehItem: (item: { activityId: string; title: string }) => boolean
    ehAcervo: (itens: readonly { activityId: string; title: string }[]) => boolean
    /** Quantos jogos o mapa tem; os de Matemática têm 25. */
    jogos?: number
  }>,
): Promise<Readonly<Record<number, string>>> {
  const bibliotecas = await bibliotecasDaCrianca(buscar)
  // As que dizem o nome da faixa primeiro: costuma bastar uma biblioteca.
  bibliotecas.sort((a, b) => Number(faixa.nome.test(b.title)) - Number(faixa.nome.test(a.title)))
  for (const biblioteca of bibliotecas) {
    const itens: ActivityCataloguePage['items'] = []
    let acervo: ActivityCatalogueCursor | null = null
    let completo = false
    for (let n = 0; n < faixa.paginas; n++) {
      const body: ActivityCataloguePage | null = await pagina(
        buscar,
        `/api/bibliotecas/acervo/${biblioteca.libraryId}?${cataloguePageQuery(acervo)}`,
        (b) => ActivityCataloguePageSchema.parse(b),
      ).catch(() => null)
      if (!body) break
      itens.push(...body.items)
      acervo = body.nextCursor
      if (!acervo) {
        completo = true
        break
      }
      // Já não é o acervo do Básico da faixa: nem lê o resto.
      if (!body.items.every(faixa.ehItem)) break
    }
    if (completo && faixa.ehAcervo(itens))
      return Object.fromEntries(
        Array.from({ length: faixa.jogos ?? JOGOS_DO_ARQUITETO }, (_, i) => [
          i + 1,
          `/bibliotecas/${biblioteca.libraryId}?jogo=${i + 1}`,
        ]),
      )
  }
  return {}
}
