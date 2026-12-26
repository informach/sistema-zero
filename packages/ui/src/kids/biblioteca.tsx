import { clsx } from 'clsx'
import { Check, Flag, Play } from 'lucide-react'
import type { ComponentPropsWithoutRef, CSSProperties, ElementType, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { Estrela, Estrelas } from './selo'
import { etiqueta, type Icone, tinta } from './tipos'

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
  numero,
  lugar,
  cor,
  icone,
  nivel: Titulo = 'h1',
}: {
  nome: ReactNode
  /** O da parada no mapa, na Faísca, para quem ainda não lê o nome. */
  numero?: number | null
  /** "Computação, nível básico" */
  lugar?: ReactNode
  cor: CorDeFuncao
  icone?: Icone
  nivel?: 'h1' | 'h2' | 'span'
}) {
  return (
    <div className="kz-placa" style={tinta(cor)}>
      {icone ? <Ladrilho icone={icone} cor={cor} /> : null}
      {numero ? <b className="kz-nome kz-placa__numero">{numero}</b> : null}
      <span className="kz-placa__texto">
        <Titulo className="kz-nome">{nome}</Titulo>
        {lugar ? <span className="kz-placa__lugar">{lugar}</span> : null}
      </span>
    </div>
  )
}

type PropsDaParada = {
  nome: string
  numero?: number
  icone: Icone
  cor: CorDeFuncao
  /** `null` quando as estrelas não vieram: somem, em vez de zerar. */
  estrelas?: number | null
  total?: number
  agora?: boolean
  /** O nome das três rodadas, no lugar da fileira de estrelas (Computação, do Inventor em diante). */
  rodadas?: readonly string[]
  /** A bandeira amarela de quem ainda deve alguma coisa: "Falta o desafio final". */
  falta?: string
  /** A largura do nome, em px, quando o mapa já calculou as linhas. */
  larguraDoNome?: number
  className?: string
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
  rodadas,
  falta,
  larguraDoNome,
  className,
  ...resto
}: { como?: C } & PropsDaParada &
  Omit<ComponentPropsWithoutRef<C>, 'como' | 'children' | keyof PropsDaParada>) {
  const Etiqueta = etiqueta(como, 'button')
  const partes = [
    numero ? `Parada ${numero}` : null,
    nome,
    estrelas == null ? null : `${estrelas} de ${total} estrelas`,
    falta ?? null,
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
        {falta ? (
          <span className="kz-parada__falta" title={falta}>
            <Desenho icone={Flag} traco={3} />
          </span>
        ) : null}
      </span>
      <b
        className="kz-parada__nome"
        style={larguraDoNome ? ({ maxWidth: `${larguraDoNome}px` } as CSSProperties) : undefined}
      >
        {nome}
      </b>
      {estrelas == null ? null : rodadas?.length ? (
        <span className="kz-parada__rodadas" aria-hidden>
          {rodadas.map((rodada, i) => (
            <span key={rodada}>
              <Estrela cheia={i < estrelas} />
              {rodada}
            </span>
          ))}
        </span>
      ) : (
        <span className="kz-parada__estrelas" aria-hidden>
          <Estrelas acesas={estrelas} total={total} />
        </span>
      )}
    </Etiqueta>
  )
}

/** A placa de um lugar do mapa: o nome e quantas paradas dele já ficaram prontas. */
export function PlacaDoLugar({
  nome,
  feitas,
  total,
  cor,
  pequena = false,
}: {
  nome: string
  /** `null` quando as estrelas não vieram: a conta some. */
  feitas: number | null
  total: number
  cor: CorDeFuncao
  pequena?: boolean
}) {
  return (
    <span className="kz-placa-do-lugar" data-pequena={pequena || undefined} style={tinta(cor)}>
      <b className="kz-nome">
        {feitas === total ? <Desenho icone={Check} traco={3.6} /> : null}
        {nome}
      </b>
      {feitas === null ? null : (
        <>
          <span>
            {feitas} de {total}
          </span>
          {/* Só do Visionário em diante. A conta acima já diz o mesmo para o leitor de tela. */}
          <span aria-hidden className="kz-placa-do-lugar__barra">
            <i style={{ width: `${(feitas / total) * 100}%` }} />
          </span>
        </>
      )}
    </span>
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
  const Etiqueta = etiqueta(como, 'a')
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
