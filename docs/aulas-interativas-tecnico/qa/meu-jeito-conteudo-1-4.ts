/**
 * A fonte editorial das Aulas 1 a 4 de "O Jogo do Meu Jeito" (29/11/2026): as falas gravadas, as
 * notas de tela, os recados do Zappy na página e os passos do caderno. O gerador
 * (`gerar-meu-jeito.ts`) monta manifestos, roteiros e caderno a partir daqui.
 *
 * - Aula 1 (Estúdio): abertura, material, experiência `jeito-aparencia-regra`, o cenário e o título
 *   (o envio), quiz.
 * - Aula 2 (Pinta, pixel 32): abertura, experiência `jeito-pixel-grade`, contorno com o espelho,
 *   cores com o balde, luz e o envio (as quatro linhas de baixo vazias, para o fogo), quiz.
 * - Aula 3 (Pinta, a mesma cadeia): abertura, experiência `jeito-quadros`, o fogo do quadro 1, o
 *   quadro 2 duplicado com o Fantasma e o ritmo (o envio, que preenche a vaga `minha-nave`), quiz.
 * - Aula 4 (Pinta, vetor 64): abertura, experiência `jeito-vetor-formas`, a forma com a Caneta, as
 *   curvas e as crateras (o envio), quiz.
 *
 * Os rótulos são os da tela, conferidos no código em 29/11/2026: Estúdio (`blockCatalog*.ts` e
 * `palette.ts` do game-2d) e Pinta (`core/copy.ts`: Lápis, Borracha, Balde de tinta, Linha,
 * Retângulo, Conta-gotas, Espelho lado a lado, Selecionar e mover; no vetor, Selecionar, Editar os
 * pontos, Caneta, Círculo, Polígono, Ajustar, Preenchimento, Contorno, Sem cor, Ponto suave (a ação de
 * Editar os pontos que arredonda o canto, `makeSmooth`; o Transformar em curva só mostra as alças);
 * a faixa Spritesheet com Apagar quadro, Duplicar quadro e Fantasma do quadro anterior; a Prévia com
 * Reproduzir e Configurações da animação, Velocidade).
 */
import { encontrar, montagemPoder } from './construtor-poderes-conteudo'
import {
  aberturaDoJeito,
  type JeitoAula,
  type JeitoTrecho,
  montagemPinta,
  trechoDoMaterialDoJeito,
  trechoDoQuiz,
} from './meu-jeito-editorial'
import { JEITO_EXPERIENCIAS } from './meu-jeito-experiencias'
import { JEITO_GABARITO, type JeitoEtapa } from './meu-jeito-projeto'

const EXPANDIR: [voz: 'instrucao', texto: string, naTela: string] = [
  'instrucao',
  'Clique em Expandir, aqui em cima, para o Pinta ocupar a tela toda.',
  'clicar em **Expandir**',
]

const TITULO_ANTIGO = `Escrever ${JEITO_GABARITO.tituloOriginal}`
const TITULO_NOVO = `Escrever ${JEITO_GABARITO.titulo}`

