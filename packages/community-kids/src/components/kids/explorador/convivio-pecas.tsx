'use client'

import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import {
  ArrowLeft,
  Check,
  Gamepad2,
  HandHeart,
  type LucideIcon,
  Undo2,
  UserRound,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import type { FaiscaParte } from '@/components/kids/faisca/faisca-parts'
import { KidsMascot, type MascotExpression } from '@/components/kids/mascot'
import { type AuthorItem, authorText } from '@/components/kids/space-author'
import { cn } from '@/lib/cn'
import { Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * As peças do Mural, do Clube e dos Recados do Explorador (7 e 8 anos, proposta de 24/12/2026): a
 * janela, a tela "Preciso de um adulto aqui!", as opções grandes com figura, a caixa com o Falar, a
 * capa do jogo e o selo de estado. O Ouvir daqui lê só frases da plataforma.
 */

export type CorDaPeca = FaiscaParte | `#${string}`

/**
 * O alto de uma tela aberta dentro da mesma página (um jogo, uma conversa, o "mostrar"): a seta
 * de volta, o título, o Ouvir e o que vem à direita. O foco vai para o título, para quem usa
 * teclado ou leitor de tela saber que a tela mudou.
 */
export function TopoConvivio({
  titulo,
  fala,
  voltar,
  onVoltar,
  direita,
}: {
  titulo: string
  fala: readonly string[]
  voltar: string
  onVoltar: () => void
  direita?: ReactNode
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    window.scrollTo?.({ top: 0 })
  }, [])
  return (
    <header>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="button"
          onClick={onVoltar}
          aria-label={voltar}
          title={voltar}
          className="grid size-13 shrink-0 place-items-center rounded-2xl bg-white text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)] focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
        >
          <ArrowLeft className="size-6" strokeWidth={3} aria-hidden />
        </button>
        <h1
          ref={ref}
          tabIndex={-1}
          className="sz-display m-0 min-w-0 text-3xl outline-none [overflow-wrap:anywhere] md:text-4xl"
        >
          {titulo}
        </h1>
        <ZappyOuvirButton textos={fala} className="fx-ouvir min-h-13 px-5" />
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2.5">
          {direita}
          <FaiscaApoios compactoNoCelular />
        </div>
      </div>
    </header>
  )
}

/** O Ouvir de um texto que uma pessoa escreveu: fica na voz do aparelho, nunca no serviço de voz. */
export function OuvirTexto({ texto, rotulo = 'Ouvir' }: { texto: string; rotulo?: string }) {
  return (
    <ZappyOuvirButton
      textos={[texto]}
      rotulo={rotulo}
      textoLivre
      compacto
      className="fx-ouvir shrink-0"
    />
  )
}

/** A janela da convivência: o cartão branco no meio, com a figura, o título, o Ouvir e o fechar. */
export function JanelaConvivio({
  titulo,
  texto,
  ouvir,
  onFechar,
  icone,
  cor = 'rosa',
  figura,
  largura = 'max-w-[50rem]',
  children,
}: {
  titulo: string
  /** A explicação curta, logo abaixo do título. */
  texto?: ReactNode
  ouvir: readonly string[]
  onFechar: () => void
  icone?: LucideIcon
  cor?: CorDaPeca
  /** No lugar do ladrilho (o Zappy, por exemplo). */
  figura?: ReactNode
  largura?: string
  children: ReactNode
}) {
  const id = useId()
  const cartao = useModalA11y<HTMLDivElement>({ open: true, onClose: onFechar })
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex overflow-y-auto bg-[rgb(15_26_51/0.62)] p-3 md:p-6"
      onClick={onFechar}
      role="presentation"
    >
      <div
        ref={cartao}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onClick={(event) => event.stopPropagation()}
        data-convivio-janela
        className={cn(
          'sz-modal m-auto flex w-full flex-col gap-5 rounded-[2rem] bg-white p-5 text-(--sz-ink) shadow-[0_8px_0_#0f1a33] outline-none md:p-8',
          largura,
        )}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {figura ??
            (icone ? (
              <Ladrilho icone={icone} cor={cor} className="size-14 rounded-3xl md:size-[4.75rem]" />
            ) : null)}
          <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1.5">
            <h2 id={id} className="sz-display m-0">
              {titulo}
            </h2>
            {texto ? (
              <p className="m-0 font-extrabold text-xl leading-snug [overflow-wrap:anywhere]">
                {texto}
              </p>
            ) : null}
          </div>
          <span className="ml-auto flex items-center gap-3">
            <OuvirRedondo textos={ouvir} />
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar"
              className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#eff3f9] text-(--sz-ink) hover:bg-[#dfe7f2]"
            >
              <X className="size-6" strokeWidth={3} aria-hidden />
            </button>
          </span>
        </div>
        {children}
      </div>
    </div>
  )
}

/**
 * "Chamar um adulto" do Explorador: a tela inteira na cor da ajuda, para mostrar a quem está perto.
 * Não avisa ninguém nem guarda nada: só convida a chamar e volta para o que a criança fazia.
 */
