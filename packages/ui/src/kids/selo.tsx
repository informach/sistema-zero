import { clsx } from 'clsx'
import { Check, Monitor, RefreshCw, Star, X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Botao } from './botao'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { type Icone, tinta } from './tipos'

/**
 * `feito` verde, `agora` azul, `novo` amarelo, `premio` moedas e dias, `aqui` gravação local, `lembrete` azul claro, e
 * `parou` vermelho claro, só para o jogo que parou com um problema.
 */
export type TipoDoSelo =
  | 'feito'
  | 'agora'
  | 'novo'
  | 'premio'
  | 'aqui'
  | 'lembrete'
  | 'parou'
  | 'neutro'

/** Conta um estado em uma ou duas palavras: Feita, Agora, Trancada, Novo. Nunca é botão. */
export function Selo({
  tipo = 'neutro',
  icone,
  cor,
  className,
  children,
}: {
  tipo?: TipoDoSelo
  icone?: Icone
  /** A plaquinha da matéria: o desenho vai num ladrilho desta cor. */
  cor?: CorDeFuncao
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={clsx(
        'kz-selo',
        cor ? 'kz-selo--materia' : tipo !== 'neutro' && `kz-selo--${tipo}`,
        className,
      )}
    >
      {!icone ? null : cor ? (
        <Ladrilho icone={icone} cor={cor} />
      ) : (
        <Desenho icone={icone} traco={3} />
      )}
      {children}
    </span>
  )
}

/**
 * O verbo de cada parte da aula, em maiúsculas: Assista e O Zappy fala azuis, Faça você verde, Crie
 * roxo, Responda laranja. Sem cor, o cinza do que ainda está em preparo.
 */
export function RotuloDaAtividade({
  icone,
  cor,
  children,
}: {
  icone: Icone
  cor?: CorDeFuncao
  children: ReactNode
}) {
  return (
    <span className="kz-rotulo" style={cor && tinta(cor)}>
      <Desenho icone={icone} />
      {children}
    </span>
  )
}

export type EstadoDoGuardado = 'guardado' | 'guardando' | 'aqui' | 'falhou'

/**
 * Se a criação está guardada, com as mesmas quatro palavras nas quatro ferramentas e nos
 * personagens. Quando falha, vira botão.
 */
export function Guardado({
  estado,
  onTentar,
  naBarra = false,
  className,
}: {
  estado: EstadoDoGuardado
  onTentar?: () => void
  /** Na barra das ferramentas o selo é curto, e quem explica e tenta de novo é o `AvisoDaBarra`. */
  naBarra?: boolean
  className?: string
}) {
  if (estado === 'falhou' && !naBarra)
    return (
      <Botao papel="denovo" onClick={onTentar} className={className}>
        Não guardou. Tentar de novo
      </Botao>
    )
  return (
    <span role="status" className={className}>
      {estado === 'guardado' ? (
        <Selo tipo="feito" icone={Check}>
          Guardado
        </Selo>
      ) : estado === 'guardando' ? (
        <Selo icone={RefreshCw}>Guardando</Selo>
      ) : estado === 'falhou' ? (
        <Selo tipo="parou" icone={X}>
          Não guardou
        </Selo>
      ) : (
        <Selo tipo="aqui" icone={Monitor}>
          {naBarra ? 'Neste computador' : 'Guardado neste computador'}
        </Selo>
      )}
    </span>
  )
}

/** Uma estrela só, para juntar a um nome ou a um botão que já diz o que ela vale. */
export function Estrela({ cheia }: { cheia: boolean }) {
  return (
    <span className="kz-estrelas" aria-hidden>
      <Star strokeWidth={1.8} data-cheia={cheia || undefined} />
    </span>
  )
}

/** As estrelas do jogo: "2 de 3 estrelas". */
export function Estrelas({
  acesas,
  total = 3,
  lado,
  className,
}: {
  acesas: number
  total?: number
  /** Medida em CSS, sempre a partir da régua: `var(--fx-ladrilho)`. */
  lado?: string
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={`${acesas} de ${total} estrelas`}
      className={clsx('kz-estrelas', className)}
      style={lado ? ({ '--kz-estrela-lado': lado } as CSSProperties) : undefined}
    >
      {Array.from({ length: total }, (_, i) => (
        <Star
          // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da estrela
          key={i}
          aria-hidden
          strokeWidth={1.8}
          data-cheia={i < acesas || undefined}
        />
      ))}
    </span>
  )
}
