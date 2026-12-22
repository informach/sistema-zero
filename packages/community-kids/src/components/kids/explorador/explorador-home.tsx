import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import { Blocks, Play, Pointer } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import type { MetaDoDia } from '@/lib/meta-do-dia'
import type { TemaDoInventor } from '@/lib/temas-do-inventor'
import type { LeagueMeView, MissionView } from '@/lib/types'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { FAISCA_COR, FaiscaBotao } from '../faisca/faisca-parts'
import { FAISCA_FERRAMENTA } from '../home/faisca-home'
import { HomeRetry } from '../home/home-retry'
import { SeuDia } from '../home/seu-dia'
import { EscolhaDoTema } from '../inventor/escolha-do-tema'
import { HipoteseEmAberto } from '../inventor/hipotese-em-aberto'
import { PartesEmGrade } from '../inventor/inventor-inicio'
import { OQueJaFez } from '../inventor/o-que-ja-fez'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import {
  ExploradorNumeros,
  type ParteDaAula,
  PartesDaAula,
  PlanoDasPartes,
} from './explorador-parts'
import { JaMontouBlocos } from './ja-montou-blocos'

export interface ExploradorHomeNumeros {
  dias: number
  semana: readonly boolean[] | undefined
  hoje: number
  moedas: number | null
  xp: number
  mostrarDias: boolean
  /** A meta do dia do Inventor (o XP de hoje contra a meta); `null` sem a leitura. */
  meta?: MetaDoDia | null
}

/**
 * O Início do Explorador (proposta visual de 11/12/2026, pranchas P1 e P2). Duas colunas como no
 * Duolingo: à esquerda o que fazer agora (a retomada com as partes da aula, ou as duas escolhas da
 * primeira vez) e as criações; à direita as missões, a liga e a semana dos dias seguidos. No topo,
 * os números que o Explorador já tem: dias seguidos, moedas e XP.
 *
 * O Construtor (proposta de 11/12/2026, pranchas P1 e P2) usa a mesma tela um passo menor: "Olá",
 * sem o Ouvir, a retomada com o plano da aula em Feito, Fazendo e A fazer, três propostas na
 * primeira vez (a trilha, o Pinta e o Pensa) e a liga dizendo também quem desce.
 *
 * O Inventor (proposta de 11/12/2026, pranchas P1 e P2) usa a tela do Construtor: as partes da aula
 * em grade com o estado, a hipótese em aberto do diário de testes, a meta do dia em anel na coluna e,
 * na primeira vez, "O que você já fez?" com três respostas.
 */
