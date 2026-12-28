/**
 * Matemática do Explorador (7 a 8 anos): linhas iguais na malha, dias da semana e tabelas da turma.
 * As contas são as do 2º e do 3º ano: juntar, tirar, comparar, dobro, metade, terça parte e partes iguais.
 */
import {
  fila,
  type Missao,
  type Parada,
  type Pergunta,
} from '../../../../aulas-interativas-tecnico/computador/missao'

/* ══ 1. Um jardim na malha ══ */

const jardim = (m: {
  nome: string
  fala: string
  largura: number
  altura: number
  /** O que o Zappy diz em cada medida; sem isso, ele diz o número. */
  pedido?: { largura?: string; altura?: string; dica?: string }
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Mude uma medida de cada vez e olhe o jardim crescer.',
  apps: 'Laboratório',
  painel: { tipo: 'canteiro', modo: 'medir', colunas: 10, linhas: 6 },
  passos: [
    [
      'Acertar a largura',
      'Laboratório',
      m.pedido?.largura ?? `Comece pela largura: ${m.largura} quadradinhos.`,
      'A largura é o lado deitado. Toque no mais ou no menos.',
      `lado=${m.largura}`,
    ],
    [
      'Acertar a altura',
      'Laboratório',
      m.pedido?.altura ?? `Agora a altura: ${m.altura} quadradinhos.`,
      m.pedido?.dica ?? 'A altura é o lado em pé. Cada toque no mais põe outra linha igual.',
      `lado=${m.largura} + altura=${m.altura}`,
    ],
    ['Responder', '', 'O jardim está pronto! Responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: [`lado ${m.largura}`, `altura ${m.altura}`],
  confere: [
    ['lado', String(m.largura), 'A largura ainda não é a do pedido. Conte o lado deitado.'],
    ['altura', String(m.altura), 'A altura ainda não é a do pedido. Conte o lado em pé.'],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const quatroPorTres = jardim({
  nome: 'Quatro por três',
  fala: 'Faça um jardim de 4 quadradinhos de largura e 3 de altura. Quantos quadradinhos ele tem?',
  largura: 4,
  altura: 3,
  pergunta: {
    texto: 'Quantos quadradinhos?',
    opcoes: ['7', '12', '14'],
    certa: 1,
    dica: 'Conte uma linha. Depois, veja quantas linhas iguais existem.',
    enganos: {
      '7': 'Sete é 4 mais 3, só os dois lados. Conte os quadradinhos de dentro.',
      '14': 'Catorze é a volta do jardim. Conte os quadradinhos de dentro.',
    },
    conta: (x) => x.area,
  },
  fim: 'São 3 linhas de 4 quadradinhos: 4 mais 4 mais 4 dá 12.',
})

const duasFileiras = jardim({
  nome: 'Duas fileiras de alface',
  fala: 'Faça um canteiro de 5 quadradinhos de largura e 2 de altura. Cada quadradinho leva um pé de alface.',
  largura: 5,
  altura: 2,
  pergunta: {
    texto: 'Quantos pés de alface cabem?',
    opcoes: ['7', '10', '15'],
    certa: 1,
    dica: 'Cada fileira leva 5. Quantas fileiras o canteiro tem?',
    enganos: {
      '7': 'Sete é 5 mais 2. Mas cada fileira tem 5 pés. Conte as duas.',
      '15': 'Quinze são três fileiras de 5. Quantas fileiras há no canteiro?',
    },
    conta: (x) => x.area,
  },
  fim: 'Duas fileiras de 5 são 10 pés de alface. É o dobro de 5.',
})

const oJardimQuadrado = jardim({
  nome: 'O jardim quadrado',
  fala: 'Faça um jardim quadrado com 3 quadradinhos de largura. No quadrado, os lados são iguais.',
  largura: 3,
  altura: 3,
  pedido: {
    altura: 'Agora a altura. Lembre: no quadrado, os lados são iguais.',
    dica: 'Compare o lado em pé com o lado deitado. Eles precisam ter o mesmo tamanho.',
  },
  pergunta: {
    texto: 'Quantos quadradinhos?',
    opcoes: ['6', '9', '12'],
    certa: 1,
    dica: 'Conte uma linha. Depois, conte todas as linhas.',
    enganos: {
      '6': 'Seis são só duas linhas de 3. Quantas linhas o quadrado tem?',
      '12': 'Doze são os lados somados, a volta. Conte os quadradinhos de dentro.',
    },
    conta: (x) => x.area,
  },
  fim: 'Largura 3 e altura 3: três linhas de 3, que dão 9.',
})

const oDobro = jardim({
  nome: 'O dobro do jardim',
  fala: 'O jardim de Debinha tem 4 de largura e 2 de altura: 8 quadradinhos. Faça outro igual, com o dobro da altura.',
  largura: 4,
  altura: 4,
  pedido: {
    largura: 'O novo jardim tem a mesma largura do jardim de Debinha: 4.',
    altura: 'A altura era 2. Agora ela precisa ser o dobro.',
    dica: 'O dobro é a mesma quantidade duas vezes. Quanto é 2 mais 2?',
  },
  pergunta: {
    texto: 'Quantos quadradinhos tem agora?',
    opcoes: ['8', '10', '16'],
    certa: 2,
    dica: 'Antes eram 8. O jardim novo cabe dois jardins de Debinha.',
    enganos: {
      '8': 'Oito é o jardim de Debinha. O seu ficou maior. Conte de novo.',
      '10': 'Dez é 8 mais 2. O jardim cresceu duas linhas inteiras.',
    },
    conta: (x) => x.area,
  },
  fim: 'O dobro da altura dá o dobro de quadradinhos: 8 mais 8 são 16.',
})

const oBancoNoJardim = jardim({
  nome: 'Um banco no jardim',
  fala: 'Faça um jardim de 5 de largura e 4 de altura. Um banco vai ocupar 2 quadradinhos dele.',
  largura: 5,
  altura: 4,
  pergunta: {
    texto: 'Quantos sobram para as flores?',
    opcoes: ['18', '20', '22'],
    certa: 0,
    dica: 'Conte o jardim inteiro. Depois, tire os 2 do banco.',
    enganos: {
      '20': 'Vinte é o jardim inteiro. O banco também ocupa lugar.',
      '22': 'O banco ocupa lugar. Você precisa tirar 2, e não pôr mais 2.',
    },
    conta: (x) => x.area - 2,
  },
  fim: 'O jardim tem 20 quadradinhos. Sem os 2 do banco, sobram 18 para as flores.',
})

const quantasLinhas: Missao = {
  ...jardim({
    nome: 'Quantas linhas de 6?',
    fala: 'O jardim precisa ter 18 quadradinhos, com 6 em cada linha. Descubra a altura.',
    largura: 6,
    altura: 3,
    pedido: {
      largura: 'Cada linha tem 6 quadradinhos. Acerte a largura.',
      altura: 'Agora aumente a altura até o jardim ter 18 quadradinhos.',
      dica: 'Conte de 6 em 6 a cada linha nova. Pare no 18.',
    },
    pergunta: {
      texto: 'Quantas linhas de 6 dão 18?',
      opcoes: ['2', '3', '12'],
      certa: 1,
      dica: 'Conte de 6 em 6 até chegar ao 18.',
      enganos: {
        '2': 'Duas linhas de 6 dão 12. Ainda falta para 18.',
        '12': 'Doze é 18 menos 6. A pergunta é quantas linhas o jardim tem.',
      },
      conta: (x) => 18 / x.largura,
    },
    fim: '6, 12, 18: três linhas de 6 formam 18 quadradinhos.',
  }),
  confere: [
    ['lado', '6', 'Cada linha precisa ter 6 quadradinhos.'],
    ['area', '18', 'O jardim ainda não tem 18 quadradinhos. Conte de 6 em 6.'],
  ],
}

const aVoltaDoJardim = jardim({
  nome: 'A formiga dá a volta',
  fala: 'Faça um jardim de 7 de largura e 2 de altura. Uma formiga vai andar pela beira, dando a volta inteira.',
  largura: 7,
  altura: 2,
  pergunta: {
    texto: 'Quantos passos dá a formiga? Cada lado de quadradinho é um passo.',
    opcoes: ['9', '14', '18'],
    certa: 2,
    dica: 'Ande com o dedo pela beira: em cima, de lado, embaixo e do outro lado.',
    enganos: {
      '9': 'Nove é um lado deitado e um em pé. A volta passa por quatro lados.',
      '14': 'Catorze são os quadradinhos de dentro. A formiga anda pela beira.',
    },
    conta: (x) => x.volta,
  },
  fim: 'Em cima 7, de lado 2, embaixo 7 e do outro lado 2: a volta tem 18 passos.',
})

const aMesmaQuantidade: Missao = {
  ...jardim({
    nome: 'Outro formato, a mesma quantidade',
    fala: 'O jardim de Dedé tem 6 de largura e 5 de altura: 30 quadradinhos. Faça outro com 30, mas só 3 de altura.',
    largura: 10,
    altura: 3,
    pergunta: {
      texto: 'Que largura você usou?',
      opcoes: ['6', '8', '10'],
      certa: 2,
      dica: 'Três linhas iguais precisam dar 30. Quanto vai em cada linha?',
      enganos: {
        '6': 'Três linhas de 6 dão 18. O jardim precisa ter 30.',
        '8': 'Três linhas de 8 dão 24. O jardim precisa ter 30.',
      },
      conta: (x) => 30 / x.altura,
    },
    fim: '5 linhas de 6 e 3 linhas de 10 dão 30. O formato mudou, e a quantidade não.',
  }),
  passos: [
    [
      'Acertar a altura',
      'Laboratório',
      'O seu jardim tem só 3 de altura. Comece por ela.',
      'A altura é o lado em pé.',
      'altura=3',
    ],
    [
      'Achar a largura',
      'Laboratório',
      'Agora aumente a largura até o jardim ter 30 quadradinhos.',
      'Cada toque no mais põe 3 quadradinhos. Conte até chegar ao 30.',
      'altura=3 + area=30',
    ],
    [
      'Responder',
      '',
      'O jardim está pronto! Responda embaixo.',
      'Olhe o número que está na largura.',
      'respondeu',
    ],
  ],
  faz: ['altura 3', 'lado 10'],
  confere: [
    ['altura', '3', 'O jardim precisa ter 3 de altura.'],
    ['area', '30', 'O jardim ainda não tem 30 quadradinhos. Mude a largura.'],
  ],
}

const tresTurmas = jardim({
  nome: 'Um jardim para três turmas',
  fala: 'Faça um jardim de 8 de largura e 3 de altura. Três turmas vão dividir os quadradinhos em partes iguais.',
  largura: 8,
  altura: 3,
  pergunta: {
    texto: 'Quantos ficam para cada turma?',
    opcoes: ['8', '12', '21'],
    certa: 0,
    dica: 'O jardim tem 3 linhas iguais, e são 3 turmas.',
    enganos: {
      '12': 'Doze é a metade: serve para duas turmas. São três.',
      '21': 'Vinte e um é 24 menos 3. É preciso repartir, e não tirar.',
    },
    conta: (x) => x.area / 3,
  },
  fim: '24 em três partes iguais dá 8 para cada turma. Isso é a terça parte.',
})

/* ══ 2. O tempo da semana ══ */

type Tempo = 'sol' | 'chuva' | 'nuvem' | 'vento' | 'neve'
const NOMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

/** Marcar dias da semana e responder embaixo. `dias` começa no dia `comeca` (0 é segunda). */
const semana = (m: {
  nome: string
  fala: string
  dica: string
  titulo: string
  dias: Tempo[]
  comeca?: number
  marcar: number[]
  errou: string
  perguntas: Pergunta[]
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Laboratório',
  painel: {
    tipo: 'clima',
    modo: 'semana',
    dias: m.dias.map((tempo, i) => ({ nome: NOMES[((m.comeca ?? 0) + i) % 7] ?? '', tempo })),
  },
  passos: [
    [m.titulo, 'Laboratório', m.fala, m.dica, `marcou=${m.marcar.join(',')}`],
    [
      'Responder',
      '',
      'Agora use os dias que você marcou e responda embaixo.',
      m.perguntas[0]?.dica ?? m.dica,
      'respondeu',
    ],
  ],
  faz: m.marcar.map((i) => `marca ${i}`),
  confere: [['marcou', m.marcar.join(','), m.errou]],
  perguntas: m.perguntas,
  fim: m.fim,
})
const quantosDias = (p: ReturnType<typeof semana>['painel'], tempo: Tempo) =>
  p?.tipo === 'clima' ? p.dias.filter((d) => d.tempo === tempo).length : 0

const diasDeChuva = semana({
  nome: 'Os dias de chuva',
  fala: 'Olhe a semana. Em quantos dias choveu? Toque em cada um.',
  dica: 'Procure as nuvens com gotas.',
  titulo: 'Marcar a chuva',
  dias: ['sol', 'chuva', 'sol', 'chuva', 'sol'],
  marcar: [1, 3],
  errou: 'Marque só os dias que têm gotas de chuva.',
  perguntas: [
    {
      texto: 'Quantos dias de chuva?',
      opcoes: ['2', '3', '5'],
      certa: 0,
      dica: 'Conte os dias que você marcou.',
      enganos: {
        '3': 'Três são os dias de sol. Conte os dias com gotas.',
        '5': 'Cinco são todos os dias. Conte só os de chuva.',
      },
      conta: (x) => quantosDias(x.painel ?? undefined, 'chuva'),
    },
  ],
  fim: 'Choveu na terça e na quinta: 2 dias de chuva.',
})

const quantoFaltaParaAFesta = semana({
  nome: 'Quanto falta para a festa?',
  fala: 'Hoje é terça. A festa é no sábado. Marque os dias que ainda vão passar, de quarta até sábado.',
  dica: 'Comece no dia depois de hoje e vá até o dia da festa.',
  titulo: 'Marcar os dias que faltam',
  dias: ['sol', 'nuvem', 'sol', 'chuva', 'nuvem', 'sol', 'sol'],
  marcar: [2, 3, 4, 5],
  errou: 'Comece na quarta e vá até sábado, sem pular nenhum dia.',
  perguntas: [
    {
      texto: 'Quantos dias faltam?',
      opcoes: ['3', '4', '5'],
      certa: 1,
      dica: 'Conte os dias marcados. Hoje não entra na conta.',
      enganos: {
        '3': 'Falta um. O dia da festa também entra na conta.',
        '5': 'Você contou a terça, que é hoje. Comece na quarta.',
      },
      conta: () => 5 - 1,
    },
  ],
  fim: 'Quarta, quinta, sexta e sábado: faltam 4 dias para a festa.',
})

/** Abrir os dias, comparar as medidas e responder. */
const medidas = (m: {
  nome: string
  fala: string
  dias: [nome: string, min: number, max: number][]
  abrir: string
  olhar: string
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Abra os dias, um de cada vez, e compare os números.',
  apps: 'Laboratório',
  painel: {
    tipo: 'clima',
    modo: 'faixas',
    dias: m.dias.map(([nome, min, max]) => ({ nome, min, max })),
  },
  passos: [
    [
      'Abrir os dias',
      'Laboratório',
      m.abrir,
      m.olhar,
      m.dias.map((_, i) => `linha:${i}`).join(' + '),
    ],
    ['Responder', '', 'Você viu todos. Responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: m.dias.map((_, i) => `linha ${i}`),
  confere: m.dias.map(([nome], i) => [`linha:${i}`, 'sim', `Falta abrir ${nome}.`]),
  perguntas: [m.pergunta],
  fim: m.fim,
})

const oDiaMaisQuente = medidas({
  nome: 'O dia mais quente',
  fala: 'Três dias, três calores. Abra cada dia e descubra qual foi o mais quente.',
  dias: [
    ['Sexta', 18, 27],
    ['Sábado', 20, 31],
    ['Domingo', 21, 29],
  ],
  abrir: 'Abra cada dia e olhe a temperatura mais alta.',
  olhar: 'A mais alta é o maior calor do dia.',
  pergunta: {
    texto: 'Qual foi o dia mais quente?',
    opcoes: ['Sexta', 'Sábado', 'Domingo'],
    certa: 1,
    dica: 'Compare só os números da mais alta: 27, 31 e 29.',
    enganos: {
      Sexta: 'Na sexta, o calor chegou a 27 graus. Algum dia passou disso?',
      Domingo: 'Domingo teve a noite mais quente. Compare a mais alta de cada dia.',
    },
  },
  fim: 'No sábado, o calor chegou a 31 graus. É o maior dos três números.',
})

const quantoEsquentou = medidas({
  nome: 'Quanto esquentou?',
  fala: 'De terça para quarta, o calor aumentou. Abra os dois dias e descubra quanto.',
  dias: [
    ['Terça', 15, 22],
    ['Quarta', 16, 28],
  ],
  abrir: 'Abra terça e quarta. Compare a mais alta de um dia com a do outro.',
  olhar: 'Guarde na cabeça a mais alta de terça. Depois, veja a de quarta.',
  pergunta: {
    texto: 'Quantos graus a mais fez na quarta?',
    opcoes: ['1 grau', '6 graus', '7 graus'],
    certa: 1,
    dica: 'Compare a mais alta dos dois dias. Quanto falta de 22 para 28?',
    enganos: {
      '1 grau': 'Um grau é a diferença da mais baixa. Compare a mais alta.',
      '7 graus': 'Sete é a diferença dentro da terça. Compare um dia com o outro.',
    },
    conta: (x) => x.max(1) - x.max(0),
  },
  fim: 'De 22 para 28 são 6 graus a mais. Comparar é ver quanto falta de um até o outro.',
})

const maisSolQueChuva = semana({
  nome: 'Mais sol ou mais chuva?',
  fala: 'Marque todos os dias de sol da semana.',
  dica: 'São sete dias. Olhe um por um, de segunda a domingo.',
  titulo: 'Marcar o sol',
  dias: ['sol', 'sol', 'chuva', 'sol', 'chuva', 'sol', 'sol'],
  marcar: [0, 1, 3, 5, 6],
  errou: 'Marque só os dias em que aparece o sol, e não esqueça nenhum.',
  perguntas: [
    {
      texto: 'Quantos dias de sol a mais que de chuva?',
      opcoes: ['3', '5', '7'],
      certa: 0,
      dica: 'Conte os dias de sol e os de chuva. Quanto falta de um para o outro?',
      enganos: {
        '5': 'Cinco são os dias de sol. Quantos são a mais que os de chuva?',
        '7': 'Sete são todos os dias da semana. Compare o sol com a chuva.',
      },
      conta: (x) =>
        quantosDias(x.painel ?? undefined, 'sol') - quantosDias(x.painel ?? undefined, 'chuva'),
    },
  ],
  fim: 'São 5 dias de sol e 2 de chuva. 5 menos 2 dá 3 dias a mais.',
})

const aRegaDaHorta = semana({
  nome: 'A rega da horta',
  fala: 'Nos dias sem chuva, a horta precisa de água. Marque os dias em que a turma vai regar.',
  dica: 'Quando chove, a horta já fica molhada.',
  titulo: 'Marcar os dias de regar',
  dias: ['sol', 'chuva', 'nuvem', 'chuva', 'chuva', 'vento', 'sol'],
  marcar: [0, 2, 5, 6],
  errou: 'Marque todos os dias sem gotas de chuva. Nuvem e vento não molham a horta.',
  perguntas: [
    {
      texto: 'Cada dia usa 2 regadores de água. Quantos regadores na semana?',
      opcoes: ['4', '6', '8'],
      certa: 2,
      dica: 'Você marcou os dias de regar. Conte 2 para cada um.',
      enganos: {
        '4': 'Quatro são os dias. Cada dia usa 2 regadores.',
        '6': 'Seis é 4 mais 2. Conte 2 regadores para cada dia marcado.',
      },
      conta: (x) => (7 - quantosDias(x.painel ?? undefined, 'chuva')) * 2,
    },
  ],
  fim: 'São 4 dias sem chuva, com 2 regadores em cada um: 2, 4, 6, 8.',
})

const doFrioAoQuente = medidas({
  nome: 'Do mais frio ao mais quente',
  fala: 'Abra os três dias e ponha as noites em ordem, da mais fria à mais quente.',
  dias: [
    ['Quinta', 14, 25],
    ['Sexta', 9, 27],
    ['Sábado', 12, 21],
  ],
  abrir: 'A noite tem a temperatura mais baixa do dia. Abra os três e compare.',
  olhar: 'Olhe só o número da mais baixa. Quanto menor, mais frio.',
  pergunta: {
    texto: 'Qual é a ordem das noites?',
    opcoes: ['Quinta, sexta, sábado', 'Sexta, sábado, quinta', 'Sábado, quinta, sexta'],
    certa: 1,
    dica: 'As mais baixas são 14, 9 e 12. Qual vem primeiro, do menor para o maior?',
    enganos: {
      'Quinta, sexta, sábado': 'Esta é a ordem dos dias. Ponha as noites do menor número ao maior.',
      'Sábado, quinta, sexta':
        'Esta é a ordem da mais alta, o calor do dia. Compare a mais baixa, a da noite.',
    },
  },
  fim: '9, 12 e 14 graus: sexta, sábado e quinta. O menor número é o da noite mais fria.',
})

const oPasseioDeCincoDias = semana({
  nome: 'O passeio de cinco dias',
  fala: 'A turma sai na quinta para um passeio de 5 dias. A quinta é o primeiro. Marque os 5 dias.',
  dica: 'Conte 1 na quinta, 2 na sexta e siga até o 5.',
  titulo: 'Marcar os dias do passeio',
  dias: ['sol', 'chuva', 'sol', 'sol', 'chuva', 'chuva', 'sol'],
  comeca: 3,
  marcar: [0, 1, 2, 3, 4],
  errou: 'O passeio começa na quinta e dura 5 dias seguidos. Conte de novo.',
  perguntas: [
    {
      id: 'ultimo',
      texto: 'Qual é o último dia do passeio?',
      opcoes: ['Domingo', 'Segunda', 'Terça'],
      certa: 1,
      dica: 'Qual foi o último dia que você marcou?',
      enganos: {
        Domingo: 'Domingo é o quarto dia. Ainda falta um.',
        Terça: 'Na terça, a turma já voltou. A quinta também conta como dia de passeio.',
      },
    },
    {
      texto: 'Em quantos dias do passeio vai chover?',
      opcoes: ['1', '2', '3'],
      certa: 1,
      dica: 'Olhe só os 5 dias marcados. Conte os que têm gotas.',
      enganos: {
        '3': 'A chuva de terça é depois do passeio. Conte só os dias marcados.',
        '1': 'Olhe os cinco dias marcados. Há mais um dia com gotas.',
      },
      conta: (x) =>
        x.painel?.tipo === 'clima'
          ? x.painel.dias.slice(0, 5).filter((d) => d.tempo === 'chuva').length
          : 0,
    },
  ],
  fim: 'De quinta a segunda são 5 dias. Em 2 deles, a turma leva capa de chuva.',
})

const duasSemanas: Missao = {
  nome: 'Duas semanas na tabela',
  fala: 'A tabela conta como foi o tempo em duas semanas. Leia as linhas e responda.',
  dica: 'Cada linha é um tempo. Cada coluna é uma semana.',
  apps: 'Planilha',
  painel: {
    tipo: 'tabela',
    titulo: 'Tempo',
    colunas: ['Tempo', 'Semana 1', 'Semana 2'],
    linhas: [
      { nome: 'Sol', valores: [4, 2] },
      { nome: 'Chuva', valores: [2, 4] },
      { nome: 'Nuvem', valores: [1, 1] },
    ],
    coluna: 2,
    comandos: ['grafico'],
  },
  passos: [
    [
      'Ver a semana 2 em barras',
      'Planilha',
      'Toque em Gráfico de barras para ver a semana 2.',
      'O botão fica no alto da janela.',
      'grafico',
    ],
    [
      'Responder',
      '',
      'Agora leia a tabela e o gráfico. Responda embaixo.',
      'Cada linha tem dois números: um da semana 1 e outro da semana 2.',
      'respondeu',
    ],
  ],
  faz: ['grafico 2'],
  confere: [['grafico', '2', 'Falta tocar em Gráfico de barras.']],
  perguntas: [
    {
      id: 'mais',
      texto: 'O que mais aconteceu na semana 2?',
      opcoes: ['Sol', 'Chuva', 'Nuvem'],
      certa: 1,
      dica: 'Procure a barra mais alta do gráfico.',
      enganos: {
        Sol: 'O sol ganhou na semana 1. Olhe a coluna da semana 2.',
        Nuvem: 'A nuvem tem a menor barra. Procure a mais alta.',
      },
    },
    {
      texto: 'Quantos dias de sol nas duas semanas?',
      opcoes: ['4', '6', '14'],
      certa: 1,
      dica: 'Fique na linha do sol e junte os dois números.',
      enganos: {
        '4': 'Quatro é só a semana 1. Falta juntar a semana 2.',
        '14': 'Catorze são todos os dias. Fique só na linha do sol.',
      },
      conta: (x) => x.celula(0, 0) + x.celula(0, 1),
    },
  ],
  fim: 'Na linha do sol, 4 mais 2 dá 6. A tabela guarda muita coisa em pouco espaço.',
}

/* ══ 3. O lanche da turma ══ */

const VAZIO = { comandos: [] as [] }

const aVezDeCadaUm: Missao = {
  nome: 'A vez de cada um',
  fala: 'Dedé, Debinha e Zappy ainda não escolheram. Marque a escolha de cada um na fila certa.',
  dica: 'Olhe o desenho do lado do nome. Ele mostra a escolha.',
  apps: 'Laboratório',
  painel: {
    tipo: 'votos',
    modo: 'figuras',
    opcoes: [
      { nome: 'Maçã', art: 'maca' },
      { nome: 'Banana', art: 'banana' },
      { nome: 'Sorvete', art: 'sorvete' },
    ],
    ja: [3, 2, 3],
    fila: fila([0, 2, 0], 'Dedé Debinha Zappy'),
  },
  passos: [
    [
      'Marcar as escolhas',
      'Laboratório',
      'Agora é a vez de quem falta. Marque cada escolha na fila certa.',
      'Olhe o desenho do lado do nome. Toque na fila que tem o mesmo desenho.',
      'contou',
    ],
    [
      'Responder',
      '',
      'Todos escolheram! Responda embaixo.',
      'Conte as figuras de cada fila.',
      'respondeu',
    ],
  ],
  faz: ['voto 0', 'voto 2', 'voto 0'],
  confere: [['contou', 'sim', 'Ainda falta marcar a escolha de alguém.']],
  perguntas: [
    {
      texto: 'Qual lanche a turma mais quer?',
      opcoes: ['Maçã', 'Banana', 'Sorvete'],
      certa: 0,
      dica: 'Procure a fila com mais figuras.',
      enganos: {
        Sorvete: 'O sorvete chegou perto. Conte as duas filas maiores.',
        Banana: 'A banana tem a menor fila. Procure a maior.',
      },
    },
  ],
  fim: 'Maçã 5, sorvete 4 e banana 2. A turma mais quer maçã.',
}

const contarNaTabela: Missao = {
  nome: 'Contar os lanches',
  fala: 'Conte cada lanche e ponha o número na tabela.',
  dica: 'Toque em cada lanche contado para não contar duas vezes.',
  apps: 'Planilha',
  painel: {
    tipo: 'tabela',
    titulo: 'Lanches',
    colunas: ['Lanche', 'Quantos'],
    linhas: [
      { nome: 'Maçã', art: 'maca', valores: [5] },
      { nome: 'Banana', art: 'banana', valores: [3] },
      { nome: 'Sorvete', art: 'sorvete', valores: [4] },
    ],
    preencher: 'contar',
    coluna: 1,
    ...VAZIO,
  },
  passos: [
    [
      'Contar cada lanche',
      'Planilha',
      'Conte cada lanche e ponha o número na tabela.',
      'Conte um tipo de cada vez. Toque no mais até chegar ao número certo.',
      'tabela',
    ],
    [
      'Responder',
      '',
      'A tabela está pronta! Responda embaixo.',
      'Compare os três números.',
      'respondeu',
    ],
  ],
  faz: ['cel:0 5', 'cel:1 3', 'cel:2 4'],
  confere: [
    ['cel:0', '5', 'Conte as maçãs de novo.'],
    ['cel:1', '3', 'Conte as bananas de novo.'],
    ['cel:2', '4', 'Conte os sorvetes de novo.'],
  ],
  perguntas: [
    {
      texto: 'De qual lanche tem menos?',
      opcoes: ['Maçã', 'Banana', 'Sorvete'],
      certa: 1,
      dica: 'Procure o menor número da tabela.',
      enganos: {
        Maçã: 'A maçã tem o maior número. A pergunta é qual tem menos.',
        Sorvete: 'Quatro é pouco, mas há um número menor na tabela.',
      },
    },
  ],
  fim: 'Maçã 5, banana 3 e sorvete 4. Com a tabela, dá para comparar sem contar de novo.',
}

/** Ler uma tabela pronta e ver o gráfico dela. */
const lerTabela = (m: {
  nome: string
  fala: string
  titulo: string
  colunas: string[]
  linhas: [nome: string, ...valores: number[]][]
  coluna?: number
  passo: string
  perguntas: Pergunta[]
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Cada linha é um lanche. Leia o nome e siga até o número.',
  apps: 'Planilha',
  painel: {
    tipo: 'tabela',
    titulo: m.titulo,
    colunas: m.colunas,
    linhas: m.linhas.map(([nome, ...valores]) => ({ nome, valores })),
    coluna: m.coluna ?? 1,
    comandos: ['grafico'],
  },
  passos: [
    ['Ver em barras', 'Planilha', m.passo, 'O botão fica no alto da janela.', 'grafico'],
    [
      'Responder',
      '',
      'Leia a tabela e o gráfico. Depois, responda embaixo.',
      m.perguntas[0]?.dica ?? 'Leia o nome da linha e siga até o número.',
      'respondeu',
    ],
  ],
  faz: ['grafico 2'],
  confere: [['grafico', '2', 'Falta tocar em Gráfico de barras.']],
  perguntas: m.perguntas,
  fim: m.fim,
})

const oGraficoDosSucos = lerTabela({
  nome: 'O gráfico das bebidas',
  fala: 'A turma escolheu a bebida do lanche. Veja a tabela em barras e responda.',
  titulo: 'Bebidas',
  colunas: ['Bebida', 'Quantos'],
  linhas: [
    ['Suco', 8],
    ['Leite', 3],
    ['Água', 6],
  ],
  passo: 'Toque em Gráfico de barras e veja a tabela virar desenho.',
  perguntas: [
    {
      texto: 'Quantas crianças a mais querem suco do que leite?',
      opcoes: ['3', '5', '8'],
      certa: 1,
      dica: 'Olhe a barra do suco e a do leite. Quanto falta de 3 para 8?',
      enganos: {
        '8': 'Oito querem suco. Quantas são a mais que as do leite?',
        '3': 'Três querem leite. Quanto falta para chegar ao suco?',
      },
      conta: (x) => x.celula(0) - x.celula(1),
    },
  ],
  fim: 'De 3 para 8 faltam 5. No gráfico, é o pedaço que a barra do suco tem a mais.',
})

const quemAindaNaoEscolheu: Missao = {
  nome: 'Quem ainda não escolheu?',
  fala: 'A turma tem 20 crianças. Marque as três escolhas que chegaram e descubra quantas ainda faltam.',
  dica: 'Marque todas as escolhas antes de fazer a conta.',
  apps: 'Laboratório',
  painel: {
    tipo: 'votos',
    modo: 'figuras',
    opcoes: [
      { nome: 'Pão', art: 'pao' },
      { nome: 'Pipoca', art: 'pipoca' },
      { nome: 'Uva', art: 'uva' },
    ],
    ja: [4, 5, 3],
    fila: fila([1, 0, 2], 'Dedé Debinha Zappy'),
  },
  passos: [
    [
      'Marcar as escolhas',
      'Laboratório',
      'Três escolhas chegaram. Marque cada uma na fila certa.',
      'Olhe o desenho do lado do nome.',
      'contou',
    ],
    [
      'Responder',
      '',
      'Agora conte as três filas. A turma tem 20 crianças. Responda embaixo.',
      'Junte as três filas. Depois, veja quanto falta para 20.',
      'respondeu',
    ],
  ],
  faz: ['voto 1', 'voto 0', 'voto 2'],
  confere: [['contou', 'sim', 'Ainda falta marcar a escolha de alguém.']],
  perguntas: [
    {
      texto: 'Quantas crianças ainda não escolheram?',
      opcoes: ['5', '8', '15'],
      certa: 0,
      dica: 'Quantas já escolheram? Quanto falta desse número até 20?',
      enganos: {
        '15': 'Quinze já escolheram. A turma tem 20. Quantas faltam?',
        '8': 'Conte as filas de novo, com as três escolhas que você marcou.',
      },
      conta: (x) => 20 - x.todos,
    },
  ],
  fim: '5 mais 6 mais 4 dá 15. De 15 para 20, faltam 5 crianças.',
}

const duasTurmas = lerTabela({
  nome: 'Duas turmas, uma tabela',
  fala: 'Duas turmas escolheram o lanche do passeio. Leia as duas colunas da tabela.',
  titulo: 'Passeio',
  colunas: ['Lanche', 'Turma A', 'Turma B'],
  linhas: [
    ['Pipoca', 7, 5],
    ['Fruta', 4, 9],
    ['Bolo', 6, 3],
  ],
  coluna: 2,
  passo: 'Toque em Gráfico de barras para ver as escolhas da Turma B.',
  perguntas: [
    {
      id: 'turmab',
      texto: 'Qual lanche a Turma B mais quer?',
      opcoes: ['Pipoca', 'Fruta', 'Bolo'],
      certa: 1,
      dica: 'Fique na coluna da Turma B, ou procure a barra mais alta.',
      enganos: {
        Pipoca: 'A pipoca ganhou na Turma A. Olhe a coluna da Turma B.',
        Bolo: 'O bolo tem a menor barra na Turma B. Procure a maior.',
      },
    },
    {
      texto: 'Quantas crianças das duas turmas querem pipoca?',
      opcoes: ['2', '7', '12'],
      certa: 2,
      dica: 'Fique na linha da pipoca e junte os dois números.',
      enganos: {
        '7': 'Sete é só a Turma A. Falta juntar a Turma B.',
        '2': 'Dois é a diferença entre as turmas. Agora é para juntar.',
      },
      conta: (x) => x.celula(0, 0) + x.celula(0, 1),
    },
  ],
  fim: 'Na coluna, você compara os lanches. Na linha, junta as duas turmas: 7 mais 5 dá 12.',
})

const tresMesas: Missao = {
  nome: 'Três mesas iguais',
  fala: 'Cada mesa recebe sanduíche, suco e uva. Conte o que está na bandeja e preencha a tabela.',
  dica: 'Toque em cada um para marcar o que você já contou.',
  apps: 'Planilha',
  painel: {
    tipo: 'tabela',
    titulo: 'Bandeja',
    colunas: ['Lanche', 'Quantos'],
    linhas: [
      { nome: 'Sanduíche', art: 'sanduiche', valores: [6] },
      { nome: 'Suco', art: 'suco', valores: [9] },
      { nome: 'Uva', art: 'uva', valores: [3] },
    ],
    preencher: 'contar',
    coluna: 1,
    ...VAZIO,
  },
  passos: [
    [
      'Contar a bandeja',
      'Planilha',
      'Conte o que está na bandeja e ponha os números na tabela.',
      'Conte um tipo de cada vez.',
      'tabela',
    ],
    [
      'Responder',
      '',
      'São 3 mesas, e todas recebem o mesmo tanto. Responda embaixo.',
      'Imagine um suco para cada mesa. Repita até acabar.',
      'respondeu',
    ],
  ],
  faz: ['cel:0 6', 'cel:1 9', 'cel:2 3'],
  confere: [
    ['cel:0', '6', 'Conte os sanduíches de novo.'],
    ['cel:1', '9', 'Conte os sucos de novo.'],
    ['cel:2', '3', 'Conte as uvas de novo.'],
  ],
  perguntas: [
    {
      texto: 'Quantos sucos vão para cada mesa?',
      opcoes: ['3', '6', '9'],
      certa: 0,
      dica: 'Reparta os 9 sucos em 3 partes iguais.',
      enganos: {
        '6': 'Seis é 9 menos 3. É preciso repartir em 3 mesas, e não tirar 3.',
        '9': 'Nove são todos os sucos. Eles vão para 3 mesas.',
      },
      conta: (x) => x.celula(1) / 3,
    },
  ],
  fim: '9 sucos em 3 mesas dão 3 para cada uma. São três partes iguais.',
}

const aMetadeDaTurma: Missao = {
  nome: 'A metade da turma',
  fala: 'Marque as escolhas que faltam. Depois, descubra qual lanche teve metade da turma.',
  dica: 'Metade é quando os outros, juntos, têm o mesmo tanto.',
  apps: 'Laboratório',
  painel: {
    tipo: 'votos',
    modo: 'figuras',
    opcoes: [
      { nome: 'Milho', art: 'milho' },
      { nome: 'Melancia', art: 'melancia' },
      { nome: 'Queijo', art: 'queijo' },
    ],
    ja: [4, 8, 2],
    fila: fila([1, 0, 1, 2], 'Dedé Debinha Zappy Helena'),
  },
  passos: [
    [
      'Marcar as escolhas',
      'Laboratório',
      'Quatro escolhas chegaram. Marque cada uma na fila certa.',
      'Olhe o desenho do lado do nome.',
      'contou',
    ],
    [
      'Responder',
      '',
      'Todos escolheram! Conte as três filas e responda embaixo.',
      'Conte a turma inteira. Quanto é a metade?',
      'respondeu',
    ],
  ],
  faz: ['voto 1', 'voto 0', 'voto 1', 'voto 2'],
  confere: [['contou', 'sim', 'Ainda falta marcar a escolha de alguém.']],
  perguntas: [
    {
      id: 'todos',
      texto: 'Quantas escolhas ao todo?',
      opcoes: ['10', '14', '18'],
      certa: 2,
      dica: 'Junte as três filas: 5, 10 e 3.',
      enganos: {
        '14': 'Catorze era antes das quatro que chegaram. Conte de novo.',
        '10': 'Dez é só a fila da melancia. Junte as três filas.',
      },
      conta: (x) => x.todos,
    },
    {
      texto: 'A melancia teve metade das escolhas?',
      opcoes: ['Metade certinha', 'Mais que a metade', 'Menos que a metade'],
      certa: 1,
      dica: 'A metade de 18 é 9. Compare com a fila da melancia.',
      enganos: {
        'Metade certinha': 'A metade de 18 é 9. Quantas são as da melancia?',
        'Menos que a metade': 'A melancia tem 10. A metade de 18 é 9. Qual é maior?',
      },
    },
  ],
  fim: 'São 18 escolhas, e a metade é 9. A melancia teve 10: um pouco mais que a metade.',
}

const manhaETarde = lerTabela({
  nome: 'Manhã ou tarde?',
  fala: 'A cantina anotou os lanches da manhã e da tarde. Descubra em que hora saíram mais.',
  titulo: 'Cantina',
  colunas: ['Lanche', 'Manhã', 'Tarde'],
  linhas: [
    ['Pão', 8, 4],
    ['Suco', 6, 7],
    ['Fruta', 5, 11],
  ],
  coluna: 2,
  passo: 'Toque em Gráfico de barras para ver os lanches da tarde.',
  perguntas: [
    {
      id: 'tarde',
      texto: 'Quantos lanches saíram à tarde?',
      opcoes: ['11', '19', '22'],
      certa: 2,
      dica: 'Junte os três números da coluna da tarde.',
      enganos: {
        '19': 'Dezenove é a soma da manhã. Junte a coluna da tarde.',
        '11': 'Onze são só as frutas. Junte os três lanches da tarde.',
      },
      conta: (x) => x.soma(1),
    },
    {
      texto: 'Quantos lanches a mais que de manhã?',
      opcoes: ['3', '6', '41'],
      certa: 0,
      dica: 'Junte a coluna da manhã também. Depois, compare as duas somas.',
      enganos: {
        '6': 'Seis é a diferença só das frutas. Compare as duas colunas inteiras.',
        '41': 'Quarenta e um é o dia inteiro. A pergunta é quantos a mais.',
      },
      conta: (x) => x.soma(1) - x.soma(0),
    },
  ],
  fim: 'De manhã saíram 19 e à tarde 22. De 19 para 22 são 3 a mais.',
})

const pacotesDePao: Missao = {
  nome: 'Quantos pacotes de pão?',
  fala: 'Conte o que a turma pediu e preencha a tabela. O pão vem em pacotes de 5.',
  dica: 'Conte um tipo de cada vez.',
  apps: 'Planilha',
  painel: {
    tipo: 'tabela',
    titulo: 'Pedidos',
    colunas: ['Lanche', 'Quantos'],
    linhas: [
      { nome: 'Pão', art: 'pao', valores: [8] },
      { nome: 'Sanduíche', art: 'sanduiche', valores: [6] },
      { nome: 'Bolo', art: 'bolo', valores: [2] },
    ],
    preencher: 'contar',
    coluna: 1,
    ...VAZIO,
  },
  passos: [
    [
      'Contar os pedidos',
      'Planilha',
      'Conte cada pedido e ponha os números na tabela.',
      'Conte um tipo de cada vez.',
      'tabela',
    ],
    [
      'Responder',
      '',
      'Os pães vêm em pacotes de 5. Responda embaixo.',
      'Conte de 5 em 5 até passar do que você precisa.',
      'respondeu',
    ],
  ],
  faz: ['cel:0 8', 'cel:1 6', 'cel:2 2'],
  confere: [
    ['cel:0', '8', 'Conte os pães de novo.'],
    ['cel:1', '6', 'Conte os sanduíches de novo.'],
    ['cel:2', '2', 'Conte os bolos de novo.'],
  ],
  perguntas: [
    {
      texto: 'Quantos pacotes de 5 a turma compra para ter os 8 pães?',
      opcoes: ['1', '2', '8'],
      certa: 1,
      dica: 'Um pacote tem 5. Dá para 8? E dois pacotes?',
      enganos: {
        '1': 'Um pacote tem 5 pães. Ainda faltam 3.',
        '8': 'Oito são os pães. Cada pacote já traz 5.',
      },
      conta: (x) => Math.ceil(x.celula(0) / 5),
    },
    {
      id: 'sobra',
      texto: 'Quantos pães sobram?',
      opcoes: ['0', '2', '5'],
      certa: 1,
      dica: 'Conte os pães dos pacotes que você comprou. Tire os 8.',
      enganos: {
        '0': 'Os pacotes trazem 10 pães, e a turma usa 8.',
        '5': 'Cinco é um pacote inteiro. A turma usa 3 pães dele.',
      },
      conta: (x) => Math.ceil(x.celula(0) / 5) * 5 - x.celula(0),
    },
  ],
  fim: 'Dois pacotes trazem 10 pães. A turma usa 8, e sobram 2.',
}

export const MATEMATICA: [Parada, Parada, Parada] = [
  {
    nome: 'Um jardim na malha',
    sobre: 'Montar jardins na malha, contar linhas iguais, dobrar, repartir e medir a volta.',
    aprende: 'Contar por linhas iguais, em vez de um por um, e explicar dobro e terça parte.',
    casa: 'Contem juntos os azulejos de uma parede: quantos há em cada linha? E quantas linhas?',
    bncc: ['EF02MA07', 'EF02MA08', 'EF03MA07'],
    niveis: [
      [quatroPorTres, duasFileiras, oJardimQuadrado],
      [oDobro, oBancoNoJardim, quantasLinhas],
      [aVoltaDoJardim, aMesmaQuantidade, tresTurmas],
    ],
  },
  {
    nome: 'O tempo da semana',
    sobre: 'Contar dias da semana, comparar temperaturas e ler o tempo em uma tabela.',
    aprende: 'Contar o tempo entre dois dias e dizer quantos a mais.',
    casa: 'Marquem no calendário o próximo passeio: quantos dias faltam?',
    bncc: ['EF02MA18', 'EF02MA06', 'EF03MA26'],
    niveis: [
      [diasDeChuva, oDiaMaisQuente, quantoFaltaParaAFesta],
      [quantoEsquentou, maisSolQueChuva, aRegaDaHorta],
      [doFrioAoQuente, oPasseioDeCincoDias, duasSemanas],
    ],
  },
  {
    nome: 'O lanche da turma',
    sobre: 'Juntar as escolhas da turma, pôr na tabela e ler o gráfico de barras.',
    aprende: 'Organizar uma pesquisa pequena e responder perguntas com ela.',
    casa: 'Perguntem o lanche preferido de cada um da casa e façam uma tabela.',
    bncc: ['EF02MA23', 'EF02MA22', 'EF03MA26'],
    niveis: [
      [aVezDeCadaUm, contarNaTabela, oGraficoDosSucos],
      [quemAindaNaoEscolheu, duasTurmas, tresMesas],
      [aMetadeDaTurma, manhaETarde, pacotesDePao],
    ],
  },
]
