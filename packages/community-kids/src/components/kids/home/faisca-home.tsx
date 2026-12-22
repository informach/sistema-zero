import type { CreativeToolId } from '@sistemazero/core/journey'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import {
  Blocks,
  Box,
  Check,
  Lightbulb,
  Lock,
  Palette,
  Play,
  Sparkles,
  Undo2,
  Users,
  Volume2,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, Suspense } from 'react'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import type { MyCourseView } from '@/lib/types'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { FaiscaApoios } from '../faisca/faisca-apoios'
import { FaiscaPedacoNaoVeio } from '../faisca/faisca-estados'
import {
  corDa,
  FAISCA_COR,
  FaiscaBotao,
  FaiscaCabecalho,
  FaiscaEstrelas,
  type FaiscaParte,
  ZappyFala,
} from '../faisca/faisca-parts'
import { KidsAvatar } from '../kids-avatar'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { FaiscaPorta } from './faisca-porta'

/** Um pedaço do Início não veio (estados da Faísca, 16/12/2026). */
export const UMA_PARTE_NAO_VEIO = 'Uma parte não veio agora.'

/**
 * O Início da Faísca (proposta visual de 11/12/2026, redesenhado em 15/12/2026 pelo canvas
 * "Início da Faísca: estudo e proposta", opção A da Novidade). Uma decisão por tela: o herói com o
 * que continuar (texto de um lado, a cena do outro, o "Continuar" amarelo), as três portas (segurar
 * o dedo diz o nome), a prateleira das criações com o nome falado, UMA novidade por vez e o aviso
 * curto da família. Na primeira vez, as boas-vindas e os combinados, sem novidade.
 */
