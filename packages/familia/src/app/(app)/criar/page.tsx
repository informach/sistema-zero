import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { StudioWarmup } from '@sistemazero/member-shell/components/creator/studio-warmup'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen, Laptop, Lock, Play, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES, trilhaHref } from '@/lib/familia-routes'
import { muralOpen } from '@/lib/package-lock'
import { type CreativeToolKey, type ToolLockReason, toolLockReason } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { listMyCourses } from '@/server/members'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Criar' }

interface Tool {
  key: CreativeToolKey
  href: string
  name: string
  description: string
  /** A cor da capa (fixa: não segue a cor escolhida no perfil). */
  color: string
}

/** As ferramentas na ordem da prancha Fam-Criar: do plano (Pensa) ao jogo pronto (Estúdio). */
const TOOLS: readonly Tool[] = [
  {
    key: 'pensa',
    href: '/pensa',
    name: 'Pensa',
    description: 'Registre e organize suas ideias.',
    color: '#d97a00',
  },
  {
    key: 'pinta',
    href: '/pinta',
    name: 'Pinta',
    description: 'Desenhe personagens e cenários.',
    color: '#6b3fd1',
  },
  { key: 'molda', href: '/molda', name: 'Molda', description: 'Modele em 3D.', color: '#0e7c86' },
  {
    key: 'estudio',
    href: '/estudio',
    name: 'Estúdio',
    description: 'Junte tudo e teste o jogo.',
    color: '#1b5cf3',
  },
]

/** Por que a ferramenta ainda não abre (a régua de `lib/tool-lock`, a mesma da página de cada uma). */
const LOCK_REASON: Record<ToolLockReason, string> = {
  plan: 'Criar à vontade faz parte do pacote da família.',
  band: 'Não está liberado para a faixa Realizador agora.',
  'no-blocks': 'Usa os blocos que você conquista nas trilhas.',
}

/**
 * Criar (trilhas por faixa, U2: prancha Fam-Criar). No lugar de "Criar jogos" (Jornada, Ferramentas
 * e Mural): as quatro ferramentas com a capa na cor de cada uma (a fechada, apagada e com o porquê),
 * o aviso de que tudo segue para o Estúdio e de que se cria no computador, e o caminho para a trilha
 * Criação de Jogos em Aprender. O Mural foi para a Comunidade; quem comprou o curso avulso com Mural
 * ganha o atalho até ele.
 */
