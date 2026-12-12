import type { CreativeToolId } from '@sistemazero/core/journey'
import {
  Blocks,
  Box,
  Check,
  Lightbulb,
  Lock,
  Palette,
  Play,
  Undo2,
  Users,
  Volume2,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { FaiscaApoios } from '../faisca/faisca-apoios'
import {
  corDa,
  FAISCA_COR,
  FaiscaBloco,
  FaiscaBotao,
  FaiscaCabecalho,
  FaiscaEstrelas,
  type FaiscaParte,
  ZappyFala,
} from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { HomeRetry } from './home-retry'

/**
 * O Início da Faísca (proposta visual de 11/12/2026, pranchas P1 e P2). Uma decisão por tela:
 * o herói com a cena do que continuar (ou as boas-vindas do Zappy na primeira vez), as três partes
 * em blocos de cor e as criações da criança. O Zappy fala a instrução e tudo tem o Ouvir.
 */
export function FaiscaHome({
  greetName,
  model,
  creations,
  liveSlot,
  pintaAvailable,
}: {
  greetName: string | null
  model: ReturnType<typeof homeModel>
  creations: readonly HomeCreation[]
  liveSlot?: ReactNode
  pintaAvailable: boolean
}) {
  const greeting = greetName ? `Oi, ${greetName}!` : 'Oi!'
  const { state, primary } = model
  const fala =
    state === 'start' || !primary
      ? 'Eu sou o Zappy! Vamos fazer o gato andar?'
      : state === 'resume'
        ? `Vamos continuar? ${primary.title}.`
        : `O que vamos fazer agora? ${primary.title}.`
  return (
    <div className="flex flex-col gap-8">
      <FaiscaCabecalho
        titulo={greeting}
        fala={[greeting, fala, 'Aprender. Criar. Meu espaço.']}
        extra={<FaiscaApoios />}
      />
      {liveSlot}
      {model.hasReadFailure ? (
        <div role="status" className="kids-carta flex flex-col gap-3 p-5">
          <p className="font-bold text-lg">Algumas coisas não carregaram agora.</p>
          <HomeRetry />
        </div>
      ) : null}
      {state === 'start' || !primary ? (
        <BoasVindas primary={primary} fala={fala} pintaAvailable={pintaAvailable} />
      ) : (
        <Retomar primary={primary} fala={fala} resume={state === 'resume'} />
      )}
      <nav aria-label="Escolha o que fazer" className="grid gap-7 md:grid-cols-3">
        <FaiscaBloco
          href="/trilhas"
          parte="aprender"
          titulo="Aprender"
          desenho={<DesenhoTrilha />}
        />
        <FaiscaBloco href="/criar" parte="criar" titulo="Criar" desenho={<DesenhoFerramentas />} />
        <FaiscaBloco
          href="/perfil"
          parte="espaco"
          titulo="Meu espaço"
          desenho={<KidsMascot expression="happy" className="size-36" />}
        />
      </nav>
      {state === 'start' || !primary ? <Combinados /> : <SuasCriacoes creations={creations} />}
    </div>
  )
}

function Retomar({
  primary,
  fala,
  resume,
}: {
  primary: HomeAction
  fala: string
  resume: boolean
}) {
  const estrelas = primary.progress
    ? estrelasDoCurso(primary.progress.completedLessons, primary.progress.totalLessons)
    : null
  const arte =
    primary.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(900, 1010, 470) + brilho(1080, 390),
      pecas: [
        { id: 'estrela', x: 1080, y: 390, escala: 1.4 },
        { id: 'gato', x: 860, y: 440, escala: 2 },
      ],
    })
  return (
    <section
      aria-labelledby="faisca-retomar"
      className="fx-hero min-h-[26rem]"
      style={corDa('inicio')}
    >
      <div className="fx-hero-arte">
        <img src={arte} alt="" width={1180} height={600} />
      </div>
      <div className="relative flex min-h-[26rem] flex-col justify-between gap-6 p-6 md:p-8">
        <ZappyFala texto={fala} tamanho="size-32" className="max-w-2xl" />
        <div className="kids-carta flex w-fit max-w-full flex-wrap items-center gap-6 p-5 md:p-6">
          <div className="flex min-w-0 flex-col gap-2 text-(--sz-ink)">
            <span className="font-black text-(--sz-action) text-sm uppercase tracking-[0.08em]">
              {primary.kind === 'course'
                ? 'Curso'
                : primary.kind === 'creation'
                  ? 'Criação'
                  : 'Proposta'}
            </span>
            <h2 id="faisca-retomar" className="sz-display text-3xl">
              {primary.title}
            </h2>
            {estrelas !== null ? <FaiscaEstrelas acesas={estrelas} /> : null}
          </div>
          <FaiscaBotao
            href={primary.href}
            grande
            icone={<Play className="size-7" fill="currentColor" aria-hidden />}
          >
            {resume ? 'Continuar' : 'Abrir'}
          </FaiscaBotao>
        </div>
      </div>
    </section>
  )
}

