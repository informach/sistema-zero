import { OBMEP_3_FASE_1 } from '../../../../visionario/matematica-olimpica/simulados/provas/obmep-3-fase-1'
import { naCascaDoRealizador } from './olimpica-aulas'
import type { ProvaDoRealizador } from './tipos'

/**
 * OBMEP 3 · 1ª fase do Realizador: as 20 questões da v2 do Visionário, sem mudança, na casca do
 * Realizador (aula do curso, jogo do “Treinar” e "Onde isso aparece").
 */
export const OLIMPICA_OBMEP_3_FASE_1: ProvaDoRealizador = naCascaDoRealizador(
  OBMEP_3_FASE_1,
  'olimpica-obmep-3-fase-1',
  [
    [
      'Unidades e ordem de grandeza',
      'Ao estimar se o pacote de dados ou o espaço livre do celular dá conta das horas de vídeo que você pretende ver ou gravar.',
      { nivel: 'intermediario', jogo: 6, caso: 'mo.realizador.medidas-unidades.intermediate.4' },
    ],
    [
      'Crescer por acréscimo ou por fator',
      'Ao ler uma meta de crescimento mensal de clientes ou de vendas e conferir se o aumento é calculado sobre o total de cada mês.',
      { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.2' },
    ],
    [
      'Média e mediana',
      'Ao ler uma notícia sobre salário médio e perceber que poucos valores muito altos puxam a média para cima.',
      { nivel: 'intermediario', jogo: 10, caso: 'mo.realizador.dados.intermediate.2' },
    ],
    [
      'Chance em duas etapas',
      'Ao juntar porcentagens de grupos diferentes, como a parte de cada turno de uma empresa que aderiu a um benefício.',
      { nivel: 'intermediario', jogo: 13, caso: 'mo.realizador.condicional.intermediate.1' },
    ],
    [
      'Área com o ângulo',
      'Ao calcular a área de um terreno sem cantos retos a partir de dois lados medidos e do ângulo entre eles.',
      { nivel: 'intermediario', jogo: 23, caso: 'mo.realizador.trigonometria.intermediate.1' },
    ],
    [
      'Contar com uma condição',
      'Ao avaliar quantas combinações uma senha numérica permite e quanto uma regra a mais reduz essas opções.',
      { nivel: 'avancado', jogo: 1, caso: 'mo.realizador.decimal.advanced.2' },
    ],
    [
      'Soma de uma progressão',
      'Ao calcular a lotação de um auditório ou de uma plantação em fileiras que crescem sempre a mesma quantidade.',
      { nivel: 'intermediario', jogo: 20, caso: 'mo.realizador.recorrencia.intermediate.2' },
    ],
    [
      'Escala de potências de 10',
      'Ao ler escalas como a de terremotos ou a do som, em que cada nível a mais multiplica a intensidade em vez de somar.',
      { nivel: 'intermediario', jogo: 18, caso: 'mo.realizador.radicais.intermediate.4' },
    ],
    [
      'Chance contando pares',
      'Ao calcular a chance num sorteio de duplas, como a de duas pessoas lado a lado numa mesa redonda caírem juntas.',
      { nivel: 'intermediario', jogo: 13, caso: 'mo.realizador.probabilidade.intermediate.1' },
    ],
    [
      'Garantir pelo pior caso',
      'Ao planejar pelo pior caso, como saber o mínimo de aniversariantes que um mês certamente terá numa empresa grande.',
      { nivel: 'basico', jogo: 12, caso: 'mo.realizador.gavetas.basic.4' },
    ],
    [
      'Duas condições ao mesmo tempo',
      'Ao conferir o caixa de uma loja que vende dois produtos, sabendo só o total de peças e o valor faturado.',
      { nivel: 'basico', jogo: 17, caso: 'mo.realizador.sistemas.basic.2' },
    ],
    [
      'Volume do cone',
      'Ao comparar recipientes de formatos diferentes, como um copo reto e uma taça cônica, antes de dividir uma bebida.',
      { nivel: 'intermediario', jogo: 24, caso: 'mo.realizador.espacial.intermediate.2' },
    ],
    [
      'Um contraexemplo',
      'Ao conferir se uma regra vale em todos os casos antes de confiar nela, procurando o caso que a derruba.',
      { nivel: 'avancado', jogo: 17, caso: 'mo.realizador.potencias.advanced.1' },
    ],
    [
      'Se, então',
      'Ao ler uma regra de acesso ou uma cláusula de contrato e separar o que ela garante do que ela não diz.',
      { nivel: 'intermediario', jogo: 14, caso: 'mo.realizador.logica.intermediate.1' },
    ],
    [
      'Juros sobre juros',
      'Ao entender em quanto tempo uma dívida com juros mensais sobre o total dobra se ficar parada.',
      { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.2' },
    ],
    [
      'Raízes de um polinômio',
      'Ao usar relações entre os dados para achar o valor que falta sem testar um por um, como ao conferir um total pelas partes.',
      { nivel: 'avancado', jogo: 19, caso: 'mo.realizador.polinomio.advanced.2' },
    ],
    [
      'O maior possível',
      'Ao planejar um cercado ou uma horta encostada num muro para aproveitar ao máximo a tela comprada.',
      { nivel: 'intermediario', jogo: 9, caso: 'mo.realizador.extremos.intermediate.1' },
    ],
    [
      'Contar por tamanho',
      'Ao organizar uma contagem por tamanho para não esquecer nem repetir, como no inventário de caixas de vários formatos.',
      { nivel: 'avancado', jogo: 12, caso: 'mo.realizador.combinatoria.advanced.3' },
    ],
    [
      'O que não muda',
      'Ao provar que um plano é impossível antes de gastar tempo tentando, contando algo que nenhuma tentativa consegue mudar.',
      { nivel: 'avancado', jogo: 20, caso: 'mo.realizador.paridade.advanced.1' },
    ],
    [
      'Período de um ciclo',
      'Ao ler fenômenos que se repetem em ciclos, como as marés, a temperatura ao longo do dia ou o giro de uma roda-gigante.',
      { nivel: 'avancado', jogo: 18, caso: 'mo.realizador.funcao.advanced.3' },
    ],
  ],
)