/** Aula 1: o jogo pronto, a aparência e a regra, o cenário e o título. */
function aula1(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'Um jogo do seu jeito',
      nome: 'O Jogo do Meu Jeito',
      boasVindas:
        'Neste curso, o seu jogo da Nave Contra Asteroides vai ficar com a sua cara: a nave e as pedras vão ser desenhos seus.',
      contexto:
        'Este é o jogo pronto, do jeito que ele vai ficar no fim das oito aulas: a nave e as pedras foram desenhadas no Pinta.',
      olha: {
        texto:
          'Olha a nave aqui embaixo: o motor dela pulsa, e as pedras caem animadas, com as crateras e as chamas mexendo.',
        x: 400,
        y: 428,
      },
      pergunta: 'E as regras do jogo mudam quando a nave muda?',
      resposta: 'Isso você vai descobrir nesta aula.',
      convite: 'jogue a versão pronta e repare na nave e nas pedras.',
      ponte: 'Jogue a versão pronta e repare na nave e nas pedras desenhadas.',
      naoFazer: 'Não mostrar os blocos nem o Pinta: a descoberta é da criança.',
    }),
    trechoDoMaterialDoJeito(),
    JEITO_EXPERIENCIAS[1].trecho,
    montagemPoder<JeitoEtapa>({
      key: 'cenario',
      title: 'O cenário do seu jogo',
      etapa: 'cenario',
      objective: 'Trocar o cenário do jogo por um dos outros três, sem mexer nas regras.',
      ponte:
        'Troque o cenário: em Ao iniciar, no bloco Pôr o cenário atrás de tudo, escolha órbita, nebulosa ou estação.',
      falas: [
        [
          'conversa',
          'Este é o seu jogo da Nave Contra Asteroides, pronto, com tudo funcionando. Nesta aula, a aparência dele começa a ficar do seu jeito, e as regras continuam as mesmas.',
          '[apontar prévia]',
        ],
        encontrar('Ao iniciar'),
        [
          'instrucao',
          'Procure o bloco Pôr o cenário atrás de tudo. Ele escolhe a imagem do fundo do jogo.',
          '[apontar bloco "Pôr o cenário"]',
        ],
        [
          'instrucao',
          'Clique no nome do cenário, cenario-aurora, e escolha outro: órbita, nebulosa ou estação. Eu vou escolher a nebulosa.',
          `[abrir campo "${JEITO_GABARITO.cenarioOriginal}" em "Pôr o cenário"] [escolher "${JEITO_GABARITO.cenario}" em "Pôr o cenário"]`,
        ],
        ['pergunta', 'E as pedras e a nave mudam com o cenário novo?'],
        [
          'conversa',
          'Não mudam. O cenário fica atrás de tudo e não participa das regras: ele só muda o que você vê.',
        ],
        [
          'teste',
          'Clique no jogo e aperte Enter. O fundo é outro, e o jogo continua igual: as pedras caem e a nave dispara.',
          '[tocar prévia 400 300] [tecla Enter] [tecla Space]',
        ],
      ],
      steps: [
        'Clique em Expandir, em cima do Estúdio. Encontre a área Ao iniciar; se ela não estiver aparecendo, arraste um espaço vazio entre os blocos até ela aparecer.',
        'Procure o bloco Pôr o cenário atrás de tudo.',
        'Clique em cenario-aurora e escolha outro cenário: cenario-orbita, cenario-nebulosa ou cenario-estacao.',
      ],
      tests: [
        'O jogo abre com o cenário novo.',
        'Depois do Enter, as pedras caem e a nave dispara como antes.',
      ],
      blockLabels: ['Pôr o cenário cenario-nebulosa atrás de tudo'],
      blockTypes: ['sz_g2d_set_backdrop'],
      conferencia:
        'em Ao iniciar, o bloco Pôr o cenário atrás de tudo usa outro cenário: órbita, nebulosa ou estação',
      mostrar: 'Pôr o cenário',
    }),
    montagemPoder<JeitoEtapa>({
      key: 'titulo',
      title: 'O nome do seu jogo',
      etapa: 'titulo',
      objective:
        'Escrever o título do seu jogo na tela de início, no lugar de NAVE CONTRA ASTEROIDES.',
      ponte:
        'Dê um nome ao jogo: em Se o estado do jogo é inicio, troque NAVE CONTRA ASTEROIDES, no Escrever maior, pelo nome que você escolher.',
      falas: [
        [
          'conversa',
          'Agora o nome do jogo. O título aparece na tela de início, antes de a partida começar.',
        ],
        encontrar('Enquanto estiver rodando'),
        [
          'instrucao',
          'Siga até Se o estado do jogo é inicio e procure o Escrever maior, com NAVE CONTRA ASTEROIDES.',
          `[arrastar até "${TITULO_ANTIGO}"] [apontar bloco "${TITULO_ANTIGO}"]`,
        ],
        [
          'instrucao',
          'Clique no texto e escreva o nome do seu jogo. Eu vou escrever ROTA DO MEU JEITO, em letras maiúsculas.',
          `[trocar "${JEITO_GABARITO.tituloOriginal}" por "${JEITO_GABARITO.titulo}" em "${TITULO_ANTIGO}"]`,
        ],
        ['pergunta', 'E o título aparece durante a partida também?'],
        [
          'conversa',
          'Não aparece. Ele está dentro de Se o estado do jogo é inicio, então só a tela de início mostra o título.',
        ],
        [
          'teste',
          'Clique em Rodar de novo. O seu título aparece na abertura. Aperte Enter: a partida começa igual, com as pedras caindo.',
          '[rodar de novo] [apontar prévia 400 182] [tecla Enter] [apontar prévia 400 240]',
        ],
      ],
      steps: [
        'Encontre a área Enquanto estiver rodando e siga até Se o estado do jogo é inicio.',
        'No Escrever maior, em y 182, clique em NAVE CONTRA ASTEROIDES e escreva o nome do seu jogo. Ele não pode ficar vazio.',
      ],
      tests: [
        'A abertura mostra o seu título.',
        'Depois do Enter, o título some e a partida funciona como antes: um laser por toque e as pedras nascendo.',
      ],
      blockLabels: [`${TITULO_NOVO} em x 400 y 182`],
      blockTypes: ['sz_g2d_draw_label', 'sz_g2d_scene_is'],
      conferencia:
        'em Se o estado do jogo é inicio, o Escrever maior, em y 182, tem o nome do seu jogo, e NAVE CONTRA ASTEROIDES saiu',
      mostrar: TITULO_NOVO,
      entrega: {
        reconhecimento:
          'Pronto, o jogo tem o seu cenário e o seu nome, e as regras continuam as mesmas!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar na aparência e nas regras. Quando aparecer Projeto enviado!, clique em Próxima parte.',
        saida: 'Próxima parte',
      },
    }),
    trechoDoQuiz('Pense na aparência e nas regras'),
  ]
  return {
    numero: 1,
    slug: 'aula-01',
    title: 'Um jogo do seu jeito',
    ferramenta: 'estudio',
    trechos,
  }
}

