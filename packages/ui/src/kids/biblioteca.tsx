import { clsx } from 'clsx'
import { Play } from 'lucide-react'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { Estrelas } from './selo'
import { type Icone, tinta } from './tipos'

/**
 * A barra do mapa, do jogo, do desafio, do simulado e das ferramentas: Voltar à esquerda, a placa ou
 * o nome, e as ações à direita (dentro de `kz-solto`).
 */
export function Barra({
  rotulo,
  className,
  children,
}: {
  rotulo?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div role="toolbar" aria-label={rotulo} className={clsx('kz-barra', className)}>
      {children}
    </div>
  )
}

/** A plaquinha na cor da matéria. O desenho existe na Faísca e no Explorador; o lugar, do Explorador em diante. */
export function Placa({
  nome,
  lugar,
  cor,
  icone,
  nivel: Titulo = 'h1',
}: {
  nome: ReactNode
  /** "Computação, nível básico" */
  lugar?: ReactNode
  cor: CorDeFuncao
  icone?: Icone
  nivel?: 'h1' | 'h2' | 'span'
}) {
  return (
    <div className="kz-placa" style={tinta(cor)}>
      {icone ? <Ladrilho icone={icone} cor={cor} /> : null}
      <span className="kz-placa__texto">
        <Titulo className="kz-nome">{nome}</Titulo>
        {lugar ? <span className="kz-placa__lugar">{lugar}</span> : null}
      </span>
    </div>
  )
}

/** Uma parada do mapa: abre um jogo. Lida como "Parada 3, Onde guardar?, 2 de 3 estrelas". */
export function Parada<C extends ElementType = 'button'>({
  como,
  nome,
  numero,
  icone,
  cor,
  estrelas,
  total = 3,
  agora = false,
  className,
  ...resto
}: {
  como?: C
  nome: string
  numero?: number
  icone: Icone
  cor: CorDeFuncao
  /** `null` quando as estrelas não vieram: somem, em vez de zerar. */
  estrelas?: number | null
  total?: number
  agora?: boolean
  className?: string
} & Omit<
  ComponentPropsWithoutRef<C>,
  | 'como'
  | 'nome'
  | 'numero'
  | 'icone'
  | 'cor'
  | 'estrelas'
  | 'total'
  | 'agora'
  | 'className'
  | 'children'
>) {
  const Etiqueta: ElementType = como ?? 'button'
  const partes = [
    numero ? `Parada ${numero}` : null,
    nome,
    estrelas == null ? null : `${estrelas} de ${total} estrelas`,
  ].filter(Boolean)
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      aria-label={partes.join(', ')}
      data-agora={agora || undefined}
      className={clsx('kz-parada', className)}
      style={tinta(cor)}
    >
      <span className="kz-parada__bola">
        <Desenho icone={icone} />
        {numero ? <b className="kz-parada__numero">{numero}</b> : null}
      </span>
      <b className="kz-parada__nome">{nome}</b>
      {estrelas == null ? null : (
        <span className="kz-parada__estrelas" aria-hidden>
          <Estrelas acesas={estrelas} total={total} />
        </span>
      )}
    </Etiqueta>
  )
}

/** O convite no alto do mapa, que leva direto para a parada certa. */
export function Convite<C extends ElementType = 'a'>({
  como,
  acao,
  nome,
  className,
  ...resto
}: {
  como?: C
  /** "Começar", "Continuar, rodada 2 de 3", "Jogar de novo" */
  acao: string
  nome: string
  className?: string
} & Omit<ComponentPropsWithoutRef<C>, 'como' | 'acao' | 'nome' | 'className' | 'children'>) {
  const Etiqueta: ElementType = como ?? 'a'
  return (
    <Etiqueta {...resto} className={clsx('kz-carta kz-convite', className)}>
      <span className="kz-convite__texto">
        <span className="kz-apoio">{acao}</span>
        <b className="kz-nome">{nome}</b>
      </span>
      <Ladrilho icone={Play} cor="amarelo" />
    </Etiqueta>
  )
}