export function ExploradorHome({
  greetName,
  model,
  creations,
  liveSlot,
  pintaAvailable,
  partes,
  numeros,
  missoes,
  liga,
  rankingShown,
  viewerId,
  priorBlocks,
  priorCode,
  projectTheme,
  faixa = 'explorador',
  pensaAvailable = false,
}: {
  greetName: string | null
  model: ReturnType<typeof homeModel>
  creations: readonly HomeCreation[]
  liveSlot?: ReactNode
  pintaAvailable: boolean
  /** As partes da aula de retomada (vazias quando não é um curso ou a leitura falhou). */
  partes: readonly ParteDaAula[]
  numeros: ExploradorHomeNumeros | null
  missoes: readonly MissionView[]
  liga: LeagueMeView | null
  rankingShown: boolean
  viewerId: string | null
  priorBlocks: boolean | undefined
  /** O "Já escrevi código" da primeira vez do Inventor. */
  priorCode?: boolean | undefined
  /** O tema do primeiro projeto do Inventor (prancha P2). */
  projectTheme?: TemaDoInventor | undefined
  faixa?: 'explorador' | 'construtor' | 'inventor'
  /** O Pensa liberado para a criança (a terceira proposta da primeira vez do Construtor). */
  pensaAvailable?: boolean
}) {
  const { state, primary } = model
  const primeiraVez = state === 'start' || !primary
  const construtor = faixa === 'construtor' || faixa === 'inventor'
  const inventor = faixa === 'inventor'
  const saudacao = saudacaoDoInicio(construtor ? 'Olá' : 'Oi', greetName)
  return (
    <div className="flex flex-col gap-7">
      {construtor ? (
        <header className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-[1_1_16rem]">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="sz-display text-4xl md:text-5xl">{saudacao.titulo}</h1>
              <ZappyOuvirButton
                textos={[saudacao.texto]}
                saudacao={saudacao.catalogo}
                compacto
                rotulo="Ouvir a saudação"
              />
            </div>
            <p className="mt-1 font-bold text-(--sz-ink-muted) text-lg">
              {inventor
                ? primeiraVez
                  ? kidsPlatformPresentation('inventor').startTitle
                  : kidsPlatformPresentation('inventor').resumeTitle
                : primeiraVez
                  ? 'Comece um projeto do seu jeito.'
                  : 'Continue seu projeto.'}
            </p>
          </div>
          {numeros ? (
            <ExploradorNumeros
              dias={numeros.dias}
              moedas={numeros.moedas}
              xp={numeros.xp}
              mostrarDias={numeros.mostrarDias}
            />
          ) : null}
        </header>
      ) : (
        <header className="flex flex-wrap items-center gap-4">
          <h1 className="sz-display text-5xl">{saudacao.titulo}</h1>
          <ZappyOuvirButton
            saudacao={saudacao.catalogo}
            textos={[
              saudacao.texto,
              primeiraVez
                ? 'Escolha uma experiência para começar.'
                : `Vamos continuar? ${primary?.title ?? ''}.`,
            ]}
            className="fx-ouvir px-5"
          />
          {numeros ? (
            <div className="ml-auto">
              <ExploradorNumeros
                dias={numeros.dias}
                moedas={numeros.moedas}
                xp={numeros.xp}
                mostrarDias={numeros.mostrarDias}
              />
            </div>
          ) : null}
        </header>
      )}
      {liveSlot}
      {model.hasReadFailure ? (
        <div role="status" className="fx-carta flex flex-col gap-3 p-5">
          <p className="font-bold text-lg">Algumas coisas não carregaram agora.</p>
          <HomeRetry />
        </div>
      ) : null}
      <div className="flex flex-col gap-7 xl:flex-row xl:items-start xl:gap-9">
        <div className="flex min-w-0 flex-1 flex-col gap-7">
          {primeiraVez ? (
            <>
              {construtor ? (
                <PrimeiraVezConstrutor
                  inventor={inventor}
                  primary={primary}
                  pintaAvailable={pintaAvailable}
                  pensaAvailable={pensaAvailable}
                />
              ) : (
                <PrimeiraVez primary={primary} pintaAvailable={pintaAvailable} />
              )}
              {viewerId && inventor ? (
                <>
                  <OQueJaFez viewerId={viewerId} priorBlocks={priorBlocks} priorCode={priorCode} />
                  <EscolhaDoTema viewerId={viewerId} tema={projectTheme} />
                </>
              ) : viewerId ? (
                <JaMontouBlocos viewerId={viewerId} resposta={priorBlocks} faixa={faixa} />
              ) : null}
            </>
          ) : primary ? (
            construtor ? (
              <RetomarConstrutor
                primary={primary}
                partes={partes}
                resume={state === 'resume'}
                inventor={inventor}
                viewerId={viewerId}
              />
            ) : (
              <Retomar primary={primary} partes={partes} resume={state === 'resume'} />
            )
          ) : null}
          <SuasCriacoes creations={creations} construtor={construtor} />
        </div>
        {primeiraVez ? null : (
          // Marco C (C2): um cartão só, "Seu dia" (a sequência, as missões e a liga). No Inventor, a
          // meta do dia em anel entra junto da sequência (decisão da dona, 12/12).
          <SeuDia
            dias={
              numeros?.mostrarDias
                ? { dias: numeros.dias, semana: numeros.semana, hoje: numeros.hoje }
                : null
            }
            missoes={missoes}
            liga={rankingShown ? liga : null}
            meta={inventor ? (numeros?.meta ?? null) : null}
          />
        )}
      </div>
    </div>
  )
}

/** A arte da retomada: a capa do curso ou a cena da praia. */
function arteDaRetomada(primary: HomeAction): string {
  return (
    primary.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(820, 1060, 470) + brilho(1000, 410),
      pecas: [
        { id: 'estrela', x: 1000, y: 410, escala: 1.3 },
        { id: 'gato', x: 330, y: 440, escala: 1.9 },
      ],
    })
  )
}

function sobreDaRetomada(primary: HomeAction): string {
  return primary.kind === 'course'
    ? primary.progress
      ? `Curso · aula ${Math.min(primary.progress.completedLessons + 1, primary.progress.totalLessons)} de ${primary.progress.totalLessons}`
      : 'Curso'
    : primary.kind === 'creation'
      ? 'Sua criação'
      : primary.kind === 'activity'
        ? 'Atividade'
        : 'Proposta'
}