/** Aula 2: a nave em pixel art (contorno, cores, luz e envio). */
function aula2(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'A sua nave em pixel art',
      nome: 'A sua nave em pixel art',
      boasVindas: 'Hoje você vai desenhar a sua nave, quadradinho por quadradinho.',
      contexto:
        'Este é o jogo pronto de novo: a nave dele foi desenhada no Pinta, numa grade de 32 por 32 quadradinhos.',
      olha: {
        texto: 'Repare na nave aqui embaixo: dá para ver os quadradinhos na borda dela.',
        x: 400,
        y: 428,
      },
      pergunta: 'E eu consigo desenhar uma nave com tão poucos quadradinhos?',
      resposta: 'Consegue, sim! Com o espelho e o balde de tinta, fica mais fácil do que parece.',
      convite: 'jogue a versão pronta e olhe a nave de perto.',
      ponte: 'Jogue a versão pronta e olhe de perto os quadradinhos da nave.',
      naoFazer: 'Não mostrar o Pinta: o desenho vem nas próximas partes.',
    }),
    JEITO_EXPERIENCIAS[2].trecho,
    montagemPinta({
      key: 'contorno',
      title: 'A borda da nave com o espelho',
      objective:
        'Desenhar a borda da nave com o Lápis e o Espelho lado a lado, fechada, deixando as quatro linhas de baixo vazias.',
      inicio: 'A parte começa com o bloco do Pinta da aula: a grade de 32 por 32, vazia.',
      falas: [
        [
          'conversa',
          'Este é o Pinta, aqui dentro da aula. A grade tem 32 quadradinhos de largura e 32 de altura, e cada quadradinho é um pixel da sua nave.',
          'apontar a grade',
        ],
        [
          'instrucao',
          'Se aparecer a janela Dicas rápidas, leia as dicas e clique em Entendi!.',
          'clicar em **Entendi!** nas Dicas rápidas',
        ],
        EXPANDIR,
        [
          'conversa',
          'Embaixo, na faixa Spritesheet, a animação voando tem dois quadros. Hoje você desenha só no quadro 1, que já vem escolhido. O quadro 2 fica para a próxima aula.',
          'apontar a faixa **Spritesheet** e o quadro 1 escolhido',
        ],
        [
          'instrucao',
          'Na caixa de ferramentas, clique no Espelho lado a lado. Agora, o que você desenhar de um lado do meio aparece do outro.',
          'clicar em **Espelho lado a lado** e mostrar a linha do meio da grade',
        ],
        [
          'instrucao',
          'Clique no Lápis e escolha uma cor escura no painel de cores. Ela vai ser a borda da nave.',
          'clicar em **Lápis** e escolher um azul-escuro nas cores',
        ],
        [
          'instrucao',
          'Desenhe a borda de metade da nave, do bico, no alto, até a ponta da asa. O espelho desenha a outra metade.',
          'desenhar com o Lápis a borda do bico até a asa esquerda, e o espelho completando a direita',
        ],
        [
          'instrucao',
          'Feche a borda embaixo da nave e deixe as quatro linhas de baixo da grade vazias. Elas são do fogo do motor.',
          'fechar a borda embaixo, deixando as quatro linhas de baixo vazias',
        ],
        ['pergunta', 'E se eu errar um quadradinho?'],
        [
          'conversa',
          'Clique na Borracha e apague só aquele quadradinho. Com o espelho ligado, a Borracha apaga dos dois lados.',
          'clicar em **Borracha** e apagar um quadradinho, dos dois lados',
        ],
      ],
      ponte:
        'Ligue o Espelho lado a lado e, com o Lápis, desenhe a borda da nave, bem fechada, deixando as quatro linhas de baixo vazias.',
      steps: [
        'Se aparecer a janela Dicas rápidas, clique em Entendi!. Clique em Expandir, em cima do Pinta.',
        'Na faixa Spritesheet, embaixo, deixe o quadro 1 da animação voando escolhido.',
        'Clique no Espelho lado a lado, na caixa de ferramentas.',
        'Clique no Lápis, escolha uma cor escura e desenhe a borda de metade da nave, do bico até a asa: o espelho faz a outra metade.',
        'Feche a borda embaixo da nave. Deixe as quatro linhas de baixo da grade vazias.',
        'Errou um quadradinho? Use a Borracha.',
      ],
      tests: ['A borda está fechada, sem buracos, e as quatro linhas de baixo estão vazias.'],
      ferramentas: ['Espelho lado a lado', 'Lápis', 'Borracha'],
    }),
    montagemPinta({
      key: 'cores',
      title: 'As cores da nave com o balde',
      objective: 'Pintar o corpo da nave com o Balde de tinta e fazer a janela com o Retângulo.',
      inicio: 'A parte começa com a borda da nave na grade, desenhada na parte anterior.',
      falas: [
        [
          'conversa',
          'Agora a cor de dentro. O Balde de tinta pinta de uma vez todos os quadradinhos que se encostam e têm a mesma cor.',
          'apontar a nave com a borda',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Clique no Balde de tinta e escolha a cor do corpo da nave no painel de cores.',
          'clicar em **Balde de tinta** e escolher um azul-claro',
        ],
        [
          'instrucao',
          'Clique dentro da nave. O corpo inteiro fica pintado de uma vez.',
          'clicar dentro da nave com o balde e mostrar o corpo pintado',
        ],
        ['pergunta', 'E se a tinta escapar para fora da nave?'],
        [
          'conversa',
          'Então a borda tem um buraco. Clique em Desfazer, feche o buraco com o Lápis e use o Balde de tinta de novo.',
        ],
        [
          'instrucao',
          'Agora a janela. Clique no Retângulo, escolha um ciano e desenhe um retângulo pequeno no meio do corpo.',
          'clicar em **Retângulo**, escolher um ciano e desenhar a janela no meio do corpo',
        ],
      ],
      ponte:
        'Pinte o corpo da nave com o Balde de tinta e desenhe a janela com o Retângulo, de outra cor.',
      steps: [
        'Clique no Balde de tinta, escolha a cor do corpo e clique dentro da nave.',
        'Se a tinta escapar, clique em Desfazer, feche o buraco da borda com o Lápis e use o balde de novo.',
        'Clique no Retângulo, escolha outra cor e desenhe a janela no meio do corpo.',
      ],
      tests: ['O corpo está todo pintado, e o lado de fora da nave continua vazio.'],
      ferramentas: ['Balde de tinta', 'Retângulo', 'Lápis'],
    }),
    montagemPinta({
      key: 'luz',
      title: 'Um toque de luz',
      objective:
        'Pegar a cor da nave com o Conta-gotas e pintar a luz com um tom mais claro, com o Lápis ou a Linha.',
      inicio: 'A parte começa com a nave pintada, com a janela no meio.',
      falas: [
        [
          'conversa',
          'Um toque de luz deixa a nave com volume. A luz é uma cor mais clara do mesmo tom.',
          'apontar o corpo da nave',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Clique no Conta-gotas e clique no corpo da nave. Ele pega a cor que já está no desenho.',
          'clicar em **Conta-gotas** e no corpo da nave',
        ],
        [
          'instrucao',
          'No painel de cores, escolha um tom mais claro dessa cor. Com o Lápis, pinte uma faixa de luz no alto de cada asa.',
          'escolher um tom mais claro e pintar com o Lápis uma faixa no alto das asas',
        ],
        [
          'instrucao',
          'Se quiser, use a Linha para um risco reto de luz no corpo: clique no começo, segure, arraste e solte no fim.',
          'clicar em **Linha** e fazer um risco reto no corpo',
        ],
        ['pergunta', 'E a luz precisa ficar dos dois lados?'],
        [
          'conversa',
          'Com o espelho ligado, ela aparece dos dois lados, e a nave fica parelha. Se quiser a luz de um lado só, desligue o Espelho lado a lado antes.',
        ],
      ],
      ponte:
        'Pegue a cor da nave com o Conta-gotas, escolha um tom mais claro e pinte a luz com o Lápis ou a Linha.',
      steps: [
        'Clique no Conta-gotas e clique no corpo da nave.',
        'Escolha um tom mais claro dessa cor e, com o Lápis, pinte uma faixa de luz no alto das asas.',
        'Se quiser, use a Linha para um risco reto de luz no corpo.',
      ],
      tests: ['A nave tem uma luz mais clara, e a borda continua escura.'],
      ferramentas: ['Conta-gotas', 'Lápis', 'Linha', 'Espelho lado a lado'],
    }),
    montagemPinta({
      key: 'envio',
      title: 'Confira e envie a nave',
      objective:
        'Conferir as quatro linhas de baixo vazias, subir a nave com Selecionar e mover se precisar, e enviar o desenho.',
      inicio: 'A parte começa com a nave pronta na grade.',
      falas: [
        [
          'conversa',
          'Antes de enviar, confira as quatro linhas de baixo da grade. Elas precisam estar vazias, para o fogo do motor da próxima aula.',
          'apontar as quatro linhas de baixo da grade',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Conte as linhas de baixo. Se a nave encostou nelas, clique em Selecionar e mover, marque a nave inteira e arraste um pouco para cima.',
          'clicar em **Selecionar e mover**, marcar a nave inteira e arrastar para cima',
        ],
        [
          'instrucao',
          'Clique fora da nave para soltar a seleção no lugar.',
          'clicar fora da seleção',
        ],
        ['pergunta', 'E por que a nave não pode ir até o fim da grade?'],
        [
          'conversa',
          'Porque o fogo vai embaixo dela. Se a nave ocupar a grade inteira, o fogo não cabe.',
        ],
      ],
      ponte:
        'Confira se as quatro linhas de baixo estão vazias; se precisar, suba a nave com Selecionar e mover.',
      steps: [
        'Conte as quatro linhas de baixo da grade: elas ficam vazias.',
        'Se a nave encostou nelas, clique em Selecionar e mover, marque a nave inteira e arraste para cima. Clique fora para soltar.',
        'Clique em Reduzir. Depois clique em Enviar meu desenho, em cima do Pinta, e confirme em Enviar.',
      ],
      tests: ['As quatro linhas de baixo estão vazias, e aparece a mensagem Desenho enviado!'],
      ferramentas: ['Selecionar e mover'],
      entrega: {
        reconhecimento: 'Pronto, a sua nave em pixel art está desenhada!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar na grade de pixels. Quando aparecer Desenho enviado!, clique em Próxima parte.',
      },
    }),
    trechoDoQuiz('Pense na grade de pixels'),
  ]
  return {
    numero: 2,
    slug: 'aula-02',
    title: 'A sua nave em pixel art',
    ferramenta: 'pinta',
    trechos,
  }
}

