import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { LiveTodayView } from '@sistemazero/member-shell/lib/live/journey'
import type { HomeAction, HomeCreation, homeModel } from './home-model'
import type { MetaDoDia } from './meta-do-dia'
import type { ParteDaAula } from './partes-da-aula'
import type { TemaDoInventor } from './temas-do-inventor'
import type { LeagueMeView, MissionView, MyCourseView } from './types'

/** A aula de onde a pessoa parou: o nome, as partes e o que a de agora pede. */
export interface AulaDeAgora {
  aula: string | null
  partes: readonly ParteDaAula[]
  proxima: { titulo: string; objetivo: string | null } | null
}
export const SEM_AULA: AulaDeAgora = { aula: null, partes: [], proxima: null }

/** O dia no Início: os dias seguidos, a meta, as missões e a liga. O que não veio fica vazio. */
export interface DiaDoInicio {
  /** `null`: a família escondeu os dias seguidos, ou a leitura falhou. */
  dias: { seguidos: number; semana: readonly boolean[] | undefined; hoje: number } | null
  meta: MetaDoDia | null
  xpNaSemana: number | null
  missoes: readonly MissionView[]
  /** `null` também para quem não aparece no ranking. */
  liga: LeagueMeView | null
}
export const SEM_DIA: DiaDoInicio = {
  dias: null,
  meta: null,
  xpNaSemana: null,
  missoes: [],
  liga: null,
}

/** O teste que falhou no Estúdio ou a dúvida aberta no Pensa. */
export interface ItemParaRetomar {
  tipo: 'teste' | 'duvida'
  href: string
  titulo: string
  detalhe: string
}

export interface DadosDoInicio {
  faixa: AgeBand
  nome: string | null
  viewerId: string | null
  model: ReturnType<typeof homeModel>
  aula: AulaDeAgora
  dia: DiaDoInicio
  criacoes: readonly HomeCreation[]
  /** Alguma galeria não respondeu: sem nenhuma criação, a parte avisa no lugar de sumir. */
  criacoesFalharam: boolean
  paraRetomar: readonly ItemParaRetomar[]
  trilhas: LearnerTracksView | null
  cursosNovos: readonly MyCourseView[]
  encontro: LiveTodayView | null
  preferencias: {
    priorBlocks?: boolean
    priorCode?: boolean
    projectTheme?: TemaDoInventor
  }
  temPinta: boolean
  temPensa: boolean
  avisoDaFamilia: boolean
}

/** Quem acabou de chegar vê por onde começar, e não de onde continuar. */
export const primeiraVez = ({ model }: Pick<DadosDoInicio, 'model'>) =>
  model.state === 'start' || (!model.primary && !model.hasReadFailure)

/** Em que aula do curso a pessoa está: "3 de 5". */
export function aulaDoCurso({ progress }: HomeAction): string | null {
  if (!progress) return null
  return `${Math.min(progress.completedLessons + 1, progress.totalLessons)} de ${progress.totalLessons}`
}

export const missaoFeita = (missao: MissionView) =>
  missao.completed || missao.progress >= missao.target
