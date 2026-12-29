import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { ReactNode } from 'react'
import type { Partida } from './partida'
export const titulosAjuda = {
  sair: 'Voltar à atividade?',
  ajuda: 'Como jogar',
  dica: 'Dica do Zappy',
  contas: 'Como calcular os custos',
  lucro: 'Como calcular o resultado',
  reset: 'Recomeçar?',
  pesquisa: 'Pesquisa de demanda',
  equilibrio: 'Ponto de equilíbrio',
  historico: 'Histórico',
}
export type TelaAjuda = keyof typeof titulosAjuda
export type Recursos = {
  faixa: AgeBand
  ativo: boolean
  imagens: Record<'happy' | 'celebrating' | 'thinking' | 'speaking', string>
  ouvir: (texto: string) => ReactNode
  tarefa?: {
    naAula?: boolean
    round: number
    scenario?: number
    titulo: string
    concluir: (valor: string) => void
  }
}
export type Rodada = Recursos & {
  dados: Partida
  atualiza: (p: Partial<Partida>) => void
  bip: (frequencia: number, sucesso?: boolean) => void
  proximo: () => void
}
