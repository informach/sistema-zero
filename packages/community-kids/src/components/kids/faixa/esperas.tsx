'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  APARECE_DEPOIS,
  CartaoDeEspera,
  PaginaDaRetomada,
  Pontinhos,
  type RetomarAulaProps,
  RetomarAulaSobria,
  useDemorando,
} from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import {
  FRASE_DA_ESPERA,
  type MomentoDaEspera,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Gamepad2, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { type BandTheme, bandTheme, bandVisual, jeitoPequeno, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { ChameUmAdulto } from '../faisca/chame-um-adulto'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { CenaDaEspera, CenaDasEstrelas, CenaDoCaminho, type FaixaDaCena } from './cenas-de-espera'

/**
 * As esperas, as demoras e as falhas das sete faixas (proposta do Explorador, 24/12/2026, no lugar
 * dos textos soltos): da Faísca ao Inventor, a cena com o Zappy, cada faixa com a sua altura; do
 * Arquiteto em diante, o cartão sóbrio. Sem faixa conhecida, a cena do Construtor.
 *
 * ⚠️ O Ouvir daqui só lê frases FIXAS da plataforma (elas vão ao serviço de voz).
 */

const TITULO_DA_FAIXA: Readonly<Record<FaixaDaCena, string>> = {
  faisca: 'text-3xl sm:text-[2.75rem] lg:text-5xl',
  explorador: 'text-[1.75rem] sm:text-4xl lg:text-[2.75rem]',
  construtor: 'text-2xl sm:text-3xl lg:text-[2.25rem]',
  inventor: 'text-xl sm:text-2xl lg:text-[2rem]',
}

const CARTAO =
  'kids-carta mx-auto flex w-full max-w-[58.75rem] flex-col gap-5 p-3.5 sm:gap-6 sm:p-6'

const DEMORA = 'Está demorando um pouco.'
const DEMORA_DETALHE = 'Pode ser a internet. O que você fez continua guardado.'

/** A cor de cada momento: os pontinhos e o cartão da ferramenta. */
const COR_DO_MOMENTO: Readonly<Record<MomentoDaEspera, FaiscaParte>> = {
  pinta: 'pinta',
  molda: 'molda',
  cenarios: 'molda',
  pensa: 'pensa',
  estudio: 'estudio',
  jogo: 'estudio',
  atividade: 'aprender',
  mapa: 'aprender',
  livro: 'espaco',
  personagem: 'espaco',
  quarto: 'espaco',
  oficina: 'rosa',
  pecas: 'estudio',
  confere: 'estudio',
}

const FERRAMENTA_DA_ARTE = {
  pinta: 'pinta',
  molda: 'molda',
  cenarios: 'molda',
  pensa: 'pensa',
  estudio: 'estudio-completo',
} as const

function faixaDaCena(faixa: AgeBand | null): FaixaDaCena {
  return bandVisual(faixa) ?? 'construtor'
}

function classeDoBotao(faixa: FaixaDaCena) {
  const tamanho = tamanhoFx(faixa)
  return cn('fx-botao', jeitoPequeno(faixa) && 'fx-botao--g', tamanho && `fx-botao--${tamanho}`)
}

/** "Tentar de novo" e a saída: chamar um adulto nas faixas pequenas, voltar nas outras. */
function Saidas({
  faixa,
  tentarDeNovo,
  voltar,
}: {
  faixa: FaixaDaCena
  tentarDeNovo: () => void
  /** O curso, na retomada. Sem ele, volta para a página de antes. */
  voltar?: string
}) {
  const classe = classeDoBotao(faixa)
  const branco = cn(classe, 'fx-botao--branco')
  return (
    <div className="flex flex-wrap gap-3 px-2 pb-1.5 max-sm:flex-col sm:gap-4">
      <button type="button" onClick={tentarDeNovo} className={classe} style={corDa('estudio')}>
        <RefreshCw className="size-6" strokeWidth={2.75} aria-hidden />
        Tentar de novo
      </button>
      {jeitoPequeno(faixa) ? (
        <ChameUmAdulto branco className={classe} />
      ) : voltar ? (
        <Link href={voltar} prefetch={false} className={branco}>
          <ArrowLeft className="size-5" strokeWidth={2.75} aria-hidden />
          Voltar para o curso
        </Link>
      ) : (
        <button type="button" onClick={() => window.history.back()} className={branco}>
          <ArrowLeft className="size-5" strokeWidth={2.75} aria-hidden />
          Voltar
        </button>
      )}
    </div>
  )
}

/** A frase grande com os pontinhos, o detalhe e o Ouvir. */
function Frase({
  faixa,
  titulo,
  detalhe,
  pontinhos = false,
}: {
  faixa: FaixaDaCena
  titulo: string
  detalhe?: string | null
  pontinhos?: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-2 pb-1.5 text-center sm:flex-row sm:text-left">
      <div className="min-w-0 flex-1">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:gap-5">
          <h2 className={cn('sz-display m-0 leading-tight', TITULO_DA_FAIXA[faixa])}>{titulo}</h2>
          {pontinhos ? <Pontinhos className="h-7 w-14 text-(--fx-cor,var(--sz-action))" /> : null}
        </div>
        {detalhe ? (
          <p className="m-0 mt-1 font-extrabold text-(--sz-ink-muted) text-lg sm:text-xl">
            {detalhe}
          </p>
        ) : null}
      </div>
      <ZappyOuvirButton
        textos={detalhe ? [titulo, detalhe] : [titulo]}
        compacto={!jeitoPequeno(faixa)}
        className="fx-ouvir shrink-0"
      />
    </div>
  )
}

function FiguraSobria({ momento, capa }: { momento: MomentoDaEspera; capa?: string | null }) {
  if (capa)
    return (
      <img src={capa} alt="" className="h-28 w-40 shrink-0 rounded-2xl bg-muted object-cover" />
    )
  const arte = momento in FERRAMENTA_DA_ARTE
  return (
    <span
      aria-hidden
      className="grid size-24 shrink-0 place-items-center rounded-[1.6rem] bg-muted text-primary"
    >
      {arte ? (
        <ToolArt
          tool={FERRAMENTA_DA_ARTE[momento as keyof typeof FERRAMENTA_DA_ARTE]}
          className="size-14"
        />
      ) : (
        <Gamepad2 className="size-12" strokeWidth={2.2} />
      )}
    </span>
  )
}

/** O detalhe do cartão sóbrio, onde ele acrescenta algo. */
function detalheSobrio(momento: MomentoDaEspera, tema: BandTheme): string | null {
  if (momento === 'jogo') return 'A primeira vez pode levar alguns segundos.'
  if (momento === 'atividade')
    return tema === 'realizador' ? null : 'Suas respostas ficam guardadas a cada etapa.'
  if (momento in FERRAMENTA_DA_ARTE) return 'Seus projetos ficam guardados na sua conta.'
  return null
}

function Linha({
  faixa,
  frase,
  momento,
}: {
  faixa: AgeBand | null
  frase: string
  momento: MomentoDaEspera
}) {
  const comZappy = momento === 'confere' && faixa !== 'visionario' && faixa !== 'realizador'
  return (
    <div
      role="status"
      aria-busy="true"
      data-espera="linha"
      className="flex items-center gap-3 py-2 font-extrabold text-(--sz-ink) text-lg"
      style={corDa(COR_DO_MOMENTO[momento])}
    >
      {comZappy ? <KidsMascot expression="thinking" className="size-16 shrink-0" /> : null}
      <span>{frase}</span>
      <Pontinhos className="text-(--fx-cor)" />
    </div>
  )
}

/**
 * A espera de um editor, de um jogo ou de um pedaço da tela. `tela`: o cartão com a cena no meio;
 * `parte`: a cena sem cartão, dentro de um bloco que já tem o dele; `linha`: só a frase.
 */
export function EsperaDaPlataforma({
  faixa: faixaCompleta,
  momento = 'jogo',
  frase,
  lugar = 'tela',
  capa,
  tentarDeNovo = () => window.location.reload(),
}: {
  faixa: AgeBand | null
  momento?: MomentoDaEspera
  frase?: string
  lugar?: 'tela' | 'parte' | 'linha'
  capa?: string | null
  tentarDeNovo?: () => void
}) {
  const demorando = useDemorando()
  const texto = frase ?? FRASE_DA_ESPERA[momento]
  if (lugar === 'linha') return <Linha faixa={faixaCompleta} frase={texto} momento={momento} />
  const tema = bandTheme(faixaCompleta)
  const moldura = lugar === 'tela' ? 'grid w-full flex-1 place-items-center p-3 sm:p-6' : 'w-full'
  if (tema)
    return (
      <div className={cn(moldura, lugar === 'tela' && 'min-h-[60dvh]')}>
        <CartaoDeEspera
          titulo={demorando ? 'Está demorando mais que o normal' : texto}
          detalhe={
            demorando
              ? 'Pode ser a sua internet. Seu trabalho continua guardado.'
              : detalheSobrio(momento, tema)
          }
          figura={<FiguraSobria momento={momento} capa={capa} />}
          partes={6}
          acoes={demorando ? <BotoesSobrios tentarDeNovo={tentarDeNovo} /> : null}
          className={cn('kids-carta', lugar === 'parte' && 'max-w-none')}
        />
      </div>
    )
  const faixa = faixaDaCena(faixaCompleta)
  // Dentro de um bloco a cena é a de uma faixa mais baixa: o miolo não vira uma página.
  const daCena: FaixaDaCena =
    lugar === 'parte' ? (jeitoPequeno(faixa) ? 'construtor' : 'inventor') : faixa
  return (
    <div
      role="status"
      aria-busy="true"
      data-espera={demorando ? 'demorando' : 'esperando'}
      data-espera-momento={momento}
      className={cn(moldura, APARECE_DEPOIS, 'text-(--sz-ink)')}
      style={corDa(COR_DO_MOMENTO[momento])}
    >
      <div className={lugar === 'tela' ? CARTAO : 'flex w-full flex-col gap-4 p-3'}>
        <CenaDaEspera momento={momento} faixa={daCena} capa={capa} />
        <Frase
          faixa={daCena}
          titulo={demorando ? DEMORA : texto}
          detalhe={demorando ? DEMORA_DETALHE : null}
          pontinhos
        />
        {demorando ? <Saidas faixa={faixa} tentarDeNovo={tentarDeNovo} /> : null}
      </div>
    </div>
  )
}

function BotoesSobrios({ tentarDeNovo }: { tentarDeNovo: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={tentarDeNovo}
        className="sz-btn-gradient min-h-11 gap-2 px-5 text-base"
      >
        <RefreshCw className="size-4" aria-hidden />
        Tentar de novo
      </button>
      <button
        type="button"
        onClick={() => window.history.back()}
        className="sz-btn-gradient sz-btn-contorno min-h-11 gap-2 px-5 text-base"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar
      </button>
    </>
  )
}

/** Não abriu: a cena apagada, com o Zappy dormindo, o que continua guardado e o que fazer. */
export function NaoAbriuNaPlataforma({
  faixa: faixaCompleta,
  titulo,
  detalhe,
  tentarDeNovo,
  acoes,
}: {
  faixa: AgeBand | null
  titulo: string
  detalhe?: string | null
  tentarDeNovo: () => void
  /** Outras saídas da tela que falhou. */
  acoes?: ReactNode
}) {
  if (bandTheme(faixaCompleta))
    return (
      <div className="grid min-h-full w-full flex-1 place-items-center p-3 sm:p-6">
        <CartaoDeEspera
          titulo={titulo}
          detalhe={detalhe}
          semLinha
          falhou
          acoes={
            <>
              <BotoesSobrios tentarDeNovo={tentarDeNovo} />
              {acoes}
            </>
          }
          className="kids-carta"
        />
      </div>
    )
  const faixa = faixaDaCena(faixaCompleta)
  return (
    <div
      role="alert"
      data-espera="falhou"
      className="grid min-h-full w-full flex-1 place-items-center p-3 text-(--sz-ink) sm:p-6"
    >
      <div className={CARTAO}>
        <CenaDasEstrelas faixa={faixa} falha="sleeping" />
        <Frase faixa={faixa} titulo={titulo} detalhe={detalhe} />
        <Saidas faixa={faixa} tentarDeNovo={tentarDeNovo} />
        {acoes}
      </div>
    </div>
  )
}

const RETOMAR: Readonly<Record<FaixaDaCena, Readonly<{ frase: string; falha: string }>>> = {
  faisca: { frase: 'Achando onde você parou', falha: 'Não achei onde você parou.' },
  explorador: { frase: 'Achando onde você parou', falha: 'Não achei onde você parou.' },
  construtor: {
    frase: 'Achando a parte em que você parou',
    falha: 'Não encontrei a parte em que você parou.',
  },
  inventor: {
    frase: 'Buscando a parte em que você parou',
    falha: 'Não encontrei a parte em que você parou.',
  },
}
const RETOMAR_SOBRIO: Readonly<Record<BandTheme, string>> = {
  arquiteto: 'Voltando para a parte em que você parou',
  visionario: 'Retomando de onde você parou',
  realizador: 'Retomando sua aula de onde você parou',
}

/** A aula lendo de onde a pessoa parou: o Zappy acende o caminho das partes enquanto ela abre. */
export function RetomarNaPlataforma({
  faixa: faixaCompleta,
  ...props
}: RetomarAulaProps & { faixa: AgeBand | null }) {
  const demorando = useDemorando() && props.estado === 'lendo'
  const tema = bandTheme(faixaCompleta)
  if (tema)
    return (
      <RetomarAulaSobria
        {...props}
        titulo={RETOMAR_SOBRIO[tema]}
        capa={tema === 'realizador' ? null : props.capa}
        figura={
          tema === 'arquiteto' ? (
            <KidsMascot expression="happy" className="size-20 shrink-0" />
          ) : null
        }
        className="kids-carta"
      />
    )
  const faixa = faixaDaCena(faixaCompleta)
  const falhou = props.estado === 'falhou'
  const { frase, falha } = RETOMAR[faixa]
  const pequena = jeitoPequeno(faixa)
  return (
    <PaginaDaRetomada aula={props.aula} voltar={props.voltar}>
      <section
        role={falhou ? 'alert' : 'status'}
        aria-busy={falhou ? undefined : true}
        data-retomar={falhou ? 'falhou' : demorando ? 'demorando' : 'lendo'}
        className={cn(CARTAO, 'text-(--sz-ink)', !falhou && APARECE_DEPOIS)}
        style={{ '--fx-cor': 'var(--sz-action)' } as CSSProperties}
      >
        <CenaDoCaminho
          faixa={faixa}
          partes={props.partes}
          pose={falhou ? 'sleeping' : demorando ? 'thinking' : 'happy'}
          apagado={falhou}
          baixa={falhou || demorando}
        />
        <Frase
          faixa={faixa}
          titulo={falhou ? falha : demorando ? DEMORA : frase}
          detalhe={
            falhou
              ? pequena
                ? 'O que você fez continua guardado. Vamos tentar de novo?'
                : 'O que você fez continua guardado. Tente de novo para abrir a aula.'
              : demorando
                ? DEMORA_DETALHE
                : pequena
                  ? null
                  : 'Seu progresso está guardado na sua conta.'
          }
        />
        {falhou || demorando ? (
          <Saidas faixa={faixa} tentarDeNovo={props.tentarDeNovo} voltar={props.voltar} />
        ) : null}
      </section>
    </PaginaDaRetomada>
  )
}