/** A retomada do Construtor: a arte ao lado e o plano da aula em Feito, Fazendo e A fazer. */
function RetomarConstrutor({
  primary,
  partes,
  resume,
  inventor = false,
  viewerId = null,
}: {
  primary: HomeAction
  partes: readonly ParteDaAula[]
  resume: boolean
  /** O Inventor: a hipótese em aberto e as partes em grade embaixo do cartão. */
  inventor?: boolean
  viewerId?: string | null
}) {
  return (
    <section
      aria-labelledby="construtor-retomar"
      className="fx-carta flex flex-col overflow-hidden"
    >
      <div className="flex flex-col md:flex-row">
        <div className="h-48 shrink-0 md:h-auto md:w-[18rem]">
          <img
            src={arteDaRetomada(primary)}
            alt=""
            className="size-full object-cover"
            width={600}
            height={600}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
          <span
            className={
              inventor
                ? 'font-black text-[#4b2a9a] text-sm uppercase tracking-[0.06em]'
                : 'font-black text-[#0b7a54] text-sm uppercase tracking-[0.06em]'
            }
          >
            {sobreDaRetomada(primary)}
          </span>
          <h2 id="construtor-retomar" className="sz-display text-3xl">
            {primary.title}
          </h2>
          {primary.description ? (
            <p className="font-bold text-(--sz-ink-muted)">{primary.description}</p>
          ) : null}
          {inventor ? <HipoteseEmAberto viewerId={viewerId} /> : <PlanoDasPartes partes={partes} />}
          <FaiscaBotao
            href={primary.href}
            grande
            className={
              inventor ? 'fx-botao--in mt-auto self-start' : 'fx-botao--co mt-auto self-start'
            }
            icone={<Play className="size-5" fill="currentColor" aria-hidden />}
          >
            {resume ? (inventor ? 'Continuar o teste' : 'Continuar') : 'Começar'}
          </FaiscaBotao>
        </div>
      </div>
      {inventor && partes.length ? (
        <div className="border-(--sz-line) border-t-2 bg-(--sz-ground-alt) p-4">
          <PartesEmGrade partes={partes} />
        </div>
      ) : null}
    </section>
  )
}

function Retomar({
  primary,
  partes,
  resume,
}: {
  primary: HomeAction
  partes: readonly ParteDaAula[]
  resume: boolean
}) {
  const arte = arteDaRetomada(primary)
  const sobre = sobreDaRetomada(primary)
  return (
    <section
      aria-labelledby="explorador-retomar"
      className="fx-carta flex flex-col overflow-hidden"
    >
      <div className="relative h-56 md:h-64">
        <img src={arte} alt="" className="size-full object-cover" width={1180} height={600} />
        <span className="absolute top-5 left-5 rounded-full bg-[#0f1a33]/75 px-4 py-2 font-black text-sm text-white uppercase tracking-[0.06em]">
          {sobre}
        </span>
      </div>
      <div className="flex flex-col gap-5 p-6 md:p-7">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h2 id="explorador-retomar" className="sz-display text-3xl md:text-4xl">
              {primary.title}
            </h2>
            {primary.description ? (
              <p className="mt-1 font-bold text-(--sz-ink-muted) text-lg">{primary.description}</p>
            ) : null}
          </div>
          <ZappyOuvirButton
            textos={[primary.title, primary.description ?? '']}
            rotulo="Ouvir"
            className="fx-ouvir shrink-0"
          />
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <PartesDaAula partes={partes} />
          <FaiscaBotao
            href={primary.href}
            grande
            className="fx-botao--ex ml-auto"
            icone={<Play className="size-6" fill="currentColor" aria-hidden />}
          >
            {resume ? 'Continuar' : 'Começar'}
          </FaiscaBotao>
        </div>
      </div>
    </section>
  )
}

