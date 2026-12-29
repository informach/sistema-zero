/** As missões do computador de cada faixa. Quem escreve os arquivos é o `computador/gerar.ts` das aulas. */
import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import { type Conferencia, conferirMissao } from './conferir'

export interface InteracaoDaMissao {
  version: number
  kind: string
  prompt: string
  hints: string[]
  config: { id: string; title: string; apps: string[] } & Record<string, unknown>
  solution: { id: string; explanation: string } & Record<string, unknown>
}
interface MissaoGerada {
  materia: MateriaDaMissao
  nivel: 'basico' | 'intermediario' | 'avancado' | 'aula'
  /** O nome da parada no mapa ou, no nível `aula`, a aula em que a missão já está. */
  parada: string
  interaction: InteracaoDaMissao
}
export interface MissaoDoComputador extends MissaoGerada {
  id: string
  nome: string
  /** `null`: os dados nem formam uma missão. */
  conferencia: Conferencia | null
}

export const MATERIAS_DAS_MISSOES = {
  computacao: 'Computação',
  matematica: 'Matemática',
  financas: 'Educação financeira',
} as const
export type MateriaDaMissao = keyof typeof MATERIAS_DAS_MISSOES

const NIVEIS = { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado' } as const
/** "Básico" ou, na missão que já está numa aula, "Aula 8". */
export const nivelDaMissao = (m: MissaoGerada) =>
  m.nivel === 'aula' ? (m.parada.split(':')[0] ?? 'Aula') : NIVEIS[m.nivel]

export const nomeDaFaixa = (faixa: AgeBand) => AGE_BAND_DEFINITIONS[faixa].defaultName

/** Cada faixa é um pedaço próprio do app: só a escolhida viaja. */
const ARQUIVOS: Record<AgeBand, () => Promise<{ default: unknown }>> = {
  faisca: () => import('./faisca.json'),
  explorador: () => import('./explorador.json'),
  construtor: () => import('./construtor.json'),
  inventor: () => import('./inventor.json'),
  arquiteto: () => import('./arquiteto.json'),
  visionario: () => import('./visionario.json'),
  realizador: () => import('./realizador.json'),
}

export async function carregarMissoes(faixa: AgeBand): Promise<MissaoDoComputador[]> {
  const { default: lista } = await ARQUIVOS[faixa]()
  return (lista as MissaoGerada[]).map((m) => ({
    ...m,
    id: m.interaction.config.id,
    nome: m.interaction.config.title,
    conferencia: conferirMissao(m.interaction.config, m.interaction.solution),
  }))
}

const simples = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export interface FiltroDeMissoes {
  busca: string
  materia: MateriaDaMissao | ''
  programa: string
}
export function filtrarMissoes(
  missoes: readonly MissaoDoComputador[],
  { busca, materia, programa }: FiltroDeMissoes,
) {
  const procura = simples(busca.trim())
  return missoes.filter(
    (m) =>
      (!materia || m.materia === materia) &&
      (!programa || m.interaction.config.apps.includes(programa)) &&
      simples(`${m.nome} ${m.interaction.prompt} ${m.parada}`).includes(procura),
  )
}
