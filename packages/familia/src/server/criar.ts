import 'server-only'
import { GuardianCataloguePageSchema } from '@sistemazero/core/activity-attempts'
import { OwnedActivityDemoPageSchema } from '@sistemazero/core/activity-demos-list'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { PintaCausalGalleryPageSchema } from '@sistemazero/core/creations/pinta-causal'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { demoHref } from '@/lib/activity-libraries'
import {
  type AcessoDaFerramenta,
  type CriarDados,
  type Experimento,
  ehDaAssinatura,
  experimentosMaisNovos,
  FERRAMENTA,
  FERRAMENTAS,
  type FerramentaComCriacoes,
  type FerramentaDeCriar,
  hrefCriacao,
  type ItemCriado,
  JOGOS_NA_PREVIA,
  type ProximaPagina,
  type ResumoDaFerramenta,
} from '@/lib/criar'
import { cursoHref, FAMILIA_ROUTES, trilhaHref } from '@/lib/familia-routes'
import { familyShowcaseHref, readFamilyShowcase } from '@/lib/family-showcase'
import type { FrameChild } from '@/lib/frame-child'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { muralOpen } from '@/lib/package-lock'
import {
  type PrateleiraDoTema,
  TEMA_NA_PRATELEIRA,
  type TemaDados,
  type TemaDoMesRead,
} from '@/lib/tema-do-mes'
import { toolLockReason } from '@/lib/tool-lock'
import type { CourseCollectionPreviewEntry, HubPage, HubThreadView } from '@/lib/types'
import { getCreativeToolsState } from '@/server/creative-tools'
import { readFrameChildren } from '@/server/family-children'
import { readHomeChannels } from '@/server/home-channels'
import { kidsBaseUrl } from '@/server/kids-url'
import { listMyCourses, listParentCourses } from '@/server/members'
import { lerRota } from '@/server/pending-decisions'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { adultCreationRoutes, readAccountCreations } from './account-creations'
import { homeRequest } from './home-request'

/**
 * As leituras de Criar e do Tema do mês (Mesa da família, lote 5). Tudo em paralelo e em melhor
 * esforço: cada parte é um `Read<T>` e a que falha vira "Não deu para ler agora" na tela, nunca zero
 * nem lista vazia. As regras puras e os tipos ficam em `lib/criar.ts` e `lib/tema-do-mes.ts`; as
 * páginas só montam.
 */

async function ler<R, T>(call: () => Promise<R>, pick: (result: R) => Read<T>): Promise<Read<T>> {
  try {
    return pick(await call())
  } catch {
    return FALHOU
  }
}

type RotaDaConta = Parameters<typeof readAccountCreations>[1]
const DA_CONTA: Record<Exclude<FerramentaComCriacoes, 'pensa'>, RotaDaConta> = {
  pinta: 'pinta',
  molda: 'molda',
  estudio: 'studio',
  sonora: 'sonora',
}

type Sessao = Awaited<ReturnType<typeof getSession>>

/** A lista comum é cercada quando o Pinta passa a sincronizar pela galeria causal. */
async function lerPintaCausal(
  session: NonNullable<Sessao>,
  canonical: boolean,
  proxima?: ProximaPagina,
): Promise<Read<ResumoDaFerramenta>> {
  const { routes, request } = await adultCreationRoutes(session)
  const sufixo = proxima?.epoch
    ? `?${new URLSearchParams({ epoch: proxima.epoch, cursor: proxima.cursor })}`
    : ''
  const canonicalGallery = () =>
    routes.canonicalPintaCausalGallery.GET(
      request(`/api/criacoes/livres/pinta/causal/gallery${sufixo}`),
    )
  let response = canonical
    ? await canonicalGallery()
    : await routes.pintaCausalGallery.GET(request(`/api/pinta/causal/gallery${sufixo}`))
  // A conta pode ter sido migrada entre a consulta do acesso e a da galeria.
  if (
    !canonical &&
    response.status === 409 &&
    (await response.json())?.reason === 'source-canonical'
  )
    response = await canonicalGallery()
  if (response.status !== 200) return FALHOU
  const page = PintaCausalGalleryPageSchema.safeParse(await response.json())
  if (!page.success) return FALHOU
  const { entries, nextCursor, epoch } = page.data.gallery
  const itens: ItemCriado[] = entries.map((item) => ({
    ferramenta: 'pinta',
    id: item.itemId,
    nome: item.name,
    mudouEm: item.itemUpdatedAt,
    href: hrefCriacao('pinta', item.itemId),
  }))
  return lido({
    total: itens.length,
    mais: !!nextCursor,
    itens,
    ...(nextCursor ? { proxima: { cursor: nextCursor, epoch } } : {}),
  })
}