function PrimeiraVez({
  primary,
  pintaAvailable,
}: {
  primary: HomeAction | null
  pintaAvailable: boolean
}) {
  // A primeira escolha é a etapa sugerida da trilha (curso ou atividade); uma ferramenta sugerida
  // (sem trilha) já é a segunda escolha, então a primeira leva à trilha.
  const trilha =
    primary &&
    (primary.kind === 'course' || primary.kind === 'activity' || primary.kind === 'track')
      ? primary
      : null
  const cenaEstudio = cenaComposta({
    fundo: 'praia',
    extras: casas(700, 1060, 470),
    pecas: [
      { id: 'gato', x: 420, y: 440, escala: 2.2 },
      { id: 'estrela', x: 980, y: 420, escala: 1.4 },
    ],
  })
  return (
    <>
      <section
        aria-labelledby="explorador-comecar"
        className="fx-carta flex flex-wrap items-center gap-6 p-6 md:p-8"
      >
        <KidsMascot expression="celebrating" className="size-24 shrink-0 md:size-36" />
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-3">
          <h2 id="explorador-comecar" className="sz-display text-3xl md:text-4xl">
            Escolha uma experiência para começar
          </h2>
          <p className="font-bold text-(--sz-ink-muted) text-xl">
            Você vê um exemplo, muda uma parte e testa. Depois conta o que aconteceu.
          </p>
        </div>
      </section>
      <nav aria-label="Escolha como começar" className="grid gap-6 md:grid-cols-2">
        <Escolha
          href={trilha ? trilha.href : '/trilhas'}
          titulo={trilha ? trilha.title : 'Começar a trilha'}
          frase="Aprender · veja um exemplo, mude uma parte e teste"
          ferramenta="estudio-completo"
          arte={<img src={cenaEstudio} alt="" className="size-full object-cover" />}
        />
        <Escolha
          href={pintaAvailable ? '/pinta' : '/criar'}
          titulo={pintaAvailable ? 'Desenhar um personagem' : 'Criar do seu jeito'}
          frase={
            pintaAvailable
              ? 'Pinta · desenhe e depois use no seu jogo'
              : 'Escolha uma ferramenta e mude uma parte'
          }
          ferramenta="pinta"
          arte={
            <span className="grid size-full place-items-center">
              <span className="fx-peca fx-peca--plana size-32">
                <ToolArt tool="pinta" className="size-20" />
              </span>
            </span>
          }
        />
      </nav>
    </>
  )
}

/**
 * A primeira vez do Construtor (prancha P2): a proposta da faixa com o Zappy e três projetos
 * pequenos para escolher, cada um com o que a criança faz nele.
 */
function PrimeiraVezConstrutor({
  primary,
  pintaAvailable,
  pensaAvailable,
  inventor = false,
}: {
  primary: HomeAction | null
  pintaAvailable: boolean
  pensaAvailable: boolean
  /** O Inventor: a frase da faixa e o Zappy falando da versão pequena (prancha P2). */
  inventor?: boolean
}) {
  const trilha =
    primary &&
    (primary.kind === 'course' || primary.kind === 'activity' || primary.kind === 'track')
      ? primary
      : null
  const cenaEstudio = cenaComposta({
    fundo: 'praia',
    extras: casas(700, 1060, 470),
    pecas: [
      { id: 'gato', x: 420, y: 440, escala: 2.2 },
      { id: 'estrela', x: 980, y: 420, escala: 1.4 },
    ],
  })
  return (
    <>
      <section
        aria-labelledby="construtor-comecar"
        className="fx-carta flex flex-wrap items-center gap-5 p-6"
      >
        <KidsMascot expression="happy" className="size-24 shrink-0" />
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2">
          <h2 id="construtor-comecar" className="sz-display text-3xl">
            {inventor
              ? 'Primeiro a gente faz uma versão pequena que funciona'
              : 'Conheça a proposta, organize as partes e teste uma escolha sua'}
          </h2>
          <p className="font-bold text-(--sz-ink-muted) text-lg">
            {inventor
              ? kidsPlatformPresentation('inventor').startDescription
              : 'Escolha um projeto pequeno. Você monta uma versão que funciona e depois melhora.'}
          </p>
        </div>
      </section>
      <nav
        aria-label="Escolha como começar"
        className={pensaAvailable ? 'grid gap-5 md:grid-cols-3' : 'grid gap-5 md:grid-cols-2'}
      >
        <Escolha
          href={trilha ? trilha.href : '/trilhas'}
          titulo={trilha ? trilha.title : 'Começar a trilha'}
          frase="Monte uma versão pequena e teste uma regra."
          etiqueta="Primeiro projeto"
          ferramenta="estudio-completo"
          baixa
          arte={<img src={cenaEstudio} alt="" className="size-full object-cover" />}
        />
        <Escolha
          href={pintaAvailable ? '/pinta' : '/criar'}
          titulo={pintaAvailable ? 'Personagem animado' : 'Criar do seu jeito'}
          frase={
            pintaAvailable
              ? 'Desenhe o herói em quadros e use no seu jogo.'
              : 'Escolha uma ferramenta e organize as partes.'
          }
          etiqueta="Arte"
          ferramenta="pinta"
          baixa
          arte={
            <span className="grid size-full place-items-center">
              <span className="fx-peca fx-peca--plana size-24">
                <ToolArt tool="pinta" className="size-16" />
              </span>
            </span>
          }
        />
        {pensaAvailable ? (
          <Escolha
            href="/pensa"
            titulo="Plano do meu jogo"
            frase="Organize as partes antes de montar."
            etiqueta="Plano"
            ferramenta="pensa"
            baixa
            arte={
              <span className="grid size-full place-items-center">
                <span className="fx-peca fx-peca--plana size-24">
                  <ToolArt tool="pensa" className="size-16" />
                </span>
              </span>
            }
          />
        ) : null}
      </nav>
    </>
  )
}

