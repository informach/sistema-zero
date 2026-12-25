import { CANGURU_S } from '../../../../visionario/matematica-olimpica/simulados/provas/canguru-s'
import { naCascaDoRealizador } from './olimpica-aulas'
import type { ProvaDoRealizador } from './tipos'

/**
 * Canguru S do Realizador: as 30 questões da v2 do Visionário, na casca do Realizador (aula do curso,
 * jogo do “Treinar” e "Onde isso aparece"). Seis trocam de lugar (10 e 11, 17 e 21, 18 e 22), para as
 * mais simples virem antes; os pontos são os do lugar.
 */
export const OLIMPICA_CANGURU_S: ProvaDoRealizador = naCascaDoRealizador(
  CANGURU_S,
  'olimpica-canguru-s',
  [
    [
      'Desvio e média',
      'Ao ler um ajuste igual para todas as notas ou salários e saber o que muda na média e o que fica igual na dispersão.',
      { nivel: 'avancado', jogo: 9, caso: 'mo.realizador.dados.advanced.4' },
    ],
    [
      'Juros de um parcelamento',
      'Ao descobrir a taxa de juros escondida numa compra a prazo com entrada, comparando com o preço à vista.',
      { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.3' },
    ],
    [
      'Seno e cosseno',
      'Ao calcular alturas em movimentos circulares, como a ponta de uma pá de ventilador, de uma roda ou de um braço mecânico.',
      { nivel: 'basico', jogo: 23, caso: 'mo.realizador.trigonometria.basic.3' },
    ],
    [
      'Funções e gráficos',
      'Ao ler um gráfico deslocado, como uma série de preços adiada alguns meses e com um acréscimo fixo.',
      { nivel: 'intermediario', jogo: 19, caso: 'mo.realizador.funcional.intermediate.4' },
    ],
    [
      'Raiz de um polinômio',
      'Ao usar um valor já conhecido para descobrir o parâmetro que falta numa fórmula, como ao calibrar a conta de uma planilha.',
      { nivel: 'intermediario', jogo: 19, caso: 'mo.realizador.polinomio.intermediate.1' },
    ],
    [
      'Progressão geométrica',
      'Ao perceber como dobrar algo muitas vezes seguidas leva a tamanhos enormes, como o alcance de uma mensagem repassada.',
      { nivel: 'basico', jogo: 20, caso: 'mo.realizador.inducao.basic.4' },
    ],
    [
      'Contagem',
      'Ao calcular quantos códigos são possíveis quando cada posição tem restrições, como placas, senhas ou números de série.',
      { nivel: 'basico', jogo: 11, caso: 'mo.realizador.contagem.basic.2' },
    ],
    [
      'Diagonais do cubo',
      'Ao montar estruturas com hastes, como estantes e tendas, e contar quais ligações atravessam o interior e quais ficam nas faces.',
      { nivel: 'basico', jogo: 21, caso: 'mo.realizador.poligonos.basic.3' },
    ],
    [
      'Probabilidade',
      'Ao calcular chances em jogos e sorteios, em que muitas vezes é mais rápido contar o caso contrário.',
      { nivel: 'intermediario', jogo: 13, caso: 'mo.realizador.probabilidade.intermediate.2' },
    ],
    [
      'Função por partes',
      'Ao conferir uma conta de água, de luz ou um imposto cobrado por faixas, em que cada faixa tem o seu preço.',
      { nivel: 'intermediario', jogo: 16, caso: 'mo.realizador.algoritmos.intermediate.3' },
    ],
    [
      'Logaritmo e ordem de grandeza',
      'Ao estimar o tamanho de números enormes, como quantas combinações tem uma senha longa, sem fazer a conta inteira.',
      { nivel: 'avancado', jogo: 17, caso: 'mo.realizador.potencias.advanced.3' },
    ],
    [
      'Sistemas',
      'Ao descobrir preços individuais a partir de totais de compras combinadas, como numa feira ou num cardápio de combos.',
      { nivel: 'basico', jogo: 17, caso: 'mo.realizador.sistemas.basic.3' },
    ],
    [
      'Decaimento exponencial',
      'Ao entender perdas percentuais seguidas, como a desvalorização de um carro ano a ano, que não se somam como parece.',
      { nivel: 'avancado', jogo: 18, caso: 'mo.realizador.funcao.advanced.4' },
    ],
    [
      'Princípio de Cavalieri',
      'Ao calcular o volume de uma pilha inclinada de papéis, telhas ou tábuas, que não muda por estar torta.',
      { nivel: 'basico', jogo: 24, caso: 'mo.realizador.espacial.basic.4' },
    ],
    [
      'Lei dos cossenos',
      'Ao calcular a distância entre dois pontos vistos de um mesmo lugar, como dois barcos a partir de um farol.',
      { nivel: 'intermediario', jogo: 23, caso: 'mo.realizador.trigonometria.intermediate.3' },
    ],
    [
      'Escala e volume',
      'Ao usar maquetes ou modelos reduzidos e lembrar que o volume e o peso crescem com o cubo da escala.',
      { nivel: 'intermediario', jogo: 8, caso: 'mo.realizador.semelhanca.intermediate.3' },
    ],
    [
      'Gráficos e amostras',
      'Ao desconfiar de uma pesquisa feita só com quem já se interessa pelo tema e preferir uma amostra sorteada.',
      { nivel: 'intermediario', jogo: 10, caso: 'mo.realizador.conjuntos.intermediate.4' },
    ],
    [
      'Distância no espaço',
      'Ao calcular o comprimento de um cabo, de um duto ou de um voo de drone entre dois pontos em alturas diferentes.',
      { nivel: 'intermediario', jogo: 24, caso: 'mo.realizador.analitica3d.intermediate.2' },
    ],
    [
      'Probabilidade condicional',
      'Ao reavaliar uma chance depois de uma informação nova, como num sorteio em que já se sabe parte do resultado.',
      { nivel: 'basico', jogo: 13, caso: 'mo.realizador.probabilidade.basic.3' },
    ],
    [
      'Período e amplitude',
      'Ao calcular por quanto tempo algo que se repete fica acima de um nível, como a maré acima de uma marca no cais.',
      { nivel: 'avancado', jogo: 18, caso: 'mo.realizador.funcao.advanced.3' },
    ],
    [
      'Combinações',
      'Ao contar grupos em que a ordem não importa, como as comissões possíveis de 4 pessoas entre 8 colegas.',
      { nivel: 'intermediario', jogo: 11, caso: 'mo.realizador.combinatoria.intermediate.2' },
    ],
    [
      'Restos por 3 e por 5',
      'Ao embalar itens em lotes de tamanhos diferentes e prever o que sobra em cada arrumação.',
      { nivel: 'avancado', jogo: 4, caso: 'mo.realizador.operacoes.advanced.2' },
    ],
    [
      'Modelo e limite',
      'Ao conferir se uma projeção faz sentido no longo prazo, como a de crescimento de uma planta ou de vendas.',
      { nivel: 'avancado', jogo: 7, caso: 'mo.realizador.fracoes.advanced.4' },
    ],
    [
      'Recorrência e padrão',
      'Ao montar um processo em que cada etapa depende da anterior, como uma planilha que calcula linha a linha.',
      { nivel: 'avancado', jogo: 12, caso: 'mo.realizador.combinatoria.advanced.4' },
    ],
    [
      'Invariantes',
      'Ao mostrar que um resultado nunca acontece achando o que nenhuma troca muda, antes de gastar esforço tentando.',
      { nivel: 'avancado', jogo: 2, caso: 'mo.realizador.invariante.advanced.1' },
    ],
    [
      'Contagem com repetição',
      'Ao contar os jeitos de repartir itens iguais entre pessoas, como 6 plantões entre 3 colegas, quando alguém pode ficar sem.',
      { nivel: 'intermediario', jogo: 11, caso: 'mo.realizador.combinatoria.intermediate.1' },
    ],
    [
      'Resto de um polinômio',
      'Ao achar a reta que passa por dois valores conhecidos, como prever um custo a partir de dois orçamentos.',
      { nivel: 'avancado', jogo: 19, caso: 'mo.realizador.polinomio.advanced.4' },
    ],
    [
      'Ladrilhamento',
      'Ao estimar quantas peças de cada formato comprar para um piso que mistura duas formas de revestimento.',
      { nivel: 'intermediario', jogo: 21, caso: 'mo.realizador.angulos.intermediate.2' },
    ],
    [
      'Extremos',
      'Ao escolher o trajeto mais curto que precisa passar por uma linha, como ir até a margem de um rio antes do destino.',
      { nivel: 'intermediario', jogo: 15, caso: 'mo.realizador.transformacoes.intermediate.3' },
    ],
    [
      'Argumentação',
      'Ao conferir se os dados de um levantamento podem estar certos, checando algo que precisa valer, como uma soma ser par.',
      { nivel: 'basico', jogo: 12, caso: 'mo.realizador.paridade.basic.4' },
    ],
  ],
)