/**
 * O que a conta guardou no Pinta, no Molda, no Estúdio ou no Sonora: a primeira página (24), sem as lápides.
 * Com mais páginas, a contagem vira "mais de N".
 */
export async function paginaDeCriacoes(
  key: Exclude<FerramentaComCriacoes, 'pensa'>,
  session: Sessao,
  proxima?: ProximaPagina,
): Promise<Read<ResumoDaFerramenta>> {
  try {
    if (proxima) {
      const state = await getCreativeToolsState()
      if (
        !session ||
        state.kind !== 'ready' ||
        state.session.id !== session.id ||
        state.creationSource === 'migrating' ||
        (key !== 'sonora' && toolLockReason(key, state))
      )
        return FALHOU
      if (proxima.epoch)
        return key === 'pinta'
          ? await lerPintaCausal(session, state.creationSource === 'canonical_subject', proxima)
          : FALHOU
    }
    const reply = await readAccountCreations(session, DA_CONTA[key], proxima?.cursor)
    if (!proxima && key === 'pinta' && session && reply.status === 409) {
      const body: unknown = 'problem' in reply ? reply.problem : reply.body
      if (
        body &&
        typeof body === 'object' &&
        'error' in body &&
        body.error &&
        typeof body.error === 'object' &&
        'code' in body.error &&
        body.error.code === 'PINTA_CAUSAL_CONFLICT' &&
        'message' in body.error &&
        body.error.message === 'protocol-required'
      )
        return await lerPintaCausal(session, 'problem' in reply)
    }
    if (reply.status !== 200 || !reply.body || !Array.isArray(reply.body.items)) return FALHOU
    const itens: ItemCriado[] = reply.body.items
      .flatMap((item) =>
        'name' in item && !item.deletedAt
          ? [
              {
                ferramenta: key,
                id: item.itemId,
                nome: item.name,
                mudouEm: item.itemUpdatedAt,
                href: hrefCriacao(key, item.itemId),
              },
            ]
          : [],
      )
      .sort((a, b) => b.mudouEm.localeCompare(a.mudouEm))
    return lido({
      total: itens.length,
      mais: Boolean(reply.body.nextCursor),
      itens,
      ...(reply.body.nextCursor ? { proxima: { cursor: reply.body.nextCursor, epoch: null } } : {}),
    })
  } catch {
    return FALHOU
  }
}

/** Os planos ativos do Pensa (a leitura somente leitura do member-shell; `null` = falhou). */
function lerPlanos(): Promise<Read<ResumoDaFerramenta>> {
  return ler(
    () =>
      Promise.all([
        shell.members.listPensaProjectsReadonly(),
        shell.members.listPensaBoardsReadonly(),
      ]),
    ([projetos, quadros]) => {
      if (!projetos || !quadros) return FALHOU
      const itens: ItemCriado[] = [
        ...quadros
          .filter((q) => q.plan || q.cards)
          .map((q) => ({
            ferramenta: 'pensa' as const,
            id: q.id,
            nome: q.title,
            mudouEm: q.updatedAt,
            href: `${FERRAMENTA.pensa.href}?${new URLSearchParams({ quadro: q.id })}`,
          })),
        ...projetos
          .filter((item) => item.project.status === 'active')
          .map((item) => ({
            ferramenta: 'pensa' as const,
            id: item.project.id,
            nome: item.project.name,
            mudouEm: item.project.updatedAt,
            href: `${FERRAMENTA.pensa.href}?${new URLSearchParams({ plano: item.project.id })}`,
          })),
      ].sort((a, b) => b.mudouEm.localeCompare(a.mudouEm))
      return lido({ total: itens.length, mais: false, itens })
    },
  )
}

/** Quantos jogos a pessoa tem publicados no Mural (`null` sem a leitura: a etiqueta não diz). */
async function lerPublicados(): Promise<number | null> {
  const reply = await shell.hub.myShowcaseStatsReadonly().catch(() => null)
  const published = reply?.status === 200 ? reply.body?.published : undefined
  return typeof published === 'number' && published >= 0 ? published : null
}

