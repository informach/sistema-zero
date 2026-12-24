'use client'

import {
  ArrowLeft,
  Box,
  Check,
  ChevronRight,
  CloudCheck,
  CloudOff,
  HeartHandshake,
  LayoutGrid,
  Lightbulb,
  Lock,
  type LucideIcon,
  Pencil,
  Pointer,
  Volume2,
  X,
} from 'lucide-react'
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { useExploradorHost } from './creator-gallery-band-host'
import type { FerramentaDoExplorador } from './creator-gallery-band-nomes'
import { useModalA11y } from './use-modal-a11y'

/**
 * As peças das galerias do Explorador (7–8 anos, proposta de 24/12/2026, páginas "Criar",
 * "Estúdio", "Pinta", "Molda" e "Pensa"): o que se repete nas quatro ferramentas. O arranjo é o da
 * Faísca, um passo além: a criança lê uma frase curta, escolhe por figura e nada some de vez.
 *
 * Vestem as primitivas `fx-*` e as receitas `xg-*` do Kids (`explorador-criar.css`). Entram sempre
 * SOB DEMANDA (as listas das ferramentas têm teto no pacote inicial). O Ouvir só lê frase da
 * plataforma com a voz do Zappy; nome que a criança escreveu vai com `textoLivre` (voz do aparelho).
 */

/** O chrome que cada ferramenta já recebe do Kids (a seta, o selo da nuvem e a conta). */
export interface ExploradorChrome {
  back?: { label: string; href: string; onNavigate: () => void } | null
  status?: { tone: 'muted' | 'ok' | 'warn' | 'danger'; label: string; text: string } | null
  account?: { label: string } | null
}

export type CorDoExplorador =
  | 'azul'
  | 'roxo'
  | 'teal'
  | 'laranja'
  | 'verde'
  | 'rosa'
  | 'amarelo'
  | 'cinza'
  | 'branco'

const CORES: Readonly<Record<CorDoExplorador, readonly [string, string]>> = {
  azul: ['#1b5cf3', '#1343b8'],
  roxo: ['#6d3bf5', '#4a22b8'],
  teal: ['#0e7c86', '#07575e'],
  laranja: ['#b55a00', '#7a3c00'],
  verde: ['#0b7a54', '#005639'],
  rosa: ['#c8246f', '#8f1a50'],
  amarelo: ['#ffc02e', '#b98100'],
  cinza: ['#46536e', '#2f3a52'],
  branco: ['#ffffff', '#b9c6d9'],
}

export const corDoExplorador = (cor: CorDoExplorador): CSSProperties =>
  ({ '--fx-cor': CORES[cor][0], '--fx-degrau': CORES[cor][1] }) as CSSProperties

export interface FalasDaGaleria {
  cor: CorDoExplorador
  icone: LucideIcon
  /** "Estúdio". */
  nome: string
  titulo: string
  selo: string
  /** "jogo" e "jogos". */
  um: string
  varios: string
  todos: string
  novo: string
  mexeu: string
  naoVieram: string
  guardados: string
  fazerNovo: string
  tirou: string
  naoTirou: string
  voltou: string
  repetido: string
  sumiu: string
}