/** Aula 3: o motor que pulsa (o fogo do quadro 1, o quadro 2 e o ritmo). */
function aula3(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'O motor que pulsa',
      nome: 'O motor que pulsa',
      boasVindas: 'A sua nave já está desenhada. Hoje ela ganha um fogo no motor que pulsa.',
      contexto: 'No jogo pronto, o fogo embaixo da nave fica curto e comprido, sem parar.',
      olha: {
        texto: 'Olha o fogo do motor aqui embaixo: ele cresce e diminui.',
        x: 400,
        y: 456,
      },
      pergunta: 'Como um desenho parado consegue se mexer?',
      resposta: 'Com dois desenhos quase iguais, trocando bem rápido. Você vai ver como.',
      convite: 'jogue a versão pronta e olhe o fogo do motor.',
      ponte: 'Jogue a versão pronta e olhe o fogo do motor pulsando.',
      naoFazer: 'Não mostrar o Pinta: o desenho vem nas próximas partes.',
    }),
    JEITO_EXPERIENCIAS[3].trecho,
    montagemPinta({
      key: 'primeiro-fogo',
      title: 'O fogo do quadro 1',
      objective:
        'Desenhar o fogo curto do motor no quadro 1, com o Lápis, em duas das quatro linhas vazias.',
      inicio:
        'A parte começa com o bloco do Pinta da aula, que abre com a nave enviada na aula passada.',
      falas: [
        [
          'conversa',
          'O Pinta abre com a nave que você enviou na aula passada. Hoje ela ganha o fogo do motor, nas quatro linhas vazias embaixo dela.',
          'apontar a nave e as quatro linhas vazias',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Embaixo, na faixa Spritesheet, confira que o quadro 1 da animação voando está escolhido.',
          'apontar o quadro 1 na faixa **Spritesheet**',
        ],
        [
          'instrucao',
          'Clique no Lápis, escolha um laranja e desenhe um fogo curto embaixo do motor, com duas linhas de altura.',
          'clicar em **Lápis**, escolher laranja e desenhar o fogo curto',
        ],
        [
          'instrucao',
          'Com um amarelo, pinte o meio do fogo. O fogo fica mais quente no centro.',
          'pintar o meio do fogo de amarelo',
        ],
        ['pergunta', 'O fogo pode usar as quatro linhas?'],
        [
          'conversa',
          'Neste quadro, não. O fogo curto usa duas linhas, e o comprido, do quadro 2, vai usar as quatro. É essa diferença que faz o motor pulsar.',
        ],
      ],
      ponte:
        'No quadro 1, desenhe com o Lápis um fogo curto embaixo do motor, laranja com o meio amarelo, em duas linhas.',
      steps: [
        'O Pinta abre com a nave da aula passada. Clique em Expandir.',
        'Na faixa Spritesheet, deixe o quadro 1 da animação voando escolhido.',
        'Clique no Lápis e desenhe, em laranja, um fogo curto embaixo do motor, com duas linhas de altura. Pinte o meio de amarelo.',
      ],
      tests: ['O quadro 1 tem um fogo curto, e as duas últimas linhas da grade continuam vazias.'],
      ferramentas: ['Lápis'],
    }),
    montagemPinta({
      key: 'segundo-quadro',
      title: 'O quadro 2 com o Fantasma',
      objective:
        'Trocar o quadro 2 vazio por uma cópia do quadro 1 e, com o Fantasma, deixar só o fogo mais comprido.',
      inicio: 'A parte começa com o fogo curto no quadro 1 e o quadro 2 vazio.',
      falas: [
        [
          'conversa',
          'Agora o quadro 2. Ele precisa ser quase igual ao quadro 1, só com o fogo mais comprido. O jeito mais fácil é duplicar o quadro 1.',
          'apontar os dois quadros na faixa **Spritesheet**',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro.',
          'clicar no quadro 2 e em **Apagar quadro**',
        ],
        [
          'instrucao',
          'Agora clique no quadro 1 e em Duplicar quadro. Aparece um quadro 2 igualzinho ao 1.',
          'clicar no quadro 1 e em **Duplicar quadro**, e mostrar o quadro 2 novo',
        ],
        [
          'instrucao',
          'Com o quadro 2 escolhido, clique em Fantasma do quadro anterior. O quadro 1 aparece clarinho por baixo.',
          'clicar em **Fantasma do quadro anterior**',
        ],
        [
          'instrucao',
          'Com o Lápis, deixe o fogo do quadro 2 mais comprido, usando as quatro linhas. Não mexa no corpo da nave.',
          'desenhar o fogo comprido no quadro 2, com o fantasma do fogo curto à vista',
        ],
        ['pergunta', 'E se eu mexer na nave inteira no quadro 2?'],
        ['conversa', 'Aí a nave pula de um lado para o outro e parece tremer. Mude só o fogo.'],
      ],
      ponte:
        'Apague o quadro 2 vazio, duplique o quadro 1 e, com o Fantasma do quadro anterior, deixe só o fogo do quadro 2 mais comprido.',
      steps: [
        'Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro.',
        'Clique no quadro 1 e em Duplicar quadro: o quadro 2 novo é uma cópia do 1.',
        'Com o quadro 2 escolhido, clique em Fantasma do quadro anterior.',
        'Com o Lápis, deixe o fogo do quadro 2 mais comprido, nas quatro linhas. Não mexa no corpo da nave.',
      ],
      tests: ['Os dois quadros têm a mesma nave; só o fogo do quadro 2 é mais comprido.'],
      ferramentas: ['Apagar quadro', 'Duplicar quadro', 'Fantasma do quadro anterior', 'Lápis'],
    }),
    montagemPinta({
      key: 'ritmo',
      title: 'O ritmo do motor',
      objective:
        'Tocar a Prévia, conferir que só o fogo pulsa, escolher a Velocidade e enviar o desenho.',
      inicio: 'A parte começa com os dois quadros prontos.',
      falas: [
        ['conversa', 'Hora de ver o motor pulsar.', 'apontar a **Prévia**'],
        EXPANDIR,
        [
          'instrucao',
          'Na Prévia, clique em Reproduzir. O Pinta passa o quadro 1 e o quadro 2, sem parar.',
          'clicar em **Reproduzir** na **Prévia** e deixar o motor pulsar',
        ],
        ['descoberta', 'Repare: só o fogo muda, e por isso o motor pulsa e a nave fica parada.'],
        [
          'instrucao',
          'Se quiser mudar o ritmo, clique em Configurações da animação e mude a Velocidade. O desenho leva essa velocidade para o jogo.',
          'clicar em **Configurações da animação** e mostrar a **Velocidade**, sem mudar',
        ],
        ['pergunta', 'E quando a minha nave vai para o jogo?'],
        [
          'conversa',
          'Na Aula 6. Quando você envia o desenho, ele fica guardado com o nome minha-nave, e o jogo vai buscar lá.',
        ],
      ],
      ponte:
        'Na Prévia, clique em Reproduzir e veja o motor pulsar; se quiser, mude a Velocidade nas Configurações da animação.',
      steps: [
        'Na Prévia, clique em Reproduzir e confira que só o fogo pulsa.',
        'Se quiser, clique em Configurações da animação e mude a Velocidade.',
        'Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar: o desenho fica guardado com o nome minha-nave, para a Aula 6.',
      ],
      tests: [
        'Na Prévia, o motor pulsa e a nave fica parada.',
        'Aparece a mensagem Desenho enviado!',
      ],
      ferramentas: ['Prévia', 'Reproduzir', 'Configurações da animação', 'Velocidade'],
      entrega: {
        reconhecimento: 'Pronto, a sua nave tem um motor que pulsa!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar nos quadros. Quando aparecer Desenho enviado!, clique em Próxima parte.',
      },
    }),
    trechoDoQuiz('Pense nos quadros da animação'),
  ]
  return { numero: 3, slug: 'aula-03', title: 'O motor que pulsa', ferramenta: 'pinta', trechos }
}