/**
 * "Meus experimentos": a rota de cada criança da família (`/api/familia/children/:id/bibliotecas/
 * demonstracoes`) chamada aqui mesmo com a sessão do documento, e o nome de cada biblioteca pela
 * lista da criança (quando der). `null` sem criança; falha só quando nenhuma leitura deu certo.
 */
async function lerExperimentos(
  criancas: readonly FrameChild[],
  session: NonNullable<Sessao>,
): Promise<Read<Experimento[]>> {
  const [base, { guardianLibraries }] = await Promise.all([
    homeRequest(session),
    import('@/server/activity-player'),
  ])
  const headers = new Headers(base.headers)
  headers.set('x-sz-viewer', session.id)
  const request = new Request(base.url, { headers })
  const demoList = (req: Request, context: { params: Promise<{ id: string }> }) =>
    guardianLibraries.demoList.GET(req, {
      params: context.params.then(({ id }) => ({ profileId: id })),
    })
  const catalogue = (req: Request, context: { params: Promise<{ id: string }> }) =>
    guardianLibraries.catalogue.GET(req, {
      params: context.params.then(({ id }) => ({ profileId: id })),
    })
  const lidas = await Promise.all(
    criancas.map(async (child) => {
      const demos = await lerRota(request, demoList, child, 'bibliotecas/demonstracoes?limit=3')
      const page = OwnedActivityDemoPageSchema.safeParse(demos)
      if (!page.success) return null
      // O catálogo só fornece o nome ao lado do experimento. A página vazia já é completa.
      if (!page.data.items.length) return []
      const bibliotecas = await lerRota(request, catalogue, child, 'bibliotecas')
      const catalogo = GuardianCataloguePageSchema.safeParse(bibliotecas)
      const nomes = new Map(
        catalogo.success && catalogo.data.kind === 'libraries'
          ? catalogo.data.page.items.map((item) => [item.libraryId, item.title] as const)
          : [],
      )
      return page.data.items.map(
        (item): Experimento => ({
          demoId: item.demoId,
          titulo: item.title,
          biblioteca: nomes.get(item.libraryId) ?? null,
          criadoEm: item.createdAt,
          href: demoHref(FAMILIA_ROUTES.experimentar, {
            childId: child.id,
            revisionId: item.revisionId,
            variantId: item.variantId,
          }),
        }),
      )
    }),
  )
  const certas = lidas.filter((lida): lida is Experimento[] => lida !== null)
  return certas.length ? lido(experimentosMaisNovos(certas)) : FALHOU
}

/**
 * A prévia do Mural da família: os jogos já publicados pelos adultos da família e pelas crianças
 * (o Hub pergunta ao Auth quem é da família). Só a sessão regular do adulto lê; o resto, `null`.
 */
async function lerMuralDaFamilia(criancas: readonly FrameChild[]): Promise<CriarDados['mural']> {
  const response = await shell.hub.familyShowcaseReadonly().catch(() => null)
  const state = readFamilyShowcase(response)
  if (state.kind === 'classification') return { state: 'classificacao' }
  if (state.kind !== 'ready') return FALHOU
  const kidsBase = kidsBaseUrl()?.toString() ?? null
  const faixas = new Map(criancas.map((child) => [child.id.toLowerCase(), child.band]))
  return lido(
    state.view.items.slice(0, JOGOS_NA_PREVIA).map((item) => ({
      id: `${item.authorKind}:${item.threadId}`,
      titulo: item.title,
      capa: item.coverImageUrl,
      autor: item.authorKind === 'adult' ? 'adulto' : 'crianca',
      nome: item.displayName,
      faixa: item.authorKind === 'child' ? (faixas.get(item.authorId.toLowerCase()) ?? null) : null,
      href: familyShowcaseHref(item, kidsBase),
    })),
  )
}

/** O caminho da trilha Criação de Jogos (`null` sem ela). */
async function lerTrilhaDeJogos(): Promise<{ href: string } | null> {
  const tracks = await shell.members.bandTracksReadonly().catch(() => null)
  const track = tracks?.official.find((item) => item.areaSlug === 'criacao-de-jogos')
  return track ? { href: trilhaHref(track.id) } : null
}