export const GALERIA_DO_EXPLORADOR: Readonly<Record<FerramentaDoExplorador, FalasDaGaleria>> = {
  estudio: {
    cor: 'azul',
    icone: LayoutGrid,
    nome: 'Estúdio',
    titulo: 'Meus jogos',
    selo: 'Jogo',
    um: 'jogo',
    varios: 'jogos',
    todos: 'Todos os meus jogos',
    novo: 'Fazer um jogo novo',
    mexeu: 'Você mexeu nele',
    naoVieram: 'Seus jogos não vieram agora.',
    guardados: 'Eles continuam guardados.',
    fazerNovo: 'Fazer um jogo novo',
    tirou: 'Tirei este jogo daqui.',
    naoTirou: 'Não deu para tirar agora. O jogo continua aqui.',
    voltou: 'O jogo voltou.',
    repetido: 'Você já tem um jogo com esse nome. Escolha outro.',
    sumiu: 'Este jogo não está mais aqui.',
  },
  pinta: {
    cor: 'roxo',
    icone: Pencil,
    nome: 'Pinta',
    titulo: 'Meus desenhos',
    selo: 'Desenho',
    um: 'desenho',
    varios: 'desenhos',
    todos: 'Todos os meus desenhos',
    novo: 'Fazer um desenho novo',
    mexeu: 'Você mexeu nele',
    naoVieram: 'Seus desenhos não vieram agora.',
    guardados: 'Eles continuam guardados.',
    fazerNovo: 'Fazer um desenho novo',
    tirou: 'Tirei este desenho daqui.',
    naoTirou: 'Não deu para tirar agora. O desenho continua aqui.',
    voltou: 'O desenho voltou.',
    repetido: 'Você já tem um desenho com esse nome. Escolha outro.',
    sumiu: 'Este desenho não está mais aqui.',
  },
  molda: {
    cor: 'teal',
    icone: Box,
    nome: 'Molda',
    titulo: 'Meus modelos',
    selo: 'Modelo 3D',
    um: 'modelo',
    varios: 'modelos',
    todos: 'Todos os meus modelos',
    novo: 'Fazer um modelo novo',
    mexeu: 'Você mexeu nele',
    naoVieram: 'Seus modelos não vieram agora.',
    guardados: 'Eles continuam guardados.',
    fazerNovo: 'Fazer um modelo novo',
    tirou: 'Tirei este modelo daqui.',
    naoTirou: 'Não deu para tirar agora. O modelo continua aqui.',
    voltou: 'O modelo voltou.',
    repetido: 'Você já tem uma criação com esse nome. Escolha outro.',
    sumiu: 'Este modelo não está mais aqui.',
  },
  pensa: {
    cor: 'laranja',
    icone: Lightbulb,
    nome: 'Pensa',
    titulo: 'Minhas ideias',
    selo: 'Ideia',
    um: 'ideia',
    varios: 'ideias',
    todos: 'Todas as minhas ideias',
    novo: 'Pensar uma ideia nova',
    mexeu: 'Você mexeu nela',
    naoVieram: 'Suas ideias não vieram agora.',
    guardados: 'Elas continuam guardadas.',
    fazerNovo: 'Pensar uma ideia nova',
    tirou: 'Tirei esta ideia daqui.',
    naoTirou: 'Não deu para tirar agora. A ideia continua aqui.',
    voltou: 'A ideia voltou.',
    repetido: 'Você já tem uma ideia com esse nome. Escolha outro.',
    sumiu: 'Esta ideia não está mais aqui.',
  },
}

const DIAS = [
  'no domingo',
  'na segunda-feira',
  'na terça-feira',
  'na quarta-feira',
  'na quinta-feira',
  'na sexta-feira',
  'no sábado',
] as const

/** "hoje", "ontem", "na segunda-feira" ou "em 12 de dezembro": a data como a criança fala. */
export function quandoMexeu(ts: number, agora = Date.now()): string {
  const dia = (valor: number) => {
    const data = new Date(valor)
    return new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime()
  }
  const passou = Math.round((dia(agora) - dia(ts)) / 86_400_000)
  if (passou <= 0) return 'hoje'
  if (passou === 1) return 'ontem'
  if (passou < 7) return DIAS[new Date(ts).getDay()] as string
  return `em ${new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(ts)}`
}