export function FaiscaHome({
  greetName,
  avatar,
  model,
  creations,
  liveSlot,
  pintaAvailable,
  novidade = null,
  avisoFamilia,
}: {
  greetName: string | null
  avatar?: ReactNode
  model: ReturnType<typeof homeModel>
  creations: readonly HomeCreation[]
  liveSlot?: ReactNode
  pintaAvailable: boolean
  /** O lançamento mais novo da faixa (fora o do "Continuar"): um cartão só, no lugar da lista. */
  novidade?: MyCourseView | null
  /** O aviso de que a família acompanha (só na sessão da criança). */
  avisoFamilia?: ReactNode
}) {
  const saudacao = saudacaoDoInicio('Oi', greetName)
  const { state, primary } = model
  const fala =
    state === 'start' || !primary
      ? primary
        ? `Eu sou o Zappy! Vamos começar? ${primary.title}.`
        : 'Eu sou o Zappy! Vamos brincar?'
      : state === 'resume'
        ? `Vamos continuar? ${primary.title}.`
        : `O que vamos fazer agora? ${primary.title}.`
  const primeiraVez = state === 'start' || !primary
  const avatarPadrao = <KidsAvatar className="size-full" />
  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <FaiscaCabecalho
        titulo={saudacao.titulo}
        saudacao={saudacao.catalogo}
        fala={[
          saudacao.texto,
          fala,
          'Aprender. Criar. Meu espaço.',
          ...(model.hasReadFailure ? [UMA_PARTE_NAO_VEIO] : []),
        ]}
        extra={<FaiscaApoios />}
      />
      {liveSlot}
      {model.hasReadFailure ? <FaiscaPedacoNaoVeio titulo={UMA_PARTE_NAO_VEIO} /> : null}
      {primeiraVez ? (
        <BoasVindas primary={primary} fala={fala} pintaAvailable={pintaAvailable} />
      ) : (
        <Retomar primary={primary} fala={fala} resume={state === 'resume'} />
      )}
      <nav aria-label="Escolha o que fazer" className="grid gap-5 md:grid-cols-3 md:gap-7">
        <FaiscaPorta
          href="/trilhas"
          parte="aprender"
          titulo="Aprender"
          desenho={<DesenhoTrilha />}
        />
        <FaiscaPorta href="/criar" parte="criar" titulo="Criar" desenho={<DesenhoFerramentas />} />
        <FaiscaPorta
          href="/perfil"
          parte="espaco"
          titulo="Meu espaço"
          desenho={
            <span className="grid size-36">
              <Suspense fallback={avatarPadrao}>{avatar ?? avatarPadrao}</Suspense>
            </span>
          }
        />
      </nav>
      {!primeiraVez && novidade ? <FaiscaNovidade course={novidade} /> : null}
      {primeiraVez ? <Combinados /> : <MinhasCriacoes creations={creations} />}
      {avisoFamilia}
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
  const pergunta = resume ? 'Vamos continuar?' : 'O que vamos fazer agora?'
  const acao = estrelas === 3 ? 'Rever' : resume ? 'Continuar' : 'Abrir'
  return (
    <section aria-labelledby="faisca-retomar" className="fx-hero" style={corDa('inicio')}>
      <div className="grid lg:min-h-[28rem] lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
        {/* A cena do que continuar: em cima no celular e no tablet, à direita no computador. No
            celular e no tablet o Zappy fala por uma pílula no canto da cena; no computador, na
            coluna do texto (como nas pranchas do canvas). Nada cobre a cena com cartão. */}
        <div className="relative h-48 sm:h-64 md:h-72 lg:order-2 lg:h-auto">
          <img
            src={arte}
            alt=""
            width={1180}
            height={600}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-1.5 text-(--sz-ink) shadow-[0_4px_0_rgb(0_0_0/0.18)] lg:hidden">
            <KidsMascot expression="speaking" className="size-11 shrink-0" />
            <p className="min-w-0 font-extrabold text-lg leading-tight">{pergunta}</p>
            <ZappyOuvirButton
              textos={[fala]}
              rotulo="Ouvir o Zappy"
              compacto
              className="fx-ouvir bg-[color-mix(in_oklab,var(--sz-action)_12%,white)]"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-6 md:p-8 lg:order-1 lg:gap-6 lg:p-10">
          <div className="hidden items-center gap-4 lg:flex">
            <KidsMascot expression="speaking" className="size-20 shrink-0 xl:size-24" />
            <div className="flex min-w-0 items-center gap-3 rounded-[1.5rem] bg-white py-3 pr-3 pl-5 text-(--sz-ink)">
              <p className="min-w-0 font-extrabold text-xl leading-tight xl:text-2xl">{pergunta}</p>
              <ZappyOuvirButton
                textos={[fala]}
                rotulo="Ouvir o Zappy"
                compacto
                className="fx-ouvir bg-[color-mix(in_oklab,var(--sz-action)_12%,white)]"
              />
            </div>
          </div>
          <h2
            id="faisca-retomar"
            className="sz-display fx-sombra break-words text-4xl leading-tight md:text-5xl"
          >
            {primary.title}
          </h2>
          <FaiscaBotao
            href={primary.href}
            grande
            amarelo
            className="w-full sm:w-auto sm:self-start"
            icone={<Play className="size-8" fill="currentColor" aria-hidden />}
          >
            {acao}
          </FaiscaBotao>
          {estrelas !== null ? (
            <div className="flex flex-wrap items-center gap-3 lg:mt-auto">
              <FaiscaEstrelas acesas={estrelas} paraGanhar className="size-9" />
              <span className="font-extrabold text-lg">{textoDasEstrelas(estrelas)}</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

/** O que as estrelas do curso querem dizer, em palavras (as apagadas são para ganhar). */
export function textoDasEstrelas(acesas: number, total = 3): string {
  if (acesas <= 0) return `${total} estrelas para ganhar`
  if (acesas >= total) return 'Todas as estrelas!'
  const falta = total - acesas
  return falta === 1 ? 'Falta 1 estrela' : `Faltam ${falta} estrelas`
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

/**
 * O cartão de uma criação, no Início e no Criar da Faísca. Marco C (C3b): a miniatura do trabalho é
 * o principal do cartão; sem ela, a imagem da ferramenta no bloco de cor. Com a miniatura, o selo
 * da ferramenta no canto diz onde ela foi feita. O nome tem o próprio Ouvir, com a voz do aparelho
 * (o nome foi a criança quem escreveu: `textoLivre`). Quem chama põe o cartão num item de lista
 * com `flex-col`.
 */
export function CriacaoLadrilho({ creation }: { creation: HomeCreation }) {
  const ferramenta = creation.tool ? FAISCA_FERRAMENTA[creation.tool] : null
  const parte = ferramenta?.parte ?? 'criar'
  const Icone = ferramenta?.Icone ?? Check
  return (
    <>
      <Link
        href={creation.href}
        prefetch={false}
        aria-label={creation.title}
        className="fx-bloco relative grid aspect-[4/3] min-h-0 place-items-center"
        style={creation.coverImageUrl ? { ...corDa(parte), background: '#fff' } : corDa(parte)}
      >
        {creation.coverImageUrl ? (
          <>
            <img
              src={creation.coverImageUrl}
              alt=""
              className="size-full object-cover"
              data-miniatura="imagem"
            />
            {ferramenta ? (
              <span
                aria-hidden
                className="absolute top-2.5 left-2.5 rounded-full px-3 py-1 font-extrabold text-sm text-white"
                style={{ background: FAISCA_COR[parte].cor }}
              >
                {ferramenta.nome}
              </span>
            ) : null}
          </>
        ) : (
          <span className="fx-peca size-24 rounded-[1.6rem]">
            {creation.tool ? (
              <ToolArt tool={creation.tool} className="size-14" />
            ) : (
              <Icone className="size-14" style={{ color: FAISCA_COR[parte].cor }} aria-hidden />
            )}
          </span>
        )}
      </Link>
      <div className="flex items-center gap-2">
        <span
          data-nome
          className="min-w-0 flex-1 truncate px-1 font-extrabold text-xl leading-snug"
        >
          {creation.title}
        </span>
        <ZappyOuvirButton
          textos={[creation.title]}
          rotulo={`Ouvir ${creation.title}`}
          textoLivre
          compacto
          className="fx-ouvir"
        />
      </div>
    </>
  )
}

function MinhasCriacoes({ creations }: { creations: readonly HomeCreation[] }) {
  return (
    <section aria-labelledby="faisca-criacoes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="faisca-criacoes" className="sz-display text-3xl md:text-4xl">
          Minhas criações
        </h2>
        <ZappyOuvirButton
          textos={['Minhas criações']}
          rotulo="Ouvir: Minhas criações"
          compacto
          className="fx-ouvir"
        />
        {creations.length ? (
          <Link
            href="/criar"
            prefetch={false}
            className="fx-botao fx-botao--branco ml-auto min-h-14 px-6 text-xl"
          >
            Ver todas
          </Link>
        ) : null}
      </div>
      {creations.length ? (
        // A prateleira: desliza para o lado no celular e no tablet; no computador, as quatro lado
        // a lado. Cada nome tem o próprio Ouvir, com a voz do aparelho (o nome foi a criança quem
        // escreveu: `textoLivre`).
        <ul className="relative m-0 flex list-none snap-x snap-mandatory gap-5 overflow-x-auto p-0 pt-1 pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {creations.slice(0, 4).map((creation) => (
            <li
              key={`${creation.href}|${creation.title}`}
              className="flex w-60 shrink-0 snap-start flex-col gap-3 lg:w-auto"
            >
              <CriacaoLadrilho creation={creation} />
            </li>
          ))}
        </ul>
      ) : (
        // Sem criações, a prateleira vira um cartão só, que leva ao Criar (estado do canvas).
        <Link
          href="/criar"
          prefetch={false}
          className="fx-bloco min-h-32 flex-row items-center gap-5 px-6 py-5 sm:max-w-xl"
          style={corDa('criar')}
        >
          <span aria-hidden className="fx-peca fx-peca--plana size-20 shrink-0">
            <Palette className="size-11" style={{ color: FAISCA_COR.criar.cor }} />
          </span>
          <span className="sz-display text-2xl leading-tight md:text-3xl">
            Faça sua primeira criação
          </span>
        </Link>
      )}
    </section>
  )
}

/**
 * A novidade (opção A do canvas de 15/12/2026): UM curso novo da faixa por vez, com a capa, o
 * nome grande, o Ouvir e o "Ver" claro (não amarelo, para não competir com o "Continuar"). O
 * cartão inteiro é o link; o Ouvir fica por cima dele. Substitui a lista "Últimos lançamentos" na
 * Faísca, que competia com o "Continuar" com três cartões de texto.
 */
function FaiscaNovidade({ course }: { course: MyCourseView }) {
  return (
    <section
      aria-labelledby="faisca-novidade"
      className="kids-carta relative flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap sm:gap-6 sm:p-4"
    >
      <span className="relative grid aspect-[5/3] w-28 shrink-0 place-items-center overflow-hidden rounded-[1rem] bg-(--sz-yellow-surface) sm:w-40 lg:w-52">
        {course.coverImageUrl ? (
          // Capa da autoria (URL externa) → <img> simples, como no cartão de curso.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.coverImageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <Sparkles className="size-12 text-[#8a5a00]" aria-hidden />
        )}
      </span>
      <div className="flex min-w-0 flex-1 basis-40 flex-col items-start gap-2">
        <h2
          id="faisca-novidade"
          className="rounded-full bg-(--sz-yellow) px-4 py-0.5 font-black text-(--sz-ink) text-base"
        >
          Novidade!
        </h2>
        <Link
          href={`/cursos/${encodeURIComponent(course.courseSlug)}?de=inicio`}
          prefetch={false}
          className="sz-display break-words text-2xl leading-tight after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] md:text-3xl"
        >
          {course.title}
        </Link>
      </div>
      <ZappyOuvirButton
        textos={[`Novidade! ${course.title}.`]}
        rotulo="Ouvir a novidade"
        compacto
        className="fx-ouvir relative z-10 bg-[color-mix(in_oklab,var(--sz-action)_12%,white)]"
      />
      <span
        aria-hidden
        className="hidden min-h-14 items-center rounded-[1.25rem] bg-[color-mix(in_oklab,var(--sz-action)_12%,white)] px-7 font-extrabold text-(--sz-action) text-xl shadow-[0_5px_0_color-mix(in_oklab,var(--sz-action)_28%,white)] sm:flex"
      >
        Ver
      </span>
    </section>
  )
}

/** O desenho do bloco Aprender: o caminho com o feito, o de agora e o que vem. */
function DesenhoTrilha() {
  return (
    <span aria-hidden className="flex items-center gap-2 lg:scale-[0.85] xl:scale-100">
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
