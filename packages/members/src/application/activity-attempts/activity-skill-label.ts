import {
  MISSAO_SABER_SKILL_NAMESPACE,
  missaoSaberSkillLabel,
} from '@sistemazero/core/activity-learning'

// O relatório mantém as chaves originais para agrupamento e troca apenas a legenda.
// A Matemática compartilha parte do vocabulário do acervo Missão Saber.
const math = new Map<string, string>(
  Object.entries({
    'f-caminho': 'Seguir caminhos',
    'f-chance': 'Comparar chances',
    'f-contar': 'Contar e comparar quantidades',
    'f-forma': 'Reconhecer formas',
    'f-medida': 'Comparar medidas',
    'f-montagem': 'Montar figuras',
    'f-operar': 'Calcular e comparar quantidades',
    'f-padrao': 'Reconhecer padrões',
    'f-pistas': 'Resolver com pistas',
    'f-tempo': 'Perceber a passagem do tempo',
    algoritmos: 'Algoritmos',
    analitica3d: 'Geometria analítica no espaço',
    angulos: 'Ângulos',
    area: 'Área',
    calendario: 'Calendário',
    ciclo: 'Ciclos',
    circulo: 'Círculo',
    combinatoria: 'Análise combinatória',
    condicional: 'Probabilidade condicional e independência',
    conjuntos: 'Conjuntos',
    cubos: 'Cubos',
    dados: 'Interpretação de dados',
    decimal: 'Números decimais',
    'divisao-euclidiana': 'Divisão euclidiana',
    divisibilidade: 'Divisibilidade',
    equacao: 'Resolver uma equação',
    espacial: 'Visualização espacial',
    extremos: 'Princípio do extremo',
    fila: 'Posições na fila',
    funcao: 'Relações entre variáveis',
    funcional: 'Equações funcionais',
    igualdade: 'Igualdade',
    invariante: 'Identificar o que permanece igual',
    mdc: 'Máximo divisor comum',
    'medidas-unidades': 'Unidades de medida',
    'multiplicar-decompor': 'Multiplicar e decompor',
    operacoes: 'Operações',
    perimetro: 'Perímetro',
    poligonos: 'Polígonos',
    polinomio: 'Cálculo com polinômios',
    potencias: 'Potências',
    'quadrados-magicos': 'Quadrados mágicos',
    radicais: 'Radicais',
    recorrencia: 'Relações de recorrência',
    regua: 'Medir com a régua',
    relogio: 'Ler o relógio',
    'repeticao-combinatoria': 'Contagem com repetição',
    sistemas: 'Sistemas de equações',
    transformacoes: 'Transformações geométricas',
    'trocas-posicionais': 'Trocas e valor posicional',
  }),
)
const finance = new Map<string, string>(
  Object.entries({
    'ef-desafio': 'Rever escolhas financeiras',
    'ef-escolher': 'Comparar opções antes de escolher',
    'ef-guardar': 'Guardar para uma meta',
    'ef-pagar': 'Pagar e conferir valores',
    'ef-planejar': 'Planejar o uso do dinheiro',
  }),
)
export function activitySkillLabel(namespace: string, skill: string): string {
  switch (namespace) {
    case MISSAO_SABER_SKILL_NAMESPACE:
      return missaoSaberSkillLabel(skill) ?? skill
    case 'sistemazero.matematica.olimpica':
      return math.get(skill) ?? missaoSaberSkillLabel(skill) ?? skill
    case 'informach.educacao-financeira':
      return finance.get(skill) ?? skill
    case 'sistemazero.matematica.olimpica.avaliacoes': {
      const lesson =
        /^(?:explorador|construtor|inventor|arquiteto|visionario|realizador)-aula-(\d{2})$/.exec(
          skill,
        )
      return lesson ? `Matemática · Aula ${Number(lesson[1])}` : skill
    }
    default:
      return skill
  }
}
