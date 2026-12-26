import type { AulaDeAdulto } from '../modelo'
import {
  caminho,
  chave,
  circ,
  desenho,
  errado,
  linhas,
  malha,
  moeda,
  nota,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const N = { b: 'noite', e: 2 } as const
/** Pizza de `n` pedaços iguais, com os primeiros pintados. */
const pizza = (px: number, py: number, r: number, n: number, pintados: number, c: string) =>
  Array.from({ length: n }, (_, i) => {
    const p = (k: number) =>
      [px + r * Math.sin((k * 2 * Math.PI) / n), py - r * Math.cos((k * 2 * Math.PI) / n)]
        .map((v) => v.toFixed(1))
        .join(' ')
    return caminho(`M${px} ${py} L${p(i)} A${r} ${r} 0 0 1 ${p(i + 1)} Z`, {
      c: i < pintados ? c : 'papel',
      ...N,
    })
  }).join('')
/** Caixa de ovos de 2 por 3, com `n` lugares cheios. */
const ovos = (px: number, py: number, n: number) =>
  ret(px, py, 68, 48, { c: n === 6 ? 'verdeClaro' : 'amareloClaro', ...N, r: 7 }) +
  Array.from({ length: 6 }, (_, i) =>
    circ(px + 14 + (i % 3) * 20, py + 14 + Math.floor(i / 3) * 20, 8, {
      c: i < n ? 'papel' : 'linha',
      b: 'noite',
      e: 1.4,
    }),
  ).join('')
const quadro = (
  px: number,
  py: number,
  w: number,
  h: number,
  titulo: string,
  ls: string[],
  fundo: string,
  t = 16,
) =>
  ret(px, py, w, h, { c: fundo, r: 12 }) +
  txt(px + w / 2, py + 27, titulo, { t: t + 2 }) +
  linhas(px + w / 2, py + 50, ls, { t: t - 1, p: 600, c: 'texto' })
const degrau = (px: number, py: number, w: number, h: number, n: number, ls: string[], c: string) =>
  ret(px, py, w, h, { c, ...N }) +
  circ(px + 24, py + 26, 14, { c: 'azul' }) +
  txt(px + 24, py + 32, n, { t: 17, c: 'papel' }) +
  linhas(px + w / 2 + 14, py + 26, ls, { t: 16 })

export const aulas: AulaDeAdulto[] = [
  {
    titulo: 'Mapear currículo, nível e ponto de entrada',
    ideia: 'O nível da prova sai do ano escolar. O ponto de partida sai do que a turma mostrou.',
    partes: [
      {
        t: 'A lista da prova mais difícil',
        antes: [
          'A escola ia inscrever o 8º ano na OBMEP. Júlio deu três dos problemas mais difíceis do nível 2 na primeira aula, e quase ninguém passou da primeira linha. Ele tinha olhado um mapa só. São três:',
        ],
        fig: desenho(
          640,
          120,
          'Três mapas: o regulamento, o perfil da faixa e o diagnóstico',
          quadro(
            6,
            6,
            202,
            106,
            'Regulamento',
            ['qual prova e qual', 'nível a turma faz'],
            'azulClaro',
          ),
          quadro(
            219,
            6,
            202,
            106,
            'Perfil da faixa',
            ['o que cabe na idade', 'e quanto apoio dar'],
            'roxoClaro',
          ),
          quadro(
            432,
            6,
            202,
            106,
            'Diagnóstico curto',
            ['o que esta turma', 'já faz sozinha'],
            'verdeClaro',
          ),
        ),
        depois: [
          'Uma lacuna num assunto não tira o desafio dos outros: retome o que falta e mantenha o que a turma já resolve.',
        ],
      },
      {
        t: 'A pizza de oito pedaços',
        antes: [],
        problema:
          'Uma pizza foi cortada em 8 pedaços iguais. Ana comeu 3 pedaços, e Beto comeu um quarto da pizza. Quem comeu mais?',
        fig: desenho(
          640,
          170,
          'Duas pizzas iguais: a de Ana em oito pedaços, três pintados; a de Beto em quatro, um pintado, que ocupa o lugar de dois oitavos',
          pizza(130, 80, 72, 8, 3, '#ffb3a8'),
          txt(130, 172, 'Ana: 3 de 8', { t: 18 }),
          pizza(330, 80, 72, 4, 1, '#9dbcf7'),
          txt(330, 172, 'Beto: 1 de 4', { t: 18 }),
          linhas(440, 70, ['1 quarto cobre', '2 pedaços de Ana.', '3 é mais que 2.'], {
            a: 'start',
            t: 19,
            c: 'azul',
          }),
        ),
        depois: [
          'Metade da turma marcou Beto. Na folha de Dedé: “4 é mais que 3”. Júlio pediu o desenho de duas pizzas do mesmo tamanho, uma sobre a outra, e ele viu que **Ana comeu mais**.',
          'O registro descreve ações: “Resolve figuras sozinho. Em frações, compara o número de pedaços sem olhar o tamanho. Com duas pizzas iguais, compara certo.”',
        ],
      },
    ],
    guarde: [
      ['Três mapas', 'Regulamento, perfil da faixa e diagnóstico. Um não substitui o outro.'],
      ['Ação, e não rótulo', '“Contou um por um” diz o que ensinar amanhã. “Fraco” não diz.'],
      ['Retome só o que falta', 'O desafio nos assuntos que vão bem continua.'],
    ],
    casos: [
      {
        caso: 'Um 6º ano vai fazer a OBMEP pela primeira vez. No diagnóstico, quase todos acertam o problema de figura e erram o de divisão com resto.',
        pergunta: 'Por onde começar?',
        r: 'Manter os problemas de figura e retomar só a divisão com resto. Não é preciso rebaixar o resto do trabalho.',
      },
      {
        caso: 'No registro de um aluno do 8º ano, uma colega escreveu: “fraco em matemática”.',
        pergunta: 'Que reescrita serve para decidir a próxima aula?',
        r: '“Com o desenho do mesmo inteiro, comparou frações sem erro.” A ação e a condição apontam o próximo passo.',
      },
    ],
    semana: {
      t: 'Nesta semana: três problemas antes da lista',
      passos: [
        'Escolha três problemas curtos, da idade da turma. As provas antigas e as soluções estão no site oficial da OBMEP.',
        'Anote o que cada aluno fez, e não uma nota. Confira no regulamento do ano o nível da turma.',
      ],
      quadro: {
        cab: ['O problema', 'O que vou observar', 'Se a turma travar'],
        linhas: [
          ['Um de figura', '', ''],
          ['Um de número', '', ''],
          ['Um com uma situação para ler', '', ''],
        ],
        larguras: '44mm 1fr 1fr',
      },
    },
    sinal: 'O ponto de partida nasceu do que você observou, e não do ano escolar nem de um rótulo.',
  },
  {
    titulo: 'Planejar a explicação: concreto, representação e símbolo',
    ideia:
      'O objeto mostra, o desenho guarda e o símbolo resume. A passagem de um para o outro é ensinada.',
    partes: [
      {
        t: 'A conta certa, a resposta errada',
        antes: [
          'O 4º ano armava a divisão com resto direitinho. Júlio apontou o resto e perguntou o que aquele número era, na história do problema. Silêncio. O símbolo tinha chegado antes do significado.',
        ],
        fig: desenho(
          640,
          110,
          'Três passos ligados: objeto, desenho e símbolo',
          quadro(6, 6, 180, 96, 'Objeto', ['caixas, peças,', 'material da sala'], 'verdeClaro'),
          seta(192, 54, 230, 54, { e: 4 }),
          quadro(236, 6, 180, 96, 'Desenho', ['guarda o que o', 'objeto mostrou'], 'amareloClaro'),
          seta(422, 54, 460, 54, { e: 4 }),
          quadro(466, 6, 168, 96, 'Símbolo', ['resume o', 'desenho'], 'azulClaro'),
        ),
        depois: [
          'Em cada passo, diga o papel de cada número: o que é grupo, o que é sobra e o que é a resposta.',
        ],
      },
      {
        t: 'As caixas de ovos',
        antes: [],
        problema:
          'A cantina recebeu 45 ovos e vai guardar todos em caixas de 6. Quantas caixas, no mínimo, ela precisa?',
        fig: desenho(
          640,
          130,
          'Sete caixas cheias e uma caixa com três ovos; 45 é 7 vezes 6 mais 3',
          ...Array.from({ length: 8 }, (_, i) => ovos(6 + i * 80, 6, i < 7 ? 6 : 3)),
          chave(8, 552, 60, '7 caixas cheias', { c: 'verde', t: 17 }),
          txt(600, 84, 'sobram 3', { t: 17, c: 'coral' }),
          txt(320, 126, '45 = 7 × 6 + 3', { t: 21, c: 'azul' }),
        ),
        depois: [
          'Antes da conta, a turma apostou, e muitos disseram 7. Com caixas e tampinhas, sobraram 3 na mesa. “E esses três ovos, vão para onde?” Os alunos pegaram a 8ª caixa: **8 caixas**.',
          'No dia seguinte, um caso novo, sem o objeto: um barco leva 8 pessoas por viagem, e 30 crianças vão atravessar. São 3 viagens cheias e mais uma com 6: 4 viagens.',
        ],
      },
    ],
    guarde: [
      ['Previsão primeiro', 'Peça uma aposta antes de pôr o objeto na mesa.'],
      ['O papel de cada número', 'Escreva embaixo do símbolo: grupo, sobra, resposta.'],
      ['Só o que mostra', 'Desenho que apenas enfeita disputa a atenção com a matemática.'],
    ],
    casos: [
      {
        caso: 'Um 3º ano repartiu 12 fichas entre 3 crianças, com as fichas na mesa.',
        pergunta: 'Qual passo vem antes de escrever a conta?',
        r: 'Desenhar os 3 grupos de 4 e dizer o papel de cada número. Repetir a repartição sem registro adia a ponte.',
      },
      {
        caso: 'Um 5º ano soma frações de mesmo denominador, mas erra quando os denominadores são diferentes.',
        pergunta: 'Que explicação planejar?',
        r: 'Tiras iguais, trocando os pedaços por outros do mesmo tamanho. A regra vem depois, como resumo do desenho.',
      },
    ],
    semana: {
      t: 'Nesta semana: uma explicação em três passos',
      passos: [
        'Escolha um problema que a turma vai resolver e escreva a explicação antes da aula.',
      ],
      quadro: {
        cab: ['', 'A minha explicação'],
        linhas: [
          ['A pergunta de previsão', ''],
          ['O objeto', ''],
          ['O desenho', ''],
          ['O símbolo e o papel de cada número', ''],
          ['O caso novo, com menos apoio', ''],
        ],
        larguras: '56mm 1fr',
      },
    },
    sinal: 'Cada número teve o seu papel dito, e a turma fez o caso novo sem o objeto.',
  },
  {
    titulo: 'Desenhar uma experiência que ensina',
    ideia: 'A experiência começa pela pergunta matemática, e não pelo efeito.',
    partes: [
      {
        t: 'O aplicativo que só brilhava',
        antes: [
          'Na educação infantil, Júlio levou um aplicativo de formas que giram, mudam de cor e fazem barulho. A turma se divertiu, mas ninguém soube mostrar o que tinha descoberto. Faltou planejar seis partes:',
        ],
        fig: desenho(
          640,
          120,
          'Seis partes: prever, mudar uma coisa, observar, guardar, explicar e caso novo',
          ...(
            [
              ['prever', 'azulClaro'],
              ['mudar uma coisa', 'azulClaro'],
              ['observar', 'azulClaro'],
              ['guardar o que fez', 'verdeClaro'],
              ['explicar', 'verdeClaro'],
              ['um caso novo', 'verdeClaro'],
            ] as [string, string][]
          ).map(
            ([s, c], i) =>
              ret(6 + (i % 3) * 213, 6 + Math.floor(i / 3) * 58, 202, 48, { c, r: 10 }) +
              txt(32 + (i % 3) * 213, 37 + Math.floor(i / 3) * 58, i + 1, { t: 19, c: 'azul' }) +
              txt(118 + (i % 3) * 213, 36 + Math.floor(i / 3) * 58, s, { t: 17 }),
          ),
        ),
        depois: [
          'Um recurso confere uma montagem ou um número. A compreensão, quem vê é você, na previsão e na explicação.',
        ],
      },
      {
        t: 'Seis quadradinhos, um tapete',
        antes: [],
        problema:
          'Com 6 quadradinhos, monte um tapete inteiro, em fileiras certinhas, sem buraco. De quantos jeitos diferentes dá para montar?',
        fig: desenho(
          640,
          120,
          'Tapete de uma fileira de seis; tapete de duas fileiras de três; o mesmo tapete girado, de três fileiras de dois',
          malha(6, 34, 6, 1, 32, () => 'azulClaro'),
          txt(102, 116, '1 fileira de 6', { t: 17 }),
          malha(270, 18, 3, 2, 32, () => 'verdeClaro'),
          txt(318, 116, '2 fileiras de 3', { t: 17 }),
          seta(388, 50, 446, 50, { e: 4, curva: 10 }),
          malha(470, 2, 2, 3, 32, () => 'verdeClaro'),
          txt(502, 116, 'girado: o mesmo', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Dedé girou o segundo tapete e contou mais um. Júlio não disse se valia: pediu que cada tapete fosse traçado numa folha e perguntou se virar a folha muda o tapete. Um em cima do outro, eram iguais. São **2 jeitos**.',
          'Caso novo, sem a folha pronta: com 4 quadradinhos, também dá 2 jeitos (1 fileira de 4 ou 2 de 2).',
        ],
      },
    ],
    guarde: [
      [
        'Diga a condição',
        '“Sem buraco, e girar não faz outro.” A turma precisa saber a regra do modelo.',
      ],
      ['Uma coisa por vez', 'Na primeira investigação, só uma mudança. Assim dá para comparar.'],
      ['Gesto também explica', 'Aos 5 e 6 anos, apontar ou desenhar basta como explicação.'],
    ],
    casos: [
      {
        caso: 'Num 2º ano, cada criança tem uma balança de pratos e cubinhos iguais.',
        pergunta: 'O que pedir antes de deixar mexer?',
        r: 'Que cada uma diga quantos cubinhos equilibram a peça. A previsão dá o que comparar com a balança.',
      },
      {
        caso: 'A investigação com a balança acabou.',
        pergunta: 'Como saber se a ideia passou para um caso novo?',
        r: 'Mostrar o desenho de outra peça e pedir a previsão, sem cubinhos. A criança precisa usar a relação que descobriu.',
      },
    ],
    semana: {
      t: 'Nesta semana: a sua experiência em seis partes',
      passos: [
        'Antes de levar um material ou um aplicativo, escreva as seis partes. Na educação infantil ainda não há prova: é preparação de base.',
      ],
      quadro: {
        cab: ['', 'A minha experiência'],
        linhas: [
          ['A pergunta de previsão', ''],
          ['O que muda (uma coisa)', ''],
          ['O que se observa', ''],
          ['Como guarda o que fez', ''],
          ['A explicação que vou pedir', ''],
          ['O caso novo, com menos apoio', ''],
        ],
        larguras: '52mm 1fr',
      },
    },
    sinal: 'A turma previu, comparou e explicou um caso novo com menos apoio.',
  },
  {
    titulo: 'Criar problemas realmente básicos, intermediários e avançados',
    ideia: 'O nível muda quando muda a decisão que o problema pede. Número maior não muda o nível.',
    partes: [
      {
        t: 'O avançado com número grande',
        antes: [
          'No 6º ano, a lista básica tinha 3 sucos e 4 sanduíches. A avançada, 30 sucos e 40 sanduíches. Quem resolveu a primeira resolveu a outra do mesmo jeito. O que sobe de um degrau para o outro é a decisão:',
        ],
        fig: desenho(
          640,
          170,
          'Três degraus: básico, aplicar uma relação; intermediário, organizar casos com uma restrição; avançado, provar um limite e construir o caso',
          degrau(10, 106, 200, 60, 1, ['Básico: aplicar', 'uma relação'], 'verdeClaro'),
          degrau(
            210,
            64,
            200,
            102,
            2,
            ['Intermediário:', 'organizar casos', 'com uma restrição'],
            'amareloClaro',
          ),
          degrau(
            410,
            10,
            220,
            156,
            3,
            ['Avançado:', 'provar um limite', 'e construir o caso', 'que chega nele'],
            'roxoClaro',
          ),
        ),
        depois: [
          'Variar só os números consolida um procedimento, mas não ensina uma estratégia nova.',
        ],
      },
      {
        t: 'A lanchonete em três níveis',
        antes: [],
        problema:
          'Básico: 3 sucos e 4 sanduíches, quantos lanches? Intermediário: o suco de laranja não vai com queijo. Avançado: quantos itens, no mínimo, para oferecer pelo menos 20 lanches?',
        fig: desenho(
          640,
          140,
          'Tabela de três sucos por quatro sanduíches com uma casa riscada; ao lado, as contas do avançado',
          tabela(
            6,
            6,
            [84, 62, 62, 62, 62],
            [
              ['', 'queijo', 'atum', 'ovo', 'frango'],
              ['laranja', '', '', '', ''],
              ['uva', '', '', '', ''],
              ['limão', '', '', '', ''],
            ],
            { h: 32, t: 15 },
          ),
          errado(121, 54, 11),
          txt(350, 28, 'Básico: 3 × 4 = 12', { a: 'start', t: 17 }),
          txt(350, 58, 'Intermediário: 12 − 1 = 11', { a: 'start', t: 17 }),
          txt(350, 88, 'Avançado: 4 × 5 = 20, 9 itens', { a: 'start', t: 17, c: 'roxo' }),
          txt(350, 118, 'Com 8 itens: no máximo 4 × 4 = 16', { a: 'start', t: 17, c: 'roxo' }),
        ),
        depois: [
          'Debinha achou os 9 itens e parou. “E com 8 itens, dá?” Ela testou 4 e 4, 3 e 5, 2 e 6: o máximo é 16. A solução completa tem as duas partes: mostrar que 9 dá e mostrar que 8 não basta.',
        ],
      },
    ],
    guarde: [
      [
        'Qual decisão nova?',
        'Se a frase do avançado for só “os números são maiores”, ele ainda não é avançado.',
      ],
      ['A restrição', 'Uma condição que tira casos obriga a turma a organizar a lista.'],
      ['Solução completa', 'Mostrar que dá e mostrar que não dá para fazer melhor. Combine antes.'],
    ],
    casos: [
      {
        caso: 'No 7º ano, o problema básico pede quantas duplas se formam com 4 alunos.',
        pergunta: 'Que versão é de fato intermediária?',
        r: 'Com a condição de que dois alunos não fiquem juntos: das 6 duplas, sobram 5. Com mais alunos, só a conta cresce.',
      },
      {
        caso: 'No 9º ano, pede-se o maior número de peças que cabem numa caixa. Um aluno mostrou um arranjo com 10 e parou.',
        pergunta: 'O que falta?',
        r: 'Mostrar por que 11 não cabem. Sem o limite, 10 é só um exemplo que deu certo.',
      },
    ],
    semana: {
      t: 'Nesta semana: um tema, três decisões',
      passos: [
        'Escolha um tema da turma e escreva um problema em cada degrau.',
        'Ao lado, uma frase: que decisão nova ele pede?',
      ],
      quadro: {
        cab: ['', 'O problema', 'A decisão nova'],
        linhas: [
          ['Básico', '', ''],
          ['Intermediário', '', ''],
          ['Avançado', '', ''],
        ],
        larguras: '32mm 1.5fr 1fr',
      },
    },
    sinal: 'As três frases são diferentes, e o avançado pede um argumento além do número.',
  },
  {
    titulo: 'Dar pistas graduais e diagnosticar sem adivinhar',
    ideia: 'Pergunte como o aluno pensou antes de concluir a causa. Só depois escolha a pista.',
    partes: [
      {
        t: '“Tente de novo”',
        antes: [
          'Júlio corrigia as listas do 3º ano com um X e um bilhete: “tente de novo”. No dia seguinte, os mesmos erros voltavam. Faltava informação. Primeiro, ouvir o caminho. Depois, pistas em degraus:',
        ],
        fig: desenho(
          640,
          170,
          'Três degraus de pista: a tarefa, a representação e a relação',
          degrau(10, 106, 200, 60, 1, ['A tarefa: o que', 'a pergunta pede?'], 'verdeClaro'),
          degrau(
            210,
            60,
            200,
            106,
            2,
            ['A representação:', 'desenhe, marque,', 'organize'],
            'amareloClaro',
          ),
          degrau(
            410,
            14,
            220,
            152,
            3,
            ['A relação:', 'só no fim, com', 'outro exemplo'],
            'coralClaro',
          ),
        ),
        depois: [
          'Ler o enunciado junto é apoio de leitura, e não pista. Anote os dois em separado.',
        ],
      },
      {
        t: 'Quatro notas e três moedas',
        antes: [],
        problema: 'Lia tem 4 notas de 10 reais e 3 moedas de 1 real. Quanto dinheiro ela tem?',
        fig: desenho(
          640,
          120,
          'Quatro notas de dez, contadas 10, 20, 30, 40, e três moedas de um, contadas 41, 42, 43',
          ...[1, 2, 3, 4].map(
            (n) =>
              nota(8 + (n - 1) * 100, 14, 10) +
              txt(52 + (n - 1) * 100, 96, n * 10, { t: 21, c: 'azul' }),
          ),
          ...[1, 2, 3].map(
            (n) =>
              moeda(446 + (n - 1) * 72, 38, '1', 24) +
              txt(446 + (n - 1) * 72, 96, 40 + n, { t: 21, c: 'azul' }),
          ),
        ),
        depois: [
          'Debinha escreveu 7. Júlio perguntou como ela pensou, e ela juntou 4 e 3: contou coisas, e não dinheiro. Primeiro degrau: “A pergunta quer saber quantas coisas ou quanto dinheiro?” Segundo: “Desenhe e escreva quanto vale cada uma.” Ela contou até **R$ 43**, e o terceiro degrau nem foi preciso.',
          'No dia seguinte, um caso novo sem ajuda: 2 notas de 5 e 6 moedas de 1. São R$ 16.',
        ],
      },
    ],
    guarde: [
      ['Ouça o caminho', 'O mesmo número errado pode vir de caminhos diferentes.'],
      [
        'Suba um degrau',
        'Tarefa, representação, relação. A solução só depois da tentativa encerrada.',
      ],
      ['Registre a ajuda', 'Anote o degrau usado e ofereça um caso novo sem a mesma pista.'],
    ],
    casos: [
      {
        caso: 'Um aluno do 3º ano responde 7 para “quantas rodas têm 5 bicicletas?”.',
        pergunta: 'O que fazer antes de corrigir?',
        r: 'Pedir que mostre como chegou ao 7. Ele pode ter somado 5 e 2, lido errado ou contado outra coisa.',
      },
      {
        caso: 'Ele mostrou que juntou as 5 bicicletas com as 2 rodas. A pista sobre a tarefa não bastou.',
        pergunta: 'Qual é o degrau seguinte?',
        r: 'Pedir que desenhe as bicicletas com as rodas. Dizer a multiplicação pula para o último degrau.',
      },
    ],
    semana: {
      t: 'Nesta semana: uma pergunta e três pistas',
      passos: [
        'Escolha um problema da próxima lista e prepare o quadro antes da aula.',
        'Durante a aula, marque até que degrau cada aluno precisou ir.',
      ],
      quadro: {
        cab: ['', 'Escreva antes da aula'],
        linhas: [
          ['A pergunta para ver como pensou', ''],
          ['Pista 1: a tarefa', ''],
          ['Pista 2: a representação', ''],
          ['Pista 3: a relação', ''],
          ['O caso novo', ''],
        ],
        larguras: '56mm 1fr',
      },
    },
    sinal:
      'A primeira pista não entregou a conta, e o registro separou a ajuda do que o aluno fez.',
  },
  {
    titulo: 'Ensinar argumentação antes da segunda fase',
    ideia: 'Tentativas mostram um padrão. Uma prova dá uma razão que vale sempre.',
    partes: [
      {
        t: 'A resposta certa com nota baixa',
        antes: [
          'Na segunda fase da OBMEP, uma aluna do ensino médio escreveu: “tentei de vários jeitos e não deu”. Ganhou poucos pontos. A prova dessa fase é discursiva, e conta o caminho escrito. No regulamento de 2026, são 6 questões em 3 horas; confira sempre o do ano. A rubrica procura três evidências:',
        ],
        fig: desenho(
          640,
          120,
          'Rubrica de três evidências: a propriedade geral, o que ela diz no caso e a conclusão',
          quadro(
            6,
            6,
            200,
            106,
            '1. Propriedade',
            ['algo que vale', 'em todos os casos'],
            'azulClaro',
          ),
          quadro(
            220,
            6,
            200,
            106,
            '2. Neste caso',
            ['o que a propriedade', 'obriga aqui'],
            'amareloClaro',
          ),
          quadro(434, 6, 200, 106, '3. Conclusão', ['ligada às', 'duas primeiras'], 'verdeClaro'),
        ),
        depois: ['Texto comprido não vale ponto, e quantidade de exemplos também não.'],
      },
      {
        t: 'O tabuleiro sem dois cantos',
        antes: [],
        problema:
          'Tiramos dois cantos opostos de um tabuleiro de xadrez. Dá para cobrir as 62 casas que sobram com dominós, cada um sobre duas casas vizinhas?',
        fig: desenho(
          640,
          180,
          'Tabuleiro de oito por oito sem os dois cantos claros opostos e com um dominó; o dominó cobre sempre uma casa clara e uma escura',
          ...Array.from(
            { length: 64 },
            (_, i) => [i % 8, Math.floor(i / 8)] as [number, number],
          ).map(([c, r]) =>
            (c === 0 && r === 0) || (c === 7 && r === 7)
              ? ''
              : ret(60 + c * 22, 2 + r * 22, 22, 22, {
                  c: (c + r) % 2 ? '#8b6bd1' : '#efe7fb',
                  b: 'noite',
                  e: 1,
                }),
          ),
          ret(60 + 3 * 22 + 3, 2 + 3 * 22 + 3, 38, 16, { b: 'amarelo', e: 4, r: 7 }),
          linhas(290, 34, ['O dominó cobre sempre', '1 casa clara e 1 escura.'], {
            a: 'start',
            t: 18,
          }),
          linhas(290, 92, ['Os cantos tirados são claros:', 'sobram 30 claras e 32 escuras.'], {
            a: 'start',
            t: 18,
          }),
          txt(290, 156, 'Não dá para cobrir.', { a: 'start', t: 20, c: 'coral' }),
        ),
        depois: [
          '“Se eu mostrar dez tentativas que não dão, já vale como prova?” Não. Júlio perguntou o que não muda, em qualquer lugar onde se ponha um dominó. Debinha pintou o tabuleiro em duas cores e achou a razão.',
        ],
      },
    ],
    guarde: [
      [
        'O que não muda?',
        'Numa impossibilidade, procure uma propriedade que vale em qualquer escolha.',
      ],
      [
        'Caminhos diferentes',
        'A rubrica aceita métodos diferentes que acertam a passagem decisiva.',
      ],
      ['Outro problema', 'O exemplo resolvido ensina a escrever. A avaliação usa outro.'],
    ],
    casos: [
      {
        caso: 'Duas soluções chegam à mesma conclusão. Uma tem a propriedade geral, em 3 linhas. A outra tem 3 páginas de exemplos.',
        pergunta: 'Como a rubrica pontua?',
        r: 'Mais para a de 3 linhas. Exemplos, por muitos que sejam, mostram só um padrão.',
      },
      {
        caso: 'Uma aluna afirma que não dá para pagar exatamente R$ 11 só com notas de R$ 2 e mostra 5 tentativas.',
        pergunta: 'Que pergunta leva à prova?',
        r: '“O que acontece com o total a cada nota a mais?” O total é sempre par, e 11 é ímpar.',
      },
    ],
    semana: {
      t: 'Nesta semana: uma rubrica com três evidências',
      passos: ['Escolha um problema de provar e escreva a rubrica antes de corrigir.'],
      quadro: {
        cab: ['A evidência', 'Resposta que atende', 'Resposta que atende em parte'],
        linhas: [
          ['1. A propriedade geral:', '', ''],
          ['2. O que ela diz neste caso:', '', ''],
          ['3. A conclusão:', '', ''],
        ],
        larguras: '1fr 1fr 1fr',
      },
    },
    sinal: 'A rubrica descreve a passagem decisiva e não conta páginas nem exemplos.',
  },
  {
    titulo: 'Organizar retomada, variação e avaliação reservada',
    ideia:
      'Repetir logo depois mede memória. Voltar dias depois, com outra aparência, mede a ideia.',
    partes: [
      {
        t: 'Todo mundo acertou na sexta',
        antes: [
          'Na segunda, o 7º ano aprendeu a contar apertos de mão entre 5 amigos. Na sexta, o mesmo problema: todos acertaram. Um mês depois, a mesma ideia veio num campeonato, e quase ninguém reconheceu. O treino precisa de três peças:',
        ],
        fig: desenho(
          640,
          120,
          'Linha de quatro semanas: ensina no dia 1, primeira retomada na semana 2, segunda na semana 3, item reservado na semana 4',
          traco(
            [
              [30, 60],
              [612, 60],
            ],
            { e: 4, b: 'cinza' },
          ),
          ...(
            [
              [60, 'ensina', 'dia 1', 'azul'],
              [230, 'retomada 1', 'outra aparência', 'verde'],
              [410, 'retomada 2', 'outra aparência', 'verde'],
              [572, 'reservado', 'nunca visto', 'coral'],
            ] as [number, string, string, string][]
          ).map(
            ([a, s, d, c]) =>
              circ(a, 60, 13, { c }) +
              txt(a, 32, s, { t: 18 }) +
              txt(a, 98, d, { t: 16, p: 600, c: 'texto' }),
          ),
        ),
        depois: [
          'Separe o item reservado antes de começar, e não o use para ensinar. O gabarito não circula durante a tentativa.',
        ],
      },
      {
        t: 'O campeonato de seis times',
        antes: [],
        problema:
          'Num campeonato de 6 times, cada time joga uma vez contra cada um dos outros. Quantos jogos tem o campeonato?',
        fig: desenho(
          640,
          170,
          'Tabela dos seis times: cada par aparece uma vez, 15 jogos; o jogo A contra B está em destaque',
          ...['A', 'B', 'C', 'D', 'E', 'F'].map(
            (s, i) => txt(96 + i * 44, 16, s, { t: 17 }) + txt(56, 41 + i * 24, s, { t: 17 }),
          ),
          ...Array.from(
            { length: 36 },
            (_, i) => [i % 6, Math.floor(i / 6)] as [number, number],
          ).map(([c, r]) =>
            ret(74 + c * 44, 24 + r * 24, 44, 24, {
              c:
                c > r
                  ? r === 0 && c === 1
                    ? 'amarelo'
                    : 'azulClaro'
                  : c === r
                    ? 'linha'
                    : r === 1 && c === 0
                      ? '#fff0bf'
                      : 'papel',
              b: 'cinza',
              e: 1.4,
            }),
          ),
          txt(370, 50, 'A × B e B × A:', { a: 'start', t: 19 }),
          txt(370, 76, 'é o mesmo jogo.', { a: 'start', t: 19 }),
          txt(370, 118, '6 × 5 ÷ 2 = 15 jogos', { a: 'start', t: 21, c: 'azul' }),
        ),
        depois: [
          'Dedé fez 6 × 5 e escreveu 30. Júlio apontou um jogo só, A contra B: “Este jogo, você contou quantas vezes?” Ele achou os dois registros e dividiu por 2.',
          'Na gaveta, um item reservado: 7 pontos num círculo, quantos segmentos ligam dois deles? São 21.',
        ],
      },
    ],
    guarde: [
      [
        'Mesma ideia, outra cara',
        'Apertos de mão, jogos, estradas: a contagem de duplas é a mesma.',
      ],
      ['O registro separa', 'Primeira exposição, com pista, revisão, sem ajuda.'],
      ['Voltar não é descer', 'Quem retoma os fundamentos continua com acesso ao desafio.'],
    ],
    casos: [
      {
        caso: 'Na segunda, o 7º ano contou as duplas que se formam com 5 sabores de sorvete.',
        pergunta: 'Que problema usar duas semanas depois?',
        r: 'Quantas estradas ligam 5 cidades, duas a duas. São 10, como nos sabores, mas o problema não parece o mesmo.',
      },
      {
        caso: 'Você vai montar o simulado do fim do mês.',
        pergunta: 'Que cuidado protege a avaliação reservada?',
        r: 'Separar os itens agora e não usá-los em aula nem na lista. Item já corrigido tem resposta conhecida.',
      },
    ],
    semana: {
      t: 'Nesta semana: o calendário de um assunto',
      passos: [
        'Escolha um assunto e marque as datas das quatro semanas.',
        'Guarde o item reservado num envelope ou numa pasta à parte.',
      ],
      quadro: {
        cab: ['', 'Data', 'O problema'],
        linhas: [
          ['O dia em que ensino', '', ''],
          ['Retomada 1', '', ''],
          ['Retomada 2', '', ''],
          ['Item reservado', '', ''],
        ],
        larguras: '44mm 28mm 1fr',
      },
    },
    sinal: 'As retomadas mudaram de aparência, e ninguém viu o item reservado antes da hora.',
  },
  {
    titulo: 'Acessibilidade e acompanhamento por perfil',
    ideia: 'O apoio vai na camada que trava. A decisão matemática continua com o aluno.',
    partes: [
      {
        t: 'A folha mais fácil',
        antes: [
          'No 5º ano, Dedé tinha dificuldade para segurar o lápis e traçar figuras. Júlio deu a ele uma folha mais curta e mais fácil, e tirou o desafio que ele conseguia. A dificuldade era na mão, e não no raciocínio.',
        ],
        fig: desenho(
          640,
          120,
          'Camadas de uma tarefa: ler, ver, falar, mover e escrever recebem apoio; a decisão matemática fica',
          ...['ler', 'ver', 'falar', 'mover', 'escrever'].map(
            (s, i) =>
              ret(6 + i * 127, 6, 120, 40, { c: 'azulClaro', r: 9 }) +
              txt(66 + i * 127, 32, s, { t: 18 }),
          ),
          ret(6, 66, 628, 46, { c: 'verdeClaro', r: 9 }),
          txt(320, 96, 'a decisão matemática: não muda', { t: 19, c: 'verde' }),
        ),
        depois: [
          'Em cima, o apoio: enunciado lido em voz alta, figura ampliada, resposta falada ou apontada. E a cor nunca é a única pista.',
        ],
      },
      {
        t: 'Quantos triângulos?',
        antes: [],
        problema:
          'Num triângulo grande, dois segmentos saem do vértice de cima e vão até a base. Quantos triângulos há na figura?',
        fig: desenho(
          640,
          160,
          'Triângulo com vértice A em cima e pontos B, C, D e E na base; três triângulos pequenos, dois formados por vizinhos e o grande',
          poli(
            [
              [170, 14],
              [40, 128],
              [300, 128],
            ],
            { c: 'amareloClaro', ...N, e: 3 },
          ),
          traco(
            [
              [170, 14],
              [126, 128],
            ],
            { e: 3 },
          ),
          traco(
            [
              [170, 14],
              [214, 128],
            ],
            { e: 3 },
          ),
          txt(190, 18, 'A', { t: 19 }),
          ...[
            ['B', 40],
            ['C', 126],
            ['D', 214],
            ['E', 300],
          ].map(([s, a]) => txt(a as number, 152, s as string, { t: 19 })),
          txt(360, 40, 'pequenos: ABC, ACD, ADE', { a: 'start', t: 17 }),
          txt(360, 76, 'dois vizinhos: ABD, ACE', { a: 'start', t: 17 }),
          txt(360, 112, 'o grande: ABE', { a: 'start', t: 17 }),
          txt(360, 148, '3 + 2 + 1 = 6', { a: 'start', t: 20, c: 'azul' }),
        ),
        depois: [
          'Desta vez, a folha era a mesma da turma, com letras nos vértices. Dedé disse cada triângulo pelas três letras, Júlio traçou, e ele chegou a **6**. O registro tem duas linhas: “Decisão: dele, contou os 6, por tamanho. Ajuda: o traço foi meu.”',
        ],
      },
    ],
    guarde: [
      [
        'Onde trava?',
        'Ler, ver, falar, mover ou escrever. Descubra a camada antes de mudar a tarefa.',
      ],
      ['Duas linhas', 'Anote em separado a decisão do aluno e a ajuda que ele recebeu.'],
      ['Prova oficial', 'O atendimento segue o regulamento. O pedido passa pela escola, no prazo.'],
    ],
    casos: [
      {
        caso: 'Uma aluna do 4º ano com baixa visão resolve bem o que é lido em voz alta, mas não enxerga as figuras pequenas da folha.',
        pergunta: 'Que apoio mantém o desafio?',
        r: 'Ampliar a figura e manter o mesmo problema. Trocar de problema muda o que se observa.',
      },
      {
        caso: 'No tablet, a turma arrasta peças para completar uma figura. Um aluno com dificuldade motora sabe qual peça vai em cada lugar.',
        pergunta: 'Como registrar?',
        r: 'A escolha das peças como dele, e o arraste como ajuda. Marcar tudo como ajuda apaga a decisão.',
      },
    ],
    semana: {
      t: 'Nesta semana: uma atividade revista para um aluno',
      passos: [
        'Escolha uma atividade da próxima lista e um aluno real. Planeje junto, com os recursos que ele já usa.',
      ],
      quadro: {
        cab: ['A atividade pede', 'O que pode travar', 'O apoio'],
        linhas: [
          ['Leitura', '', ''],
          ['Visão', '', ''],
          ['Movimento', '', ''],
          ['Escrita', '', ''],
          ['Matemática', '', 'não muda'],
        ],
        larguras: '38mm 1fr 1fr',
      },
    },
    sinal: 'O aluno enfrentou o mesmo problema da turma, e o registro separou a decisão da ajuda.',
  },
  {
    titulo: 'Revisar matemática, tecnologia e aparência',
    ideia: 'Todo problema que entra na sala passa antes por você, resolvido por você.',
    partes: [
      {
        t: 'O gabarito errado',
        antes: [
          'Na véspera de um simulado, Júlio baixou uma lista pronta e projetou sem resolver. O fundo da sala não lia as frações, e duas alternativas estavam certas. O parecer de uma revisão tem quatro conferências:',
        ],
        fig: desenho(
          640,
          120,
          'Quatro conferências: matemática, funcionamento, acesso e evidência',
          ...(
            [
              ['Matemática', ['hipótese, conta', 'e resposta única'], 'azulClaro'],
              ['Funcionamento', ['começa em branco e', 'aceita outra solução'], 'verdeClaro'],
              ['Acesso', ['dá para ler do', 'fundo e no celular'], 'amareloClaro'],
              ['Evidência', ['mostra o que', 'eu quero ver'], 'roxoClaro'],
            ] as [string, string[], string][]
          ).map(([s, l, c], i) => quadro(4 + i * 159, 6, 153, 106, s, l, c, 15)),
        ),
        depois: [
          'Um teste automático confere o programa. Se a atividade ensina, você vê com alguém que ainda não sabe o assunto.',
        ],
      },
      {
        t: 'Duas moedas',
        antes: [],
        problema:
          'Jogamos duas moedas ao mesmo tempo. Qual é a probabilidade de sair uma cara e uma coroa?',
        fig: desenho(
          640,
          130,
          'Quatro resultados: cara e cara, cara e coroa, coroa e cara, coroa e coroa; os dois do meio têm uma de cada',
          ...(
            [
              ['cara', 'cara'],
              ['cara', 'coroa'],
              ['coroa', 'cara'],
              ['coroa', 'coroa'],
            ] as [string, string][]
          ).map(
            ([a, b], i) =>
              ret(6 + i * 159, 4, 150, 84, {
                c: a !== b ? 'amareloClaro' : 'papel',
                b: a !== b ? 'amarelo' : 'linha',
                e: 3,
                r: 12,
              }) +
              circ(44 + i * 159, 46, 30, { c: 'azulClaro', ...N }) +
              txt(44 + i * 159, 51, a, { t: 15 }) +
              circ(118 + i * 159, 46, 30, { c: 'coralClaro', ...N }) +
              txt(118 + i * 159, 51, b, { t: 15 }),
          ),
          txt(320, 122, '2 de 4 resultados: a probabilidade é 1/2', { t: 19, c: 'azul' }),
        ),
        depois: [
          'O gabarito da lista dizia 1/3: contou “uma de cada” como um caso só. Com uma moeda de cada cor, aparecem **4 resultados com a mesma chance**.',
          'Depois, a aparência: projetado na sala vazia e visto da última carteira, o item pediu letra maior.',
        ],
      },
    ],
    guarde: [
      ['Resolva antes', 'Primeiro a sua solução, depois o gabarito de outra pessoa.'],
      ['Outra vista', 'Redesenhe a figura de outro jeito e veja se a conclusão continua valendo.'],
      ['Do fundo da sala', 'Veja o material onde a turma vai ver: projetor, celular, tablet.'],
    ],
    casos: [
      {
        caso: 'Um item pergunta a probabilidade de tirar soma 7 com dois dados. O gabarito diz 1/11.',
        pergunta: 'O que conferir primeiro?',
        r: 'Os 36 pares de resultados. As 11 somas não têm a mesma chance. Seis pares dão 7: 6/36 = 1/6.',
      },
      {
        caso: 'A figura parece um quadrado, mas o enunciado só diz “quadrilátero de lados iguais”.',
        pergunta: 'O que a revisão faz?',
        r: 'Desenha um losango que não é quadrado e vê se a conclusão continua. Se depender do ângulo reto, o item tem um erro.',
      },
    ],
    semana: {
      t: 'Nesta semana: três itens revisados antes da aula',
      passos: [
        'Escolha um item fechado, um aberto e um com figura. Resolva cada um antes de olhar o gabarito.',
        'Escreva o parecer nas quatro colunas.',
      ],
      quadro: {
        cab: ['O item', 'Matemática', 'Funcionamento', 'Acesso', 'Evidência'],
        linhas: [
          ['Fechado', '', '', '', ''],
          ['Aberto', '', '', '', ''],
          ['Com figura', '', '', '', ''],
        ],
        larguras: '26mm 1fr 1fr 1fr 1fr',
      },
    },
    sinal: 'Você resolveu os três itens, e o parecer separa as quatro conferências.',
  },
  {
    titulo: 'Planejar e conduzir uma unidade completa',
    ideia: 'Uma boa unidade ensina a turma e informa a próxima aula.',
    partes: [
      {
        t: 'A unidade que era uma lista',
        antes: [
          'A unidade de contagem do 2º ano do médio era uma lista de 30 exercícios e um simulado. O simulado foi mal, e Júlio não sabia por quê: não havia registro do caminho. Uma unidade completa tem oito partes:',
        ],
        fig: desenho(
          640,
          120,
          'Oito partes da unidade, na ordem',
          ...[
            'diagnóstico',
            'explicação',
            'pistas',
            'caso novo',
            'rubrica',
            'retomada',
            'recado à família',
            'revisar o plano',
          ].map(
            (s, i) =>
              ret(4 + (i % 4) * 159, 6 + Math.floor(i / 4) * 58, 152, 48, {
                c: i < 4 ? 'azulClaro' : 'verdeClaro',
                r: 10,
              }) +
              txt(20 + (i % 4) * 159, 36 + Math.floor(i / 4) * 58, i + 1, { t: 17, c: 'azul' }) +
              txt(92 + (i % 4) * 159, 36 + Math.floor(i / 4) * 58, s, { t: 15 }),
          ),
        ),
        depois: [
          'O recado à família diz o que foi observado e o próximo passo, sem previsão de medalha.',
        ],
      },
      {
        t: 'Os números pares',
        antes: [],
        problema:
          'Com os algarismos 1, 2, 3, 4 e 5, sem repetir, quantos números de três algarismos são pares?',
        fig: desenho(
          640,
          130,
          'Três casas: a última com 2 escolhas, a primeira com 4 e a do meio com 3; o produto é 24',
          ...(
            [
              ['primeira', 4, '2ª escolha', 'azulClaro'],
              ['do meio', 3, '3ª escolha', 'azulClaro'],
              ['última', 2, '1ª escolha', 'amarelo'],
            ] as [string, number, string, string][]
          ).map(
            ([s, n, o, c], i) =>
              txt(70 + i * 120, 16, s, { t: 17, c: 'cinza' }) +
              ret(26 + i * 120, 26, 88, 62, { c, ...N, r: 9 }) +
              txt(70 + i * 120, 68, n, { t: 32 }) +
              txt(70 + i * 120, 112, o, { t: 16, c: i === 2 ? 'coral' : 'cinza' }),
          ),
          txt(400, 44, 'última: 2 ou 4', { a: 'start', t: 18 }),
          txt(400, 82, '2 × 4 × 3 = 24', { a: 'start', t: 24, c: 'azul' }),
        ),
        depois: [
          'São 60 números ao todo, e metade da turma respondeu 30. Primeiro degrau: “Dos 5 algarismos, quantos são pares?” Dois de cinco não é metade. Segundo: “Por qual casa você começa, se a regra está na última?” A árvore de trás para frente deu **24**.',
          'Caso novo, sem a árvore pronta: quantos são maiores que 300? A primeira casa tem 3 escolhas: 3 × 4 × 3 = 36.',
        ],
      },
    ],
    guarde: [
      ['Comece pelo diagnóstico', 'Ele mostra onde a turma vai tropeçar e ajuda a ler o simulado.'],
      ['Uma evidência por parte', 'Escreva o que você vai ver a turma fazer em cada uma.'],
      ['Revise o plano', 'Que explicação pediu outro desenho? Que pista entregou demais?'],
    ],
    casos: [
      {
        caso: 'Uma unidade de probabilidade tem explicação, 30 exercícios e um simulado.',
        pergunta: 'Que parte acrescentar primeiro?',
        r: 'Um diagnóstico de entrada com três itens curtos. Ele decide por onde a unidade começa.',
      },
      {
        caso: 'Uma mãe pergunta se o filho, do 7º ano, vai ganhar medalha na OBMEP.',
        pergunta: 'Que recado serve?',
        r: '“Ele organiza casos sozinho. O próximo passo é escrever a solução.” É uma evidência e um próximo passo.',
      },
    ],
    semana: {
      t: 'Nesta semana: o plano de uma unidade',
      passos: [
        'Escolha uma habilidade e uma turma real. Escreva o plano e conduza pelo menos a primeira semana.',
      ],
      quadro: {
        cab: ['A parte', 'O que vou fazer', 'O que vou ver a turma fazer'],
        linhas: [
          '1. Diagnóstico',
          '2. Explicação',
          '3. Pistas',
          '4. Caso novo',
          '5. Rubrica',
          '6. Retomada',
          '7. Recado à família',
          '8. Revisão do plano',
        ].map((s) => [s, '', '']),
        larguras: '42mm 1fr 1fr',
      },
    },
    sinal: 'O plano cabe na sua turma, e cada parte tem uma evidência que você consegue observar.',
  },
]