export function ChamarUmAdulto({
  rotulo = 'Chamar um adulto',
  className,
}: {
  rotulo?: string
  className?: string
}) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        className={cn('fx-botao fx-botao--ex fx-botao--branco', className)}
      >
        <HandHeart className="size-6" strokeWidth={2.4} aria-hidden />
        {rotulo}
      </button>
      {aberta ? <TelaDoAdulto onFechar={() => setAberta(false)} /> : null}
    </>
  )
}

const ADULTO_TITULO = 'Preciso de um adulto aqui!'
const ADULTO_TEXTO = 'Mostre esta tela para alguém da sua família. Seu trabalho está guardado.'

export function TelaDoAdulto({ onFechar }: { onFechar: () => void }) {
  const id = useId()
  const tela = useModalA11y<HTMLDivElement>({ open: true, onClose: onFechar })
  return (
    <div
      ref={tela}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      data-convivio-adulto
      onClick={(event) => event.stopPropagation()}
      className="fixed inset-0 z-[60] flex overflow-y-auto bg-[#c8246f] p-6 text-white outline-none md:p-12"
    >
      <div className="m-auto grid w-full max-w-[58rem] items-center gap-8 md:grid-cols-[17.5rem_minmax(0,1fr)] md:gap-11">
        <span
          aria-hidden
          className="grid size-36 place-items-center rounded-[3.5rem] bg-white text-[#c8246f] max-md:justify-self-center md:size-[17.5rem] md:rounded-[5.5rem]"
        >
          <HandHeart className="size-[52%]" strokeWidth={2} />
        </span>
        <div className="flex flex-col items-start gap-5">
          <h2 id={id} className="sz-display m-0 text-4xl leading-[1.1] md:text-[3.25rem]">
            {ADULTO_TITULO}
          </h2>
          <p className="m-0 font-extrabold text-xl leading-snug">{ADULTO_TEXTO}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onFechar}
              className="fx-botao fx-botao--ex text-(--sz-ink)"
              style={tom('ajuda')}
            >
              <Check className="size-6" strokeWidth={3} aria-hidden />
              Um adulto está aqui
            </button>
            <OuvirRedondo textos={[ADULTO_TITULO, ADULTO_TEXTO]} />
          </div>
          <button
            type="button"
            onClick={onFechar}
            className="fx-botao fx-botao--ex fx-botao--branco"
          >
            <Undo2 className="size-6" strokeWidth={2.6} aria-hidden />
            Não precisa mais
          </button>
        </div>
      </div>
    </div>
  )
}

export interface OpcaoComFigura<V extends string> {
  valor: V
  rotulo: string
  icone: LucideIcon
  cor: CorDaPeca
}

/** Uma escolha entre poucas, em botões grandes com figura. */
export function OpcoesComFigura<V extends string>({
  legenda,
  legendaVisivel = false,
  opcoes,
  valor,
  onEscolher,
  className = 'sm:grid-cols-2',
  disabled = false,
}: {
  legenda: string
  legendaVisivel?: boolean
  opcoes: readonly OpcaoComFigura<V>[]
  valor: V | null
  onEscolher: (valor: V) => void
  className?: string
  disabled?: boolean
}) {
  const nome = useId()
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" disabled={disabled}>
      <legend className={legendaVisivel ? 'sz-display mb-3.5 p-0 text-2xl' : 'sr-only'}>
        {legenda}
      </legend>
      <div className={cn('grid grid-cols-1 gap-3', className)}>
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className="cv-opcao">
            <input
              type="radio"
              name={nome}
              value={opcao.valor}
              checked={valor === opcao.valor}
              onChange={() => onEscolher(opcao.valor)}
              className="sr-only"
            />
            <Ladrilho icone={opcao.icone} cor={opcao.cor} className="size-11 rounded-[0.875rem]" />
            <span className="min-w-0 font-extrabold text-lg leading-tight">{opcao.rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A caixa de texto com o "Falar" ao lado (só com a fala ligada pela família). */
export function CaixaComFala({
  id,
  rotulo,
  rotuloVisivel = false,
  dica,
  valor,
  onMudar,
  onFalou,
  onOcupado,
  viewerId,
  voz,
  linhas = 3,
  maximo = 1000,
  disabled = false,
}: {
  id: string
  rotulo: string
  rotuloVisivel?: boolean
  dica?: string
  valor: string
  onMudar: (valor: string) => void
  onFalou?: () => void
  onOcupado?: (ocupado: boolean) => void
  viewerId: string
  voz: boolean
  linhas?: number
  maximo?: number
  disabled?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label
        htmlFor={id}
        className={rotuloVisivel ? 'font-extrabold text-(--sz-ink) text-lg' : 'sr-only'}
      >
        {rotulo}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <textarea
          id={id}
          value={valor}
          onChange={(event) => onMudar(event.target.value)}
          placeholder={dica}
          rows={linhas}
          maxLength={maximo}
          readOnly={disabled}
          className="cv-caixa min-w-0 flex-1"
        />
        {voz ? (
          <VoiceInputButton
            className={cn('cv-falar', linhas > 1 && 'cv-falar--alto')}
            viewerId={viewerId}
            value={valor}
            maxLength={maximo}
            onChange={onMudar}
            onSpoken={() => onFalou?.()}
            {...(onOcupado ? { onBusyChange: onOcupado } : {})}
            textareaId={id}
            disabled={disabled}
          />
        ) : null}
      </div>
    </div>
  )
}

/** A capa do jogo; sem capa, a figura do jogo. */
export function CapaDoJogo({ capa, className }: { capa: string | null; className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-(--band-ceu)',
        className,
      )}
    >
      {capa ? (
        <img src={capa} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <Gamepad2 className="size-10 text-(--sz-ink-muted)" aria-hidden />
      )}
    </span>
  )
}

