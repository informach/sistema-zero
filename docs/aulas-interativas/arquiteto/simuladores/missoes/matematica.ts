/** Matemática do Arquiteto (13 a 14 anos), no Festival da Praça: áreas, medidas de resumo e proporção. */
import type { Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  montar,
  tabela,
  temperaturas,
  testar,
  votacao,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

const virgula = (n: number) => String(n).replace('.', ',')
const mediaDe = (lista: number[]) => lista.reduce((t, x) => t + x, 0) / lista.length
const medianaDe = (lista: number[]) => {
  const emOrdem = [...lista].sort((a, b) => a - b)
  return emOrdem[Math.floor(emOrdem.length / 2)] ?? Number.NaN
}

/* ══ 1. O palco e a cerca ══ */

const oPalcoComMaisEspaco = testar({
  nome: 'O palco com mais espaço',
  fala: 'A equipe tem 26 metros de cerca. Teste três palcos retangulares e descubra qual dá mais espaço para as bandas.',
  dica: 'A cerca é a volta e não muda. Olhe só a coluna da área.',
  oque: 'um palco',
  unidade: 'm',
  formatos: [
    [9, 4],
    [8, 5],
    [7, 6],
  ],
  perguntas: [
    {
      texto: 'Com 26 m de cerca, qual tem mais área?',
      opcoes: ['9 m por 4 m', '8 m por 5 m', '7 m por 6 m'],
      certa: 2,
      dica: 'Os três têm o mesmo perímetro. Compare as áreas na lista.',
      enganos: {
        '9 m por 4 m': 'O mais comprido tem 36 m² por dentro. Veja as outras duas linhas.',
        '8 m por 5 m': 'Esse tem 40 m². Há um formato na lista com mais.',
      },
      conta: ({ testados }) => {
        const maior = [...testados].sort((a, b) => b.area - a.area)[0]
        return `${maior?.largura} m por ${maior?.altura} m`
      },
    },
  ],
  fim: 'As áreas foram 36, 40 e 42 m², sempre com 26 m de cerca. Quanto mais perto de um quadrado, mais espaço.',
})

const aLonaEACerca = montar({
  nome: 'A lona e a cerca',
  fala: 'O palco vai ter 9 m por 7 m. A lona cobre o chão e custa R$ 4 o metro quadrado. A cerca dá a volta e custa R$ 5 o metro.',
  dica: 'Cada material usa uma medida diferente. Pergunte: ele cobre ou contorna?',
  oque: 'o palco',
  unidade: 'm',
  formato: [9, 7],
  materiais: [
    { nome: 'Lona', medida: 'dentro', preco: 4 },
    { nome: 'Cerca', medida: 'volta', preco: 5 },
  ],
  perguntas: [
    {
      texto: 'Por que a lona custa mais que a cerca, se o metro dela é mais barato?',
      opcoes: [
        'São 63 m² de lona e 32 m de cerca',
        'A lona é mais pesada',
        'A cerca foi paga pela metade',
      ],
      certa: 0,
      dica: 'Veja quantos metros cada material usa, e não só o preço de um.',
      enganos: {
        'A lona é mais pesada': 'O peso não entra na conta. Compare as quantidades.',
        'A cerca foi paga pela metade':
          'A cerca foi paga inteira: 32 m a R$ 5. Compare com a conta da lona.',
      },
      conta: (x) => `São ${x.area} m² de lona e ${x.volta} m de cerca`,
    },
    {
      texto: 'Quanto custam os dois juntos?',
      opcoes: ['R$ 160', 'R$ 252', 'R$ 412'],
      certa: 2,
      dica: 'Some o que a lona custa com o que a cerca custa.',
      enganos: {
        'R$ 160': 'Cento e sessenta é só a cerca. Falta a lona.',
        'R$ 252': 'Duzentos e cinquenta e dois é só a lona. Falta a cerca.',
      },
      conta: (x) => x.area * 4 + x.volta * 5,
    },
  ],
  fim: 'A lona usa a área: 63 × 4 = 252. A cerca usa o perímetro: 32 × 5 = 160. Juntas, R$ 412.',
})

const oPublicoEmPe = testar({
  nome: 'O público em pé',
  fala: 'A praça mede 10 m por 8 m. O palco ocupa 5 m por 4 m dela. Teste os dois tamanhos e descubra quantas pessoas cabem.',
  dica: 'O público fica no que sobra da praça. Cada metro quadrado recebe 3 pessoas.',
  oque: 'a praça',
  unidade: 'm',
  formatos: [
    [10, 8],
    [5, 4],
  ],
  perguntas: [
    {
      texto: 'Com 3 pessoas por metro quadrado, quantas cabem fora do palco?',
      opcoes: ['60', '180', '240'],
      certa: 1,
      dica: 'Primeiro ache a área que sobra para o público. Depois, use as 3 pessoas.',
      enganos: {
        '60': 'Sessenta é a área que sobra, em metros quadrados. Quantas pessoas cabem nela?',
        '240': 'Duzentos e quarenta enche a praça toda, até em cima do palco.',
      },
      conta: ({ testados: [praca, palco] }) => 3 * ((praca?.area ?? 0) - (palco?.area ?? 0)),
    },
  ],
  fim: 'A praça tem 80 m² e o palco usa 20. Sobram 60 m², com 3 pessoas em cada um: 180 pessoas.',
})

const aAlturaDoCamarim = montar({
  nome: 'A altura do camarim',
  fala: 'O camarim tem 9 m de largura e precisa ter 54 m² por dentro. Descubra a altura e, depois, a volta toda.',
  dica: 'Área é largura vezes altura. Se você sabe a área e um lado, dá para achar o outro.',
  oque: 'o camarim',
  unidade: 'm',
  formato: [9, 6],
  altura: [
    'Agora descubra a altura: a área precisa chegar a 54 m².',
    'Que número vezes 9 dá 54? Confira na área.',
    'A área ainda não é 54 m². Mude a altura.',
  ],
  perguntas: [
    {
      texto: 'Quantos metros tem a volta do camarim?',
      opcoes: ['15 m', '30 m', '54 m'],
      certa: 1,
      dica: 'A volta soma os quatro lados.',
      enganos: {
        '15 m': 'Quinze soma um lado de cada. A volta passa pelos quatro.',
        '54 m': 'Cinquenta e quatro é a área. A pergunta quer a volta.',
      },
      conta: (x) => `${x.volta} m`,
    },
  ],
  fim: 'Se 9 × altura = 54, a altura é 54 ÷ 9 = 6 m. A volta é 9 + 6 + 9 + 6 = 30 m.',
})

const oPalcoEmTrapezio = montar({
  nome: 'O palco em trapézio',
  fala: 'O palco é um trapézio: 6 m na frente, 4 m no fundo e 5 m de profundidade. Dois iguais, encaixados, formam um de 10 m por 5 m.',
  dica: 'Um trapézio virado de cabeça para baixo encaixa no outro. Juntos, viram um paralelogramo.',
  oque: 'os dois juntos',
  unidade: 'm',
  formato: [10, 5],
  largura: [
    'Some a frente e o fundo do trapézio. Essa é a largura dos dois juntos.',
    'A frente mede 6 m e o fundo mede 4 m.',
    'A largura junta a frente e o fundo do trapézio.',
  ],
  altura: [
    'Agora a altura: a profundidade do palco, 5 m.',
    'Encaixar os dois não muda a profundidade.',
    'A altura é a profundidade do palco.',
  ],
  perguntas: [
    {
      texto: 'Qual é a área de um palco só?',
      opcoes: ['25 m²', '30 m²', '50 m²'],
      certa: 0,
      dica: 'A área que aparece é a dos dois trapézios. Quanto é de cada um?',
      enganos: {
        '30 m²': 'Trinta é 6 × 5, como se o fundo também tivesse 6 m.',
        '50 m²': 'Cinquenta é a área dos dois juntos. O palco é um só.',
      },
      conta: (x) => `${x.area / 2} m²`,
    },
  ],
  fim: 'Dois trapézios fazem 10 × 5 = 50 m². Um palco tem a metade, 25 m². É a soma das bases vezes a altura, dividida por 2.',
})

const metadeAMais = testar({
  nome: 'Metade a mais em cada lado',
  fala: 'O palco de 6 m por 4 m vai crescer: cada lado aumenta 50%. Teste o de antes e o de depois, 9 m por 6 m.',
  dica: 'A porcentagem do aumento conta sobre o valor de antes.',
  oque: 'o palco de antes',
  unidade: 'm',
  formatos: [
    [6, 4],
    [9, 6],
  ],
  perguntas: [
    {
      texto: 'Quanto a área aumentou?',
      opcoes: ['50%', '100%', '125%'],
      certa: 2,
      dica: 'Quanto a área cresceu em metros quadrados? Compare com a área de antes.',
      enganos: {
        '50%': 'Cada lado cresceu 50%. A área cresce nos dois sentidos ao mesmo tempo.',
        '100%': 'Cem por cento levaria a área de 24 para 48. Ela passou disso.',
      },
      conta: ({ testados: [a, b] }) =>
        `${(100 * ((b?.area ?? 0) - (a?.area ?? 0))) / (a?.area ?? 1)}%`,
    },
  ],
  fim: 'A área foi de 24 para 54 m²: 30 a mais sobre 24, que é 125%. Também dá para ver em 1,5 × 1,5 = 2,25.',
})

const encostadoNoMuro = testar({
  nome: 'Encostado no muro',
  fala: 'O fundo do palco fica no muro e não leva cerca. São 20 m de cerca para a frente e os dois lados. Teste 10 por 5 e 8 por 6.',
  dica: 'A cerca passa pela largura uma vez e pela altura duas vezes. O perímetro da tela conta o muro também.',
  oque: 'um palco',
  unidade: 'm',
  formatos: [
    [10, 5],
    [8, 6],
  ],
  perguntas: [
    {
      texto: 'Quantos metros de cerca o palco de 10 por 5 usa, sem o fundo?',
      opcoes: ['15 m', '20 m', '30 m'],
      certa: 1,
      dica: 'Conte a frente e os dois lados. O fundo é o muro.',
      enganos: {
        '15 m': 'Quinze conta um lado só. São dois, de 5 m cada.',
        '30 m': 'Trinta é a volta inteira. O fundo já tem o muro.',
      },
      conta: ({ testados: [a] }) => `${(a?.largura ?? 0) + 2 * (a?.altura ?? 0)} m`,
    },
    {
      texto: 'Com os mesmos 20 m, quanto espaço o melhor palco ganha do outro?',
      opcoes: ['2 m²', '4 m²', '10 m²'],
      certa: 0,
      dica: 'Confira se o de 8 por 6 também usa 20 m. Depois, compare as áreas.',
      enganos: {
        '4 m²': 'Compare as áreas da lista de novo: uma tem 50.',
        '10 m²': 'Dez é a largura de um deles. A pergunta quer a diferença das áreas.',
      },
      conta: ({ testados: [a, b] }) => `${(a?.area ?? 0) - (b?.area ?? 0)} m²`,
    },
  ],
  fim: 'Os dois usam 20 m de cerca: 10 + 5 + 5 e 8 + 6 + 6. O de 10 por 5 tem 50 m², 2 a mais. Com um muro, o melhor não é o quadrado.',
})

const oPalcoRedondo = montar({
  nome: 'O palco redondo',
  fala: 'O palco redondo vai encostar nos quatro lados de um tablado de 8 m por 8 m. Monte o tablado e calcule o círculo.',
  dica: 'A área do círculo é 3,14 vezes o raio vezes o raio. O raio é metade do diâmetro.',
  oque: 'o tablado',
  unidade: 'm',
  formato: [8, 8],
  perguntas: [
    {
      texto: 'Qual é a área do palco redondo, com 3,14 no lugar do pi?',
      opcoes: ['25,12 m²', '50,24 m²', '200,96 m²'],
      certa: 1,
      dica: 'O círculo tem 8 m de diâmetro. Ache o raio antes de multiplicar.',
      enganos: {
        '25,12 m²': 'Esse é o comprimento da volta: 2 × 3,14 × 4. A área usa o raio duas vezes.',
        '200,96 m²': 'Essa conta usou 8 como raio. Oito é o diâmetro.',
      },
      conta: (x) => `${virgula(Math.round(314 * (x.largura / 2) ** 2) / 100)} m²`,
    },
    {
      texto: 'Quanto sobra do tablado nos quatro cantos?',
      opcoes: ['13,76 m²', '14,24 m²', '38,88 m²'],
      certa: 0,
      dica: 'O que sobra é o tablado inteiro menos o círculo.',
      enganos: {
        '14,24 m²': 'Quase. Refaça a subtração com as casas depois da vírgula.',
        '38,88 m²': 'Essa conta tirou a volta do círculo. Tire a área dele.',
      },
      conta: (x) => `${virgula(Math.round(100 * x.area - 314 * (x.largura / 2) ** 2) / 100)} m²`,
    },
  ],
  fim: 'O raio é 4 m: 3,14 × 4 × 4 = 50,24 m². O tablado tem 64 m², então sobram 13,76 m² nos cantos.',
})

const quantosQuadrados = montar({
  nome: 'Quantos quadrados cabem?',
  fala: 'Uma placa de luz ocupa um quadrado de 2 por 2. Monte o teto de 5 por 4 e conte de quantos jeitos dá para prender a placa.',
  dica: 'A placa pode ficar por cima de um lugar que você já contou. Mude a posição, uma casa por vez.',
  oque: 'o teto',
  formato: [5, 4],
  perguntas: [
    {
      texto: 'Em quantas posições diferentes a placa de 2 por 2 cabe no teto?',
      opcoes: ['5', '12', '20'],
      certa: 1,
      dica: 'Na primeira fileira, onde pode ficar o canto esquerdo da placa? Repita para as de baixo.',
      enganos: {
        '5': 'Cinco é a área dividida por 4. A pergunta conta posições, que podem se cruzar.',
        '20': 'Vinte é o número de casas. No fim da fileira, a placa sairia do teto.',
      },
      conta: (x) => (x.largura - 1) * (x.altura - 1),
    },
  ],
  fim: 'Deitada, a placa tem 4 posições. Em pé, tem 3. São 4 × 3 = 12. Contar com ordem evita esquecer uma.',
})

/* ══ 2. As noites do festival ══ */

const aNoiteQueMaisMuda = temperaturas({
  nome: 'A noite que mais muda',
  fala: 'O público fica ao ar livre. Descubra em que noite a temperatura mais muda e que aviso dar.',
  dica: 'A variação vai da mínima até a máxima. Uma tarde quente pode ter uma noite fria.',
  dias: [
    ['Sexta', 18, 24],
    ['Sábado', 15, 27],
    ['Domingo', 17, 22],
  ],
  abrir: 'Abrir cada noite',
  certo: 1,
  qual: 'Deixe aberta a noite em que a temperatura mais varia.',
  engano: 'Compare a variação das três. A maior ainda não está aberta.',
  perguntas: [
    {
      texto: 'Quantos graus a temperatura varia no sábado?',
      opcoes: ['6 graus', '12 graus', '42 graus'],
      certa: 1,
      dica: 'Vá da mínima até a máxima. Quantos graus há no caminho?',
      enganos: {
        '6 graus': 'Seis é a variação de sexta. Abra o sábado.',
        '42 graus': 'Quarenta e dois soma as duas. A variação é a distância entre elas.',
      },
      conta: (x) => `${x.variou(1)} graus`,
    },
    {
      texto: 'Que aviso combina com o sábado?',
      opcoes: ['Leve um casaco', 'Vai chover', 'A noite não muda'],
      certa: 0,
      dica: 'De tarde faz 27. Como fica depois que o sol se põe?',
      enganos: {
        'Vai chover': 'O laboratório mostra temperatura. Ele não fala de chuva.',
        'A noite não muda': 'O sábado é a noite que mais muda. Leia a mínima.',
      },
    },
  ],
  fim: 'No sábado, vai de 15 a 27: 12 graus. Quem chega de tarde com calor precisa de um casaco à noite.',
})

const aNoiteDoMeio = temperaturas({
  nome: 'A noite do meio',
  fala: 'São cinco noites de festival. Coloque as mínimas em ordem na cabeça e ache a mediana, a que fica bem no meio.',
  dica: 'A mediana é o valor do meio depois de pôr todos em ordem. A posição na tela não conta.',
  dias: [
    ['Quarta', 14, 22],
    ['Quinta', 11, 20],
    ['Sexta', 16, 25],
    ['Sábado', 9, 21],
    ['Domingo', 12, 23],
  ],
  abrir: 'Abrir cada noite',
  certo: 4,
  qual: 'Deixe aberta a noite que tem a mínima do meio.',
  engano: 'Ponha as cinco mínimas em ordem. A do meio tem duas menores e duas maiores.',
  perguntas: [
    {
      texto: 'Qual é a mediana das mínimas?',
      opcoes: ['9 graus', '12 graus', '16 graus'],
      certa: 1,
      dica: 'Escreva em ordem: da menor para a maior. Conte duas de cada lado.',
      enganos: {
        '9 graus': 'Nove é a menor de todas. A mediana fica no meio.',
        '16 graus': 'Dezesseis está no meio da tela, mas não no meio da ordem. Ordene os números.',
      },
      conta: (x) => `${medianaDe([0, 1, 2, 3, 4].map((i) => x.min(i)))} graus`,
    },
  ],
  fim: 'Em ordem: 9, 11, 12, 14, 16. A do meio é 12. Metade das noites é mais fria que isso, e metade é mais quente.',
})

const acimaDaMedia = temperaturas({
  nome: 'Acima da média',
  fala: 'A barraca de sucos abre nas noites em que a máxima passa da média das máximas. Descubra quantas são.',
  dica: 'Some as máximas e divida pelo número de noites. Só depois compare cada uma.',
  dias: [
    ['Quinta', 13, 22],
    ['Sexta', 16, 28],
    ['Sábado', 15, 25],
    ['Domingo', 14, 21],
  ],
  abrir: 'Abrir cada noite',
  certo: 1,
  qual: 'Deixe aberta a noite de máxima mais alta.',
  engano: 'Há uma noite com a máxima mais alta que essa. Compare as quatro.',
  perguntas: [
    {
      texto: 'Qual é a média das máximas?',
      opcoes: ['24 graus', '25 graus', '96 graus'],
      certa: 0,
      dica: 'São quatro noites. Some as máximas antes de dividir.',
      enganos: {
        '25 graus': 'Vinte e cinco é a máxima de sábado. A média junta as quatro noites.',
        '96 graus': 'Noventa e seis é a soma. Falta dividir pelas quatro noites.',
      },
      conta: (x) => `${mediaDe([0, 1, 2, 3].map((i) => x.max(i)))} graus`,
    },
    {
      texto: 'Em quantas noites a barraca abre?',
      opcoes: ['1', '2', '3'],
      certa: 1,
      dica: 'Compare cada máxima com a média que você achou.',
      enganos: {
        '1': 'Uma é só a mais quente. Outra noite também passou da média.',
        '3': 'Confira quinta e domingo. As duas passam da média?',
      },
      conta: (x) => {
        const altas = [0, 1, 2, 3].map((i) => x.max(i))
        return altas.filter((n) => n > mediaDe(altas)).length
      },
    },
  ],
  fim: 'A soma é 96 e a média, 24. Sexta, com 28, e sábado, com 25, passaram. A barraca abre em 2 noites.',
})

const aMalaDaBanda = temperaturas({
  nome: 'A mala da banda',
  fala: 'A banda toca em três cidades. Descubra em qual a temperatura varia mais, para saber onde a mala precisa de tudo.',
  dica: 'Da mínima negativa até o zero também conta. Depois, some do zero até a máxima.',
  dias: [
    ['Serra', -4, 9],
    ['Litoral', 17, 23],
    ['Planalto', 2, 18],
  ],
  abrir: 'Abrir cada cidade',
  certo: 2,
  qual: 'Deixe aberta a cidade em que a temperatura mais varia.',
  engano: 'A mais fria nem sempre é a que mais varia. Compare as variações.',
  perguntas: [
    {
      texto: 'Quanto a temperatura varia a mais no Planalto do que na Serra?',
      opcoes: ['3 graus', '9 graus', '11 graus'],
      certa: 0,
      dica: 'Ache a variação de cada cidade. Na Serra, passe pelo zero.',
      enganos: {
        '9 graus': 'Nove é a diferença entre as máximas. A pergunta fala das variações.',
        '11 graus': 'Na Serra, a variação não é 9 menos 4. A mínima está abaixo de zero.',
      },
      conta: (x) => `${x.variou(2) - x.variou(0)} graus`,
    },
  ],
  fim: 'Na Serra são 13 graus, de −4 a 9. No Planalto são 16, de 2 a 18. A diferença é de 3 graus.',
})

const aEscalaDeLa = temperaturas({
  nome: 'A escala de lá',
  fala: 'Uma banda de fora só conhece graus Fahrenheit. Leia o tempo de cada noite e converta a máxima mais alta para ela.',
  dica: 'Fahrenheit é 1,8 vezes a temperatura em Celsius, mais 32.',
  dias: [
    ['Sexta', 10, 20],
    ['Sábado', 15, 25],
    ['Domingo', 5, 15],
  ],
  abrir: 'Abrir cada noite',
  certo: 1,
  qual: 'Deixe aberta a noite de máxima mais alta.',
  engano: 'Há uma noite com a máxima mais alta que essa.',
  perguntas: [
    {
      texto: 'A máxima de sábado é 25 °C. Quanto é em Fahrenheit?',
      opcoes: ['45 °F', '57 °F', '77 °F'],
      certa: 2,
      dica: 'Primeiro multiplique por 1,8. Depois some 32.',
      enganos: {
        '45 °F': 'Quarenta e cinco é 1,8 × 25. Falta somar 32.',
        '57 °F': 'Cinquenta e sete é 25 + 32. Falta multiplicar por 1,8 antes de somar.',
      },
      conta: (x) => `${1.8 * x.max(1) + 32} °F`,
    },
    {
      texto: 'Se esquentar 10 °C, quanto sobe em Fahrenheit?',
      opcoes: ['10 °F', '18 °F', '50 °F'],
      certa: 1,
      dica: 'Converta 15 °C e 25 °C e veja a diferença entre os dois.',
      enganos: {
        '10 °F': 'As duas escalas têm graus de tamanhos diferentes. Converta 15 e 25 e compare.',
        '50 °F': 'Cinquenta é quanto valem 10 °C. A pergunta quer a subida: o 32 já estava lá.',
      },
      conta: (x) => `${1.8 * (x.max(1) - x.max(2))} °F`,
    },
  ],
  fim: '1,8 × 25 + 32 = 77 °F. A cada 10 °C, sobem 18 °F: o 32 só muda o ponto de partida.',
})

const aModaEAMedia = temperaturas({
  nome: 'A que mais se repete',
  fala: 'Olhe as máximas de seis noites. Uma temperatura se repete mais que as outras: é a moda. Ela é igual à média?',
  dica: 'A moda é o valor que mais aparece. A média divide o total em partes iguais.',
  dias: [
    ['Terça', 14, 23],
    ['Quarta', 15, 25],
    ['Quinta', 13, 23],
    ['Sexta', 17, 28],
    ['Sábado', 14, 23],
    ['Domingo', 13, 22],
  ],
  abrir: 'Abrir cada noite',
  certo: 3,
  qual: 'Deixe aberta a noite que mais se afasta das outras.',
  engano: 'Procure a máxima que está mais longe das demais.',
  perguntas: [
    {
      texto: 'Quais são a moda e a média das máximas?',
      opcoes: ['Moda 23, média 24', 'Moda 24, média 23', 'As duas são 23'],
      certa: 0,
      dica: 'Conte quantas vezes cada máxima aparece. Depois, some as seis e divida.',
      enganos: {
        'Moda 24, média 23': 'Nenhuma noite teve 24. A moda precisa aparecer na lista.',
        'As duas são 23': 'A moda é 23. Some as seis máximas e divida por 6 para ver a média.',
      },
      conta: (x) => {
        const altas = [0, 1, 2, 3, 4, 5].map((i) => x.max(i))
        const vezes = (n: number) => altas.filter((a) => a === n).length
        const moda = [...altas].sort((a, b) => vezes(b) - vezes(a))[0]
        return `Moda ${moda}, média ${mediaDe(altas)}`
      },
    },
  ],
  fim: 'O 23 aparece três vezes: é a moda. A soma é 144 e a média, 24. A noite de 28 puxou a média para cima.',
})

const aPrevisaoAcertou = tabela({
  nome: 'A previsão acertou?',
  fala: 'Compare a máxima prevista com a que aconteceu em três noites. Descubra de quanto a previsão errou, em média.',
  dica: 'Errar para mais ou para menos é errar. Conte a distância, sem o sinal.',
  titulo: 'Prevista e medida',
  colunas: ['Noite', 'Prevista', 'Medida'],
  linhas: [
    ['Sexta', 26, 23],
    ['Sábado', 24, 25],
    ['Domingo', 27, 22],
  ],
  coluna: 2,
  preencher: true,
  comandos: ['grafico', 'media', 'soma'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'De quantos graus foi o erro médio?',
      opcoes: ['3 graus', '5 graus', '9 graus'],
      certa: 0,
      dica: 'Ache a distância entre prevista e medida em cada noite. Depois, faça a média.',
      enganos: {
        '5 graus': 'Cinco é o erro de domingo, o maior. A média junta as três noites.',
        '9 graus': 'Nove é a soma dos erros. Falta dividir pelas três noites.',
      },
      conta: (x) =>
        `${mediaDe([0, 1, 2].map((i) => Math.abs(x.celula(i) - x.celula(i, 1))))} graus`,
    },
  ],
  fim: 'Os erros foram 3, 1 e 5 graus. A soma é 9 e a média, 3. Sem ignorar o sinal, um erro esconderia o outro.',
})

