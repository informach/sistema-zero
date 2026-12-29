'use client'

import { clsx } from 'clsx'

const SEMANA = [
  ['D', 'domingo'],
  ['S', 'segunda-feira'],
  ['T', 'terça-feira'],
  ['Q', 'quarta-feira'],
  ['Q', 'quinta-feira'],
  ['S', 'sexta-feira'],
  ['S', 'sábado'],
] as const
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** A data do aparelho em `AAAA-MM-DD`. */
function escrever(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`
}

function ler(dia: string): Date {
  const [ano, mes, numero] = dia.split('-').map(Number)
  return new Date(ano ?? 1970, (mes ?? 1) - 1, numero ?? 1)
}

/** "13 de março". */
export function diaDoMes(dia: string): string {
  const data = ler(dia)
  return `${data.getDate()} de ${MESES[data.getMonth()]}`
}

/** "sábado, 13 de março": o nome falado de cada dia. */
export function diaPorExtenso(dia: string): string {
  return `${SEMANA[ler(dia).getDay()]?.[1]}, ${diaDoMes(dia)}`
}

/** Os próximos `quantos` dias, com o de hoje, em `AAAA-MM-DD`. */
export function proximosDias(hoje: Date, quantos: number): string[] {
  return Array.from({ length: quantos }, (_, i) =>
    escrever(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i)),
  )
}

export interface Periodo {
  inicio: string | null
  fim: string | null
}

/**
 * O período depois de um toque: sem começo, ou já fechado, o toque marca o começo; com o começo
 * marcado, marca o fim. Antes do começo, os dois trocam de lugar.
 */
export function tocarDia(periodo: Periodo, dia: string): Periodo {
  if (!periodo.inicio || periodo.fim) return { inicio: dia, fim: null }
  return dia < periodo.inicio
    ? { inicio: dia, fim: periodo.inicio }
    : { inicio: periodo.inicio, fim: dia }
}

/** Marca um período nas próximas duas semanas, tocando no primeiro e no último dia. */
export function Dias({
  rotulo,
  hoje,
  periodo,
  onMudar,
  desligado = false,
  className,
}: {
  rotulo: string
  /** O primeiro dia da tabela. */
  hoje: Date
  periodo: Periodo
  onMudar: (periodo: Periodo) => void
  desligado?: boolean
  className?: string
}) {
  const dias = proximosDias(hoje, 14)
  const { inicio } = periodo
  const fim = periodo.fim ?? inicio
  return (
    <fieldset aria-label={rotulo} className={clsx('kz-dias', className)}>
      {dias.slice(0, 7).map((dia) => (
        <span key={dia} aria-hidden>
          {SEMANA[ler(dia).getDay()]?.[0]}
        </span>
      ))}
      {dias.map((dia) => (
        <button
          key={dia}
          type="button"
          aria-label={diaPorExtenso(dia)}
          aria-pressed={!!inicio && !!fim && dia >= inicio && dia <= fim}
          disabled={desligado}
          onClick={() => onMudar(tocarDia(periodo, dia))}
        >
          {ler(dia).getDate()}
        </button>
      ))}
    </fieldset>
  )
}
