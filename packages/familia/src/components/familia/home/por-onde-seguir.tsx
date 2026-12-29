import { BookOpen, MessageCircle, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { comunidadeCanalHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'

const CAMINHOS = [
  {
    href: FAMILIA_ROUTES.aprender,
    tom: 'sz-parte-aprender',
    titulo: 'Aprender',
    texto: 'Volte a uma aula ou escolha um tema que ajude a resolver uma situação do dia a dia.',
    acao: 'Ver os cursos',
    icon: BookOpen,
  },
  {
    href: FAMILIA_ROUTES.criar,
    tom: 'sz-parte-criar',
    titulo: 'Criar',
    texto: 'Desenhe uma rotina, modele um personagem ou invente um jogo com alguém da família.',
    acao: 'Explorar ferramentas',
    icon: Sparkles,
  },
  {
    href: FAMILIA_ROUTES.comunidade,
    tom: 'sz-parte-comunidade',
    titulo: 'Comunidade',
    texto:
      'Como outras famílias lidam com frustrações e combinados sobre telas? Leia as conversas ou conte sua experiência.',
    acao: 'Ver as conversas',
    icon: MessageCircle,
  },
] as const

/**
 * "Por onde seguir" do Início de quem não tem perfil de criança (prancha InicioSemCrianca): os três
 * caminhos da própria pessoa, cada um no tom da parte (o chão suave, o ladrilho cheio e a ação na
 * cor dela). O cartão inteiro é o toque. Nada aqui fala de filho.
 */
export function PorOndeSeguir({
  projetoEmDestaque = false,
  comunidade,
}: {
  projetoEmDestaque?: boolean
  comunidade: HomeData['community']
}) {
  const comunidadeFechada = comunidade.state === 'fechado'
  const canal = comunidade.state === 'ok' && comunidade.value?.newThreads ? comunidade.value : null
  const caminhos = projetoEmDestaque ? [CAMINHOS[0], CAMINHOS[2]] : CAMINHOS

  return (
    <section aria-labelledby="por-onde-seguir" className="flex flex-col gap-3.5">
      <h2 id="por-onde-seguir" className="sz-h2 max-md:text-[1.11rem]">
        Por onde seguir
      </h2>
      <ul className={cn('grid gap-4', projetoEmDestaque ? 'md:grid-cols-2' : 'md:grid-cols-3')}>
        {caminhos.map(({ href, tom, titulo, texto, acao, icon: Icon }) => (
          <li key={href} className="flex">
            <Link
              href={
                canal && href === FAMILIA_ROUTES.comunidade ? comunidadeCanalHref(canal.slug) : href
              }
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
              <p className="flex-1 text-[0.85rem] text-muted-foreground">
                {comunidadeFechada && titulo === 'Comunidade' ? (
                  'Conheça as conversas da assinatura sobre rotina, uso de telas e criação em família.'
                ) : canal && titulo === 'Comunidade' ? (
                  <>
                    Veja como outras famílias lidam com desafios do dia a dia.{' '}
                    <strong>{canal.name}</strong> tem {canal.more ? 'mais de ' : ''}
                    {canal.newThreads}{' '}
                    {canal.newThreads === 1 ? 'conversa nova' : 'conversas novas'} nos últimos sete
                    dias.
                  </>
                ) : (
                  texto
                )}
              </p>
              <span className="font-extrabold text-(--parte) text-[0.85rem]">
                {comunidadeFechada && titulo === 'Comunidade' ? 'Conhecer a Comunidade' : acao}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