const quantasPassam = temperaturas({
  nome: 'Quantas passam de 25?',
  fala: 'Com máxima acima de 25 graus, o festival distribui água. Veja as cinco noites e calcule a parte em que isso acontece.',
  dica: 'Acima de 25 quer dizer maior que 25. O próprio 25 não conta.',
  dias: [
    ['Quarta', 11, 19],
    ['Quinta', 14, 26],
    ['Sexta', 13, 24],
    ['Sábado', 16, 28],
    ['Domingo', 14, 25],
  ],
  abrir: 'Abrir cada noite',
  certo: 3,
  qual: 'Deixe aberta a noite mais quente.',
  engano: 'Há uma noite com a máxima mais alta que essa.',
  perguntas: [
    {
      texto: 'Em que parte das noites o festival distribui água?',
      opcoes: ['2/5', '3/5', '2/3'],
      certa: 0,
      dica: 'Quantas máximas são maiores que 25? E quantas noites são ao todo?',
      enganos: {
        '3/5': 'O domingo teve exatamente 25. Ele não passa de 25.',
        '2/3': 'Dois terços compara com as noites sem água. A parte é do total, 5.',
      },
      conta: (x) => `${[0, 1, 2, 3, 4].filter((i) => x.max(i) > 25).length}/5`,
    },
    {
      texto: 'Se o mês inteiro for assim, em quantas de 30 noites haverá água?',
      opcoes: ['2', '12', '40'],
      certa: 1,
      dica: 'A cada 5 noites, quantas têm água? Quantos grupos de 5 há em 30?',
      enganos: {
        '2': 'Dois é em 5 noites. O mês tem seis grupos de 5.',
        '40': 'Quarenta é a porcentagem. A pergunta quer o número de noites.',
      },
      conta: (x) => (30 * [0, 1, 2, 3, 4].filter((i) => x.max(i) > 25).length) / 5,
    },
  ],
  fim: 'Quinta e sábado passaram de 25: 2 noites em 5, ou 40%. Em 30 noites, seriam 12. É a frequência relativa.',
})

