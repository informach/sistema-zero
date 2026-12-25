'use client'

import { clsx } from 'clsx'
import { Pencil } from 'lucide-react'
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef, useState } from 'react'
import { Desenho } from './icone'
import type { Icone } from './tipos'

/**
 * O nome da criação. Tocar nele (ou no lápis) troca o nome por um campo: Enter ou sair do campo
 * guarda, Esc desiste. Pelo teclado, o foco volta para o nome.
 */
function NomeDaCriacao({
  nome,
  onMudar,
  campo,
}: {
  nome: string
  onMudar?: (nome: string) => void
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

  if (!onMudar)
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
      className="kz-editor__nome"
      onClick={() => setMudando(true)}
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
  campoDoNome = 'Nome',
  guardado,
  meio,
  children,
  fim,
  curto = false,
  className,
}: {
  /** O `Voltar`. Dentro da aula não há para onde voltar: entram os Apoios. */
  voltar?: ReactNode
  miniatura?: ReactNode
  nome: string
  onMudarNome?: (nome: string) => void
  /** O nome do campo do lápis: "Nome do jogo". */
  campoDoNome?: string
  guardado?: ReactNode
  meio?: ReactNode
  /** Os botões da direita, na ordem da ficha. */
  children?: ReactNode
  /** O último botão: "Pronto!" no Pinta, no Molda e no Pensa, "Compartilhar" no Estúdio. */
  fim?: ReactNode
  /** No tablet, os botões da direita ficam só com o desenho: "Compartilhar" é comprido. */
  curto?: boolean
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
          <NomeDaCriacao nome={nome} onMudar={onMudarNome} campo={campoDoNome} />
          {guardado ? <span className="kz-editor__guardado">{guardado}</span> : null}
        </div>
        {meio ? <div className="kz-editor__meio">{meio}</div> : null}
        <div className="kz-editor__fim" data-curto={curto || undefined}>
          {children}
          {fim}
        </div>
      </div>
    </header>
  )
}

/**
 * O botão da barra que abre um painel ao lado do trabalho (Versões, Plano, Conferir): desenho e
 * palavra, sempre os dois. `emPe` põe a palavra embaixo do desenho, onde a barra tem mais botões.
 */
export function BotaoDePainel({
  icone,
  aberto,
  emPe = false,
  className,
  children,
  ...resto
}: {
  icone: Icone
  aberto?: boolean
  emPe?: boolean
} & ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type="button"
      aria-expanded={aberto}
      {...resto}
      className={clsx('kz-quadrado kz-painel-botao', emPe && 'kz-painel-botao--em-pe', className)}
    >
      <Desenho icone={icone} />
      <span>{children}</span>
    </button>
  )
}
