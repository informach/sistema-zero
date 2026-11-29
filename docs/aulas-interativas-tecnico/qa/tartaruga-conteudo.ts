/**
 * A fonte editorial do extra "A Tartaruga" (Construtor): as falas gravadas (com as marcas do
 * ElevenLabs), as notas de tela, as falas do Zappy na página, os quizzes e o Passo a passo do
 * projeto. O gerador (`gerar-tartaruga.ts`) monta manifestos, roteiros e caderno a partir daqui.
 *
 * É o primeiro contato da criança com Python, opcional e ensinado do começo (currículo da jornada,
 * extras do Construtor: "ler, prever, alterar e criar desenhos"; inspirado nos exemplos Spinner,
 * Céu Estrelado e Corrida das Tartarugas da galeria). A criança trabalha nos blocos, com o Python
 * ao lado (o modo Ponte do Estúdio): cada bloco é uma linha do programa.
 *
 * - Aula 1, Ler, prever e mudar: a estrela pronta é lida no vídeo, a criança adivinha no quiz o que
 *   cada mudança faz e, na entrega, muda as pontas e acrescenta um ponto.
 * - Aula 2, Criar: o spinner nasce de um começo mínimo (só a tartaruga); a criança monta o repetir,
 *   o braço e a virada, e o quiz fecha a aula.
 *
 * ⚠️ O palco de gravação ainda não monta blocos Python: as partes com o Estúdio são gravadas à mão,
 * com o Na tela em prosa e as deixas da fala, como a parte do desenho do "Meu primeiro desenho no
 * Pinta". Só os gestos de página (o livro, Próxima parte, Concluir aula) levam colchetes.
 */

export type TartarugaTrecho = {
  key: string
  title: string
  kind: 'intro' | 'material' | 'quiz' | 'delivery'
  /** Fala do Zappy na página (depois do vídeo ou antes do quiz). Não é gravada. */
  ponte: string
  /** Fala gravada, com as marcas de interpretação. Vazia no quiz (sem vídeo). */
  text: string
  screen: string
  /** As frases que a Debinha (Aula 1) ou o Dedé (Aula 2) dizem na edição kids. */
  kids?: string[]
}

export type TartarugaQuiz = {
  passingScore: number
  questions: {
    id: string
    prompt: string
    choices: { id: string; label: string }[]
    correctChoiceIds: string[]
    explanation: string
  }[]
}

export type TartarugaAula = {
  slug: 'aula-1' | 'aula-2'
  title: string
  trechos: TartarugaTrecho[]
  quiz: TartarugaQuiz
}

const GRAVACAO_A_MAO =
  'Gravação à mão: o palco ainda não monta blocos Python, então os gestos no Estúdio vão em prosa.'

/** Verificar, enviar e o reconhecimento: as frases fixas, com "desenho" no lugar de "jogo". */
const entregarDesenho = (lista: string, pronto: string, depois: string) =>
  `[reassuring, encouraging voice] Se algo não funcionou no seu desenho, volte aos blocos e confira se ficou assim: ${lista}. [reassuring, encouraging voice] Depois de corrigir, rode de novo. [engaging, energetic, conversational voice] Funcionou? Clique em Verificar projeto. Se faltar alguma coisa, corrija os blocos e clique novamente. [engaging, energetic, conversational voice] Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar. [pleased, lively voice] ${pronto} [engaging, energetic, conversational voice] ${depois}`
const telaDoEnvio = (reconhecimento: string, saida: 'Concluir aula' | 'Próxima parte') =>
  `No "volte aos blocos e confira se ficou assim", mostrar os blocos conferidos. No "Funcionou? Clique em Verificar projeto", clicar em **Verificar projeto** e esperar a lista dos objetivos. No "Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto", clicar em **Enviar meu projeto**. No "e confirme em Enviar", confirmar em **Enviar**, na janela que abriu. No "${reconhecimento}", clicar em **Reduzir**, para voltar ao tamanho da aula. No "Quando aparecer Projeto enviado!, clique em ${saida}", clicar em **${saida}** [${saida === 'Concluir aula' ? 'concluir aula' : 'próxima parte'}].`

