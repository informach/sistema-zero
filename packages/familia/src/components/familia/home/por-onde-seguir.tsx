import { BookOpen, MessagesSquare, Puzzle } from 'lucide-react'
import Link from 'next/link'
import { NEW_CHILD_HREF } from '@/app/(app)/minha-familia/parent-routes'
import { SectionHeader } from '@/components/community/page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

const CAMINHOS = [
  {
    href: FAMILIA_ROUTES.aprender,
    titulo: 'Aprender',
    texto: 'Cursos e trilhas para você, com aulas curtas que você pausa e retoma.',
    acao: 'Ver os cursos',
    icon: BookOpen,
  },
  {
    href: FAMILIA_ROUTES.criar,
    titulo: 'Criar',
    texto: 'Pensa, Pinta, Molda e Estúdio. Ninguém precisa saber programar para começar.',
    acao: 'Conhecer o Criar',
    icon: Puzzle,
  },
  {
    href: FAMILIA_ROUTES.comunidade,
    titulo: 'Comunidade',
    texto: 'Converse com outros adultos que estão aprendendo e veja o que estão criando.',
    acao: 'Ver as conversas',
    icon: MessagesSquare,
  },
] as const

/**
 * "Por onde seguir" do Início de quem não tem perfil de criança (redesenho pelo perfil Realizador,
 * 12/12/2026): os três caminhos da própria pessoa. Nada aqui fala de filho.
 */
export function PorOndeSeguir() {
  return (
    <section aria-labelledby="por-onde-seguir" className="flex flex-col gap-4">
      <SectionHeader
        id="por-onde-seguir"
        title="Por onde seguir"
        action={
          <span className="text-muted-foreground text-sm">
            Tudo aqui é para você, no seu ritmo.
          </span>
        }
      />
      <ul className="grid gap-4 md:grid-cols-3">
        {CAMINHOS.map(({ href, titulo, texto, acao, icon: Icon }) => (
          <li key={href} className="sz-card flex flex-col gap-3 p-5">
            <span className="grid size-10 place-items-center rounded-[0.6rem] bg-muted">
              <Icon className="size-5" aria-hidden />
            </span>
            <h3 className="sz-h3">{titulo}</h3>
            <p className="flex-1 text-muted-foreground text-sm">{texto}</p>
            <Link href={href} prefetch={false} className="sz-btn-outline sz-btn-sm self-start">
              {acao}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * O cartão discreto de quem tem vaga no plano e ainda não cadastrou criança: a única porta para a
 * experiência com filhos, sem presumir que a pessoa tem um.
 */
export function VagaParaCrianca() {
  return (
    <section className="sz-card flex flex-wrap items-center gap-3 px-5 py-4">
      <p className="min-w-0 flex-1 text-sm">
        <strong>Seu plano tem vaga para crianças.</strong>{' '}
        <span className="text-muted-foreground">
          Quando quiser, cadastre o perfil e acompanhe daqui.
        </span>
      </p>
      <Link href={NEW_CHILD_HREF} prefetch={false} className="sz-btn-outline sz-btn-sm">
        Cadastrar uma criança
      </Link>
    </section>
  )
}