/** Aula 4: o asteroide em vetor (a forma com a Caneta, as curvas e as crateras). */
function aula4(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'Um asteroide com formas',
      nome: 'Um asteroide com formas',
      boasVindas:
        'Hoje é a vez das pedras: você vai desenhar a sua no Pinta, de um jeito diferente da nave.',
      contexto: 'No jogo pronto, as pedras foram desenhadas em vetor, com formas e curvas.',
      olha: {
        texto: 'Repare nas pedras que caem: a borda delas é lisinha, sem quadradinhos.',
        x: 400,
        y: 160,
      },
      pergunta: 'Por que a pedra não tem quadradinhos como a nave?',
      resposta:
        'Porque ela é feita de formas, e não de pixels. Nesta aula você vai entender a diferença.',
      convite: 'jogue a versão pronta e compare a nave com as pedras.',
      ponte: 'Jogue a versão pronta e compare a borda da nave com a das pedras.',
      naoFazer: 'Não mostrar o Pinta: o desenho vem nas próximas partes.',
    }),
    JEITO_EXPERIENCIAS[4].trecho,
    montagemPinta({
      key: 'forma',
      title: 'A forma da pedra com a Caneta',
      objective:
        'Marcar os pontos da pedra com a Caneta, na parte de baixo do quadro, e fechar a forma no ponto do começo.',
      inicio: 'A parte começa com o bloco do Pinta da aula: o quadro de vetor de 64 por 64, vazio.',
      falas: [
        [
          'conversa',
          'Agora o Pinta abre em vetor, com um quadro de 64 por 64. A pedra vai ser feita com formas, e cada forma tem pontos.',
          'apontar o quadro vazio',
        ],
        [
          'instrucao',
          'Se aparecer a janela Dicas rápidas, leia as dicas e clique em Entendi!.',
          'clicar em **Entendi!** nas Dicas rápidas',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Embaixo da caixa de ferramentas, clique no quadradinho cheio, o Preenchimento, e escolha um cinza ou um marrom no painel de cores. O Contorno, o quadradinho vazado, pode ficar escuro.',
          'clicar em **Preenchimento** e escolher um cinza nas cores',
        ],
        [
          'instrucao',
          'Clique na Caneta. Ela marca um ponto a cada clique.',
          'clicar em **Caneta**',
        ],
        [
          'instrucao',
          'Na parte de baixo do quadro, clique em volta da pedra, um ponto de cada vez, com uns oito pontos. Deixe a parte de cima livre, para as chamas da próxima aula.',
          'marcar uns oito pontos em volta, na parte de baixo do quadro',
        ],
        [
          'instrucao',
          'Para fechar, clique de novo no ponto do começo. A forma fecha e ganha a cor de dentro.',
          'clicar no ponto do começo e mostrar a forma fechada e pintada',
        ],
        ['pergunta', 'E se eu clicar longe do começo?'],
        [
          'conversa',
          'Aí a Caneta marca mais um ponto. Para fechar, o clique precisa cair em cima do ponto do começo.',
        ],
      ],
      ponte:
        'Escolha o Preenchimento, clique na Caneta e marque os pontos da pedra na parte de baixo do quadro; feche clicando no ponto do começo.',
      steps: [
        'Se aparecer a janela Dicas rápidas, clique em Entendi!. Clique em Expandir.',
        'Clique no Preenchimento, o quadradinho cheio embaixo da caixa de ferramentas, e escolha a cor da pedra. Deixe o Contorno escuro.',
        'Clique na Caneta e marque uns oito pontos em volta da pedra, na parte de baixo do quadro.',
        'Clique de novo no ponto do começo para fechar a forma.',
      ],
      tests: ['A pedra está fechada, com a cor de dentro, e a parte de cima do quadro está livre.'],
      ferramentas: ['Preenchimento', 'Contorno', 'Caneta'],
    }),
    montagemPinta({
      key: 'curvas',
      title: 'Curvas na pedra',
      objective: 'Arredondar alguns cantos da pedra com Editar os pontos e Ponto suave.',
      inicio: 'A parte começa com a pedra de cantos retos, desenhada na parte anterior.',
      falas: [
        [
          'conversa',
          'A sua pedra está cheia de cantos. Uma pedra de verdade é mais arredondada.',
          'apontar os cantos da pedra',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Clique em Editar os pontos, na caixa de ferramentas, e clique na pedra. Os pontos dela aparecem.',
          'clicar em **Editar os pontos** e na pedra',
        ],
        [
          'instrucao',
          'Clique num ponto e, na barra de cima, clique em Ponto suave. O canto vira uma curva.',
          'escolher um ponto e clicar em **Ponto suave**, na barra de cima',
        ],
        [
          'instrucao',
          'Faça o mesmo em alguns pontos, mas não em todos. Uma pedra com algumas pontas fica mais natural.',
          'deixar mais três pontos suaves',
        ],
        [
          'instrucao',
          'Para mudar a forma, arraste um ponto para fora ou para dentro.',
          'arrastar um ponto para fora',
        ],
        ['pergunta', 'E se eu puxar demais?'],
        [
          'conversa',
          'Arraste o ponto de volta, ou clique em Desfazer. No vetor, dá para ajustar quantas vezes quiser.',
        ],
        [
          'instrucao',
          'Se o quadro ficar grande demais na tela, clique em Ajustar, para ver o desenho inteiro.',
          'clicar em **Ajustar**',
        ],
      ],
      ponte:
        'Com Editar os pontos, escolha alguns pontos da pedra e clique em Ponto suave; arraste pontos para mudar a forma.',
      steps: [
        'Clique em Editar os pontos e clique na pedra.',
        'Escolha um ponto e clique em Ponto suave, na barra de cima. Faça o mesmo em alguns pontos, não em todos.',
        'Arraste pontos para fora ou para dentro para mudar a forma. Se o quadro ficar grande demais, clique em Ajustar.',
      ],
      tests: ['A pedra tem curvas e algumas pontas, e continua fechada, com a cor de dentro.'],
      ferramentas: ['Editar os pontos', 'Ponto suave', 'Ajustar'],
    }),
    montagemPinta({
      key: 'crateras',
      title: 'As crateras da pedra',
      objective:
        'Desenhar as crateras com o Círculo, num tom mais escuro e sem contorno, e enviar o desenho.',
      inicio: 'A parte começa com a pedra arredondada.',
      falas: [
        [
          'conversa',
          'Para a pedra parecer um asteroide, faltam as crateras.',
          'apontar o meio da pedra',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Antes de escolher a cor, clique em Selecionar e num lugar vazio do quadro para soltar a seleção. Assim, a cor nova não pinta a pedra.',
          'clicar em **Selecionar** e num lugar vazio do quadro, e mostrar a pedra sem a seleção',
        ],
        [
          'instrucao',
          'Clique no Círculo e escolha, no Preenchimento, um tom mais escuro da cor da pedra.',
          'clicar em **Círculo** e escolher um cinza mais escuro no Preenchimento',
        ],
        ['pergunta', 'E a cratera precisa de contorno?'],
        [
          'conversa',
          'Não precisa. Clique no Contorno e escolha Sem cor: a cratera fica só com a cor de dentro.',
          'clicar em **Contorno** e escolher **Sem cor**',
        ],
        [
          'instrucao',
          'Desenhe três crateras de tamanhos diferentes dentro da pedra: clique, segure, arraste e solte.',
          'desenhar três círculos dentro da pedra',
        ],
        [
          'instrucao',
          'Para mudar uma cratera de lugar, clique em Selecionar, clique na cratera e arraste.',
          'clicar em **Selecionar** e arrastar uma cratera',
        ],
        [
          'instrucao',
          'Se quiser, faça uma lasca pontuda na borda da pedra com a Caneta: marque três pontos e feche no ponto do começo.',
          'clicar em **Caneta** e marcar uma lasca de três pontos na borda, fechando no ponto do começo',
        ],
      ],
      ponte:
        'Com o Círculo, num tom mais escuro e o Contorno em Sem cor, desenhe três crateras dentro da pedra.',
      steps: [
        'Clique em Selecionar e num lugar vazio do quadro para soltar a seleção.',
        'Clique no Círculo e escolha, no Preenchimento, um tom mais escuro. No Contorno, escolha Sem cor.',
        'Desenhe três crateras de tamanhos diferentes dentro da pedra.',
        'Para mover uma cratera, use Selecionar. Se quiser, faça uma lasca com a Caneta: três pontos, fechando no ponto do começo.',
        'Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar.',
      ],
      tests: [
        'A pedra tem três crateras escuras, sem contorno, e a parte de cima do quadro continua livre.',
        'Aparece a mensagem Desenho enviado!',
      ],
      ferramentas: ['Selecionar', 'Círculo', 'Contorno', 'Sem cor', 'Caneta'],
      entrega: {
        reconhecimento: 'Pronto, a sua pedra de vetor está desenhada!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar nas formas. Quando aparecer Desenho enviado!, clique em Próxima parte.',
      },
    }),
    trechoDoQuiz('Pense nas formas de vetor'),
  ]
  return {
    numero: 4,
    slug: 'aula-04',
    title: 'Um asteroide com formas',
    ferramenta: 'pinta',
    trechos,
  }
}

/** As Aulas 1 a 4, na ordem. */
export function jeitoAulas1a4(): JeitoAula[] {
  return [aula1(), aula2(), aula3(), aula4()]
}
