/** Matemática do Inventor (11 a 12 anos), no Rali Lunar: área e perímetro, números negativos e dados. */
import type { Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  montar,
  tabela,
  temperaturas,
  testar,
  votacao,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

/* ══ 1. A base lunar ══ */

const menosCerca = testar({
  nome: 'A base com menos cerca',
  fala: 'A base precisa de 24 quadrados por dentro. Teste 8 por 3 e 6 por 4 e ache a forma que usa menos cerca.',
  oque: 'uma base',
  formatos: [
    [8, 3],
    [6, 4],
  ],
  perguntas: [
    {
      texto: 'Que base gasta menos cerca?',
      opcoes: ['8 por 3', '6 por 4', 'As duas gastam igual'],
      certa: 1,
      dica: 'A cerca vai na volta. Compare o perímetro das duas na lista.',
      enganos: {
        '8 por 3': 'O perímetro de 8 por 3 é 22. Compare com o da outra base.',
        'As duas gastam igual': 'A área é igual, 24. O perímetro não é: veja a lista.',
      },
      conta: ({ testados: [a, b] }) => (a && b && a.volta > b.volta ? '6 por 4' : '8 por 3'),
    },
  ],
  fim: 'As duas têm 24 por dentro, mas a cerca é de 22 em uma e de 20 na outra. Quanto mais perto de um quadrado, menos cerca.',
})

const oDobroDoLado = testar({
  nome: 'O dobro do lado',
  fala: 'A garagem do rover é um quadrado de lado 3. A equipe quer dobrar o lado. Teste os dois quadrados e compare.',
  oque: 'uma garagem',
  formatos: [
    [3, 3],
    [6, 6],
  ],
  perguntas: [
    {
      texto: 'O lado dobrou. Quantas vezes a área ficou maior?',
      opcoes: ['2 vezes', '4 vezes', '27 vezes'],
      certa: 1,
      dica: 'Veja as duas áreas na lista. Quantas vezes a menor cabe na maior?',
      enganos: {
        '2 vezes': 'Dobrou o perímetro: de 12 para 24. Compare as áreas.',
        '27 vezes':
          'Vinte e sete é a diferença entre as áreas. Veja quantas vezes uma cabe na outra.',
      },
      conta: ({ testados: [a, b] }) => `${(b?.area ?? 0) / (a?.area ?? 1)} vezes`,
    },
  ],
  fim: 'De lado 3 para 6, o perímetro dobra e a área vai de 9 para 36: quatro vezes maior. Cresce nos dois sentidos.',
})

const oCorredor = testar({
  nome: 'O corredor da base',
  fala: 'A base tem 9 por 6. No meio fica um depósito de 5 por 4, e o resto é corredor. Teste os dois tamanhos e ache o corredor.',
  oque: 'a base',
  formatos: [
    [9, 6],
    [5, 4],
  ],
  perguntas: [
    {
      texto: 'Quantos quadrados tem o corredor?',
      opcoes: ['8', '34', '74'],
      certa: 1,
      dica: 'O corredor é tudo da base que não é depósito. Use as duas áreas da lista.',
      enganos: {
        '8': 'Oito é 4 vezes 2, o que sobra de cada lado. Use as áreas.',
        '74': 'Setenta e quatro é a soma das áreas. O depósito está dentro da base.',
      },
      conta: ({ testados: [a, b] }) => (a?.area ?? 0) - (b?.area ?? 0),
    },
  ],
  fim: 'A base tem 54 e o depósito, 20. O corredor é o que sobra: 34 quadrados.',
})

const aMaiorBase = testar({
  nome: 'A maior base com a mesma cerca',
  fala: 'A equipe tem 28 metros de cerca. Teste 10 por 4, 8 por 6 e 7 por 7 e descubra qual base fica maior por dentro.',
  oque: 'uma base',
  unidade: 'm',
  formatos: [
    [10, 4],
    [8, 6],
    [7, 7],
  ],
  perguntas: [
    {
      texto: 'Quantos metros quadrados a maior tem a mais que a menor?',
      opcoes: ['3', '9', '49'],
      certa: 1,
      dica: 'O perímetro é igual nas três. Compare a maior área com a menor.',
      enganos: {
        '3': 'Três é a diferença entre os lados 10 e 7. Compare as áreas.',
        '49': 'Quarenta e nove é a área da maior. Quanto ela tem a mais que a menor?',
      },
      conta: ({ testados }) => {
        const areas = testados.map((t) => t.area)
        return Math.max(...areas) - Math.min(...areas)
      },
    },
  ],
  fim: 'Com a mesma cerca, 10 por 4 dá 40, 8 por 6 dá 48 e o quadrado de lado 7 dá 49. O quadrado aproveita mais.',
})

const asPlacas = montar({
  nome: 'As placas de luz',
  fala: 'O teto da base mede 7 por 5. Em cada quadrado cabem 4 placas de luz, e a equipe já tem 96. Quantas faltam?',
  oque: 'o teto',
  formato: [7, 5],
  perguntas: [
    {
      texto: 'Quantas placas ainda faltam?',
      opcoes: ['44', '61', '140'],
      certa: 0,
      dica: 'São três passos: quantos quadrados, quantas placas no total e quantas faltam.',
      enganos: {
        '61': 'Sessenta e um é 96 menos 35, os quadrados. Antes, ponha 4 placas em cada um.',
        '140': 'Cento e quarenta é o total que cabe no teto. A equipe já tem 96.',
      },
      conta: (x) => x.area * 4 - 96,
    },
  ],
  fim: 'São 35 quadrados e 140 placas no total. Com 96 guardadas, faltam 44.',
})

const aMaiorPlaca = testar({
  nome: 'O maior azulejo',
  fala: 'O piso mede 10 por 6 e só entram azulejos quadrados e iguais, sem cortar. Teste os azulejos de lado 2, 3 e 5.',
  dica: 'O lado do azulejo precisa caber um número exato de vezes na largura e na altura.',
  oque: 'um azulejo',
  formatos: [
    [2, 2],
    [3, 3],
    [5, 5],
  ],
  perguntas: [
    {
      texto: 'Qual cobre o piso de 10 por 6 sem sobrar nada?',
      opcoes: ['Lado 2', 'Lado 3', 'Lado 5'],
      certa: 0,
      dica: 'Divida 10 e 6 pelo lado de cada azulejo. As duas contas precisam ser exatas.',
      enganos: {
        'Lado 3': 'Na altura, 3 cabe duas vezes em 6. Na largura, 10 dividido por 3 sobra 1.',
        'Lado 5': 'Na largura, 5 cabe duas vezes em 10. Na altura, 6 dividido por 5 sobra 1.',
      },
      conta: ({ testados }) => {
        const cabe = testados.find((t) => 10 % t.largura === 0 && 6 % t.largura === 0)
        return `Lado ${cabe?.largura}`
      },
    },
    {
      texto: 'Quantos desses azulejos cobrem o piso inteiro?',
      opcoes: ['15', '30', '60'],
      certa: 0,
      dica: 'Quantos cabem em uma fileira? E quantas fileiras há?',
      enganos: {
        '30': 'Trinta seria com 2 quadrados em cada azulejo. Um azulejo de lado 2 cobre 4.',
        '60': 'Sessenta é o número de quadrados do piso. Cada azulejo cobre 4 deles.',
      },
      conta: ({ testados }) => 60 / (testados.find((t) => t.largura === 2)?.area ?? 1),
    },
  ],
  fim: 'O 2 divide 10 e 6 sem sobrar. São 5 azulejos em cada fileira e 3 fileiras: 15 ao todo.',
})

const aAlturaEscondida = montar({
  nome: 'A altura escondida',
  fala: 'O laboratório tem 26 metros de perímetro e 8 metros de largura. Descubra a altura e monte o laboratório.',
  dica: 'O perímetro soma quatro lados: duas larguras e duas alturas.',
  oque: 'o laboratório',
  unidade: 'm',
  formato: [8, 5],
  altura: [
    'Agora descubra a altura: o perímetro precisa chegar a 26.',
    'Duas larguras já gastam 16. O que sobra se divide entre as duas alturas.',
    'O perímetro ainda não é 26. Duas larguras de 8 gastam 16: divida o resto por dois.',
  ],
  perguntas: [
    {
      texto: 'Quantos metros quadrados o laboratório tem?',
      opcoes: ['13', '40', '80'],
      certa: 1,
      dica: 'Com os dois lados na mão, a área é uma multiplicação.',
      enganos: {
        '13': 'Treze é 8 mais 5, a metade do perímetro. A área multiplica os lados.',
        '80': 'Oitenta usa 10 na altura. Dez é a soma das duas alturas, não uma só.',
      },
      conta: (x) => x.area,
    },
  ],
  fim: 'De 26, as larguras gastam 16 e sobram 10 para duas alturas: 5 cada. A área é 8 vezes 5, que dá 40.',
})

const soUmLado = testar({
  nome: 'Dobrar só um lado',
  fala: 'A oficina mede 5 por 4. A equipe quer dobrar só a largura. Teste antes e depois e veja o que dobra de verdade.',
  oque: 'a oficina',
  formatos: [
    [5, 4],
    [10, 4],
  ],
  perguntas: [
    {
      texto: 'O que dobrou quando a largura dobrou?',
      opcoes: ['Só a área', 'Só o perímetro', 'A área e o perímetro'],
      certa: 0,
      dica: 'Na lista, compare área com área e perímetro com perímetro.',
      enganos: {
        'Só o perímetro': 'O perímetro foi de 18 para 28. O dobro de 18 seria 36.',
        'A área e o perímetro': 'A área dobrou. O perímetro foi de 18 para 28, e o dobro seria 36.',
      },
      conta: ({ testados: [a, b] }) =>
        a && b && b.area === 2 * a.area && b.volta !== 2 * a.volta ? 'Só a área' : '',
    },
  ],
  fim: 'A área foi de 20 para 40, o dobro. O perímetro foi de 18 para 28: as alturas continuaram iguais.',
})

const metadeDaBase = montar({
  nome: 'A diagonal da base',
  fala: 'Um cabo corta a base de 8 por 6 em diagonal, de um canto ao outro. Um dos triângulos vira jardim. Qual é a área dele?',
  dica: 'A diagonal divide o retângulo em dois triângulos iguais.',
  oque: 'a base',
  formato: [8, 6],
  perguntas: [
    {
      texto: 'Quantos quadrados mede o jardim?',
      opcoes: ['14', '24', '48'],
      certa: 1,
      dica: 'Ache a área da base inteira. Que parte dela é o jardim?',
      enganos: {
        '14': 'Catorze é 8 mais 6. A área começa multiplicando os lados.',
        '48': 'Quarenta e oito é a base inteira. O jardim é um dos dois triângulos.',
      },
      conta: (x) => x.area / 2,
    },
  ],
  fim: 'A base tem 48 e a diagonal corta ao meio: 24 para cada triângulo. Área do triângulo é base vezes altura, dividido por dois.',
})

/* ══ 2. Dia e noite na Lua ══ */

const planicie = temperaturas({
  nome: 'Dia e noite na planície',
  fala: 'Três lugares da Lua, do ponto mais frio ao mais quente. Deixe aberto o que mais varia e diga quantos graus.',
  dias: [
    ['Lado norte', -50, 30],
    ['Cratera', -120, -90],
    ['Planície', -130, 120],
  ],
  abrir: 'Abrir cada lugar',
  certo: 2,
  qual: 'Deixe aberto o lugar em que a temperatura mais varia.',
  engano: 'O lugar aberto não é o que mais varia. Compare o tamanho das barras.',
  perguntas: [
    {
      texto: 'Quantos graus a planície varia?',
      opcoes: ['10', '120', '250'],
      certa: 2,
      dica: 'De −130 até zero e, depois, de zero até 120. Junte os dois pedaços.',
      enganos: {
        '10': 'Dez é 130 menos 120, sem olhar o sinal. Um está abaixo do zero e o outro, acima.',
        '120': 'Cento e vinte é só a parte acima do zero. Falta a parte abaixo dele.',
      },
      conta: (x) => x.variou(2),
    },
  ],
  fim: 'De −130 até zero são 130 graus. De zero até 120, mais 120. A planície varia 250 graus em um dia.',
})

const oMaisFrio = temperaturas({
  nome: 'O ponto mais frio',
  fala: 'Onde faz mais frio à noite? Abra os três pontos, deixe aberto o mais frio e responda.',
  dias: [
    ['Garagem', -8, 4],
    ['Mirante', -15, 2],
    ['Oficina', -3, 9],
  ],
  abrir: 'Abrir cada ponto',
  certo: 1,
  qual: 'Deixe aberto o ponto com a temperatura mais baixa.',
  engano: 'O ponto aberto não é o mais frio. Abaixo de zero, quanto mais longe do zero, mais frio.',
  perguntas: [
    {
      texto: 'Do mais frio para o mais quente, qual é a ordem das mínimas?',
      opcoes: ['−15, −8, −3', '−3, −8, −15', '−8, −3, −15'],
      certa: 0,
      dica: 'Imagine os números em uma reta, com o zero à direita. O mais frio fica mais longe dele.',
      enganos: {
        '−3, −8, −15': 'Essa ordem vai do mais quente para o mais frio. −3 está perto do zero.',
      },
      conta: (x) =>
        [x.min(0), x.min(1), x.min(2)]
          .sort((a, b) => a - b)
          .map((n) => `−${Math.abs(n)}`)
          .join(', '),
    },
  ],
  fim: 'Quinze é maior que 3, mas −15 é menor que −3. Abaixo do zero, o mais longe é o mais frio.',
})

const aSubidaDaManha = temperaturas({
  nome: 'Subiu quantos graus?',
  fala: 'O termômetro marca o ponto mais frio e o mais quente de cada dia. Deixe aberto o dia em que a temperatura mais subiu.',
  dias: [
    ['Segunda', -12, 5],
    ['Terça', -9, 6],
    ['Quarta', -4, 14],
  ],
  abrir: 'Abrir cada dia',
  certo: 2,
  qual: 'Deixe aberto o dia em que a temperatura mais subiu.',
  engano: 'O dia aberto não é o que mais subiu. Conte de um ponto ao outro, passando pelo zero.',
  perguntas: [
    {
      texto: 'Quantos graus a temperatura subiu nesse dia?',
      opcoes: ['10', '14', '18'],
      certa: 2,
      dica: 'De −4 até zero e, depois, de zero até 14.',
      enganos: {
        '10': 'Dez é 14 menos 4. Só que o 4 está abaixo do zero: some os dois pedaços.',
        '14': 'Catorze é só de zero para cima. Falta contar de −4 até zero.',
      },
      conta: (x) => x.variou(2),
    },
  ],
  fim: 'De −4 até zero são 4, e de zero até 14 são 14: subiu 18 graus. Segunda foi mais fria, mas subiu 17.',
})

const aMediaDasNoites = temperaturas({
  nome: 'A média das noites',
  fala: 'A equipe mediu três noites na garagem. Abra cada uma, deixe aberta a mais fria e ache a média das mínimas.',
  dias: [
    ['Noite 1', -6, 3],
    ['Noite 2', -14, 1],
    ['Noite 3', -4, 5],
  ],
  abrir: 'Abrir cada noite',
  certo: 1,
  qual: 'Deixe aberta a noite mais fria.',
  engano: 'A noite aberta não é a mais fria. Compare as mínimas das três.',
  perguntas: [
    {
      texto: 'Qual é a média das três mínimas?',
      opcoes: ['−8', '−24', '8'],
      certa: 0,
      dica: 'Junte as três mínimas e divida por três. As três estão abaixo de zero.',
      enganos: {
        '−24': 'Vinte e quatro negativo é a soma. Divida entre as três noites.',
        '8': 'O número está certo, mas falta o sinal: as três noites ficaram abaixo de zero.',
      },
      conta: (x) => (x.min(0) + x.min(1) + x.min(2)) / 3,
    },
  ],
  fim: 'A soma é −24 e, dividida por 3, dá −8. A média conta como seriam as noites se fossem todas iguais.',
})

const deUmLugarAoOutro = temperaturas({
  nome: 'De um lugar ao outro',
  fala: 'O rover sai da planície na hora mais quente e entra na cratera na hora mais fria. Quantos graus ele perde?',
  dias: [
    ['Planície', -130, 120],
    ['Lado norte', -50, 30],
    ['Cratera', -120, -90],
  ],
  abrir: 'Abrir cada lugar',
  certo: 2,
  qual: 'Deixe aberto o lugar em que o rover chega.',
  engano: 'O rover chega na cratera. Deixe a cratera aberta para ler a mínima dela.',
  perguntas: [
    {
      texto: 'Quantos graus separam a saída e a chegada?',
      opcoes: ['0', '210', '240'],
      certa: 2,
      dica: 'Saída: a máxima da planície. Chegada: a mínima da cratera. Um está acima do zero e o outro, abaixo.',
      enganos: {
        '0': 'Cento e vinte aparece nos dois, mas um é positivo e o outro, negativo.',
        '210': 'Duzentos e dez usa a máxima da cratera, −90. O rover chega na hora mais fria.',
      },
      conta: (x) => x.max(0) - x.min(2),
    },
  ],
  fim: 'De 120 até zero são 120, e de zero até −120, mais 120: o rover perde 240 graus.',
})

const oLimiteDoSensor = temperaturas({
  nome: 'Onde o sensor funciona',
  fala: 'O sensor só funciona entre −60 e 40 graus. Abra os lugares e deixe aberto aquele em que ele funciona o dia inteiro.',
  dica: 'A mínima e a máxima precisam estar dentro do limite. As duas.',
  dias: [
    ['Cratera', -120, -90],
    ['Mirante', -55, 48],
    ['Lado norte', -50, 30],
    ['Túnel', -70, -20],
  ],
  abrir: 'Abrir cada lugar',
  certo: 2,
  qual: 'Deixe aberto o lugar em que o sensor funciona o dia inteiro.',
  engano: 'Nesse lugar a temperatura sai do limite. Confira a mínima e a máxima: entre −60 e 40.',
  perguntas: [
    {
      texto: 'Por que o túnel não serve?',
      opcoes: [
        'A mínima dele é mais fria que −60',
        'A máxima dele passa de 40',
        'Ele varia mais que o lado norte',
      ],
      certa: 0,
      dica: 'Compare −70 com −60. Qual está mais longe do zero?',
      enganos: {
        'A máxima dele passa de 40': 'A máxima do túnel é −20, bem abaixo de 40. Olhe a mínima.',
        'Ele varia mais que o lado norte':
          'O túnel varia 50 e o lado norte, 80. O problema é o limite.',
      },
      conta: (x) => (x.min(3) < -60 && x.max(3) < 40 ? 'A mínima dele é mais fria que −60' : ''),
    },
  ],
  fim: 'O lado norte vai de −50 a 30 e cabe inteiro entre −60 e 40. No túnel, −70 é mais frio do que o sensor aguenta.',
})

const aPrevisao = temperaturas({
  nome: 'A previsão da noite 5',
  fala: 'A noite na Lua esfria sempre o mesmo tanto. Abra as noites, deixe aberta a última e preveja as próximas.',
  dica: 'Compare uma noite com a seguinte. Quantos graus mudam?',
  dias: [
    ['Noite 1', -3, 2],
    ['Noite 2', -8, 0],
    ['Noite 3', -13, -2],
  ],
  abrir: 'Abrir cada noite',
  certo: 2,
  qual: 'Deixe aberta a última noite medida.',
  engano: 'A última medida é a da noite 3. Deixe a noite 3 aberta.',
  perguntas: [
    {
      texto: 'Se continuar assim, qual será a mínima da noite 5?',
      opcoes: ['−18', '−23', '−65'],
      certa: 1,
      dica: 'A cada noite a mínima cai o mesmo tanto. Da noite 3 à noite 5 são duas quedas.',
      enganos: {
        '−18': 'Dezoito negativo é a noite 4. Falta mais uma queda para a noite 5.',
        '−65':
          'Sessenta e cinco é 13 vezes 5. A queda é de 5 graus por noite, somada, não multiplicada.',
      },
      conta: (x) => x.min(2) + 2 * (x.min(2) - x.min(1)),
    },
  ],
  fim: 'De −3 para −8 e para −13: cai 5 por noite. Na noite 4, −18. Na noite 5, −23.',
})

const mesmaDistancia = temperaturas({
  nome: 'A mesma distância do zero',
  fala: 'Em um dos lugares, o dia e a noite ficam à mesma distância do zero. Deixe esse lugar aberto.',
  dica: 'Dois números opostos têm o mesmo tamanho e sinais diferentes, como −7 e 7.',
  dias: [
    ['Mirante', -18, 24],
    ['Antena', -21, 21],
    ['Oficina', -20, 10],
  ],
  abrir: 'Abrir cada lugar',
  certo: 1,
  qual: 'Deixe aberto o lugar em que a mínima e a máxima são opostas.',
  engano: 'Nesse lugar, um dos lados do zero é maior que o outro. Procure dois números opostos.',
  media: true,
  perguntas: [
    {
      texto: 'Qual é a média entre a mínima e a máxima desse lugar?',
      opcoes: ['0', '21', '42'],
      certa: 0,
      dica: 'Junte −21 com 21 e divida por dois.',
      enganos: {
        '21': 'Vinte e um é a máxima. A média fica no meio do caminho entre −21 e 21.',
        '42': 'Quarenta e dois é quanto varia. A média fica no meio do caminho.',
      },
      conta: (x) => (x.min(1) + x.max(1)) / 2,
    },
  ],
  fim: '−21 e 21 são opostos: juntos, dão zero. A média também é zero, e a temperatura varia 42 graus.',
})

const variacaoMedia = temperaturas({
  nome: 'A variação média',
  fala: 'Que lugar é mais calmo? Abra os três, deixe aberto o que menos varia e ache a variação média.',
  dias: [
    ['Garagem', -4, 6],
    ['Mirante', -11, 15],
    ['Oficina', -2, 16],
  ],
  abrir: 'Abrir cada lugar',
  certo: 0,
  qual: 'Deixe aberto o lugar em que a temperatura menos varia.',
  engano: 'O lugar aberto não é o mais calmo. Procure a menor variação, e não a menor mínima.',
  perguntas: [
    {
      texto: 'Qual é a média das três variações?',
      opcoes: ['10', '18', '54'],
      certa: 1,
      dica: 'Ache quanto cada lugar varia, some e divida por três.',
      enganos: {
        '10': 'Dez é a variação da garagem, a menor. Falta juntar as outras duas.',
        '54': 'Cinquenta e quatro é a soma das variações. Divida entre os três lugares.',
      },
      conta: (x) => (x.variou(0) + x.variou(1) + x.variou(2)) / 3,
    },
  ],
  fim: 'As variações são 10, 26 e 18: juntas, 54, e a média é 18. A garagem fica bem abaixo dela.',
})

/* ══ 3. O nome do rover ══ */

const oNomeDoRover = votacao({
  nome: 'A votação do nome',
  fala: 'A turma escolhe o nome do rover. Registre os votos que faltam e descubra que parte da turma escolheu o vencedor.',
  opcoes: ['Cometa', 'Faro', 'Poeira', 'Lina'],
  ja: [6, 5, 3, 1],
  votos: [0, 2, 0, 1, 3],
  perguntas: [
    {
      texto: 'Cometa recebeu que parte dos votos?',
      opcoes: ['8 de 20', '8 de 12', '20 de 8'],
      certa: 0,
      dica: 'Embaixo vai o total de votos, com os de Cometa também.',
      enganos: {
        '8 de 12': 'Doze são os votos dos outros três. O total inclui os 8 de Cometa.',
        '20 de 8': 'A ordem está trocada: primeiro a parte, depois o total.',
      },
      conta: (x) => `${x.votos(0)} de ${x.todos}`,
    },
  ],
  fim: 'Cometa teve 8 dos 20 votos. A fração 8 sobre 20 compara a parte com o todo, e o todo conta todo mundo.',
})

const umQuarto = votacao({
  nome: 'Metade e um quarto',
  fala: 'Que lanche vai no rover? Registre os votos que faltam, veja em porcentagem e ache quem ficou com um quarto.',
  dica: 'Metade é 50%. Um quarto é a metade da metade.',
  opcoes: ['Fruta', 'Barra de cereal', 'Biscoito', 'Queijo'],
  ja: [8, 3, 3, 2],
  votos: [0, 1, 0, 1],
  porcento: true,
  perguntas: [
    {
      texto: 'Que lanche ficou com um quarto dos votos?',
      opcoes: ['Fruta', 'Barra de cereal', 'Biscoito'],
      certa: 1,
      dica: 'Um quarto é 25%. Procure essa porcentagem nas opções.',
      enganos: {
        Fruta: 'Fruta teve 10 dos 20 votos: é a metade. Um quarto é a metade disso.',
        Biscoito: 'Biscoito teve 3 dos 20 votos, menos que um quarto. Confira a porcentagem dele.',
      },
      conta: (x) => {
        const quem = [0, 1, 2, 3].filter((i) => x.votos(i) * 4 === x.todos)
        return ['Fruta', 'Barra de cereal', 'Biscoito'][quem[0] ?? 9] ?? ''
      },
    },
  ],
  fim: 'São 20 votos: 10 é a metade e 5 é um quarto, ou 25%.',
})

const aCorDoCapacete = tabela({
  nome: 'A cor dos capacetes',
  fala: 'Passe os votos das fichas para a planilha, some e descubra quantas pessoas não escolheram azul.',
  dica: 'O total ajuda a achar o que não está em nenhuma linha.',
  titulo: 'Votos por cor',
  colunas: ['Cor', 'Votos'],
  linhas: [
    ['Azul', 14],
    ['Laranja', 9],
    ['Verde', 6],
    ['Branco', 3],
  ],
  preencher: true,
  comandos: ['soma', 'grafico', 'ordem'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quantas pessoas não escolheram azul?',
      opcoes: ['3', '18', '32'],
      certa: 1,
      dica: 'Do total, tire quem escolheu azul.',
      enganos: {
        '3': 'Três é o número de outras cores, e também os votos de branco. Conte as pessoas.',
        '32': 'Trinta e dois é o total, com quem escolheu azul. Tire esses 14.',
      },
      conta: (x) => x.soma() - x.celula(0),
    },
  ],
  fim: 'São 32 votos. Tirando os 14 de azul, 18 pessoas escolheram outra cor.',
})