function BoasVindas({
  primary,
  fala,
  pintaAvailable,
}: {
  primary: HomeAction | null
  fala: string
  pintaAvailable: boolean
}) {
  const arte = cenaComposta({
    fundo: 'praia',
    pecas: [
      { id: 'gato', x: 790, y: 430, escala: 2.6 },
      { id: 'estrela', x: 1060, y: 400, escala: 1.6 },
      { id: 'peixe', x: 1010, y: 540, escala: 1 },
    ],
  })
  return (
    <section aria-label="Boas-vindas" className="fx-hero min-h-[32rem]" style={corDa('inicio')}>
      <div className="fx-hero-arte">
        <img src={arte} alt="" width={1180} height={600} />
      </div>
      <div className="relative flex max-w-2xl flex-col gap-7 p-6 md:p-10">
        <ZappyFala texto={fala} pose="celebrating" tamanho="size-36" />
        <div className="flex flex-col items-start gap-4">
          <FaiscaBotao
            href={primary?.href ?? '/trilhas'}
            grande
            icone={<Play className="size-7" fill="currentColor" aria-hidden />}
          >
            Começar
          </FaiscaBotao>
          <FaiscaBotao
            href={pintaAvailable ? '/pinta' : '/criar'}
            grande
            branco
            icone={<Palette className="size-7" aria-hidden />}
          >
            {pintaAvailable ? 'Quero desenhar' : 'Quero criar'}
          </FaiscaBotao>
        </div>
      </div>
    </section>
  )
}

const COMBINADOS = [
  { Icone: Users, fundo: '#fff3c4', cor: '#8a5a00', texto: 'Um adulto fica com você.' },
  { Icone: Volume2, fundo: '#e2ebff', cor: '#1b5cf3', texto: 'Toque em Ouvir para escutar.' },
  { Icone: Undo2, fundo: '#dcf0e4', cor: '#0b7a54', texto: 'Errou? Dá para voltar.' },
] as const

function Combinados() {
  return (
    <ul className="m-0 grid list-none gap-5 p-0 lg:grid-cols-3 lg:gap-7">
      {COMBINADOS.map(({ Icone, fundo, cor, texto }) => (
        <li key={texto} className="kids-carta flex items-center gap-5 p-6">
          <span
            className="grid size-20 shrink-0 place-items-center rounded-[1.5rem]"
            style={{ background: fundo, color: cor }}
          >
            <Icone className="size-11" aria-hidden />
          </span>
          <p className="sz-display text-2xl leading-tight">{texto}</p>
        </li>
      ))}
    </ul>
  )
}

/** O selo de cada ferramenta nas miniaturas das criações. */
export const FAISCA_FERRAMENTA: Record<
  CreativeToolId,
  { Icone: typeof Palette; parte: FaiscaParte; nome: string }
> = {
  pinta: { Icone: Palette, parte: 'pinta', nome: 'Pinta' },
  molda: { Icone: Box, parte: 'molda', nome: 'Molda' },
  'estudio-completo': { Icone: Blocks, parte: 'estudio', nome: 'Estúdio' },
  pensa: { Icone: Lightbulb, parte: 'pensa', nome: 'Pensa' },
}

function SuasCriacoes({ creations }: { creations: readonly HomeCreation[] }) {
  if (!creations.length) return null
  return (
    <section aria-labelledby="faisca-criacoes" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <h2 id="faisca-criacoes" className="sz-display text-4xl">
          Suas criações
        </h2>
        <Link
          href="/criar"
          prefetch={false}
          className="ml-auto font-black text-(--sz-action) text-xl"
        >
          Ver todas
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {creations.slice(0, 4).map((creation) => {
          const ferramenta = creation.tool ? FAISCA_FERRAMENTA[creation.tool] : null
          const parte = ferramenta?.parte ?? 'criar'
          const Icone = ferramenta?.Icone ?? Check
          return (
            <li key={`${creation.href}|${creation.title}`}>
              <Link href={creation.href} prefetch={false} className="flex flex-col gap-3">
                {/* Marco C (C3b): a miniatura do trabalho é o principal do cartão; sem ela, o
                    ícone da ferramenta no bloco de cor. */}
                <span
                  className="fx-bloco grid aspect-[8/5] min-h-0 place-items-center"
                  style={
                    creation.coverImageUrl ? { ...corDa(parte), background: '#fff' } : corDa(parte)
                  }
                >
                  {creation.coverImageUrl ? (
                    <img
                      src={creation.coverImageUrl}
                      alt=""
                      className="size-full object-contain"
                      data-miniatura="imagem"
                    />
                  ) : (
                    <span className="fx-peca size-24 rounded-[1.6rem]">
                      {creation.tool ? (
                        <ToolArt tool={creation.tool} className="size-14" />
                      ) : (
                        <Icone
                          className="size-14"
                          style={{ color: FAISCA_COR[parte].cor }}
                          aria-hidden
                        />
                      )}
                    </span>
                  )}
                </span>
                <span className="px-1 font-bold text-base">{creation.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** O desenho do bloco Aprender: o caminho com o feito, o de agora e o que vem. */
function DesenhoTrilha() {
  return (
    <span aria-hidden className="flex items-center gap-2">
      <span className="grid size-14 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_5px_0_#b98100]">
        <Check className="size-8" strokeWidth={3.5} />
      </span>
      <span className="h-2 w-5 rounded-full bg-white/50" />
      <span className="grid size-20 place-items-center rounded-full border-[5px] border-white bg-(--sz-action) text-white shadow-[0_6px_0_var(--sz-action-step)]">
        <Play className="size-9" fill="currentColor" />
      </span>
      <span className="h-2 w-5 rounded-full bg-white/50" />
      <span className="grid size-12 place-items-center rounded-full bg-white/30 text-white">
        <Lock className="size-6" />
      </span>
    </span>
  )
}

/** O desenho do bloco Criar: as quatro ferramentas. */
function DesenhoFerramentas() {
  return (
    <span aria-hidden className="grid grid-cols-2 gap-3.5">
      {(['pinta', 'molda', 'estudio-completo', 'pensa'] as const).map((id) => {
        // Marco C (C7): a imagem aprovada de cada ferramenta no ladrilho branco.
        return (
          <span key={id} className="fx-peca fx-peca--plana size-20">
            <ToolArt tool={id} className="size-12" />
          </span>
        )
      })}
    </span>
  )
}
