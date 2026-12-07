import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen, Laptop, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { muralOpen } from '@/lib/package-lock'
import { type CreativeToolKey, type ToolLockReason, toolLockReason } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { listMyCourses } from '@/server/members'
import { shell } from '@/server/shell'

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
    description: 'Planeje a ideia do jogo.',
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
  const [state, mine, mural, tracks] = await Promise.all([
    getCreativeToolsState(),
    listMyCourses().catch(() => null),
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
    // As trilhas Realizador: o caminho para a Criação de Jogos em Aprender.
    shell.members.bandTracksReadonly().catch(() => null),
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
      <PageBand
        title="Criar"
        lead="Suas ferramentas e tudo o que você já criou."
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
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {TOOLS.map((tool) => {
            const reason = lock(tool)
            const open = opens(tool)
            const body = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-28 items-end rounded-[1.1rem] p-3.5 font-extrabold text-[1.15rem] text-white',
                    !open && 'saturate-[0.35]',
                  )}
                  style={{ backgroundColor: tool.color }}
                >
                  {tool.name}
                </span>
                <strong className="mt-3 block font-extrabold">{tool.name}</strong>
                <span className="mt-1 block text-[0.9rem] text-muted-foreground">
                  {tool.description}
                </span>
                {reason ? (
                  <span className="mt-2 flex items-start gap-1.5 text-(--aviso-texto) text-[0.85rem]">
                    <Lock aria-hidden className="mt-0.5 size-[0.95rem] shrink-0" />
                    {LOCK_REASON[reason]}
                  </span>
                ) : state.kind !== 'ready' ? (
                  <span className="mt-2 block text-[0.85rem] text-muted-foreground">
                    Acesso em consulta
                  </span>
                ) : null}
              </>
            )
            return (
              <li key={tool.key} className="h-full">
                {/* Fechada, o cartão leva à página da ferramenta, que explica o cadeado com calma. */}
                <Link
                  href={tool.href}
                  prefetch={false}
                  className="sz-card-sm block h-full p-5 text-foreground no-underline transition-colors hover:border-(--link)"
                >
                  {body}
                </Link>
              </li>
            )
          })}
        </ul>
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
              href={
                gamesTrack
                  ? `${FAMILIA_ROUTES.aprender}/trilhas/${encodeURIComponent(gamesTrack.id)}`
                  : FAMILIA_ROUTES.aprender
              }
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
