import { clsx } from 'clsx'
import { Check, Flame, Play, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import type { CorDeFuncao } from './regua'
import { tinta } from './tipos'

/** De 0 a 100, sem passar dos lados. */
const parte = (feito: number, total: number) =>
  total > 0 ? Math.min(100, Math.max(0, Math.round((feito / total) * 100))) : 0

/** Quanto já foi feito de uma coisa que tem fim, com a conta ao lado: "2 de 4 partes". */
export function Progresso({
  feito,
  total,
  rotulo,
  conta,
  cor = 'verde',
  className,
}: {
  feito: number
  total: number
  /** O que a barra mede: "Partes da aula". */
  rotulo: string
  /** A conta escrita. Sem ela, a tela já diz o número em outro lugar. */
  conta?: ReactNode
  cor?: CorDeFuncao
  className?: string
}) {
  return (
    <div className={clsx('kz-progresso', className)} style={tinta(cor)}>
      <span
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(feito, total)}
        className="kz-progresso__trilho"
      >
        <i style={{ width: `${parte(feito, total)}%` }} />
      </span>
      {conta ? <b className="kz-apoio kz-progresso__conta">{conta}</b> : null}
    </div>
  )
}

/** A meta de hoje, que recomeça todo dia: um anel que se fecha. */
export function Anel({ feito, total, rotulo }: { feito: number; total: number; rotulo: string }) {
  const volta = 2 * Math.PI * 24
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={rotulo} className="kz-anel">
      <circle cx="32" cy="32" r="24" />
      <circle
        cx="32"
        cy="32"
        r="24"
        strokeDasharray={`${(volta * parte(feito, total)) / 100} ${volta}`}
        transform="rotate(-90 32 32)"
      />
    </svg>
  )
}

export type EstadoDaParte = 'feito' | 'agora' | 'depois'
const DITO: Record<EstadoDaParte, string> = { feito: 'feita', agora: 'agora', depois: 'depois' }

function BolaDaParte({ estado, numero }: { estado: EstadoDaParte; numero: number }) {
  return (
    <span className="kz-partes__bola" data-estado={estado} aria-hidden>
      {estado === 'feito' ? <Desenho icone={Check} traco={3.6} /> : numero}
    </span>
  )
}

/**
 * As partes da aula de agora, com o nome de cada uma, sobre o `Destaque`. No celular ficam os
 * números e o nome da parte de agora.
 */
export function Partes({
  partes,
  rotulo = 'Partes da aula',
}: {
  partes: readonly { titulo: string; estado: EstadoDaParte }[]
  rotulo?: string
}) {
  const agora = partes.find((cada) => cada.estado === 'agora')
  if (!partes.length) return null
  return (
    <div className="kz-partes">
      {agora ? (
        <p className="kz-partes__agora" aria-hidden>
          Agora: {agora.titulo}
        </p>
      ) : null}
      <ol aria-label={rotulo}>
        {partes.map((cada, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
            key={i}
            aria-current={cada.estado === 'agora' ? 'step' : undefined}
          >
            <BolaDaParte estado={cada.estado} numero={i + 1} />
            <span className="kz-partes__nome">{cada.titulo}</span>
            <span className="kz-so-leitor">, {DITO[cada.estado]}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** O alto da aula: um pedaço por parte. A de agora tem contorno, e não só cor. */
export function BarraDePartes({ estados }: { estados: readonly EstadoDaParte[] }) {
  const agora = estados.indexOf('agora')
  return (
    <ol
      className="kz-barra-partes"
      aria-label={agora < 0 ? 'Partes da aula' : `Parte ${agora + 1} de ${estados.length}`}
    >
      {estados.map((estado, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={i}
          data-estado={estado}
          aria-current={estado === 'agora' ? 'step' : undefined}
        >
          <span className="kz-so-leitor">
            Parte {i + 1}, {DITO[estado]}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Quantas bolinhas cabem numa linha do celular. */
const CABEM = 8

/** Numa trilha comprida, as etapas em volta da de agora. */
function emVolta(feitas: number, total: number): number[] {
  const inicio = total <= CABEM ? 0 : Math.min(Math.max(0, feitas - 2), total - CABEM + 1)
  return Array.from({ length: total <= CABEM ? total : CABEM - 1 }, (_, i) => inicio + i)
}

/** As etapas de uma trilha em bolinhas ligadas: as feitas, a de agora maior e a estrela no fim. */
export function Bolinhas({
  feitas,
  total,
  rotulo,
  menor = false,
}: {
  feitas: number
  total: number
  /** "2 de 7 etapas". */
  rotulo: string
  /** Só os pontos, sem número: no cartão das outras trilhas. */
  menor?: boolean
}) {
  return (
    <span
      role="img"
      aria-label={rotulo}
      className={clsx('kz-bolinhas', menor && 'kz-bolinhas--menor')}
    >
      {emVolta(feitas, total).map((i) => {
        const estado: EstadoDaParte = i < feitas ? 'feito' : i === feitas ? 'agora' : 'depois'
        return (
          <i key={i} data-estado={estado}>
            {menor ? null : estado === 'feito' ? (
              <Desenho icone={Check} traco={3.6} />
            ) : estado === 'agora' ? (
              <Desenho icone={Play} />
            ) : i === total - 1 ? (
              <Desenho icone={Star} />
            ) : (
              i + 1
            )}
          </i>
        )
      })}
    </span>
  )
}

const DIAS = [
  ['S', 'segunda'],
  ['T', 'terça'],
  ['Q', 'quarta'],
  ['Q', 'quinta'],
  ['S', 'sexta'],
  ['S', 'sábado'],
  ['D', 'domingo'],
] as const

/** A semana dos dias seguidos, de segunda a domingo. O dia de hoje fica contornado. */
export function Semana({
  feitos,
  hoje,
  fogo = false,
}: {
  feitos: readonly boolean[]
  /** A posição do dia de hoje, a partir da segunda-feira. */
  hoje?: number
  /** Na página dos dias seguidos: o foguinho no lugar do desenho de certo, aceso ou apagado. */
  fogo?: boolean
}) {
  return (
    <ol aria-label="Dias da semana" className={clsx('kz-semana', fogo && 'kz-semana--fogo')}>
      {DIAS.map(([letra, nome], i) => (
        <li
          key={nome}
          aria-label={`${nome}: ${feitos[i] ? 'feito' : 'ainda não'}`}
          data-feito={feitos[i] || undefined}
          data-hoje={i === hoje || undefined}
        >
          <span aria-hidden>{letra}</span>
          <i aria-hidden>
            {fogo ? (
              <Desenho icone={Flame} />
            ) : feitos[i] ? (
              <Desenho icone={Check} traco={3.6} />
            ) : null}
          </i>
        </li>
      ))}
    </ol>
  )
}
