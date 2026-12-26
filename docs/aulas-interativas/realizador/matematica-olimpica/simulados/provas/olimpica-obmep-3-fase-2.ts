import { OBMEP_3_FASE_2 } from '../../../../visionario/matematica-olimpica/simulados/provas/obmep-3-fase-2'
import { naCascaDoRealizador } from './olimpica-aulas'
import type { ProvaDoRealizador } from './tipos'

/**
 * OBMEP 3 · 2ª fase do Realizador: as 6 questões em itens da v2 do Visionário, sem mudança, na
 * casca do Realizador (aula do curso, jogo do “Treinar” e "Onde isso aparece" de cada questão).
 */
export const OLIMPICA_OBMEP_3_FASE_2: ProvaDoRealizador = naCascaDoRealizador(
  OBMEP_3_FASE_2,
  'olimpica-obmep-3-fase-2',
  [
    [
      'Juros simples e compostos',
      'Ao comparar mês a mês duas propostas de dívida, uma com acréscimo fixo e outra com juros sobre juros.',
      { nivel: 'avancado', jogo: 7, caso: 'mo.realizador.fracoes.advanced.4' },
    ],
    [
      'Caminhos numa grade',
      'Ao planejar trajetos num bairro em grade com uma rua interditada e contar quantas rotas ainda existem.',
      { nivel: 'intermediario', jogo: 15, caso: 'mo.realizador.caminhos.intermediate.2' },
    ],
    [
      'Polígonos que cobrem o piso',
      'Ao escolher pisos e revestimentos de formatos diferentes que precisam se encaixar sem sobras nos cantos.',
      { nivel: 'intermediario', jogo: 21, caso: 'mo.realizador.angulos.intermediate.2' },
    ],
    [
      'O que a média esconde',
      'Ao comparar equipes ou turmas pela média e conferir se os resultados estão espalhados ou concentrados.',
      { nivel: 'avancado', jogo: 9, caso: 'mo.realizador.dados.advanced.2' },
    ],
    [
      'Quando o modelo deixa de valer',
      'Ao ler projeções de crescimento acelerado, como a de seguidores ou de vendas, e perceber quando o modelo deixa de valer.',
      { nivel: 'intermediario', jogo: 18, caso: 'mo.realizador.radicais.intermediate.2' },
    ],
    [
      'O que não muda nas jogadas',
      'Ao testar uma afirmação com casos pequenos e procurar o que nenhum movimento muda antes de aceitá-la ou descartá-la.',
      { nivel: 'basico', jogo: 12, caso: 'mo.realizador.paridade.basic.3' },
    ],
  ],
)
