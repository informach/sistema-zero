import type { Faixa } from '../computador/missao'

type Trio<T> = [T, T, T]
type Rodadas = Trio<string>
export type Pratica = {
  titulo: string
  objetivo: string
  dica: string
  textos: Rodadas
}
export type Aula = Pratica & { treino: Rodadas }
type Curso = {
  nome: string
  bncc: string
  modulos: Trio<[string, Aula, Aula, Aula]>
  final: Omit<Pratica, 'titulo'>
}
const aula = (
  titulo: string,
  objetivo: string,
  dica: string,
  treino: Rodadas,
  textos: Rodadas,
): Aula => ({ titulo, objetivo, dica, treino, textos })

// Primeiro trio no curso. Segundo trio na biblioteca, para transferir o gesto a outro texto.
export const cursos: Record<Faixa, Curso> = {
  faisca: {
    nome: 'Faísca',
    bncc: 'EI03CG05',
    modulos: [
      [
        'As vogais do Zappy',
        aula(
          'Ache a vogal',
          'Reconhecer a vogal mostrada.',
          'Olhe a forma da letra. Toque na igual.',
          ['a', 'e', 'i'],
          ['o', 'u', 'aa'],
        ),
        aula(
          'O eco da letra',
          'Repetir uma tecla e soltar entre os toques.',
          'Toque, solte e toque de novo.',
          ['ee', 'ii', 'oo'],
          ['uu', 'aaa', 'eee'],
        ),
        aula(
          'Troca de tecla',
          'Passar de uma vogal para outra.',
          'Toque na primeira letra. Agora procure a outra.',
          ['ai', 'oi', 'eu'],
          ['ua', 'io', 'au'],
        ),
      ],
      [
        'O tambor dos números',
        aula(
          'Um toque por vez',
          'Encontrar os números de 1 a 3.',
          'Ache o número igual. Dê um toque só por vez.',
          ['1', '2', '3'],
          ['11', '22', '33'],
        ),
        aula(
          'Dois sons',
          'Tocar dois números diferentes em ordem.',
          'Veja qual vem primeiro. Depois, mude de tecla.',
          ['12', '23', '31'],
          ['21', '32', '13'],
        ),
        aula(
          'Três batidas',
          'Seguir uma sequência de três números.',
          'Acompanhe com o dedo. Pare depois do terceiro toque.',
          ['123', '321', '213'],
          ['231', '312', '132'],
        ),
      ],
      [
        'De ida e de volta',
        aula(
          'Volte ao começo',
          'Voltar à primeira vogal depois da segunda.',
          'Guarde a primeira letra. Ela volta no fim.',
          ['aea', 'ioi', 'uau'],
          ['eie', 'ouo', 'aua'],
        ),
        aula(
          'Batida dupla',
          'Encontrar o par de números iguais.',
          'Olhe onde estão os dois iguais. Toque duas vezes ali.',
          ['112', '233', '331'],
          ['122', '223', '311'],
        ),
        aula(
          'Dois de cada vez',
          'Repetir um par de vogais.',
          'Faça a dupla uma vez. Agora faça de novo.',
          ['aiai', 'oeoe', 'uiui'],
          ['eueu', 'oaoa', 'iuiu'],
        ),
      ],
    ],
    final: {
      objetivo: 'Reproduzir a senha de vogais e números em três partes.',
      dica: 'Siga a luz. Veja se a tecla muda ou se repete.',
      textos: ['oio', '1221', 'aeae'],
    },
  },
  explorador: {
    nome: 'Explorador',
    bncc: 'EF15LP08',
    modulos: [
      [
        'Pelas letras do parque',
        aula(
          'Perto de F e J',
          'Localizar as letras da fileira do meio.',
          'Sinta as marquinhas em F e J com os indicadores. Volte a elas depois de tocar nas letras.',
          ['asa', 'sala', 'fada'],
          ['fala', 'salsa', 'as'],
        ),
        aula(
          'Olhe para cima',
          'Alcançar a fileira de cima e voltar.',
          'Suba o dedo para tocar em O ou U. Depois volte à fileira do meio.',
          ['sol', 'lua', 'pato'],
          ['rua', 'gato', 'pipa'],
        ),
        aula(
          'Perto do espaço',
          'Usar as letras da fileira de baixo.',
          'Procure B, V e M perto da barra comprida. Dê um toque leve em cada letra.',
          ['bola', 'vela', 'mala'],
          ['bico', 'vaso', 'mapa'],
        ),
      ],
      [
        'Um passeio em palavras',
        aula(
          'A barra comprida',
          'Separar duas palavras com um espaço.',
          'Quando aparecer o sinal de espaço, toque na barra comprida com o polegar.',
          ['o pato', 'a pipa', 'um gato'],
          ['a bola', 'o lago', 'um sapo'],
        ),
        aula(
          'Dois nomes juntos',
          'Manter a ordem das letras em palavras maiores.',
          'Olhe uma palavra de cada vez. Solte a barra antes de começar a próxima.',
          ['sol forte', 'lua cheia', 'pipa azul'],
          ['bola verde', 'gato preto', 'flor rosa'],
        ),
        aula(
          'Um passo a mais',
          'Digitar três palavras com dois espaços.',
          'Conte as pausas. Há um espaço depois de cada uma das duas primeiras palavras.',
          ['eu vi luz', 'eu vi sol', 'eu vi flores'],
          ['o gato pula', 'a pipa sobe', 'o pato nada'],
        ),
      ],
      [
        'Os sinais da praça',
        aula(
          'O C de laço',
          'Localizar o Ç no teclado.',
          'Procure a tecla Ç perto do L. Um toque já coloca o rabinho no C.',
          ['laço', 'poço', 'praça'],
          ['moça', 'a taça', 'o palhaço'],
        ),
        aula(
          'O chapéu de onda',
          'Formar ã e õ com o til.',
          'Toque no til e depois na vogal. O sinal aparece junto com a letra.',
          ['mão', 'pão', 'balão'],
          ['cão', 'irmã', 'balões'],
        ),
        aula(
          'Acento agudo',
          'Combinar o acento agudo com a vogal.',
          'Toque no acento que sobe para a direita e depois na vogal. Experimente na palavra pé.',
          ['pé', 'céu', 'café'],
          ['pá', 'cipó', 'o boné azul'],
        ),
      ],
    ],
    final: {
      objetivo: 'Escrever um convite com acento, espaços e cedilha.',
      dica: 'Leia uma parte de cada vez. Procure o Ç ao lado do L.',
      textos: ['olá', 'vamos jogar', 'na praça do sol'],
    },
  },
  construtor: {
    nome: 'Construtor',
    bncc: 'EF15LP08',
    modulos: [
      [
        'O teclado da horta',
        aula(
          'Mãos na base',
          'Alternar as mãos a partir das teclas F e J.',
          'Apoie os indicadores nas marquinhas de F e J. Mova um dedo por vez e volte à base.',
          ['flor', 'alho', 'folha'],
          ['lima', 'salsa', 'salada'],
        ),
        aula(
          'Folha por folha',
          'Alcançar as três fileiras de letras.',
          'Suba para buscar o T e desça para o M. Mantenha os punhos relaxados.',
          ['tomate', 'menta', 'broto'],
          ['milho', 'pepino', 'batata'],
        ),
        aula(
          'Canteiros separados',
          'Usar o polegar para criar um espaço entre palavras.',
          'Leia a próxima palavra enquanto o polegar dá um toque na barra de espaço.',
          ['a terra', 'um vaso azul', 'o dia de sol'],
          ['minha horta', 'pote de barro', 'rega de tarde'],
        ),
      ],
      [
        'A turma do jardim',
        aula(
          'Nomes na placa',
          'Usar Shift só na inicial de um nome.',
          'Use o Shift do lado oposto à letra. Solte depois da inicial. Na tela, toque em Shift antes da letra.',
          ['Bia', 'Davi', 'Zappy'],
          ['Lia', 'Pedro', 'Jardim do Rui'],
        ),
        aula(
          'Fim da frase',
          'Combinar inicial maiúscula e ponto final.',
          'Comece com Shift e uma letra. Toque no ponto logo após a última palavra.',
          ['A flor abriu.', 'O sol saiu.', 'Ana regou a muda.'],
          ['O vaso caiu.', 'A folha secou.', 'O broto cresceu.'],
        ),
        aula(
          'Pergunta ou aviso',
          'Distinguir a interrogação da exclamação ao digitar.',
          'Use Shift com a barra para perguntar e com o número 1 para dar um aviso.',
          ['Tem sol?', 'Vamos regar?', 'Que calor!'],
          ['Choveu?', 'Tem uma flor?', 'Olhe o broto!'],
        ),
      ],
      [
        'A feira da colheita',
        aula(
          'Frutas com sinais',
          'Usar acento, til e cedilha nos nomes das frutas.',
          'Para escrever maçã, use a tecla Ç, depois o til e por último A.',
          ['limão', 'maçã', 'pêssego'],
          ['mamão', 'açaí', 'maracujá'],
        ),
        aula(
          'Quantos cestos?',
          'Combinar números e palavras em uma etiqueta.',
          'Busque o número na fileira de cima. Deixe um espaço antes do nome da fruta.',
          ['3 peras', '6 maçãs', '12 limões'],
          ['2 melões', '8 pêssegos', '15 romãs'],
        ),
        aula(
          'Hora da venda',
          'Registrar horário e quantidade com pontuação.',
          'Depois do número da hora digite h sem espaço. Confira o acento em às.',
          ['Hoje às 9h.', 'Às 10h, 4 caixas.', 'Às 11h, 6 maçãs!'],
          ['Venda às 8h.', 'Às 12h, 5 cestos.', 'Às 14h, 9 limões!'],
        ),
      ],
    ],
    final: {
      objetivo: 'Montar um anúncio com convite, horário e quantidade.',
      dica: 'Confira a inicial, os acentos e o sinal que fecha cada parte.',
      textos: ['Venha à feira!', 'Amanhã às 9h.', 'Temos 20 maçãs!'],
    },
  },
  inventor: {
    nome: 'Inventor',
    bncc: 'EF69LP56',
    modulos: [
      [
        'Laboratório em ordem',
        aula(
          'Ponto de partida',
          'Retomar a fileira central entre movimentos.',
          'Encontre os relevos de F e J com os indicadores. Volte a eles sem apertar as teclas.',
          ['fio', 'luz', 'rede'],
          ['led', 'solo', 'haste'],
        ),
        aula(
          'De mão em mão',
          'Alternar os lados do teclado mantendo o ritmo.',
          'Antecipe a próxima letra com a outra mão. Deixe os ombros soltos ao mudar de fileira.',
          ['pilha', 'motor', 'sensor'],
          ['placa', 'bomba', 'circuito'],
        ),
        aula(
          'Kit de montagem',
          'Separar nomes de componentes com espaços.',
          'Divida o nome em palavras. Toque o espaço com o polegar e retome a posição inicial.',
          ['fio de cobre', 'sensor de luz', 'placa de teste'],
          ['cabo de rede', 'motor da bomba', 'sensor de umidade'],
        ),
      ],
      [
        'O caderno de campo',
        aula(
          'Nome da amostra',
          'Distinguir maiúsculas e dígitos nos códigos.',
          'Use Shift só nas letras grandes. Compare a letra O com o zero antes de seguir.',
          ['Lote A1', 'Teste B02', 'Sensor L10'],
          ['Cabo C5', 'Placa P03', 'Amostra S20'],
        ),
        aula(
          'Hora da leitura',
          'Registrar horas e minutos com dois dígitos.',
          'Use Shift com ponto e vírgula para os dois pontos. Preserve o zero à esquerda.',
          ['08:05', 'Luz às 09:20', 'Rega às 12:00'],
          ['07:40', 'Som às 10:03', 'Pausa às 15:05'],
        ),
        aula(
          'Dados com unidade',
          'Copiar medidas respeitando vírgula, unidade e caixa.',
          'Leia valor e unidade juntos. Digite a vírgula sem espaços e deixe um espaço antes da unidade.',
          ['5 V', '2,5 m', 'Volume de 50 mL'],
          ['9 V', '0,8 m', 'Massa de 12,5 g'],
        ),
      ],
      [
        'Controle da estufa',
        aula(
          'Leituras no painel',
          'Usar dois pontos e porcentagem em um relatório.',
          'Digite os dois pontos junto ao nome. Para a porcentagem, use Shift e 5.',
          ['Luz: 60%', 'Solo: 35%', 'Bateria: 92%'],
          ['Ar: 40%', 'Carga: 75%', 'Umidade: 55%'],
        ),
        aula(
          'Limite do sensor',
          'Digitar comparações sem inverter os sinais.',
          'O lado aberto aponta para o maior valor. Use Shift com vírgula para < e com ponto para >.',
          ['luz < 30', 'solo > 50', 'se luz < 15'],
          ['ar > 60', 'carga < 10', 'se solo < 25'],
        ),
        aula(
          'Ação programada',
          'Fechar os parênteses de uma chamada.',
          'Digite o nome sem espaço. Use Shift com 9 para abrir e com 0 para fechar os parênteses.',
          ['ler()', 'ligar(1)', 'esperar(10)'],
          ['medir()', 'regar(2)', 'desligar(3)'],
        ),
      ],
    ],
    final: {
      objetivo: 'Registrar uma medida, a condição de solo seco e a ação correspondente.',
      dica: 'Confira a porcentagem, o lado aberto do sinal e o par de parênteses.',
      textos: ['Solo: 18%', 'se solo < 20', 'regar(5)'],
    },
  },
  arquiteto: {
    nome: 'Arquiteto',
    bncc: 'EF69LP56',
    modulos: [
      [
        'Mapa da escola',
        aula(
          'Referência tátil',
          'Digitar nomes sem perder a posição das mãos.',
          'Localize F e J pelo toque. Mantenha os punhos alinhados com o antebraço e volte à base entre palavras.',
          ['sala', 'bloco', 'jardim'],
          ['quadra', 'rampa', 'canteiro'],
        ),
        aula(
          'Legenda da planta',
          'Usar Shift e acentos nos nomes de ambientes.',
          'Acione o acento antes da vogal. Para a inicial maiúscula, use o Shift da mão oposta.',
          ['Pátio', 'Área verde', 'Galpão de arte'],
          ['Salão', 'Saída norte', 'Praça da escola'],
        ),
        aula(
          'Escala e medida',
          'Alternar letras e números sem perder a unidade.',
          'Copie as medidas por partes. Deixe espaço antes de m e confira o zero após a vírgula.',
          ['3 m', 'Rampa de 6 m', 'Lado de 4,5 m'],
          ['10 m', 'Banco de 2 m', 'Faixa de 1,2 m'],
        ),
      ],
      [
        'Cálculo do espaço',
        aula(
          'Cotas da planta',
          'Registrar dimensões e rótulos com precisão.',
          'Depois do rótulo, digite dois pontos e um espaço. Confira a unidade no fim da linha.',
          ['Base: 8 m', 'Altura: 3 m', 'Largura: 2,4 m'],
          ['Porta: 2 m', 'Muro: 15 m', 'Passagem: 1,5 m'],
        ),
        aula(
          'Sinais de cálculo',
          'Usar operadores e igualdade no teclado.',
          'Na fileira dos números, combine Shift com 8 para multiplicar. Solte Shift antes de digitar o sinal de igual.',
          ['3 + 5 = 8', '4 * 6 = 24', '24 / 3 = 8'],
          ['2 + 9 = 11', '5 * 7 = 35', '36 / 6 = 6'],
        ),
        aula(
          'Perímetro',
          'Manter os pares de parênteses e a ordem dos sinais.',
          'Observe onde a soma termina. Feche o parêntese antes de continuar a expressão.',
          ['(3 + 4)', '2 * (3 + 4)', '2 * (3 + 4) = 14'],
          ['(5 + 6)', '2 * (5 + 6)', '2 * (5 + 6) = 22'],
        ),
      ],
      [
        'Painel em código',
        aula(
          'Variáveis',
          'Distinguir um identificador de seu valor.',
          'Leia a variável inteira e confira as maiúsculas internas. Use um espaço de cada lado do igual.',
          ['lado = 4', 'base = 10', 'areaTotal = 40'],
          ['fila = 2', 'vagas = 12', 'totalVagas = 24'],
        ),
        aula(
          'Teste de espaço',
          'Preservar operadores compostos em uma condição.',
          'Leia os dois sinais como um par. Digite o sinal de comparação seguido de igual, sem espaço entre eles.',
          ['lado > 3', 'base >= 5', 'area <= 100'],
          ['fila < 8', 'vagas >= 2', 'altura <= 12'],
        ),
        aula(
          'Texto na tela',
          'Fechar aspas e parênteses na ordem correta.',
          'Abra parênteses e aspas. Depois do texto, feche primeiro as aspas e depois os parênteses.',
          ['print(4)', 'print("Base")', 'print("Área: 40")'],
          ['print(12)', 'print("Lado")', 'print("Pátio A")'],
        ),
      ],
    ],
    final: {
      objetivo: 'Transcrever os dados de um pátio quadrado até a exibição da área.',
      dica: 'Compare o lado com os fatores do cálculo. Confira se o resultado está dentro das aspas.',
      textos: ['Lado: 6 m', '6 * 6 = 36', 'print("Área: 36")'],
    },
  },
  visionario: {
    nome: 'Visionário',
    bncc: 'EM13LP18',
    modulos: [
      [
        'Produção do festival',
        aula(
          'Ritmo de trabalho',
          'Manter a posição das mãos entre palavras longas.',
          'Parta das referências em F e J. Antecipe o próximo grupo de letras sem apoiar o peso nas mãos.',
          ['palco', 'equipe', 'credencial'],
          ['roteiro', 'plateia', 'montagem'],
        ),
        aula(
          'Títulos da agenda',
          'Respeitar maiúsculas, cedilha e acentos em títulos.',
          'Leia o título inteiro. Para um acento na inicial, toque no acento antes de usar Shift com a vogal.',
          ['Ação', 'Área VIP', 'Palco das Artes'],
          ['Áudio', 'Som e Luz', 'Praça do Café'],
        ),
        aula(
          'Data e hora',
          'Digitar datas e horários com separadores diferentes.',
          'Trate cada par de dígitos como um grupo. Confira a barra na data e os dois pontos na hora.',
          ['08/05', 'Início às 18:30', '09/05 às 20:00'],
          ['21/06', 'Portas às 16:45', '22/06 às 09:15'],
        ),
      ],
      [
        'Orçamento e metas',
        aula(
          'Custos por item',
          'Digitar valores monetários com centavos.',
          'Use Shift com 4 para o cifrão. Separe o símbolo do valor e preserve os dois dígitos dos centavos.',
          ['R$ 5,00', 'Som: R$ 90,50', 'Luz: R$ 120,00'],
          ['R$ 7,50', 'Arte: R$ 65,00', 'Palco: R$ 800,00'],
        ),
        aula(
          'Do preço à soma',
          'Alternar operadores e valores em uma conta.',
          'Use o asterisco para multiplicar. Confira cada parcela antes de digitar o total.',
          ['4 * 25', '4 * 25 = 100', '100 + 50 = 150'],
          ['3 * 80', '3 * 80 = 240', '240 + 60 = 300'],
        ),
        aula(
          'Cotas e descontos',
          'Preservar porcentagens e comparações.',
          'Acione Shift com 5 para %. Compare a direção do sinal com a meta informada.',
          ['Cota: 10%', 'Desconto de 15%', 'Vendas > 75%'],
          ['Taxa: 5%', 'Reserva de 20%', 'Custos < 40%'],
        ),
      ],
      [
        'Comunicação de dados',
        aula(
          'Público por sessão',
          'Reproduzir os rótulos e totais de uma sessão.',
          'Leia o nome do campo e depois o valor. Confira se cada número ficou ao lado do rótulo certo.',
          ['Sala A: 80', 'Sala B: 120', 'Total: 200 pessoas'],
          ['Manhã: 65', 'Tarde: 110', 'Público: 175'],
        ),
        aula(
          'Balanço de caixa',
          'Distinguir milhares e centavos no padrão brasileiro.',
          'Use ponto para separar milhares e vírgula para centavos. Revise da direita para a esquerda.',
          ['R$ 1.200,00', 'R$ 2.050,90', 'Caixa: R$ 3.250,90'],
          ['R$ 1.008,50', 'R$ 4.500,00', 'Saldo: R$ 5.508,50'],
        ),
        aula(
          'Avisos de última hora',
          'Combinar sinais e números em comunicados curtos.',
          'Leia o aviso como se fosse publicá-lo. Verifique o horário e feche a frase com o sinal pedido.',
          ['Atenção!', 'Lote 2 aberto.', 'Show às 21:30!'],
          ['Últimas vagas!', 'Setor 3 lotado.', 'Saída às 23:15.'],
        ),
      ],
    ],
    final: {
      objetivo: 'Digitar um boletim com público, receita e percentual da meta.',
      dica: 'Revise os milhares, a casa dos centavos e a posição do símbolo de porcentagem.',
      textos: ['Público: 320', 'Renda: R$ 6.400,00', 'Meta em 100%!'],
    },
  },
  realizador: {
    nome: 'Realizador',
    bncc: 'EM13LP18',
    modulos: [
      [
        'A rotina de atendimento',
        aula(
          'Posição e conforto',
          'Usar as referências táteis para digitar com as duas mãos.',
          'Relaxe os ombros. Localize F e J pelo relevo e retome a posição entre palavras.',
          ['mesa', 'setor', 'arquivo'],
          ['pasta', 'loja', 'estoque'],
        ),
        aula(
          'Pastas de trabalho',
          'Manter espaços e iniciais em títulos de arquivos.',
          'Visualize o nome por grupos. Use Shift apenas na inicial e o polegar na barra de espaço.',
          ['Pedidos', 'Nota fiscal', 'Lista de compras'],
          ['Recibos', 'Caixa mensal', 'Plano de entrega'],
        ),
        aula(
          'Ficha do pedido',
          'Alternar letras e números em um identificador.',
          'Leia o código em dois grupos. Confira a diferença entre a letra O e o zero e preserve os zeros iniciais.',
          ['OS 04', 'Pedido A102', 'Ficha XP002'],
          ['NF 08', 'Reserva B305', 'Ordem OS017'],
        ),
      ],
      [
        'Datas e valores',
        aula(
          'Agenda do mês',
          'Manter a ordem de dia, mês e ano.',
          'Digite dois números para dia e mês e quatro para o ano. Use a barra entre os grupos.',
          ['03/08', '15/08/2027', 'Prazo: 20/08/2027'],
          ['09/11', '18/11/2027', 'Visita: 22/11/2027'],
        ),
        aula(
          'Hora marcada',
          'Escrever um horário com crase e dois pontos.',
          'Para escrever às, use o acento grave antes do A. Na tela, toque em Shift e na tecla de acento agudo para obter o grave.',
          ['08:30', 'Hoje às 14:00', 'Retorno às 16:05'],
          ['09:45', 'Dia 3 às 10:15', 'Entrega às 17:30'],
        ),
        aula(
          'Recibo',
          'Registrar preço e centavos na moeda brasileira.',
          'Depois de R, use Shift com 4 para obter o cifrão. Insira um espaço e confira a vírgula e os centavos.',
          ['R$ 8,50', 'Taxa: R$ 12,00', 'Total: R$ 20,50'],
          ['R$ 25,90', 'Frete: R$ 9,00', 'Valor: R$ 34,90'],
        ),
      ],
      [
        'Mensagens profissionais',
        aula(
          'Abertura da mensagem',
          'Usar vírgula e pontuação no cumprimento.',
          'Digite a vírgula logo após a saudação. Deixe um espaço antes do nome e confira o sinal final.',
          ['Olá, Ana!', 'Bom dia, João.', 'Boa tarde, Lúcia.'],
          ['Olá, Caio!', 'Bom dia, Célia.', 'Boa noite, Luís.'],
        ),
        aula(
          'Canal de contato',
          'Transcrever endereços fictícios com arroba e ponto.',
          'Use Shift com 2 para a arroba. Confira os pontos e mantenha o endereço sem espaços.',
          ['loja@site.test', 'sac@loja.test', 'oi@equipe.test'],
          ['apoio@loja.test', 'caixa@loja.test', 'vendas@site.test'],
        ),
        aula(
          'Confirmação escrita',
          'Distinguir perguntas e confirmações ao concluir uma mensagem.',
          'Observe a intenção da mensagem. Confira se o texto pede uma resposta ou confirma o combinado.',
          ['Pode confirmar?', 'Está agendado.', 'Obrigado, Ana!'],
          ['Está de acordo?', 'Pedido recebido.', 'Até logo, João!'],
        ),
      ],
    ],
    final: {
      objetivo: 'Confirmar uma entrega com data, hora e preço.',
      dica: 'Leia como cliente. Confira qual serviço foi marcado, quando será feito e quanto custa.',
      textos: ['Entrega confirmada.', 'Dia 8 às 13:30.', 'Total de R$ 89,90.'],
    },
  },
}
