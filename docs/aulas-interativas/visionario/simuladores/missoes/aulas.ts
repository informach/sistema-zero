import {
  padrao,
  turma,
} from '../../../../../packages/core/src/activity-games/explorador/simulador/laboratorios'
import {
  investigar,
  programar,
} from '../../../../aulas-interativas-tecnico/computador/experiencias'
import { comparar } from '../../../../aulas-interativas-tecnico/computador/investigacoes'
import type { Missao } from '../../../../aulas-interativas-tecnico/computador/missao'
import { fonte, pesquisar } from '../../../../aulas-interativas-tecnico/computador/moldes'

type Curso = Record<string, Missao>
const buscar = pesquisar({
  nome: 'Mudou a hora da irrigação?',
  fala: 'Pesquise horário da rega. Cite duas fontes independentes sobre a mudança para esta sexta.',
  busca: 'horário da rega',
  certas: ['a', 'b'],
  citar: 'Cite os dois registros feitos por quem confirmou a mudança nesta semana.',
  ondeOlhar: 'Veja quem registrou a mudança, a data e a origem da informação.',
  falta: 'Confira a data de cada registro e procure uma confirmação independente.',
  porque: { c: 'O aviso é anterior à manutenção.', d: 'O grupo apenas repetiu o aviso da equipe.' },
  paginas: (
    [
      [
        'a',
        'Novo horário de sexta',
        'Equipe da horta',
        'Quinta, dia 12',
        'Nesta sexta, dia 13, a rega começa às 16h. O reservatório estará em manutenção pela manhã.',
        'Atualizou a escala da horta.',
      ],
      [
        'b',
        'Fim da manutenção',
        'Equipe de manutenção',
        'Quinta, dia 12',
        'Teste de abastecimento confirmado para sexta, dia 13. A rega foi programada para as 16h.',
        'Programou e testou o temporizador.',
      ],
      [
        'c',
        'Horário regular',
        'Secretaria',
        'Sexta, dia 6',
        'Hoje a rega começa às 8h.',
        'Registrou o horário da semana anterior.',
      ],
      [
        'd',
        'Repasse da turma',
        'Grupo de estudos',
        'Quinta, dia 12',
        'Repasse do aviso da equipe da horta. A rega passou para as 16h.',
        'Reproduziu o comunicado sem outra verificação.',
      ],
    ] as const
  ).map(([id, titulo, quem, quando, texto, sabe]) =>
    fonte({
      id,
      titulo,
      quem,
      quando,
      texto,
      sabe,
      busca: 'horário da rega',
      origem: id === 'd' ? 'a' : id,
    }),
  ),
  perguntas: [
    {
      texto: 'Que correção cabe no painel?',
      opcoes: ['Toda sexta, às 16h', 'Sexta, dia 13, às 16h', 'Sexta, dia 13, às 8h'],
      certa: 1,
      dica: 'Diferencie uma mudança pontual da rotina das semanas seguintes.',
    },
  ],
  fim: 'Os dois registros confirmam uma mudança só para o dia 13. Repetir uma publicação não cria uma segunda fonte.',
})

import { dinheiro, investigacoes, tecnologia } from './estudos'