const aNoiteQueFalta = temperaturas({
  nome: 'A noite que falta',
  fala: 'Para o show ao ar livre, a média das máximas de quatro noites precisa ser 24. Três já passaram. Descubra a da última.',
  dica: 'Se a média de quatro noites é 24, dá para saber quanto as quatro somam.',
  dias: [
    ['Quinta', 13, 22],
    ['Sexta', 17, 27],
    ['Sábado', 12, 21],
  ],
  abrir: 'Abrir cada noite',
  certo: 2,
  qual: 'Deixe aberta a noite de máxima mais baixa.',
  engano: 'Há uma noite com a máxima mais baixa que essa.',
  perguntas: [
    {
      texto: 'Que máxima o domingo precisa ter para a média ser 24?',
      opcoes: ['24 graus', '26 graus', '28 graus'],
      certa: 1,
      dica: 'Quanto as quatro noites precisam somar? Tire o que as três já somam.',
      enganos: {
        '24 graus': 'As três primeiras têm média menor que 24. O domingo precisa compensar.',
        '28 graus': 'Com 28, a soma passa de 96. Refaça a conta do que falta.',
      },
      conta: (x) => `${4 * 24 - (x.max(0) + x.max(1) + x.max(2))} graus`,
    },
  ],
  fim: 'Quatro noites de média 24 somam 96. As três somam 70. Faltam 26 graus no domingo.',
})

