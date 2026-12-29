/** Matemática do Construtor (9 a 10 anos): área e volta, temperatura, tabelas e gráficos. */
import {
  type Contas,
  fila,
  type Missao,
  type Parada,
  type Pergunta,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/* ══ 1. Horta quadriculada ══ */

const MALHA = { tipo: 'canteiro', modo: 'medir', colunas: 10, linhas: 8 } as const
const canteiro = (m: {
  nome: string
  fala: string
  largura: number
  altura: number
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Mude uma medida de cada vez e olhe a malha crescer.',
  apps: 'Laboratório, Calculadora',
  painel: MALHA,
  passos: [
    [
      'Acertar a largura',
      'Laboratório',
      `Comece pela largura: ${m.largura} quadradinhos.`,
      'A largura é o lado deitado. Toque no mais ou no menos.',
      `lado=${m.largura}`,
    ],
    [
      'Acertar a altura',
      'Laboratório',
      `Agora a altura: ${m.altura} quadradinhos.`,
      'A altura é o lado em pé. Cada toque no mais põe outra linha igual.',
      `lado=${m.largura} + altura=${m.altura}`,
    ],
    ['Responder', '', 'Olhe o canteiro pronto e responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: [`lado ${m.largura}`, `altura ${m.altura}`],
  confere: [
    ['lado', String(m.largura), `A largura precisa ter ${m.largura} quadradinhos.`],
    ['altura', String(m.altura), `A altura precisa ter ${m.altura} quadradinhos.`],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const umaHortaNaMalha = canteiro({
  nome: 'Uma horta na malha',
  fala: 'Construa um canteiro de 3 quadradinhos de largura por 2 de altura. Observe a volta e a parte de dentro.',
  largura: 3,
  altura: 2,
  pergunta: {
    texto: 'Qual é a área?',
    opcoes: ['5', '6', '10'],
    certa: 1,
    dica: 'Área é a parte de dentro. Conte os quadradinhos pintados, linha por linha.',
    enganos: {
      '5': 'Cinco é 3 mais 2, só a largura e a altura. Conte os quadradinhos de dentro.',
      '10': 'Dez é a volta, o lado de fora. A área é a parte de dentro.',
    },
    conta: (x) => x.area,
  },
  fim: 'São 2 linhas de 3 quadradinhos: 6 no total. A área conta a parte de dentro.',
})
const aCercaDaHorta = canteiro({
  nome: 'A cerca da horta',
  fala: 'Construa um canteiro de 5 quadradinhos de largura por 3 de altura. A equipe vai pôr uma cerca em volta dele.',
  largura: 5,
  altura: 3,
  pergunta: {
    texto: 'Quantos lados de quadradinho a cerca cobre?',
    opcoes: ['8', '15', '16'],
    certa: 2,
    dica: 'A cerca vai em volta. Some os quatro lados: dois de 5 e dois de 3.',
    enganos: {
      '8': 'Oito é um lado de 5 mais um lado de 3. A cerca dá a volta inteira.',
      '15': 'Quinze é a parte de dentro. A cerca fica do lado de fora.',
    },
    conta: (x) => x.volta,
  },
  fim: '5 mais 3 mais 5 mais 3 dá 16. A volta soma os lados de fora; a área conta o que está dentro.',
})
const aLinhaQueFalta = canteiro({
  nome: 'Plantar alface',
  fala: 'Construa um canteiro de 6 quadradinhos de largura por 4 de altura. Em cada quadradinho cabe 1 pé de alface.',
  largura: 6,
  altura: 4,
  pergunta: {
    texto: 'A equipe tem 20 mudas. Quantas faltam para encher o canteiro?',
    opcoes: ['4', '10', '24'],
    certa: 0,
    dica: 'Primeiro, descubra quantos pés cabem. Depois, compare com 20.',
    enganos: {
      '10': 'Dez é 6 mais 4. Para saber quantos pés cabem, conte a parte de dentro.',
      '24': 'Vinte e quatro é o que cabe. A equipe já tem 20 mudas.',
    },
    conta: (x) => x.area - 20,
  },
  fim: 'Cabem 4 linhas de 6, que são 24 pés. Com 20 mudas, faltam 4.',
})

const testar = (m: {
  nome: string
  fala: string
  /** Os formatos pedidos, com o lado maior primeiro. */
  formatos: [[number, number], [number, number]]
  pergunta: Pergunta
  fim: string
}): Missao => {
  const [[a, b], [c, d]] = m.formatos
  return {
    nome: m.nome,
    fala: m.fala,
    dica: 'Guarde cada formato na lista Já testei para comparar os dois.',
    apps: 'Laboratório, Calculadora',
    painel: { ...MALHA, testes: true },
    passos: [
      [
        `Testar ${a} por ${b}`,
        'Laboratório',
        `Faça um canteiro de ${a} por ${b} e guarde na lista.`,
        'Acerte a largura e a altura. Depois, toque em Guardar este teste.',
        `testou:${a}x${b}`,
      ],
      [
        `Testar ${c} por ${d}`,
        'Laboratório',
        `Agora faça ${c} por ${d} e guarde também.`,
        'Mude os dois lados antes de guardar.',
        `testou:${c}x${d}`,
      ],
      [
        'Responder',
        '',
        'Compare os dois na lista Já testei e responda embaixo.',
        m.pergunta.dica,
        'respondeu',
      ],
    ],
    faz: [`lado ${a}`, `altura ${b}`, 'teste', `lado ${c}`, `altura ${d}`, 'teste'],
    confere: [
      [`testou:${a}x${b}`, 'sim', `Falta guardar o canteiro de ${a} por ${b} na lista.`],
      [`testou:${c}x${d}`, 'sim', `Falta guardar o canteiro de ${c} por ${d} na lista.`],
    ],
    perguntas: [m.pergunta],
    fim: m.fim,
  }
}
const mesmaArea = testar({
  nome: 'Duas hortas de 12',
  fala: 'Dois canteiros têm 12 quadradinhos por dentro: 6 por 2 e 4 por 3. Teste os dois e compare a volta.',
  formatos: [
    [6, 2],
    [4, 3],
  ],
  pergunta: {
    texto: 'Qual deles gasta menos cerca?',
    opcoes: ['6 por 2', '4 por 3', 'Os dois gastam igual'],
    certa: 1,
    dica: 'Na lista, compare o número da volta. A parte de dentro é igual.',
    enganos: {
      '6 por 2': 'A volta de 6 por 2 é 16. Compare com a do outro na lista.',
      'Os dois gastam igual': 'A parte de dentro é igual. Olhe a volta de cada um.',
    },
    conta: ({ testados: [a, b] }) => (a && b && a.volta > b.volta ? '4 por 3' : '6 por 2'),
  },
  fim: 'As duas têm 12 por dentro, mas a volta é 16 em uma e 14 na outra. Mesma área pode ter voltas diferentes.',
})
const mesmaVolta = testar({
  nome: 'A mesma cerca',
  fala: 'A equipe tem cerca para uma volta de 16. Com ela dá para fazer 5 por 3 ou 7 por 1. Teste os dois e compare a parte de dentro.',
  formatos: [
    [5, 3],
    [7, 1],
  ],
  pergunta: {
    texto: 'Quantos quadradinhos a mais o maior canteiro tem?',
    opcoes: ['8', '15', '2'],
    certa: 0,
    dica: 'Na lista, veja a parte de dentro dos dois. Quanto falta de um para o outro?',
    enganos: {
      '15': 'Quinze é a parte de dentro do maior. A pergunta quer a diferença entre os dois.',
      '2': 'Dois é a diferença entre 5 e 7, que são lados. Compare a parte de dentro.',
    },
    conta: ({ testados: [a, b] }) => (a?.area ?? 0) - (b?.area ?? 0),
  },
  fim: 'Com a mesma cerca, 5 por 3 dá 15 e 7 por 1 dá 7. São 8 quadradinhos a mais só mudando o formato.',
})
const odobro = canteiro({
  nome: 'O dobro da largura',
  fala: 'O canteiro da turma tinha 4 de largura por 3 de altura. Agora a largura dobrou. Construa o novo canteiro.',
  largura: 8,
  altura: 3,
  pergunta: {
    texto: 'O que aconteceu com a parte de dentro?',
    opcoes: ['Aumentou 4', 'Dobrou', 'Ficou igual'],
    certa: 1,
    dica: 'Antes eram 3 linhas de 4. Agora são 3 linhas de quanto?',
    enganos: {
      'Aumentou 4': 'A largura aumentou 4, mas em todas as 3 linhas. Conte de novo.',
      'Ficou igual': 'Antes cabiam 12. Quantos cabem agora?',
    },
    conta: (x) => (x.area === 2 * 4 * 3 ? 'Dobrou' : ''),
  },
  fim: 'Eram 12 e agora são 24. Quando só a largura dobra, a parte de dentro dobra também.',
})
odobro.passos?.splice(0, 1, [
  'Dobrar a largura',
  'Laboratório',
  'A largura era 4 quadradinhos. Dobre e acerte no laboratório.',
  'O dobro de 4 é 4 mais 4.',
  'lado=8',
])
if (odobro.confere) odobro.confere[0] = ['lado', '8', 'A largura precisa ser o dobro de 4.']

const menosCerca = testar({
  nome: 'Dezoito quadradinhos',
  fala: 'A horta precisa de 18 quadradinhos por dentro. Teste 9 por 2 e 6 por 3. Cada lado de cerca custa R$ 2.',
  formatos: [
    [9, 2],
    [6, 3],
  ],
  pergunta: {
    texto: 'Quanto a equipe gasta na cerca mais barata?',
    opcoes: ['R$ 18', 'R$ 36', 'R$ 44'],
    certa: 1,
    dica: 'Ache a menor volta na lista. Depois, multiplique por 2 reais.',
    enganos: {
      'R$ 18': 'Dezoito é a menor volta. Cada pedaço dela custa R$ 2.',
      'R$ 44': 'Esse é o preço da cerca de 9 por 2. A outra usa menos.',
    },
    conta: (x) => Math.min(...x.testados.map((t) => t.volta)) * 2,
  },
  fim: 'O canteiro de 6 por 3 tem volta 18. A 2 reais cada pedaço, a cerca custa 36 reais.',
})
const oCaminho = canteiro({
  nome: 'Um caminho no meio',
  fala: 'Construa uma horta de 8 de largura por 5 de altura. Uma linha inteira vai virar caminho para as pessoas passarem.',
  largura: 8,
  altura: 5,
  pergunta: {
    texto: 'Quantos quadradinhos sobram para plantar?',
    opcoes: ['32', '39', '40'],
    certa: 0,
    dica: 'O caminho ocupa uma linha inteira. Quantos quadradinhos tem uma linha?',
    enganos: {
      '39': 'O caminho não é um quadradinho só. Ele vai de um lado ao outro da horta.',
      '40': 'Quarenta é a horta inteira. Falta tirar o caminho.',
    },
    conta: (x) => x.area - x.largura,
  },
  fim: 'A horta tem 40 quadradinhos e o caminho ocupa 8. Sobram 32 para plantar.',
})
const oMisterio: Missao = {
  nome: 'O canteiro misterioso',
  fala: 'Descubra o canteiro: a largura é 7 e a volta é 22. Construa e veja quantos quadradinhos cabem dentro.',
  dica: 'A largura já está dada. Mude só a altura e fique de olho na volta.',
  apps: 'Laboratório, Calculadora',
  painel: MALHA,
  passos: [
    [
      'Acertar a largura',
      'Laboratório',
      'A primeira pista é a largura: 7 quadradinhos.',
      'A largura é o lado deitado. Toque no mais até chegar a 7.',
      'lado=7',
    ],
    [
      'Achar a altura',
      'Laboratório',
      'A segunda pista é a volta: 22. Mude a altura até a volta chegar lá.',
      'A volta tem dois lados de 7. Quanto sobra para os outros dois?',
      'lado=7 + volta=22',
    ],
    [
      'Responder',
      '',
      'Você achou o canteiro! Conte a parte de dentro e responda embaixo.',
      'Conte as linhas. Cada uma tem 7 quadradinhos.',
      'respondeu',
    ],
  ],
  faz: ['lado 7', 'altura 4'],
  confere: [
    ['lado', '7', 'A largura do canteiro é 7. Acerte esse lado primeiro.'],
    ['volta', '22', 'A volta ainda não é 22. Mude a altura e veja o número mudar.'],
  ],
  perguntas: [
    {
      texto: 'Quantos quadradinhos cabem dentro?',
      opcoes: ['11', '22', '28'],
      certa: 2,
      dica: 'Multiplique as linhas pela largura.',
      enganos: {
        '11': 'Onze é a largura mais a altura. Conte a parte de dentro.',
        '22': 'Vinte e dois é a volta. A pergunta é sobre a parte de dentro.',
      },
      conta: (x) => x.area,
    },
  ],
  fim: 'Dois lados de 7 gastam 14 da volta. Sobram 8 para os outros dois: 4 cada. E 4 linhas de 7 são 28.',
}

/* ══ 2. Diário do clima ══ */

type Dia = [nome: string, min: number, max: number]
const clima = (m: {
  nome: string
  fala: string
  dias: Dia[]
  /** O dia que fica aberto no fim. */
  dia: number
  qual?: string
  pergunta: Pergunta
  erroDoDia: string
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Variação é quanto a temperatura andou: da mais baixa até a mais alta.',
  apps: 'Laboratório, Calculadora',
  painel: {
    tipo: 'clima',
    modo: 'faixas',
    dias: m.dias.map(([nome, min, max]) => ({ nome, min, max })),
  },
  passos: [
    [
      m.dias.some(([n]) => /dia|sábado|domingo|feira|terça|quarta|quinta|sexta|segunda/i.test(n))
        ? 'Abrir cada dia'
        : 'Abrir cada lugar',
      'Laboratório',
      'Toque em cada nome e veja a temperatura mais baixa, a mais alta e a variação.',
      'Os nomes ficam no alto do laboratório. Abra todos.',
      m.dias.map((_, i) => `linha:${i}`).join(' + '),
    ],
    [
      'Comparar e responder',
      '',
      `${m.qual ?? 'Deixe aberto o dia em que a temperatura mais variou.'} Depois, responda.`,
      'A barra mais comprida é a da maior variação. Não é a que está mais no alto.',
      'respondeu',
    ],
  ],
  faz: [...m.dias.map((_, i) => `linha ${i}`), `linha ${m.dia}`],
  confere: [
    ...m.dias.map(
      ([nome], i) =>
        [`linha:${i}`, 'sim', `Falta abrir ${nome} para comparar.`] as [string, string, string],
    ),
    ['linha', String(m.dia), m.erroDoDia],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})
const NAO_E_A_MAIOR =
  'O nome aberto não é o da maior variação. Compare o tamanho das barras, e não a altura delas.'

const maiorVariacao = clima({
  nome: 'A maior variação',
  fala: 'Compare as temperaturas dos três dias. Deixe aberto o dia em que a temperatura mais variou.',
  dias: [
    ['Segunda', 16, 20],
    ['Terça', 14, 21],
    ['Quarta', 22, 25],
  ],
  dia: 1,
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'Quantos graus a terça variou?',
    opcoes: ['4', '7', '21'],
    certa: 1,
    dica: 'Vá da mais baixa até a mais alta: de 14 até 21.',
    enganos: {
      '4': 'Quatro foi a variação da segunda. Abra a terça.',
      '21': 'Vinte e um é a mais alta da terça. Quanto ela subiu desde 14?',
    },
    conta: (x) => x.variou(1),
  },
  fim: 'A terça foi de 14 a 21 graus: variou 7. A quarta foi mais quente, mas mudou menos.',
})
const fimDeSemana = clima({
  nome: 'O fim de semana',
  fala: 'A equipe vai acampar. Descubra em que dia a temperatura mais muda e deixe esse dia aberto.',
  dias: [
    ['Sexta', 21, 24],
    ['Sábado', 10, 14],
    ['Domingo', 16, 26],
  ],
  dia: 2,
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'Que roupa levar no domingo?',
    opcoes: ['Só casaco', 'Só camiseta', 'Casaco e camiseta'],
    certa: 2,
    dica: 'No domingo faz 16 graus na parte fria e 26 na parte quente.',
    enganos: {
      'Só casaco': 'À tarde chega a 26 graus. Só casaco vai dar calor.',
      'Só camiseta': 'De manhã faz 16 graus. Só camiseta vai dar frio.',
    },
  },
  fim: 'O domingo vai de 16 a 26 graus. Quando a variação é grande, a equipe se prepara para o frio e para o calor.',
})
const quemMudouMenos = clima({
  nome: 'O dia mais parado',
  fala: 'A tinta da placa pede um dia em que a temperatura quase não muda. Ache o dia de menor variação e deixe esse dia aberto.',
  dias: [
    ['Segunda', 11, 20],
    ['Terça', 16, 21],
    ['Quarta', 22, 25],
  ],
  dia: 2,
  qual: 'Deixe aberto o dia em que a temperatura menos variou.',
  erroDoDia: 'Este dia varia mais do que outro. Procure a barra mais curta.',
  pergunta: {
    texto: 'Quantos graus a segunda variou a mais do que a quarta?',
    opcoes: ['3', '6', '9'],
    certa: 1,
    dica: 'Ache a variação da segunda e a da quarta. Depois, compare as duas.',
    enganos: {
      '3': 'Três é a variação da quarta. Quanto falta para a da segunda?',
      '9': 'Nove é a variação da segunda. Falta comparar com a da quarta.',
    },
    conta: (x) => x.variou(0) - x.variou(2),
  },
  fim: 'A quarta foi a mais quente e a que menos mudou: só 3 graus. A segunda mudou 9, que são 6 a mais.',
})
const quemMudouMenosDica = quemMudouMenos.passos?.[1]
if (quemMudouMenosDica)
  quemMudouMenosDica[3] = 'Desta vez, procure a barra mais curta. Ela pode estar bem no alto.'

const tresCidades = clima({
  nome: 'Serra, praia e sertão',
  fala: 'Compare um dia em três lugares do Brasil. Deixe aberto o lugar em que a temperatura mais varia.',
  dias: [
    ['Serra', 6, 15],
    ['Praia', 23, 29],
    ['Sertão', 19, 34],
  ],
  dia: 2,
  qual: 'Deixe aberto o lugar em que a temperatura mais variou.',
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'À noite, qual é a diferença entre a praia e a serra na temperatura mais baixa?',
    opcoes: ['6 graus', '14 graus', '17 graus'],
    certa: 2,
    dica: 'Use só a temperatura mais baixa dos dois lugares.',
    enganos: {
      '6 graus':
        'Seis é a mais baixa da serra, e também a variação da praia. Compare as duas mais baixas.',
      '14 graus': 'Catorze compara as mais altas. A pergunta fala da mais baixa.',
    },
    conta: (x) => x.min(1) - x.min(0),
  },
  fim: 'O sertão varia 15 graus num dia só. Na mais baixa, a praia tem 23 e a serra tem 6: são 17 de diferença.',
})
const aPrevisao = clima({
  nome: 'A previsão de quinta',
  fala: 'Na quinta, a mais baixa será 13 graus, e a variação será igual à maior dos três dias. Ache o dia da maior variação e deixe aberto.',
  dias: [
    ['Segunda', 15, 22],
    ['Terça', 12, 21],
    ['Quarta', 18, 23],
  ],
  dia: 1,
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'Qual será a mais alta da quinta?',
    opcoes: ['20 graus', '21 graus', '22 graus'],
    certa: 2,
    dica: 'Comece em 13 e suba o mesmo que o dia de maior variação subiu.',
    enganos: {
      '20 graus': 'De 13 a 20 são 7, a variação da segunda. Procure a maior das três.',
      '21 graus': 'Vinte e um é a mais alta da terça. A quinta começa em 13, e não em 12.',
    },
    conta: (x) => 13 + Math.max(x.variou(0), x.variou(1), x.variou(2)),
  },
  fim: 'A terça variou 9 graus. Então a quinta sai de 13, sobe 9 e chega a 22.',
})
const oAquario = clima({
  nome: 'O aquário da sala',
  fala: 'Os peixes ficam bem entre 22 e 27 graus. Veja a água em três dias e deixe aberto o dia em que ela saiu dessa faixa.',
  dias: [
    ['Segunda', 22, 26],
    ['Terça', 23, 27],
    ['Quarta', 19, 25],
  ],
  dia: 2,
  qual: 'Deixe aberto o dia em que a água saiu da faixa de 22 a 27 graus.',
  erroDoDia:
    'Neste dia a água ficou entre 22 e 27 graus. Confira a mais baixa e a mais alta dos outros.',
  pergunta: {
    texto: 'O que aconteceu na quarta?',
    opcoes: [
      'A água esfriou demais: 3 graus abaixo',
      'A água esquentou demais: 2 graus acima',
      'A água ficou na faixa',
    ],
    certa: 0,
    dica: 'Compare a mais baixa da quarta com 22.',
    enganos: {
      'A água esquentou demais: 2 graus acima':
        'A mais alta da quarta foi 25, dentro da faixa. E a mais baixa?',
      'A água ficou na faixa':
        'A mais baixa da quarta foi 19. Os peixes precisam de pelo menos 22.',
    },
    conta: (x) => (22 - x.min(2) === 3 ? 'A água esfriou demais: 3 graus abaixo' : ''),
  },
  fim: 'Na quarta a água chegou a 19 graus, 3 abaixo do que os peixes precisam. A temperatura mais baixa também conta.',
})
const oAquarioDica = oAquario.passos?.[1]
if (oAquarioDica)
  oAquarioDica[3] =
    'Olhe a mais baixa e a mais alta de cada dia. Alguma passou de 27 ou ficou abaixo de 22?'

const cincoDias = clima({
  nome: 'A semana da feira',
  fala: 'Compare os cinco dias da feira de ciências. Deixe aberto o dia em que a temperatura mais variou.',
  dias: [
    ['Segunda', 17, 25],
    ['Terça', 18, 24],
    ['Quarta', 15, 26],
    ['Quinta', 20, 29],
    ['Sexta', 21, 28],
  ],
  dia: 2,
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'Em quantos dias a temperatura variou 8 graus ou mais?',
    opcoes: ['2', '3', '4'],
    certa: 1,
    dica: 'Anote a variação de cada dia e conte as que têm 8 ou mais. O 8 também vale.',
    enganos: {
      '2': 'Faltou um dia. “8 ou mais” inclui o dia que variou 8 certinho.',
      '4': 'Um desses variou 6 ou 7. Confira a terça e a sexta.',
    },
    conta: (x) => [0, 1, 2, 3, 4].filter((i) => x.variou(i) >= 8).length,
  },
  fim: 'Segunda variou 8, quarta 11 e quinta 9: três dias. A sexta foi quente, mas variou só 7.',
})
const meioGrau = clima({
  nome: 'Meio grau',
  fala: 'O termômetro novo mostra a metade do grau. Compare os três dias e deixe aberto o de maior variação.',
  dias: [
    ['Segunda', 17.5, 24],
    ['Terça', 18, 23.5],
    ['Quarta', 16.5, 22],
  ],
  dia: 0,
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'Quanto a segunda variou?',
    opcoes: ['6 graus', '6,5 graus', '7,5 graus'],
    certa: 1,
    dica: 'De 17,5 até 18 é meio grau. Depois, vá de 18 até 24.',
    enganos: {
      '6 graus': 'De 18 a 24 são 6. Faltou o meio grau do começo.',
      '7,5 graus': 'Vá por partes: de 17,5 a 18, e de 18 a 24.',
    },
    conta: (x) => x.variou(0),
  },
  fim: 'De 17,5 a 18 é meio grau. De 18 a 24 são 6. A variação foi de 6,5 graus.',
})
const osDoisTermometros = clima({
  nome: 'Sombra e sol',
  fala: 'Quatro termômetros ficaram em lugares diferentes do pátio. Deixe aberto o lugar em que a temperatura mais variou.',
  dias: [
    ['Sala', 22, 25],
    ['Sombra', 18, 26],
    ['Terra', 16, 30],
    ['Cimento', 17, 35],
  ],
  dia: 3,
  qual: 'Deixe aberto o lugar em que a temperatura mais variou.',
  erroDoDia: NAO_E_A_MAIOR,
  pergunta: {
    texto: 'O cimento variou quantas vezes a variação da sala?',
    opcoes: ['3 vezes', '6 vezes', '15 vezes'],
    certa: 1,
    dica: 'A sala variou 3 graus. Quantos grupos de 3 cabem na variação do cimento?',
    enganos: {
      '3 vezes': 'Três é a variação da sala. Veja quantas vezes ela cabe na do cimento.',
      '15 vezes':
        'Quinze é a diferença entre as duas. A pergunta quer quantas vezes uma cabe na outra.',
    },
    conta: (x) => x.variou(3) / x.variou(0),
  },
  fim: 'O cimento variou 18 graus e a sala, 3. O 3 cabe 6 vezes no 18. Dentro da sala a temperatura muda bem menos.',
})

/* ══ 3. A pesquisa dos sabores ══ */

export const votar = (m: {
  nome: string
  fala: string
  opcoes: string[]
  votos: number[]
  ja?: number[]
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Leia a resposta no alto e toque no mesmo nome. Cada voto aumenta uma barra.',
  apps: 'Laboratório, Calculadora',
  painel: {
    tipo: 'votos',
    modo: 'barras',
    opcoes: m.opcoes.map((nome) => ({ nome })),
    ja: m.ja ?? [],
    fila: fila(m.votos),
  },
  passos: [
    [
      'Registrar as respostas',
      'Laboratório',
      'Leia cada resposta e registre na opção com o mesmo nome.',
      'A resposta de agora fica em destaque. Vá uma de cada vez até o fim.',
      'contou',
    ],
    [
      'Responder',
      '',
      'Todas as respostas já estão nas barras. Responda embaixo.',
      m.pergunta.dica,
      'respondeu',
    ],
  ],
  faz: m.votos.map((v) => `voto ${v}`),
  confere: [['contou', 'sim', 'Ainda há respostas para registrar.']],
  perguntas: [m.pergunta],
  fim: m.fim,
})
export const planilha = (m: {
  nome: string
  fala: string
  titulo: string
  colunas: string[]
  linhas: [string, ...number[]][]
  coluna?: number
  comandos?: ('grafico' | 'ordem' | 'soma' | 'media')[]
  passos?: Missao['passos']
  faz?: string[]
  confere?: Missao['confere']
  pergunta: Pergunta
  fim: string
}): Missao => {
  const c = m.coluna ?? 1
  return {
    nome: m.nome,
    fala: m.fala,
    dica: 'As fichas mostram os números. A tabela põe cada um na sua linha.',
    apps: 'Planilha, Calculadora',
    painel: {
      tipo: 'tabela',
      titulo: m.titulo,
      colunas: m.colunas,
      linhas: m.linhas.map(([nome, ...valores]) => ({ nome, valores })),
      preencher: 'escrever',
      coluna: c,
      comandos: m.comandos ?? ['grafico', 'ordem', 'soma'],
    },
    passos: [
      [
        'Preencher a tabela',
        'Planilha',
        'Passe o número de cada ficha para a linha com o mesmo nome.',
        'Toque na célula vazia e escreva o número. Confira o nome da linha.',
        'tabela',
      ],
      ...(m.passos ?? [
        [
          'Fazer o gráfico',
          'Planilha',
          'Agora toque em Gráfico de barras e compare o tamanho delas.',
          'O botão do gráfico fica no alto da planilha.',
          'tabela + grafico=2',
        ],
      ]),
      ['Responder', '', 'Olhe a tabela e responda embaixo.', m.pergunta.dica, 'respondeu'],
    ] as NonNullable<Missao['passos']>,
    faz: [...m.linhas.map((l, i) => `cel:${i} ${l[c]}`), ...(m.faz ?? ['grafico 2'])],
    confere: [
      ...m.linhas.map(
        (l, i) =>
          [`cel:${i}`, String(l[c]), `Confira a linha ${l[0]}: o número não é o da ficha.`] as [
            string,
            string,
            string,
          ],
      ),
      ...(m.confere ?? [
        ['grafico', '2', 'Falta tocar em Gráfico de barras.'] as [string, string, string],
      ]),
    ],
    perguntas: [m.pergunta],
    fim: m.fim,
  }
}
const maior = (nomes: string[]) => (x: Contas) =>
  nomes[x.coluna().indexOf(Math.max(...x.coluna()))] ?? ''
const SABORES = ['Coco', 'Uva', 'Manga']

const umaResposta = votar({
  nome: 'Uma resposta de cada vez',
  fala: 'Registre cada resposta na opção do sabor escolhido. No fim, conte quantas crianças responderam.',
  opcoes: SABORES,
  votos: [0, 1, 2, 1, 0, 2, 1],
  pergunta: {
    texto: 'Quantas crianças responderam?',
    opcoes: ['3', '7', '8'],
    certa: 1,
    dica: 'Some os números das três barras.',
    enganos: {
      '3': 'Três é a quantidade de sabores, e também os votos da uva. Some todas as barras.',
      '8': 'Conte de novo: 2 de coco, 3 de uva e 2 de manga.',
    },
    conta: (x) => x.todos,
  },
  fim: 'Foram 2 de coco, 3 de uva e 2 de manga: 7 crianças. Cada resposta entrou uma vez só.',
})
const doPapelATabela = planilha({
  nome: 'Os sucos da feira',
  fala: 'Passe os números das fichas para a tabela. Depois, faça o gráfico e responda.',
  titulo: 'Sucos vendidos',
  colunas: ['Sabor', 'Copos'],
  linhas: [
    ['Coco', 6],
    ['Uva', 5],
    ['Manga', 2],
  ],
  pergunta: {
    texto: 'Que sabor vendeu mais?',
    opcoes: ['Coco', 'Uva', 'Manga'],
    certa: 0,
    dica: 'Procure a barra mais alta.',
    enganos: {
      Uva: 'A barra da uva chega a 5. Há uma mais alta.',
      Manga: 'A manga tem a menor barra. A pergunta quer a maior.',
    },
    conta: maior(SABORES),
  },
  fim: 'O coco vendeu 6 copos. No gráfico, a resposta aparece antes mesmo de ler os números.',
})
const visitasDoDia = planilha({
  nome: 'As visitas do dia',
  fala: 'Passe para a tabela quantas visitas a reserva teve em cada turno. Faça o gráfico e compare.',
  titulo: 'Visitas de hoje',
  colunas: ['Turno', 'Visitas'],
  linhas: [
    ['Manhã', 12],
    ['Tarde', 21],
    ['Noite', 15],
  ],
  pergunta: {
    texto: 'A tarde teve quantas visitas a mais do que a manhã?',
    opcoes: ['9', '21', '33'],
    certa: 0,
    dica: 'Compare as duas barras: quanto a da tarde passa da outra?',
    enganos: {
      '21': 'Vinte e um é o total da tarde. A pergunta quer a diferença.',
      '33': 'Você juntou as duas. A pergunta quer saber quanto uma passa da outra.',
    },
    conta: (x) => x.celula(1) - x.celula(0),
  },
  fim: 'De 12 até 21 são 9. A tarde teve 9 visitas a mais do que a manhã.',
})

const aDiferenca = votar({
  nome: 'Quanto a mais?',
  fala: 'A turma escolheu o suco da festa. Registre as dez respostas e compare os sabores.',
  opcoes: SABORES,
  votos: [1, 0, 1, 2, 1, 1, 0, 2, 1, 1],
  pergunta: {
    texto: 'A uva teve quantos votos a mais do que os outros dois juntos?',
    opcoes: ['2', '4', '6'],
    certa: 0,
    dica: 'Junte os votos de coco e de manga. Depois, compare com os de uva.',
    enganos: {
      '4': 'Quatro é coco e manga juntos, ou a uva menos um só deles. Compare a uva com os dois juntos.',
      '6': 'Seis é o total da uva. Falta comparar com os outros dois.',
    },
    conta: (x) => x.votos(1) - x.votos(0) - x.votos(2),
  },
  fim: 'Coco e manga juntos têm 4 votos. A uva tem 6, que são 2 a mais. Ela tem mais da metade.',
})
const semanaDosSucos = planilha({
  nome: 'Quantos copos ao todo?',
  fala: 'Passe as vendas de cada dia para a tabela. Use Somar para achar o total e responda.',
  titulo: 'Copos vendidos',
  colunas: ['Dia', 'Copos'],
  linhas: [
    ['Segunda', 18],
    ['Terça', 25],
    ['Quarta', 14],
    ['Quinta', 23],
  ],
  passos: [
    [
      'Somar a coluna',
      'Planilha',
      'Agora toque em Somar para juntar os quatro dias.',
      'O botão Somar fica no alto da planilha.',
      'tabela + soma:usou',
    ],
  ],
  faz: ['soma sim'],
  confere: [['soma:usou', 'sim', 'Falta tocar em Somar para ver o total.']],
  pergunta: {
    texto: 'A meta era vender 100 copos. Quantos faltaram?',
    opcoes: ['20', '25', '80'],
    certa: 0,
    dica: 'Veja o total na planilha. Quanto falta dele até 100?',
    enganos: {
      '25': 'Vinte e cinco é o melhor dia. Compare o total da semana com a meta.',
      '80': 'Oitenta foi o que venderam. A pergunta quer o que faltou.',
    },
    conta: (x) => 100 - x.soma(),
  },
  fim: 'Os quatro dias somam 80 copos. Para chegar a 100, faltaram 20.',
})
const emOrdem = planilha({
  nome: 'Do maior para o menor',
  fala: 'Passe as votações dos bichos para a tabela. Ponha o maior primeiro e veja quem ficou no meio.',
  titulo: 'Bicho preferido',
  colunas: ['Bicho', 'Votos'],
  linhas: [
    ['Garça', 17],
    ['Quati', 29],
    ['Tamanduá', 21],
    ['Onça', 34],
    ['Capivara', 26],
  ],
  passos: [
    [
      'Pôr em ordem',
      'Planilha',
      'Agora toque em Maior primeiro. As linhas mudam de lugar.',
      'O botão Maior primeiro fica no alto da planilha.',
      'tabela + ordem:usou',
    ],
  ],
  faz: ['ordem sim'],
  confere: [['ordem:usou', 'sim', 'Falta tocar em Maior primeiro.']],
  pergunta: {
    texto: 'Que bicho ficou em terceiro lugar?',
    opcoes: ['Tamanduá', 'Capivara', 'Quati'],
    certa: 1,
    dica: 'Com o maior primeiro, conte três linhas de cima para baixo.',
    enganos: {
      Tamanduá: 'Nas fichas ele é o terceiro. Na ordem dos votos, o lugar muda.',
      Quati: 'O quati ficou em segundo. Desça mais uma linha.',
    },
    conta: (x) => {
      const nomes = ['Garça', 'Quati', 'Tamanduá', 'Onça', 'Capivara']
      const v = x.coluna()
      return nomes[v.indexOf([...v].sort((a, b) => b - a)[2] ?? 0)] ?? ''
    },
  },
  fim: 'Onça 34, quati 29, capivara 26. Em ordem, dá para ver o lugar de cada um sem procurar.',
})

const metadeDosVotos = votar({
  nome: 'Que parte escolheu manga?',
  fala: 'Doze crianças já responderam antes do recreio. Registre as oito que faltam e veja que parte da turma escolheu manga.',
  opcoes: SABORES,
  ja: [3, 4, 5],
  votos: [2, 0, 2, 1, 2, 2, 0, 2],
  pergunta: {
    texto: 'Que parte da turma escolheu manga?',
    opcoes: ['Um quarto', 'Metade', 'Todos'],
    certa: 1,
    dica: 'Quantos votos há ao todo? E quantos são de manga?',
    enganos: {
      'Um quarto':
        'Um quarto de 20 são 5, os votos antes do recreio. Conte também os que chegaram depois.',
      Todos: 'Coco e uva também têm votos. Compare a manga com o total.',
    },
    conta: (x) => (x.votos(2) * 2 === x.todos ? 'Metade' : ''),
  },
  fim: 'São 20 votos, e 10 são de manga. Dez é a metade de vinte.',
})
const doisDias = planilha({
  nome: 'Sábado e domingo',
  fala: 'A tabela já tem as visitas de sábado. Passe as de domingo, faça o gráfico e compare os dois dias.',
  titulo: 'Visitas da reserva',
  colunas: ['Turno', 'Sábado', 'Domingo'],
  linhas: [
    ['Manhã', 14, 18],
    ['Tarde', 32, 25],
    ['Noite', 9, 6],
  ],
  coluna: 2,
  pergunta: {
    texto: 'Em que turno o domingo teve mais visitas do que o sábado?',
    opcoes: ['Manhã', 'Tarde', 'Noite'],
    certa: 0,
    dica: 'Leia uma linha de cada vez e compare o sábado com o domingo.',
    enganos: {
      Tarde: 'A tarde tem o maior número do domingo, mas o sábado teve ainda mais.',
      Noite: 'À noite foram 9 no sábado e 6 no domingo. O domingo teve menos.',
    },
    conta: (x) =>
      ['Manhã', 'Tarde', 'Noite'].filter((_, i) => x.celula(i, 1) > x.celula(i, 0)).join(),
  },
  fim: 'De manhã foram 14 no sábado e 18 no domingo. Ler linha por linha compara os dois dias em cada turno.',
})
const aMedia = planilha({
  nome: 'A linha que falta',
  fala: 'A cantina vendeu 90 lanches em quatro turmas. Passe os números das três fichas, some e descubra quanto a turma D comprou.',
  titulo: 'Lanches por turma',
  colunas: ['Turma', 'Lanches'],
  linhas: [
    ['Turma A', 27],
    ['Turma B', 19],
    ['Turma C', 21],
  ],
  passos: [
    [
      'Somar as três',
      'Planilha',
      'Agora toque em Somar para juntar as três turmas.',
      'O botão Somar fica no alto da planilha.',
      'tabela + soma:usou',
    ],
  ],
  faz: ['soma sim'],
  confere: [['soma:usou', 'sim', 'Falta tocar em Somar para ver as três juntas.']],
  pergunta: {
    texto: 'Quantos lanches a turma D comprou?',
    opcoes: ['23', '33', '67'],
    certa: 0,
    dica: 'O total das quatro é 90. Quanto falta depois de juntar as três?',
    enganos: {
      '33': 'Confira a conta: de 67 até 70 são 3, e de 70 até 90 são 20.',
      '67': 'Sessenta e sete é o total das três turmas. A turma D completa os 90.',
    },
    conta: (x) => 90 - x.soma(),
  },
  fim: 'As três turmas somam 67. Para chegar a 90, faltam 23: é o que a turma D comprou.',
})

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'Horta quadriculada',
    sobre: 'Construir canteiros na malha e comparar a volta com a parte de dentro.',
    aprende: 'Calcular área e contorno na malha e perceber que uma medida muda sem mudar a outra.',
    casa: 'Perguntem juntos: com a mesma cerca, que formato de canteiro dá mais espaço para plantar?',
    bncc: ['EF04MA21', 'EF05MA20', 'EF05MA20'],
    niveis: [
      [umaHortaNaMalha, aCercaDaHorta, aLinhaQueFalta],
      [mesmaArea, mesmaVolta, odobro],
      [menosCerca, oCaminho, oMisterio],
    ],
  },
  {
    nome: 'Diário do clima',
    sobre: 'Ler a temperatura mais baixa e a mais alta e comparar a variação entre dias e lugares.',
    aprende: 'Calcular a variação da temperatura e usar o resultado para decidir.',
    casa: 'Olhem a previsão do tempo de amanhã e calculem quantos graus a temperatura vai variar.',
    bncc: ['EF04MA24', 'EF04MA23', 'EF05MA24'],
    niveis: [
      [maiorVariacao, fimDeSemana, quemMudouMenos],
      [tresCidades, aPrevisao, oAquario],
      [cincoDias, meioGrau, osDoisTermometros],
    ],
  },
  {
    nome: 'A pesquisa dos sabores',
    sobre: 'Registrar respostas, montar tabelas e ler gráficos de barras.',
    aprende: 'Organizar dados em tabela e gráfico e tirar conclusões comparando os números.',
    casa: 'Façam uma pesquisa curta com a família: cada um escolhe uma fruta, e a criança conta o resultado.',
    bncc: ['EF04MA27', 'EF05MA24', 'EF05MA25'],
    niveis: [
      [umaResposta, doPapelATabela, visitasDoDia],
      [aDiferenca, semanaDosSucos, emOrdem],
      [metadeDosVotos, doisDias, aMedia],
    ],
  },
]