const computacao: Curso = {
  ...tecnologia,
  '5-3': programar(
    'A distância de parada',
    'No fluxograma, acompanhe o valor com Um passo. No meu exemplo, a margem é de dez centímetros. Se o sensor lê onze, o robô pode avançar um. E se lê três? Ele já está perto demais e fica parado. Na sua missão, a margem muda.',
    'O sensor mede em centímetros. Até 12 cm, inclusive, devolva zero. Acima disso, devolva a distância que falta percorrer para ficar a 12 cm do obstáculo.',
    'Teste as distâncias vizinhas do limite. Só desconte a margem se ainda houver espaço.',
    [3, 11, 12, 13, 25],
    [
      ['maior', 12, 2, 3],
      ['subtrair', 12, 0, 0],
      ['definir', 0, 0, 0],
    ],
    [0, 0, 0, 1, 13],
    'A distância de parada é preservada. Quando já está perto demais, o robô não avança.',
  ),
  '8-3': comparar(
    'gráfico',
    'O eixo do gráfico',
    'Na fila da feira, o tempo de espera passou de dez para doze minutos. Se as colunas começam no nove, uma delas parece três vezes mais alta. Vou conferir o eixo antes de publicar.',
    [
      'Em Colunas, mantenha os tempos originais e comece o eixo em 2.',
      'Volte o eixo a zero sem mudar a seleção nem os dados.',
      'Compare a régua vertical com os tempos da planilha.',
    ],
    [
      [turma, 0, 3, 0, 2],
      [turma, 0, 3, 0, 0],
    ],
    [
      'Por que a diferença parecia maior?',
      'A escala escondia parte das alturas',
      'Os tempos foram recalculados',
    ],
  ),
  '9-3': comparar(
    'pesquisa',
    'Quem entrou no teste?',
    'Se o aplicativo só foi testado na rede mais rápida, falta observar as outras conexões. Na planilha da feira, o mesmo problema aparece quando eu uso só o começo da fila para estimar a espera do dia inteiro.',
    [
      'Na Planilha, use Conveniência para selecionar as primeiras quatro medições.',
      'Com os mesmos dados, selecione Censo e ajuste Intervalo para 3 minutos.',
      'Mantenha as doze medições. Confira quais linhas entraram em cada cálculo.',
    ],
    [
      [turma, 1, 3, 0, 0],
      [turma, 0, 3, 0, 0],
    ],
    [
      'Os primeiros registros representam necessariamente todos os demais?',
      'O recorte pode excluir perfis',
      'A ordem garante representatividade',
    ],
  ),
  '10-3': {
    ...buscar,
    demonstracao:
      'No navegador da aula, duas manchetes iguais me fizeram voltar à origem. As duas citavam o mesmo aviso. Vou conferir quem apurou o fato antes de contar as fontes.',
  },
  '15-3': programar(
    'Falha ou canteiro seco?',
    'Para testar o painel, simulo uma falha do sensor. Uma leitura impossível pede um aviso próprio. Se eu a tratar como solo seco, posso acionar a bomba por engano.',
    'Programe a saída do painel. Umidade fora de 0 a 100 gera o código 2. Se for válida e abaixo de 30, devolva 1 para regar. Nos demais casos válidos, devolva 0.',
    'Antes de decidir sobre a rega, teste os dois limites de validade. Confira também o caso exatamente em 30.',
    [-1, 0, 29, 30, 41, 100, 101],
    [
      ['menor', 0, 4, 2],
      ['maior', 100, 4, 3],
      ['menor', 30, 5, 6],
      ['definir', 2, 0, 0],
      ['definir', 1, 0, 0],
      ['definir', 0, 0, 0],
    ],
    [2, 1, 1, 0, 0, 0, 2],
    'O painel distingue uma falha de uma decisão de rega. Uma leitura de zero é válida.',
  ),
}

// A faixa válida e os códigos de falha são verificações separadas no painel.
const painel = computacao['15-3']!
painel.passos!.splice(
  1,
  1,
  [
    'Dados fora da faixa',
    'Fluxograma',
    'Teste as entradas −1 e 101 com Rodar. Confira o código de falha.',
    painel.dica,
    'resultado:0 + resultado:6',
  ],
  [
    'Faixa do sensor',
    'Fluxograma',
    'Rode também 0, 29, 30, 41 e 100. Ao editar a regra, repita todos os testes.',
    painel.dica,
    'resultado:1 + resultado:2 + resultado:3 + resultado:4 + resultado:5',
  ],
)

