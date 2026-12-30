import {
  Award,
  Bookmark,
  BookOpen,
  ChartNoAxesColumn,
  ChevronRight,
  CircleHelp,
  Home,
  type LucideIcon,
  Mail,
  MessageCircle,
  Radio,
  Receipt,
  SlidersHorizontal,
  UsersRound,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { MEUS_CURSOS_HREF, MINHA_LISTA_HREF, FAMILIA_ROUTES as rotas } from '@/lib/familia-routes'
import type { SessionUserWithAvatar } from '@/lib/types'
import { getUserDisplayName } from '@/lib/user-display'
import { LogoutButton } from './logout-button'
import { PersonAvatar } from './user-menu'

type Atalho = {
  href: string
  titulo: string
  texto: string
  Icone: LucideIcon
  pessoal?: boolean
}
const grupos: readonly { titulo: string; tom: string; itens: Atalho[] }[] = [
  {
    titulo: 'Atalhos',
    tom: 'sz-parte-conta',
    itens: [
      {
        href: rotas.compras,
        titulo: 'Compras e assinatura',
        texto: 'Confira o acesso aos cursos e os pagamentos.',
        Icone: Receipt,
      },
      {
        href: rotas.recados,
        titulo: 'Recados',
        texto: 'Continue uma conversa com a equipe.',
        Icone: Mail,
      },
      {
        href: rotas.ajuda,
        titulo: 'Ajuda',
        texto: 'Busque uma resposta ou acompanhe um chamado.',
        Icone: CircleHelp,
      },
    ],
  },
  {
    titulo: 'Aprender',
    tom: 'sz-parte-aprender',
    itens: [
      {
        href: MEUS_CURSOS_HREF,
        titulo: 'Meus cursos',
        texto: 'Retome as aulas disponíveis na sua conta.',
        Icone: BookOpen,
      },
      {
        href: MINHA_LISTA_HREF,
        titulo: 'Minha lista',
        texto: 'Encontre os cursos que você guardou.',
        Icone: Bookmark,
      },
      {
        href: rotas.percurso,
        titulo: 'Seu percurso',
        texto: 'Reveja o que você estudou e criou.',
        Icone: ChartNoAxesColumn,
      },
      {
        href: rotas.certificados,
        titulo: 'Certificados',
        texto: 'Consulte os certificados dos cursos concluídos.',
        Icone: Award,
      },
      {
        href: rotas.oficinas,
        titulo: 'Oficinas ao vivo',
        texto: 'Confira as datas dos encontros.',
        Icone: Radio,
      },
    ],
  },
  {
    titulo: 'Preferências e família',
    tom: 'sz-parte-familia',
    itens: [
      {
        href: `${rotas.conta}#voce`,
        titulo: 'Meu Início',
        texto: 'Escolha o que aparece primeiro.',
        Icone: Home,
        pessoal: true,
      },
      {
        href: `${rotas.conta}#identidade`,
        titulo: 'Na Comunidade',
        texto: 'Confira seu apelido e quem vê seu perfil.',
        Icone: MessageCircle,
      },
      {
        href: `${rotas.conta}#como-prefiro-usar`,
        titulo: 'Como prefiro usar',
        texto: 'Ajuste o texto, o áudio, as legendas e o movimento.',
        Icone: SlidersHorizontal,
      },
      {
        href: rotas.minhaFamilia,
        titulo: 'Minha família',
        texto: 'Conheça o Kids ou acompanhe os perfis da família.',
        Icone: UsersRound,
      },
    ],
  },
]

/** A página do avatar reúne atalhos sem depender do cadastro de uma criança. */
export function Voce({
  user,
  novos,
  apelido,
  propria,
}: {
  user: SessionUserWithAvatar
  novos: number
  apelido?: string | null
  propria: boolean
}) {
  return (
    <div className="sz-page flex flex-col gap-5 pt-5 pb-10">
      <h1 className="sr-only">Você</h1>
      <Link
        href={rotas.conta}
        prefetch={false}
        className="sz-palco flex items-center gap-3 rounded-[18px] p-5 no-underline"
      >
        <PersonAvatar user={user} tone="estrela" className="size-[3rem] text-[1.1rem]" />
        <span className="flex min-w-0 flex-1 flex-col gap-1 [overflow-wrap:anywhere]">
          <strong className="text-white text-[1.1rem] font-black">
            {getUserDisplayName(user.firstName, user.lastName, user.email)}
          </strong>
          {apelido ? (
            <span className="text-[0.85rem] text-(--texto-claro-2)">
              Apelido público · {apelido}
            </span>
          ) : null}
          <span className="text-white font-bold text-[0.9rem] underline underline-offset-4">
            Abrir minha conta
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-white" />
      </Link>
      <div className="grid gap-5 xl:grid-cols-3 items-start">
        {grupos.map((g) => (
          <nav key={g.titulo} aria-label={g.titulo} className="flex min-w-0 flex-col gap-2">
            <h2 className="sz-h3">{g.titulo}</h2>
            <div className="sz-card overflow-hidden divide-y divide-border">
              {g.itens
                .filter((a) => propria || !a.pessoal)
                .map(({ href, titulo, texto, Icone }) => (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 text-foreground no-underline hover:bg-muted focus-visible:outline-offset-[-3px]"
                  >
                    <span className={cn('sz-ico size-9', g.tom)}>
                      <Icone className="size-5" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-col gap-1 [overflow-wrap:anywhere]">
                      <strong className="text-[0.94rem]">{titulo}</strong>
                      <span className="text-muted-foreground text-[0.85rem]">{texto}</span>
                    </span>
                    {href === rotas.recados && novos > 0 ? (
                      <span className="sz-tag sz-tag-estrela">
                        {novos === 1 ? '1 novo' : `${novos} novos`}
                      </span>
                    ) : (
                      <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                    )}
                  </Link>
                ))}
            </div>
          </nav>
        ))}
      </div>
      <LogoutButton className="min-h-11 w-full sm:self-start sm:w-auto" />
    </div>
  )
}
