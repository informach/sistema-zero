import { BookOpen, MessageCircle, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

const CAMINHOS = [
  {
    href: FAMILIA_ROUTES.aprender,
    tom: 'sz-parte-aprender',
    titulo: 'Aprender',
    texto: 'Cursos e trilhas para estudar no seu ritmo. Pule o que você já sabe.',
    acao: 'Ver os cursos',
    icon: BookOpen,
  },
  {
    href: FAMILIA_ROUTES.criar,
    tom: 'sz-parte-criar',
    titulo: 'Criar',
    texto: 'Pensa, Pinta, Molda e Estúdio. Ninguém precisa saber programar para começar.',
    acao: 'Conhecer o Criar',
    icon: Sparkles,
  },
  {
    href: FAMILIA_ROUTES.comunidade,
    tom: 'sz-parte-comunidade',
    titulo: 'Comunidade',
    texto: 'Troque experiências com outros adultos. Participar é opcional.',
    acao: 'Ver as conversas',
    icon: MessageCircle,
  },
] as const

/**
 * "Por onde seguir" do Início de quem não tem perfil de criança (prancha InicioSemCrianca): os três
 * caminhos da própria pessoa, cada um no tom da parte (o chão suave, o ladrilho cheio e a ação na
 * cor dela). O cartão inteiro é o toque. Nada aqui fala de filho.
 */
export function PorOndeSeguir() {
  return (
    <section aria-labelledby="por-onde-seguir" className="flex flex-col gap-3.5">
      <h2 id="por-onde-seguir" className="sz-h2 max-md:text-[1.11rem]">
        Por onde seguir
      </h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {CAMINHOS.map(({ href, tom, titulo, texto, acao, icon: Icon }) => (
          <li key={href} className="flex">
            <Link
              href={href}
              prefetch={false}
              className={cn(
                'sz-cartao-parte flex min-h-[7.8rem] w-full flex-col gap-2.5 p-5 text-foreground',
                tom,
              )}
            >
              <span className="sz-ico sz-ico-forte size-[2.2rem]">
                <Icon aria-hidden />
              </span>
              <h3 className="sz-h3">{titulo}</h3>
              <p className="flex-1 text-[0.85rem] text-muted-foreground">{texto}</p>
              <span className="font-extrabold text-(--parte) text-[0.85rem]">{acao}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