/* ══ 3. A banda da abertura ══ */

const quemAbreOFestival = votacao({
  nome: 'Quem abre o festival?',
  fala: 'Quatro bandas, uma vaga. Registre os últimos votos e transforme a contagem em porcentagem antes de anunciar.',
  dica: 'Porcentagem é a parte de cada 100. Aqui o total é 50.',
  opcoes: ['Maré', 'Trilho', 'Aurora', 'Cais'],
  ja: [14, 10, 11, 7],
  votos: [0, 1, 0, 3, 0, 2, 1, 0],
  porcento: true,
  perguntas: [
    {
      texto: 'Maré teve quantos por cento dos votos?',
      opcoes: ['18%', '36%', '50%'],
      certa: 1,
      dica: 'Foram 50 votos ao todo. Se fossem 100, quantos seriam de Maré?',
      enganos: {
        '18%': 'Dezoito é o número de votos. A porcentagem conta de 100 em 100.',
        '50%': 'Cinquenta é o total de votos. Metade seriam 25.',
      },
      conta: (x) => `${(100 * x.votos(0)) / x.todos}%`,
    },
  ],
  fim: 'Maré teve 18 de 50 votos. Em 100, seriam 36: 36%. Venceu, mas quase dois terços votaram em outra banda.',
})

const segundoTurno = votacao({
  nome: 'O segundo turno',
  fala: 'Ninguém passou da metade dos 40 votos. Registre o fim da contagem e descubra o que acontece quando Cais sai da disputa.',
  dica: 'No segundo turno, quem votou em Cais escolhe outra banda. O total continua 40.',
  opcoes: ['Maré', 'Aurora', 'Cais'],
  ja: [16, 11, 5],
  votos: [0, 1, 2, 0, 1, 0, 2, 1],
  linha: { valor: 20, nome: 'Metade' },
  perguntas: [
    {
      texto: 'Dos votos de Cais, 2 vão para Maré e 5 para Aurora. Quem vence?',
      opcoes: ['Maré, 21 a 19', 'Aurora, 21 a 19', 'Empate, 20 a 20'],
      certa: 0,
      dica: 'Some os votos novos aos que cada banda já tinha.',
      enganos: {
        'Aurora, 21 a 19': 'Aurora ganhou mais votos novos, mas começou atrás. Some de novo.',
        'Empate, 20 a 20': 'Confira: 19 mais 2 e 14 mais 5.',
      },
      conta: (x) => {
        const [mare, aurora] = [x.votos(0) + 2, x.votos(1) + 5]
        return mare > aurora ? `Maré, ${mare} a ${aurora}` : `Aurora, ${aurora} a ${mare}`
      },
    },
  ],
  fim: 'Maré foi de 19 para 21 e Aurora, de 14 para 19. Com o segundo turno, quem vence passa da metade.',
})

