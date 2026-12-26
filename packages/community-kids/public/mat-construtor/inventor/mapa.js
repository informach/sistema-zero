const data = [
    {
      i: 0,
      j: 0,
      kind: 'choice',
      t: '0',
      q: 'Uma fita de 24 cm foi dividida em 6 partes iguais. Quantos centímetros mede cada parte?',
      o: ['4', '6', '18'],
      hint: 'As 6 partes juntas medem 24 cm. Reparta os 24 cm em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '24 ÷ 6 = ?',
    },
    {
      i: 0,
      j: 1,
      kind: 'choice',
      t: '0',
      q: 'Você coloriu 3 de 8 faixas iguais. Quantas faixas ainda faltam para completar o inteiro?',
      o: ['8', '3', '5'],
      hint: 'O inteiro tem 8 faixas. Quantas ainda estão sem cor?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 − 3 = ?',
    },
    {
      i: 0,
      j: 2,
      kind: 'choice',
      t: '0',
      q: 'Uma coleção tem 20 pedras. Um quarto delas é azul. Quantas pedras são azuis?',
      o: ['4', '16', '5'],
      hint: 'Um quarto é uma de 4 partes iguais. Reparta as 20 pedras em 4 grupos.',
      lab: null,
      label: null,
      transfer: false,
      step: '20 ÷ 4 = ?',
    },
    {
      i: 0,
      j: 3,
      kind: 'choice',
      t: '0',
      q: 'Dois terços de uma trilha de 18 km já foram percorridos. Quantos quilômetros foram percorridos?',
      o: ['16', '12', '6'],
      hint: 'Ache primeiro um terço da trilha. Depois pegue dois terços.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um terço: 18 ÷ 3 = 6. Dois terços: 2 × 6 = ?',
    },
    {
      i: 0,
      j: 4,
      kind: 'choice',
      t: '0',
      q: 'Um copo comporta 300 mL. Ele contém metade da capacidade. Quantos mL faltam para enchê-lo?',
      o: ['300', '150', '100'],
      hint: 'O copo cheio tem 300 mL. Reparta em duas partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '300 ÷ 2 = ?',
    },
    {
      i: 0,
      j: 5,
      kind: 'choice',
      t: '0',
      q: 'Quatro pedaços iguais de uma corda medem, juntos, 28 m. Quantos metros medem três desses pedaços?',
      o: ['7', '21', '24'],
      hint: 'Descubra primeiro quanto mede um pedaço.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um pedaço: 28 ÷ 4 = 7 m. Três pedaços: 3 × 7 = ?',
    },
    {
      i: 21,
      j: 0,
      kind: 'choice',
      t: 'fracoes',
      q: 'Dedé comeu 3/5 de uma barra. Debinha comeu 2/3 de outra barra igual. Quem comeu mais?',
      o: ['Dedé', 'Debinha', 'Os dois comeram igual'],
      hint: 'Reparta as duas barras no mesmo número de pedaços. Procure um número que dê certo nas duas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Reparta em 15: 3/5 são 9 pedaços. E 2/3 são quantos?',
      fig: {
        t: 'barras',
        cap: 'Duas barras do mesmo tamanho',
        barras: [
          [3, 5, 'Dedé'],
          [2, 3, 'Debinha'],
        ],
        max: 15,
      },
    },
    {
      i: 22,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Debinha pintou 1/2 de um painel de manhã e 1/3 à tarde. Que fração do painel ela pintou?',
      o: [],
      hint: 'Meio e terço são pedaços de tamanhos diferentes. Reparta as duas barras no mesmo número de partes.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em 6 partes, 1/2 vira 3/6 e 1/3 vira 2/6. Quantos sextos são ao todo?',
      fig: {
        t: 'barras',
        cap: 'O painel, de manhã e à tarde',
        barras: [
          [1, 2, 'Manhã'],
          [1, 3, 'Tarde'],
        ],
        max: 12,
      },
    },
    {
      i: 23,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita tem 36 cm. Dedé usou 1/3 dela. Depois, usou 1/4 do que sobrou. Quantos centímetros sobraram?',
      o: [],
      hint: 'Comece pela primeira parte: um terço de 36 cm. Veja quanto sobra antes de seguir.',
      lab: null,
      label: null,
      transfer: false,
      step: '36 ÷ 3 = 12, e sobram 24. Agora tire um quarto de 24.',
      fig: { t: 'faixa', cap: 'A fita em 12 partes iguais', todo: 36, n: 12, unid: ' cm', max: 6 },
    },
    {
      i: 24,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Dois quintos de uma fita medem 14 cm. Quanto mede a fita toda, em centímetros?',
      o: [],
      hint: 'Dois quintos são 2 partes de 5. Descubra quanto mede uma parte só.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma parte mede 14 ÷ 2 = 7. A fita tem 5 partes: 5 × 7 = ?',
      fig: {
        t: 'faixa',
        cap: 'Duas das 5 partes medem 14 cm',
        todo: 35,
        n: 5,
        unid: ' cm',
        max: 20,
        escondido: true,
      },
    },
    {
      i: 1,
      j: 0,
      kind: 'numeric',
      t: '1',
      q: 'Dos 42 livros do carrinho, 2/7 são de poesia. Quantos são de poesia?',
      o: [],
      hint: 'Reparta os 42 livros em 7 partes iguais. Quantas dessas partes são de poesia?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma parte: 42 ÷ 7 = 6. Duas partes: 2 × 6 = ?',
    },
    {
      i: 1,
      j: 1,
      kind: 'numeric',
      t: '1',
      q: 'Uma jarra estava cheia. Depois de servir 3/10 de sua capacidade, que fração da capacidade continua ocupada?',
      o: [],
      hint: 'A jarra cheia é 10/10. Tire a parte que foi servida.',
      lab: null,
      label: null,
      transfer: false,
      step: '10/10 − 3/10 = ?',
    },
    {
      i: 1,
      j: 2,
      kind: 'numeric',
      t: '1',
      q: 'Em um painel, 7/9 da área está pintada. Se o painel for dividido em 27 partes iguais, quantas estarão pintadas?',
      o: [],
      hint: 'O painel tem 27 partes. Cada nono vale quantas dessas partes?',
      lab: null,
      label: null,
      transfer: false,
      step: '27 ÷ 9 = 3 partes em cada nono. 7 × 3 = ?',
    },
    {
      i: 2,
      j: 0,
      kind: 'numeric',
      t: '2',
      q: 'Uma equipe examinou 5/8 de 64 sementes. Quantas sementes examinou?',
      o: [],
      hint: 'Reparta as 64 sementes em 8 partes iguais. A equipe examinou 5 dessas partes.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma parte: 64 ÷ 8 = 8. Cinco partes: 5 × 8 = ?',
    },
    {
      i: 2,
      j: 1,
      kind: 'numeric',
      t: '2',
      q: 'Uma bateria estava completamente carregada e perdeu 5/12 da carga completa. Que fração da carga completa restou?',
      o: [],
      hint: 'A carga completa é 12/12. Tire a parte que a bateria perdeu.',
      lab: null,
      label: null,
      transfer: false,
      step: '12/12 − 5/12 = ?',
    },
    {
      i: 2,
      j: 2,
      kind: 'numeric',
      t: '2',
      q: 'Uma receita usa 6/15 de litro. Ao simplificar para uma fração com denominador 5, qual será o numerador?',
      o: [],
      hint: 'O denominador foi de 15 para 5. Por quanto ele foi dividido? Faça o mesmo com o 6.',
      lab: null,
      label: null,
      transfer: false,
      step: '15 ÷ 3 = 5. Então 6 ÷ 3 = ?',
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte uma parte da faixa. Que fração do inteiro ficou sem pintar?',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Fração que ficou sem pintar',
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte outra parte desta faixa. Que fração do inteiro ficou sem pintar?',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Fração que ficou sem pintar',
      transfer: true,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'A faixa A vale 8. Pinte a metade dela e a metade da faixa B. Quantos oitavos da faixa A você pintou? Escreva como fração.',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Parte pintada da faixa A',
      transfer: false,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'A faixa A vale 8. Agora com outra divisão: pinte a metade dela e a metade da faixa B. Quantos oitavos da faixa A você pintou? Escreva como fração.',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Parte pintada da faixa A',
      transfer: true,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'A faixa inteira mede 1 metro. Pinte até a metade. Quanto mede a parte pintada, em metros?',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Comprimento pintado, em metros',
      transfer: false,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'Esta faixa também mede 1 metro, com outra divisão. Pinte até a metade. Quanto mede a parte pintada, em metros?',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Comprimento pintado, em metros',
      transfer: true,
    },
    {
      i: 150,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: 'De manhã fazia −3 °C. A temperatura subiu 8 graus. Quanto o termômetro marca agora?',
      o: [],
      hint: 'Comece no −3 e suba de 1 em 1. Para onde você vai depois do −1?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Do −3 até o 0 são 3 graus. Quantos ainda faltam dos 8?',
      fig: {
        t: 'reta',
        cap: 'O termômetro deitado, em graus',
        de: -6,
        ate: 8,
        cada: 1,
        ini: -3,
        letra: 16,
        lados: ['Esfriar 1', 'Esquentar 1'],
        para: ['para o frio', 'para o calor'],
      },
    },
    {
      i: 151,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: 'O elevador está no andar −2. Ele desce 1 andar e depois sobe 5. Em que andar ele para?',
      o: [],
      hint: 'Descer do −2 leva a um número menor. Qual vem antes do −2 na reta?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ele desce até o −3. Agora conte 5 andares para cima a partir do −3.',
      fig: {
        t: 'reta',
        cap: 'Os andares do prédio',
        de: -5,
        ate: 6,
        cada: 1,
        ini: -2,
        lados: ['Descer 1', 'Subir 1'],
        para: ['para baixo', 'para cima'],
      },
    },
    {
      i: 152,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: 'Na reta, cada inteiro está dividido em 5 partes iguais. A marca laranja está 2 partes depois do 1. Que fração é essa?',
      o: [],
      hint: 'Conte quantos quintos há do 0 até o 1. Depois continue contando.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Do 0 ao 1 são 5 quintos. Mais 2 quintos: 5/5 + 2/5 = ?',
      fig: {
        t: 'reta',
        cap: 'Cada inteiro em 5 partes',
        de: 0,
        ate: 2,
        passo: 0.2,
        cada: 1,
        marcas: [[1.4, '?']],
        vale: 'cada passo é um quinto',
      },
    },
    {
      i: 153,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: 'Uma garrafa tem 1,5 litro de suco. Cada copo leva 250 mL. Quantos copos ela enche?',
      o: [],
      hint: 'Passe tudo para a mesma medida. Quantos mL tem 1,5 litro?',
      lab: null,
      label: null,
      transfer: false,
      step: '1 litro são 1000 mL, então 1,5 litro são 1500 mL. Quantas vezes 250 cabe em 1500?',
      fig: {
        t: 'vezes',
        cap: 'Copos de 250 mL',
        cada: 250,
        tem: 1500,
        unid: ' mL',
        nome: 'Copos',
        nomeTem: 'A garrafa tem',
        max: 8,
      },
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'A barra inteira é 100%. Mude a porcentagem. Que fração do inteiro ficou marcada?',
      o: [],
      hint: null,
      lab: {
        base: 200,
        percent: 25,
        otherPercent: 60,
        otherBase: 240,
        change: 20,
        secondChange: -20,
        partA: 2,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 3,
        work: 24,
      },
      label: 'Fração do inteiro',
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'Marque outra porcentagem nesta barra. Que fração do inteiro ela mostra?',
      o: [],
      hint: null,
      lab: {
        base: 300,
        percent: 75,
        otherPercent: 40,
        otherBase: 360,
        change: 30,
        secondChange: -20,
        partA: 3,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 4,
        work: 24,
      },
      label: 'Fração do inteiro',
      transfer: true,
    },
    {
      i: 25,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 80?',
      o: [],
      hint: '25% é um quarto. Reparta 80 em 4 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '80 ÷ 4 = ?',
    },
    {
      i: 26,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 15% de 60?',
      o: [],
      hint: 'Comece por 10%, que é um décimo de 60. Depois ache 5%.',
      lab: null,
      label: null,
      transfer: false,
      step: '10% são 6, e 5% são a metade, 3. Junte os dois.',
      fig: {
        t: 'razao',
        cap: 'Ache 10% e 5% primeiro',
        nomes: ['Porcentagem', 'Valor'],
        a: 1,
        b: 0.6,
        ks: [100, 10, 5, 15],
        alvo: 15,
        unid: ['%', ''],
      },
    },
    {
      i: 27,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Um boné custa R$ 40 e está com 15% de desconto. Quanto ele custa agora, em reais?',
      o: [],
      hint: 'Ache o desconto em reais: 10% de 40 mais 5% de 40.',
      lab: null,
      label: null,
      transfer: false,
      step: '10% são 4 e 5% são 2. O desconto é de 6 reais. Quanto fica o preço?',
      fig: {
        t: 'razao',
        cap: 'O desconto em reais',
        nomes: ['Porcentagem', 'Reais'],
        a: 1,
        b: 0.4,
        ks: [100, 10, 5, 15],
        unid: ['%', ''],
      },
    },
    {
      i: 28,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'De 20 sementes, 12 nasceram. Qual é a porcentagem das que nasceram?',
      o: [],
      hint: 'Porcentagem conta de 100 em 100. Quanto vale cada semente, se 20 sementes são 100%?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada semente vale 100 ÷ 20 = 5%. E 12 sementes?',
      fig: {
        t: 'razao',
        cap: '20 sementes são 100%',
        nomes: ['Sementes', 'Porcentagem'],
        a: 1,
        b: 5,
        ks: [20, 10, 2, 12],
        alvo: 12,
        unid: ['', '%'],
      },
    },
    {
      i: 29,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 4 peças claras há 5 escuras. Se há 16 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Conte os grupos: de 4 em 4, quantas vezes você chega a 16?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 16 ÷ 4 = 4 grupos. Cada grupo tem 5 escuras: 4 × 5 = ?',
      fig: {
        t: 'razao',
        cap: 'As duas cores crescem juntas',
        nomes: ['Claras', 'Escuras'],
        a: 4,
        b: 5,
        max: 5,
        alvo: 4,
      },
    },
    {
      i: 30,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Num mapa, 2 cm valem 3 km de estrada. Quantos quilômetros valem 9 cm?',
      o: [],
      hint: 'Veja quantas vezes 2 cm cabem em 9 cm. Não dá um número inteiro.',
      lab: null,
      label: null,
      transfer: false,
      step: '8 cm são 4 vezes: 12 km. Falta 1 cm, que é a metade de 2 cm. Quantos km ele vale?',
      fig: {
        t: 'razao',
        cap: 'Do mapa para a estrada',
        nomes: ['Mapa', 'Estrada'],
        a: 2,
        b: 3,
        ks: [1, 2, 3, 4, 0.5, 4.5],
        alvo: 4.5,
        unid: [' cm', ' km'],
      },
    },
    {
      i: 31,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Com 3 torneiras iguais, um tanque enche em 8 horas. Com 6 torneiras iguais a essas, ele enche em quantas horas?',
      o: [],
      hint: 'Pense antes da conta: com mais torneiras, o tempo aumenta ou diminui?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O número de torneiras dobrou. O tempo cai pela metade: 8 ÷ 2 = ?',
      fig: {
        t: 'inversa',
        cap: 'O tanque inteiro são 24 quadradinhos',
        nomes: ['torneiras', 'horas'],
        total: 24,
        ks: [1, 2, 3, 4, 6, 8],
        ini: 2,
        alvo: 6,
        nota: 'Cada torneira enche 1 quadradinho por hora.',
      },
    },
    {
      i: 32,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Com 6 pintores, um muro fica pronto em 10 horas. Com 4 pintores no mesmo ritmo, ele fica pronto em quantas horas?',
      o: [],
      hint: 'Com menos gente, demora mais. Descubra quanto tempo um pintor levaria sozinho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Sozinho, um pintor levaria 6 × 10 = 60 horas. Reparta 60 entre 4 pintores.',
      fig: {
        t: 'inversa',
        cap: 'O muro inteiro são 60 quadradinhos',
        nomes: ['pintores', 'horas'],
        total: 60,
        ks: [2, 3, 4, 5, 6, 10],
        ini: 4,
        alvo: 4,
        nota: 'Cada pintor faz 1 quadradinho por hora.',
      },
    },
    {
      i: 142,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Na turma, 5 crianças jogam só xadrez, 4 jogam só damas e 3 jogam os dois. Quantas crianças jogam xadrez?',
      o: [],
      hint: 'O círculo do xadrez tem duas partes. Quem está em cada uma?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Quem joga os dois também joga xadrez: 5 + 3 = ?',
      fig: {
        t: 'venn',
        cap: 'Quem joga o quê',
        nomes: ['Xadrez', 'Damas'],
        val: { a: 5, ab: 3, b: 4 },
        somas: [['Xadrez', ['a', 'ab'], null]],
      },
    },
    {
      i: 143,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Na turma, 10 crianças gostam de bola, 8 gostam de corda e 3 gostam dos dois. Quantas gostam de pelo menos um dos dois?',
      o: [],
      hint: 'As 3 do meio já estão dentro das 10 e dentro das 8. Ache quem gosta só de bola.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Só bola: 10 − 3 = 7. Só corda: 8 − 3 = 5. Junte com as 3 do meio.',
      fig: {
        t: 'venn',
        cap: 'Bola e corda',
        nomes: ['Bola', 'Corda'],
        val: { ab: 3 },
        mexe: [
          ['a', 'Só bola', 0, 10],
          ['b', 'Só corda', 0, 10],
        ],
        somas: [
          ['Bola', ['a', 'ab'], 10],
          ['Corda', ['b', 'ab'], 8],
        ],
      },
    },
    {
      i: 144,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'A turma tem 20 crianças. 9 têm gato, 7 têm cachorro e 4 têm os dois. Quantas não têm nem gato nem cachorro?',
      o: [],
      hint: 'Primeiro ache quantas têm pelo menos um bicho. Cuidado com as 4 que têm os dois.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Só gato: 5. Só cachorro: 3. Com as 4 do meio, são 12. Quantas faltam para 20?',
      fig: {
        t: 'venn',
        cap: 'Gato e cachorro',
        nomes: ['Gato', 'Cachorro'],
        val: { ab: 4, fora: null },
        certo: { fora: 8 },
        mexe: [
          ['a', 'Só gato', 0, 10],
          ['b', 'Só cachorro', 0, 10],
        ],
        somas: [
          ['Gato', ['a', 'ab'], 9],
          ['Cachorro', ['b', 'ab'], 7],
        ],
      },
    },
    {
      i: 145,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'No desenho, cada número conta crianças. Quantas gostam de exatamente dois dos três esportes?',
      o: [],
      hint: 'Procure as partes que ficam dentro de dois círculos só. A do meio fica dentro dos três.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São três partes: futebol com vôlei, futebol com natação e vôlei com natação. Some as três.',
      fig: {
        t: 'venn',
        cap: 'Três esportes',
        nomes: ['Futebol', 'Vôlei', 'Natação'],
        val: { a: 6, b: 4, c: 5, ab: 3, ac: 2, bc: 1, abc: 2 },
      },
    },
    {
      i: 146,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'No desenho, cada número conta crianças. Quantas gostam de futebol?',
      o: [],
      hint: 'O círculo do futebol tem quatro partes. Ache as quatro no desenho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Some a parte só do futebol com as três que ele divide com os outros.',
      fig: {
        t: 'venn',
        cap: 'Três esportes, outra turma',
        nomes: ['Futebol', 'Vôlei', 'Natação'],
        val: { a: 4, b: 6, c: 3, ab: 2, ac: 3, bc: 1, abc: 1 },
      },
    },
    {
      i: 147,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'O desenho mostra 25 crianças. Falta escrever quantas gostam só de natação. Que número é?',
      o: [],
      hint: 'Some todos os números que aparecem no desenho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os números que aparecem somam 19. Quanto falta para 25?',
      fig: {
        t: 'venn',
        cap: 'Ao todo são 25 crianças',
        nomes: ['Futebol', 'Vôlei', 'Natação'],
        val: { a: 5, b: 6, ab: 3, ac: 2, bc: 1, abc: 2 },
        mexe: [['c', 'Só natação', 0, 12]],
        somas: [['Total', ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc'], 25]],
      },
    },
    {
      i: 148,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Um lanche tem 1 pão e 1 suco. Há 3 pães e 4 sucos, mas o pão doce não sai com suco de limão. Quantos lanches dá para montar?',
      o: [],
      hint: 'Conte primeiro todos os pares. Depois veja quais não podem.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Todos os pares são 3 × 4 = 12. Quantos deles são proibidos?',
      fig: {
        t: 'pares',
        cap: 'Pão com suco',
        lins: ['Doce', 'Sal', 'Milho'],
        cols: ['Uva', 'Caju', 'Limão', 'Maçã'],
        nota: 'Marque os lanches que podem sair.',
      },
    },
    {
      i: 149,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Com os algarismos 0, 3, 6 e 9, quantos números de dois algarismos diferentes dá para formar?',
      o: [],
      hint: 'Escolha primeiro a dezena. O 0 pode ficar nela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A dezena tem 3 opções. Para cada uma, sobram 3 algarismos para a unidade.',
      fig: {
        t: 'pares',
        cap: 'Dezena na linha, unidade na coluna',
        lins: ['3', '6', '9'],
        cols: ['0', '3', '6', '9'],
        nota: 'Marque os números que valem.',
      },
    },
    {
      i: 81,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Uma bandeira tem 3 listras. Cada listra é azul, verde ou amarela, e listras vizinhas têm cores diferentes. Quantas bandeiras existem?',
      o: [],
      hint: 'A 1ª listra tem 3 cores para escolher. E a 2ª, que é vizinha dela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 2ª tem 2 opções. A 3ª só precisa ser diferente da 2ª: mais 2 opções.',
      fig: {
        t: 'listras',
        cap: 'Monte bandeiras diferentes',
        n: 3,
        cores: ['azul', 'verde', 'amarela'],
      },
    },
    {
      i: 82,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Um cadeado tem 2 rodas, com números de 0 a 5. Quantas senhas têm soma 5?',
      o: [],
      hint: 'Se a 1ª roda marca 0, a 2ª precisa marcar 5. Continue com a 1ª em 1.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Vá em ordem: 0 e 5, 1 e 4, 2 e 3... Pare quando a 1ª roda chegar a 5.',
      fig: {
        t: 'pares',
        cap: 'Soma das duas rodas',
        lins: ['0', '1', '2', '3', '4', '5'],
        cols: ['0', '1', '2', '3', '4', '5'],
        soma: true,
        nota: 'Marque as somas iguais a 5.',
      },
    },
    {
      i: 83,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Uma senha de dois algarismos fica entre 60 e 80. Ela é par, e a soma dos algarismos é 9. Qual é a senha?',
      o: [],
      hint: 'Use uma pista de cada vez. Comece pelos números com soma 9.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Entre 60 e 80, têm soma 9 o 63 e o 72. Qual deles é par?',
      fig: {
        t: 'quadro',
        cap: 'Risque com as pistas',
        de: 61,
        ate: 79,
        cols: 7,
        nota: 'Marque os que ainda servem.',
      },
    },
    {
      i: 84,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Um código tem 3 rodas, cada uma de 0 a 3. Quantos códigos têm soma 3?',
      o: [],
      hint: 'Guarde 3 pontos nas 3 rodas. Comece com os 3 pontos numa roda só.',
      lab: null,
      label: null,
      transfer: false,
      step: '3, 0 e 0 dá 3 códigos. 2, 1 e 0 dá 6 códigos. Falta algum jeito?',
      fig: {
        t: 'gavetas',
        cap: 'Reparta 3 pontos nas rodas',
        pecas: 3,
        caixas: 3,
        nomes: ['1ª roda', '2ª roda', '3ª roda'],
        nota: 'Cada jeito de repartir é um código.',
      },
    },
    {
      i: 122,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 4 centenas, 15 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: '15 dezenas não cabem numa casa só. Troque 10 dezenas por 1 centena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ficam 5 centenas, 5 dezenas e 2 unidades. Escreva o número.',
      fig: {
        t: 'casas',
        cap: 'Troque quando passar de 9',
        tem: [4, 15, 2],
        nomes: ['centenas', 'dezenas', 'unidades'],
        um: ['centena', 'dezena'],
      },
    },
    {
      i: 123,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 3 inteiros, 14 décimos e 5 centésimos. Qual é ele?',
      o: [],
      hint: '10 décimos formam 1 inteiro. O que acontece com 14 décimos?',
      lab: null,
      label: null,
      transfer: false,
      step: '14 décimos são 1 inteiro e 4 décimos. Ficam 4 inteiros, 4 décimos e 5 centésimos.',
      fig: {
        t: 'casas',
        cap: 'Troque quando passar de 9',
        tem: [3, 14, 5],
        nomes: ['inteiros', 'décimos', 'centésimos'],
        um: ['inteiro', 'décimo'],
      },
    },
    {
      i: 124,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Arredonde 4738 para a centena mais próxima. Que número dá?',
      o: [],
      hint: 'As centenas vizinhas são 4700 e 4800. De qual delas o 4738 está mais perto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Até o 4700 são 38. Até o 4800 são 62. Qual distância é menor?',
      fig: {
        t: 'reta',
        cap: 'Entre 4700 e 4800',
        de: 4700,
        ate: 4800,
        passo: 10,
        cada: 50,
        marcas: [[4738, '4738']],
        vale: 'cada passo vale 10',
      },
    },
    {
      i: 125,
      j: 0,
      kind: 'choice',
      t: 'comparar',
      q: 'Qual é o maior número: 0,8 ou 0,75?',
      o: ['0,8', '0,75', 'São iguais'],
      hint: 'Deixe os dois com o mesmo número de casas depois da vírgula.',
      lab: null,
      label: null,
      transfer: false,
      step: '0,8 é igual a 0,80. Compare 80 centésimos com 75 centésimos.',
      fig: {
        t: 'reta',
        cap: 'Leve a bolinha até cada número',
        de: 0.7,
        ate: 0.9,
        passo: 0.01,
        cada: 0.05,
        vale: 'cada passo vale 0,01',
      },
    },
    {
      i: 158,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Com os cartões 0, 4, 5 e 7, sem repetir, qual é o maior número ímpar de quatro algarismos?',
      o: [],
      hint: 'Para ser grande, comece com o 7. Quem precisa ficar no fim para o número ser ímpar?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 7 vai na frente e o 5 vai no fim. No meio, ponha o maior primeiro.',
      fig: { t: 'cartas', cap: 'Monte o número', cartas: [0, 4, 5, 7] },
    },
    {
      i: 159,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Com os cartões 0, 4, 5 e 7, sem repetir, qual é o menor número par de quatro algarismos?',
      o: [],
      hint: 'O número não pode começar com 0. Qual é o menor cartão que pode ir na frente?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com o 4 na frente, só o 0 no fim deixa o número par. Ponha o 5 e o 7 no meio.',
      fig: { t: 'cartas', cap: 'Monte o número', cartas: [0, 4, 5, 7] },
    },
    {
      i: 160,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Os romanos escreviam números com letras: C vale 100, X vale 10, V vale 5 e I vale 1. Que número é CXXVII?',
      o: [],
      hint: 'Troque cada letra pelo valor dela e some.',
      lab: null,
      label: null,
      transfer: false,
      step: '100 + 10 + 10 + 5 + 1 + 1 = ?',
      fig: {
        t: 'cartoes',
        cap: 'Toque nas letras para ver o valor',
        itens: [
          ['C', 100],
          ['X', 10],
          ['X', 10],
          ['V', 5],
          ['I', 1],
          ['I', 1],
        ],
      },
    },
    {
      i: 161,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos diferentes com soma 10?',
      o: [],
      hint: 'Comece pela centena. Qual é o maior algarismo que cabe ali?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 9 na centena, falta somar 1. Onde fica o 1 para o número ser maior?',
      fig: {
        t: 'gavetas',
        cap: 'Reparta 10 pontos nas casas',
        pecas: 10,
        caixas: 3,
        cabe: [9, 9, 9],
        nomes: ['Centena', 'Dezena', 'Unidade'],
        nota: 'O número que você montou se lê da esquerda para a direita.',
      },
    },
    {
      i: 98,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Debinha comprou um livro de R$ 12,47 e um jogo de R$ 23,58. Quanto ela gastou, em reais?',
      o: [],
      hint: 'Arme a conta com vírgula embaixo de vírgula. Comece pelos centésimos: 7 + 8.',
      lab: null,
      label: null,
      transfer: false,
      step: '7 + 8 = 15: fica 5 e vai 1. Nos décimos: 4 + 5 + 1 = 10. Continue.',
      fig: {
        t: 'soma',
        cap: 'Toque numa coluna para conferir',
        a: 1247,
        b: 2358,
        nomes: ['Dezena', 'Unidade', 'Décimo', 'Centésimo'],
        virg: 2,
      },
    },
    {
      i: 99,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Dedé comprou um suco de R$ 8,40 e um pão de R$ 4,75. Ele pagou com R$ 20. Qual é o troco, em reais?',
      o: [],
      hint: 'Some a compra primeiro: 8,40 + 4,75.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A compra deu R$ 13,15. Quanto falta de 13,15 até 20?',
      fig: {
        t: 'troco',
        cap: 'Do total da compra até R$ 20',
        itens: [
          ['Suco', 8.4],
          ['Pão', 4.75],
        ],
        de: 13.15,
        ate: 20,
        pecas: [5, 2, 1, 0.5, 0.25, 0.1, 0.05],
      },
    },
    {
      i: 100,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Cada lanche custa R$ 7,50. Com R$ 50, quantos lanches dá para comprar?',
      o: [],
      hint: 'Dois lanches custam R$ 15. Vá somando de 15 em 15.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 lanches custam R$ 30. Quantos ainda cabem sem passar de 50?',
      fig: {
        t: 'vezes',
        cap: 'Quantos cabem em R$ 50?',
        cada: 7.5,
        tem: 50,
        din: true,
        nome: 'Lanches',
        max: 8,
      },
    },
    {
      i: 101,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Um pacote de 5 figurinhas custa R$ 4, e um de 12 custa R$ 9. Qual é o menor preço para levar exatamente 29 figurinhas, em reais?',
      o: [],
      hint: 'Teste quantos pacotes de 12 cabem em 29. Depois complete com os de 5.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 pacotes de 12 são 24 figurinhas. Faltam 5, ou seja, 1 pacote pequeno.',
      fig: {
        t: 'pacotes',
        cap: 'Junte pacotes até dar 29',
        tipos: [
          ['Pacote de 5', 5, 4],
          ['Pacote de 12', 12, 9],
        ],
        unid: 'figurinhas',
        pede: 29,
        max: 6,
      },
    },
    {
      i: 102,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 24 × 15 separando o 15 em 10 + 5.',
      o: [],
      hint: 'Faça 24 × 10 e 24 × 5. Depois junte.',
      lab: null,
      label: null,
      transfer: false,
      step: '24 × 10 = 240 e 24 × 5 = 120. Junte os dois.',
    },
    {
      i: 103,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Um colar segue a ordem azul, verde, verde, amarela, e recomeça. Quantas contas verdes há entre as 30 primeiras?',
      o: [],
      hint: 'Cada grupo tem 4 contas. Quantos grupos inteiros cabem em 30?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 7 grupos, com 2 verdes em cada, e sobram 2 contas. De que cor elas são?',
      fig: {
        t: 'colar',
        cap: 'O colar que se repete',
        cores: ['azul', 'verde', 'verde', 'amarela'],
        max: 12,
      },
    },
    {
      i: 104,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Quantos números de 1 a 50 deixam resto 1 quando divididos por 6?',
      o: [],
      hint: 'O 7 deixa resto 1. Qual é o próximo? Eles aparecem de quanto em quanto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 1, 7, 13, 19... de 6 em 6. Vá até passar de 50.',
      fig: {
        t: 'quadro',
        cap: 'Os números de 1 a 50',
        de: 1,
        ate: 50,
        cols: 10,
        nota: 'Marque os que deixam resto 1.',
      },
    },
    {
      i: 105,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Qual é o maior algarismo que pode ficar no lugar do □ para 4□2 ser divisível por 3?',
      o: [],
      hint: 'Um número é divisível por 3 quando a soma dos algarismos dele também é.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 2 = 6. Que algarismos, somados a 6, dão um número da tabuada do 3?',
      fig: { t: 'algarismo', cap: 'Teste um algarismo', molde: '4□2', div: [3] },
    },
    {
      i: 106,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1085 dividido por 7?',
      o: [],
      hint: 'Quantos grupos de 7 cabem em 1085? Comece com 100 grupos, que são 700.',
      lab: null,
      label: null,
      transfer: false,
      step: '150 grupos de 7 são 1050. Sobram 35. Quantos 7 ainda cabem em 35?',
    },
    {
      i: 107,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Que algarismo no lugar do □ deixa 5□1 divisível por 9?',
      o: [],
      hint: 'Para ser divisível por 9, a soma dos algarismos também precisa ser.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 + 1 = 6. Quanto falta para 9?',
      fig: { t: 'algarismo', cap: 'Teste um algarismo', molde: '5□1', div: [9] },
    },
    {
      i: 108,
      j: 0,
      kind: 'choice',
      t: 'divisivel',
      q: 'O número 2□4 é divisível por 3, mas não por 9. Que algarismos podem ficar no □?',
      o: ['0, 3, 6 e 9', '3', '0, 6 e 9', '6 e 9'],
      hint: 'Ache primeiro os que servem para o 3. Depois tire o que serve para o 9.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Para o 3 servem 0, 3, 6 e 9. Com qual deles a soma dá 9?',
      fig: { t: 'algarismo', cap: 'Teste um algarismo', molde: '2□4', div: [3, 9] },
    },
    {
      i: 109,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Uma sequência repete sempre 2, 1, 5. Qual é a soma dos 20 primeiros números?',
      o: [],
      hint: 'Some um grupo: 2 + 1 + 5. Depois veja quantos grupos cabem em 20.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 grupos de soma 8, ou 18 números. Faltam os 2 seguintes.',
      fig: {
        t: 'sequencia',
        cap: 'O grupo que se repete',
        itens: [2, 1, 5, 2, 1, 5, 2, 1, 5, 2, 1, 5],
        pede: 99,
        nota: 'Um grupo tem 3 números: 2, 1 e 5.',
      },
    },
    {
      i: 45,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 21 por 5, qual é o resto?',
      o: [],
      hint: 'Forme grupos de 5 até não dar mais. Quantas sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 4 = 20. De 20 até 21 faltam quantos?',
    },
    {
      i: 46,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 38 por 7, qual é o resto?',
      o: [],
      hint: 'Tire grupos de 7 até não dar mais. Quanto sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 7 = 35. Quanto falta de 35 até 38?',
      fig: { t: 'grupos', a: 38, b: 7 },
    },
    {
      i: 47,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 50 por 8, qual é o resto?',
      o: [],
      hint: 'Tire grupos de 8 até não dar mais. Quanto sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 8 = 48. Quanto falta de 48 até 50?',
      fig: { t: 'grupos', a: 50, b: 8 },
    },
    {
      i: 48,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 95 por 12, qual é o resto?',
      o: [],
      hint: 'Tire grupos de 12 até não dar mais. O resto pode ser maior que 9.',
      lab: null,
      label: null,
      transfer: false,
      step: '7 × 12 = 84. Quanto falta de 84 até 95?',
      fig: { t: 'grupos', a: 95, b: 12 },
    },
    {
      i: 53,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o primeiro número maior que 40 que deixa resto 5 na divisão por 6?',
      o: [],
      hint: 'Procure um número da tabuada do 6 perto de 40. Depois some 5.',
      lab: null,
      label: null,
      transfer: false,
      step: '36 está na tabuada do 6. Quanto é 36 + 5?',
      fig: {
        t: 'quadro',
        cap: 'De 6 em 6 em cada linha',
        de: 37,
        ate: 60,
        cols: 6,
        nota: 'Na última coluna, a divisão por 6 não deixa resto.',
      },
    },
    {
      i: 54,
      j: 0,
      kind: 'choice',
      t: 'vira',
      q: 'Há 9 cartas com a estrela para cima. Em cada jogada, você vira 2 cartas quaisquer. Depois de 3 jogadas, quantas estrelas podem estar para cima?',
      o: ['4', '5', '6', '8'],
      hint: 'Faça uma jogada no desenho. O que acontece com o número de estrelas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada jogada tira 2, põe 2 ou não muda. Saindo do 9, o número é sempre ímpar.',
      fig: { t: 'vira', cap: 'Vire duas cartas de cada vez', n: 9 },
    },
    {
      i: 55,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Um tabuleiro de 4 por 4, pintado como o de xadrez, perdeu 3 casas claras. Cada dominó cobre 2 casas vizinhas. Quantos dominós cabem, no máximo?',
      o: [],
      hint: 'Todo dominó cobre uma casa clara e uma escura. Quantas casas claras ficaram?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Eram 8 claras e saíram 3. Cada dominó gasta uma clara: 8 − 3 = ?',
      fig: { t: 'tabuleiro', cap: 'Ponha os dominós', lados: [4, 4], fora: [0, 7, 13] },
    },
    {
      i: 56,
      j: 0,
      kind: 'choice',
      t: 'corte',
      q: 'Dedé tem 1 pedaço de fita. A cada vez, ele corta um pedaço em 3. Depois de alguns cortes, quantos pedaços ele pode ter?',
      o: ['8', '15', '20', '10'],
      hint: 'Faça um corte: de 1 pedaço vão para 3. E depois do segundo corte?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A conta aumenta de 2 em 2: 1, 3, 5, 7... São sempre números ímpares.',
      fig: {
        t: 'sequencia',
        cap: 'Pedaços depois de cada corte',
        de: 1,
        mais: 2,
        pede: 99,
        itens: [1, 3, 5, 7, 9],
      },
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Forme pares até não dar mais. A quantidade de peças é par ou ímpar?',
      o: [],
      hint: null,
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'A quantidade é',
      transfer: false,
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Agora a quantidade mudou. Forme pares até não dar mais. A quantidade de peças é par ou ímpar?',
      o: [],
      hint: null,
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'A quantidade é',
      transfer: true,
    },
    {
      i: 92,
      j: 0,
      kind: 'justification',
      t: 'invariante',
      q: 'Tirar duas peças de uma coleção muda se a quantidade é par ou ímpar? Conte por quê.',
      o: [],
      e: 'Não muda. 7 é ímpar e 7 − 2 = 5 também é ímpar. 8 é par e 8 − 2 = 6 também é par. Sai um par inteiro, então a peça que sobrava continua sobrando.',
      hint: 'Escolha uma quantidade ímpar, como 7. Tire duas peças e veja se ficou par ou ímpar.',
      lab: null,
      label: null,
      transfer: false,
      step: '7 − 2 = 5. Agora teste com uma quantidade par, como 8.',
      rubric: [
        'Testei com uma quantidade par e com uma ímpar.',
        'Contei por que tirar duas peças não muda.',
      ],
      ask: {
        q: 'Havia 11 peças. Saíram 2. A quantidade que ficou é par ou ímpar?',
        o: ['Par', 'Ímpar'],
        a: 'Ímpar',
        r: { Par: '11 − 2 = 9. Forme pares com 9 peças: sobra uma?' },
        e: '11 − 2 = 9, que é ímpar como o 11.',
        h: 'Faça 11 − 2. Depois forme pares com o que ficou.',
      },
    },
    {
      i: 49,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 24 e 36?',
      o: [],
      hint: 'Liste os números que dividem 24 sem sobra. Quais deles também dividem 36?',
      lab: null,
      label: null,
      transfer: false,
      step: '1, 2, 3, 4, 6, 8, 12, 24 dividem 24. Teste cada um em 36, começando pelo maior.',
    },
    {
      i: 50,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: '30 alunos vão formar grupos iguais, sem sobrar ninguém. Cada grupo terá de 2 a 10 alunos. Quantos tamanhos de grupo dão certo?',
      o: [],
      hint: 'Teste cada tamanho, de 2 a 10. Quais dividem 30 sem sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 2, 3 e 5 dá certo. Continue testando até o 10.',
      fig: { t: 'divide', cap: 'Sobra alguém?', nome: 'Grupos de', as: [30], min: 2, max: 10 },
    },
    {
      i: 51,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Duas fitas, uma de 36 cm e outra de 54 cm, serão cortadas em pedaços iguais, sem sobra. Quantos centímetros tem o maior pedaço possível?',
      o: [],
      hint: 'O tamanho do pedaço precisa dividir 36 e 54 sem sobra. Procure o maior.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 9 serve nos dois: 36 ÷ 9 = 4 e 54 ÷ 9 = 6. Existe um maior?',
      fig: {
        t: 'divide',
        cap: 'O mesmo pedaço nas duas fitas',
        nome: 'Pedaço de',
        as: [36, 54],
        max: 36,
      },
    },
    {
      i: 52,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Número primo tem só dois divisores: o 1 e ele mesmo. Quantos números primos há entre 20 e 30?',
      o: [],
      hint: 'Os pares não servem: o 2 divide todos. Teste os ímpares.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Sobram 21, 23, 25, 27 e 29. Quais deles dão para dividir por 3 ou por 5?',
      fig: {
        t: 'quadro',
        cap: 'Os números de 20 a 30',
        de: 20,
        ate: 30,
        cols: 6,
        nota: 'Marque os que têm outros divisores. O que sobrar é primo.',
      },
    },
    {
      i: 57,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'O 84 tem vários divisores. Qual é o maior deles que também é número primo?',
      o: [],
      hint: 'Número primo tem só dois divisores: o 1 e ele mesmo. Divida o 84 por 2 enquanto der.',
      lab: null,
      label: null,
      transfer: false,
      step: '84 ÷ 2 ÷ 2 = 21. Quais números primos dividem o 21?',
      fig: { t: 'divide', cap: 'Quem divide o 84?', as: [84], min: 2, max: 42 },
    },
    {
      i: 58,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você guarda 17 peças em 5 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?',
      o: [],
      hint: 'Espalhe o mais igual que der. Quantas peças cada caixa recebe antes de sobrar?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 3 em cada uma, foram 15 peças. Sobram 2 para guardar.',
      fig: { t: 'gavetas', pecas: 17, caixas: 5 },
    },
    {
      i: 59,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'São 4 caixas. Quantas peças, no mínimo, garantem que alguma caixa fique com 3 peças?',
      o: [],
      hint: 'Tente adiar: guarde o máximo sem nenhuma caixa chegar a 3.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 2 em cada caixa vão 8 peças, e nenhuma tem 3. E a próxima peça?',
      fig: {
        t: 'gavetas',
        cap: 'Adie o mais que der',
        caixas: 4,
        cabe: [2, 2, 2, 2],
        nota: 'Aqui nenhuma caixa pode chegar a 3.',
      },
    },
    {
      i: 60,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Uma gaveta tem 6 meias azuis e 8 pretas. No escuro, quantas meias é preciso tirar para garantir 2 azuis?',
      o: [],
      hint: 'Pense no maior azar: saem as pretas primeiro. Quantas são?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No azar, saem as 8 pretas e 1 azul. São 9 meias. E a próxima?',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Meias tiradas',
        caixas: 2,
        nomes: ['Azuis', 'Pretas'],
        cabe: [1, 8],
        nota: 'Tire o máximo sem ter 2 azuis.',
      },
    },
    {
      i: 134,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'Uma sequência começa em 5 e aumenta sempre de 4 em 4. Qual é o 10º número dela?',
      o: [],
      hint: 'O 5 já é o 1º número. Quantos aumentos faltam até o 10º?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 9 aumentos de 4: 9 × 4 = 36. Junte o 5 do começo.',
      fig: { t: 'sequencia', cap: 'De 4 em 4', de: 5, mais: 4, pede: 10 },
    },
    {
      i: 135,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência é 5, 12, 19, 26, e continua de 7 em 7. Em que posição está o 40?',
      o: [],
      hint: 'Veja quanto o 40 está acima do 5. Quantos aumentos de 7 são?',
      lab: null,
      label: null,
      transfer: false,
      step: '40 − 5 = 35, e 35 ÷ 7 = 5 aumentos. O 5 está na posição 1.',
      fig: { t: 'sequencia', cap: 'De 7 em 7', de: 5, mais: 7, pede: 6 },
    },
    {
      i: 136,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'Uma luz azul pisca a cada 4 segundos, e uma verde, a cada 6 segundos. Elas piscaram juntas agora. Daqui a quantos segundos piscam juntas de novo?',
      o: [],
      hint: 'Conte de 4 em 4 para a azul e de 6 em 6 para a verde.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A verde pisca em 6, 12, 18. Qual é o primeiro número que aparece nas duas listas?',
      fig: {
        t: 'piscas',
        cap: 'Quando cada luz pisca',
        ks: [4, 6],
        nomes: ['Azul', 'Verde'],
        unid: 'Segundo',
        max: 24,
      },
    },
    {
      i: 137,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'Um sinal toca a cada 6 minutos, e outro, a cada 9 minutos. Os dois tocaram juntos agora. Quantas vezes tocam juntos nos próximos 60 minutos?',
      o: [],
      hint: 'Ache primeiro em que minuto eles tocam juntos de novo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Eles tocam juntos no minuto 18. Depois, de 18 em 18. Até onde dá, sem passar de 60?',
      fig: {
        t: 'piscas',
        cap: 'Quando cada sinal toca',
        ks: [6, 9],
        nomes: ['1º sinal', '2º sinal'],
        unid: 'Minuto',
        max: 60,
      },
    },
    {
      i: 154,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 30 dias?',
      o: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantos dias sobram depois das semanas inteiras?',
      lab: null,
      label: null,
      transfer: false,
      step: '30 = 7 × 4 + 2. Conte 2 dias a partir de hoje.',
    },
    {
      i: 155,
      j: 0,
      kind: 'numeric',
      t: 'dias',
      q: 'Uma viagem vai de 25 de junho a 6 de julho, contando o primeiro e o último dia. Quantos dias ela dura?',
      o: [],
      hint: 'Junho tem 30 dias. Conte quantos dias da viagem caem em junho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'De 25 a 30 de junho são 6 dias. Em julho são mais 6.',
      fig: {
        t: 'quadro',
        cap: 'Os dias, na ordem',
        de: 1,
        ate: 14,
        cols: 7,
        rot: [
          '24/6',
          '25/6',
          '26/6',
          '27/6',
          '28/6',
          '29/6',
          '30/6',
          '1/7',
          '2/7',
          '3/7',
          '4/7',
          '5/7',
          '6/7',
          '7/7',
        ],
        nota: 'Marque os dias da viagem e conte.',
      },
    },
    {
      i: 156,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é quinta-feira. Que dia da semana foi há 20 dias?',
      o: ['Quarta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantas semanas inteiras cabem em 20 dias?',
      lab: null,
      label: null,
      transfer: false,
      step: '20 são 2 semanas e 6 dias. Volte 6 dias a partir da quinta.',
      fig: { t: 'semana', cap: 'Ande pelos dias', hoje: 4, pede: -20, max: 27 },
    },
    {
      i: 157,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é terça-feira. Que dia da semana será daqui a 60 dias?',
      o: ['Terça-feira', 'Quarta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'Tire as semanas inteiras de 60 dias. Quantos dias sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 semanas são 56 dias. Sobram 4: ande 4 dias a partir da terça.',
      fig: { t: 'semana', cap: 'Ande pelos dias', hoje: 2, pede: 60, max: 63 },
    },
    {
      i: 65,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hint: '2 elevado a 5 é o 2 multiplicado por ele mesmo, com 5 fatores.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 2 × 2 × 2 = 16. Falta multiplicar por mais um 2.',
      fig: { t: 'sequencia', cap: 'Dobre a cada passo', de: 2, vezes: 2, pede: 5 },
    },
    {
      i: 66,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 3³, que se lê 3 ao cubo?',
      o: [],
      hint: '3³ é 3 × 3 × 3. Faça a primeira multiplicação.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 × 3 = 9. Agora 9 × 3 = ?',
      fig: { t: 'sequencia', cap: 'Multiplique por 3 a cada passo', de: 3, vezes: 3, pede: 3 },
    },
    {
      i: 67,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Qual é o último algarismo de 2 elevado a 10?',
      o: [],
      hint: 'Olhe só o último algarismo de cada potência: 2, 4, 8, 16, 32... Ele se repete?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os finais repetem 2, 4, 8, 6. O 9º é 2 de novo. E o 10º?',
      fig: { t: 'sequencia', cap: 'Dobre e olhe o final', de: 2, vezes: 2, pede: 10 },
    },
    {
      i: 68,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Uma árvore tem 2 galhos. Cada galho tem 5 ramos, e cada ramo tem 5 folhas. Quantas folhas há?',
      o: [],
      hint: 'Conte os ramos primeiro. Depois as folhas de cada ramo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 2 × 5 = 10 ramos. Cada um tem 5 folhas.',
      fig: { t: 'sequencia', cap: 'Galhos, ramos e folhas', de: 2, vezes: 5, pede: 3 },
    },
    {
      i: 4,
      j: 0,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 4 e aumenta sempre 3. Qual é o quinto termo?',
      o: ['16', '19', '15'],
      hint: 'O primeiro número é 4. Do primeiro ao quinto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 aumentos de 3: 4 + 4 × 3 = ?',
    },
    {
      i: 4,
      j: 1,
      kind: 'choice',
      t: '4',
      q: 'Uma mesa tem 4 cadeiras. Duas mesas juntas têm 6, e três têm 8. Quantas cadeiras têm 10 mesas juntas em fila?',
      o: ['40', '22', '24'],
      hint: 'A cada mesa nova, quantas cadeiras a mais aparecem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada mesa põe 2 cadeiras, e as pontas da fila têm mais 2: 10 × 2 + 2 = ?',
      fig: { t: 'sequencia', cap: 'Cadeiras em 1, 2, 3 mesas...', de: 4, mais: 2, pede: 10 },
    },
    {
      i: 4,
      j: 2,
      kind: 'choice',
      t: '4',
      q: 'A sequência repete azul, verde, amarelo. Qual cor ocupa a posição 8, começando em 1?',
      o: ['Verde', 'Amarelo', 'Azul'],
      hint: 'As cores se repetem de 3 em 3. Separe as 8 posições em grupos de 3.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Dois grupos completos usam 6 posições. Conte da 7 até a 8: azul, ...',
    },
    {
      i: 4,
      j: 3,
      kind: 'choice',
      t: '4',
      q: 'Com palitos, uma fila de quadrados compartilha lados: 1 quadrado usa 4; cada novo acrescenta 3. Quantos palitos usam 5 quadrados?',
      o: ['20', '15', '16'],
      hint: 'O primeiro quadrado usa 4 palitos. Cada quadrado novo usa um lado do vizinho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O primeiro usa 4. Os outros 4 quadrados usam 3 cada: 4 + 4 × 3 = ?',
    },
    {
      i: 4,
      j: 4,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 2 e dobra a cada passo. Qual é o quarto termo?',
      o: ['16', '8', '32'],
      hint: 'Escreva os números um por um, sempre dobrando. O primeiro é 2.',
      lab: null,
      label: null,
      transfer: false,
      step: '2, 4, 8, ... Dobre mais uma vez.',
    },
    {
      i: 4,
      j: 5,
      kind: 'choice',
      t: '4',
      q: 'A 1ª figura tem 5 bolinhas, a 2ª tem 8 e a 3ª tem 11. Seguindo o padrão, qual figura tem 35 bolinhas?',
      o: ['10ª', '12ª', '11ª'],
      hint: 'De uma figura para a outra entram 3 bolinhas. Quantos aumentos levam de 5 até 35?',
      lab: null,
      label: null,
      transfer: false,
      step: '35 − 5 = 30, e 30 ÷ 3 = 10 aumentos. A 1ª figura ainda não tem aumento.',
      fig: { t: 'sequencia', cap: 'Bolinhas em cada figura', de: 5, mais: 3, pede: 11 },
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'A sequência começa em 2 e soma 2 a cada posição. Escolha outra posição. Que número fica nela?',
      o: [],
      hint: null,
      lab: {
        rule: 'linear',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Número dessa posição',
      transfer: false,
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'Agora a sequência começa em 3 e soma 3. Escolha outra posição. Que número fica nela?',
      o: [],
      hint: null,
      lab: {
        rule: 'linear',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Número dessa posição',
      transfer: true,
    },
    {
      i: 126,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '7 + □ = 19. Qual é o número escondido?',
      o: [],
      hint: 'Os dois lados pesam igual. Quanto falta de 7 até 19?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Tire 7 dos dois lados: 19 − 7 = ?',
      fig: { t: 'balanca', m: 1, z: 7, alvo: 19, esq: '7 + □', max: 20 },
    },
    {
      i: 127,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '2 × □ = 14. Qual é o número escondido?',
      o: [],
      hint: 'São dois pesos iguais de um lado e 14 do outro. Quanto pesa cada um?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Divida os dois lados por 2: 14 ÷ 2 = ?',
      fig: { t: 'balanca', m: 2, alvo: 14, esq: '2 × □' },
    },
    {
      i: 128,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '2 × □ + 3 = 21. Qual é o número escondido?',
      o: [],
      hint: 'Desfaça de trás para a frente. O que foi feito por último: vezes 2 ou mais 3?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Tire o 3: 21 − 3 = 18. Agora divida por 2.',
      fig: { t: 'balanca', m: 2, z: 3, alvo: 21, esq: '2 × □ + 3' },
    },
    {
      i: 129,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '3 × □ − 4 = 20. Qual é o número escondido?',
      o: [],
      hint: 'O 4 foi tirado no fim. Como você desfaz isso?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Some 4 dos dois lados: 20 + 4 = 24. Agora divida por 3.',
      fig: { t: 'balanca', m: 3, z: -4, alvo: 20, esq: '3 × □ − 4' },
    },
    {
      i: 61,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x + 4 = 19.',
      o: [],
      hint: '3x quer dizer 3 vezes x. Tire o 4 dos dois lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '19 − 4 = 15. Três vezes x dá 15. Quanto vale x?',
    },
    {
      i: 62,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Alugar uma bicicleta custa R$ 5 fixos mais R$ 3 por hora. Júlio pagou R$ 26. Por quantas horas ele alugou?',
      o: [],
      hint: 'Tire primeiro o valor fixo, que não depende das horas.',
      lab: null,
      label: null,
      transfer: false,
      step: '26 − 5 = 21 reais de horas. Cada hora custa 3.',
      fig: {
        t: 'balanca',
        cap: 'Teste as horas',
        m: 3,
        z: 5,
        alvo: 26,
        esq: 'Preço',
        dir: '26',
        nome: 'Horas',
        max: 12,
      },
    },
    {
      i: 63,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Dedé tem o triplo das figurinhas de Debinha. Juntos, eles têm 40. Quantas figurinhas Debinha tem?',
      o: [],
      hint: 'Desenhe Debinha com 1 parte. Dedé tem quantas partes iguais a essa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ao todo são 1 + 3 = 4 partes, que valem 40. Quanto vale uma?',
      fig: { t: 'faixa', cap: '1 parte de Debinha e 3 de Dedé', todo: 40, n: 4, max: 20 },
    },
    {
      i: 64,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Duas bolas e um cubo pesam 13 g. Uma bola pesa 2 g a mais que o cubo. Quantos gramas pesa uma bola?',
      o: [],
      hint: 'Troque cada bola por um cubo e mais 2 g. Quantos cubos ficam no prato?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ficam 3 cubos e 4 g, que pesam 13 g. Ache o cubo e depois a bola.',
      fig: {
        t: 'balanca',
        cap: '3 cubos e 4 g no lugar das bolas',
        m: 3,
        z: 4,
        alvo: 13,
        esq: '3 cubos + 4 g',
        dir: '13 g',
        nome: 'Cubo',
        max: 10,
      },
    },
    {
      i: 114,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 15. Na primeira linha já estão 8 e 1. Que número falta?',
      o: [],
      hint: 'Some 8 e 1, que já estão na linha. Quanto falta para chegar a 15?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 + 1 = 9. Agora 15 − 9 = ?',
    },
    {
      i: 115,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 18. Que número vai na estrela?',
      o: [],
      hint: 'Procure uma linha, coluna ou diagonal com a estrela e só mais dois números.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A diagonal tem 9, 6 e a estrela: 9 + 6 = 15. Quanto falta para 18?',
      fig: {
        t: 'magico',
        cap: 'Cada fila de três soma 18',
        casas: [9, null, null, null, 6, null, null, null, null],
        estrela: 8,
        max: 18,
      },
    },
    {
      i: 116,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 21. Que número vai na estrela?',
      o: [],
      hint: 'A estrela está numa coluna com uma casa vazia. Ache essa casa antes.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A linha de cima tem 10 e 3: o canto é 21 − 13 = 8. Agora a coluna: 8 + 9 + estrela.',
      fig: {
        t: 'magico',
        cap: 'Cada fila de três soma 21',
        casas: [10, 3, null, null, null, 9, null, null, null],
        estrela: 8,
        max: 21,
      },
    },
    {
      i: 117,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal tem a mesma soma. Que número vai na estrela?',
      o: [],
      hint: 'Ninguém disse qual é a soma. Que linha já está completa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A linha de cima soma 11 + 4 + 9 = 24. Na 1ª coluna, 11 + 7 = 18. Quanto falta?',
      fig: {
        t: 'magico',
        cap: 'Todas as filas têm a mesma soma',
        casas: [11, 4, 9, null, null, null, 7, null, null],
        estrela: 3,
        max: 24,
      },
    },
    {
      i: 118,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 5. Qual saída produz a entrada 4?',
      o: [],
      hint: 'Faça na ordem da máquina: primeiro dobre, depois some.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 4 = 8. Agora some 5.',
    },
    {
      i: 119,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 6. Saiu 20. Que número entrou?',
      o: [],
      hint: 'Volte pelo caminho. A última conta foi somar 6. Como desfazer?',
      lab: null,
      label: null,
      transfer: false,
      step: '20 − 6 = 14. Antes disso, a máquina dobrou. Qual é a metade de 14?',
      fig: { t: 'maquina', ops: ['*2', '+6'], sai: 20, max: 15 },
    },
    {
      i: 120,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'No fluxograma, número par é dividido por 2, e número ímpar ganha 3. Entrou 9. Que número sai?',
      o: [],
      hint: 'Leia a pergunta do losango: 9 é par?',
      lab: null,
      label: null,
      transfer: false,
      step: '9 é ímpar. Siga o caminho do não: 9 + 3 = ?',
      fig: {
        t: 'fluxo',
        cap: 'Siga as setas',
        pergunta: 'É par?',
        testa: 'par',
        sim: '/2',
        nao: '+3',
        entra: 9,
      },
    },
    {
      i: 121,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'No fluxograma, número par é dividido por 2, e número ímpar ganha 3. O número passa duas vezes. Entrou 14. Que número sai?',
      o: [],
      hint: 'Faça a primeira volta: 14 é par?',
      lab: null,
      label: null,
      transfer: false,
      step: '14 ÷ 2 = 7. Agora o 7 entra na segunda volta. Ele é par?',
      fig: {
        t: 'fluxo',
        cap: 'O número passa duas vezes',
        pergunta: 'É par?',
        testa: 'par',
        sim: '/2',
        nao: '+3',
        entra: 14,
        voltas: 2,
      },
    },
    {
      i: 130,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Na fila, Debinha é a 4ª pessoa contando da esquerda e a 5ª contando da direita. Quantas pessoas há na fila?',
      o: [],
      hint: 'Quantas pessoas estão antes de Debinha? E depois dela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes dela há 3, e depois dela, 4. Falta contar a própria Debinha.',
      fig: { t: 'fila', cap: 'A mesma pessoa pelos dois lados', esq: 4, dir: 5, max: 12 },
    },
    {
      i: 131,
      j: 0,
      kind: 'choice',
      t: 'fila',
      q: 'Debinha, Dedé e Helena levaram bola, corda e peteca, uma coisa cada um. Dedé não levou bola nem corda. Debinha não levou bola. Quem levou a bola?',
      o: ['Debinha', 'Dedé', 'Helena', 'Não dá para saber'],
      hint: 'Marque ✗ no que não pode. Dedé só pode ter levado uma coisa: qual?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Dedé levou a peteca. A bola não é de Dedé nem de Debinha. Quem sobra?',
      fig: {
        t: 'pistas',
        cap: 'Uma coisa para cada pessoa',
        nomes: ['Debinha', 'Dedé', 'Helena'],
        cols: ['bola', 'corda', 'peteca'],
      },
    },
    {
      i: 132,
      j: 0,
      kind: 'choice',
      t: 'fila',
      q: 'Alguém guardou a bola. Debinha diz: “Fui eu”. Dedé diz: “Não fui eu”. Helena diz: “Não foi a Debinha”. Só uma fala é verdade. Quem guardou a bola?',
      o: ['Debinha', 'Dedé', 'Helena'],
      hint: 'Teste uma pessoa de cada vez. Se foi Debinha, quais falas são verdade?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Se foi Dedé, Debinha mente e Dedé mente. E a fala de Helena?',
      fig: {
        t: 'pistas',
        cap: 'Marque ✓ verdade ou ✗ mentira',
        nomes: ['Foi Debinha:', 'Foi Dedé:', 'Foi Helena:'],
        cols: ['1ª fala', '2ª fala', '3ª fala'],
        marcas: ['sem marca', 'mentira', 'verdade'],
        nota: '1ª fala: Debinha. 2ª: Dedé. 3ª: Helena. Procure a linha com um ✓ só.',
      },
    },
    {
      i: 133,
      j: 0,
      kind: 'choice',
      t: 'fila',
      q: 'Debinha, Dedé, Helena e Júlio têm um bicho cada: gato, cão, peixe e ave. Debinha não tem gato nem cão. Dedé tem o peixe. Helena não tem gato. Quem tem o gato?',
      o: ['Debinha', 'Dedé', 'Helena', 'Júlio'],
      hint: 'Marque ✗ no que cada pista proíbe. Comece por quem tem certeza: Dedé.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Debinha não tem gato, Dedé tem o peixe, e Helena não tem gato. Quem sobra?',
      fig: {
        t: 'pistas',
        cap: 'Um bicho para cada pessoa',
        nomes: ['Debinha', 'Dedé', 'Helena', 'Júlio'],
        cols: ['gato', 'cão', 'peixe', 'ave'],
      },
    },
    {
      i: 93,
      j: 0,
      kind: 'justification',
      t: 'logica',
      q: 'Todos os cartões triangulares têm listras. Este cartão é triangular. O que dá para concluir? Conte por quê.',
      o: [],
      e: 'O cartão tem listras. A regra vale para todos os triangulares, e este é triangular. Se ele não tivesse listras, a regra seria falsa.',
      hint: 'Leia a regra: todos os cartões triangulares têm listras. Este cartão é triangular?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O cartão faz parte de “todos os triangulares”. O que a regra diz sobre eles?',
      rubric: [
        'Usei a regra que vale para todos os triangulares.',
        'Terminei com uma frase sobre este cartão.',
      ],
      ask: {
        q: 'O cartão tem listras?',
        o: ['Sim, com certeza', 'Talvez', 'Não'],
        a: 'Sim, com certeza',
        r: {
          Talvez: 'A regra diz “todos os triangulares”. Este cartão é triangular.',
          Não: 'Um triangular sem listras quebraria a regra.',
        },
        e: 'A regra vale para todos os triangulares.',
        h: 'O cartão faz parte de “todos os triangulares”. O que a regra diz sobre eles?',
      },
    },
    {
      i: 77,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (4,5) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Andar para a direita muda só o primeiro número, a posição horizontal.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 3 = ?',
    },
    {
      i: 78,
      j: 0,
      kind: 'choice',
      t: 'plano',
      q: 'Três cantos de um retângulo estão em (2, 1), (7, 1) e (7, 5). Onde fica o quarto canto?',
      o: ['(5, 2)', '(2, 5)', '(2, 7)', '(7, 2)'],
      hint: 'O quarto canto fica em cima do primeiro e na mesma altura do terceiro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Para o lado, a posição do (2, 1). Para cima, a altura do (7, 5).',
      fig: {
        t: 'plano',
        cap: 'Leve o cursor até o quarto canto',
        lim: [0, 10, 0, 6],
        pts: [
          [2, 1, 'A'],
          [7, 1, 'B'],
          [7, 5, 'C'],
        ],
      },
    },
    {
      i: 79,
      j: 0,
      kind: 'choice',
      t: 'plano',
      q: 'Um banco fica bem no meio do caminho reto entre (2, 1) e (8, 5). Onde fica o banco?',
      o: ['(5, 3)', '(10, 6)', '(6, 4)', '(3, 5)'],
      hint: 'Ache o meio para o lado: entre 2 e 8. Depois o meio da altura: entre 1 e 5.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Entre 2 e 8, o meio é 5. Entre 1 e 5, qual é o meio?',
      fig: {
        t: 'plano',
        cap: 'Leve o cursor até o meio',
        lim: [0, 10, 0, 6],
        pts: [
          [2, 1, 'A'],
          [8, 5, 'B'],
        ],
        liga: true,
      },
    },
    {
      i: 80,
      j: 0,
      kind: 'choice',
      t: 'plano',
      q: 'O espelho é a reta em pé que passa pelo 4. Um ponto está em (1, 3). Onde fica o reflexo dele?',
      o: ['(5, 3)', '(7, 3)', '(1, 5)', '(4, 3)'],
      hint: 'Conte quantos passos o ponto está do espelho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 passos, de 1 até 4. Ande mais 3 do outro lado, na mesma altura.',
      fig: {
        t: 'plano',
        cap: 'O espelho passa pelo 4',
        lim: [0, 10, 0, 6],
        pts: [[1, 3, 'P']],
        eixo: 4,
        ini: [1, 3],
      },
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Ande com a figura para o lado e para cima ou para baixo. Qual é o novo x, a posição na horizontal?',
      o: [],
      hint: null,
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Novo x',
      transfer: false,
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Ande com esta figura também. Qual é o novo x, a posição na horizontal?',
      o: [],
      hint: null,
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Novo x',
      transfer: true,
    },
    {
      i: 85,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Vá de A até B andando 2 passos para a direita e 1 para cima, em qualquer ordem. Quantos caminhos diferentes existem?',
      o: [],
      hint: 'O passo para cima pode ser o primeiro. Em que outros lugares ele cabe?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O passo para cima pode vir primeiro. Pode vir no meio? E no fim?',
      fig: { t: 'caminho', cap: 'Faça um caminho e guarde', lados: [2, 1] },
    },
    {
      i: 86,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Vá de A até B andando 2 passos para a direita e 2 para cima, em qualquer ordem. Quantos caminhos diferentes existem?',
      o: [],
      hint: 'Separe pelo primeiro passo: para a direita ou para cima. Quantos começam de cada jeito?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Começando para a direita há 3 caminhos. Começando para cima, outros 3.',
      fig: { t: 'caminho', cap: 'Faça um caminho e guarde', lados: [2, 2] },
    },
    {
      i: 87,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'De A até B são 3 passos para a direita e 2 para cima. A esquina com × está fechada. Quantos caminhos ainda dá para fazer?',
      o: [],
      hint: 'Faça caminhos que passem longe do ×. Dá para ir por cima e por baixo dele?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Por baixo do × só há 1 caminho. Conte agora os que passam por cima.',
      fig: { t: 'caminho', cap: 'Desvie da esquina fechada', lados: [3, 2], fecha: [2, 1] },
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Você começa olhando para o Norte. Faça pelo menos dois giros. Para que direção você olha no fim?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Direção no fim',
      transfer: false,
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Agora você começa olhando para o Leste. Faça pelo menos dois giros. Para que direção você olha no fim?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Direção no fim',
      transfer: true,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Faça um caminho de A até B. O quadro mostra quantos metros tem cada passo. Quantos metros tem o seu caminho?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Metros do caminho',
      transfer: false,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Agora o passo tem outra medida. Faça um caminho de A até B. Quantos metros tem o seu caminho?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Metros do caminho',
      transfer: true,
    },
    {
      i: 33,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 4 cm e 5 cm. Qual é o perímetro?',
      o: [],
      hint: 'O perímetro é a volta inteira. Some os quatro lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 5 = 9. A volta tem isso duas vezes: 2 × 9 = ?',
    },
    {
      i: 34,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Uma sala é um retângulo de 6 m por 5 m sem um canto de 2 m por 2 m. Qual é a área da sala, em metros quadrados?',
      o: [],
      hint: 'Ache a área do retângulo inteiro. Depois tire o canto.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O retângulo inteiro tem 30 m². O canto tem 2 × 2. Quanto sobra?',
      fig: {
        t: 'figura',
        cap: 'A sala vista de cima',
        lados: [8, 7],
        pol: [
          [
            [
              [1, 1],
              [7, 1],
              [7, 4],
              [5, 4],
              [5, 6],
              [1, 6],
            ],
            'var(--ground)',
          ],
        ],
        cotas: [
          [4, 0.45, '6 m'],
          [0.25, 3.4, '5 m'],
          [6, 4.4, '2 m'],
          [4.25, 4.8, '2 m'],
        ],
        outra: {
          cap: 'O retângulo inteiro e o canto',
          riscos: [
            [5, 6, 7, 6],
            [7, 6, 7, 4],
          ],
        },
        botao: ['Completar o retângulo', 'Voltar'],
      },
    },
    {
      i: 35,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Uma sala é um retângulo de 6 m por 5 m sem um canto de 2 m por 2 m. Quantos metros tem o contorno dela?',
      o: [],
      hint: 'Os dois lados do canto são iguais aos pedaços que saíram do retângulo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O contorno é igual ao do retângulo inteiro: 6 + 5 + 6 + 5.',
      fig: {
        t: 'figura',
        cap: 'A volta da sala',
        lados: [8, 7],
        pol: [
          [
            [
              [1, 1],
              [7, 1],
              [7, 4],
              [5, 4],
              [5, 6],
              [1, 6],
            ],
            'var(--ground)',
          ],
        ],
        cotas: [
          [4, 0.45, '6 m'],
          [0.25, 3.4, '5 m'],
          [6, 4.4, '2 m'],
          [4.25, 4.8, '2 m'],
        ],
        outra: {
          cap: 'Os lados do canto, empurrados para fora',
          riscos: [
            [5, 6, 7, 6],
            [7, 6, 7, 4],
          ],
        },
        botao: ['Empurrar os lados do canto', 'Voltar'],
      },
    },
    {
      i: 36,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um triângulo tem base de 8 cm e altura de 5 cm. Qual é a área dele, em centímetros quadrados?',
      o: [],
      hint: 'Complete um retângulo em volta do triângulo. Que parte dele o triângulo ocupa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O retângulo tem 8 × 5 = 40 cm². O triângulo é a metade.',
      fig: {
        t: 'figura',
        cap: 'Base de 8 cm e altura de 5 cm',
        lados: [10, 7],
        pol: [
          [
            [
              [1, 1],
              [9, 1],
              [4, 6],
            ],
            'var(--edge)',
          ],
        ],
        riscos: [[4, 1, 4, 6]],
        cotas: [
          [5, 0.45, '8 cm'],
          [4.95, 2.6, '5 cm'],
        ],
        outra: {
          cap: 'O retângulo em volta',
          pol: [
            [
              [
                [1, 1],
                [9, 1],
                [9, 6],
                [1, 6],
              ],
              'white',
            ],
            [
              [
                [1, 1],
                [9, 1],
                [4, 6],
              ],
              'var(--edge)',
            ],
          ],
          nota: 'A linha laranja reparte o retângulo em dois. O triângulo ocupa metade de cada parte.',
        },
        botao: ['Pôr o retângulo em volta', 'Voltar'],
      },
    },
    {
      i: 37,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um paralelogramo tem base de 7 cm e altura de 4 cm. Qual é a área dele, em centímetros quadrados?',
      o: [],
      hint: 'Recorte a ponta da esquerda e encaixe na direita. Que figura aparece?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Vira um retângulo de 7 por 4. Multiplique.',
      fig: {
        t: 'figura',
        cap: 'Base de 7 cm e altura de 4 cm',
        lados: [11, 6],
        pol: [
          [
            [
              [1, 1],
              [8, 1],
              [10, 5],
              [3, 5],
            ],
            'var(--edge)',
          ],
        ],
        riscos: [[3, 1, 3, 5]],
        cotas: [
          [5, 0.45, '7 cm'],
          [4, 3, '4 cm'],
        ],
        outra: {
          cap: 'A ponta mudou de lado',
          pol: [
            [
              [
                [3, 1],
                [8, 1],
                [10, 5],
                [3, 5],
              ],
              'var(--edge)',
            ],
            [
              [
                [8, 1],
                [10, 1],
                [10, 5],
              ],
              '#ffe39a',
            ],
          ],
          cotas: [
            [6.5, 0.45, '7 cm'],
            [4, 3, '4 cm'],
          ],
          riscos: [],
        },
        botao: ['Recortar a ponta e encaixar', 'Voltar'],
      },
    },
    {
      i: 38,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um trapézio tem lados paralelos de 8 m e 4 m. A distância entre eles é de 3 m. Qual é a área, em metros quadrados?',
      o: [],
      hint: 'Junte outro trapézio igual, de cabeça para baixo. Que figura os dois formam?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os dois formam um paralelogramo de base 8 + 4 = 12 e altura 3. Um deles é a metade.',
      fig: {
        t: 'figura',
        cap: 'Lados paralelos de 8 m e 4 m',
        lados: [15, 5],
        pol: [
          [
            [
              [1, 1],
              [9, 1],
              [6, 4],
              [2, 4],
            ],
            'var(--edge)',
          ],
        ],
        riscos: [[2, 1, 2, 4]],
        cotas: [
          [5, 0.4, '8 m'],
          [4, 4.5, '4 m'],
          [3, 2.5, '3 m'],
        ],
        outra: {
          cap: 'Dois trapézios iguais',
          pol: [
            [
              [
                [1, 1],
                [9, 1],
                [6, 4],
                [2, 4],
              ],
              'var(--edge)',
            ],
            [
              [
                [9, 1],
                [13, 1],
                [14, 4],
                [6, 4],
              ],
              '#ffe39a',
            ],
          ],
          cotas: [
            [5, 0.4, '8 m'],
            [11, 0.4, '4 m'],
            [3, 2.5, '3 m'],
          ],
        },
        botao: ['Juntar outro igual', 'Voltar'],
      },
    },
    {
      i: 39,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'A roda de um carrinho tem 40 cm de diâmetro. Use π ≈ 3. Quantos metros o carrinho anda em 10 voltas da roda?',
      o: [],
      hint: 'π ≈ 3 diz que a volta da roda mede mais ou menos 3 diâmetros. Quanto anda em 1 volta?',
      lab: null,
      label: null,
      transfer: false,
      step: '1 volta anda 3 × 40 = 120 cm. São 10 voltas. Depois passe para metros.',
      fig: { t: 'roda', cap: 'A volta da roda, aberta', d: 40, unid: 'cm', mede: true, voltas: 10 },
    },
    {
      i: 40,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'A roda de um triciclo anda 90 cm em 1 volta. Use π ≈ 3. Quantos centímetros tem o diâmetro da roda?',
      o: [],
      hint: 'A volta mede mais ou menos 3 diâmetros. Aqui você já sabe a volta.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 diâmetros medem 90 cm. Quanto mede um?',
      fig: { t: 'roda', cap: 'Quantos diâmetros cabem na volta?', d: '?', unid: 'cm' },
    },
    {
      i: 3,
      j: 0,
      kind: 'numeric',
      t: '3',
      q: 'Um canteiro retangular tem área 84 m² e largura 7 m. Qual é seu comprimento em m?',
      o: [],
      hint: 'A área é o comprimento vezes a largura. 7 vezes quanto dá 84?',
      lab: null,
      label: null,
      transfer: false,
      step: '84 ÷ 7 = ?',
    },
    {
      i: 3,
      j: 1,
      kind: 'numeric',
      t: 'cerca',
      q: 'Com 28 m de cerca, Júlio fecha um canteiro retangular. Cada lado mede um número inteiro de metros. Qual é a maior área possível, em metros quadrados?',
      o: [],
      hint: 'A cerca é fixa: largura e comprimento somam 14. Teste pares e compare as áreas.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 9 = 45 e 6 × 8 = 48. O que acontece quando os lados se aproximam mais?',
      fig: { t: 'cerca', cap: 'Mude a largura do canteiro', total: 28 },
    },
    {
      i: 3,
      j: 2,
      kind: 'numeric',
      t: 'recorte',
      q: 'De um retângulo de 9 cm por 6 cm, tiramos um quadrado de 2 cm em cada canto. Que área sobra, em centímetros quadrados?',
      o: [],
      hint: 'Ache a área do retângulo inteiro e a de um quadradinho do canto.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O retângulo tem 54 cm². Cada canto tem 4 cm², e são 4 cantos.',
      fig: {
        t: 'figura',
        cap: 'Os quatro cantos saíram',
        lados: [11, 8],
        pol: [
          [
            [
              [3, 1],
              [8, 1],
              [8, 3],
              [10, 3],
              [10, 5],
              [8, 5],
              [8, 7],
              [3, 7],
              [3, 5],
              [1, 5],
              [1, 3],
              [3, 3],
            ],
            'var(--ground)',
          ],
        ],
        cotas: [
          [5.5, 0.4, '9 cm'],
          [-0.1, 3.8, '6 cm'],
          [2, 2.3, '2 cm'],
        ],
        outra: {
          cap: 'O retângulo de antes',
          riscos: [
            [1, 1, 3, 1],
            [1, 1, 1, 3],
            [8, 1, 10, 1],
            [10, 1, 10, 3],
            [10, 5, 10, 7],
            [8, 7, 10, 7],
            [1, 5, 1, 7],
            [1, 7, 3, 7],
          ],
        },
        botao: ['Mostrar os cantos', 'Voltar'],
      },
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Pinte uma figura que não seja um retângulo, com 7 quadradinhos ou mais. Qual é a área dela?',
      o: [],
      hint: null,
      lab: {
        cells: [
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 1,
        shape: 'triangulo',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 4 },
        ],
        pieceRow: 0,
        pieceColumn: 1,
        pieceTurn: 0,
        tilingPower: 2,
        missingRow: 0,
        missingColumn: 0,
        tilingStep: 0,
      },
      label: 'Área em quadradinhos',
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Pinte outra figura que não seja um retângulo, com 10 quadradinhos ou mais. Qual é a área dela?',
      o: [],
      hint: null,
      lab: {
        cells: [
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 2,
        shape: 'pentagono',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 5 },
        ],
        pieceRow: 1,
        pieceColumn: 1,
        pieceTurn: 1,
        tilingPower: 3,
        missingRow: 1,
        missingColumn: 1,
        tilingStep: 0,
      },
      label: 'Área em quadradinhos',
      transfer: true,
    },
    {
      i: 69,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 34° e 71°. Quanto mede o terceiro?',
      o: [],
      hint: 'Os três ângulos de um triângulo somam 180°. Some os dois que você já tem.',
      lab: null,
      label: null,
      transfer: false,
      step: '34 + 71 = 105. Agora 180 − 105 = ?',
    },
    {
      i: 70,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem dois lados iguais. O ângulo entre esses dois lados mede 50°. Quanto mede cada um dos outros dois ângulos?',
      o: [],
      hint: 'Os três ângulos somam 180°. Quanto sobra para os outros dois juntos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Sobram 180 − 50 = 130. Com lados iguais, os dois ângulos também são iguais.',
      fig: {
        t: 'triangulo',
        cap: 'Os lados com bolinha são iguais',
        ang: [65, 65],
        rot: ['?', '?', '50°'],
        iguais: [1, 2],
        certo: '65°',
      },
    },
    {
      i: 71,
      j: 0,
      kind: 'choice',
      t: 'tipo',
      q: 'Um triângulo tem lados de 5 cm, 5 cm e 8 cm. Que tipo de triângulo ele é?',
      o: ['Equilátero', 'Isósceles', 'Escaleno'],
      hint: 'O nome depende de quantos lados são iguais. Quantos são iguais aqui?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Três iguais é equilátero, dois é isósceles, e nenhum é escaleno.',
      fig: {
        t: 'triangulo',
        cap: 'Compare os lados',
        ang: [36.87, 36.87],
        lados: ['8 cm', '5 cm', '5 cm'],
      },
    },
    {
      i: 72,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Duas ruas paralelas são cortadas por uma avenida. O ângulo amarelo mede 70°. Quanto mede o ângulo azul?',
      o: [],
      hint: 'As duas ruas têm a mesma direção. Copie o ângulo amarelo na outra rua e compare.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O azul está na mesma posição do amarelo, só que na outra rua.',
      fig: {
        t: 'paralelas',
        cap: 'Ruas paralelas e uma avenida',
        ang: 70,
        dado: [0, 0],
        pede: [1, 0],
      },
    },
    {
      i: 110,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Duas ruas paralelas são cortadas por uma avenida. O ângulo amarelo, na rua de cima, mede 130°. Quanto mede o ângulo azul, na rua de baixo?',
      o: [],
      hint: 'Copie o ângulo amarelo na rua de baixo. O que ele forma com o azul?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os dois juntos formam meia-volta, que tem 180°. Quanto falta para 130?',
      fig: {
        t: 'paralelas',
        cap: 'Ruas paralelas e uma avenida',
        ang: 50,
        dado: [0, 1],
        pede: [1, 0],
      },
    },
    {
      i: 111,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 8 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Fique em um vértice só. Ligue esse vértice a cada um que não é vizinho dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Saem 5 diagonais. Conte os triângulos: há um a mais que as diagonais.',
    },
    {
      i: 112,
      j: 0,
      kind: 'numeric',
      t: 'quadrilatero',
      q: 'Um quadrilátero tem ângulos de 80°, 95° e 110°. Quanto mede o quarto ângulo?',
      o: [],
      hint: 'Uma diagonal reparte o quadrilátero em 2 triângulos. Quanto somam os ângulos dele?',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 180 = 360. Some os três que você sabe: 80 + 95 + 110 = 285.',
      fig: {
        t: 'figura',
        cap: 'Quatro ângulos',
        lados: [8, 7.4],
        malha: false,
        pol: [
          [
            [
              [0.8, 0.5],
              [6.8, 0.5],
              [7.15, 4.49],
              [1.93, 6.93],
            ],
            'var(--ground)',
          ],
        ],
        cotas: [
          [2.7, 0.7, '80°'],
          [6, 0.85, '95°'],
          [5.9, 4.2, '110°'],
          [2.35, 5.7, '?'],
        ],
        certo: '75°',
        outra: {
          cap: 'Dois triângulos',
          riscos: [[0.8, 0.5, 7.15, 4.49]],
          nota: 'Cada triângulo tem 180°.',
        },
        botao: ['Traçar uma diagonal', 'Voltar'],
      },
    },
    {
      i: 113,
      j: 0,
      kind: 'numeric',
      t: 'relogio',
      q: 'São 4 horas em ponto. Quantos graus tem o ângulo entre os dois ponteiros?',
      o: [],
      hint: 'A volta toda do relógio tem 360°. Em quantos espaços iguais ela está repartida?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 12 espaços: 360 ÷ 12 = 30 graus em cada um. Quantos espaços há do 12 até o 4?',
      fig: { t: 'relogio', cap: 'Pinte os espaços entre os ponteiros', h: 4, m: 0 },
    },
    {
      i: 73,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'O raio de um círculo mede 4 cm. Quantos centímetros mede o diâmetro?',
      o: [],
      hint: 'O raio vai do centro até a borda. O diâmetro vai de uma borda à outra, passando pelo centro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O diâmetro tem dois raios: 4 + 4.',
      fig: { t: 'circulo', cap: 'Raio de 4 cm', raio: '4 cm', certo: '8 cm' },
    },
    {
      i: 74,
      j: 0,
      kind: 'choice',
      t: 'pi',
      q: 'Meça a volta da roda usando o diâmetro dela. Quantas vezes o diâmetro cabe na volta?',
      o: ['Duas vezes certinhas', 'Um pouco mais de 3 vezes', 'Cinco vezes certinhas'],
      hint: 'A linha azul é a volta da roda aberta. Ponha diâmetros embaixo dela.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cabem 3 diâmetros e ainda falta um pedacinho.',
      fig: { t: 'roda', cap: 'A volta da roda, aberta', d: 10, unid: 'cm' },
    },
    {
      i: 75,
      j: 0,
      kind: 'choice',
      t: 'distancia',
      q: 'Marque todos os pontos que ficam a 5 cm do ponto C. Que figura eles formam?',
      o: ['Um quadrado', 'Uma circunferência', 'Uma linha reta'],
      hint: 'Ponha mais pontos. Todos ficam à mesma distância de C.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com muitos pontos, a figura fica redonda, com C no centro.',
      fig: { t: 'distancia', cap: 'Pontos a 5 cm de C', raio: '5 cm' },
    },
    {
      i: 76,
      j: 0,
      kind: 'numeric',
      t: 'simetria',
      q: 'Eixo de simetria é a linha de dobra em que os dois lados se encaixam. Um triângulo tem os 3 lados iguais. Quantos eixos de simetria ele tem?',
      o: [],
      hint: 'Dobre de uma ponta até o meio do lado em frente. Os dois lados se encaixam?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A dobra que sai da ponta de cima serve. Gire o triângulo e olhe as outras pontas.',
      fig: {
        t: 'figura',
        cap: 'Três lados iguais',
        lados: [8, 6.8],
        malha: false,
        pol: [
          [
            [
              [1, 0.7],
              [7, 0.7],
              [4, 5.896],
            ],
            'var(--ground)',
          ],
        ],
        outra: { cap: 'Uma das dobras', riscos: [[4, 0.7, 4, 5.896]] },
        botao: ['Mostrar uma dobra', 'Tirar a dobra'],
      },
    },
    {
      i: 6,
      j: 0,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical. Sua imagem refletida fica a quantos quadradinhos à direita?',
      o: ['3', '0', '6'],
      hint: 'O reflexo fica à mesma distância do espelho, do outro lado.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O ponto está a 3 quadradinhos do eixo. Conte essa distância do outro lado.',
    },
    {
      i: 6,
      j: 1,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical e é refletido nesse eixo. O ponto e sua imagem estão separados por quantos quadradinhos?',
      o: ['9', '3', '6'],
      hint: 'Conte do ponto até o eixo e depois do eixo até o reflexo.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 + 3 = ?',
    },
    {
      i: 6,
      j: 2,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um quadrado?',
      o: ['2', '8', '4'],
      hint: 'Dobre o quadrado pela metade dos lados. Depois tente dobrar pelas pontas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 2 eixos pelo meio dos lados e mais os que passam pelas pontas. Quantos passam pelas pontas?',
    },
    {
      i: 6,
      j: 3,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um retângulo de lados 3 e 5?',
      o: ['4', '0', '2'],
      hint: 'Dobre em cada linha. As duas metades se cobrem certinho?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Pela diagonal, um lado de 3 cai em cima de um lado de 5. Conte só as linhas que funcionam.',
    },
    {
      i: 6,
      j: 4,
      kind: 'choice',
      t: '6',
      q: 'Uma seta aponta para cima. Após meia-volta, para onde aponta?',
      o: ['Para baixo', 'Para a direita', 'Para cima'],
      hint: 'Uma volta inteira volta para cima. Meia-volta é a metade disso.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um quarto de volta leva a seta para a direita. Gire mais um quarto.',
    },
    {
      i: 6,
      j: 5,
      kind: 'choice',
      t: '6',
      q: 'Uma peça ocupa 7 quadradinhos. Quantos ocupa depois de ser refletida, sem deformação?',
      o: ['7', '14', '4'],
      hint: 'O espelho muda a posição da peça. Ele muda o tamanho?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Conte os quadradinhos da peça no espelho.',
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve o ponto para outro lugar. A quantos passos do espelho fica o reflexo?',
      o: [],
      hint: null,
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Passos do espelho até o reflexo',
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve este ponto para outro lugar. A quantos passos do espelho fica o reflexo?',
      o: [],
      hint: null,
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Passos do espelho até o reflexo',
      transfer: true,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Leve o ponto para outro lugar, com o espelho vertical. Que número troca de sinal no reflexo: o x ou o y?',
      o: [],
      hint: null,
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Número que troca de sinal',
      transfer: false,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Agora escolha o espelho horizontal. Que número troca de sinal no reflexo: o x ou o y?',
      o: [],
      hint: null,
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Número que troca de sinal',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      kind: 'choice',
      t: '5',
      q: 'Um saco tem 3 fichas verdes e 2 amarelas, iguais ao toque. Qual é a chance de sortear uma verde?',
      o: ['3/5', '3/2', '2/5'],
      hint: 'Conte as fichas verdes. Depois conte todas as fichas do saco.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 verdes. No saco há 3 + 2 fichas. Escreva 3 sobre o total.',
    },
    {
      i: 5,
      j: 1,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces de 1 a 6. Qual é a chance de sair um número par?',
      o: ['1/3', '2/3', '1/2'],
      hint: 'Quais faces do dado são pares? Conte.',
      lab: null,
      label: null,
      transfer: false,
      step: 'As pares são 2, 4 e 6: são 3 em 6 faces. Simplifique 3/6.',
    },
    {
      i: 5,
      j: 2,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces numeradas de 1 a 6. Qual é a chance de sair um número maior que 6?',
      o: ['1', '1/6', '0'],
      hint: 'Procure no dado uma face maior que 6. Existe?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 0 faces em 6. Quanto é 0 ÷ 6?',
    },
    {
      i: 5,
      j: 3,
      kind: 'choice',
      t: '5',
      q: 'Uma caixa só contém bolas azuis. Qual é a chance de uma bola sorteada ser azul?',
      o: ['0', '1/2', '1'],
      hint: 'Existe bola de outra cor na caixa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Todas as bolas são azuis. A chance é “todas” sobre “todas”.',
    },
    {
      i: 5,
      j: 4,
      kind: 'choice',
      t: '5',
      q: 'Uma roleta tem 8 setores de mesma área; 2 dão um prêmio. Qual é a chance de não ganhar?',
      o: ['1/4', '1/2', '3/4'],
      hint: 'Conte os setores que não dão prêmio.',
      lab: null,
      label: null,
      transfer: false,
      step: '8 − 2 = 6 setores sem prêmio. Simplifique 6/8.',
    },
    {
      i: 5,
      j: 5,
      kind: 'choice',
      t: '5',
      q: 'Qual saco oferece maior chance de ficha vermelha: A com 2 vermelhas em 4, ou B com 3 vermelhas em 8?',
      o: ['A', 'B', 'Chances iguais'],
      hint: 'Compare a parte vermelha de cada saco, não só a quantidade.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em A são 2 em 4, ou 4 em 8. Em B são 3 em 8. Qual parte é maior?',
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Uma ficha é tirada sem olhar. Todas têm a mesma chance de sair. Mude a quantidade de fichas vermelhas. Qual é a chance de sair vermelha?',
      o: [],
      hint: null,
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Chance de sair vermelha',
      transfer: false,
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Nesta urna, mude outra vez as fichas vermelhas. Todas têm a mesma chance de sair. Qual é a chance de sair vermelha?',
      o: [],
      hint: null,
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Chance de sair vermelha',
      transfer: true,
    },
    {
      i: 88,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 4 bolas azuis e 5 amarelas, iguais ao toque. Qual é a chance de sair uma azul, como fração?',
      o: [],
      hint: 'Conte todas as bolas da urna. Esse número vai embaixo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 + 5 = 9 bolas ao todo, e 4 são azuis.',
      fig: {
        t: 'urna',
        cap: 'A urna aberta',
        a: 4,
        b: 5,
        letras: ['Az', 'Am'],
        nomes: ['azul', 'amarela'],
      },
    },
    {
      i: 89,
      j: 0,
      kind: 'numeric',
      t: 'urna',
      q: 'Uma urna tem 2 bolas azuis e 7 amarelas. Quantas azuis é preciso acrescentar para as duas cores terem a mesma chance de sair?',
      o: [],
      hint: 'Para a chance ser igual, quantas bolas de cada cor precisa haver?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Precisa haver 7 azuis, como as amarelas. Já há 2.',
      fig: {
        t: 'urna',
        cap: 'Acrescente bolas azuis',
        a: 2,
        b: 7,
        letras: ['Az', 'Am'],
        nomes: ['azul', 'amarela'],
        plu: ['azuis', 'amarelas'],
        mexe: true,
        max: 10,
      },
    },
    {
      i: 90,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Você lança dois dados comuns e soma os pontos. Qual é a chance de a soma dar 5, como fração?',
      o: [],
      hint: 'O quadro tem todas as somas possíveis. Quantas casas ele tem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 × 6 = 36 casas. Quantas delas têm soma 5?',
      fig: {
        t: 'pares',
        cap: 'A soma dos dois dados',
        lins: ['1', '2', '3', '4', '5', '6'],
        cols: ['1', '2', '3', '4', '5', '6'],
        soma: true,
        nota: 'Marque as somas iguais a 5.',
      },
    },
    {
      i: 91,
      j: 0,
      kind: 'numeric',
      t: 'frequencia',
      q: 'Debinha girou uma roleta 50 vezes. O vermelho saiu 15 vezes. Qual foi a porcentagem de vezes em que saiu vermelho?',
      o: [],
      hint: 'Porcentagem conta de 100 em 100. O que acontece se dobrar as 50 vezes?',
      lab: null,
      label: null,
      transfer: false,
      step: '100 vezes são o dobro de 50. Qual é o dobro de 15?',
      fig: {
        t: 'razao',
        cap: '50 vezes são 100%',
        nomes: ['Vezes', 'Porcentagem'],
        a: 1,
        b: 2,
        ks: [50, 10, 5, 15],
        alvo: 15,
        unid: ['', '%'],
      },
    },
    {
      i: 94,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'O gráfico mostra os livros lidos por quatro turmas. Quantos livros a turma B leu a mais que a turma C?',
      o: [],
      hint: 'Veja quanto vale cada linha do gráfico. Depois leia a altura da B e da C.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A turma B leu 35, e a turma C, 10. Quanto a mais?',
      fig: {
        t: 'colunas',
        cap: 'Livros lidos no mês',
        rot: ['A', 'B', 'C', 'D'],
        val: [20, 35, 10, 25],
        esc: 5,
        ate: 40,
      },
    },
    {
      i: 95,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'O gráfico mostra a temperatura de cinco dias, em graus. Qual é a diferença entre o dia mais quente e o mais frio?',
      o: [],
      hint: 'Ache a coluna mais alta e a mais baixa. Leia as duas na escala.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O mais quente tem 35 graus, e o mais frio, 15. Qual é a diferença?',
      fig: {
        t: 'colunas',
        cap: 'Temperatura de cinco dias',
        rot: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'],
        val: [25, 30, 15, 35, 20],
        esc: 5,
        ate: 40,
      },
    },
    {
      i: 96,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Um time fez 3, 5, 4 e 8 gols em quatro jogos. Se todos os jogos tivessem o mesmo número de gols, quantos seriam em cada um?',
      o: [],
      hint: 'Junte todos os gols e reparta por igual entre os jogos.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 + 5 + 4 + 8 = 20 gols em 4 jogos.',
      fig: {
        t: 'colunas',
        cap: 'Gols em cada jogo',
        rot: ['1º', '2º', '3º', '4º'],
        val: [3, 5, 4, 8],
        esc: 1,
        ate: 8,
        nivel: true,
        toca: false,
      },
    },
    {
      i: 97,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Debinha fez 6, 9 e 8 pontos em três rodadas. Quantos pontos precisa fazer na quarta para a média das quatro ser 8?',
      o: [],
      hint: 'Se a média é 8 em 4 rodadas, qual precisa ser o total de pontos?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 8 = 32. Ela já tem 6 + 9 + 8 = 23. Quanto falta?',
      fig: {
        t: 'colunas',
        cap: 'A linha verde é a média 8',
        rot: ['1ª', '2ª', '3ª', '4ª'],
        val: [6, 9, 8, 0],
        esc: 2,
        ate: 12,
        media: 8,
        livre: 3,
        toca: false,
      },
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Os dois dados foram lançados 30 vezes. Toque em todas as vezes em que a soma deu 7. Em que fração dos lançamentos isso aconteceu?',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 7, face: 4, trials: 30, seed: 1879 },
      label: 'Fração dos lançamentos',
      transfer: false,
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Agora são 36 lançamentos. Toque em todas as vezes em que a soma deu 8. Em que fração dos lançamentos isso aconteceu?',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 8, face: 3, trials: 36, seed: 1976 },
      label: 'Fração dos lançamentos',
      transfer: true,
    },
    {
      i: 41,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Conte os cubinhos de uma camada: 4 de comprimento e 2 de largura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 4 × 2 = 8 cubinhos. São 2 camadas: 2 × 8 = ?',
    },
    {
      i: 42,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'O desenho mostra torres de cubinhos. Quantos cubinhos faltam para completar um bloco de 3 por 2, com 2 de altura?',
      o: [],
      hint: 'Conte os cubinhos do bloco completo. Depois os que já estão lá.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O bloco completo tem 3 × 2 × 2 = 12. As torres têm 2, 2, 1, 2, 1 e 1.',
      fig: {
        t: 'vista',
        cap: 'Torres de cubinhos',
        alt: [
          [2, 2, 1],
          [2, 1, 1],
        ],
        numeros: true,
      },
    },
    {
      i: 43,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Na vista de cima, cada número diz a altura da torre. De frente, quantos quadrados você vê?',
      o: [],
      hint: 'De frente, as torres de trás se escondem. Em cada coluna, você vê só a mais alta.',
      lab: null,
      label: null,
      transfer: false,
      step: 'As mais altas de cada coluna são 3, 2 e 3. Some as três.',
      fig: {
        t: 'vista',
        cap: 'Toque em “De cima” para ver os números',
        alt: [
          [1, 2, 3],
          [3, 1, 1],
        ],
        numeros: true,
        esconde: 'De frente',
        nota: 'Na vista de cima, a fila de baixo é a da frente.',
      },
    },
    {
      i: 44,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um prisma tem as duas bases com 6 lados. Quantas arestas ele tem ao todo?',
      o: [],
      hint: 'Arestas são as linhas onde duas faces se encontram. Conte as da base de baixo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 embaixo e 6 em cima. Faltam as que ligam uma base à outra.',
      fig: { t: 'solido', cap: 'Prisma com base de 6 lados', base: 6 },
    },
    {
      i: 138,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Uma pirâmide tem a base quadrada. Quantos vértices ela tem?',
      o: [],
      hint: 'Vértices são as pontas. Conte as da base e procure a que falta.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A base tem 4 pontas. Há mais uma no alto.',
      fig: { t: 'solido', cap: 'Pirâmide de base quadrada', base: 4, piramide: true },
    },
    {
      i: 139,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Uma caixa mede 5 cm de comprimento, 6 cm de largura e 2 cm de altura. Qual é o volume dela, em centímetros cúbicos?',
      o: [],
      hint: 'O volume conta os cubinhos de 1 cm que cabem dentro. Comece por uma camada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 5 × 6 = 30 cubinhos. São 2 camadas.',
    },
    {
      i: 140,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um aquário tem 5 dm de comprimento, 4 dm de largura e 2 dm de altura. Em cada dm³ cabe 1 litro. Quantos litros cabem nele?',
      o: [],
      hint: '1 dm³ é um cubo com 1 dm de lado. Conte quantos cubos cabem no fundo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No fundo cabem 5 × 4 = 20 cubos. São 2 camadas.',
      fig: { t: 'camadas', cap: 'Cada cubo leva 1 litro', lados: [5, 4, 2] },
    },
    {
      i: 141,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'A aresta de um cubo dobrou de tamanho. O volume ficou quantas vezes o de antes?',
      o: [],
      hint: 'O cubo novo tem 2 cubos antigos em cada direção: comprimento, largura e altura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cabem 2 × 2 = 4 em cada camada. Quantas camadas são?',
      fig: {
        t: 'camadas',
        cap: 'O cubo novo, feito com cubos antigos',
        lados: [2, 2, 2],
        nota: 'Cada quadradinho é um cubo do tamanho antigo.',
      },
    },
    {
      i: 162,
      j: 0,
      kind: 'choice',
      t: 'planificacao',
      q: 'Este cubo está aberto. Quando ele fechar, que número fica de frente para o 3?',
      o: ['2', '4', '5', '6'],
      hint: 'Duas faces vizinhas no desenho se encostam. A de frente fica pulando uma.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Na fileira 2, 3, 4, 5, pule uma casa a partir do 3.',
      fig: {
        t: 'rede',
        cap: 'O cubo aberto',
        casas: [
          [0, 0, 1],
          [0, 1, 2],
          [1, 1, 3],
          [2, 1, 4],
          [3, 1, 5],
          [2, 2, 6],
        ],
      },
    },
    {
      i: 162,
      j: 1,
      kind: 'pieces',
      t: 'oficina-pecas',
      q: 'Encha a caixa de 12 cubos com as 3 peças. Ela tem dois andares: Base e Topo. Escolha uma peça e toque nas casas que ela ocupa em cada andar.',
      o: [],
      hint: 'Comece pela peça de 6 cubos. Depois encaixe a de 5 e deixe a de 1 para o fim.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Toque em “Ver modelo da peça”. Conte quantos cubos dela ficam na Base e quantos no Topo.',
    },
    {
      i: 162,
      j: 2,
      kind: 'numeric',
      t: 'cubo-pintado',
      q: 'Um cubo de 3 por 3 por 3 foi pintado por fora, em todas as faces. Quantos cubinhos ficaram com exatamente 2 faces pintadas?',
      o: [],
      hint: 'Os cubinhos dos cantos têm 3 faces pintadas. Onde ficam os que têm 2?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São os do meio de cada aresta do cubo. Quantas arestas ele tem?',
      ask: {
        q: 'Uma construção tem 2 cubos lado a lado. A outra tem mais 2 cubos escondidos atrás desses. De frente, quantos quadrados você vê?',
        o: ['São 2 nas duas', '2 em uma e 4 na outra', 'São 4 nas duas'],
        a: 'São 2 nas duas',
        r: {
          '2 em uma e 4 na outra': 'Os 2 cubos de trás ficam escondidos atrás dos da frente.',
          'São 4 nas duas': 'A primeira construção só tem 2 cubos.',
        },
        e: 'De frente, os cubos de trás ficam escondidos.',
        h: 'Olhe só de frente. Dá para ver um cubo que está atrás de outro?',
      },
      fig: {
        t: 'camadas',
        cap: 'O cubo aberto em camadas',
        lados: [3, 3, 3],
        nota: 'Marque os cubinhos com 2 faces do lado de fora.',
      },
    },
  ],
  games = [
    [
      'Fitas e frações',
      [0, 1, 2],
      [3, 4, 5, 6],
      [7, 8, 9],
      'Se a fita dobrar de comprimento e o número de cortes continuar igual, o que muda em cada parte?',
    ],
    [
      'O que falta?',
      [10, 11, 12],
      [13, 14],
      [15, 16, 17],
      'Uma bateria perdeu 1/4 e outra perdeu 2/8. Quando as cargas restantes são iguais?',
    ],
    [
      'Escalas da régua',
      [18, 19, 20],
      [21, 22],
      [23, 24, 25],
      'Como você mostraria meio metro usando centímetros e uma fração de metro?',
    ],
    [
      'Razões e descontos',
      [26, 27, 28],
      [29, 30, 31, 32],
      [33, 34, 35],
      'Um desconto de 25% vale sempre a mesma quantia? Compare duas etiquetas.',
    ],
    [
      'Pares e grupos',
      [36, 37, 38, 39],
      [40, 41, 42, 43],
      [44, 45, 46, 47],
      'Quando faz sentido multiplicar as opções e quando você apenas soma os grupos?',
    ],
    [
      'Casas e trocas',
      [48, 49, 50, 51],
      [52, 53, 54, 55],
      [56, 57, 58, 59],
      'Como uma única troca de posição pode mudar o valor de um algarismo?',
    ],
    [
      'Dividir e decompor',
      [60, 61, 62],
      [63, 64],
      [65, 66, 67],
      'Como a multiplicação permite conferir o quociente e o resto?',
    ],
    [
      'O que sobra?',
      [68, 69, 70, 71],
      [72, 73, 74],
      [75, 76, 77, 78],
      'Tirar dois objetos funciona como tirar quatro para testar a paridade? Por quê?',
    ],
    [
      'Caixas e divisores',
      [79, 80, 81],
      [82, 83],
      [84, 85, 86],
      'Quando é possível fazer grupos iguais sem que sobre uma peça?',
    ],
    [
      'Ciclos e potências',
      [87, 88, 89, 90],
      [91, 92, 93, 94],
      [95, 96, 97, 98],
      'Compare somar dois a cada passo com dobrar. Em que momento as duas previsões se separam?',
    ],
    [
      'Ache a regra',
      [99, 100, 101],
      [102, 103],
      [104, 105, 106],
      'Duas regras podem começar com o mesmo termo? Que teste separaria as duas?',
    ],
    [
      'Balança de valores',
      [107, 108, 109],
      [110, 111],
      [112, 113, 114],
      'Se acrescentar cinco aos dois pratos da balança, o valor escondido muda?',
    ],
    [
      'Máquinas e somas',
      [115, 116, 117],
      [118, 119],
      [120, 121, 122],
      'Como desfazer as duas operações da máquina na ordem certa?',
    ],
    [
      'Pistas e conclusões',
      [123, 124],
      [125],
      [126, 127],
      'Se todo triângulo tem listras, todo cartão listrado precisa ser triangular?',
    ],
    [
      'Pontos no plano',
      [128, 129],
      [130, 131],
      [132, 133],
      'Qual coordenada permanece igual quando você só se desloca na horizontal?',
    ],
    [
      'Rotas e giros',
      [134, 135],
      [136, 137, 138],
      [139, 140],
      'Dois caminhos diferentes podem terminar no mesmo ponto e ter comprimentos diferentes?',
    ],
    [
      'Contorno e área',
      [141, 142, 143, 144],
      [145, 146, 147, 148, 149],
      [150, 151, 152, 153],
      'Desenhe dois retângulos de mesma área. Eles têm o mesmo perímetro?',
    ],
    [
      'Cortes e ângulos',
      [154, 155, 156],
      [157, 158],
      [159, 160, 161],
      'O que acontece com o número de triângulos quando você acrescenta um lado ao polígono?',
    ],
    [
      'Círculos e eixos',
      [162, 163, 164],
      [165, 166, 167, 168],
      [169, 170, 171],
      'Compare os eixos de simetria de um círculo com os de um quadrado.',
    ],
    [
      'Espelhos',
      [172],
      [173, 174],
      [175],
      'Em qual eixo você refletiria uma figura para trocar somente o sinal de y?',
    ],
    [
      'Chance em jogo',
      [176, 177],
      [178, 179],
      [180, 181],
      'Como construir duas roletas com números de setores diferentes e a mesma chance de ganhar?',
    ],
    [
      'Dentro da urna',
      [182, 183],
      [184, 185],
      [186, 187],
      'Dobre as duas quantidades da urna. A chance de cada cor muda?',
    ],
    [
      'Dados e amostras',
      [188, 189],
      [190, 191],
      [192, 193],
      'Se repetir a experiência, a frequência será idêntica? Compare com a chance teórica.',
    ],
    [
      'Camadas de cubos',
      [194, 195, 196],
      [197, 198],
      [199, 200, 201],
      'Dois blocos com a mesma base podem ter volumes diferentes? Mostre como.',
    ],
    [
      'Oficina de peças',
      [202],
      [203],
      [204],
      'Qual informação se perde ao olhar a montagem apenas de frente?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-pie"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-between-horizontal-start"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="13" height="7" x="8" y="3" rx="1" />\n  <path d="m2 9 3 3-3 3" />\n  <rect width="13" height="7" x="8" y="14" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-badge-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m15 9-6 6" />\n  <path d="M9 9h.01" />\n  <path d="M15 15h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-package"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-cpu"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 20v2" />\n  <path d="M12 2v2" />\n  <path d="M17 20v2" />\n  <path d="M17 2v2" />\n  <path d="M2 12h2" />\n  <path d="M2 17h2" />\n  <path d="M2 7h2" />\n  <path d="M20 12h2" />\n  <path d="M20 17h2" />\n  <path d="M20 7h2" />\n  <path d="M7 20v2" />\n  <path d="M7 2v2" />\n  <rect x="4" y="4" width="16" height="16" rx="2" />\n  <rect x="8" y="8" width="8" height="8" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-checks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-axis-3d"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.5 10.5 15 9" />\n  <path d="M4 4v15a1 1 0 0 0 1 1h15" />\n  <path d="M4.293 19.707 6 18" />\n  <path d="m9 15 1.5-1.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dashed"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.1 2.182a10 10 0 0 1 3.8 0" />\n  <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />\n  <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />\n  <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />\n  <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />\n  <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />\n  <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />\n  <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flip-horizontal-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 12H8" />\n  <path d="M16 12h-2" />\n  <path d="M22 12h-2" />\n  <path d="M4 12H2" />\n  <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />\n  <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dice-5"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M16 8h.01" />\n  <path d="M8 8h.01" />\n  <path d="M8 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M12 12h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dot"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
        [1, 1, 0],
        [2, 0, 0],
        [2, 1, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
  ]
function menu() {
  send({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next
  const action = next < 0 ? 'Jogar de novo' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="mapTop"><div><strong>${biblioteca.label}</strong><h1>${biblioteca.title}</h1></div>
 <button id="goMap" onclick="resumeGame(${focus})"><img src="${pics[next < 0 ? 2 : 1]}" alt=""><span>${next < 0 ? 'Rever · ' + (focus + 1) : action + ' · ' + (focus + 1)}<br><b>${games[focus][0]}</b></span>➜</button>
 <div class="score" aria-label="${total} de 75 estrelas"><span>★</span> ${total} / 75</div>
 <button class="mapAudio" onclick="readMap()" aria-label="Ouvir" ${narracao ? '' : 'hidden'}>${get('audio').innerHTML}</button></div>
 <div class="isles">${islands
   .map(
     (
       name,
       k,
     ) => `<section data-theme="${k}" aria-label="${name}"><h2>${name}</h2><div class="route">
 <svg class="road" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 56 Q20 20 30 40 T50 56 T70 40 Q80 22 90 56" fill="none" stroke="var(--edge)" stroke-width="5" stroke-dasharray="5 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
 ${games
   .slice(k * 5, k * 5 + 5)
   .map(([title, ...sets], idx) => {
     const j = k * 5 + idx
     return `<button class="stop" aria-label="${j + 1}. ${title}, ${totalDone(j)} de 3 estrelas" ${j === next ? 'aria-current="step"' : ''} onclick="resumeGame(${j})">
 <span class="disc">${mapIcons[j]}<b>${j + 1}</b><span class="mapStars">${sets
   .slice(0, 3)
   .map(
     (ids) =>
       '<i class="' +
       (ids.every(complete) ? 'earned' : ids.some(complete) ? 'partial' : '') +
       '">★</i>',
   )
   .join('')}</span></span><span>${title}</span></button>`
   })
   .join('')}</div></section>`,
   )
   .join('')}</div><div class="mapFoot">${downloadLink()}</div>`
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const bridges = [
  [
    'A fita de 24 cm vira uma de 48 cm. Com seis partes iguais, cada parte…',
    'dobra',
    'fica igual',
    'O mesmo número de partes reparte o dobro de comprimento. Cada parte passa de 4 para 8 cm.',
    'A mesma quantidade de partes divide uma fita maior.',
  ],
  [
    'Uma bateria perdeu 1/4 e outra 2/8. O que sabemos?',
    'Restam os mesmos 3/4 em ambas.',
    'Restam os mesmos watts-hora.',
    'A fração restante é igual. A carga em watts-hora também depende da capacidade.',
    'As baterias podem ter tamanhos diferentes. Só a fração é igual.',
  ],
  [
    'Qual etiqueta representa meio metro?',
    '50 cm',
    '5 cm',
    'Um metro tem 100 cm. Divida por dois.',
    '5 cm é a metade de 10 cm. O metro tem 100 cm.',
  ],
  [
    '25% de R$ 80 supera 25% de R$ 40 em quanto?',
    'R$ 10',
    'R$ 40',
    'Os descontos são R$ 20 e R$ 10. A diferença é R$ 10.',
    'R$ 40 é a diferença entre os preços. Calcule cada desconto.',
  ],
  [
    'Três símbolos podem receber duas molduras cada. Como contar os pares?',
    '3 × 2',
    '3 + 2',
    'Cada um dos três símbolos tem duas possibilidades.',
    '3 + 2 conta os símbolos e as molduras separados.',
  ],
  [
    'Em 452, o 4 troca de lugar com o 5. Seu valor passa a ser…',
    '40',
    '400',
    'O algarismo 4 passa das centenas às dezenas.',
    '400 é o valor antes da troca. O 4 foi para a casa das dezenas.',
  ],
  [
    'Qual conta confere 38 dividido por 7?',
    '7 × 5 + 3',
    '7 × 4 + 10',
    'Os dois totais dão 38, mas o resto precisa ser menor que 7.',
    'Essa conta dá 38, mas no resto 10 ainda cabe um grupo de 7.',
  ],
  [
    'Retirar quatro peças de uma coleção ímpar deixa um total…',
    'ímpar',
    'par',
    'Cada par retirado preserva a paridade. Quatro peças formam dois pares.',
    'Quatro peças são dois pares completos. A peça sozinha continua lá.',
  ],
  [
    'Qual tamanho de grupo divide 24 e 36 sem sobra?',
    '12',
    '8',
    '24 e 36 são múltiplos de 12. Dividir 36 por 8 deixa 4.',
    '24 ÷ 8 dá certo, mas 36 ÷ 8 deixa sobra.',
  ],
  [
    'Partindo de 2, somar 2 e dobrar dão 4. E no passo seguinte?',
    '6 e 8',
    '8 e 8',
    'A primeira regra soma 2 a 4. A segunda multiplica 4 por 2.',
    'A primeira regra soma 2. Ela parte do 4 e não dobra.',
  ],
  [
    'A sequência começa em 3. Qual segundo termo descarta a regra de somar 3?',
    '9',
    '6',
    'Somar 3 exige que o segundo termo seja 6. O 9 contradiz essa hipótese.',
    '6 é o que a regra de somar 3 prevê. Ele não descarta a regra.',
  ],
  [
    'Em x + 4 = 9, somo 5 aos dois lados. O valor de x…',
    'continua 5',
    'passa a 10',
    'A igualdade vira x + 9 = 14. Subtraia 9 para conferir.',
    'Os dois lados ganharam 5. O x não mudou.',
  ],
  [
    'Uma máquina dobra e soma 5. Para voltar da saída à entrada, primeiro…',
    'subtraio 5',
    'divido por 2',
    'Desfaça a última operação primeiro. Para sair de 13, volte a 8 e depois a 4.',
    'Dobrar foi a primeira operação. Para voltar, comece pela última.',
  ],
  [
    'Todo triângulo tem listras. Um quadrado pode ter listras?',
    'Pode.',
    'Não pode.',
    'A regra fala dos triângulos e não restringe os quadrados.',
    'A regra fala só dos triângulos. Ela não proíbe os quadrados.',
  ],
  [
    'De (3, 5), ande quatro unidades para a direita. Onde chega?',
    '(7, 5)',
    '(3, 9)',
    'Apenas a coordenada horizontal aumenta.',
    'Andar para a direita muda o primeiro número, não o segundo.',
  ],
  [
    'É possível ir de A a B por um caminho dois passos mais longo?',
    'Sim.',
    'Não.',
    'Inclua um passo para a direita seguido de um para a esquerda. A posição final se mantém.',
    'Imagine dar um passo para a direita e voltar. Você ainda chega a B?',
  ],
  [
    'Dois retângulos medem 2 × 6 e 3 × 4. O que é igual?',
    'Área',
    'Perímetro',
    'Ambos cobrem 12 quadrados. Os contornos medem 16 e 14 unidades.',
    'Some os lados: um contorno dá 16 e o outro dá 14.',
  ],
  [
    'Ao passar de um pentágono para um hexágono convexo, quantos triângulos a mais surgem a partir de um vértice?',
    'Um',
    'Dois',
    'A contagem passa de três para quatro, pois são n − 2 triângulos.',
    'Trace as linhas a partir de um canto só. Compare as duas figuras.',
  ],
  [
    'Qual figura tem mais eixos de simetria?',
    'Círculo',
    'Quadrado',
    'Todo diâmetro é um eixo de simetria do círculo. O quadrado tem quatro eixos.',
    'O quadrado tem 4 eixos. Em quantas direções dá para dobrar um círculo ao meio?',
  ],
  [
    'Qual eixo de reflexão leva (2, 3) a (2, −3)?',
    'Horizontal',
    'Vertical',
    'A distância ao eixo horizontal é 3 nos dois pontos e x não muda.',
    'No eixo vertical, quem troca de sinal é o x.',
  ],
  [
    'Em setores iguais, qual chance equivale a 2 em 8?',
    '3 em 12',
    '4 em 12',
    'Duas em oito e três em doze representam um quarto.',
    '4 em 12 é um terço. 2 em 8 é um quarto.',
  ],
  [
    'Ao dobrar a quantidade de cada cor na urna, a chance de sair vermelha…',
    'fica igual',
    'dobra',
    'O total também dobra. Compare 2/5 com 4/10.',
    'As vermelhas dobraram, mas o total também dobrou.',
  ],
  [
    'A soma 7 apareceu 5 vezes em 30 rodadas. Em mais 30, ela vai aparecer 5 vezes?',
    'Pode variar.',
    'Sempre 5 vezes.',
    'A frequência mede o que aconteceu na amostra. Uma nova sequência pode dar outro resultado.',
    'Cada sequência de lançamentos pode dar um resultado diferente.',
  ],
  [
    'A base tem 12 cubos. Se a altura passar de duas para três camadas, o volume aumenta em…',
    '12 cubos',
    '6 cubos',
    'Uma camada completa acrescenta uma base de 12 cubos.',
    '6 cubos são só meia camada. Cada camada tem 12.',
  ],
  [
    'Qual vista distingue dois blocos com mesma largura e altura, mas profundidades diferentes?',
    'De cima',
    'De frente',
    'Na vista superior você vê o número de fileiras que ficavam escondidas atrás da primeira.',
    'De frente, os dois blocos parecem iguais.',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Partes e relações',
    'Números e operações',
    'Regras e lógica',
    'Espaço e formas',
    'Dados e modelos',
  ]
let port,
  narracao = false
const activeLabs = new Set()
function send(message) {
  port.postMessage(message)
}
let book = { last: {}, done: {}, notes: {}, draft: {} },
  mapY = 0,
  game = -1,
  id,
  D,
  S,
  ans,
  expected,
  ready,
  tip,
  detail,
  options,
  win = false,
  review = false

const complete = (k) => !!book.done[k],
  rounds = (g) => games[g].slice(1, 4),
  totalDone = (g) => rounds(g).filter((r) => r.every(complete)).length,
  all = (g) => rounds(g).flat(),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
function save() {
  if (game >= 0 && id != null)
    book.draft[id] = { S, ans, feedback: win ? detail : book.draft[id]?.feedback }
  send({ type: 'save', book })
}
function downloadLink() {
  return ''
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Inventor. Básico. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
// “Ouvir” lê sempre a pergunta e o que há para escolher; o recado do Zappy vem no fim.
function speak() {
  const list = win
    ? []
    : asking()
      ? D.ask.o
      : D.order
        ? D.order.map((x) => x.label)
        : openQ()
          ? []
          : options
  say(
    spoken(
      [
        D.q,
        asking() ? D.ask.q : '',
        list.length ? (D.order ? 'Passos: ' : 'Respostas: ') + list.join('; ') + '.' : '',
        get('feedback').textContent,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  )
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  get('speech').scrollTop = f.hidden ? 0 : get('speech').scrollHeight
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(D.q, 1)
}
const openQ = () => D.kind === 'justification'

// As duas ajudas de cada conta: a dica diz por onde ir e o passo traz a conta começada, com “?” no que
// falta. No laboratório as duas saem da montagem que está na tela (`labTalk`, no desenhos.js).
const talkNow = () => (D.lab && D.kind === 'lab' ? labTalk() : D)
function helps() {
  if (asking()) return [D.ask.h]
  const { hint, step } = talkNow()
  return [hint || tip, step].filter(Boolean)
}
function remember(t) {
  S.told = (S.told ?? []).filter((x) => x !== t).concat(t)
}
const unsaid = (list) =>
  list.find((t) => !S.told?.includes(t)) ?? list.find((t) => t !== S.told.at(-1)) ?? list[0]
// O mesmo aviso não sai duas vezes seguidas com as mesmas palavras.
function reworded(list) {
  const t = unsaid(list)
  remember(t)
  return t
}
// O mesmo erro não repete a frase: primeiro o engano, depois o passo, depois o que falta dizer.
function mistake(own) {
  const [hint, step = ''] = helps(),
    first = !S.errors,
    list = own
      ? first
        ? [own, hint, step]
        : [S.told?.includes(own) ? '' : own, step, hint]
      : first
        ? [hint, step]
        : [step, hint]
  let text = unsaid(list.filter(Boolean))
  S.errors = (S.errors ?? 0) + 1
  remember(text)
  if (!own && String(ans).trim() && D.kind !== 'ordering')
    text = ans + ' ainda não dá certo. ' + text
  else if (!first && text === own && step && !S.told.includes(step)) {
    text = own + ' ' + step
    remember(step)
  }
  save()
  return text
}
// O engano que a montagem do laboratório deixa prever.
const slip = () =>
  labTalk().slips?.find(([v]) => v === ans || Math.abs(number(ans) - v) < 1e-9)?.[1] ?? ''
const praise = (star) =>
  lastStep() ? 'Três estrelas! ' : star ? 'Estrela conquistada! ' : 'Isso! '

// A pergunta aberta começa por uma parte que a tela confere (`ask`); depois a pessoa conta como pensou.
const asking = () => openQ() && !!D.ask && !S.asked && !win
function pick(j) {
  S.pick = D.ask.o[j]
  repeatQ()
  save()
  draw()
  get('answer').querySelectorAll('button')[j]?.focus({ preventScroll: true })
}
const askButtons = () =>
  D.ask.o
    .map((x, j) => btn(x, 'pick(' + j + ')', S.pick === x, 'aria-pressed="' + (S.pick === x) + '"'))
    .join('')
const askDone = () => (D.ask ? '<p>✓ ' + D.ask.q + ' <b>' + D.ask.a + '</b></p>' : '')
function verifyAsk() {
  if (S.pick == null) return msg('Escolha uma resposta antes de conferir.')
  if (S.pick !== D.ask.a) return msg(mistake(D.ask.r[S.pick]))
  S.asked = true
  save()
  draw()
  msg('Isso! ' + D.ask.e + ' Agora conte como você pensou.', 1)
}
// “Não sei” e uma palavra solta não contam como explicação.
function unready(t) {
  const s = String(t).trim()
  if (!s) return 'Escreva a sua ideia em uma frase ou toque em “Expliquei em voz alta”.'
  if (s === 'Expliquei em voz alta') return ''
  if (
    /^(n[ãa]o (sei|entendi|consigo|consegui|lembro)|sei l[áa]|teste)(?![a-zà-ú])/i.test(s) &&
    s.length < 45
  )
    return 'Tudo bem não saber ainda. Toque na Dica, descubra uma parte e escreva o que achou.'
  return s.split(/\s+/).length < 3 ? 'Conte em uma frase inteira como você pensou.' : ''
}
const criteria = () =>
  D.rubric?.length
    ? D.rubric
    : ['Dei um exemplo com números.', 'Terminei com uma frase que responde à pergunta.']
const unmarked = () => {
  const j = criteria().findIndex((_, i) => !S.reviewed?.includes(i))
  return j < 0
    ? ''
    : 'Falta marcar: “' +
        criteria()[j] +
        '” Se a sua resposta ainda não tem isso, complete e marque.'
}

// A comparação da pergunta aberta: o exemplo e o que a pessoa marca que a resposta dela já tem.
function sample() {
  return (
    '<p><b>Um jeito de responder</b><br>' +
    esc(D.e) +
    '</p><p><b>A minha resposta tem isto?</b></p>' +
    criteria()
      .map((t, i) => {
        const on = !!S.reviewed?.includes(i)
        return btn((on ? '✓ ' : '') + esc(t), 'tick(' + i + ')', on, 'aria-pressed="' + on + '"')
      })
      .join('')
  )
}
function tick(i) {
  const now = S.reviewed ?? []
  S.reviewed = now.includes(i) ? now.filter((n) => n !== i) : [...now, i]
  save()
  draw()
}

// Na voz, os sinais viram palavras.
const spoken = (t) =>
  String(t)
    .replace(/=\s*\?/g, ' é igual a quanto?')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1 sobre $2')
    .replaceAll('×', ' vezes ')
    .replaceAll('÷', ' dividido por ')
    .replaceAll('−', ' menos ')
    .replaceAll('+', ' mais ')
    .replaceAll('=', ' é igual a ')
    .replaceAll('²', ' ao quadrado')
    .replaceAll('³', ' ao cubo')
    .replaceAll('□', ' um número escondido ')
    .replace(/ {2,}/g, ' ')
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g]
}
function storeReplay() {
  if (replay) book.retests[game] = { done: [...redone], visited: [...fresh] }
}
function revisit(k) {
  enter(k, replay && !fresh.has(k))
}

function passed(k) {
  return replay ? redone.has(k) : complete(k)
}
function jump(j) {
  const cases = rounds(game)[j]
  if (cases.includes(id)) return
  const k = cases.find((x) => !passed(x)) ?? cases[0]
  revisit(k)
  get('progress').querySelectorAll('button')[j].focus({ preventScroll: true })
}
function resumeGame(g) {
  if (!get('trail').hidden) mapY = get('trail').scrollTop
  game = g
  const session = book.retests[g]
  replay = !!session
  redone = new Set(session?.done)
  fresh = new Set(session?.visited)
  const first = all(g).find((k) => !passed(k))
  if (first == null) {
    enter(all(g).at(-1))
    win = true
    draw()
    diary(true)
  } else revisit(first)
}
function replayGame() {
  replay = true
  redone.clear()
  fresh.clear()
  enter(all(game)[0], true)
}
function lastStep() {
  return all(game).every(passed)
}
function proceed() {
  if (lastStep()) return diary(true)
  const list = all(game)
  revisit(
    list
      .slice(list.indexOf(id) + 1)
      .concat(list)
      .find((k) => !passed(k)),
  )
}
// A pergunta pode ter mudado desde a última visita: a resposta guardada que não serve mais sai.
function draftOf(k) {
  const draft = book.draft[k],
    { kind, o } = data[k]
  if (!draft?.ans) return draft
  const fits =
    kind === 'choice'
      ? o.includes(draft.ans)
      : kind !== 'numeric' || Number.isFinite(number(draft.ans))
  return fits ? draft : { S: draft.S }
}
function enter(k, reset = false) {
  send({ type: 'stopNarration' })
  library.close()
  id = k
  D = data[k]
  if (replay) {
    fresh.add(id)
    storeReplay()
  }
  const draft = reset ? null : draftOf(k)
  S = draft?.S || structuredClone(D.lab || {})
  ans = draft?.ans ?? ''
  win = review = false
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
}
function again() {
  enter(id, true)
}
function openBox(html) {
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function adult() {
  openBox(
    '<h2>Para acompanhar</h2><p>Peça uma previsão antes do teste. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
  )
}
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<div class="saved">' +
    tests
      .map(
        (r, j) =>
          '<button ' +
          (r.id === id ? 'onclick="restoreTest(' + j + ')"' : 'disabled') +
          '>Teste ' +
          (j + 1) +
          ' · ' +
          esc(data[r.id].q.slice(0, 46)) +
          (data[r.id].q.length > 46 ? '…' : '') +
          (r.evidence ? '<small>' + esc(r.evidence.slice(0, 175)) + '</small>' : '') +
          '<br>Resposta · ' +
          esc(r.ans || 'em aberto') +
          (r.id === id ? ' ↗' : ' · registro') +
          '</button>',
      )
      .join('') +
    '<button onclick="recordTest()">+ Guardar montagem atual</button><small>Ficam aqui os dois últimos testes deste jogo. Você pode reabrir as montagens desta etapa.</small></div>'
  )
}
function recordTest() {
  const n = book.notes[game]
  const evidence = get('board')
    .innerText.split('\n')
    .map((t) => t.trim())
    .filter((x) => x && x !== '+' && x !== '−')
    .join(' · ')
  n.tests = [...(n.tests || []), structuredClone({ id, S, ans, evidence })].slice(-2)
  save()
  get('records').innerHTML = snapshots()
}
function restoreTest(j) {
  const r = book.notes[game].tests[j]
  if (r.id !== id) return
  book.draft[r.id] = structuredClone(r)
  enter(r.id)
}
function diary(end = false) {
  book.notes[game] ??= {}
  const n = book.notes[game]
  openBox(
    '<h2>' +
      (end ? 'Desafio final' : 'Diário de testes') +
      '</h2><p>' +
      games[game][0] +
      '</p>' +
      (end ? bridge() + '<details><summary>Consultar o diário de testes</summary>' : '') +
      '<div id=records>' +
      snapshots() +
      '</div>' +
      ['Minha hipótese', 'O que testei e o que mudou', 'Ponte · ' + games[game][4]]
        .map(
          (t, j) =>
            '<label>' +
            t +
            '<textarea maxlength="750" oninput="book.notes[game][' +
            j +
            ']=this.value;save()">' +
            esc(n[j]) +
            '</textarea></label>',
        )
        .join('') +
      '<small>Registro opcional neste navegador. Você também pode explicar em voz alta.</small>' +
      (end ? '</details>' : '') +
      '<div class="flex"><button onclick="library.close();' +
      (end ? 'menu()' : '') +
      '">' +
      (end ? 'Mapa' : 'Voltar ao teste') +
      '</button>' +
      (end ? '<button onclick="replayGame()">Jogar de novo</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
}
function draw() {
  expected = null
  options = D.o
  ready = ''
  tip = ''
  detail = D.e || book.draft[id]?.feedback || ''
  let art = tool()
  if (D.i === 162 && D.j < 2 && !D.fig)
    art += flex(btn(S.rot ? 'Vista inicial' : 'Girar 180°', 'edit({rot:!S.rot})', S.rot))
  const r = rounds(game),
    idx = r.findIndex((a) => a.includes(id)),
    list = r[idx]
  get('progress').innerHTML =
    '<div class="stars" role="group" aria-label="Rodada ' +
    (idx + 1) +
    ' de 3">' +
    r
      .map(
        (a, j) =>
          '<button type="button" onclick="jump(' +
          j +
          ')" aria-label="Rodada ' +
          (j + 1) +
          (a.every(passed) ? ', concluída' : '') +
          '" aria-current="' +
          (idx === j ? 'step' : 'false') +
          '" class="orb ' +
          (idx === j ? 'current ' : '') +
          (a.every(passed) ? 'won' : '') +
          '"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z"/></svg></button>',
      )
      .join('<i></i>') +
    '</div>'
  get('board').innerHTML = art
  get('board').inert = win
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    (D.transfer ? 'Novo caso' : D.lab ? 'Laboratório' : 'Etapa') +
    ' ' +
    (list.indexOf(id) + 1) +
    ' de ' +
    list.length +
    '</span>'
  get('instruction').textContent = win
    ? openQ()
      ? detail
      : 'Sua resposta'
    : review
      ? 'Compare com a sua ideia.'
      : asking()
        ? D.ask.q
        : D.label ||
          {
            pieces: 'Use todas as peças. Confira as duas camadas.',
            justification: 'Conte como você pensou.',
          }[D.kind] ||
          (options.length ? 'Escolha a sua resposta.' : 'Qual é a sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Explicação guardada' : ans || 'Montagem conferida') +
      '</strong>'
    : asking()
      ? askButtons()
      : openQ()
        ? askDone() +
          '<textarea id="written" maxlength="4000" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
          esc(ans) +
          '</textarea>' +
          (review ? sample() : '')
        : options.length
          ? options
              .map(
                (x, j) =>
                  '<button class="' +
                  (ans === x ? 'on' : '') +
                  '" onclick="choose(' +
                  j +
                  ')">' +
                  x +
                  '</button>',
              )
              .join('')
          : D.kind === 'pieces'
            ? ''
            : '<input id="num" maxlength="160" autocomplete="off" inputmode="text" placeholder="Resposta" aria-label="Resposta" value="' +
              esc(ans) +
              '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  if (D.lab && activeLabs.has(D.i))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id})"),
    )
  enhance()
  get('check').classList.toggle('advancing', win)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Já comparei'
      : openQ() && !asking()
        ? 'Comparar'
        : 'Conferir'
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
}
function edit(o) {
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  Object.assign(S, o)
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  const t = unsaid(helps())
  S.helped = true
  remember(t)
  save()
  msg(t)
}
const unitNames = [
  ['mm', 'milímetro'],
  ['cm', 'centímetro'],
  ['m', 'metro'],
  ['km', 'quilômetro'],
  ['ml', 'mililitro'],
  ['l', 'litro'],
  ['g', 'grama'],
  ['kg', 'quilograma', 'quilo'],
  ['s', 'segundo'],
  ['min', 'minuto'],
  ['h', 'hora'],
  ['°', 'grau'],
]
const unitOf = (w) => unitNames.findIndex((m) => m.includes(w) || m.includes(w.replace(/s$/, '')))
// "R$ 108", "30 cm²", "12 livros", "20%", "2 248" e "1 1/2" também são respostas certas.
function plain(x) {
  const q = D.q.toLowerCase(),
    text = String(x)
      .trim()
      .replace(/\s+/g, ' ')
      .replaceAll('−', '-')
      .replace(/^R\$ ?/i, '')
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1'),
    mixed = text.match(/^(\d+) (\d+) ?\/ ?(\d+)$/),
    [, value, tail] = text.match(/^(-?\d[\d.,/ ]*?) ?([^\d.,/ ][^\d ]*)$/) || []
  if (mixed) return mixed[1] * mixed[3] + +mixed[2] + '/' + mixed[3]
  if (!tail) return text
  if (tail === '%') {
    if (/chance|probabilidade/.test(q)) return String(+(number(value) / 100).toFixed(12))
    return /qual[^?]*(percentual|porcentagem)/.test(q) ? value : text
  }
  const power = { '²': 2, '³': 3 }[tail.at(-1)] || 1,
    named = unitOf(tail.toLowerCase().replace(/[²³]$/, '')),
    words = q.match(/[a-zà-ú°]+/g).reverse(),
    asked = unitOf(words.find((w) => unitOf(w) >= 0) ?? ''),
    wanted = q.split(/(?<=[.!]) /).at(-1),
    size = /volume|cúbic|m³/.test(wanted)
      ? 3
      : /área|superfície|m²|metros? quadrad/.test(wanted)
        ? 2
        : 1
  if (named >= 0) return named === asked && power === size ? value : text
  return tail.length > 2 && q.includes(tail.toLowerCase()) ? value : text
}
function number(x) {
  const s = plain(x).replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
const onlyNumber = () =>
  /\/ *0+$/.test(plain(ans))
    ? 'Embaixo da fração não pode ficar zero.'
    : 'Escreva só o número, sem R$, % ou unidade. Ex.: 20 ou 3/4.'
// O que ainda falta para conferir, com o nome da coisa.
const missing = () => {
  if (String(ans).trim()) return ''
  get('answer').scrollIntoView({ block: 'nearest' })
  return options.length
    ? 'Escolha uma resposta antes de conferir.'
    : 'Escreva uma resposta antes de conferir.'
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (D.kind === 'justification') {
    if (asking()) return verifyAsk()
    const gap = unready(ans)
    if (gap) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(gap)
    }
    if (!review) {
      review = true
      draw()
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Compare a sua ideia com o exemplo e marque o que ela já tem.', 1)
    }
    if (unmarked()) return msg(unmarked())
    detail = D.e
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) return msg(missing())
    if (D.t === 'probabilidade' && !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim()))
      return msg(
        reworded([
          'Escreva a chance como fração, com a barra no meio. Ex.: 1/2.',
          'São dois números com a barra no meio. Depois da barra vai o total de peças.',
        ]),
      )
    if (!options.length && !Number.isFinite(number(ans))) return msg(onlyNumber())
    if (D.lab && (options.length ? ans !== expected : !equivalent(ans, expected)))
      return msg(mistake(slip()))
  }
  let labState
  if (D.lab) {
    labState = structuredClone(D.lab)
    for (const k in labState) labState[k] = S[k]
    if (D.i <= 9) {
      labState.first.painted = labState.first.pieces.map((_, i) => S.pa?.includes(i) ?? false)
      if (D.i === 8)
        labState.second.painted = labState.second.pieces.map((_, i) => S.pb?.includes(i) ?? false)
    }
    if (D.i === 15 || D.i === 16)
      labState.commands = S.commands.map((n) =>
        n === -1 ? 'L' : n === -2 ? 'R' : D.i === 15 ? 'F' : 'NESW'[n],
      )
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
    type: 'submit',
    id,
    answer: D.kind === 'justification' || options.length ? String(ans) : plain(ans),
    pieces: placement,
    labState,
    helped: !!S.helped,
  })
}
function result({ error, passed: accepted, lab, feedback }) {
  get('play').inert = false
  draw()
  if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
  // O recado de quem trocou uma conta conhecida vale mais que a dica geral.
  if (!accepted)
    return msg(mistake(D.lab ? slip() : /^Seu valor ficou/.test(feedback) ? '' : feedback))
  if (lab) activeLabs.add(D.i)
  const why = openQ() ? 'Sua explicação ficou guardada.' : D.lab ? labTalk().done : feedback
  const star =
    !passed(id) &&
    rounds(game)
      .find((a) => a.includes(id))
      .every((k) => k === id || passed(k))
  book.done[id] = true
  if (replay) {
    redone.add(id)
    storeReplay()
    if (lastStep()) {
      delete book.retests[game]
      replay = false
    }
  }
  win = true
  save()
  draw()
  document.querySelector('.side').scrollIntoView({ block: 'nearest' })
  msg(praise(star) + why, 2)
}
const sum = (a) => a.reduce((s, v) => s + v, 0),
  flex = (h) => '<div class="flex">' + h + '</div>',
  big = (h) => '<div class="formula">' + h + '</div>',
  btn = (h, f, on = false, at = '') =>
    '<button ' + at + ' onclick="' + f + '" class="' + (on ? 'on' : '') + '">' + h + '</button>',
  panel = (t, h, b = '') => '<div class="viz"><div class="cap">' + t + '</div>' + h + '</div>' + b,
  svg = (h) => '<svg class="model" viewBox="0 0 400 190" aria-hidden="true">' + h + '</svg>',
  line = (x, y, X, Y, c = 'var(--berry)', w = 3) =>
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    X +
    ' ' +
    Y +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round"/>',
  txt = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>',
  step = (k, l, v, min, max, d = 1) =>
    flex(
      btn(
        '−',
        'edit({' + k + ':' + (v - d) + '})',
        false,
        (v <= min ? 'disabled ' : '') + 'aria-label="Diminuir ' + l + '"',
      ) +
        '<b>' +
        l +
        ' ' +
        v +
        '</b>' +
        btn(
          '+',
          'edit({' + k + ':' + (v + d) + '})',
          false,
          (v >= max ? 'disabled ' : '') + 'aria-label="Aumentar ' + l + '"',
        ),
    ),
  dots = (n, c = 0, lab = '') =>
    range(n)
      .map((j) => '<span class="bead c' + c + '">' + lab + '</span>')
      .join(''),
  strip = (n, k = 'pa', weights = range(n).map(() => 1)) =>
    '<div class="strip2">' +
    weights
      .map((w, j) =>
        btn(
          '',
          "mark('" + k + "'," + j + ')',
          S[k]?.includes(j),
          'aria-label="Parte ' +
            (j + 1) +
            ' de ' +
            n +
            '" aria-pressed="' +
            !!S[k]?.includes(j) +
            '" style="flex:' +
            w +
            '"',
        ),
      )
      .join('') +
    '</div>',
  grid = (w, h, f) =>
    '<div class="lattice" style="--n:' +
    w +
    '">' +
    range(w * h)
      .map(f)
      .join('') +
    '</div>'