const financas: Curso = {
  ...dinheiro,
  '1-3': investigar(
    'extrato',
    'Quando o débito entra?',
    'No banco simulado, ter um débito agendado muda meu planejamento antes de mudar o saldo. Vou comparar as duas datas mantendo a mesma reserva.',
    'Compare o valor livre nas duas datas. Reserve o mesmo valor em ambas.',
    [
      ['0,2', 'Selecione Hoje e reserve R$ 20.'],
      ['1,2', 'Passe para Amanhã mantendo a reserva.'],
    ],
    'O que muda quando o agendamento é pago?',
    'O débito entra no saldo',
    'A reserva aumenta sozinha',
    'Ao pagar, o banco desconta o débito. A reserva continua separada.',
  ),
  '4-3': investigar(
    'preco',
    'A mesma taxa desfaz o aumento?',
    'Um ingresso de cinquenta reais subiu dez por cento. Virou cinquenta e cinco. Se eu der dez por cento de desconto, a base agora é outra. Vou testar essa ideia no Mercado.',
    'Confira o preço após o primeiro ajuste e a base usada no segundo.',
    [
      ['1,20', 'Aplique Só aumento com taxa de 20%.'],
      ['2,20', 'Na mesma taxa, escolha Aumento e depois desconto.'],
    ],
    'Depois dos dois ajustes, como fica o preço em relação ao inicial?',
    'Fica abaixo',
    'Volta ao início',
    'O desconto incide sobre o preço maior e supera o aumento em reais.',
  ),
  '5-3': comparar(
    'jurosDuplos',
    'Qual saldo rende no próximo mês?',
    'No laboratório, dois contratos de exemplo começam com o mesmo valor. Vou registrar o primeiro mês e avançar no tempo sem mexer na taxa. Qual saldo vira a base dos próximos juros?',
    [
      'Escolha um capital, uma taxa mensal e prazo de um mês.',
      'Mantenha o capital e a taxa e aumente o prazo para pelo menos dois meses.',
      'Leia as duas colunas no mesmo mês e compare os acréscimos.',
    ],
    [
      [300, 4, 1],
      [300, 4, 6],
    ],
    [
      'O que distingue o cálculo composto?',
      'Os juros passam a integrar a base',
      'A taxa cresce a cada mês',
    ],
  ),
  '6-3': {
    parteDemonstracao: 1,
    ...investigar(
      'credito',
      'Parcela ou custo total?',
      'No banco simulado, vou colocar as duas opções lado a lado. Até o último mês, quanto saiu da conta em cada uma? Vou conferir se incluí a entrada e as tarifas, além das parcelas.',
      'Mantenha o mês final igual para comparar todos os desembolsos.',
      [
        ['0,3', 'Escolha À vista e o mês 3.'],
        ['1,3', 'Escolha Parcelado e mantenha o mês 3.'],
      ],
      'Para comparar o custo nominal, o que entra na conta?',
      'Todos os pagamentos obrigatórios',
      'Só a última parcela',
      'A soma dos desembolsos revela o total nominal. O momento de cada pagamento também importa na decisão.',
    ),
  },
  '12-3': comparar(
    'carteira',
    'Quanto pesa cada posição?',
    'Dois ativos simulados variam em sentidos opostos. Vou manter essas variações e mudar quanto coloquei em cada um. O resultado da carteira acompanha qual deles mais de perto?',
    [
      'Aplique os 400 reais simulados em A. Escolha variações diferentes para A e B.',
      'Reparta o valor entre os dois sem alterar as variações.',
      'Confira os dois saldos finais juntos e compare a participação inicial de cada ativo.',
    ],
    [
      [400, 10, -15],
      [100, 10, -15],
    ],
    [
      'Por que o resultado total mudou?',
      'Os pesos dos ativos mudaram',
      'A taxa de cada ativo mudou',
    ],
  ),
}