const oPublicoPorPalco = tabela({
  nome: 'O público por palco',
  fala: 'Três palcos, três públicos. Compare o público por noite antes de decidir qual recebe a abertura.',
  dica: 'Os palcos não funcionaram o mesmo número de noites. O total sozinho engana.',
  titulo: 'O público por palco',
  colunas: ['Palco', 'Público', 'Noites'],
  linhas: [
    ['Principal', 900, 3],
    ['Lago', 640, 2],
    ['Jardim', 420, 2],
  ],
  comandos: ['grafico', 'ordem'],
  usa: ['ordem', 'grafico'],
  perguntas: [
    {
      texto: 'Que palco tem o maior público por noite?',
      opcoes: ['Principal', 'Lago', 'Jardim'],
      certa: 1,
      dica: 'Divida o público de cada palco pelas noites em que ele abriu.',
      enganos: {
        Principal: 'Principal tem o maior total, mas em 3 noites. Quanto dá em cada uma?',
        Jardim: 'Jardim abriu 2 noites, como Lago, com menos público.',
      },
    },
    {
      texto: 'Quantas pessoas esse palco recebe por noite?',
      opcoes: ['210', '300', '320'],
      certa: 2,
      dica: 'Use só a linha do palco que você escolheu.',
      enganos: {
        '210': 'Duzentos e dez é a média de Jardim.',
        '300': 'Trezentos é a média de Principal. Outro palco passa disso.',
      },
      conta: (x) => Math.max(...[0, 1, 2].map((i) => x.celula(i) / x.celula(i, 1))),
    },
  ],
  fim: 'Principal: 900 ÷ 3 = 300. Lago: 640 ÷ 2 = 320. Jardim: 420 ÷ 2 = 210. Por noite, Lago ganha.',
})

