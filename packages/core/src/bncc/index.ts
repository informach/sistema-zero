/**
 * Catálogo oficial das habilidades da BNCC (2018) e da BNCC Computação (2022), com a ligação entre as
 * faixas etárias e os anos escolares de referência (Guia de perfis pedagógicos, "Como ler as
 * referências escolares"). Usado na marcação de cursos e atividades, na cobertura por faixa e nos
 * relatórios da escola. Um item marcado trabalha só parte de uma habilidade: não comprova domínio.
 */
import type { AgeBand } from '../age-bands'
import { BNCC_CATALOG_ROWS } from './catalog.generated'

export const BNCC_CODE_PATTERN = /^(EI|EF|EM)\d{2}[A-Z]{2,3}\d{2,3}$/

export type BnccStage = 'EI' | 'EF' | 'EM'
/** Ano de referência: `ei` (crianças pequenas), 1 a 9 (Fundamental) ou `em` (Ensino Médio). */
export type BnccYear = 'ei' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 'em'

export interface BnccSkill {
  readonly code: string
  readonly text: string
  /** Página impressa da fonte oficial. */
  readonly page: number
  readonly document: 'bncc' | 'computacao'
  readonly stage: BnccStage
  readonly years: readonly BnccYear[]
  /** Componente ou campo de experiências (ex.: `CO`, `MA`, `LP`, `EO`, `MAT`). */
  readonly component: string
}

export function isBnccCode(value: unknown): value is string {
  return typeof value === 'string' && BNCC_CODE_PATTERN.test(value)
}

/** Anos de referência de um código: EF03 = 3º ano; EF15 = 1º ao 5º; EI03 = crianças pequenas. */
export function bnccYears(code: string): readonly BnccYear[] {
  if (!isBnccCode(code)) return []
  const stage = code.slice(0, 2) as BnccStage
  // Só o grupo EI03 (crianças pequenas, 4 a 5 anos e 11 meses) entra numa faixa.
  if (stage === 'EI') return code.startsWith('EI03') ? ['ei'] : []
  if (stage === 'EM') return ['em']
  const first = Number(code[2])
  const second = Number(code[3])
  if (first === 0) return [second as BnccYear]
  const years: BnccYear[] = []
  for (let year = first; year <= second; year += 1) years.push(year as BnccYear)
  return years
}

export function bnccComponent(code: string): string {
  return isBnccCode(code) ? code.slice(4).replace(/\d+$/, '') : ''
}

const COMPONENT_LABELS: Readonly<Record<string, string>> = {
  'EF:LP': 'Língua Portuguesa',
  'EF:MA': 'Matemática',
  'EF:CI': 'Ciências',
  'EF:AR': 'Arte',
  'EF:EF': 'Educação Física',
  'EF:GE': 'Geografia',
  'EF:HI': 'História',
  'EF:ER': 'Ensino Religioso',
  'EF:LI': 'Língua Inglesa',
  'EF:CO': 'Computação',
  'EI:EO': 'O eu, o outro e o nós',
  'EI:CG': 'Corpo, gestos e movimentos',
  'EI:TS': 'Traços, sons, cores e formas',
  'EI:EF': 'Escuta, fala, pensamento e imaginação',
  'EI:ET': 'Espaços, tempos, quantidades, relações e transformações',
  'EI:CO': 'Computação',
  'EM:LGG': 'Linguagens e suas Tecnologias',
  'EM:LP': 'Língua Portuguesa',
  'EM:MAT': 'Matemática e suas Tecnologias',
  'EM:CNT': 'Ciências da Natureza e suas Tecnologias',
  'EM:CHS': 'Ciências Humanas e Sociais Aplicadas',
  'EM:CO': 'Computação',
}

export function bnccComponentLabel(code: string): string {
  return COMPONENT_LABELS[`${code.slice(0, 2)}:${bnccComponent(code)}`] ?? bnccComponent(code)
}

export const BNCC_SKILLS: readonly BnccSkill[] = BNCC_CATALOG_ROWS.map(
  ([code, text, page, document]) => ({
    code,
    text,
    page,
    document,
    stage: code.slice(0, 2) as BnccStage,
    years: bnccYears(code),
    component: bnccComponent(code),
  }),
)

const BY_CODE = new Map(BNCC_SKILLS.map((skill) => [skill.code, skill]))

export function findBnccSkill(code: string): BnccSkill | null {
  return BY_CODE.get(code) ?? null
}

/** Anos de referência de cada faixa (o Realizador usa a BNCC só para retomar, sem anos próprios). */
export const AGE_BAND_BNCC_YEARS: Readonly<Record<AgeBand, readonly BnccYear[]>> = {
  faisca: ['ei', 1],
  explorador: [2, 3],
  construtor: [4, 5],
  inventor: [6, 7],
  arquiteto: [8, 9],
  visionario: ['em'],
  realizador: [],
}

export function bnccSkillAppliesToBand(skill: Pick<BnccSkill, 'years'>, band: AgeBand): boolean {
  const years = AGE_BAND_BNCC_YEARS[band]
  return skill.years.some((year) => years.includes(year))
}

/** Habilidades de referência de uma faixa (a lista que a cobertura compara). */
export function bnccSkillsForBand(band: AgeBand): readonly BnccSkill[] {
  return BNCC_SKILLS.filter((skill) => bnccSkillAppliesToBand(skill, band))
}
