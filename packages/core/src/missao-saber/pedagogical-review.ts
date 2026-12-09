/**
 * Propostas editoriais privadas do primeiro lote, sem publicação ou validação no uso.
 * A identidade inclui a origem: título, ano curricular e faixa não inferem dificuldade.
 * Não reexportar no barrel público nem importar este catálogo no player infantil.
 */
import type { PedagogicalClassification } from '../learning-difficulty'

type ReviewEntry = Readonly<{
  sourceNamespace: string
  key: string
  classification: PedagogicalClassification
}>

export const MISSAO_SABER_PEDAGOGICAL_REVIEW: readonly ReviewEntry[] = [
  {
    sourceNamespace: 'informach.missao-saber',
    key: 'missao-saber-explorador-bloco-repete',
    classification: {
      ageBand: 'explorador',
      topic: 'Padrões de repetição',
      difficulty: { from: 'basic', to: 'basic' },
      status: 'proposed',
      rationale:
        'Aplica uma única relação explícita: continuar um bloco de duas figuras numa posição próxima. A escolha é delimitada; leitura, quantidade de cliques e ajuda para operar não definem o nível.',
      objective:
        'Identificar o bloco que recomeça e prever a figura de uma nova posição seguindo a regra declarada.',
      prerequisites: [
        'Reconhecer as figuras usadas ou combinar seus nomes antes de começar.',
        'Acompanhar as posições a partir de um, com apontamento ou contagem quando necessário.',
      ],
      supports: [
        'Um adulto pode ler o enunciado e os nomes das figuras.',
        'Apontar as posições e repetir oralmente o bloco, preservando a escolha da criança.',
        'Fazer uma pausa e continuar a mesma tentativa.',
      ],
      rubricVersion: 1,
    },
  },
  {
    sourceNamespace: 'informach.missao-saber.acervo',
    key: 'sequencias-iniciais-1',
    classification: {
      ageBand: 'explorador',
      topic: 'Padrões de repetição',
      difficulty: { from: 'intermediate', to: 'intermediate' },
      status: 'proposed',
      rationale:
        'O conjunto relaciona unidade de repetição, posição e quantidade: distingue posições de tipos de figura e conta ocorrências em vários blocos. Essa combinação, e não os oito itens ou sua leitura, fundamenta a dificuldade.',
      objective:
        'Reconhecer o bloco repetido e usá-lo para prever posições e contar elementos em sequências apresentadas.',
      prerequisites: [
        'Acompanhar um bloco de repetição conhecido.',
        'Contar pequenas coleções e distinguir posição de quantidade, com ensino ou apoio quando necessário.',
      ],
      supports: [
        'Um adulto pode ler as perguntas sem indicar a solução.',
        'Usar papel, desenhos ou objetos para organizar os blocos e a contagem.',
        'Explicar oralmente com alguém registrando fielmente as palavras da criança.',
        'Salvar, fazer uma pausa e continuar depois.',
      ],
      rubricVersion: 1,
    },
  },
  {
    sourceNamespace: 'informach.missao-saber.laboratorios',
    key: 'laboratorio.l09.padrao-repetido',
    classification: {
      ageBand: 'explorador',
      topic: 'Padrões de repetição',
      difficulty: { from: 'intermediate', to: 'intermediate' },
      status: 'proposed',
      rationale:
        'Articula comprimento do bloco e posição: pede previsão, alteração de uma condição e comparação com outro caso. O formato de laboratório e a existência de dois casos não tornam a atividade avançada por si sós.',
      objective:
        'Prever uma figura, alterar o comprimento do bloco e explicar como a mudança afeta a previsão em dois casos.',
      prerequisites: [
        'Reconhecer a unidade de repetição e contar posições a partir de um.',
        'Conhecer o efeito dos controles usados; a operação pode ser ensinada antes da investigação.',
      ],
      supports: [
        'Uma pessoa pode ler as perguntas e registrar fielmente a explicação ditada.',
        'Usar os botões e o teclado para alterar a montagem.',
        'Experimentar com materiais da casa quando houver uma representação equivalente.',
        'Salvar a investigação e continuar depois.',
      ],
      rubricVersion: 1,
    },
  },
  {
    sourceNamespace: 'informach.missao-saber.acervo',
    key: 'investigacao.sequencias-iniciais',
    classification: {
      ageBand: 'explorador',
      topic: 'Padrões de repetição',
      difficulty: { from: 'advanced', to: 'advanced' },
      status: 'proposed',
      rationale:
        'Combina autoria da regra, previsão de uma posição sem montar toda a sequência e conferência posterior. A restrição e a explicação sustentam o aprofundamento; quantidade de peças, escrita e ajuda recebida não definem o nível.',
      objective:
        'Criar um padrão, identificar sua unidade de repetição e conferir uma previsão feita antes de completar a montagem.',
      prerequisites: [
        'Manter uma regra de repetição escolhida e relacionar blocos com posições.',
        'Representar uma sequência e comparar a previsão com o resultado observado.',
      ],
      supports: [
        'Usar objetos, cores e desenho em papel para montar e representar o padrão.',
        'Explicar oralmente com alguém registrando fielmente as palavras da criança.',
        'Um adulto pode ler a proposta, mantendo as decisões com a criança.',
        'Salvar, fazer uma pausa e retomar a investigação.',
      ],
      rubricVersion: 1,
    },
  },
]

/** Ausência significa pendência de revisão, nunca dificuldade básica por padrão. */
export function missaoSaberPedagogicalClassification(
  sourceNamespace: string,
  key: string,
): PedagogicalClassification | undefined {
  const entry = MISSAO_SABER_PEDAGOGICAL_REVIEW.find(
    (item) => item.sourceNamespace === sourceNamespace && item.key === key,
  )
  return entry ? structuredClone(entry.classification) : undefined
}
