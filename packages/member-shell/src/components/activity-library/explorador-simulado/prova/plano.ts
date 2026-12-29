'use client'

import type { QuestaoNoPlano, TrechoNoPlano } from '@sistemazero/ui/kids/jogo'
import { type ReactNode, useEffect, useState } from 'react'
import type { EstadoDoSimulado } from '../estado'
import type { Unidade } from '../modelo-inventor-telas'
import type { Legenda } from './questao'

/** O plano da prova: como está cada questão, em que trecho ela fica e quanto tempo já passou. */

type NoTrecho = QuestaoNoPlano & Readonly<{ trecho: number }>

/** As questões agrupadas pelos trechos da prova, na ordem dela. */
export const trechosNoPlano = (
  trechos: number,
  questoes: readonly NoTrecho[],
  /** Ao lado do nome do trecho: o ritmo ou a meta. */
  lado?: (trecho: number) => ReactNode,
): TrechoNoPlano[] =>
  Array.from({ length: trechos }, (_, t) => ({
    nome: trechos > 1 ? `Trecho ${t + 1}` : undefined,
    lado: lado?.(t),
    questoes: questoes.filter((questao) => questao.trecho === t),
  }))

/** O que cada cor quer dizer, do Inventor em diante. */
export const LEGENDA_COM_CONFERI: Legenda = [
  { estado: 'respondida', nome: 'Respondida' },
  { estado: 'conferida', nome: 'Conferi' },
  { estado: 'marcada', nome: 'Vou verificar' },
  { estado: 'pulada', nome: 'Pulada' },
]

/** Do Inventor em diante: a questão em itens (a, b e c) é uma só no plano. */
export function unidadesNoPlano(
  unidades: readonly Unidade[],
  { resp, marcadas, conferidas, puladas }: EstadoDoSimulado,
  /** A questão aberta; null fora dela. */
  atual: number | null,
): NoTrecho[] {
  return unidades.map((u, k) => {
    const feitos = u.passos.filter((i) => resp[i]).length
    const inteira = feitos === u.passos.length
    const verificar = u.passos.some((i) => resp[i] && marcadas[i])
    const conferi = inteira && !verificar && u.passos.every((i) => conferidas[i])
    const pulada = !feitos && u.passos.some((i) => puladas.has(i))
    const dito = inteira
      ? 'respondida'
      : feitos
        ? `${feitos} de ${u.passos.length} itens`
        : pulada
          ? 'pulada'
          : 'sem resposta'
    return {
      numero: u.numero,
      posicao: k,
      trecho: u.trecho,
      atual: atual === k,
      estado: verificar
        ? 'marcada'
        : conferi
          ? 'conferida'
          : inteira
            ? 'respondida'
            : pulada
              ? 'pulada'
              : 'livre',
      rotulo: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, ${dito}${
        conferi ? ', conferida' : verificar ? ', vai verificar' : ''
      }`,
    }
  })
}

/** "questões 4 a 6": o lado do trecho quando não há ritmo nem meta para mostrar. */
export function questoesDoTrecho(unidades: readonly Unidade[], trecho: number): string {
  const numeros = unidades.filter((u) => u.trecho === trecho).map((u) => u.numero)
  const [a, b] = [numeros[0] ?? 1, numeros[numeros.length - 1] ?? 1]
  return a === b ? `questão ${a}` : `questões ${a} a ${b}`
}

/** Os minutos da prova. Com o tempo à vista, a tela se atualiza de 15 em 15 segundos. */
export function useMinutosDaProva({
  tempoAVista,
  encerrada,
  tempoDeProvaMs,
}: EstadoDoSimulado): number {
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tempoAVista || encerrada) return
    const id = setInterval(() => setTique((n) => n + 1), 15_000)
    return () => clearInterval(id)
  }, [tempoAVista, encerrada])
  return Math.floor(tempoDeProvaMs() / 60_000)
}