const oGraficoDeSetores = votacao({
  nome: 'O gráfico de setores',
  fala: 'Os votos vão virar um gráfico de setores, a “pizza”. Registre os últimos e calcule o ângulo da fatia de Cais.',
  dica: 'O círculo inteiro tem 360 graus. Cada fatia fica com a parte dela.',
  opcoes: ['Maré', 'Aurora', 'Cais'],
  ja: [21, 17, 12],
  votos: [2, 0, 1, 0, 2, 0, 1, 2, 0, 1],
  porcento: true,
  perguntas: [
    {
      texto: 'Quantos graus tem a fatia de Cais?',
      opcoes: ['15 graus', '25 graus', '90 graus'],
      certa: 2,
      dica: 'Que parte dos votos é de Cais? Ache essa mesma parte de 360.',
      enganos: {
        '15 graus': 'Quinze é o número de votos. O ângulo é uma parte de 360.',
        '25 graus': 'Vinte e cinco é a porcentagem. Calcule 25% de 360.',
      },
      conta: (x) => `${(360 * x.votos(2)) / x.todos} graus`,
    },
  ],
  fim: 'Cais teve 15 de 60 votos, um quarto. Um quarto de 360 graus são 90: um ângulo reto.',
})

const aNotaEstranha = tabela({
  nome: 'A nota estranha',
  fala: 'Cinco jurados deram nota à banda. Um deles deu uma nota bem diferente. Passe as notas e veja o que ela faz com a média.',
  dica: 'A mediana olha a posição. A média olha o valor de todas.',
  titulo: 'As notas da banda',
  colunas: ['Jurado', 'Nota'],
  linhas: [
    ['Jurado 1', 8],
    ['Jurado 2', 9],
    ['Jurado 3', 2],
    ['Jurado 4', 9],
    ['Jurado 5', 7],
  ],
  preencher: true,
  comandos: ['ordem', 'media'],
  usa: ['ordem', 'media'],
  perguntas: [
    {
      texto: 'Qual é a mediana das notas?',
      opcoes: ['2', '7', '8'],
      certa: 2,
      dica: 'Com a tabela em ordem, olhe a linha do meio.',
      enganos: {
        '2': 'Dois estava no meio antes de ordenar. A mediana usa a ordem dos valores.',
        '7': 'Sete é a média. A mediana é a nota da linha do meio.',
      },
      conta: (x) => medianaDe(x.coluna()),
    },
    {
      texto: 'Que medida a nota 2 puxou mais para baixo?',
      opcoes: ['A média', 'A mediana', 'As duas igual'],
      certa: 0,
      dica: 'Quatro jurados deram de 7 a 9. Que medida ficou no canto dessas notas?',
      enganos: {
        'A mediana': 'A mediana ficou em 8, no meio das outras notas.',
        'As duas igual': 'A média é 7 e a mediana é 8. Uma ficou mais perto do 2.',
      },
    },
  ],
  fim: 'A média caiu para 7 e a mediana ficou em 8. Quando um valor foge muito dos outros, a mediana representa melhor o grupo.',
})