export interface Selo {
  rotulo: string
  icone: LucideIcon
  fundo: string
  tinta: string
}

export function SeloDeEstado({ selo }: { selo: Selo }) {
  const Icone = selo.icone
  return (
    <span
      className="inline-flex min-h-8 w-fit items-center gap-1.5 rounded-full px-3 py-1 font-extrabold text-base"
      style={{ background: selo.fundo, color: selo.tinta }}
    >
      <Icone className="size-4 shrink-0" strokeWidth={2.8} aria-hidden />
      {selo.rotulo}
    </span>
  )
}

/** Quem fez: o rosto e o apelido. O nome vira link só quando a família deixou o perfil visível. */
export function QuemFez({
  item,
  viewerId,
  tamanho = 'sm',
  semRosto = false,
}: {
  item: AuthorItem
  viewerId: string
  tamanho?: 'sm' | 'md'
  /** O rosto já está ao lado (a conversa do Clube). */
  semRosto?: boolean
}) {
  const nome = authorText(item, viewerId)
  const conteudo = (
    <>
      {semRosto ? null : (
        <AvatarWithAura
          photoUrl={item.authorAvatarUrl ?? null}
          name={item.authorDisplayName ?? null}
          size={tamanho}
        />
      )}
      <span className="min-w-0 truncate font-extrabold">{nome}</span>
    </>
  )
  const classe = 'inline-flex min-h-11 min-w-0 items-center gap-2.5'
  return item.authorProfileId && item.authorId !== viewerId ? (
    <Link
      href={`/crianca/${encodeURIComponent(item.authorProfileId)}`}
      prefetch={false}
      className={cn(classe, 'hover:underline')}
    >
      {conteudo}
    </Link>
  ) : (
    <span className={classe}>{conteudo}</span>
  )
}

/** Um erro que a criança pode resolver: a frase dita também para o leitor de tela. */
export function ErroDaPeca({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="m-0 rounded-2xl bg-[#fde7f0] px-4 py-3 font-extrabold text-[#8e1650]"
    >
      {children}
    </p>
  )
}

/**
 * Um cartão de estado dentro da página: o Zappy, a frase, a linha de baixo e o botão. `grande` é o
 * convite de quando ainda não há nada; o curto (uma falha) deixa o botão do lado.
 */
export function EstadoDaLista({
  pose,
  titulo,
  texto,
  grande = false,
  children,
}: {
  pose: MascotExpression
  titulo: string
  texto?: string
  grande?: boolean
  children?: ReactNode
}) {
  const botoes = children ? <div className="flex flex-wrap gap-3">{children}</div> : null
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-6 gap-y-4 p-5 md:p-7',
        grande
          ? 'fx-carta justify-center md:min-h-[26rem] md:flex-nowrap md:gap-x-12'
          : 'fx-carta-plana',
      )}
    >
      <KidsMascot
        expression={pose}
        className={cn('shrink-0', grande ? 'size-36 md:size-60' : 'size-24 md:size-32')}
      />
      <div
        className={cn(
          'flex min-w-0 flex-col items-start gap-2',
          grande ? 'flex-[0_1_34rem] gap-3' : 'flex-[1_1_16rem]',
        )}
      >
        <div className="flex items-center gap-3">
          <p
            role="status"
            className={cn(
              'sz-display m-0 leading-tight',
              grande ? 'text-3xl md:text-4xl' : 'text-2xl md:text-3xl',
            )}
          >
            {titulo}
          </p>
          <OuvirRedondo textos={texto ? [titulo, texto] : [titulo]} />
        </div>
        {texto ? <p className="m-0 font-extrabold text-(--sz-ink-muted) text-lg">{texto}</p> : null}
        {grande ? botoes : null}
      </div>
      {grande ? null : botoes}
    </div>
  )
}

/** A figura de uma pessoa sem foto (a equipe, o adulto). */
export function RostoDaEquipe({ className = 'size-16' }: { className?: string }) {
  const [falhou, setFalhou] = useState(false)
  useEffect(() => setFalhou(false), [])
  return falhou ? (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-full bg-[#ffe9b8]', className)}
    >
      <UserRound className="size-1/2" />
    </span>
  ) : (
    <img
      src="/ilustra/explorador/helena-rosto.webp"
      alt=""
      onError={() => setFalhou(true)}
      className={cn('shrink-0 rounded-full bg-[#ffe9b8] object-cover', className)}
    />
  )
}
