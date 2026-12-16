'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import type { FerramentaDoEstado } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronDown, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { ChameUmAdulto } from './chame-um-adulto'
import { corDa, FaiscaBotao, type FaiscaParte, ZappyFala } from './faisca-parts'

/**
 * Os estados da Faísca (5–6 anos), da proposta "Estados da Faísca: carregando, falha e vazio"
 * (canvas de 16/12/2026): esperando, está demorando, não abriu, um pedaço não veio e vazio. Cada um
 * tem o Zappy (ou a figura da ferramenta), uma frase curta com o Ouvir e botões grandes; nunca uma
 * frase pequena sozinha nem um link sublinhado.
 *
 * ⚠️ O Ouvir daqui só lê frases FIXAS da plataforma (elas vão ao serviço de voz). Nome de criação,
 * de criança ou texto escrito por alguém nunca entra nestas falas.
 */

type Ferramenta = Readonly<{
  /** "Abrindo o Pinta": três palavras, sem reticências. */
  abrindo: string
  /** "O Pinta não abriu". */
  naoAbriu: string
  /** O que continua guardado, dito depois da falha. */
  guardado: string | null
  arte: CreativeToolId | null
  parte: FaiscaParte
}>

export const FERRAMENTA_DO_ESTADO: Readonly<Record<FerramentaDoEstado, Ferramenta>> = {
  pinta: {
    abrindo: 'Abrindo o Pinta',
    naoAbriu: 'O Pinta não abriu',
    guardado: 'Seus desenhos continuam guardados.',
    arte: 'pinta',
    parte: 'pinta',
  },
  molda: {
    abrindo: 'Abrindo o Molda',
    naoAbriu: 'O Molda não abriu',
    guardado: 'Suas criações continuam guardadas.',
    arte: 'molda',
    parte: 'molda',
  },
  cenarios: {
    abrindo: 'Abrindo os cenários',
    naoAbriu: 'Os cenários não abriram',
    guardado: 'Seus cenários continuam guardados.',
    arte: 'molda',
    parte: 'molda',
  },
  pensa: {
    abrindo: 'Abrindo o Pensa',
    naoAbriu: 'O Pensa não abriu',
    guardado: 'Suas ideias continuam guardadas.',
    arte: 'pensa',
    parte: 'pensa',
  },
  estudio: {
    abrindo: 'Abrindo o Estúdio',
    naoAbriu: 'O Estúdio não abriu',
    guardado: 'Seus jogos continuam guardados.',
    arte: 'estudio-completo',
    parte: 'estudio',
  },
  jogo: {
    abrindo: 'Abrindo o jogo',
    naoAbriu: 'O jogo não abriu',
    guardado: null,
    arte: null,
    parte: 'aprender',
  },
}

/** As frases das bibliotecas e do Para fazer (parte 2 dos estados, 16/12/2026). */
export const FAISCA_ATIVIDADES_ABRINDO = 'Abrindo as atividades'
export const FAISCA_ATIVIDADES_NAO_VIERAM = 'As atividades não vieram agora'
export const FAISCA_PARA_FAZER_VAZIO = 'Sua família ainda não mandou nada.'
export const FAISCA_PARA_FAZER_VAZIO_DETALHE = 'Quando mandar, aparece aqui.'

/** Depois de quanto tempo a espera diz que está demorando (e oferece tentar de novo). */
export const ESPERA_DEMORANDO_MS = 8000
export const FALA_DEMORANDO = 'Está demorando um pouco.'

function recarregar() {
  window.location.reload()
}

/** O "Tentar de novo" dos estados: azul, grande, com a seta de recomeçar. */
export function TentarDeNovo({
  onClick,
  grande = true,
}: {
  onClick: () => void
  grande?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('fx-botao', grande && 'fx-botao--g')}
      style={corDa('estudio')}
    >
      <RefreshCw className={grande ? 'size-8' : 'size-7'} strokeWidth={2.75} aria-hidden />
      Tentar de novo
    </button>
  )
}

/**
 * Esperando: a figura da ferramenta flutuando, "Abrindo o Pinta" com o Ouvir e os três pontinhos
 * na cor dela; no jogo e na aula, o Zappy falando. Aparece depois de 0,4 s (CSS, `.fx-espera`).
 * Depois de 8 s, o Zappy pensando diz que está demorando, com "Tentar de novo" e "Chamar um
 * adulto"; a espera continua por trás.
 */