/** O material da Aula 1, na fala comum dos Poderes. */
const material: TartarugaTrecho = {
  key: 'material',
  title: 'O seu Passo a passo do projeto',
  kind: 'material',
  screen:
    'O material é o Passo a passo do projeto, o caderno do bloco de materiais. No "Olha, aqui está o Passo a passo do projeto", apontar o material [apontar livro]. No "Nele estão os passos", colocar o livro em tela cheia [livro tela cheia]. No "para ler, mudar e criar desenhos", passar da capa para a página seguinte [livro próxima]. No "nas duas aulas", passar mais uma página [livro próxima]. No "com os blocos e as linhas de Python", passar mais uma página [livro próxima]. No "Por isso, se você esquecer algum passo", passar mais uma página [livro próxima]. No "Se quiser", sair da tela cheia [livro sair da tela cheia]. No "você pode ler aqui mesmo", mostrar o livro no tamanho da aula [apontar livro]. No "também pode clicar em Baixar", clicar no botão **Baixar**, ao lado do nome do arquivo [baixar]. No "Agora clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. Não demonstrar a impressão nem os controles do leitor.',
  ponte:
    'Este é o seu Passo a passo do projeto! Quando precisar de um passo, você pode ler aqui mesmo ou baixar para guardar. Para continuar, clique em Próxima parte.',
  text: '[engaging, energetic, conversational voice] Olha, aqui está o Passo a passo do projeto. Nele estão os passos para ler, mudar e criar desenhos com a tartaruga nas duas aulas, com os blocos e as linhas de Python que você vai usar. Por isso, se você esquecer algum passo, é só voltar aqui e abrir o material. [upbeat, encouraging voice] Se quiser, você pode ler aqui mesmo. E, se preferir, também pode clicar em Baixar para guardar o material e consultar onde quiser. [confident, clear, unhurried voice] Agora clique em Próxima parte.',
}

