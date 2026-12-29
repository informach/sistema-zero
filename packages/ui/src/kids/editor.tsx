'use client'

import { clsx } from 'clsx'
import { Info, Monitor, Pencil, X } from 'lucide-react'
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef, useState } from 'react'
import { Desenho } from './icone'
import type { Icone } from './tipos'

/**
 * O nome da criação. Tocar nele (ou no lápis) troca o nome por um campo: Enter ou sair do campo
 * guarda, Esc desiste. Pelo teclado, o foco volta para o nome. Com `onAbrir`, abre a janela "Mudar o
 * nome": o Pinta e o Molda conferem o nome antes de guardar.
 */
function NomeDaCriacao({
  nome,
  onMudar,
  onAbrir,
  campo,
}: {
  nome: string
  onMudar?: (nome: string) => void
  onAbrir?: () => void
  campo: string
}) {
  const [mudando, setMudando] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const texto = useRef<HTMLInputElement>(null)
  const devolver = useRef(false)

  useEffect(() => {
    if (mudando) texto.current?.select()
    else if (devolver.current) {
      devolver.current = false
      botao.current?.focus()
    }
  }, [mudando])

  function terminar(guardar: boolean) {
    const novo = texto.current?.value.trim()
    if (guardar && novo && novo !== nome) onMudar?.(novo)
    setMudando(false)
  }

  if (!onMudar && !onAbrir)
    return (
      <span className="kz-editor__nome" title={nome}>
        <span>{nome}</span>
      </span>
    )
  if (mudando)
    return (
      <input
        ref={texto}
        name="nome-da-criacao"
        aria-label={campo}
        className="kz-campo__caixa kz-editor__campo"
        defaultValue={nome}
        maxLength={120}
        autoComplete="off"
        onBlur={() => terminar(true)}
        onKeyDown={(evento) => {
          if (evento.key !== 'Enter' && evento.key !== 'Escape') return
          evento.preventDefault()
          devolver.current = true
          terminar(evento.key === 'Enter')
        }}
      />
    )
  return (
    <button
      ref={botao}
      type="button"
      title="Mudar o nome"
      aria-haspopup={onAbrir ? 'dialog' : undefined}
      className="kz-editor__nome"
      onClick={onAbrir ?? (() => setMudando(true))}
    >
      <span>{nome}</span>
      <Desenho icone={Pencil} />
    </button>
  )
}

/**
 * A barra do alto das quatro ferramentas, com uma criação aberta: Voltar, miniatura, nome com lápis
 * e Guardado à esquerda; os comandos da ferramenta no meio; à direita os painéis, os Apoios, a
 * ajuda, Desfazer, Refazer, Mais opções e o último botão. A ordem é a mesma nas quatro.
 *
 * Ela mede o próprio espaço (a ferramenta também abre dentro da aula): no tablet saem o lápis e a
 * palavra da ajuda; no celular, a miniatura, o Guardado e a palavra do último botão. O que não couber
 * mais, quem chama leva para "Mais opções". No Realizador valem as barras originais.
 */
export function BarraDoEditor({
  voltar,
  miniatura,
  nome,
  onMudarNome,
  onAbrirNome,
  campoDoNome = 'Nome',
  guardado,
  meio,
  children,
  fim,
  daAula,
  curto = false,
  aviso,
  className,
}: {
  /** O `Voltar`. Dentro da aula não há para onde voltar: entram os Apoios. */
  voltar?: ReactNode
  miniatura?: ReactNode
  nome: string
  onMudarNome?: (nome: string) => void
  /** No lugar do campo, a janela "Mudar o nome" da galeria. */
  onAbrirNome?: () => void
  /** O nome do campo do lápis: "Nome do jogo". */
  campoDoNome?: string
  guardado?: ReactNode
  meio?: ReactNode
  /** Os botões da direita, na ordem da ficha. */
  children?: ReactNode
  /** O último botão: "Pronto!" no Pinta, no Molda e no Pensa, "Compartilhar" no Estúdio. */
  fim?: ReactNode
  /**
   * Dentro da aula, com a ferramenta na tela toda: Vídeo, Recomeçar, Reduzir e Enviar meu projeto.
   * No computador entram na mesma linha; no tablet e no celular, na de baixo.
   */
  daAula?: ReactNode
  /** No tablet, os botões da direita ficam só com o desenho: "Compartilhar" é comprido. */
  curto?: boolean
  /** O `AvisoDaBarra`: fica embaixo da barra e empurra a tela, sem cobrir o trabalho. */
  aviso?: ReactNode
  className?: string
}) {
  return (
    <header className={clsx('kz-editor', className)}>
      <div className="kz-barra">
        <div className="kz-editor__comeco">
          {voltar}
          {miniatura ? (
            <span aria-hidden className="kz-editor__miniatura">
              {miniatura}
            </span>
          ) : null}
          <NomeDaCriacao
            nome={nome}
            onMudar={onMudarNome}
            onAbrir={onAbrirNome}
            campo={campoDoNome}
          />
          {guardado ? <span className="kz-editor__guardado">{guardado}</span> : null}
        </div>
        {meio ? <div className="kz-editor__meio">{meio}</div> : null}
        <div className="kz-editor__fim" data-curto={curto || undefined}>
          {children}
          {fim}
        </div>
        {daAula ? <div className="kz-editor__da-aula">{daAula}</div> : null}
      </div>
      {aviso}
    </header>
  )
}

const DO_AVISO = { falhou: X, aqui: Monitor, falta: Info } as const satisfies Record<string, Icone>

/**
 * O recado embaixo da barra: não guardou, guardou só neste computador, ou falta fazer algo antes de
 * compartilhar. Diz o que houve e o que fazer.
 */
export function AvisoDaBarra({
  estado,
  titulo,
  children,
  ouvir,
  acao,
}: {
  estado: keyof typeof DO_AVISO
  titulo: string
  children?: ReactNode
  ouvir?: ReactNode
  /** "Tentar de novo". Sem internet não há o que tentar. */
  acao?: ReactNode
}) {
  return (
    <div
      role={estado === 'falhou' ? 'alert' : 'status'}
      className="kz-editor__aviso"
      data-estado={estado}
    >
      <Desenho icone={DO_AVISO[estado]} traco={3} />
      <p>
        <strong>{titulo}</strong> {children}
      </p>
      {ouvir}
      {acao}
    </div>
  )
}

/**
 * O botão da barra que abre um painel ao lado do trabalho (Versões, Plano, Conferir): desenho e
 * palavra, sempre os dois. `emPe` põe a palavra embaixo do desenho, onde a barra tem mais botões;
 * `emPeNoCelular` faz isso só no celular, onde os botões deitados não cabem numa linha.
 */
export function BotaoDePainel({
  icone,
  aberto,
  emPe = false,
  emPeNoCelular = false,
  className,
  children,
  ...resto
}: {
  icone?: Icone
  aberto?: boolean
  emPe?: boolean
  emPeNoCelular?: boolean
} & ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type="button"
      aria-expanded={aberto}
      {...resto}
      className={clsx(
        'kz-quadrado kz-painel-botao',
        emPe && 'kz-painel-botao--em-pe',
        emPeNoCelular && 'kz-botao--em-pe-no-celular',
        className,
      )}
    >
      {icone ? <Desenho icone={icone} /> : null}
      {children ? <span>{children}</span> : null}
    </button>
  )
}