export default async function CriarPage() {
  const [state, mine, mural, tracks, criacoes] = await Promise.all([
    getCreativeToolsState(),
    listMyCourses().catch(() => null),
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
    // As trilhas Realizador: o caminho para a Criação de Jogos em Aprender.
    shell.members.bandTracksReadonly().catch(() => null),
    // Realizador (12/12/2026): o que a pessoa já criou em cada ferramenta (cada leitura falha só).
    lerCriacoes(),
  ])
  const lock = (tool: Tool) => (state.kind === 'ready' ? toolLockReason(tool.key, state) : null)
  const opens = (tool: Tool) => state.kind === 'ready' && lock(tool) === null
  const nova = TOOLS.find((tool) => tool.key === 'estudio' && opens(tool)) ?? TOOLS.find(opens)
  // "Se um avulso já inclui Mural, oferecer um atalho direto 'Mural do meu curso'": criação livre
  // fechada pelo plano, curso comprado avulso e o Mural aberto no hub.
  const muralOfCourse =
    state.kind === 'ready' &&
    toolLockReason('estudio', state) === 'plan' &&
    (studyCoursesOf(mine?.status === 200 ? mine.body : null) ?? []).some(
      (course) => course.accessReason === 'direct-purchase',
    ) &&
    muralOpen(mural)
  const gamesTrack = tracks?.official.find((track) => track.areaSlug === 'criacao-de-jogos') ?? null

  return (
    <>
      {nova?.key === 'estudio' ? <StudioWarmup /> : null}
      <PageBand
        tone="criar"
        icon={Sparkles}
        kicker="Criar"
        title="Criar"
        lead="Suas ferramentas de criação. Cada uma guarda o que você já criou nela."
        actions={
          nova ? (
            <Link href={nova.href} prefetch={false} className="sz-btn">
              Nova criação
            </Link>
          ) : undefined
        }
      />
      <PageBody className="gap-6 pt-7">
        {state.kind === 'unavailable' ? (
          <p role="status" className="sz-soft px-5 py-4 font-bold">
            Não foi possível atualizar o acesso às ferramentas. Tente novamente.
          </p>
        ) : null}
        {/* Realizador (12/12/2026): a tabela das ferramentas, com o que você já criou em cada uma. */}
        <section aria-labelledby="ferramentas" className="sz-card overflow-hidden p-0">
          <h2 id="ferramentas" className="sr-only">
            Ferramentas
          </h2>
          <table className="w-full border-collapse text-left text-[0.95rem]">
            <thead className="hidden md:table-header-group">
              <tr className="border-border border-b text-muted-foreground text-sm">
                <th className="px-5 py-3 font-bold">Ferramenta</th>
                <th className="px-5 py-3 font-bold">Para que serve</th>
                <th className="px-5 py-3 font-bold">O que você já criou</th>
                <th className="px-5 py-3">
                  <span className="sr-only">Abrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((tool) => {
                const reason = lock(tool)
                const open = opens(tool)
                const feito = resumoDaFerramenta(tool.key, criacoes)
                return (
                  <tr
                    key={tool.key}
                    className="flex flex-col gap-2 border-border border-b px-5 py-4 last:border-b-0 md:table-row md:px-0 md:py-0"
                  >
                    <td className="md:px-5 md:py-4">
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid size-10 shrink-0 place-items-center rounded-[0.6rem] font-extrabold text-white',
                            !open && 'saturate-[0.35]',
                          )}
                          style={{ backgroundColor: tool.color }}
                        >
                          {tool.name.slice(0, 1)}
                        </span>
                        <strong>{tool.name}</strong>
                      </span>
                    </td>
                    <td className="text-muted-foreground md:px-5 md:py-4">
                      {tool.description}
                      {reason ? (
                        <span className="mt-1 flex items-start gap-1.5 text-(--aviso-texto) text-[0.85rem]">
                          <Lock aria-hidden className="mt-0.5 size-[0.95rem] shrink-0" />
                          {LOCK_REASON[reason]}
                        </span>
                      ) : state.kind !== 'ready' ? (
                        <span className="mt-1 block text-[0.85rem]">Acesso em consulta</span>
                      ) : null}
                    </td>
                    <td className="text-muted-foreground md:px-5 md:py-4">{feito}</td>
                    <td className="md:px-5 md:py-4 md:text-right">
                      {/* Fechada, a ferramenta explica o cadeado com calma na própria página. */}
                      <Link
                        href={tool.href}
                        prefetch={false}
                        className="sz-btn-outline sz-btn-sm"
                        aria-label={`Abrir o ${tool.name}`}
                      >
                        Abrir
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
        {criacoes.recentes.length ? (
          <section aria-labelledby="recentes" className="flex flex-col gap-3">
            <h2 id="recentes" className="sz-h3">
              Recentes
            </h2>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
              {criacoes.recentes.map((item) => (
                <li key={`${item.tool}-${item.itemId}`}>
                  <Link
                    href={TOOL_HREF[item.tool]}
                    prefetch={false}
                    className="sz-card-sm flex items-center gap-3 px-4 py-3 text-foreground no-underline hover:border-(--link)"
                  >
                    <span className="min-w-0 flex-1 truncate font-bold">{item.name}</span>
                    <span className="shrink-0 text-muted-foreground text-sm">
                      {TOOL_NAME[item.tool]} · {DIA.format(new Date(item.itemUpdatedAt))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <p className="sz-soft flex items-start gap-3 px-5 py-4 text-[0.9rem]">
          <Laptop aria-hidden className="mt-0.5 size-[1.1rem] shrink-0" />O que você cria no Pensa,
          no Pinta e no Molda segue para o Estúdio. Para criar, use o computador. No celular dá para
          ver e jogar.
        </p>
        {muralOfCourse ? (
          <p className="sz-soft flex items-start gap-3 px-5 py-4 text-[0.9rem]">
            <Play aria-hidden className="mt-0.5 size-[1.1rem] shrink-0" />O Mural incluído no seu
            curso fica na Comunidade.{' '}
            <Link href={FAMILIA_ROUTES.mural} prefetch={false} className="sz-link font-bold">
              Abrir o Mural do meu curso
            </Link>
          </p>
        ) : null}
        {mine?.status === 200 && mine.body?.viewMode === 'content_preview' ? (
          <CourseCollectionPreview courses={mine.body.courses} />
        ) : null}
        <p className="sz-soft flex items-start gap-3 px-5 py-4 text-[0.9rem]">
          <BookOpen aria-hidden className="mt-0.5 size-[1.1rem] shrink-0" />
          <span>
            <strong>Quer aprender a criar jogos?</strong> A trilha Criação de Jogos está em
            Aprender.{' '}
            <Link
              href={gamesTrack ? trilhaHref(gamesTrack.id) : FAMILIA_ROUTES.aprender}
              prefetch={false}
              className="sz-link font-bold"
            >
              Abrir a trilha
            </Link>
          </span>
        </p>
      </PageBody>
    </>
  )
}

type ToolDaConta = 'studio' | 'pinta' | 'molda'
type ItemDaConta = {
  tool: ToolDaConta
  itemId: string
  name: string
  itemUpdatedAt: string
}
type Lida = { itens: ItemDaConta[]; mais: boolean } | null

const TOOL_HREF: Record<ToolDaConta, string> = {
  studio: '/estudio',
  pinta: '/pinta',
  molda: '/molda',
}
const TOOL_NAME: Record<ToolDaConta, string> = { studio: 'Estúdio', pinta: 'Pinta', molda: 'Molda' }
const DIA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/** O que a conta guardou no Estúdio, no Pinta e no Molda (a primeira página de cada um). */
async function lerCriacoes(): Promise<{
  porFerramenta: Record<ToolDaConta, Lida>
  recentes: ItemDaConta[]
}> {
  const tools: ToolDaConta[] = ['studio', 'pinta', 'molda']
  const lidas = await Promise.all(
    tools.map(async (tool): Promise<Lida> => {
      const response = await shell.members.listCreationsReadonly(tool).catch(() => null)
      if (response?.status !== 200 || !response.body) return null
      const itens = response.body.items
        .filter((item) => !item.deletedAt && 'name' in item)
        .map((item) => ({
          tool,
          itemId: item.itemId,
          name: (item as { name: string }).name,
          itemUpdatedAt: (item as { itemUpdatedAt: string }).itemUpdatedAt,
        }))
      return { itens, mais: Boolean(response.body.nextCursor) }
    }),
  )
  const porFerramenta = { studio: lidas[0], pinta: lidas[1], molda: lidas[2] } as Record<
    ToolDaConta,
    Lida
  >
  const recentes = lidas
    .flatMap((lida) => lida?.itens ?? [])
    .sort((a, b) => b.itemUpdatedAt.localeCompare(a.itemUpdatedAt))
    .slice(0, 4)
  return { porFerramenta, recentes }
}

/** "3 criações · 08/12", "mais de 24", "Nada ainda" ou, sem leitura, o convite para abrir. */
function resumoDaFerramenta(
  key: CreativeToolKey,
  criacoes: { porFerramenta: Record<ToolDaConta, Lida> },
): string {
  const tool: ToolDaConta | null =
    key === 'estudio' ? 'studio' : key === 'pinta' ? 'pinta' : key === 'molda' ? 'molda' : null
  if (!tool) return 'Os seus quadros ficam no Pensa.'
  const lida = criacoes.porFerramenta[tool]
  if (!lida) return 'Abra para ver o que você já criou.'
  if (!lida.itens.length) return 'Nada ainda.'
  const ultima = lida.itens.reduce((a, b) => (a.itemUpdatedAt > b.itemUpdatedAt ? a : b))
  const total = lida.mais
    ? `mais de ${lida.itens.length} criações`
    : lida.itens.length === 1
      ? '1 criação'
      : `${lida.itens.length} criações`
  return `${total} · ${DIA.format(new Date(ultima.itemUpdatedAt))}`
}
