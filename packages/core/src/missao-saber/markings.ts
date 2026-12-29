import type { ActivityAreaId } from '../activity-library/record'
import { AGE_BAND_DEFINITIONS, type AgeBand } from '../age-bands'
import type { MissaoSaberSkill } from './snapshot'

/** Classificação editorial inicial; nunca define autorização nem afirma equivalência BNCC. */
const areas: Readonly<Record<ActivityAreaId, readonly string[]>> = {
  'ma-fracoes-decimais': ['fracoes', 'porcentagem', 'porcentagem-n2', 'proporcao'],
  'ma-tempo-dinheiro': [
    'precos',
    'orcamento',
    'juros',
    'orcamento-n2',
    'inflacao',
    'investimentos',
    'modelos-financeiros',
    'equivalencia-temporal',
    'renda-fixa',
    'renda-variavel',
    'cenarios',
  ],
  'ma-medidas': ['medidas', 'pitagoras', 'tempo-e-medidas', 'medir-e-comparar', 'trigonometria'],
  'ma-formas-transformacoes': [
    'simetria',
    'semelhanca',
    'composicao-de-figuras',
    'geometria-plana',
    'espaco',
    'formas-e-posicoes',
  ],
  'ma-contagem-numeracao': [
    'contagem',
    'gavetas',
    'contagem-casos',
    'contagem-inicial',
    'combinacoes',
    'contar-e-comparar',
  ],
  'ma-acaso-chances': ['probabilidade', 'probabilidade-em'],
  'ma-operacoes-calculo': ['paridade', 'restos', 'estruturas-numericas', 'problemas-com-desenho'],
  'ma-padroes-igualdade': [
    'padroes',
    'equacoes',
    'padroes-iniciais',
    'balancas',
    'recorrencias',
    'polinomios',
    'equacoes-em',
    'sequencias-iniciais',
  ],
  'ma-localizacao-caminhos': ['coordenadas', 'orientacao-espacial', 'caminhos', 'coordenadas-em'],
  'ma-dados-graficos': ['tabelas', 'funcoes'],
  'pc-logica-decisoes': [
    'logica',
    'invariantes',
    'logica-n2',
    'argumentacao-em',
    'inducao',
    'logica-em',
  ],
  'pc-padroes-classificacao': [],
  'pc-algoritmos-sequencia': [],
  'pc-repeticao': [],
  'pc-decomposicao-reuso': [],
  'pc-dados-organizados': [],
  'pc-programacao-depuracao': [],
  'pc-codigos-maquinas': [],
}

export function missaoSaberBandForGrades(grades: readonly number[]): AgeBand {
  if (!grades.length) throw new Error('A fonte precisa informar anos de referência.')
  const ordered = [...new Set(grades)].sort((a, b) => a - b)
  const representative = ordered[Math.floor(ordered.length / 2)]
  if (representative === undefined) throw new Error('Ano de referência não encontrado.')
  return representative <= 3
    ? 'explorador'
    : representative <= 5
      ? 'construtor'
      : representative <= 7
        ? 'inventor'
        : representative <= 9
          ? 'arquiteto'
          : 'visionario'
}

export function missaoSaberMarkings(skill: MissaoSaberSkill) {
  const area = Object.entries(areas).find(([, skills]) => skills.includes(skill.id))
  if (!area)
    throw new Error(`A habilidade ${skill.id} precisa de classificação editorial explícita.`)
  const band = missaoSaberBandForGrades(skill.grades)
  const definition = AGE_BAND_DEFINITIONS[band]
  return {
    levels: { from: Math.min(...skill.grades), to: Math.max(...skill.grades) },
    suggestedAges: { from: definition.minAge, to: definition.maxAge ?? definition.minAge },
    ageBand: band,
    primaryArea: area[0] as ActivityAreaId,
    secondaryAreas: [],
    learningArea: 'matematica',
  }
}
