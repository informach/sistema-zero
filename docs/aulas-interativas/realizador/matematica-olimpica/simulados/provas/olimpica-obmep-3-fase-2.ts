import { OBMEP_3_FASE_2 } from '../../../../visionario/matematica-olimpica/simulados/provas/obmep-3-fase-2'
import { naCascaDoRealizador } from './olimpica-aulas'
import type { ProvaDoRealizador } from './tipos'

/**
 * OBMEP 3 · 2ª fase do Realizador: as 6 questões em itens da v2 do Visionário, sem mudança, na
 * casca do Realizador (aula do curso do Realizador e "Onde isso aparece" de cada questão).
 */
export const OLIMPICA_OBMEP_3_FASE_2: ProvaDoRealizador = naCascaDoRealizador(
  OBMEP_3_FASE_2,
  'olimpica-obmep-3-fase-2',
  [
    [
      'Juros simples e compostos: quando um passa o outro, e a regra dos 70',
      'Ao comparar mês a mês duas propostas de dívida, uma com acréscimo fixo e outra com juros sobre juros.',
    ],
    [
      'Caminhos numa grade com um cruzamento fechado: contar e generalizar',
      'Ao planejar trajetos num bairro em grade com uma rua interditada e contar quantas rotas ainda existem.',
    ],
    [
      'Ladrilhar com polígonos regulares: os ângulos que fecham 360°',
      'Ao escolher pisos e revestimentos de formatos diferentes que precisam se encaixar sem sobras nos cantos.',
    ],
    [
      'Duas turmas com a mesma média e notas diferentes: o que a média esconde',
      'Ao comparar equipes ou turmas pela média e conferir se os resultados estão espalhados ou concentrados.',
    ],
    [
      'Um vídeo que dobra a cada dia: o modelo e onde ele deixa de valer',
      'Ao ler projeções de crescimento acelerado, como a de seguidores ou de vendas, e perceber quando o modelo deixa de valer.',
    ],
    [
      'Moedas que viram de três em três: conjectura, contraexemplo e o que não muda',
      'Ao testar uma afirmação com casos pequenos e procurar o que nenhum movimento muda antes de aceitá-la ou descartá-la.',
    ],
  ],
)