const fracaoMenor = votacao({
  nome: 'A mesma parte com outros números',
  fala: 'Que música toca na largada? Registre os votos e escreva a parte da vencedora com os menores números.',
  dica: 'Dividir em cima e embaixo pelo mesmo número não muda a parte.',
  opcoes: ['Tambores', 'Violão', 'Coral'],
  ja: [13, 5, 2],
  votos: [0, 1, 0, 2],
  perguntas: [
    {
      texto: 'Que fração menor é igual à parte de Tambores?',
      opcoes: ['5/8', '3/5', '15/9'],
      certa: 0,
      dica: 'Tambores teve 15 de 24. Divida os dois números por 3.',
      enganos: {
        '3/5': 'Três quintos de 24 não dá 15. Divida 15 e 24 pelo mesmo número.',
        '15/9': 'Nove são os votos dos outros. Embaixo vai o total, 24.',
      },
      conta: (x) => {
        const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
        const d = mdc(x.votos(0), x.todos)
        return `${x.votos(0) / d}/${x.todos / d}`
      },
    },
  ],
  fim: '15 de 24 é o mesmo que 5 de 8: dividimos os dois por 3. A parte é igual, só os números ficaram menores.',
})

const temMaioria = votacao({
  nome: 'Mais da metade',
  fala: 'Para mudar a rota, uma opção precisa de mais da metade dos votos. Registre os que faltam e veja se alguém conseguiu.',
  dica: 'Ganhar é ter mais votos que os outros. Ter maioria é passar da metade do total.',
  opcoes: ['Norte', 'Sul', 'Leste'],
  ja: [9, 6, 5],
  votos: [0, 1, 0, 2, 1],
  perguntas: [
    {
      texto: 'Quantos votos faltaram para Norte ter mais da metade?',
      opcoes: ['Nenhum', '2', '14'],
      certa: 1,
      dica: 'São 25 votos. Qual é o menor número que passa da metade?',
      enganos: {
        Nenhum: 'Norte teve mais votos que os outros, mas 11 não passa da metade de 25.',
        '14': 'Catorze são os votos dos outros dois juntos. Compare 11 com a metade do total.',
      },
      conta: (x) => Math.floor(x.todos / 2) + 1 - x.votos(0),
    },
  ],
  fim: 'A metade de 25 é 12 e meio, então a maioria começa em 13. Norte teve 11: faltaram 2.',
})