const FUNDO_DA_ESCOLHA = {
  'estudio-completo': '#e2ebff',
  pinta: '#efe9fe',
  pensa: '#fff1de',
} as const

function Escolha({
  href,
  titulo,
  frase,
  ferramenta,
  arte,
  etiqueta,
  baixa = false,
}: {
  href: string
  titulo: string
  frase: string
  ferramenta: 'estudio-completo' | 'pinta' | 'pensa'
  arte: ReactNode
  /** O selo acima do título (Construtor). */
  etiqueta?: string
  /** A arte mais baixa (as três escolhas do Construtor). */
  baixa?: boolean
}) {
  const { Icone, parte } = FAISCA_FERRAMENTA[ferramenta]
  return (
    <Link
      href={href}
      prefetch={false}
      className="fx-carta flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
    >
      <span
        className={baixa ? 'relative block h-40' : 'relative block h-56'}
        style={{ background: FUNDO_DA_ESCOLHA[ferramenta] }}
      >
        {arte}
        <span
          aria-hidden
          className="absolute top-4 left-4 grid size-12 place-items-center rounded-[0.875rem] text-white shadow-[0_3px_0_rgb(0_0_0/0.2)]"
          style={{ background: FAISCA_COR[parte].cor }}
        >
          <Icone className="size-6" />
        </span>
      </span>
      <span className={baixa ? 'flex flex-col gap-1.5 p-5' : 'flex flex-col gap-1.5 p-6'}>
        {etiqueta ? (
          <span className="self-start rounded-full bg-(--sz-ground-alt) px-3 py-1 font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
            {etiqueta}
          </span>
        ) : null}
        <span className={baixa ? 'sz-display text-2xl' : 'sz-display text-3xl'}>{titulo}</span>
        <span className="font-bold text-(--sz-ink-muted)">{frase}</span>
      </span>
    </Link>
  )
}

function SuasCriacoes({
  creations,
  construtor,
}: {
  creations: readonly HomeCreation[]
  construtor: boolean
}) {
  if (!creations.length) return null
  return (
    <section aria-labelledby="explorador-criacoes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <h2 id="explorador-criacoes" className="sz-display text-3xl">
          {construtor ? 'Meus projetos' : 'Minhas criações'}
        </h2>
        <Link
          href="/criar"
          prefetch={false}
          className="ml-auto inline-flex min-h-11 items-center gap-1 font-black text-(--sz-action) text-lg"
        >
          {construtor ? 'Meu acervo' : 'Ver todas'}{' '}
          <Pointer className="size-5" strokeWidth={2.5} aria-hidden />
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-3">
        {creations.slice(0, 3).map((creation) => (
          <li key={`${creation.href}|${creation.title}`}>
            <Miniatura creation={creation} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A miniatura de uma criação: a imagem guardada, ou a cor da ferramenta com o ícone. */
export function Miniatura({ creation }: { creation: HomeCreation }) {
  const ferramenta = creation.tool ? FAISCA_FERRAMENTA[creation.tool] : null
  const parte = ferramenta?.parte ?? 'criar'
  const Icone = ferramenta?.Icone ?? Blocks
  return (
    <Link href={creation.href} prefetch={false} className="flex flex-col gap-2.5">
      <span className="fx-carta relative block aspect-[8/5] overflow-hidden">
        {creation.coverImageUrl ? (
          <img src={creation.coverImageUrl} alt="" className="size-full bg-white object-contain" />
        ) : (
          <span className="grid size-full place-items-center bg-(--sz-surface-2)">
            <span className="fx-peca size-20 rounded-[1.4rem]">
              {creation.tool ? (
                <ToolArt tool={creation.tool} className="size-12" />
              ) : (
                <Icone className="size-10" style={{ color: FAISCA_COR[parte].cor }} aria-hidden />
              )}
            </span>
          </span>
        )}
        <span
          aria-hidden
          className="absolute top-2.5 left-2.5 grid size-10 place-items-center rounded-xl text-white shadow-[0_3px_0_rgb(0_0_0/0.2)]"
          style={{ background: FAISCA_COR[parte].cor }}
        >
          <Icone className="size-5" />
        </span>
      </span>
      <span className="px-1 font-extrabold text-lg">{creation.title}</span>
    </Link>
  )
}