const quantosShows = tabela({
  nome: 'Quantos shows diferentes?',
  fala: 'Para montar a abertura, a equipe escolhe uma banda, um palco e um horário. Descubra quantos shows diferentes dá para montar.',
  dica: 'Para cada banda, conte os palcos. Para cada palco, conte os horários.',
  titulo: 'As escolhas da abertura',
  colunas: ['Escolha', 'Opções'],
  linhas: [
    ['Banda', 4],
    ['Palco', 3],
    ['Horário', 2],
  ],
  preencher: true,
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quantos shows diferentes dá para montar?',
      opcoes: ['9', '12', '24'],
      certa: 2,
      dica: 'Fixe uma banda. Quantos pares de palco e horário existem para ela?',
      enganos: {
        '9': 'Nove é a soma das opções. Cada banda combina com todos os palcos e horários.',
        '12': 'Doze combina banda e palco. Falta o horário.',
      },
      conta: (x) => x.coluna().reduce((t, n) => t * n, 1),
    },
  ],
  fim: 'Cada banda tem 3 × 2 = 6 shows possíveis. Com 4 bandas, 4 × 6 = 24. Escolhas que se combinam se multiplicam.',
})

const duasDoSorteio = tabela({
  nome: 'Duas no sorteio',
  fala: 'Cinco bandas estão no sorteio: 3 de rock e 2 de samba. Saem duas, uma depois da outra. Calcule a chance de serem duas de rock.',
  dica: 'Depois da primeira, sobra uma banda a menos no sorteio. A chance muda.',
  titulo: 'As bandas do sorteio',
  colunas: ['Estilo', 'Bandas'],
  linhas: [
    ['Rock', 3],
    ['Samba', 2],
  ],
  preencher: true,
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Qual é a chance de saírem duas de rock?',
      opcoes: ['3/10', '9/25', '3/5'],
      certa: 0,
      dica: 'Na primeira, são 3 em 5. Se sair rock, quantas de rock sobram, e em quantas bandas?',
      enganos: {
        '9/25': 'Essa conta devolve a primeira banda ao sorteio. Aqui ela já saiu.',
        '3/5': 'Três quintos é a chance da primeira. Falta a segunda.',
      },
      conta: (x) => {
        const [a, t] = [x.celula(0), x.soma()]
        const [cima, baixo] = [a * (a - 1), t * (t - 1)]
        const mdc = (m: number, n: number): number => (n ? mdc(n, m % n) : m)
        return `${cima / mdc(cima, baixo)}/${baixo / mdc(cima, baixo)}`
      },
    },
  ],
  fim: 'Na primeira, 3/5. Na segunda, sobram 2 de rock em 4: 2/4. Juntas, 3/5 × 2/4 = 6/20 = 3/10.',
})