export type CriarRead = {
  dados: CriarDados
  /** A prévia de conteúdo da equipe: a coleção dos cursos embaixo (como antes). */
  previa: CourseCollectionPreviewEntry[] | null
  /** O Estúdio é a primeira ferramenta que abre: aquece o Estúdio. */
  aquecerEstudio: boolean
}

/** Só estas duas seções dependem do diretório. Não precisam esperar pelas galerias e pelos cursos. */
async function lerFamiliaDoCriar(session: Sessao) {
  const frame = await readFrameChildren(session).catch(() => null)
  const criancas = frame?.criancas ?? []
  const [experimentos, mural] = await Promise.all([
    // Sem criança, o bloco some; sem a leitura das crianças (ou com o diretório fora: há criança,
    // sem nomes), não deu para ler.
    !session || frame?.temCrianca === false
      ? null
      : criancas.length
        ? lerExperimentos(criancas, session)
        : FALHOU,
    parentSessionOf(session)?.carrier === 'regular' ? lerMuralDaFamilia(criancas) : null,
  ])

  return { experimentos, mural }
}

/** Criar (prancha Criar): as seis ferramentas, os recentes, os experimentos e o Mural da família. */
export async function readCriar(): Promise<CriarRead> {
  const session = await getSession().catch(() => null)
  const [
    state,
    mine,
    muralSpace,
    trilha,
    { experimentos, mural },
    pensa,
    pinta,
    molda,
    estudio,
    sonora,
    publicados,
    cursosPais,
  ] = await Promise.all([
    getCreativeToolsState(),
    listMyCourses().catch(() => null),
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
    lerTrilhaDeJogos(),
    lerFamiliaDoCriar(session),
    lerPlanos(),
    paginaDeCriacoes('pinta', session),
    paginaDeCriacoes('molda', session),
    paginaDeCriacoes('estudio', session),
    paginaDeCriacoes('sonora', session),
    lerPublicados(),
    listParentCourses().catch(() => null),
  ])
  const acesso = Object.fromEntries(
    FERRAMENTAS.map((ferramenta): [FerramentaDeCriar, AcessoDaFerramenta] => {
      // O Sonora e o Meu Computador abrem para qualquer conta e trabalham no aparelho.
      if (!ehDaAssinatura(ferramenta.key))
        return [ferramenta.key, { kind: state.kind === 'readonly' ? 'consultando' : 'aberta' }]
      if (state.kind !== 'ready') return [ferramenta.key, { kind: 'consultando' }]
      const motivo = toolLockReason(ferramenta.key, state)
      return [ferramenta.key, motivo ? { kind: 'fechada', motivo } : { kind: 'aberta' }]
    }),
  ) as Record<FerramentaDeCriar, AcessoDaFerramenta>
  const primeira = FERRAMENTAS.find((ferramenta) => acesso[ferramenta.key].kind === 'aberta')

  // A conta guarda as músicas para quem tem o Estúdio (a régua do members).
  const { estudio: cadeado } = acesso
  const semLugarNaConta = cadeado.kind === 'fechada' && cadeado.motivo !== 'no-blocks'
  const musicas =
    semLugarNaConta && sonora.state === 'ok' && !sonora.value.total && !sonora.value.mais
      ? lido({ ...sonora.value, soNoAparelho: true })
      : sonora

  // "Se um avulso já inclui Mural, oferecer um atalho direto 'Mural do meu curso'": criação livre
  // fechada pelo plano, curso comprado avulso e o Mural aberto no hub.
  const meus = mine?.status === 200 ? mine.body : null
  const matriculas = [
    ...(studyCoursesOf(meus) ?? []),
    ...(studyCoursesOf(cursosPais?.status === 200 ? cursosPais.body : null) ?? []),
  ]
  const cursos: NonNullable<CriarDados['cursos']> = {}
  for (const { courseSlug } of matriculas) {
    if (courseSlug === 'transformando-o-vilao-em-aliado') cursos.helena = cursoHref(courseSlug)
    if (courseSlug === 'como-ajudar-seu-filho-autista-nas-frustracoes')
      cursos.vivi = cursoHref(courseSlug)
  }
  const muralDoCurso =
    state.kind === 'ready' &&
    toolLockReason('estudio', state) === 'plan' &&
    matriculas.some((course) => course.accessReason === 'direct-purchase') &&
    muralOpen(muralSpace)

  return {
    dados: {
      viewerId: session?.id,
      acesso,
      resumos: {
        pensa,
        pinta,
        molda,
        estudio: estudio.state === 'ok' ? lido({ ...estudio.value, publicados }) : FALHOU,
        sonora: musicas,
      },
      trilha,
      experimentos,
      mural,
      acessoFalhou: state.kind === 'unavailable',
      muralDoCurso,
      cursos,
      somenteLeitura: state.kind === 'readonly',
    },
    previa: meus?.viewMode === 'content_preview' ? meus.courses : null,
    aquecerEstudio: primeira?.key === 'estudio',
  }
}

