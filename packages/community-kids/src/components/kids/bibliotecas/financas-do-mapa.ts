import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import type {
  FinanceEdition,
  FinanceProgress,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { desde } from '@sistemazero/member-shell/components/kids'
import { Folder, ListChecks, type LucideIcon, Target } from 'lucide-react'
import {
  empty,
  financeEdition,
  financeNumber,
  financeTier,
} from '../construtor/financeira-progress'
import type { EstrelasDaBiblioteca, Missao } from './estrelas'

/** A tentativa vale nesta edição: as antigas continuam no histórico, sem dar estrela aqui. */
export const mesmaMissao = (tentativa: Pick<ActivityAttemptCard, 'activityTitle'>, m: Missao) =>
  financeNumber(tentativa.activityTitle) === financeNumber(m.title) &&
  financeTier(tentativa.activityTitle) === financeTier(m.title)

/** As janelas que moram dentro dos jogos e que o mapa também abre. */
const REGISTROS: Partial<Record<FinanceEdition, string>> = {
  'visionario-intermediario': 'notesVI',
  'visionario-avancado': 'notesVI',
  realizador: 'notesR',
  'realizador-intermediario': 'notesVI',
  'realizador-avancado': 'notesVI',
}
const REVISAO: Partial<Record<FinanceEdition, string>> = {
  'visionario-avancado': 'reviewVA',
  realizador: 'reviewVA',
  'realizador-intermediario': 'reviewRI',
  'realizador-avancado': 'reviewRI',
}
interface JanelaDoJogo {
  nome: string
  icone: LucideIcon
  acao: string
}

/** O que cada edição tem no mapa além das paradas. `acao` é a janela do jogo que o botão abre. */
export function ferramentasDoMapa(tier: FinanceEdition): {
  caderno: { nome: 'Caderno' | 'Diário'; acao?: string } | null
  /** Só no Realizador: "Meu registro", no lugar de "Para o adulto". */
  registro?: string
  extras: readonly JanelaDoJogo[]
} {
  const { faixa, nivel } = financeEdition(tier)
  const acao = REGISTROS[tier]
  const realizador = faixa === 'realizador'
  const revisao = REVISAO[tier]
  return {
    caderno: realizador
      ? null
      : desde(faixa, 'inventor')
        ? { nome: 'Diário', acao }
        : nivel === 'basico'
          ? null
          : { nome: 'Caderno' },
    registro: realizador ? acao : undefined,
    extras: [
      ...(realizador ? [{ nome: 'Por objetivo', icone: Target, acao: 'goalsR' }] : []),
      ...(revisao ? [{ nome: 'Revisão', icone: ListChecks, acao: revisao }] : []),
      ...(desde(faixa, 'visionario')
        ? [{ nome: 'Meu projeto', icone: Folder, acao: 'projects' }]
        : []),
    ],
  }
}

/** As mesmas estrelas do mapa, no formato que as janelas dos jogos leem. */
export function progressoDasEstrelas({ jogos, ultimo }: EstrelasDaBiblioteca): FinanceProgress {
  const progresso = empty()
  progresso.last = ultimo ?? 1
  for (const [i, { estrelas, rodada }] of jogos.entries()) {
    for (let r = 0; r < (estrelas ?? 0); r++) progresso.done[`${i + 1}-${r}`] = 1
    if (rodada) {
      progresso.rounds[i + 1] = rodada - 1
      progresso.draft[`${i + 1}-${rodada - 1}`] = {}
    }
  }
  return progresso
}