export const tartarugaAula1: TartarugaAula = {
  slug: 'aula-1',
  title: 'A estrela da tartaruga',
  trechos: [
    {
      key: 'abertura',
      title: 'Uma tartaruga que desenha',
      kind: 'intro',
      kids: ['Mas eu nunca escrevi Python. Vou conseguir?', 'E se eu mudar esse cinco?'],
      screen: `${GRAVACAO_A_MAO} A parte é gravada no Estúdio da Parte 4, com o projeto de entrada (a estrela de 5 pontas), e termina na página da Parte 1. No "Olha esta tartaruga aqui", mostrar o Estúdio expandido no modo Ponte, com os blocos à esquerda e o Python à direita, e clicar em **Rodar de novo**: a tartaruga desenha a estrela dourada. No "à esquerda estão os blocos", passar o mouse pelos blocos. No "à direita está o Python", passar o mouse pelas linhas do Python. No "Repare: cada bloco é uma linha", clicar no bloco **repetir** e mostrar a linha \`for\` destacada no Python. Durante as perguntas da Debinha, manter a tela parada. No "Lá em cima, o bloco usar o módulo turtle", apontar o bloco e a linha \`import turtle\`. No "Em Configurações", apontar os três blocos **guardar** e as linhas \`PONTAS = 5\`, \`TAMANHO = 150\` e \`COR = "gold"\`. No "Em Ao iniciar, o bloco nova tartaruga", apontar o bloco e a linha \`t = turtle.Turtle()\`. No "Depois vem o repetir", apontar o **repetir** e os dois blocos de dentro. No "andar para frente", apontar o bloco e a linha \`t.forward(TAMANHO)\`. No "virar à direita", apontar o bloco e a linha \`t.right(180 - 180 / PONTAS)\`. No "Por último, manter a janela aberta", apontar o último bloco. No "Quando terminar, clique em Próxima parte", já na página da Parte 1, clicar em **Próxima parte** [próxima parte].`,
      ponte:
        'Nesta aventura, a tartaruga desenha o que o programa manda. Cada bloco é uma linha de Python. Quando terminar o vídeo, clique em Próxima parte.',
      text: '[upbeat, welcoming voice] Oi! Hoje você vai conhecer uma tartaruga que desenha. [interested, animated voice] Olha esta tartaruga aqui: ela anda, vira, e por onde passa deixa uma linha, como uma caneta. Ela acabou de desenhar uma estrela. [engaging, energetic, conversational voice] Quem manda nela é um programa escrito em Python, uma linguagem que muita gente usa no mundo todo. No Estúdio, à esquerda estão os blocos, e à direita está o Python. [interested, animated voice] Repare: cada bloco é uma linha do programa. Quando você muda um bloco, a linha muda junto. [curious] Mas eu nunca escrevi Python. Vou conseguir? [reassuring, encouraging voice] Vai, sim! Você monta com os blocos, que já conhece, e vai lendo o Python ao lado. Vamos ler este programa de cima para baixo. [confident, clear, unhurried voice] Lá em cima, o bloco usar o módulo turtle traz as ferramentas da tartaruga. Em Python, é a linha import turtle. [engaging, energetic, conversational voice] Em Configurações ficam os ajustes do desenho, cada um num bloco guardar. PONTAS guarda 5, TAMANHO guarda 150, e COR guarda gold, que é dourado em inglês. O nome em letras maiúsculas avisa que é um ajuste. [confident, clear, unhurried voice] Em Ao iniciar, o bloco nova tartaruga cria a tartaruga e guarda ela com o nome t. Depois, cores da caneta deixa a linha dourada. [engaging, energetic, conversational voice] Depois vem o repetir. Ele repete PONTAS vezes, ou seja, cinco vezes, o que está dentro dele: andar para frente TAMANHO passos e virar à direita. [engaging, energetic, conversational voice] A virada é uma conta: 180 menos 180 dividido por PONTAS. Com cinco pontas, a tartaruga vira 144 graus, e a estrela fecha certinho. Por último, manter a janela aberta deixa o desenho na tela. [curious] E se eu mudar esse cinco? [reassuring, encouraging voice] Boa pergunta! Antes de testar, você vai tentar adivinhar o que acontece. Quando terminar, clique em Próxima parte.',
    },
    material,
    {
      key: 'prever',
      title: 'Adivinhe antes de rodar',
      kind: 'quiz',
      screen: '',
      ponte:
        'Antes de mudar o programa, adivinhe o que a tartaruga vai desenhar! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Próxima parte.',
      text: '',
    },
    {
      key: 'mudar',
      title: 'Mude a estrela',
      kind: 'delivery',
      kids: ['E se o desenho ficar esquisito?'],
      screen: `${GRAVACAO_A_MAO} A parte começa com o Estúdio no tamanho da aula, com a estrela de 5 pontas. No "clique em Expandir", clicar em **Expandir**. No "confira se o modo é Ponte", apontar o botão **Ponte**, no alto do Estúdio. No "clique em Rodar de novo, no alto do Estúdio", clicar em **Rodar de novo**: a tartaruga desenha a estrela dourada. No "Agora clique no cinco", clicar no 5 do bloco **guardar PONTAS**. No "e escreva sete", apagar o 5, escrever 7 e clicar fora do bloco. No "Olha só: a linha do Python", apontar a linha \`PONTAS = 7\`. No "clique em Rodar de novo mais uma vez", clicar em **Rodar de novo**: a estrela de 7 pontas aparece. No "Agora clique no gold", clicar no texto **gold** do bloco **guardar COR**, escrever deeppink e clicar fora do bloco. Durante a pergunta da Debinha, manter a estrela à vista. No "Abra Turtle e depois Caneta e cores", abrir **🐢 Turtle** e **Caneta e cores** na paleta. No "arraste desenhar ponto", arrastar **desenhar ponto** até logo abaixo do **repetir**, fora dele, e acima de **manter a janela aberta**. No "Troque o dez por trinta", clicar no 10 do **desenhar ponto**, escrever 30 e clicar fora. No "Repare na linha t.dot", apontar a linha nova no Python. No "Rode de novo", clicar em **Rodar de novo**: a estrela rosa de 7 pontas, com um ponto no fim. ${telaDoEnvio('Pronto, a estrela agora é sua', 'Concluir aula')} Não preencher o recado.`,
      ponte:
        'Agora mude a estrela! Clique em Expandir e rode o programa. Troque o 5 de PONTAS por outro número ímpar e coloque desenhar ponto logo abaixo do repetir. Rode de novo. Depois clique em Verificar projeto, em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, clique em Concluir aula.',
      text: `[upbeat, welcoming voice] Agora o programa da estrela é seu! [confident, clear, unhurried voice] Primeiro, clique em Expandir, para o Estúdio ocupar a tela toda. Depois, confira se o modo é Ponte, com os blocos à esquerda e o Python à direita. [upbeat, encouraging voice] Agora teste: clique em Rodar de novo, no alto do Estúdio. A tartaruga desenha a estrela de cinco pontas. [confident, clear, unhurried voice] Vamos mudar as pontas. Agora clique no cinco do bloco guardar PONTAS e escreva sete. Depois clique fora do bloco. [interested, animated voice] Olha só: a linha do Python mudou junto, e agora diz PONTAS igual a sete. [upbeat, encouraging voice] Agora clique em Rodar de novo mais uma vez. Tá vendo? A estrela ganhou sete pontas, e a tartaruga fez a conta da virada sozinha. [confident, clear, unhurried voice] Se quiser outra cor, também dá. Agora clique no gold do bloco guardar COR e escreva o nome de uma cor em inglês, como deeppink, que é rosa forte. [curious] E se o desenho ficar esquisito? [reassuring, encouraging voice] Sem problema: é só voltar o número e rodar de novo. Use números ímpares, como cinco, sete ou nove: com eles, a estrela sempre fecha. [engaging, energetic, conversational voice] Agora a tartaruga vai terminar o desenho com um ponto. Abra Turtle e depois Caneta e cores, e arraste desenhar ponto para logo abaixo do repetir, fora dele. [confident, clear, unhurried voice] Troque o dez por trinta, para o ponto ficar grande. Repare na linha t.dot, que apareceu no Python. [upbeat, encouraging voice] Rode de novo. A estrela termina com um ponto bem no lugar onde a tartaruga parou. ${entregarDesenho(
        'em Configurações, PONTAS guarda um número diferente de cinco, e o desenhar ponto vem logo abaixo do repetir',
        'Pronto, a estrela agora é sua!',
        'Quando aparecer Projeto enviado!, clique em Concluir aula.',
      )}`,
    },
  ],
  quiz: {
    passingScore: 100,
    questions: [
      {
        id: 'sete-pontas',
        prompt:
          'Na estrela, `PONTAS = 5`. Se você trocar por `PONTAS = 7` e rodar de novo, o que a tartaruga desenha?',
        choices: [
          { id: 'a', label: 'A mesma estrela de 5 pontas.' },
          { id: 'b', label: 'Uma estrela de 7 pontas.' },
          { id: 'c', label: 'Só uma linha reta.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'O repetir roda PONTAS vezes: com 7, a tartaruga anda e vira 7 vezes. A virada também usa PONTAS, então a estrela fecha com 7 pontas.',
      },
      {
        id: 'tamanho',
        prompt: 'E se `TAMANHO` mudar de `150` para `50`?',
        choices: [
          { id: 'a', label: 'A estrela fica menor.' },
          { id: 'b', label: 'A estrela ganha mais pontas.' },
          { id: 'c', label: 'A linha fica mais grossa.' },
        ],
        correctChoiceIds: ['a'],
        explanation:
          'TAMANHO é quantos passos a tartaruga anda em cada ponta. Com menos passos, cada linha fica mais curta, e a estrela inteira fica menor.',
      },
      {
        id: 'linha-do-bloco',
        prompt: 'Qual linha de Python é o bloco **andar para frente** com TAMANHO?',
        choices: [
          { id: 'a', label: '`TAMANHO = 150`' },
          { id: 'b', label: '`t.right(TAMANHO)`' },
          { id: 'c', label: '`t.forward(TAMANHO)`' },
        ],
        correctChoiceIds: ['c'],
        explanation:
          'O t é a tartaruga, e forward quer dizer para frente. Então t.forward(TAMANHO) manda a tartaruga andar TAMANHO passos. O right é a virada à direita.',
      },
      {
        id: 'cor',
        prompt: 'A `COR` guarda `"gold"`. O que muda se você trocar por `"deeppink"`?',
        choices: [
          { id: 'a', label: 'Nada: a cor é só um nome.' },
          { id: 'b', label: 'A cor da linha da estrela.' },
          { id: 'c', label: 'O número de pontas.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'O bloco cores da caneta usa COR. Com deeppink, a tartaruga desenha a mesma estrela, com a linha rosa forte.',
      },
    ],
  },
}

export const tartarugaAula2: TartarugaAula = {
  slug: 'aula-2',
  title: 'O meu spinner',
  trechos: [
    {
      key: 'abertura',
      title: 'Um spinner feito de repetições',
      kind: 'intro',
      kids: ['Por que dividir 360 pelo número de braços?', 'E dá para fazer com mais braços?'],
      screen: `${GRAVACAO_A_MAO} A parte é gravada no Estúdio da Parte 2, com o projeto de referência (o spinner de seis braços), e termina na página da Parte 1. No "Olha este spinner aqui", mostrar o Estúdio expandido no modo Ponte e clicar em **Rodar de novo**: a tartaruga desenha os seis braços azuis. No "Cada braço é igual", apontar um braço na tela. No "anda para frente", apontar o bloco **andar para frente** e a linha \`t.forward(TAMANHO)\`. No "desenha um ponto", apontar **desenhar ponto**. No "anda para trás", apontar **andar para trás** e a linha \`t.back(TAMANHO)\`. No "Depois ela vira à esquerda", apontar **virar à esquerda** e a linha \`t.left(360 / REPETICOES)\`. No "O repetir faz isso", apontar o **repetir** e a linha \`for\`. Durante as perguntas do Dedé, manter a tela parada. No "Uma volta inteira tem 360 graus", desenhar com o mouse uma volta em torno do centro do spinner. No "Na próxima parte", voltar à página da Parte 1. No "Quando terminar, clique em Próxima parte", clicar em **Próxima parte** [próxima parte].`,
      ponte:
        'Na próxima parte, você monta o seu spinner com repetir, andar e virar. Quando terminar o vídeo, clique em Próxima parte.',
      text: '[upbeat, welcoming voice] Oi! Na aula passada, você leu e mudou a estrela da tartaruga. Hoje você vai criar um desenho seu: um spinner. [interested, animated voice] Olha este spinner aqui. Cada braço é igual: a tartaruga anda para frente, desenha um ponto na ponta e anda para trás, de volta ao centro. [engaging, energetic, conversational voice] Depois ela vira à esquerda e faz o próximo braço. O repetir faz isso REPETICOES vezes. Aqui, REPETICOES guarda seis, então são seis braços. [engaging, energetic, conversational voice] E quanto ela vira? A conta está no bloco virar à esquerda: 360 dividido por REPETICOES. [curious] Por que dividir 360 pelo número de braços? [reassuring, encouraging voice] Uma volta inteira tem 360 graus. Dividindo a volta pelo número de braços, os braços ficam com o mesmo espaço entre eles, e a tartaruga termina no lugar onde começou. [curious] E dá para fazer com mais braços? [upbeat, encouraging voice] Dá, sim! É só mudar o número de REPETICOES, e a conta acerta a virada sozinha. Na próxima parte, você monta o seu spinner, bloco por bloco. Quando terminar, clique em Próxima parte.',
    },
    {
      key: 'criar',
      title: 'Monte o seu spinner',
      kind: 'delivery',
      kids: ['E se os braços ficarem tortos?'],
      screen: `${GRAVACAO_A_MAO} A parte começa com o Estúdio no tamanho da aula, com o projeto de entrada: só a tartaruga, com REPETICOES guardando 1. No "clique em Expandir", clicar em **Expandir** e conferir o modo **Ponte**. No "Agora clique no um", clicar no 1 do bloco **guardar REPETICOES**, escrever 6 e clicar fora do bloco. No "Abra Programação e depois Repetições", abrir **🐍 Programação** e **Repetições** na paleta. No "arraste o repetir", arrastar **repetir** até logo abaixo de **cores da caneta**, acima de **manter a janela aberta**. No "Abra Programação e depois Variáveis", abrir **Variáveis** e arrastar o bloco de variável para cima do número do **repetir**, escolhendo REPETICOES. No "Abra Turtle e depois Movimento", abrir **🐢 Turtle** e **Movimento** e arrastar **andar para frente** para dentro do **repetir**. No "troque o cem pela variável TAMANHO", soltar a variável TAMANHO em cima do 100. No "Abra Caneta e cores", arrastar **desenhar ponto** para logo abaixo do **andar para frente** e trocar o 10 por 30. No "Volte a Movimento", arrastar **andar para trás** para logo abaixo do **desenhar ponto** e soltar TAMANHO em cima do 100. No "arraste virar à esquerda", arrastar **virar à esquerda** para o fim do **repetir**. No "Abra Números e matemática", arrastar **calcular** para cima do 90 do **virar à esquerda**, escrever 360 no primeiro número, escolher a divisão e soltar REPETICOES no segundo número. No "Repare na linha t.left", apontar a linha no Python. Durante a pergunta do Dedé, manter os blocos à vista. No "clique em Rodar de novo, no alto do Estúdio", clicar em **Rodar de novo**: a tartaruga desenha os seis braços. No "Troque o seis por oito", trocar o 6 por 8 e clicar em **Rodar de novo**. ${telaDoEnvio('Pronto, o spinner é seu', 'Próxima parte')} Não preencher o recado.`,
      ponte:
        'Agora monte o seu spinner! Clique em Expandir. Faça REPETICOES guardar 6 e monte o repetir com andar para frente, desenhar ponto, andar para trás e virar à esquerda 360 dividido por REPETICOES. Rode de novo. Depois clique em Verificar projeto, em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, clique em Próxima parte.',
      text: `[upbeat, welcoming voice] Agora é a sua vez de criar! Aqui só tem a tartaruga, e ainda nenhum braço. [confident, clear, unhurried voice] Primeiro, clique em Expandir, para o Estúdio ocupar a tela toda, e confira se o modo é Ponte. [confident, clear, unhurried voice] Em Configurações, REPETICOES guarda um. Agora clique no um e escreva seis: o seu spinner vai ter seis braços. [engaging, energetic, conversational voice] Agora o repetir. Abra Programação e depois Repetições, e arraste o repetir para logo abaixo de cores da caneta. [confident, clear, unhurried voice] O repetir vem com um número. Abra Programação e depois Variáveis, e coloque a variável REPETICOES em cima desse número. Assim, ele repete REPETICOES vezes. [engaging, energetic, conversational voice] Agora o braço, dentro do repetir. Abra Turtle e depois Movimento, e arraste andar para frente para dentro do repetir. Depois, troque o cem pela variável TAMANHO. [confident, clear, unhurried voice] Abra Caneta e cores, e arraste desenhar ponto para logo abaixo do andar para frente. Troque o dez por trinta. [confident, clear, unhurried voice] Volte a Movimento e arraste andar para trás para logo abaixo do ponto, também com TAMANHO. Assim, a tartaruga volta ao centro. [engaging, energetic, conversational voice] Por último, arraste virar à esquerda para o fim do repetir. Abra Números e matemática e coloque o calcular em cima do noventa. Escreva 360, escolha a divisão e coloque REPETICOES do outro lado. Repare na linha t.left, que divide 360 por REPETICOES. [curious] E se os braços ficarem tortos? [reassuring, encouraging voice] Confira se o virar à esquerda está dentro do repetir, depois do andar para trás. A tartaruga precisa voltar ao centro antes de virar. [upbeat, encouraging voice] Agora teste: clique em Rodar de novo, no alto do Estúdio. Tá vendo? A tartaruga desenha os seis braços, um de cada vez. [upbeat, encouraging voice] Troque o seis por oito e rode de novo. Olha só: oito braços, e a virada se ajustou sozinha. [engaging, energetic, conversational voice] Quer um desafio extra? O Passo a passo mostra como transformar o braço numa função chamada braco. ${entregarDesenho(
        'REPETICOES guarda um número maior que dois, e dentro do repetir estão andar para frente, desenhar ponto, andar para trás e virar à esquerda',
        'Pronto, o spinner é seu!',
        'Quando aparecer Projeto enviado!, clique em Próxima parte.',
      )}`,
    },
    {
      key: 'revisao',
      title: 'O que o seu spinner faz',
      kind: 'quiz',
      screen: '',
      ponte:
        'Agora mostre o que você descobriu sobre o seu spinner! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Concluir aula.',
      text: '',
    },
  ],
  quiz: {
    passingScore: 100,
    questions: [
      {
        id: 'graus',
        prompt:
          'O spinner tem `REPETICOES = 6`, e a virada é `t.left(360 / REPETICOES)`. Quantos graus a tartaruga vira depois de cada braço?',
        choices: [
          { id: 'a', label: '6 graus.' },
          { id: 'b', label: '360 graus.' },
          { id: 'c', label: '60 graus.' },
        ],
        correctChoiceIds: ['c'],
        explanation:
          'A conta é 360 dividido por 6, que dá 60. Seis viradas de 60 graus fazem uma volta inteira, e os braços ficam com o mesmo espaço entre eles.',
      },
      {
        id: 'oito',
        prompt: 'E se `REPETICOES` virar `8`?',
        choices: [
          { id: 'a', label: 'Oito braços, mais juntinhos.' },
          { id: 'b', label: 'Os mesmos seis braços.' },
          { id: 'c', label: 'Só um braço, mais comprido.' },
        ],
        correctChoiceIds: ['a'],
        explanation:
          'O repetir roda 8 vezes, e a virada passa a ser 360 dividido por 8, que dá 45 graus. São oito braços, mais perto uns dos outros.',
      },
      {
        id: 'voltar',
        prompt: 'Por que o braço tem **andar para trás** logo depois do ponto?',
        choices: [
          { id: 'a', label: 'Para apagar a linha do braço.' },
          { id: 'b', label: 'Para a tartaruga voltar ao centro antes de virar.' },
          { id: 'c', label: 'Para a tartaruga desenhar mais rápido.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'Todo braço começa no centro. Andando para trás o mesmo TAMANHO, a tartaruga volta ao centro, e a virada seguinte começa o próximo braço do mesmo lugar.',
      },
    ],
  },
}

export const tartarugaAulas: TartarugaAula[] = [tartarugaAula1, tartarugaAula2]

/** O Passo a passo do projeto: as montagens das duas aulas, para consultar quando quiser. */
export const tartarugaAjuda: {
  key: string
  aula: 'aula-1' | 'aula-2'
  title: string
  idea: string
  steps: string[]
  test: string
  correction: string
}[] = [
  {
    key: 'ler',
    aula: 'aula-1',
    title: 'Leia o programa da estrela',
    idea: 'No modo Ponte, os blocos ficam à esquerda e o Python à direita. Cada bloco é uma linha do programa: mudou o bloco, a linha muda junto.',
    steps: [
      'Bibliotecas: usar o módulo turtle traz as ferramentas da tartaruga (import turtle).',
      'Configurações: os blocos guardar PONTAS, TAMANHO e COR são os ajustes do desenho. O nome em letras maiúsculas avisa que é um ajuste.',
      'Ao iniciar: nova tartaruga cria a tartaruga com o nome t (t = turtle.Turtle()), e cores da caneta deixa a linha da cor de COR.',
      'O repetir roda PONTAS vezes o que está dentro dele: andar para frente TAMANHO passos (t.forward) e virar à direita (t.right).',
      'A virada é a conta 180 menos 180 dividido por PONTAS. Com 5 pontas, são 144 graus.',
      'Manter a janela aberta (turtle.done()) deixa o desenho na tela.',
    ],
    test: 'Clique em Rodar de novo, no alto do Estúdio: a tartaruga desenha a estrela dourada de 5 pontas.',
    correction:
      'Se o modo não for Ponte, clique em Ponte, no alto do Estúdio. Se a tartaruga não desenhar, clique em Rodar de novo mais uma vez.',
  },
  {
    key: 'mudar',
    aula: 'aula-1',
    title: 'Mude a estrela',
    idea: 'Os ajustes de Configurações mudam o desenho inteiro: o repetir e a virada usam PONTAS, então a estrela sempre fecha com números ímpares.',
    steps: [
      'Clique em Expandir, em cima do Estúdio, e confira se o modo é Ponte.',
      'Clique no 5 do bloco guardar PONTAS e escreva outro número ímpar, como 7 ou 9. Clique fora do bloco: a linha PONTAS do Python muda junto.',
      'Se quiser, clique no gold do bloco guardar COR e escreva outra cor em inglês, como deeppink (rosa forte), red (vermelho) ou green (verde).',
      'Abra Turtle e depois Caneta e cores, e arraste desenhar ponto para logo abaixo do repetir, fora dele.',
      'Troque o 10 do desenhar ponto por 30. No Python aparece a linha t.dot(30).',
      'Extra: arraste também desenhar círculo e teste onde ele aparece.',
    ],
    test: 'Clique em Rodar de novo: a estrela tem o novo número de pontas e termina com um ponto. Depois clique em Verificar projeto.',
    correction:
      'Se a estrela não fechar, use um número ímpar em PONTAS. Se o ponto aparecer em cada ponta, ele ficou dentro do repetir: arraste para logo abaixo dele.',
  },
  {
    key: 'criar',
    aula: 'aula-2',
    title: 'Monte o seu spinner',
    idea: 'Um braço é andar para frente, desenhar ponto e andar para trás. O repetir faz um braço por volta, e a virada de 360 dividido por REPETICOES espalha os braços pela volta inteira.',
    steps: [
      'Clique em Expandir e confira se o modo é Ponte. Clique no 1 do bloco guardar REPETICOES e escreva 6.',
      'Abra Programação e depois Repetições, e arraste repetir para logo abaixo de cores da caneta. Abra Variáveis e coloque REPETICOES em cima do número do repetir.',
      'Abra Turtle e depois Movimento, e arraste andar para frente para dentro do repetir. Coloque a variável TAMANHO em cima do 100.',
      'Abra Caneta e cores e arraste desenhar ponto para logo abaixo do andar para frente. Troque o 10 por 30.',
      'Volte a Movimento e arraste andar para trás para logo abaixo do ponto, também com TAMANHO.',
      'Arraste virar à esquerda para o fim do repetir. Em Números e matemática, coloque calcular em cima do 90, escreva 360, escolha a divisão e coloque REPETICOES do outro lado.',
    ],
    test: 'Clique em Rodar de novo: a tartaruga desenha seis braços. Troque o 6 por 8 e rode de novo: oito braços. Depois clique em Verificar projeto.',
    correction:
      'Se os braços ficarem tortos, confira se o virar à esquerda está dentro do repetir, depois do andar para trás. Se só aparecer um braço, confira se REPETICOES está no número do repetir.',
  },
  {
    key: 'extra',
    aula: 'aula-2',
    title: 'Desafio extra: o braço numa função',
    idea: 'Uma função guarda um pedaço do programa com um nome. Depois, é só chamar o nome para ele rodar.',
    steps: [
      'Abra Programação e depois Funções, e arraste definir a função para a área Meus moldes. Dê o nome braco, sem acento.',
      'Leve para dentro dela os três blocos do braço: andar para frente, desenhar ponto e andar para trás.',
      'No lugar deles, dentro do repetir, coloque chamar braco, antes do virar à esquerda.',
    ],
    test: 'Clique em Rodar de novo: o spinner continua igual, e no Python aparece def braco().',
    correction:
      'Se aparecer um erro, confira se o nome é o mesmo nos dois blocos, braco, e se o chamar braco está dentro do repetir.',
  },
]