/**
 * A prateleira do tema: os jogos do canal `parede` do Mural adulto com o tema do mês
 * (`challenge=m:AAAA-MM`), com o nome do autor só quando o perfil é público agora (a régua do
 * `server/showcase.ts`) e o total do tema (`challengeTotal`). `fechado` quando o Hub nega o espaço.
 */
async function lerPrateleira(
  challengeKey: string,
  viewerId: string | null,
): Promise<PrateleiraDoTema> {
  try {
    const channels = await readHomeChannels(CREATOR_SHOWCASE_SLUGS.adult)
    if (channels.state === 'fechado') return { state: 'fechado' }
    if (channels.state !== 'ok') return { state: 'falhou' }
    const channel = channels.value.find((item) => item.slug === 'parede')
    if (!channel) return { state: 'ok', value: { jogos: [], total: 0 } }
    const page = await shell.hub.listThreads(channel.id, {
      limit: TEMA_NA_PRATELEIRA,
      sort: 'recent',
      challenge: challengeKey,
    })
    if (page.status !== 200 || !page.body || !Array.isArray(page.body.items))
      return { state: 'falhou' }
    const { attachAdultPublicIdentities, collectAuthorIds, redactAuthors } = await import(
      '@sistemazero/member-shell/lib/hub-redact'
    )
    const ids = [...collectAuthorIds(page.body)].slice(0, 100)
    const identities = new Map()
    if (ids.length > 0) {
      const response = await shell.members.getAdultPublicIdentities(ids).catch(() => null)
      if (response?.status === 200)
        for (const { userId, ...identity } of response.body?.identities ?? [])
          identities.set(userId, identity)
    }
    const safe = redactAuthors(
      attachAdultPublicIdentities(page.body, identities) as HubPage<HubThreadView>,
      viewerId,
    )
    const jogos = safe.items
      .filter((thread) => thread.isShowcase && !thread.pending)
      .map((thread) => ({
        id: thread.id,
        titulo: thread.title,
        capa: thread.coverImageUrl,
        autor: thread.authorDisplayName,
        jogadas: typeof thread.playsCount === 'number' ? thread.playsCount : null,
        href: thread.playId ? `/jogar/${encodeURIComponent(thread.playId)}` : null,
      }))
    const total = page.body.challengeTotal
    return {
      state: 'ok',
      value: { jogos, total: typeof total === 'number' && total >= 0 ? total : null },
    }
  } catch {
    return { state: 'falhou' }
  }
}

/**
 * O Tema do mês (prancha TemaDoMes): o tema, se a pessoa já participou, se a assinatura inclui o
 * Tema (fechado), a prateleira do tema e a trilha Criação de Jogos. Sem o tema, a página inteira
 * diz que não deu para ler.
 */
export async function readTemaDoMes(): Promise<TemaDoMesRead> {
  const session = await getSession().catch(() => null)
  const [challenge, access, trilha] = await Promise.all([
    shell.members.getChallengeReadonly().catch(() => null),
    shell.members.checkChallengeAccessReadonly().catch(() => null),
    lerTrilhaDeJogos(),
  ])
  if (challenge?.status !== 200 || !challenge.body) return { kind: 'falhou' }
  if (challenge.body.audience !== 'adult') return { kind: 'falhou' }
  const { challenge: tema, entered } = challenge.body
  const fechado =
    access?.status === 200 && access.body?.access?.['adult-clube-dos-criadores'] !== true
  const prateleira = await lerPrateleira(tema.key, session?.id ?? null)
  const dados: TemaDados = {
    chave: tema.key,
    titulo: tema.title,
    descricao: tema.description,
    participou: entered === true,
    fechado,
    prateleira,
    trilha,
  }
  return { kind: 'ok', dados }
}