const amostrasPorDia = tabela({
  nome: 'Pedras por dia',
  fala: 'O rover recolheu pedras em cinco dias. Ache a média e veja o que acontece se o melhor dia sair da conta.',
  dica: 'Um número muito alto puxa a média para cima.',
  titulo: 'Pedras recolhidas',
  colunas: ['Dia', 'Pedras'],
  linhas: [
    ['Dia 10', 12],
    ['Dia 11', 8],
    ['Dia 12', 10],
    ['Dia 13', 35],
    ['Dia 14', 10],
  ],
  comandos: ['media', 'grafico', 'soma'],
  usa: ['grafico', 'media'],
  perguntas: [
    {
      texto: 'Sem o dia 13, qual seria a média dos outros quatro?',
      opcoes: ['10', '15', '40'],
      certa: 0,
      dica: 'Some os outros quatro dias e divida por quatro.',
      enganos: {
        '15': 'Quinze é a média dos cinco dias, com o dia 13. Tire esse dia e refaça.',
        '40': 'Quarenta é a soma dos quatro dias. Falta dividir por quatro.',
      },
      conta: (x) => (x.soma() - x.celula(3)) / 4,
    },
  ],
  fim: 'Com o dia 13, a média é 15. Sem ele, é 10, bem parecida com os outros dias. Um dia fora do comum muda a média.',
})