const matematica: Curso = {
  ...investigacoes,
  '4-3': comparar(
    'inversa',
    'Trabalho dividido entre equipes',
    'No mapa, dobrar o comprimento dobra a distância, mantida a escala. Será que dobrar a equipe também dobra o tempo de trabalho? Vou testar com equipes de mesmo ritmo e uma tarefa fixa.',
    [
      'Registre uma equipe e escolha o total de horas de trabalho.',
      'Aumente o número de equipes e mantenha o trabalho total.',
      'O modelo supõe equipes com o mesmo ritmo, sem tempo extra de coordenação.',
    ],
    [
      [1, 36],
      [3, 36],
    ],
    [
      'Se dobrarmos as equipes nesse modelo, o tempo de execução...',
      'Cai pela metade',
      'Também dobra',
    ],
  ),
  '7-3': comparar(
    'inclinar',
    'Taxa de variação',
    'Num plano com taxa de adesão, o preço inicial e o acréscimo por uso cumprem papéis diferentes. Vou comparar dois valores vizinhos de xis e olhar só o que mudou.',
    [
      'Escolha um coeficiente e um termo fixo, ambos diferentes de zero. Registre um x menor que 5.',
      'Avance x em uma unidade mantendo os outros valores.',
      'Subtraia a primeira saída da segunda. A parcela fixa comparece nas duas.',
    ],
    [
      [-2, 4, 1],
      [-2, 4, 2],
    ],
    ['O que a diferença entre as duas saídas mede?', 'O coeficiente de x', 'O termo fixo'],
  ),
  '14-3': comparar(
    'poligono',
    'Uma volta completa',
    'Na geometria, imagine caminhar pela borda de um quadrado. Em cada canto, viro um quarto de volta. Vou mudar o número de lados e observar o giro externo.',
    [
      'Registre um polígono regular com menos de doze lados.',
      'Aumente o número de lados e compare o giro em cada vértice.',
      'Na volta completa, some apenas os giros externos.',
    ],
    [
      [padrao, 5, 'poligono'],
      [padrao, 9, 'poligono'],
    ],
    ['Com mais lados, o giro externo de cada vértice...', 'Diminui', 'Aumenta'],
  ),
  '17-3': comparar(
    'triangulo',
    'Translação no plano',
    'Se deslizo uma figura inteira na malha, quais medidas permanecem? Vou anotar as coordenadas antes e depois de mover os pontos.',
    [
      'Registre o triângulo inicial e observe a medida de AB.',
      'Mova A, B e C uma casa para a direita, sem mudar as alturas.',
      'Aplique o mesmo deslocamento aos três vértices. Compare a área e o comprimento de AB.',
    ],
    [
      [padrao, 5, 'triangulo'],
      [padrao.map(([x, y]) => [x + 1, y]), 5, 'triangulo'],
    ],
    ['Qual é o efeito de uma translação?', 'Mantém a área e as distâncias', 'Aumenta a área'],
  ),
  '26-3': comparar(
    'cilindro',
    'O cilindro mais alto',
    'A ideia de empilhar camadas do prisma também vale no cilindro de base circular. Vou mudar apenas uma medida de cada vez para entender o efeito no volume.',
    [
      'Registre um cilindro e observe o raio AB e a altura AC.',
      'Mantenha A e B. Mova C para alterar a distância AC.',
      'Mantenha a base e compare como a altura e o volume mudam juntos.',
    ],
    [
      [padrao, 5, 'cilindro'],
      [
        [
          [5, 4],
          [11, 4],
          [7, 11],
        ],
        5,
        'cilindro',
      ],
    ],
    ['Com a base fixa, dobrar a altura...', 'Dobra o volume', 'Quadruplica o volume'],
  ),
  '28-3': comparar(
    'dispersao',
    'Um atraso fora do padrão',
    'Se uma pessoa espera muito mais que as outras na fila, o que acontece com o tempo típico? Na planilha vou mudar uma única medição e conferir a média e a mediana.',
    [
      'Registre as doze medições originais.',
      'Aumente só o maior tempo. Use Censo e Frequência por intervalo.',
      'Compare a posição central, a média e a amplitude nas duas versões.',
    ],
    [
      [turma, 0, 3, 0, 0],
      [turma.map((x) => (x === 18 ? 45 : x)), 0, 3, 2, 0],
    ],
    ['Se só o maior tempo aumenta, qual medida mantém seu valor?', 'A mediana', 'A média'],
  ),
  '32-3': programar(
    'Reconstrua a entrada',
    'Se a máquina soma cinco e dobra, para voltar eu divido por dois e depois tiro cinco. Vou percorrer o caminho de volta e testar a resposta na ida.',
    'A máquina original triplica o número e subtrai 6. Programe a volta. Cada entrada do fluxograma é uma saída da máquina original.',
    'Reverta a última operação primeiro. Refaça a ida para verificar.',
    [0, 3, 9, 24],
    [
      ['somar', 6, 2, 0],
      ['dividir', 3, 0, 0],
    ],
    [2, 3, 5, 10],
    'Somar seis desfaz a subtração. Dividir o resultado por três recupera a entrada.',
  ),
  '34-3': comparar(
    'raizes',
    'A precisão da raiz',
    'A raiz quadrada é o lado do quadrado com aquela área. Vou comparar minha estimativa com a medida e refinar até os centésimos.',
    [
      'Escolha uma área que não seja quadrado perfeito. Registre uma primeira estimativa inteira em centésimos.',
      'Mantenha a área e ajuste a estimativa ao centésimo mais próximo.',
      'Para indicar um lado de 2,30, use 230 centésimos. Observe o terceiro decimal.',
    ],
    [
      [7, 200],
      [7, 265],
    ],
    [
      'Por que arredondar não torna a raiz exata?',
      'A escrita tem precisão limitada',
      'A área do quadrado mudou',
    ],
  ),
}

export const VISIONARIO = {
  computacao,
  'educacao-financeira': financas,
  'matematica-olimpica': matematica,
}
