'use client'

import { clsx } from 'clsx'
import { type ReactNode, useId, useRef } from 'react'
import { useDialogoAberto } from './dialogo'
import { Figura } from './fala'
import { Fechar } from './quadrado'

export interface MioloDaJanelaProps {
  /** O nome do título, que dá nome à janela. */
  id: string
  titulo: ReactNode
  /** A informação curta junto ao título, entre o símbolo e o Ouvir. */
  subtitulo?: ReactNode
  frase?: ReactNode
  /** Zappy no movimento certo, ou a figura do assunto. O Zappy some do Arquiteto em diante. */
  figura?: ReactNode
  figuraEhZappy?: boolean
  /** Na janela alinhada à esquerda: o quadrado do assunto, ao lado do título. */
  simbolo?: ReactNode
  ouvir?: ReactNode
  /** Lista, formulário ou texto: alinha à esquerda. */
  aEsquerda?: boolean
  /** A falha é lida na hora pelo leitor de tela. */
  alerta?: boolean
  acoes?: ReactNode
  children?: ReactNode
}

/** O de dentro da janela, na ordem de sempre. Os jogos que não são React usam só esta parte. */
export function MioloDaJanela({
  id,
  titulo,
  subtitulo,
  frase,
  figura,
  figuraEhZappy = true,
  simbolo,
  ouvir,
  aEsquerda = false,
  alerta = false,
  acoes,
  children,
}: MioloDaJanelaProps) {
  const nome = (
    <h2 id={id} className="kz-secao">
      {titulo}
    </h2>
  )
  return (
    <div
      role={alerta ? 'alert' : undefined}
      className="kz-janela__miolo"
      data-alinhado={aEsquerda ? 'esquerda' : undefined}
    >
      {figura ? (
        figuraEhZappy ? (
          <Figura zappy vezes={1.3} className="kz-janela__figura">
            {figura}
          </Figura>
        ) : (
          figura
        )
      ) : null}
      <div className="kz-janela__titulo">
        {simbolo}
        {subtitulo ? (
          <div className="kz-janela__cabecalho">
            {nome}
            <p className="kz-apoio">{subtitulo}</p>
          </div>
        ) : (
          nome
        )}
        {ouvir}
      </div>
      {frase ? <p className="kz-janela__frase">{frase}</p> : null}
      {children}
      {acoes ? <div className="kz-acoes">{acoes}</div> : null}
    </div>
  )
}

type Largura = 'comum' | 'larga' | 'inteira' | 'gaveta'
export const classeDaJanela = (largura: Largura, className?: string) =>
  clsx('kz-janela', largura !== 'comum' && `kz-janela--${largura}`, className)

export interface PropsDaJanela extends Omit<MioloDaJanelaProps, 'id' | 'acoes'> {
  onFechar: () => void
  /** O principal primeiro; "Agora não" depois. Recebe `fechar` quando precisa fechar a janela. */
  acoes?: ReactNode | ((fechar: () => void) => ReactNode)
  /**
   * São três larguras e só três: a comum, a larga (duas colunas, comparar ou escolher) e a inteira
   * (materiais e galerias). A gaveta vem da direita e, no celular, do pé da tela.
   */
  largura?: Largura
  /** Enquanto grava, a janela não fecha. */
  presa?: boolean
  /** Fechar só pede: quem chama decide se a janela sai ou volta um passo. */
  soPede?: boolean
  /** Um caminho só, sem o X: a versão nova, outra pessoa entrou, o prêmio que se confirma. */
  semX?: boolean
  className?: string
}

/**
 * Pede uma decisão ou mostra algo curto sem sair da tela. É um `<dialog>` de verdade: o foco fica
 * preso nela, Esc fecha, e quem abriu recebe o foco de volta. Quem chama só monta a janela enquanto
 * ela está aberta.
 */
export function Janela({
  onFechar,
  acoes,
  largura = 'comum',
  aEsquerda = largura !== 'comum',
  presa = false,
  soPede = false,
  semX = false,
  className,
  ...miolo
}: PropsDaJanela) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useDialogoAberto(ref)
  const fechar = () => {
    if (presa) return
    if (soPede) onFechar()
    else ref.current?.close()
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(evento) => {
        // O aviso da janela de cima sobe pela árvore do React até a de baixo.
        if (evento.target !== evento.currentTarget) return
        if (presa || soPede) evento.preventDefault()
        if (soPede && !presa) onFechar()
      }}
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
      className={classeDaJanela(largura, className)}
    >
      {semX ? null : <Fechar className="kz-janela__fechar" onClick={fechar} disabled={presa} />}
      <MioloDaJanela
        {...miolo}
        id={id}
        aEsquerda={aEsquerda}
        acoes={typeof acoes === 'function' ? acoes(fechar) : acoes}
      />
    </dialog>
  )
}