const aAmostra = votacao({
  nome: 'Perguntar para alguns',
  fala: 'A base tem 200 pessoas, e a equipe perguntou só para 25. Registre as respostas e estime o que a base inteira escolheria.',
  dica: 'Quem respondeu é a amostra. Se ela representa bem a base, a porcentagem deve ser parecida.',
  opcoes: ['Observar estrelas', 'Corrida de rovers', 'Filme na cúpula'],
  ja: [8, 6, 6],
  votos: [0, 1, 0, 2, 1],
  porcento: true,
  perguntas: [
    {
      texto: 'Das 200 pessoas, quantas devem preferir observar estrelas?',
      opcoes: ['10', '40', '80'],
      certa: 2,
      dica: 'Veja a porcentagem na amostra. Quanto é essa porcentagem de 200?',
      enganos: {
        '10': 'Dez são as pessoas da amostra. A pergunta é sobre a base inteira.',
        '40': 'Quarenta é a porcentagem. Quanto é 40% de 200?',
      },
      conta: (x) => (x.votos(0) / x.todos) * 200,
    },
  ],
  fim: 'Na amostra, 10 de 25 dá 40%. Se a base pensar parecido, são 80 das 200 pessoas. É uma estimativa, não uma certeza.',
})

const oSorteio = votacao({
  nome: 'O sorteio do piloto',
  fala: 'Cada pessoa que votou põe um papel com o nome escolhido na caixa. Um papel é sorteado. Qual é a chance de sair Lina?',
  dica: 'A chance compara os papéis com o nome e todos os papéis da caixa.',
  opcoes: ['Cometa', 'Faro', 'Lina'],
  ja: [9, 6, 4],
  votos: [0, 2, 1, 1, 2],
  perguntas: [
    {
      texto: 'Qual é a chance de sair Lina?',
      opcoes: ['1/3', '1/4', '1/6'],
      certa: 1,
      dica: 'Conte os papéis de Lina e o total. Depois, simplifique a fração.',
      enganos: {
        '1/3': 'Seria um terço se cada nome tivesse os mesmos papéis. Conte quantos são de Lina.',
        '1/6': 'Seis são os papéis de Lina. Em cima vai o 6 e embaixo, o total.',
      },
      conta: (x) => (x.votos(2) * 4 === x.todos ? '1/4' : ''),
    },
  ],
  fim: 'Lina tem 6 dos 24 papéis: 6/24, que é 1/4, ou 25%. Não basta contar os nomes, é preciso contar os papéis.',
})

