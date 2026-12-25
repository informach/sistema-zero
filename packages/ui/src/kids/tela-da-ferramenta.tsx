'use client'

import { clsx } from 'clsx'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
import { LugarDaFerramenta, LugarDoFim, LugarDoPainel } from './lugar-do-painel'
import type { CorDeFuncao } from './regua'
import { tinta } from './tipos'

/**
 * Uma ferramenta com uma criação aberta, de ponta a ponta: a barra, a mesa (os instrumentos, o
 * trabalho e a coluna da direita) e o rodapé. O painel aberto fica no lugar da coluna, e é ali que a
 * ajuda da plataforma abre. Em tela menor nada vira aba: no tablet em pé a coluna desce para baixo do
 * trabalho; no celular a mesa rola, com os instrumentos sempre à vista.
 */
export function TelaDaFerramenta({
  barra,
  avisos,
  rodape,
  janelas,
  parada = false,
  className,
  children,
  ...resto
}: Omit<ComponentPropsWithoutRef<'section'>, 'children'> & {
  barra: ReactNode
  /** O que não foi guardado, embaixo da barra. */
  avisos?: ReactNode
  rodape?: ReactNode
  janelas?: ReactNode
  /** A criação está indo para outro lugar: nada muda na mesa. */
  parada?: boolean
  /** Na ordem: `Instrumentos`, o trabalho e o `LadoDaFerramenta`. */
  children: ReactNode
}) {
  return (
    <LugarDaFerramenta>
      <section {...resto} className={clsx('kz-ferramenta', className)}>
        {barra}
        {avisos}
        <div className="kz-ferramenta__mesa" inert={parada}>
          {children}
          <LugarDoFim />
          <LugarDoPainel />
        </div>
        {rodape}
        {janelas}
      </section>
    </LugarDaFerramenta>
  )
}

/** Os instrumentos (Pinta) ou as peças (Molda), à esquerda do trabalho. */
export function Instrumentos({
  rotulo,
  colunas = 1,
  className,
  children,
}: {
  rotulo: string
  /** Quantas lado a lado, quando a faixa tem muitas. */
  colunas?: 1 | 2 | 3
  className?: string
  children: ReactNode
}) {
  return (
    <nav aria-label={rotulo} data-colunas={colunas} className={clsx('kz-instrumentos', className)}>
      {children}
    </nav>
  )
}

/** Um instrumento: o desenho no ladrilho e a palavra embaixo. O escolhido fica marcado em azul. */
export function Instrumento({
  nome,
  cor,
  desenho,
  escolhido,
  tecla,
  novo,
  className,
  ...resto
}: Omit<ComponentPropsWithoutRef<'button'>, 'children'> & {
  nome: string
  cor: CorDeFuncao
  desenho: ReactNode
  /** Sem ele o botão só faz (as peças do Molda), não fica marcado. */
  escolhido?: boolean
  /** A letra do teclado. O canto dela só aparece onde há teclado à mão. */
  tecla?: string | null
  /** Ainda não foi usado: o ponto no canto e o que o leitor de tela diz. */
  novo?: string | false
}) {
  return (
    <button
      type="button"
      {...resto}
      aria-pressed={escolhido}
      className={clsx('kz-instrumento', className)}
    >
      <span className="kz-ladrilho" style={tinta(cor)} aria-hidden>
        {desenho}
      </span>
      {nome}
      {novo ? (
        <>
          <span className="kz-instrumento__novo" aria-hidden />
          <span className="kz-so-leitor">{novo}</span>
        </>
      ) : null}
      {tecla ? (
        <kbd className="kz-instrumento__tecla" aria-hidden>
          {tecla}
        </kbd>
      ) : null}
    </button>
  )
}

/** A coluna da direita: as cores, o que está escolhido, as partes e o Zappy no fim. */
export function LadoDaFerramenta({
  rotulo,
  className,
  children,
  ...resto
}: Omit<ComponentPropsWithoutRef<'aside'>, 'children'> & { rotulo?: string; children: ReactNode }) {
  return (
    <aside {...resto} aria-label={rotulo} className={clsx('kz-lado-da-ferramenta', className)}>
      {children}
    </aside>
  )
}

export interface CorDaCriacao {
  id: string
  /** O nome que a criança ouve: "azul claro". */
  nome: string
  /** O valor que pinta. É dado da criação, não cor da plataforma. */
  hex: string
}

/** As bolinhas de cor da criação. `escrito` põe o nome do grupo em cima delas. */
export function CoresDaFerramenta({
  nome,
  escrito,
  cores,
  escolhida,
  colunas,
  parada,
  onCor,
}: {
  nome: string
  escrito?: string
  cores: readonly CorDaCriacao[]
  /** O `id` da cor de agora. */
  escolhida: string | null
  colunas?: number
  parada?: boolean
  onCor: (id: string) => void
}) {
  return (
    <fieldset
      aria-label={nome}
      className="kz-cores"
      style={colunas ? ({ '--kz-colunas': colunas } as CSSProperties) : undefined}
    >
      {escrito ? <legend>{escrito}</legend> : null}
      {cores.map((cor) => (
        <button
          key={cor.id}
          type="button"
          className="kz-cor"
          aria-label={cor.nome}
          aria-pressed={cor.id === escolhida}
          disabled={parada}
          style={{ background: cor.hex }}
          onClick={() => onCor(cor.id)}
        />
      ))}
    </fieldset>
  )
}

/**
 * Um ajuste do que se está fazendo: a grossura, a forma, girar, a vista, copiar. O desenho e a
 * palavra ao lado; `jeito` põe a palavra embaixo ou deixa só o desenho (o leitor de tela diz o nome).
 */
export function Ajuste({
  nome,
  desenho,
  jeito = 'ao-lado',
  escolhido,
  tirar = false,
  className,
  ...resto
}: Omit<ComponentPropsWithoutRef<'button'>, 'children'> & {
  nome: string
  desenho?: ReactNode
  jeito?: 'ao-lado' | 'embaixo' | 'so-desenho'
  escolhido?: boolean
  tirar?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={jeito === 'so-desenho' ? nome : undefined}
      {...resto}
      aria-pressed={escolhido}
      className={clsx(
        'kz-ajuste',
        jeito !== 'ao-lado' && `kz-ajuste--${jeito}`,
        tirar && 'kz-ajuste--tirar',
        className,
      )}
    >
      {desenho}
      {jeito === 'so-desenho' ? null : <span>{nome}</span>}
    </button>
  )
}

/** Os ajustes que andam juntos: um embaixo do outro, em `colunas` ou numa linha. */
export function Ajustes({
  nome,
  escrito,
  colunas = 1,
  children,
  className,
  ...resto
}: Omit<ComponentPropsWithoutRef<'fieldset'>, 'children'> & {
  nome: string
  /** Escreve o nome em cima ("Como ela fica"). */
  escrito?: boolean
  colunas?: 1 | 2 | 3 | 4 | 'linha'
  children: ReactNode
}) {
  return (
    <fieldset
      aria-label={nome}
      data-colunas={colunas}
      {...resto}
      className={clsx('kz-ajustes', className)}
    >
      {escrito ? <legend>{nome}</legend> : null}
      {children}
    </fieldset>
  )
}
