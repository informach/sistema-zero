import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Blocks, ChevronRight, Palette, Play } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import type { LeagueMeView, MissionView } from '@/lib/types'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { FAISCA_COR, FaiscaBotao } from '../faisca/faisca-parts'
import { FAISCA_FERRAMENTA } from '../home/faisca-home'
import { HomeRetry } from '../home/home-retry'
import { KidsMascot } from '../mascot'
import {
  DiasCartao,
  ExploradorNumeros,
  LigaCartao,
  MissoesCartao,
  type ParteDaAula,
  PartesDaAula,
} from './explorador-parts'
import { JaMontouBlocos } from './ja-montou-blocos'

export interface ExploradorHomeNumeros {
  dias: number
  semana: readonly boolean[] | undefined
  hoje: number
  moedas: number | null
  xp: number
  mostrarDias: boolean
}

/**
 * O Início do Explorador (proposta visual de 11/12/2026, pranchas P1 e P2). Duas colunas como no
 * Duolingo: à esquerda o que fazer agora (a retomada com as partes da aula, ou as duas escolhas da
 * primeira vez) e as criações; à direita as missões, a liga e a semana dos dias seguidos. No topo,
 * os números que o Explorador já tem: dias seguidos, moedas e XP.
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
}) {
  const greeting = greetName ? `Oi, ${greetName}!` : 'Oi!'
  const { state, primary } = model
  const primeiraVez = state === 'start' || !primary
  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="sz-display text-5xl">{greeting}</h1>
        <ZappyOuvirButton
          textos={[
            greeting,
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
              <PrimeiraVez primary={primary} pintaAvailable={pintaAvailable} />
              {viewerId ? <JaMontouBlocos viewerId={viewerId} resposta={priorBlocks} /> : null}
            </>
          ) : primary ? (
            <Retomar primary={primary} partes={partes} resume={state === 'resume'} />
          ) : null}
          <SuasCriacoes creations={creations} />
        </div>
        {primeiraVez ? null : (
          <aside aria-label="Seu dia" className="flex flex-col gap-5 xl:w-[21.25rem] xl:shrink-0">
            <MissoesCartao missoes={missoes} />
            {rankingShown ? <LigaCartao liga={liga} /> : null}
            {numeros?.mostrarDias ? (
              <DiasCartao dias={numeros.dias} semana={numeros.semana} hoje={numeros.hoje} />
            ) : null}
          </aside>
        )}
      </div>
    </div>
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
  const arte =
    primary.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(820, 1060, 470) + brilho(1000, 410),
      pecas: [
        { id: 'estrela', x: 1000, y: 410, escala: 1.3 },
        { id: 'gato', x: 330, y: 440, escala: 1.9 },
      ],
    })
  const sobre =
    primary.kind === 'course'
      ? primary.progress
        ? `Curso · aula ${Math.min(primary.progress.completedLessons + 1, primary.progress.totalLessons)} de ${primary.progress.totalLessons}`
        : 'Curso'
      : primary.kind === 'creation'
        ? 'Sua criação'
        : primary.kind === 'activity'
          ? 'Atividade'
          : 'Proposta'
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
              <span className="fx-peca size-32" style={{ color: FAISCA_COR.pinta.cor }}>
                <Palette className="size-16" aria-hidden />
              </span>
            </span>
          }
        />
      </nav>
    </>
  )
}

function Escolha({
  href,
  titulo,
  frase,
  ferramenta,
  arte,
}: {
  href: string
  titulo: string
  frase: string
  ferramenta: 'estudio-completo' | 'pinta'
  arte: ReactNode
}) {
  const { Icone, parte } = FAISCA_FERRAMENTA[ferramenta]
  return (
    <Link
      href={href}
      prefetch={false}
      className="fx-carta flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
    >
      <span
        className="relative block h-56"
        style={{ background: ferramenta === 'pinta' ? '#efe9fe' : '#e2ebff' }}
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
      <span className="flex flex-col gap-1.5 p-6">
        <span className="sz-display text-3xl">{titulo}</span>
        <span className="font-bold text-(--sz-ink-muted)">{frase}</span>
      </span>
    </Link>
  )
}

function SuasCriacoes({ creations }: { creations: readonly HomeCreation[] }) {
  if (!creations.length) return null
  return (
    <section aria-labelledby="explorador-criacoes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <h2 id="explorador-criacoes" className="sz-display text-3xl">
          Suas criações
        </h2>
        <Link
          href="/criar"
          prefetch={false}
          className="ml-auto inline-flex min-h-11 items-center gap-1 font-black text-(--sz-action) text-lg"
        >
          Ver todas <ChevronRight className="size-5" strokeWidth={3} aria-hidden />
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
            <span
              className="fx-peca size-20 rounded-[1.4rem]"
              style={{ color: FAISCA_COR[parte].cor }}
            >
              <Icone className="size-10" aria-hidden />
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