const quemAcertaMais = tabela({
  nome: 'Quem acerta mais?',
  fala: 'Duas equipes lançaram discos no alvo, mas uma lançou mais vezes. Veja o gráfico dos acertos e compare de um jeito justo.',
  dica: 'Quem lança mais vezes tem mais chances de acertar. Compare a parte, e não só o número.',
  titulo: 'Discos no alvo',
  colunas: ['Equipe', 'Acertos', 'Lançamentos'],
  linhas: [
    ['Cometa', 12, 20],
    ['Faro', 15, 30],
  ],
  comandos: ['grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Que equipe acertou a maior parte dos lançamentos?',
      opcoes: ['Cometa, com 60%', 'Faro, com 50%', 'Faro, com 15 acertos'],
      certa: 0,
      dica: 'Divida os acertos pelos lançamentos de cada equipe.',
      enganos: {
        'Faro, com 50%': 'A porcentagem de Faro está certa. Agora ache a de Cometa e compare.',
        'Faro, com 15 acertos': 'Faro lançou 30 vezes e Cometa, 20. Compare a parte de cada uma.',
      },
      conta: (x) => {
        const [a, b] = [0, 1].map((i) => (100 * x.celula(i)) / x.celula(i, 1)) as [number, number]
        return a > b ? `Cometa, com ${a}%` : `Faro, com ${b}%`
      },
    },
  ],
  fim: 'Cometa acertou 12 de 20, que é 60%. Faro acertou 15 de 30, que é 50%. Mais acertos não é sempre melhor pontaria.',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'A base lunar',
    sobre:
      'Área e perímetro de retângulos: comparar formatos, ampliar, dividir e descobrir medidas.',
    aprende: 'Separar área de perímetro e prever o que muda em cada um quando os lados mudam.',
    casa: 'Escolham um tapete ou uma mesa retangular e estimem: o que cresce se um dos lados dobrar?',
    bncc: ['EF06MA29', 'EF06MA24', 'EF07MA31'],
    niveis: [
      [menosCerca, oDobroDoLado, oCorredor],
      [aMaiorBase, asPlacas, aMaiorPlaca],
      [aAlturaEscondida, soUmLado, metadeDaBase],
    ],
  },
  {
    nome: 'Dia e noite na Lua',
    sobre: 'Números negativos em temperaturas: comparar, medir a variação, achar a média e prever.',
    aprende:
      'Comparar e calcular com números abaixo de zero e explicar a variação entre dois deles.',
    casa: 'Vejam a previsão de uma cidade muito fria. Quantos graus separam a mínima e a máxima?',
    bncc: ['EF07MA03', 'EF07MA04', 'EF07MA04'],
    niveis: [
      [planicie, oMaisFrio, aSubidaDaManha],
      [aMediaDasNoites, deUmLugarAoOutro, oLimiteDoSensor],
      [aPrevisao, mesmaDistancia, variacaoMedia],
    ],
  },
  {
    nome: 'O nome do rover',
    sobre:
      'Votações e tabelas: a parte de cada opção em fração e porcentagem, a média e a amostra.',
    aprende:
      'Comparar partes de totais diferentes com frações e porcentagens e tirar conclusões justas.',
    casa: 'Façam uma votação na família e digam a parte de cada opção de dois jeitos: fração e porcentagem.',
    bncc: ['EF06MA32', 'EF06MA07', 'EF07MA36'],
    niveis: [
      [oNomeDoRover, umQuarto, aCorDoCapacete],
      [fracaoMenor, temMaioria, amostrasPorDia],
      [aAmostra, oSorteio, quemAcertaMais],
    ],
  },
]