export function FaiscaEspera({
  ferramenta = 'jogo',
  frase,
  zappy = false,
  tentarDeNovo = recarregar,
  className,
}: {
  ferramenta?: FerramentaDoEstado
  /** No lugar do "Abrindo o …" da ferramenta ("Abrindo as atividades"). */
  frase?: string
  /** O Zappy falando no lugar da figura da ferramenta (a aula). */
  zappy?: boolean
  tentarDeNovo?: () => void
  className?: string
}) {
  const dados = FERRAMENTA_DO_ESTADO[ferramenta]
  const abrindo = frase ?? dados.abrindo
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    const relogio = window.setTimeout(() => setDemorando(true), ESPERA_DEMORANDO_MS)
    return () => window.clearTimeout(relogio)
  }, [])
  return (
    <div
      role="status"
      aria-busy="true"
      data-faisca-estado={demorando ? 'demorando' : 'esperando'}
      className={cn(
        'fx-espera grid h-full flex-1 place-items-center overflow-auto p-6 text-(--sz-ink)',
        className,
      )}
      style={corDa(dados.parte)}
    >
      <div className="flex max-w-2xl flex-col items-center gap-6 text-center">
        {dados.arte && !zappy ? (
          <span
            aria-hidden
            className="fx-espera-figura fx-peca size-32 rounded-[2.1rem] md:size-36"
            style={{ boxShadow: '0 0 0 5px var(--fx-cor), 0 9px 0 5px var(--fx-degrau)' }}
          >
            <ToolArt tool={dados.arte} className="size-20 md:size-24" />
          </span>
        ) : (
          <KidsMascot expression="speaking" className="fx-espera-figura size-32 md:size-36" />
        )}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <p className="sz-display text-4xl md:text-5xl">{abrindo}</p>
          <ZappyOuvirButton textos={[abrindo]} className="fx-ouvir" />
        </div>
        <span aria-hidden className="fx-pontos">
          <span />
          <span />
          <span />
        </span>
        {demorando ? (
          <div className="flex flex-col items-center gap-5">
            <ZappyFala texto={FALA_DEMORANDO} pose="thinking" tamanho="size-24" />
            <div className="flex flex-wrap justify-center gap-4">
              <TentarDeNovo onClick={tentarDeNovo} />
              <ChameUmAdulto branco />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Não abriu: o Zappy pensando, a frase grande com o Ouvir, o que continua guardado, "Tentar de
 * novo" e "Chamar um adulto". A falha de um editor, de um jogo ou de uma tela inteira.
 */
export function FaiscaNaoAbriu({
  titulo,
  detalhe,
  tentarDeNovo,
  acao,
  className,
}: {
  titulo: string
  detalhe?: string | null
  tentarDeNovo?: () => void
  /** No lugar do "Tentar de novo" (o 404 tem só "Ir para o Início"). */
  acao?: ReactNode
  className?: string
}) {
  const fala = detalhe ? [titulo, detalhe] : [titulo]
  return (
    <div
      role="alert"
      data-faisca-estado="nao-abriu"
      className={cn('grid h-full flex-1 place-items-center p-6 text-(--sz-ink)', className)}
    >
      <div className="flex max-w-2xl flex-col items-center gap-5 text-center">
        <KidsMascot expression="thinking" className="size-36 md:size-40" />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <h2 className="sz-display text-4xl md:text-5xl">{titulo}</h2>
          <ZappyOuvirButton textos={fala} className="fx-ouvir" />
        </div>
        {detalhe ? (
          <p className="font-extrabold text-(--sz-ink-muted) text-2xl">{detalhe}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap justify-center gap-4">
          {acao ?? (tentarDeNovo ? <TentarDeNovo onClick={tentarDeNovo} /> : null)}
          {acao ? null : <ChameUmAdulto branco />}
        </div>
      </div>
    </div>
  )
}

/**
 * Um pedaço não veio: o cartão no lugar do pedaço, com o Zappy pensando, a frase e um botão de
 * verdade. Sem o `tentarDeNovo`, relê a página (`router.refresh`). O Ouvir do topo da tela já lê a
 * frase; o `ouvir` põe um aqui quando a tela não tem um.
 */
export function FaiscaPedacoNaoVeio({
  titulo,
  tentarDeNovo,
  ouvir = false,
  className,
}: {
  titulo: string
  tentarDeNovo?: () => void
  ouvir?: boolean
  className?: string
}) {
  const router = useRouter()
  return (
    <div
      role="status"
      data-faisca-estado="pedaco"
      className={cn('kids-carta flex flex-wrap items-center gap-5 p-5 md:p-6', className)}
    >
      <KidsMascot expression="thinking" className="size-20 shrink-0 md:size-24" />
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="sz-display text-2xl leading-tight md:text-3xl">{titulo}</p>
          {ouvir ? <ZappyOuvirButton textos={[titulo]} compacto className="fx-ouvir" /> : null}
        </div>
        <TentarDeNovo grande={false} onClick={tentarDeNovo ?? (() => router.refresh())} />
      </div>
    </div>
  )
}

/**
 * Vazio: o Zappy feliz, a frase com o Ouvir e o próximo passo num botão grande (com a figura da
 * ferramenta quando é uma galeria); quando a criança não tem o que fazer sozinha, "Chamar um
 * adulto".
 */
export function FaiscaVazio({
  frase,
  detalhe,
  acao,
  adulto = false,
  className,
}: {
  frase: string
  /** A segunda frase, menor ("Quando mandar, aparece aqui."). */
  detalhe?: string
  acao?: Readonly<{ href: string; rotulo: string; ferramenta?: CreativeToolId }>
  adulto?: boolean
  className?: string
}) {
  return (
    <div
      data-faisca-estado="vazio"
      className={cn(
        'kids-carta flex flex-col items-center gap-5 p-6 text-center md:p-8',
        className,
      )}
    >
      <KidsMascot expression={adulto ? 'thinking' : 'happy'} className="size-28 md:size-32" />
      <div className="flex flex-wrap items-center justify-center gap-4">
        <p className="sz-display text-3xl leading-tight md:text-4xl">{frase}</p>
        <ZappyOuvirButton textos={detalhe ? [frase, detalhe] : [frase]} className="fx-ouvir" />
      </div>
      {detalhe ? (
        <p className="font-extrabold text-(--sz-ink-muted) text-xl md:text-2xl">{detalhe}</p>
      ) : null}
      {acao ? (
        <FaiscaBotao
          href={acao.href}
          parte="criar"
          grande
          icone={
            acao.ferramenta ? (
              <ToolArt tool={acao.ferramenta} className="size-10 rounded-xl bg-white p-1" />
            ) : undefined
          }
        >
          {acao.rotulo}
        </FaiscaBotao>
      ) : null}
      {adulto ? <ChameUmAdulto /> : null}
    </div>
  )
}

/**
 * Um pedaço da página esperando (uma lista dentro da página, como o Para fazer): o cartão com o
 * Zappy falando, a frase com o Ouvir e os três pontinhos. A página inteira esperando usa a
 * `FaiscaEspera`.
 */
export function FaiscaCarregandoPedaco({
  frase,
  className,
}: {
  frase: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      data-faisca-estado="esperando"
      className={cn('fx-espera kids-carta flex flex-wrap items-center gap-5 p-5 md:p-6', className)}
    >
      <KidsMascot expression="speaking" className="fx-espera-figura size-20 shrink-0 md:size-24" />
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="sz-display text-2xl leading-tight md:text-3xl">{frase}</p>
          <ZappyOuvirButton textos={[frase]} compacto className="fx-ouvir" />
        </div>
        <span aria-hidden className="fx-pontos">
          <span />
          <span />
          <span />
        </span>
      </div>
    </div>
  )
}

/** O "Ver mais" das listas na Faísca: um botão grande, sem a frase "Ainda há … para conferir". */
export function FaiscaVerMais({
  onClick,
  carregando = false,
}: {
  onClick: () => void
  carregando?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={carregando}
      aria-busy={carregando || undefined}
      className="fx-botao self-center disabled:opacity-60"
      style={corDa('aprender')}
    >
      <ChevronDown className="size-7" strokeWidth={2.75} aria-hidden />
      Ver mais
    </button>
  )
}
