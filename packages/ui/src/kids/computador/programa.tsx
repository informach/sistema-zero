'use client'

import { clsx } from 'clsx'
import { ArrowLeft, Copy, Ellipsis, Minus, Plus, Square, X } from 'lucide-react'
import {
  type ComponentProps,
  type KeyboardEventHandler,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { Botao } from '../botao'
import { Desenho } from '../icone'
import { Ladrilho } from '../ladrilho'
import { BotaoDeDesenho } from '../quadrado'
import { type Icone, tinta } from '../tipos'
import type { ProgramaDoComputador } from './moldura'

/** A janela de um programa, com a cor dele no cabeçalho. O contorno grosso é o do que está em uso. */
export function Programa({
  programa,
  titulo = programa.nome,
  emUso = true,
  cheia = false,
  onUsar,
  onTecla,
  onSoltarTecla,
  onMinimizar,
  onAumentar,
  onFechar,
  comandos,
  children,
  className,
  solta,
  lado,
  estreita = false,
  escondida = false,
}: {
  programa: ProgramaDoComputador
  /** O nome do arquivo ou do lugar, no lugar do nome do programa. */
  titulo?: ReactNode
  emUso?: boolean
  /** Na área inteira do computador. */
  cheia?: boolean
  onUsar?: () => void
  onTecla?: KeyboardEventHandler<HTMLElement>
  onSoltarTecla?: KeyboardEventHandler<HTMLElement>
  onMinimizar?: () => void
  onAumentar?: () => void
  onFechar?: () => void
  /** A linha de comandos, embaixo do cabeçalho. */
  comandos?: ReactNode
  children: ReactNode
  className?: string
  /** Do Arquiteto em diante, a janela anda pelo cabeçalho. */
  solta?: boolean
  /** Uma de duas janelas do mesmo programa: de onde sai e para onde vai. */
  lado?: 'esquerda' | 'direita'
  /** Fica ao lado da janela de trabalho sem tirar o lugar dela: a Calculadora. */
  estreita?: boolean
  /** Minimizada, ou atrás de outra: continua montada, sem aparecer. */
  escondida?: boolean
}) {
  const [lugar, mover] = useState({ x: 0, y: 0 })
  const caixa = useRef<HTMLElement>(null)
  const anda = solta && !cheia
  return (
    <section
      ref={caixa}
      tabIndex={-1}
      className={clsx('kz-programa', className)}
      style={{
        ...tinta(programa.cor),
        ...(anda && (lugar.x || lugar.y) ? { translate: `${lugar.x}px ${lugar.y}px` } : {}),
      }}
      data-em-uso={emUso}
      data-cheia={cheia || undefined}
      data-lado={lado}
      data-estreita={estreita || undefined}
      hidden={escondida}
      aria-label={typeof titulo === 'string' ? titulo : programa.nome}
      onKeyDownCapture={onTecla}
      onKeyUpCapture={onSoltarTecla}
      onPointerDownCapture={onUsar}
      onFocusCapture={onUsar}
    >
      <header
        data-anda={anda || undefined}
        onPointerDown={(e) => {
          if (anda && e.target instanceof Element && !e.target.closest('button'))
            e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const janela = caixa.current
          const area = janela?.offsetParent
          if (!janela || !area || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          // A janela não sai da área: os botões do cabeçalho ficam sempre à mão.
          const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = janela
          mover((p) => ({
            x: Math.min(area.clientWidth - w - x, Math.max(-x, p.x + e.movementX)),
            y: Math.min(area.clientHeight - h - y, Math.max(-y, p.y + e.movementY)),
          }))
        }}
      >
        <Ladrilho icone={programa.icone} cor={programa.cor} />
        <b className="kz-programa__nome">{titulo}</b>
        <span className="kz-programa__botoes">
          {onMinimizar ? (
            <button type="button" aria-label="Minimizar" data-minimizar onClick={onMinimizar}>
              <Desenho icone={Minus} traco={3} />
            </button>
          ) : null}
          {onAumentar ? (
            <button
              type="button"
              aria-label={cheia ? 'Diminuir a janela' : 'Aumentar a janela'}
              aria-pressed={cheia}
              data-aumentar
              onClick={onAumentar}
            >
              <Desenho icone={cheia ? Copy : Square} traco={3} />
            </button>
          ) : null}
          {onFechar ? (
            <button type="button" aria-label="Fechar" onClick={onFechar}>
              <Desenho icone={X} traco={3} />
            </button>
          ) : null}
        </span>
      </header>
      {comandos ? <div className="kz-programa__comandos">{comandos}</div> : null}
      <div className="kz-programa__dentro">{children}</div>
    </section>
  )
}

/** Um comando do programa: figura e palavra. Só aparece o que dá para usar agora. */
export function Comando({
  icone,
  children,
  tecla,
  ligado,
  onClick,
  disabled,
  soFigura = false,
  destaque = false,
  tipo = 'button',
}: {
  icone: Icone
  children: string
  /** O atalho do teclado, a partir do Arquiteto: "Ctrl C". */
  tecla?: string
  /** O que fica ligado: Negrito, Maior primeiro. */
  ligado?: boolean
  onClick?: () => void
  disabled?: boolean
  soFigura?: boolean
  /** O que a missão pede agora: Colar, com um arquivo na mão. */
  destaque?: boolean
  tipo?: 'button' | 'submit'
}) {
  return (
    <button
      type={tipo}
      className="kz-comando"
      aria-pressed={ligado}
      aria-label={soFigura ? children : undefined}
      aria-keyshortcuts={tecla?.replace('Ctrl ', 'Control+').replace(' ', '')}
      data-destaque={destaque || undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <Desenho icone={icone} />
      {soFigura ? null : children}
      {tecla ? <kbd aria-hidden>{tecla}</kbd> : null}
    </button>
  )
}

export interface ComandoDaLinha {
  nome: string
  icone: Icone
  tecla?: string
  ligado?: boolean
  onClick: () => void
}

/** Os comandos do que está escolhido, em uma linha. No celular, os dois primeiros e "Mais". */
export function Comandos({ rotulo, comandos }: { rotulo: string; comandos: ComandoDaLinha[] }) {
  const [mais, abrir] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!mais) return
    const fora = (e: Event) => {
      if (e.target instanceof Node && !caixa.current?.contains(e.target)) abrir(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [mais])
  return (
    <div
      ref={caixa}
      className="kz-comandos"
      role="group"
      aria-label={rotulo}
      data-mais={mais || undefined}
    >
      {comandos.map(({ nome, ...c }) => (
        <Comando
          key={nome}
          {...c}
          onClick={() => {
            abrir(false)
            c.onClick()
          }}
        >
          {nome}
        </Comando>
      ))}
      {comandos.length > 2 ? (
        <button
          type="button"
          className="kz-comando kz-comandos__mais"
          aria-label="Mais comandos"
          aria-expanded={mais}
          onClick={() => abrir(!mais)}
        >
          <Desenho icone={Ellipsis} />
        </button>
      ) : null}
    </div>
  )
}

/** Os lugares do computador: Este PC, Nuvem, as pastas e a Lixeira. */
export function Lugares<T extends string>({
  rotulo = 'Lugares',
  lugares,
  atual,
  onIr,
  emLinha = false,
}: {
  rotulo?: string
  lugares: readonly {
    id: T
    nome: string
    /** No celular: "PC". */
    curto?: string
    icone: Icone
    quantos?: number
    desligado?: boolean
  }[]
  atual: T
  onIr: (id: T) => void
  emLinha?: boolean
}) {
  return (
    <nav className="kz-lugares-do-pc" aria-label={rotulo} data-em-linha={emLinha || undefined}>
      {lugares.map((l) => (
        <button
          key={l.id}
          type="button"
          aria-current={l.id === atual || undefined}
          disabled={l.desligado}
          data-lugar={l.id}
          onClick={() => onIr(l.id)}
        >
          <Desenho icone={l.icone} />
          <span>{l.nome}</span>
          {l.curto ? <span aria-hidden>{l.curto}</span> : null}
          {l.quantos ? <small>{l.quantos}</small> : null}
        </button>
      ))}
    </nav>
  )
}

/** Coluna de um lado e o conteúdo do outro, com um traço no meio. No celular, um embaixo do outro. */
export const LadoALado = ({ lado, children }: { lado: ReactNode; children: ReactNode }) => (
  <div className="kz-com-lado">
    {lado}
    <div>{children}</div>
  </div>
)

/** Um lugar esperando: "A cópia aparece aqui". Com `onClick`, é onde tocar para soltar. */
export function LugarVazio({
  children,
  onClick,
  cheio = false,
}: {
  children: ReactNode
  onClick?: () => void
  cheio?: boolean
}) {
  return onClick ? (
    <button
      type="button"
      className="kz-lugar-vazio"
      data-cheio={cheio || undefined}
      onClick={onClick}
    >
      {children}
    </button>
  ) : (
    <p className="kz-lugar-vazio" data-cheio={cheio || undefined}>
      {children}
    </p>
  )
}

/** Uma peça grande de tocar: a saída do som, um lugar, uma loja. */
export function PecaDoPc({
  figura,
  nome,
  frase,
  escolhida,
  resposta,
  disabled,
  onClick,
  children,
  className,
}: {
  figura?: ReactNode
  nome?: ReactNode
  frase?: ReactNode
  escolhida?: boolean
  resposta?: 'certa' | 'quase'
  disabled?: boolean
  onClick?: () => void
  children?: ReactNode
  className?: string
}) {
  const dentro = (
    <>
      {figura}
      {nome ? <b className="kz-nome">{nome}</b> : null}
      {frase ? <span className="kz-apoio">{frase}</span> : null}
      {children}
    </>
  )
  // Sem o que fazer ao tocar, é só para olhar: não parece botão nem entra no Tab.
  if (!onClick)
    return (
      <div className={clsx('kz-peca-do-pc', className)} data-parada>
        {dentro}
      </div>
    )
  return (
    <button
      type="button"
      className={clsx('kz-peca-do-pc', className)}
      aria-pressed={!!escolhida}
      data-resposta={resposta}
      disabled={disabled}
      onClick={onClick}
    >
      {dentro}
    </button>
  )
}

/** A pergunta do fim da missão, numa faixa branca: sempre o mesmo lugar e o mesmo desenho. */
export function PerguntaDoPc({
  pergunta,
  respostas,
  escolhida,
  resposta,
  disabled,
  onEscolher,
}: {
  pergunta: string
  respostas: readonly { texto: string; figura?: ReactNode }[]
  escolhida?: string
  /** A cor da escolhida depois de Conferir. */
  resposta?: 'certa' | 'quase'
  disabled?: boolean
  onEscolher: (texto: string) => void
}) {
  const id = useId()
  return (
    <div
      className="kz-carta kz-pergunta-do-pc"
      role="group"
      aria-labelledby={id}
      data-com-figura={respostas.some((r) => r.figura) || undefined}
    >
      <b id={id}>{pergunta}</b>
      <span>
        {respostas.map((r) => (
          <button
            key={r.texto}
            type="button"
            className="kz-resposta-do-pc"
            aria-pressed={r.texto === escolhida}
            data-resposta={r.texto === escolhida ? resposta : undefined}
            disabled={disabled}
            onClick={() => onEscolher(r.texto)}
          >
            {r.figura}
            {r.texto}
          </button>
        ))}
      </span>
    </div>
  )
}

/** Um número que a criança muda, com o nome e a unidade: "Largura 4 m". */
export function ValorDoPc({
  rotulo,
  valor,
  min,
  max,
  unidade,
  onMudar,
}: {
  rotulo: string
  valor: number
  min: number
  max: number
  unidade?: string
  onMudar: (valor: number) => void
}) {
  return (
    <div className="kz-valor-do-pc" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      <BotaoDeDesenho
        icone={Minus}
        rotulo={`Diminuir ${rotulo}`}
        menor
        disabled={valor <= min}
        onClick={() => onMudar(valor - 1)}
      />
      <output aria-live="polite">
        {valor}
        {unidade ? <small> {unidade}</small> : null}
      </output>
      <BotaoDeDesenho
        icone={Plus}
        rotulo={`Aumentar ${rotulo}`}
        menor
        disabled={valor >= max}
        onClick={() => onMudar(valor + 1)}
      />
    </div>
  )
}

// A atividade de aula usa a barra do próprio bloco Faça você, sem abrir um diálogo.
export function PraticaNaAula({
  programa,
  className,
  onTecla,
  onSoltarTecla,
  children,
}: ComponentProps<typeof Programa>) {
  return (
    <section
      className={clsx('kz-pratica-na-aula', className)}
      style={tinta(programa.cor)}
      aria-label={programa.nome}
      onKeyDownCapture={onTecla}
      onKeyUpCapture={onSoltarTecla}
    >
      <div className="kz-programa__dentro">{children}</div>
    </section>
  )
}

/** A prática na biblioteca ocupa a tela e tem a sua própria saída. */
export function PraticaDireta({
  programa,
  titulo,
  className,
  onTecla,
  onSoltarTecla,
  onFechar,
  children,
}: ComponentProps<typeof Programa>) {
  const tela = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = tela.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={tela}
      className={clsx('kz-pratica-direta', className)}
      style={tinta(programa.cor)}
      aria-label={programa.nome}
      onKeyDownCapture={onTecla}
      onKeyUpCapture={onSoltarTecla}
      onCancel={(e) => {
        e.preventDefault()
        if (e.target === e.currentTarget) onFechar?.()
      }}
    >
      <header>
        <Botao papel="outro" icone={ArrowLeft} onClick={onFechar}>
          Voltar
        </Botao>
        <b>{titulo ?? programa.nome}</b>
      </header>
      <div className="kz-programa__dentro">{children}</div>
    </dialog>
  )
}