const quemCresceuMais = tabela({
  nome: 'Quem cresceu mais?',
  fala: 'Compare os ouvintes de cada banda em dois meses. A abertura vai para a que cresceu mais em relação ao que tinha.',
  dica: 'Crescer 100 sobre 400 é diferente de crescer 40 sobre 80.',
  titulo: 'Ouvintes por mês',
  colunas: ['Banda', 'Março', 'Abril'],
  linhas: [
    ['Maré', 400, 500],
    ['Aurora', 250, 300],
    ['Cais', 80, 120],
  ],
  coluna: 2,
  preencher: true,
  comandos: ['ordem', 'grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quem cresceu mais, em porcentagem?',
      opcoes: ['Maré, 25%', 'Aurora, 20%', 'Cais, 50%'],
      certa: 2,
      dica: 'Em cada linha, divida o aumento pelo número de março.',
      enganos: {
        'Maré, 25%': 'Maré ganhou mais ouvintes: 100. Mas sobre 400. Faça a conta de Cais.',
        'Aurora, 20%': 'Aurora ganhou 50 sobre 250. As outras duas cresceram mais.',
      },
      conta: (x) => {
        const taxas = [0, 1, 2].map((i) => (100 * (x.celula(i, 1) - x.celula(i))) / x.celula(i))
        const i = taxas.indexOf(Math.max(...taxas))
        return `${['Maré', 'Aurora', 'Cais'][i]}, ${taxas[i]}%`
      },
    },
  ],
  fim: 'Maré: 100 de 400, 25%. Aurora: 50 de 250, 20%. Cais: 40 de 80, 50%. A menor banda foi a que mais cresceu.',
})

const pesosDiferentes = tabela({
  nome: 'Notas com pesos diferentes',
  fala: 'A nota do júri tem peso 2 e a do público, peso 1. Passe as notas do público e descubra quem fica com a vaga.',
  dica: 'Peso 2 quer dizer que a nota entra duas vezes. O total de pesos é 3.',
  titulo: 'As notas da final',
  colunas: ['Banda', 'Júri', 'Público'],
  linhas: [
    ['Maré', 9, 6],
    ['Aurora', 6, 9],
    ['Cais', 5, 8],
  ],
  coluna: 2,
  preencher: true,
  comandos: ['ordem', 'grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quem fica com a vaga?',
      opcoes: ['Maré, com média 8', 'Aurora, com média 8', 'Empate, com 7,5'],
      certa: 0,
      dica: 'Conte a nota do júri duas vezes, some a do público e divida por 3.',
      enganos: {
        'Aurora, com média 8': 'A nota 9 de Aurora é do público, que tem peso 1. Refaça a conta.',
        'Empate, com 7,5': 'Sem os pesos, Maré e Aurora empatam. O júri vale o dobro.',
      },
      conta: (x) => {
        const notas = [0, 1, 2].map((i) => (2 * x.celula(i) + x.celula(i, 1)) / 3)
        const i = notas.indexOf(Math.max(...notas))
        return `${['Maré', 'Aurora', 'Cais'][i]}, com média ${notas[i]}`
      },
    },
  ],
  fim: 'Maré: (9 + 9 + 6) ÷ 3 = 8. Aurora: (6 + 6 + 9) ÷ 3 = 7. As mesmas notas, com pesos, dão outro resultado.',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'O palco e a cerca',
    sobre:
      'Áreas de retângulos, trapézios e círculos: comparar formatos, calcular custos e ampliar.',
    aprende: 'Escolher a medida certa para cada pedido e calcular áreas de figuras diferentes.',
    casa: 'Meçam um cômodo da casa. Quantos metros quadrados de piso e quantos metros de rodapé ele usa?',
    bncc: ['EF08MA19', 'EF08MA19', 'EF08MA19'],
    niveis: [
      [oPalcoComMaisEspaco, aLonaEACerca, oPublicoEmPe],
      [aAlturaDoCamarim, oPalcoEmTrapezio, metadeAMais],
      [encostadoNoMuro, oPalcoRedondo, quantosQuadrados],
    ],
  },
  {
    nome: 'As noites do festival',
    sobre:
      'Temperaturas de várias noites: amplitude, média, moda, mediana, conversão e frequência.',
    aprende: 'Escolher a medida que resume um conjunto de dados e explicar o que ela mostra.',
    casa: 'Anotem no computador a máxima de cinco dias. Qual é a média e qual é a mediana?',
    bncc: ['EF08MA25', 'EF08MA25', 'EF08MA25'],
    niveis: [
      [aNoiteQueMaisMuda, aNoiteDoMeio, acimaDaMedia],
      [aMalaDaBanda, aEscalaDeLa, aModaEAMedia],
      [aPrevisaoAcertou, quantasPassam, aNoiteQueFalta],
    ],
  },
  {
    nome: 'A banda da abertura',
    sobre: 'Votos, notas e sorteios: porcentagem, setores, contagem de possibilidades e chance.',
    aprende: 'Comparar partes e taxas, contar possibilidades e calcular a chance de dois eventos.',
    casa: 'Escolham um filme por votação. Que parte dos votos ele teve? E se cada adulto valesse dois?',
    bncc: ['EF08MA04', 'EF08MA22', 'EF09MA20'],
    niveis: [
      [quemAbreOFestival, segundoTurno, oPublicoPorPalco],
      [oGraficoDeSetores, aNotaEstranha, quantosShows],
      [duasDoSorteio, quemCresceuMais, pesosDiferentes],
    ],
  },
]