/** "Hoje, às 15h20": a versão guardada, com a hora. */
export function quandoFoi(ts: number, agora = Date.now()): string {
  const data = new Date(ts)
  const minutos = data.getMinutes()
  const dia = quandoMexeu(ts, agora)
  const hora = `${data.getHours()}h${minutos ? String(minutos).padStart(2, '0') : ''}`
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${hora}`
}

function vozDoAparelho(textos: readonly string[]) {
  const fala = globalThis.speechSynthesis
  if (!fala || typeof SpeechSynthesisUtterance === 'undefined') return
  fala.cancel()
  const dita = new SpeechSynthesisUtterance(textos.filter(Boolean).join(' '))
  dita.lang = 'pt-BR'
  fala.speak(dita)
}

/** O "Ouvir": o do Kids (voz do Zappy) ou, sem ele, a voz do aparelho. */
export function Ouvir({
  textos,
  rotulo = 'Ouvir',
  textoLivre = false,
  redondo = false,
}: {
  textos: readonly (string | null | undefined)[]
  rotulo?: string
  textoLivre?: boolean
  redondo?: boolean
}) {
  const { ouvir } = useExploradorHost()
  const falas = textos.filter((texto): texto is string => Boolean(texto))
  const className = `fx-ouvir xg-ouvir${redondo ? ' xg-ouvir--redondo' : ''}`
  if (ouvir)
    return <>{ouvir({ textos: falas, rotulo, textoLivre, compacto: redondo, className })}</>
  return (
    <button
      type="button"
      className={className}
      aria-label={rotulo}
      onClick={() => vozDoAparelho(falas)}
    >
      <Volume2 className="size-6" strokeWidth={2.6} aria-hidden />
      {redondo ? null : <span>Ouvir</span>}
    </button>
  )
}

export function Ladrilho({
  icone: Icone,
  cor,
  tamanho = 'm',
}: {
  icone: LucideIcon
  cor: CorDoExplorador
  tamanho?: 'm' | 'g' | 'gg'
}) {
  return (
    <span
      aria-hidden
      className="xg-ladrilho"
      data-cor={cor}
      data-tamanho={tamanho}
      style={corDoExplorador(cor)}
    >
      <Icone strokeWidth={2.4} />
    </span>
  )
}

export function Botao({
  cor = 'azul',
  icone: Icone,
  grande = false,
  cheio = false,
  className = '',
  style,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  cor?: CorDoExplorador
  icone?: LucideIcon
  grande?: boolean
  cheio?: boolean
}) {
  const pele =
    cor === 'branco' ? ' fx-botao--branco' : cor === 'amarelo' ? ' fx-botao--amarelo' : ''
  return (
    <button
      type="button"
      {...props}
      className={`fx-botao fx-botao--ex xg-botao${pele}${grande ? ' fx-botao--g' : ''}${cheio ? ' xg-botao--cheio' : ''} ${className}`}
      style={cor === 'branco' || cor === 'amarelo' ? style : { ...corDoExplorador(cor), ...style }}
    >
      {Icone ? <Icone className="size-6" strokeWidth={2.6} aria-hidden /> : null}
      <span>{children}</span>
    </button>
  )
}

/** O clique simples navega pelo host; Ctrl, Cmd e botão do meio ficam com o navegador. */
export function cliqueSimples(event: ReactMouseEvent, navegar: () => void) {
  if (
    event.button !== 0 ||
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  event.preventDefault()
  navegar()
}

/** "Tudo guardado", ou o que a nuvem tem a dizer. */
export function SeloDeGuardar({ chrome }: { chrome: ExploradorChrome | null | undefined }) {
  const status = chrome?.status ?? null
  if (!status && !chrome?.account) return null
  const ok = !status || status.tone === 'ok'
  const Icone = ok ? CloudCheck : CloudOff
  return (
    <span className="xg-guardado" data-tom={status?.tone ?? 'ok'} role="status" aria-live="off">
      <Icone className="size-6" strokeWidth={2.6} aria-hidden />
      {ok ? 'Tudo guardado' : status?.text}
    </span>
  )
}

/** O alto de cada tela: voltar, o título com o Ouvir, o selo e os Apoios. */
export function Topo({
  titulo,
  fala,
  voltar,
  chrome,
  apoios,
  direita,
  focar = false,
}: {
  titulo: string
  /** O que o Ouvir lê. Nunca o nome de uma criação. */
  fala: readonly (string | null | undefined)[]
  voltar?: { rotulo: string; href?: string; aoVoltar: () => void } | null
  chrome?: ExploradorChrome | null
  /** O menu "Apoios" da ferramenta. */
  apoios?: ReactNode
  direita?: ReactNode
  /** Tela que troca dentro da galeria: o foco vai para o título e a página sobe. */
  focar?: boolean
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!focar) return
    tituloRef.current?.focus({ preventScroll: true })
    tituloRef.current?.scrollIntoView?.({ block: 'end' })
  }, [focar])
  const seta = <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
  return (
    <header className="xg-topo">
      {voltar ? (
        voltar.href ? (
          <a
            href={voltar.href}
            className="xg-voltar"
            aria-label={voltar.rotulo}
            onClick={(event) => cliqueSimples(event, voltar.aoVoltar)}
          >
            {seta}
          </a>
        ) : (
          <button
            type="button"
            className="xg-voltar"
            aria-label={voltar.rotulo}
            onClick={voltar.aoVoltar}
          >
            {seta}
          </button>
        )
      ) : null}
      <h1 ref={tituloRef} tabIndex={-1} className="xg-titulo sz-display">
        {titulo}
      </h1>
      <Ouvir textos={fala} />
      <div className="xg-topo__fim">
        {direita}
        <SeloDeGuardar chrome={chrome} />
        {apoios}
      </div>
    </header>
  )
}

export type PoseDoZappy = 'happy' | 'speaking' | 'thinking' | 'sleeping' | 'celebrating'

/** O Zappy com o balão e o Ouvir da fala. */
export function FalaDoZappy({ texto, pose = 'speaking' }: { texto: string; pose?: PoseDoZappy }) {
  return (
    <div className="xg-zappy">
      <img src={`/zappy/${pose}.webp`} alt="" width={112} height={112} />
      <div className="fx-balao xg-balao">
        <p>{texto}</p>
        <Ouvir textos={[texto]} rotulo="Ouvir o Zappy" redondo />
      </div>
    </div>
  )
}

export function Secao({
  titulo,
  fala,
  direita,
  children,
}: {
  titulo: string
  fala?: readonly string[]
  direita?: ReactNode
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="xg-secao">
      <div className="xg-secao__topo">
        <h2 id={id} className="sz-display">
          {titulo}
        </h2>
        {fala ? <Ouvir textos={fala} rotulo={`Ouvir ${titulo}`} redondo /> : null}
        {direita ? <div className="xg-secao__fim">{direita}</div> : null}
      </div>
      {children}
    </section>
  )
}

export interface ComecoDaGaleria {
  id: string
  cor: CorDoExplorador
  icone: LucideIcon
  titulo: string
  frase: string
  arte: ReactNode
  aoEscolher: () => void
}

/** Os começos em blocos de cor: o texto de um lado e a figura do outro. */
export function Comecos({ itens }: { itens: readonly ComecoDaGaleria[] }) {
  return (
    <ul className="xg-comecos" data-quantos={itens.length}>
      {itens.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="fx-bloco xg-comeco"
            style={corDoExplorador(item.cor)}
            aria-label={item.titulo}
            aria-describedby={`xg-comeco-${item.id}`}
            onClick={item.aoEscolher}
          >
            <span className="xg-comeco__texto">
              <Ladrilho icone={item.icone} cor="branco" />
              <span className="sz-display xg-comeco__titulo">{item.titulo}</span>
              <span id={`xg-comeco-${item.id}`} className="xg-comeco__frase">
                {item.frase}
              </span>
            </span>
            <span className="xg-comeco__arte" aria-hidden>
              {item.arte}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** A primeira vez: cada começo com a figura grande, a frase e o próprio botão. */
export function PrimeirosComecos({
  itens,
}: {
  itens: readonly (ComecoDaGaleria & { botao: string; principal?: boolean })[]
}) {
  return (
    <ul className="xg-primeiros" data-quantos={itens.length}>
      {itens.map((item) => (
        <li key={item.id} className="xg-primeiro" style={corDoExplorador(item.cor)}>
          <span className="xg-primeiro__arte" aria-hidden>
            {item.arte}
          </span>
          <div className="xg-primeiro__texto">
            <h2 className="sz-display">{item.titulo}</h2>
            {item.frase ? <p>{item.frase}</p> : null}
            <div className="xg-linha">
              <Botao
                cor={item.principal ? 'amarelo' : 'branco'}
                icone={item.icone}
                aria-label={`${item.botao}: ${item.titulo}`}
                onClick={item.aoEscolher}
              >
                {item.botao}
              </Botao>
              <Ouvir textos={[item.titulo, item.frase]} rotulo={`Ouvir ${item.titulo}`} redondo />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export interface EscolhaComFigura {
  id: string
  cor: CorDoExplorador
  titulo: string
  frase?: string
  arte: ReactNode
  /** Não abre ainda: a frase diz o que fazer antes. */
  fechada?: boolean
}

/** Cartões de escolha com figura ("O que você quer desenhar?"). */
export function Escolhas({
  itens,
  escolhido = null,
  colunas = 3,
  aoEscolher,
  rotulo,
}: {
  itens: readonly EscolhaComFigura[]
  escolhido?: string | null
  colunas?: 2 | 3
  aoEscolher: (id: string) => void
  rotulo: string
}) {
  return (
    <ul className="xg-escolhas" data-colunas={colunas} aria-label={rotulo}>
      {itens.map((item) => {
        const marcado = escolhido === item.id
        const Icone = item.fechada ? Lock : marcado ? Check : Pointer
        return (
          <li key={item.id}>
            <button
              type="button"
              className="fx-bloco xg-escolha"
              data-marcada={marcado || undefined}
              data-fechada={item.fechada || undefined}
              aria-pressed={escolhido === null ? undefined : marcado}
              aria-disabled={item.fechada || undefined}
              style={item.fechada ? undefined : corDoExplorador(item.cor)}
              onClick={() => {
                if (!item.fechada) aoEscolher(item.id)
              }}
            >
              <span className="xg-escolha__arte" aria-hidden>
                {item.arte}
              </span>
              <span className="xg-escolha__texto">
                <span>
                  <span className="sz-display">{item.titulo}</span>
                  {item.frase ? <span className="xg-escolha__frase">{item.frase}</span> : null}
                </span>
                <Ladrilho icone={Icone} cor={item.fechada ? 'cinza' : 'branco'} />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Um pronto para mudar: a figura, o que ele faz, a primeira mudança e "Usar este". */
export function ProntoParaMudar({
  titulo,
  frase,
  mudanca,
  arte,
  cor,
  botao = 'Usar este',
  ocupado = false,
  extra,
  aoUsar,
}: {
  titulo: string
  frase?: string
  mudanca?: string
  arte: ReactNode
  cor: CorDoExplorador
  botao?: string
  ocupado?: boolean
  extra?: ReactNode
  aoUsar: () => void
}) {
  return (
    <li className="fx-carta xg-pronto">
      <span className="xg-figura" aria-hidden>
        {arte}
      </span>
      <div className="xg-pronto__texto">
        <div className="xg-linha xg-linha--junta">
          <h2 className="sz-display">{titulo}</h2>
          <Ouvir textos={[titulo, frase, mudanca]} rotulo={`Ouvir ${titulo}`} redondo />
        </div>
        {frase ? <p>{frase}</p> : null}
        {mudanca ? (
          <p className="xg-dica">
            <Pencil className="size-5" strokeWidth={2.8} aria-hidden />
            <span>{mudanca}</span>
          </p>
        ) : null}
        <div className="xg-linha xg-pronto__fim">
          <Botao
            cor={cor}
            icone={Pointer}
            cheio
            disabled={ocupado}
            aria-label={`${botao}: ${titulo}`}
            onClick={aoUsar}
          >
            {botao}
          </Botao>
          {extra}
        </div>
      </div>
    </li>
  )
}

/** Dois ou três botões lado a lado, um marcado ("Últimos", "Por nome"). */
export function Seguimento<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string
  opcoes: readonly (readonly [T, string])[]
  valor: T
  aoMudar: (valor: T) => void
}) {
  return (
    <fieldset className="xg-seg">
      <legend className="sr-only">{rotulo}</legend>
      {opcoes.map(([id, texto]) => (
        <button key={id} type="button" aria-pressed={valor === id} onClick={() => aoMudar(id)}>
          {texto}
        </button>
      ))}
    </fieldset>
  )
}

/** O cartão largo que leva a outro lugar ("Tem um jogo num arquivo?"). */
export function CartaoQueLeva({
  icone,
  cor,
  titulo,
  frase,
  aoTocar,
}: {
  icone: LucideIcon
  cor: CorDoExplorador
  titulo: string
  frase: string
  aoTocar: () => void
}) {
  return (
    <button type="button" className="fx-carta xg-leva" onClick={aoTocar}>
      <Ladrilho icone={icone} cor={cor} tamanho="g" />
      <span>
        <span className="sz-display">{titulo}</span>
        <span className="xg-mudo">{frase}</span>
      </span>
      <ChevronRight className="size-8" strokeWidth={3} aria-hidden />
    </button>
  )
}

/** Uma janela: a figura, o título com o Ouvir, o corpo e os botões. */
export function Janela({
  titulo,
  frase,
  figura,
  pose,
  icone,
  cor = 'azul',
  largura = 'm',
  fala,
  aoFechar,
  semFechar = false,
  children,
  acoes,
}: {
  titulo: string
  frase?: ReactNode
  figura?: ReactNode
  pose?: PoseDoZappy
  icone?: LucideIcon
  cor?: CorDoExplorador
  largura?: 'm' | 'g'
  /** O que o Ouvir lê; por padrão o título e a frase. Texto da criança nunca entra aqui. */
  fala?: readonly (string | null | undefined)[]
  aoFechar: () => void
  /** Sem o X (a janela que só tem uma saída). */
  semFechar?: boolean
  children?: ReactNode
  acoes?: ReactNode
}) {
  const tituloId = useId()
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose: aoFechar })
  const [pronto, setPronto] = useState(false)
  useEffect(() => setPronto(true), [])
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="xg-janela" data-pronta={pronto || undefined}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        className="xg-janela__caixa"
        data-largura={largura}
      >
        <header className="xg-janela__topo">
          {pose ? (
            <img src={`/zappy/${pose}.webp`} alt="" width={124} height={124} />
          ) : figura ? (
            <span className="xg-figura xg-janela__figura" aria-hidden>
              {figura}
            </span>
          ) : icone ? (
            <Ladrilho icone={icone} cor={cor} tamanho="gg" />
          ) : null}
          <div className="xg-janela__titulo">
            <h2 id={tituloId} className="sz-display">
              {titulo}
            </h2>
            {frase ? <p>{frase}</p> : null}
          </div>
          <Ouvir
            textos={fala ?? [titulo, typeof frase === 'string' ? frase : null]}
            rotulo="Ouvir a janela"
            redondo
          />
          {semFechar ? null : (
            <button type="button" className="xg-fechar" aria-label="Fechar" onClick={aoFechar}>
              <X className="size-7" strokeWidth={3} aria-hidden />
            </button>
          )}
        </header>
        {children}
        {acoes ? <div className="xg-linha xg-janela__acoes">{acoes}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

/** "Chamar um adulto": a frase que a criança mostra. */
export function JanelaDoAdulto({ motivo, aoFechar }: { motivo: string; aoFechar: () => void }) {
  return (
    <Janela
      icone={HeartHandshake}
      cor="azul"
      titulo="Mostre esta tela para um adulto."
      frase={motivo}
      aoFechar={aoFechar}
      acoes={
        <Botao icone={Check} cheio onClick={aoFechar}>
          Já mostrei
        </Botao>
      }
    />
  )
}

/** Uma linha dentro de uma janela: um aviso ou, com `aoTocar`, uma escolha. */
export function LinhaDaJanela({
  icone,
  cor = 'cinza',
  figura,
  titulo,
  frase,
  direita,
  aoTocar,
}: {
  icone?: LucideIcon
  cor?: CorDoExplorador
  figura?: ReactNode
  titulo: string
  frase?: string
  direita?: ReactNode
  aoTocar?: () => void
}) {
  const miolo = (
    <>
      {figura ? (
        <span className="xg-figura xg-item__figura" aria-hidden>
          {figura}
        </span>
      ) : icone ? (
        <Ladrilho icone={icone} cor={cor} />
      ) : null}
      <span className="xg-item__texto">
        <span className="sz-display">{titulo}</span>
        {frase ? <span className="xg-mudo">{frase}</span> : null}
      </span>
      {direita}
    </>
  )
  if (!aoTocar) return <li className="xg-item">{miolo}</li>
  return (
    <li>
      <button type="button" className="xg-item" onClick={aoTocar}>
        {miolo}
      </button>
    </li>
  )
}

/** Um recado de página inteira: o Zappy (ou uma figura), a frase e os botões. */
export function Recado({
  titulo,
  frase,
  pose = 'speaking',
  arte,
  children,
  alerta = false,
}: {
  titulo: string
  frase?: string
  pose?: PoseDoZappy
  arte?: ReactNode
  children?: ReactNode
  alerta?: boolean
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="fx-carta xg-recado">
      {arte ? (
        <span className="xg-figura xg-recado__arte" aria-hidden>
          {arte}
        </span>
      ) : (
        <img src={`/zappy/${pose}.webp`} alt="" width={290} height={290} />
      )}
      <div className="xg-recado__texto" role={alerta ? 'alert' : undefined}>
        <div className="xg-linha xg-linha--junta">
          <h2 id={id} className="sz-display">
            {titulo}
          </h2>
          <Ouvir textos={[titulo, frase]} rotulo="Ouvir o recado" redondo />
        </div>
        {frase ? <p>{frase}</p> : null}
        {children ? <div className="xg-linha">{children}</div> : null}
      </div>
    </section>
  )
}

/** Depois de quanto tempo a tela cheia diz que está demorando. */
export const DEMORA_MS = 8000
/** A espera curta não aparece. */
export const ESPERA_CURTA_MS = 500

/** A tela cheia na cor da ferramenta ("Criando o seu jogo", "Abrindo o Estúdio"). */
export function TelaCheia({
  titulo,
  cor,
  figura,
  aoTentar,
  aoVoltar,
}: {
  titulo: string
  cor: CorDoExplorador
  figura: ReactNode
  aoTentar?: () => void
  aoVoltar?: () => void
}) {
  const [fase, setFase] = useState<'nada' | 'espera' | 'demora'>('nada')
  const [adulto, setAdulto] = useState(false)
  useEffect(() => {
    const espera = setTimeout(() => setFase('espera'), ESPERA_CURTA_MS)
    const demora = setTimeout(() => setFase('demora'), DEMORA_MS)
    return () => {
      clearTimeout(espera)
      clearTimeout(demora)
    }
  }, [])
  if (fase === 'nada' || typeof document === 'undefined') return null
  const demorou = fase === 'demora' && (aoTentar || aoVoltar)
  return createPortal(
    <div className="xg-cheia" style={corDoExplorador(cor)}>
      <div role="status" className="xg-cheia__miolo">
        <span className="xg-figura xg-cheia__figura" aria-hidden>
          {figura}
        </span>
        <p className="sz-display xg-cheia__titulo">
          {demorou ? 'Está demorando um pouco' : titulo}
        </p>
        <span className="fx-pontos xg-pontos" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      </div>
      {demorou ? (
        <div className="xg-linha xg-cheia__acoes">
          {aoTentar ? (
            <Botao cor="amarelo" onClick={aoTentar}>
              Tentar de novo
            </Botao>
          ) : null}
          {aoVoltar ? (
            <Botao cor="branco" icone={ArrowLeft} onClick={aoVoltar}>
              Voltar
            </Botao>
          ) : null}
          <Botao cor="branco" icone={HeartHandshake} onClick={() => setAdulto(true)}>
            Chamar um adulto
          </Botao>
        </div>
      ) : null}
      {adulto ? (
        <JanelaDoAdulto
          motivo="Está demorando para abrir. Pode ser a internet. O que você fez continua guardado."
          aoFechar={() => setAdulto(false)}
        />
      ) : null}
    </div>,
    document.body,
  )
}

/** A faixa escura presa embaixo: o que aconteceu e, quando dá, o botão de desfazer. */
export function Aviso({
  texto,
  fala,
  acao,
  aoFechar,
}: {
  texto: string
  /** O que o Ouvir lê (sem o nome da criação). */
  fala: string
  acao?: { texto: string; icone?: LucideIcon; aoTocar: () => void } | null
  aoFechar: () => void
}) {
  return (
    <div className="xg-aviso">
      <p role="status" className="sz-display">
        {texto}
      </p>
      <Ouvir textos={[fala]} rotulo="Ouvir o aviso" redondo />
      {acao ? (
        <Botao cor="amarelo" icone={acao.icone} onClick={acao.aoTocar}>
          {acao.texto}
        </Botao>
      ) : null}
      <button
        type="button"
        className="xg-fechar xg-fechar--claro"
        aria-label="Fechar o aviso"
        onClick={aoFechar}
      >
        <X className="size-6" strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}
