import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import {
  ArrowRight,
  GraduationCap,
  Lightbulb,
  Mail,
  MessageCircle,
  MessageCircleHeart,
  MessagesSquare,
  ThumbsUp,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArquitetoComunidade } from '@/components/kids/arquiteto/arquiteto-comunidade'
import { CommunityHeroBlock } from '@/components/kids/community-hero'
import { ComunidadeAbas } from '@/components/kids/construtor/comunidade-abas'
import { FaixaCartao } from '@/components/kids/faixa/aprender-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsClosingCard } from '@/components/kids/kids-closing-card'
import { KidsFeatureCard } from '@/components/kids/kids-feature-card'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { comecosDoComentario } from '@/lib/comecos-de-comentario'
import { creatorsNotInPlan } from '@/lib/kids-walls-screens'
import { getMyWallsReadonly } from '@/server/hub'
import { getGamificationReadonly, getTeacherThreadsUnreadReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/**
 * As três portas "onde a turma se encontra". A cor de cada uma é a das telas-modelo
 * (11/09/2026: Clube azul, Recados âmbar, Conquistas roxo), tirada dos MESMOS tons das
 * oficinas, com o par de tinta que já passa AA (escura no âmbar).
 */
const PORTAS = [
  {
    href: '/clube-dos-criadores',
    title: 'Clube dos Criadores',
    icon: MessagesSquare,
    text: 'Troque ideias, tire dúvidas e acompanhe os desafios.',
    tom: 'estudio',
  },
  {
    href: '/recados',
    title: 'Recados da equipe',
    icon: Mail,
    text: 'Veja o que a equipe achou dos seus projetos e continue a conversa.',
    tom: 'pensa',
  },
  {
    href: '/ranking',
    // A porta diz o NOME do lugar que ela abre (a página se chama "Ranking dos Criadores"):
    // com um nome só dela, a criança clicava em "Conquistas" e chegava noutro lugar.
    title: 'Ranking dos Criadores',
    icon: Trophy,
    text: 'Conheça os criadores e acompanhe as ligas.',
    tom: 'molda',
  },
] as const

/** As três coisas que cabem em qualquer comentário, cada uma na cor de uma faixa. */
const BOM_COMENTARIO = [
  { text: 'Algo que você gostou', icon: ThumbsUp, fundo: 'bg-(--band-menta)' },
  { text: 'Uma dúvida que ficou', icon: MessageCircle, fundo: 'bg-(--band-ceu)' },
  { text: 'Uma ideia para melhorar', icon: Lightbulb, fundo: 'bg-(--band-lilas)' },
] as const

/**
 * Os selos das portas são DADO de verdade, e best-effort: sem o número, sem selo
 * (nunca um "0 recados" inventado nem um selo vazio). O Clube não tem selo porque o
 * "novas respostas" dele mora no navegador da criança (baseline local), não no servidor.
 */
async function lerSelos(): Promise<{ recados: string | null; conquistas: string | null }> {
  const [unread, gam] = await Promise.all([
    getTeacherThreadsUnreadReadonly().catch(() => null),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
  ])
  const count = unread?.status === 200 ? (unread.body?.count ?? 0) : 0
  const position = gam?.status === 200 ? gam.body?.ranking?.position : undefined
  return {
    recados: count > 0 ? `${count} ${count === 1 ? 'recado não lido' : 'recados não lidos'}` : null,
    conquistas: typeof position === 'number' && position > 0 ? `Você está em ${position}º` : null,
  }
}

export default async function ComunidadePage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  const copy = kidsPageCopy(band)
  if (band === 'explorador') redirect('/mural-dos-criadores')
  if (band === 'faisca')
    // A Faísca não tem Comunidade no menu; quem chega pelo endereço vê o convite no jeito dela.
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        <AltoDaPagina titulo="Criar junto" fala={['Criar junto', copy.community]} />
        <div className="grid gap-6 sm:grid-cols-2">
          <FaixaCartao
            visual="faisca"
            href="/trilhas"
            titulo="Aprender"
            parte="aprender"
            icone={<GraduationCap className="size-10" strokeWidth={2.25} aria-hidden />}
          />
          <FaixaCartao
            visual="faisca"
            href="/recados"
            titulo="Falar com a equipe"
            parte="inicio"
            icone={<Mail className="size-10" strokeWidth={2.25} aria-hidden />}
          />
        </div>
      </KidsBand>
    )
  if (band === null)
    return (
      <KidsBand tone="creme">
        <AltoDaPagina
          titulo="Comunidade"
          frase={copy.community}
          fala={['Comunidade', copy.community]}
        />
        <div className="mt-6 flex flex-wrap gap-4">
          <Link href="/trilhas" className="sz-btn-gradient min-h-12 px-6">
            Abrir Aprender
          </Link>
          <Link href="/recados" className="sz-btn-gradient sz-btn-contorno min-h-12 px-6">
            Falar com a equipe
          </Link>
        </div>
      </KidsBand>
    )

  if (bandTheme(band) === 'arquiteto')
    return (
      <KidsBand tone="creme">
        <ArquitetoComunidade recados={(await lerSelos()).recados} />
      </KidsBand>
    )
  // Os murais da criança (lote 17): o herói é o do Mural dos Criadores, e some para quem não o lê
  // pelo degrau da conta.
  const [selos, walls] = await Promise.all([lerSelos(), getMyWallsReadonly()])
  const seloDe = (href: string) =>
    href === '/recados' ? selos.recados : href === '/ranking' ? selos.conquistas : null
  if (jeitoDeProjeto(bandVisual(band)))
    // Nossa turma no jeito do Construtor (redesenho por faixa, 11/12/2026): as abas, o topo, as
    // portas em cartões com o selo e o "um bom comentário" com os três começos.
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        <ComunidadeAbas atual="/comunidade" />
        <AltoDaPagina
          titulo="Nossa turma"
          frase={copy.community}
          fala={['Nossa turma', copy.community]}
          numeros={<NumerosDaPagina />}
        />
        <nav aria-label="Onde a turma se encontra" className="grid gap-5 md:grid-cols-2">
          {PORTAS.filter((porta) => porta.href !== '/ranking').map(
            ({ href, title, icon: Icon, text }) => (
              <FaixaCartao
                key={href}
                visual="construtor"
                href={href}
                titulo={title}
                linha={seloDe(href) ?? text}
                parte={href === '/recados' ? 'pensa' : 'estudio'}
                icone={<Icon className="size-6" strokeWidth={2.25} aria-hidden />}
              />
            ),
          )}
        </nav>
        <section
          aria-labelledby="bom-comentario"
          className="fx-carta-plana flex flex-col gap-4 p-5 md:p-6"
        >
          <h2 id="bom-comentario" className="sz-display text-2xl">
            Um bom comentário ajuda a criar
          </h2>
          <p className="font-bold text-(--sz-ink-muted)">
            {bandVisual(band) === 'inventor'
              ? 'Fale de uma parte do projeto, não da pessoa, e conte o que você testou. Discordar pode: diga o motivo e leia a resposta. Sem nomes completos, fotos ou endereços.'
              : 'Diga do que gostou, dê uma ideia e pergunte algo. Sem nomes completos, fotos ou endereços.'}
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {comecosDoComentario(bandVisual(band)).map(({ rotulo: comeco }) => (
              <li
                key={comeco}
                className="rounded-full bg-(--sz-ground-alt) px-4 py-2 font-extrabold"
              >
                {comeco}
              </li>
            ))}
          </ul>
        </section>
      </KidsBand>
    )

  return (
    <>
      <KidsBand tone="creme">
        <AltoDaPagina
          titulo="Comunidade"
          frase={copy.community}
          fala={['Comunidade', copy.community]}
        />
        {creatorsNotInPlan(walls) ? null : <CommunityHeroBlock />}
      </KidsBand>

      <KidsBand tone="menta">
        <section aria-labelledby="turma-heading">
          <KidsSectionHeader
            id="turma-heading"
            title="Onde a turma se encontra"
            subtitle="Consulte os espaços disponíveis e as conversas com a equipe. Você escolhe o que compartilhar."
          />
          {/* 3 colunas só a partir de 1280px: com o menu de 268px, abaixo disso o selo
              "2 recados não lidos" não cabe ao lado do ladrilho. */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {PORTAS.filter((porta) => porta.href !== '/ranking').map(
              ({ href, title, icon, text, tom }) => (
                <Link key={href} href={href} prefetch={false} className="kid-pop">
                  <KidsFeatureCard
                    icon={icon}
                    title={title}
                    description={text}
                    badge={seloDe(href) ?? undefined}
                    color={`var(--tool-${tom})`}
                    ink={`var(--tool-${tom}-texto)`}
                    fg={`var(--tool-${tom}-fg)`}
                    seloInk={`var(--tool-${tom}-selo)`}
                    className="h-full"
                    footer={
                      <span className="flex items-center gap-2">
                        Abrir <ArrowRight className="size-4" aria-hidden />
                      </span>
                    }
                  />
                </Link>
              ),
            )}
          </div>
        </section>
      </KidsBand>

      <KidsBand tone="lilas">
        <KidsClosingCard
          icon={MessageCircleHeart}
          title="Um bom comentário ajuda a criar"
          description="Fale sobre o projeto com respeito a quem criou. Três coisas cabem em qualquer comentário:"
          chips={
            // Pílulas de 72px, canto de 18px e o ícone num quadradinho branco de 36px
            // com canto de 10px (medidas do modelo a 1440px).
            <ul className="grid w-full gap-4 md:grid-cols-3">
              {BOM_COMENTARIO.map(({ text, icon: Icon, fundo }) => (
                <li
                  key={text}
                  className={`flex min-h-[4.5rem] items-center gap-3 rounded-[1.125rem] px-[1.125rem] py-3 font-extrabold text-[0.9375rem] ${fundo}`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-[0.625rem] bg-card">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          }
        />
      </KidsBand>
    </>
  )
}
