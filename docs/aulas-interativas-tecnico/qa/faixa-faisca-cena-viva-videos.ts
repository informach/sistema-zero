/**
 * Os 28 vídeos em flat 2D dos sete cursos da Cena Viva na Faísca (revisão de 23/12/2026): a fala e o
 * que acontece na tela, frase por frase. É a fonte única: o gerador
 * (`gerar-faixa-faisca-cena-viva.ts`) tira daqui os roteiros, os textos para voz, o `cenas.json` e os
 * storyboards, e o manifesto leva a mesma fala.
 *
 * O contrato das cenas é `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`. O Estúdio
 * que aparece nos vídeos é o de verdade, redesenhado em SVG a partir do próprio editor
 * (`scripts/cursos/estudio/arte_cena_viva.py`).
 *
 * Régua dos vídeos de montagem: um gesto de encaixe por vídeo, o destino à vista antes da peça e a
 * pausa ANTES do resultado. No “Agora é a sua vez!”, cada instrução falada tem um toque na tela, no
 * controle real, até o botão do fim. O que a fala manda fazer é testado no Estúdio por
 * `scripts/cursos/estudio/conferir-passos-cena-viva.ts`.
 */

export const CURSO_DOS_VIDEOS = 'criacao-de-jogos-faisca'

type Pose = [quem: string, pose: string, pausaS?: number]

export interface LinhaDaCena {
  ancora: string
  plano: 'médio da professora' | 'conjunto' | 'próximo' | 'detalhe' | 'comparação' | 'superior'
  /** O que o plano enquadra (o alvo da câmera). */
  alvo?: string
  imagem: string
  poses: Pose[]
  /** O que muda na tela: objeto e mecanismo do vocabulário do contrato. */
  muda?: [alvo: string, mecanismo: string]
  parado: string
  funcao: string
}

export interface ClipeDaAula {
  id: string
  aula: number
  parte: number
  slug: string
  titulo: string
  elenco: string[]
  cenario: string
  objetos: string[]
  fala: string
  linhas: LinhaDaCena[]
  terminaEm: string
}

const HELENA = 'helena'
const ZAPPY = 'zappy'
const DEDE = 'dede-crianca'
const DEBINHA = 'debinha-crianca'

const h = (pose: string, pausaS?: number): Pose =>
  pausaS ? [HELENA, pose, pausaS] : [HELENA, pose]
const l = (
  ancora: string,
  plano: LinhaDaCena['plano'],
  imagem: string,
  poses: Pose[],
  parado: string,
  funcao: string,
  muda?: [string, string],
  alvo?: string,
): LinhaDaCena => ({
  ancora,
  plano,
  imagem,
  poses,
  parado,
  funcao,
  ...(muda ? { muda } : {}),
  ...(alvo ? { alvo } : {}),
})

/**
 * Os dois botões do fim da parte, sempre no lugar que têm na tela da criança (medido no app em
 * 23/12/2026). A câmera pode aproximar, mas o botão nunca aparece solto.
 */
const verificar = (ancora: string) =>
  l(
    ancora,
    'próximo',
    'A câmera acompanha a mão até Verificar projeto, à direita na faixa Objetivos do projeto, embaixo do editor. A mão toca o botão.',
    [],
    'Estúdio',
    'como terminar a parte',
    ['botao-verificar', 'contorno-progressivo'],
    'botao-verificar',
  )
const VERIFICAR = verificar('Toque em Verificar projeto.')
const VERIFICAR_NO_FIM = verificar('toque em Verificar projeto.')
/** O envio, igual em todos os cursos. A pergunta da janela é opcional e aceita a fala, com autorização da família. */
const ENVIO = [
  l(
    'toque em Enviar meu projeto.',
    'próximo',
    'A câmera aproxima a barra superior do Estúdio, com os botões vizinhos à vista. A mão toca Enviar meu projeto, ao lado de Reduzir.',
    [],
    'Estúdio',
    'como terminar a aula',
    ['botao-enviar', 'contorno-progressivo'],
    'botao-enviar',
  ),
  l(
    'conte como foi montar o seu jogo.',
    'próximo',
    'A janela de confirmação abre com a pergunta “Como foi montar o seu jogo?” e a caixinha. A pergunta ganha um contorno. O botão Falar, que só existe com autorização da família, fica sem destaque.',
    [],
    'Estúdio, atrás da janela',
    'contar só se quiser',
    ['pergunta-do-envio', 'contorno-progressivo'],
    'janela-do-envio',
  ),
  l(
    'Depois, toque em Enviar.',
    'próximo',
    'Na janela de confirmação, a mão toca Enviar, com a caixinha ainda vazia.',
    [],
    'Estúdio, atrás da janela',
    'mandar o jogo',
    ['botao-confirmar', 'contorno-progressivo'],
    'janela-do-envio',
  ),
]

type Rascunho = Omit<ClipeDaAula, 'id' | 'aula' | 'parte' | 'slug'>

const ESTUDIO = 'estudio-cena-viva'

const AULAS: readonly { slug: string; clipes: readonly Rascunho[] }[] = [
  {
    slug: 'oi-gato',
    clipes: [
      {
        titulo: 'Primeiro e depois',
        elenco: [HELENA, ZAPPY],
        cenario: 'quarto-claro',
        objetos: ['tablet', 'palco-praia', 'gato', 'pe', 'meia', 'tenis', 'bandeira-verde'],
        fala: `[upbeat, welcoming voice] Oi! Eu sou a Helena, e aqui a gente faz jogos de verdade.

[pleased, lively voice] Este é o Zappy, o vaga-lume. Eu também quero fazer um jogo! [short pause] Vai fazer, Zappy!

[engaging, energetic, conversational voice] Hoje você vai montar um jogo com este gatinho! Ele sabe andar e pular. E você escolhe quantos passos ele dá! Primeiro a gente assiste, e depois é você quem brinca.

[upbeat, encouraging voice] Vamos começar?

[curious] Olha o meu pé. O que eu coloco primeiro: a meia ou o tênis?

[engaging, energetic, conversational voice] Primeiro a meia, depois o tênis. Se eu trocar, olha que confusão!

[interested, animated voice] No jogo também é assim: uma coisa vem primeiro, e a outra vem depois. Esta é a bandeira verde. Quando você toca nela, o jogo começa.

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeira e olhe bem o gato. [curious] O que ele faz primeiro?`,
        linhas: [
          l(
            'Oi! Eu sou a Helena,',
            'médio da professora',
            'Helena no centro, da cintura para cima, acena; quarto claro ao fundo.',
            [h('apresentar')],
            'quarto',
            'vínculo',
          ),
          l(
            'Este é o Zappy, o vaga-lume.',
            'conjunto',
            'O Zappy entra voando, aceso, e para ao lado da Helena.',
            [h('apontar-d'), [ZAPPY, 'saudacao']],
            'quarto',
            'apresentar o companheiro',
            ['zappy', 'mover'],
          ),
          l(
            'Eu também quero fazer um jogo!',
            'conjunto',
            'O Zappy fala, batendo as asas; a Helena olha para ele.',
            [[ZAPPY, 'falando']],
            'Helena e quarto',
            'convite',
          ),
          l(
            'Hoje você vai montar um jogo',
            'conjunto',
            'Só o gatinho do jogo na praia. A câmera se aproxima dele, sem revelar a ordem das ações.',
            [h('apresentar')],
            'praia',
            'mostrar o que ela vai fazer',
            ['palco-praia', 'aparecer'],
          ),
          l(
            'depois é você quem brinca.',
            'próximo',
            'O gatinho dá um pulo no lugar. Ainda não mostramos a partida.',
            [h('apresentar')],
            'Helena',
            'explicar como é a aula',
            ['gato', 'mover'],
            'palco-praia',
          ),
          l(
            'Olha o meu pé.',
            'detalhe',
            'A praia sai. O pé da Helena, descalço, no centro; a meia e o tênis ao lado, separados.',
            [h('apontar-d')],
            'pé',
            'situar',
            ['pe', 'aparecer'],
            'pe',
          ),
          l(
            'a meia ou o tênis?',
            'detalhe',
            'A meia e depois o tênis pulsam quando são falados. Nada se veste. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'pé, meia e tênis',
            'prever',
            ['meia-e-tenis', 'contorno-progressivo'],
            'pe',
          ),
          l(
            'Primeiro a meia,',
            'detalhe',
            'A meia sai do lado, veste o pé e fica nele, à vista.',
            [h('apresentar')],
            'pé e tênis',
            'observar o que vem primeiro',
            ['meia', 'mover'],
            'pe',
          ),
          l(
            'depois o tênis.',
            'detalhe',
            'O tênis entra por cima da meia e também fica. **Pausa de 1 s** com o pé calçado: dá tempo de ver.',
            [h('escuta', 1)],
            'pé com a meia',
            'observar o que vem depois',
            ['tenis', 'mover'],
            'pe',
          ),
          l(
            'olha que confusão!',
            'detalhe',
            'Tudo volta: o pé descalço, a meia e o tênis ao lado. Agora o tênis entra primeiro e fica no pé, e a meia só cabe esticada por cima dele, com o bico torto.',
            [h('surpresa')],
            'tudo',
            'humor breve que mostra por que a ordem importa',
            ['pe-trocado', 'comparar-lado-a-lado'],
            'pe',
          ),
          l(
            'Esta é a bandeira verde.',
            'próximo',
            'O jogo pronto já está ao lado da Helena, igual ao que fica embaixo do vídeo. A câmera aproxima, e a bandeira verde ganha um anel.',
            [h('apontar-d')],
            'gato e praia',
            'mostrar onde se toca',
            ['bandeira-verde', 'contorno-progressivo'],
            'bandeira-verde',
          ),
          l(
            'O que ele faz primeiro?',
            'conjunto',
            'O gato continua parado, com o anel na bandeira. **Pausa de 2 s.** Nada se mexe.',
            [h('escuta', 2)],
            'gato',
            'passar a vez',
          ),
        ],
        terminaEm:
          'gato parado na praia e anel na bandeira verde; Helena em escuta, olhando para a câmera',
      },
      {
        titulo: 'O gato anda',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-quando',
          'gaveta-mover',
          'fantasma-comecar',
          'bloco-comecar',
          'bloco-andar',
          'mao-crianca',
          'palco-praia',
          'gato',
          'bandeira-verde',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] Lembra do gato que andou e depois pulou? Aquele jogo já estava pronto. Agora vamos montar o nosso!

[curious] Olha a mesa vazia. Como a gente faz o gato andar?

[interested, animated voice] Com os blocos! Cada bloco conta para o gato uma coisa para fazer.

[confident, clear, unhurried voice] Olha a bandeira piscando na mesa. Eu toco nela, e aparece o bloco Começar.

[confident, clear, unhurried voice] Agora eu toco na gaveta azul. Ela abre. Este bloco, com as pegadas, é o Andar. Eu toco nele… e ele encaixa sozinho!

[interested, animated voice] O gato já sabe o que fazer. E esta outra bandeira, a verde, faz o jogo começar.

[curious] O que vai acontecer quando a gente tocar nela?

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeira que pisca na mesa. Abra a gaveta azul e toque nas pegadas. Agora toque na bandeira verde, em cima do jogo. O gato andou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Lembra do gato que andou e depois pulou?',
            'próximo',
            'O palco do jogo pronto, em cheio: o gato anda duas casas e pula, como na parte 1.',
            [],
            'praia',
            'retomar o que ela viu',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'Aquele jogo já estava pronto.',
            'conjunto',
            'A Helena ao lado do palco. O gato fica parado onde chegou.',
            [h('apresentar')],
            'palco',
            'separar os dois jogos',
            undefined,
            'palco',
          ),
          l(
            'Agora vamos montar o nosso!',
            'conjunto',
            'Corte para o Estúdio novo: a mesa vazia e o gato na primeira casa. A Helena sai do quadro e a voz continua.',
            [],
            'gavetas e palco',
            'mostrar que é outro jogo',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Olha a mesa vazia.',
            'conjunto',
            'Só a mesa vazia ganha um contorno.',
            [],
            'gavetas e palco',
            'localizar',
            ['mesa-de-montar', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Como a gente faz o gato andar?',
            'próximo',
            'Um ponto de interrogação aparece em cima do gato e some. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'gato e praia',
            'abrir a questão',
            ['interrogacao', 'aparecer'],
            'palco',
          ),
          l(
            'Cada bloco conta para o gato uma coisa para fazer.',
            'conjunto',
            'A câmera volta à mesa e às gavetas. Nada fica em destaque.',
            [],
            'gavetas e palco',
            'para que serve o bloco',
            undefined,
            'estudio',
          ),
          l(
            'Olha a bandeira piscando na mesa.',
            'próximo',
            'A bandeira tracejada pisca na mesa vazia. A mão de criança chega e para em cima dela.',
            [],
            'gavetas',
            'destino antes do gesto',
            ['mao-crianca', 'mover'],
            'fantasma-comecar',
          ),
          l(
            'aparece o bloco Começar.',
            'próximo',
            'A mão toca; o bloco amarelo Começar aparece no lugar da bandeira, com o gato dentro.',
            [],
            'mão',
            'primeiro gesto',
            ['bloco-comecar', 'aparecer'],
            'bloco-comecar',
          ),
          l(
            'Agora eu toco na gaveta azul.',
            'conjunto',
            'A mão vai até a gaveta azul e toca; a gaveta abre com o Andar e o Pular.',
            [],
            'bloco Começar',
            'onde procurar',
            ['gaveta-mover', 'aparecer'],
            'gaveta-mover',
          ),
          l(
            'com as pegadas, é o Andar.',
            'próximo',
            'O bloco das pegadas ganha um contorno claro. A mão para ao lado dele.',
            [],
            'gaveta aberta',
            'reconhecer pela figura',
            ['bloco-andar', 'contorno-progressivo'],
            'bloco-andar',
          ),
          l(
            'e ele encaixa sozinho!',
            'próximo',
            'A mão toca; o Andar sai da gaveta e encaixa embaixo do Começar, com um toque curto. A gaveta fecha.',
            [],
            'bloco Começar',
            'encaixe',
            ['bloco-andar', 'mover'],
            'bloco-comecar',
          ),
          l(
            'esta outra bandeira, a verde,',
            'conjunto',
            'Os dois blocos à esquerda e o gato parado. Só a bandeira verde, em cima do palco, ganha o anel.',
            [],
            'blocos e gato',
            'separar as duas bandeiras',
            ['bandeira-verde', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'O que vai acontecer quando a gente tocar nela?',
            'conjunto',
            'Os blocos e a bandeira verde continuam à vista. **Pausa de 3 s.** O gato não anda.',
            [h('escuta', 3)],
            'blocos e gato',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta ao lado do Estúdio. A mesa fica vazia de novo, com a bandeira tracejada piscando.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
          ),
          l(
            'Toque na bandeira que pisca na mesa.',
            'conjunto',
            'A mão toca a bandeira tracejada e aparece o Começar. Ela abre a gaveta azul e toca nas pegadas. O Andar encaixa. Um destaque por vez, no controle real.',
            [],
            'Helena e palco',
            'os toques na ordem',
            ['fantasma-comecar', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Agora toque na bandeira verde, em cima do jogo.',
            'conjunto',
            'A mão toca a bandeira verde sobre o palco. O gato anda uma casa.',
            [],
            'mesa e gato',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Toque em Verificar projeto.',
            'próximo',
            'A câmera acompanha a mão até Verificar projeto, à direita na faixa Objetivos do projeto, abaixo do editor. A faixa permanece presa à tela.',
            [h('apontar-d')],
            'Estúdio',
            'como terminar a parte',
            ['botao-verificar', 'aparecer'],
            'botao-verificar',
          ),
        ],
        terminaEm:
          'Começar e Andar encaixados e Verificar projeto em destaque na faixa de objetivos',
      },
      {
        titulo: 'E depois, pula',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-mover',
          'bloco-comecar',
          'bloco-andar',
          'bloco-pular',
          'mao-crianca',
          'palco-praia',
          'gato',
          'bandeira-verde',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O seu gato já anda! Agora ele vai fazer mais uma coisa.

[engaging, energetic, conversational voice] Faz comigo: um passinho… e, depois, um pulo!

[confident, clear, unhurried voice] O bloco do pulo também mora na gaveta azul. É este, com a setinha para cima. Eu toco nele, e ele encaixa embaixo do Andar.

[interested, animated voice] Olha a fila de blocos. O de cima acontece primeiro. O de baixo vem depois.

[curious] Qual dos dois blocos azuis mostra o que o gato faz por último?

[pleased, lively voice] É o Pular! Olha a setinha pra cima. O gato anda e, por último, pula!

[upbeat, encouraging voice] Agora é a sua vez! Ponha o Pular embaixo do Andar e toque na bandeira verde. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'O seu gato já anda!',
            'conjunto',
            'O Estúdio com Começar e Andar. No palco, o gato anda uma casa e para. A Helena está ao lado.',
            [h('comemorar')],
            'blocos',
            'retomar o que a criança fez',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'um passinho… e, depois, um pulo!',
            'médio da professora',
            'A Helena mostra o passinho com os dedos e depois pula: os pés saem do chão. Ela pousa, para e olha. **Pausa de 4 s** para a criança fazer.',
            [h('maos-ao-alto'), h('escuta', 4)],
            'fundo',
            'sentir a ordem no corpo',
          ),
          l(
            'O bloco do pulo também mora na gaveta azul.',
            'conjunto',
            'A mão toca na gaveta azul, que abre com o Andar e o Pular.',
            [],
            'fila de blocos',
            'onde procurar',
            ['gaveta-mover', 'aparecer'],
            'gaveta-mover',
          ),
          l(
            'com a setinha para cima.',
            'próximo',
            'O Pular ganha um contorno claro. O espaço embaixo do Andar pulsa: é para lá que ele vai.',
            [],
            'fila de blocos',
            'destino antes da peça',
            ['bloco-pular', 'contorno-progressivo'],
            'bloco-pular',
          ),
          l(
            'ele encaixa embaixo do Andar.',
            'próximo',
            'A mão toca; o Pular sai da gaveta e encaixa embaixo do Andar.',
            [],
            'Começar e Andar',
            'encaixe',
            ['bloco-pular', 'mover'],
            'bloco-andar',
          ),
          l(
            'O de cima acontece primeiro.',
            'detalhe',
            'O Andar acende. Quando a fala muda, ele apaga e o Pular acende.',
            [],
            'palco',
            'ler a fila',
            ['fila-de-blocos', 'contar'],
            'fila-de-blocos',
          ),
          l(
            'o que o gato faz por último?',
            'detalhe',
            'Os blocos ficam sem destaque. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'fila de blocos',
            'perguntar',
            undefined,
            'fila-de-blocos',
          ),
          l(
            'É o Pular!',
            'detalhe',
            'Só depois da pausa, o contorno acende na seta para cima do Pular, embaixo do Andar.',
            [],
            'fila de blocos',
            'confirmar a resposta',
            ['bloco-pular', 'contorno-progressivo'],
            'fila-de-blocos',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta. A mão abre a gaveta azul, toca na seta para cima e o Pular encaixa sob o Andar. A mão toca a bandeira verde. O gato anda e pula. A câmera acompanha a mão até Verificar projeto na faixa Objetivos do projeto.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-pular', 'troca-de-estado'],
            'estudio',
          ),
        ],
        terminaEm: 'os três blocos e Verificar projeto à direita na faixa de objetivos do Estúdio',
      },
      {
        titulo: 'O gato do seu jeito',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'bloco-comecar',
          'bloco-andar',
          'bloco-pular',
          'menu-de-casas',
          'mao-crianca',
          'palco-praia',
          'gato',
          'bandeira-verde',
          'botao-enviar',
          'botao-confirmar',
        ],
        fala: `[pleased, lively voice] O gato anda e pula, e foi você quem montou! Agora ele vai ficar do seu jeito.

[confident, clear, unhurried voice] Olha este número, no bloco Andar. Ele diz quantas casas o gato anda. Eu toco no número e escolho outro.

[engaging, energetic, conversational voice] Escolhi o dois. Conta comigo: uma casa… duas casas! E o pulo!

[curious] E o seu gato, quantas casas vai andar? Mostra nos dedos!

[upbeat, encouraging voice] Agora é a sua vez! Escolha o número e toque na bandeira verde. Mudou de ideia? Pode trocar de novo.

[pleased, lively voice] Quando ficar do seu jeito, toque em Enviar meu projeto. Como foi montar o seu jogo? Se quiser, conte pra gente! Se aparecer o microfone, toque em Falar. Conte do seu jeito e toque em Parar. O que você falou vira texto. [short pause] Você também pode deixar a caixinha vazia. Pra mandar o jogo, toque em Enviar.`,
        linhas: [
          l(
            'O gato anda e pula, e foi você quem montou!',
            'conjunto',
            'O Estúdio com os três blocos. O gato anda uma casa e pula.',
            [h('comemorar')],
            'blocos',
            'reconhecer a autoria',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'Olha este número, no bloco Andar.',
            'detalhe',
            'O 1 com o quadradinho, no bloco Andar, ganha um contorno claro.',
            [],
            'os outros blocos',
            'olhar o que importa',
            ['numero-do-andar', 'contorno-progressivo'],
            'bloco-andar',
          ),
          l(
            'Eu toco no número e escolho outro.',
            'detalhe',
            'A mão toca no número; o menu abre com 1 a 5, cada um com os seus quadradinhos. A mão toca no 2.',
            [],
            'fila de blocos',
            'um gesto',
            ['menu-de-casas', 'aparecer'],
            'bloco-andar',
          ),
          l(
            'uma casa… duas casas!',
            'próximo',
            'O gato anda; cada casa do palco acende quando é contada. Na segunda ele para e completa o pulo.',
            [],
            'blocos',
            'número e quantidade',
            ['casas-do-palco', 'contar'],
            'palco',
          ),
          l(
            'Mostra nos dedos!',
            'médio da professora',
            'A Helena mostra a mão aberta e espera. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'Estúdio',
            'escolher',
          ),
          l(
            'Mudou de ideia? Pode trocar de novo.',
            'conjunto',
            'A mão mostra o número do Andar e a bandeira verde. O menu reabre e fecha antes do envio.',
            [h('apresentar')],
            'palco',
            'dar segurança para mudar',
            ['menu-de-casas', 'aparecer'],
            'estudio',
          ),
          l(
            'toque em Enviar meu projeto.',
            'próximo',
            'A câmera aproxima a barra superior do Estúdio, mantendo os controles vizinhos. A mão toca em Enviar meu projeto, ao lado de Reduzir. A janela de confirmação abre com a pergunta opcional sobre a brincadeira. Quando há permissão, a mão indica Falar e Parar e o texto aparece. A câmera mostra onde enviar mesmo sem escrever.',
            [h('apontar-d')],
            'Estúdio',
            'como terminar a aula',
            ['botao-enviar', 'aparecer'],
            'botao-enviar',
          ),
        ],
        terminaEm: 'a confirmação com Enviar em destaque, sobre o Estúdio',
      },
    ],
  },
  {
    slug: 'toca-que-eu-pulo',
    clipes: [
      {
        titulo: 'Estátua!',
        elenco: [HELENA, DEDE, DEBINHA],
        cenario: 'quintal',
        objetos: ['palco-praia', 'gato', 'bandeira-verde'],
        fala: `[upbeat, welcoming voice] Oi! O Dedé e a Debinha estão brincando de estátua.

[interested, animated voice] O Dedé fica paradinho. Ele só pode pular quando a Debinha toca no ombro dele.

[engaging, energetic, conversational voice] Ela chega perto… toca… e ele pula! [short pause] Aqui eu só pulo quando alguém toca!

[curious] Se ninguém tocar no ombro dele, o que ele faz?

[thoughtful] Fica parado, esperando. Tocou, aconteceu. Não tocou, não acontece nada.

[interested, animated voice] O gato do jogo também está esperando um toque.

[upbeat, encouraging voice] Toque na bandeira verde para o jogo começar. Depois, toque no gato. O que será que ele faz?`,
        linhas: [
          l(
            'Oi! O Dedé e a Debinha estão brincando de estátua.',
            'conjunto',
            'Quintal. O Dedé parado, com os braços colados no corpo; a Debinha a dois passos dele. A Helena à esquerda.',
            [h('apresentar'), [DEDE, 'repouso']],
            'quintal',
            'situar',
          ),
          l(
            'Ele só pode pular quando a Debinha toca no ombro dele.',
            'próximo',
            'A câmera chega nos dois. O ombro do Dedé ganha um contorno claro.',
            [],
            'Dedé e Debinha',
            'o combinado',
            ['ombro', 'contorno-progressivo'],
            'dede-crianca',
          ),
          l(
            'toca… e ele pula!',
            'próximo',
            'A Debinha encosta a mão no ombro dele. Só depois do toque o Dedé pula e volta ao chão.',
            [
              [DEBINHA, 'apontar-e'],
              [DEDE, 'maos-ao-alto'],
            ],
            'quintal e Helena',
            'ação e resultado',
            ['dede-crianca', 'mover'],
            'dede-crianca',
          ),
          l(
            'Aqui eu só pulo quando alguém toca!',
            'próximo',
            'O Dedé fala, já parado de novo.',
            [[DEDE, 'falando']],
            'Debinha',
            'dizer o combinado do jeito dele',
          ),
          l(
            'o que ele faz?',
            'conjunto',
            'A Debinha dá um passo para trás. Ninguém toca em ninguém. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'todos',
            'prever',
          ),
          l(
            'Fica parado, esperando.',
            'conjunto',
            'O Dedé segue parado. Em “Tocou”, a Debinha encosta no ombro e ele pula; em “Não tocou”, ela está longe e ele fica parado.',
            [h('apresentar')],
            'quintal',
            'síntese',
          ),
          l(
            'O gato do jogo também está esperando um toque.',
            'próximo',
            'Corte para o palco do jogo: o gato parado na praia.',
            [],
            'gato',
            'levar a ideia para o jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde para o jogo começar.',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa. O gato continua parado.',
            [],
            'gato',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Depois, toque no gato.',
            'próximo',
            'O contorno sai da bandeira e passa para o gato.',
            [],
            'bandeira',
            'o segundo toque',
            ['gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'O que será que ele faz?',
            'próximo',
            'O contorno some e o gato continua parado até o fim. O jogo vem logo abaixo do vídeo.',
            [h('escuta')],
            'palco',
            'prever',
            undefined,
            'palco',
          ),
        ],
        terminaEm: 'gato parado na praia, esperando o toque',
      },
      {
        titulo: 'Tocou, pulou',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-quando',
          'gaveta-mover',
          'bloco-ao-tocar',
          'bloco-pular',
          'mao-crianca',
          'palco-praia',
          'gato',
          'bandeira-verde',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O gato que pulava com o toque já veio pronto. Agora vamos montar o nosso! Olha a mesa vazia.

[curious] Eu toco na bandeira verde e, depois, no gato… e nada! O que está faltando?

[interested, animated voice] Falta um bloco que espera o toque. Ele fica na gaveta amarela, a da bandeira, e tem uma mãozinha. O nome dele é Ao tocar.

[confident, clear, unhurried voice] Eu toco no bloco, e ele vai para a mesa. Repare: o gato já está nele.

[confident, clear, unhurried voice] Agora falta o que ele vai fazer. Na gaveta azul, eu toco no Pular. Ele encaixa embaixo da mãozinha.

[curious] Pronto! O gato vai pular agora ou vai esperar?

[pleased, lively voice] Vai esperar! Ele só pula quando alguém toca.

[upbeat, encouraging voice] Agora é a sua vez! Ponha a mãozinha e, embaixo dela, o Pular. Toque na bandeira verde e, depois, toque no gato. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Agora vamos montar o nosso!',
            'conjunto',
            'A Helena ao lado do Estúdio novo: a mesa vazia e o gato parado.',
            [h('apresentar')],
            'palco',
            'separar o jogo pronto do novo',
            ['mesa-de-montar', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Eu toco na bandeira verde e, depois, no gato…',
            'próximo',
            'A mão de criança toca na bandeira verde e, depois, no gato do palco. Ele continua parado.',
            [h('duvida')],
            'gato',
            'abrir a questão',
            ['mao-crianca', 'mover'],
            'palco',
          ),
          l(
            'O que está faltando?',
            'conjunto',
            'A câmera abre: a mesa de montar está vazia. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'Estúdio',
            'procurar',
            undefined,
            'estudio',
          ),
          l(
            'Ele fica na gaveta amarela, a da bandeira, e tem uma mãozinha.',
            'conjunto',
            'A mão toca na gaveta amarela; ela abre e o bloco da mãozinha ganha um contorno.',
            [],
            'palco',
            'onde procurar',
            ['gaveta-quando', 'aparecer'],
            'gaveta-quando',
          ),
          l(
            'ele vai para a mesa.',
            'próximo',
            'A mão toca; o Ao tocar vai para a mesa.',
            [],
            'gavetas',
            'encaixe',
            ['bloco-ao-tocar', 'mover'],
            'bloco-ao-tocar',
          ),
          l(
            'o gato já está nele.',
            'detalhe',
            'O gato do palco ganha um contorno e, em “nele”, o contorno passa para o gatinho dentro do bloco.',
            [],
            'mesa',
            'ligar bloco e personagem',
            ['gato-no-bloco', 'contorno-progressivo'],
            'bloco-ao-tocar',
          ),
          l(
            'Ele encaixa embaixo da mãozinha.',
            'próximo',
            'A gaveta azul abre, a mão toca no Pular e ele encaixa embaixo do Ao tocar.',
            [],
            'bloco Ao tocar',
            'encaixe',
            ['bloco-pular', 'mover'],
            'bloco-ao-tocar',
          ),
          l(
            'O gato vai pular agora ou vai esperar?',
            'conjunto',
            'Blocos montados e gato parado. Nada se mexe. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Vai esperar!',
            'próximo',
            'Só depois da pausa, o Ao tocar ganha um contorno. O gato continua parado.',
            [],
            'gato',
            'confirmar a resposta',
            ['bloco-ao-tocar', 'contorno-progressivo'],
            'bloco-ao-tocar',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta ao lado do Estúdio; a mesa fica vazia, como no jogo da criança.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha a mãozinha e, embaixo dela, o Pular.',
            'conjunto',
            'A mão toca a gaveta amarela e o bloco da mãozinha, que vai para a mesa. Depois, toca a gaveta azul e o Pular, que encaixa embaixo. Um destaque por vez, no controle real.',
            [],
            'palco',
            'os blocos na ordem',
            ['bloco-ao-tocar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato continua parado, esperando.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'toque no gato.',
            'próximo',
            'A mão toca o gato do palco, e ele pula.',
            [],
            'mesa',
            'o toque que faz o gato pular',
            ['gato', 'mover'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'Tocou, fez um som',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-som',
          'bloco-ao-tocar',
          'bloco-pular',
          'bloco-som',
          'mao-crianca',
          'palco-praia',
          'gato',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] Tocou, pulou! Agora o seu gato vai fazer barulho também.

[engaging, energetic, conversational voice] Bate palma comigo: uma… duas!

[confident, clear, unhurried voice] Os sons moram na gaveta rosa, a da música. Este bloco, com o alto-falante, é o Som. Eu toco nele, e ele encaixa embaixo do Pular.

[interested, animated voice] Olha: o toque é um só. Embaixo da mãozinha, agora são duas coisas.

[curious] Que duas coisas o gato vai fazer quando você tocar nele?

[pleased, lively voice] Ele pula e faz um som!

[upbeat, encouraging voice] Agora é a sua vez! Ponha o Som embaixo do Pular. Toque na bandeira verde e, depois, no gato. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Tocou, pulou!',
            'conjunto',
            'O Estúdio com Ao tocar e Pular. A mão toca no gato, e ele pula.',
            [h('comemorar')],
            'blocos',
            'retomar',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'uma… duas!',
            'médio da professora',
            'A Helena bate palma duas vezes, no ritmo da fala, e para. **Pausa de 3 s** para a criança bater.',
            [h('palma'), h('escuta', 3)],
            'fundo',
            'ouvir o som com o corpo',
          ),
          l(
            'Os sons moram na gaveta rosa,',
            'conjunto',
            'A mão toca na gaveta rosa, e ela abre.',
            [],
            'blocos',
            'onde procurar',
            ['gaveta-som', 'aparecer'],
            'gaveta-som',
          ),
          l(
            'ele encaixa embaixo do Pular.',
            'próximo',
            'A mão toca no Som. Ele encaixa embaixo do Pular e ganha um contorno.',
            [],
            'Ao tocar e Pular',
            'encaixe',
            ['bloco-som', 'mover'],
            'bloco-pular',
          ),
          l(
            'agora são duas coisas.',
            'detalhe',
            'O Pular acende e fica aceso; depois o Som acende. Contados um a um.',
            [],
            'bloco Ao tocar',
            'um toque, duas respostas',
            ['fila-de-blocos', 'contar'],
            'fila-de-blocos',
          ),
          l(
            'Que duas coisas o gato vai fazer quando você tocar nele?',
            'conjunto',
            'Os destaques apagam e o gato espera. **Pausa de 3 s.** Nenhum som toca.',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Ele pula e faz um som!',
            'detalhe',
            'Só depois da pausa, o Pular e o Som ganham um contorno, cada um na sua palavra. No palco, nada acontece.',
            [],
            'gato',
            'confirmar a resposta',
            ['fila-de-blocos', 'contorno-progressivo'],
            'fila-de-blocos',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta. O Som some da mesa: ficam o Ao tocar e o Pular, como no jogo da criança.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-som', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha o Som embaixo do Pular.',
            'conjunto',
            'A mão toca a gaveta rosa e o Som, que encaixa embaixo do Pular.',
            [],
            'palco',
            'o bloco novo no lugar',
            ['bloco-som', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato continua parado, esperando.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'no gato. Funcionou?',
            'próximo',
            'A mão toca o gato do palco. Ele pula e a palma toca.',
            [],
            'mesa',
            'o toque que faz as duas coisas',
            ['gato', 'mover'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'A resposta é sua',
        elenco: [HELENA, ZAPPY],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-jeito',
          'bloco-ao-tocar',
          'bloco-pular',
          'bloco-som',
          'bloco-carinha',
          'menu-de-sons',
          'menu-de-carinhas',
          'mao-crianca',
          'gato',
          'botao-enviar',
          'bandeira-verde',
        ],
        fala: `[thoughtful] Imagina que alguém toca em você quando você não está esperando. Mostra para mim a cara que você faz!

[interested, animated voice] Eu faço assim: surpresa! O gato também pode mudar de cara.

[confident, clear, unhurried voice] As carinhas moram na gaveta roxa. Tem feliz, triste, brava e surpresa.

[confident, clear, unhurried voice] E, no bloco do Som, eu toco na palma e aparecem outros sons: o sino e o bicho.

[curious] Posso escolher qualquer um? [short pause] Pode, Zappy! O jogo é de quem faz.

[curious] E o seu gato, como vai ficar quando você tocar nele?

[upbeat, encouraging voice] Agora é a sua vez! Se quiser, experimente outro som ou uma carinha. Toque na bandeira verde e, depois, no gato. Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          l(
            'Mostra para mim a cara que você faz!',
            'médio da professora',
            'A Helena se aproxima da câmera e espera. **Pausa de 4 s.**',
            [h('escuta', 4)],
            'fundo',
            'reconhecer o que sente',
          ),
          l(
            'Eu faço assim: surpresa!',
            'médio da professora',
            'A Helena abre os olhos e a boca.',
            [h('surpresa')],
            'fundo',
            'mostrar um jeito',
          ),
          l(
            'As carinhas moram na gaveta roxa.',
            'conjunto',
            'O Estúdio entra. A mão toca na gaveta roxa, e o bloco da Carinha aparece.',
            [],
            'blocos',
            'onde procurar',
            ['gaveta-jeito', 'aparecer'],
            'gaveta-jeito',
          ),
          l(
            'Tem feliz, triste, brava e surpresa.',
            'detalhe',
            'O bloco da Carinha já está na mesa, com o menu aberto. Cada carinha ganha um contorno quando é falada. Nenhuma fica escolhida.',
            [],
            'menu',
            'conhecer as opções',
            ['menu-de-carinhas', 'contar'],
            'menu-de-carinhas',
          ),
          l(
            'aparecem outros sons: o sino e o bicho.',
            'detalhe',
            'A mão toca na palma do Som e o menu abre. O sino e o bicho ganham um contorno, um por vez. Nenhum som toca.',
            [],
            'menu',
            'conhecer as opções',
            ['menu-de-sons', 'aparecer'],
            'menu-de-sons',
          ),
          l(
            'Posso escolher qualquer um?',
            'conjunto',
            'O Estúdio sai. O Zappy chega voando perto da Helena e pergunta.',
            [[ZAPPY, 'falando']],
            'menus',
            'a pergunta que a criança faria',
          ),
          l(
            'como vai ficar quando você tocar nele?',
            'conjunto',
            'A Helena ao lado do Estúdio. O gato parado no palco, sem carinha nova. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'escolher',
            undefined,
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta. A mesa tem o Ao tocar, o Pular e o Som, como no jogo da criança.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'experimente outro som ou uma carinha.',
            'conjunto',
            'A mão toca o desenho do Som, no bloco: o menu abre e fecha. Depois, toca a gaveta roxa, e o bloco da Carinha ganha um contorno. Nada fica escolhido.',
            [],
            'palco',
            'onde ficam as duas escolhas',
            ['bloco-som', 'contorno-progressivo'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato continua parado, esperando.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'no gato. Quando ficar do seu jeito,',
            'próximo',
            'A mão toca o gato do palco. Ele pula e o som toca.',
            [],
            'mesa',
            'ouvir como ficou',
            ['gato', 'mover'],
            'palco',
          ),
          ...ENVIO,
        ],
        terminaEm: 'a janela de confirmação sobre o Estúdio, com o botão Enviar em destaque',
      },
    ],
  },
  {
    slug: 'o-caminho-da-estrela',
    clipes: [
      {
        titulo: 'Um passo de cada vez',
        elenco: [HELENA, DEBINHA],
        cenario: 'quintal-quadrados',
        objetos: [
          'chao-de-quadrados',
          'bola',
          'trajeto',
          'palco-floresta',
          'gato',
          'estrela',
          'bandeira-verde',
        ],
        fala: `[upbeat, welcoming voice] Oi! Olha a bola da Debinha, lá do outro lado do quintal.

[pleased, lively voice] Eu vou até lá pisando nos quadrados! [short pause] Vai, Debinha! A gente conta os passos.

[engaging, energetic, conversational voice] Para o lado, um… para o lado, dois…

[curious] Ela parou aqui. Aponta para onde ela precisa ir agora!

[interested, animated voice] Para a frente! Mais um passo… e chegou!

[thoughtful] Ela não foi de uma vez só. Foi um quadrado de cada vez, olhando onde estava.

[upbeat, encouraging voice] No jogo, o gato vai até a estrela do mesmo jeito. Toque na bandeira verde e siga o caminho dele com o dedo.`,
        linhas: [
          l(
            'Olha a bola da Debinha,',
            'conjunto',
            'Quintal com o chão de quadrados, visto um pouco de cima. A Debinha de um lado, a bola do outro. A Helena fora do chão.',
            [h('apontar-d'), [DEBINHA, 'apontar-d']],
            'chão e bola',
            'situar',
          ),
          l(
            'Eu vou até lá pisando nos quadrados!',
            'conjunto',
            'A Debinha fala e põe o pé na beira do primeiro quadrado.',
            [[DEBINHA, 'falando']],
            'bola',
            'dizer o plano',
          ),
          l(
            'Para o lado, um… para o lado, dois…',
            'superior',
            'O chão visto de cima. A Debinha anda um quadrado em cada número; o rastro fica marcado.',
            [],
            'bola',
            'um passo de cada vez',
            ['trajeto', 'contar'],
            'chao-de-quadrados',
          ),
          l(
            'Aponta para onde ela precisa ir agora!',
            'superior',
            'A Debinha parada; a bola está um quadrado à frente. Nenhuma seta aparece. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'chao-de-quadrados',
          ),
          l(
            'Mais um passo… e chegou!',
            'superior',
            'Ela anda para a frente e chega à bola. O rastro inteiro fica à vista por 2 s.',
            [[DEBINHA, 'comemorar']],
            'chão',
            'ver o caminho inteiro',
            ['trajeto', 'mover'],
            'chao-de-quadrados',
          ),
          l(
            'Foi um quadrado de cada vez,',
            'superior',
            'Os três quadrados do rastro acendem, um por um.',
            [],
            'Debinha e bola',
            'síntese',
            ['trajeto', 'contar'],
            'chao-de-quadrados',
          ),
          l(
            'o gato vai até a estrela do mesmo jeito.',
            'próximo',
            'Corte para o palco: a floresta com as casas marcadas, o gato e a estrela.',
            [],
            'gato e estrela',
            'levar a ideia para o jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa.',
            [],
            'gato',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'siga o caminho dele com o dedo.',
            'próximo',
            'O contorno passa para o gato, no começo do caminho. Ele fica parado até a troca de parte.',
            [h('escuta')],
            'estrela',
            'o que observar',
            ['gato', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'gato e estrela parados na floresta e bandeira verde pulsando',
      },
      {
        titulo: 'Uma casa de cada vez',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-mover',
          'bloco-comecar',
          'bloco-andar',
          'bloco-encostar-pronto',
          'mao-crianca',
          'palco-floresta',
          'gato',
          'estrela',
          'bandeira-verde',
          'botao-verificar',
        ],
        fala: `[interested, animated voice] A estrela está ali, e o gato está aqui. Você vai levar o gato até ela!

[confident, clear, unhurried voice] O Começar já está na mesa. Na gaveta azul, eu toco no Andar. A setinha aponta para este lado, e é para lá que o gato vai.

[engaging, energetic, conversational voice] Vou tocar na bandeira verde para ver. Uma casa… e parou.

[curious] Olha onde ele está. Já chegou embaixo da estrela?

[thoughtful] Ainda não! Falta mais um pouquinho. Tudo bem: agora eu sei onde ele parou. Quando eu tocar na bandeira de novo, ele volta para o começo e tenta outra vez.

[upbeat, encouraging voice] Agora é a sua vez! Ponha um Andar e toque na bandeira verde. Se faltar, ponha mais um. Quando o gato parar embaixo da estrela, toque em Verificar projeto.`,
        linhas: [
          l(
            'A estrela está ali, e o gato está aqui.',
            'próximo',
            'O palco com as casas marcadas. A estrela acende quando é falada; depois, o gato.',
            [h('apontar-d')],
            'floresta',
            'situar',
            ['estrela-e-gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'O Começar já está na mesa.',
            'conjunto',
            'O Estúdio inteiro. O Começar ganha um contorno; o outro grupo de blocos, já pronto, fica apagado ao lado.',
            [],
            'gavetas',
            'mostrar o que já veio pronto',
            ['bloco-comecar', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'eu toco no Andar.',
            'próximo',
            'A gaveta azul abre, a mão toca no Andar e ele encaixa embaixo do Começar.',
            [],
            'grupo pronto',
            'encaixe',
            ['bloco-andar', 'mover'],
            'bloco-comecar',
          ),
          l(
            'A setinha aponta para este lado,',
            'detalhe',
            'A seta do bloco pulsa. No palco, uma seta igual aparece ao lado do gato, para o mesmo lado.',
            [],
            'blocos',
            'seta e direção',
            ['seta-do-andar', 'copiar'],
            'bloco-andar',
          ),
          l(
            'Uma casa… e parou.',
            'próximo',
            'A mão toca na bandeira verde. O gato anda uma casa e para. O rastro fica à vista.',
            [],
            'estrela',
            'testar',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'Já chegou embaixo da estrela?',
            'próximo',
            'O gato, a casa vazia ao lado e a estrela em cima dela. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'comparar com o que queria',
            undefined,
            'palco',
          ),
          l(
            'Tudo bem: agora eu sei onde ele parou.',
            'próximo',
            'Um contorno marca a casa onde o gato parou.',
            [h('apresentar')],
            'gato e estrela',
            'tratar a falta como informação',
            ['casa-do-gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'ele volta para o começo e tenta outra vez.',
            'próximo',
            'A bandeira verde acende e o gato aparece na casa do começo. A cena para aí, antes de ele tentar.',
            [],
            'estrela',
            'a tentativa recomeça sempre igual',
            ['gato', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta. O gato está no começo e o Andar some da mesa: fica o Começar, como no jogo da criança.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha um Andar e',
            'conjunto',
            'A mão toca a gaveta azul e o Andar, que encaixa embaixo do Começar.',
            [],
            'palco',
            'o primeiro passo',
            ['bloco-andar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'toque na bandeira verde. Se faltar,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato anda uma casa e para antes da estrela.',
            [],
            'mesa',
            'ver onde ele parou',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'ponha mais um.',
            'conjunto',
            'A mão volta à gaveta azul e toca o Andar: ele encaixa embaixo do primeiro. A bandeira verde acende de novo, e o gato anda duas casas.',
            [],
            'estrela',
            'pôr o passo que falta',
            ['bloco-andar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Quando o gato parar embaixo da estrela,',
            'próximo',
            'O gato parado bem embaixo da estrela. A casa dele ganha um contorno.',
            [],
            'estrela',
            'como saber que deu certo',
            ['casa-do-gato', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR_NO_FIM,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'A seta que sobe',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-mover',
          'bloco-comecar',
          'bloco-andar',
          'menu-de-setas',
          'mao-crianca',
          'palco-floresta',
          'gato',
          'estrela',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] O gato está bem embaixo da estrela. Falta tão pouco!

[curious] Aponta para onde ele precisa ir agora!

[confident, clear, unhurried voice] Para cima! Primeiro, eu ponho mais um Andar no fim da fila.

[confident, clear, unhurried voice] Só que a setinha dele aponta para o lado. Eu toco na setinha, e aparecem as outras. Escolho a que aponta para cima.

[interested, animated voice] Repare: eu mudei só um bloco. Os outros continuam iguais.

[curious] Quando ele chega na estrela, fica feliz e toca um sino. Será que agora ele chega?

[pleased, lively voice] Chega! Só faltava subir uma casa.

[upbeat, encouraging voice] Agora é a sua vez! Ponha mais um Andar e mude a setinha dele. Depois, toque na bandeira verde. O gato chegou e ficou feliz? Toque em Verificar projeto.`,
        linhas: [
          l(
            'O gato está bem embaixo da estrela.',
            'próximo',
            'O palco: o gato na casa embaixo da estrela. O rastro dos dois passos fica à vista.',
            [h('apontar-d')],
            'floresta',
            'situar',
            undefined,
            'palco',
          ),
          l(
            'Aponta para onde ele precisa ir agora!',
            'próximo',
            'Nada muda; nenhuma seta aparece. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'gato e estrela',
            'prever',
            undefined,
            'palco',
          ),
          l(
            'eu ponho mais um Andar no fim da fila.',
            'próximo',
            'O espaço no fim da fila pulsa. A mão toca no Andar da gaveta azul, e ele encaixa ali.',
            [],
            'os outros blocos',
            'encaixe',
            ['bloco-andar', 'mover'],
            'fila-de-blocos',
          ),
          l(
            'Eu toco na setinha, e aparecem as outras.',
            'detalhe',
            'A mão toca na seta do último Andar; o menu abre com as quatro setas.',
            [],
            'os outros blocos',
            'um gesto',
            ['menu-de-setas', 'aparecer'],
            'bloco-andar',
          ),
          l(
            'Escolho a que aponta para cima.',
            'detalhe',
            'A mão toca na seta para cima; o menu fecha e o bloco fica com ela.',
            [],
            'os outros blocos',
            'mudar uma coisa só',
            ['seta-do-andar', 'troca-de-estado'],
            'bloco-andar',
          ),
          l(
            'eu mudei só um bloco.',
            'detalhe',
            'O último Andar acende; os dois de cima ficam como estavam.',
            [],
            'fila de blocos',
            'síntese',
            ['bloco-andar', 'contorno-progressivo'],
            'fila-de-blocos',
          ),
          l(
            'Será que agora ele chega?',
            'conjunto',
            'Blocos prontos e gato no começo. Ninguém toca na bandeira. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Chega!',
            'próximo',
            'Só depois da pausa, a casa da estrela ganha um contorno, em cima da casa do gato. Ele ainda não anda.',
            [],
            'gato',
            'confirmar a resposta',
            ['casa-do-gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena volta. O último Andar some da mesa: ficam os dois de antes, como no jogo da criança.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-andar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha mais um Andar e',
            'conjunto',
            'A mão toca a gaveta azul e o Andar, que encaixa no fim da fila.',
            [],
            'palco',
            'o bloco que falta',
            ['bloco-andar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'mude a setinha dele.',
            'detalhe',
            'A mão toca a setinha desse último Andar. O menu abre, ela toca a seta para cima e o menu fecha.',
            [],
            'os outros dois Andar',
            'mudar a direção no bloco certo',
            ['seta-do-andar', 'troca-de-estado'],
            'bloco-andar',
          ),
          l(
            'Depois, toque na bandeira verde.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato anda duas casas, sobe uma, fica feliz e o sino toca.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'Outro caminho',
        elenco: [HELENA, DEBINHA],
        cenario: 'quintal-quadrados',
        objetos: [
          'chao-de-quadrados',
          'bola',
          'trajeto',
          'bloco-andar',
          'menu-de-setas',
          'mao-crianca',
          'botao-enviar',
          'bandeira-verde',
        ],
        fala: `[curious] Vamos procurar outro caminho até a bola da Debinha!

[interested, animated voice] Antes, ela foi para o lado, para o lado e para a frente. Agora ela vai primeiro para a frente. Para onde ela vai depois?

[engaging, energetic, conversational voice] Para o lado… e para o lado. Chegou também!

[thoughtful] São dois caminhos diferentes, e os dois chegam na bola.

[confident, clear, unhurried voice] No seu jogo, dá para tentar outro caminho só trocando as setas. Eu toco em uma setinha e escolho outra.

[upbeat, encouraging voice] Agora é a sua vez! Se quiser, mude as setas e toque na bandeira verde. Se ele não chegar, olhe onde parou e mude mais uma. Quando ouvir o sino, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          l(
            'Vamos procurar outro caminho até a bola da Debinha!',
            'superior',
            'O chão de quadrados visto de cima, com o rastro do primeiro caminho marcado em azul.',
            [h('pensar')],
            'Debinha e bola',
            'abrir a questão',
            undefined,
            'chao-de-quadrados',
          ),
          l(
            'Agora ela vai primeiro para a frente.',
            'superior',
            'O rastro azul fica. A Debinha volta ao começo e anda um quadrado para a frente, com um rastro laranja.',
            [],
            'rastro azul e bola',
            'mudar a ordem',
            ['trajeto', 'mover'],
            'chao-de-quadrados',
          ),
          l(
            'Para onde ela vai depois?',
            'superior',
            'A Debinha para. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'chao-de-quadrados',
          ),
          l(
            'Para o lado… e para o lado.',
            'superior',
            'Ela anda os dois quadrados, um em cada fala, e chega à bola.',
            [[DEBINHA, 'comemorar']],
            'rastro azul',
            'confirmar',
            ['trajeto', 'contar'],
            'chao-de-quadrados',
          ),
          l(
            'os dois chegam na bola.',
            'comparação',
            'Os dois rastros ficam à vista, com pontilhados diferentes, por 2 s.',
            [h('apresentar')],
            'tudo',
            'síntese',
            ['trajeto', 'comparar-lado-a-lado'],
            'chao-de-quadrados',
          ),
          l(
            'dá para tentar outro caminho só trocando as setas.',
            'conjunto',
            'O Estúdio com os três Andar da criança. As três setas pulsam, uma por vez.',
            [],
            'palco',
            'levar para o jogo',
            ['setas-dos-blocos', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Eu toco em uma setinha e escolho outra.',
            'detalhe',
            'A mão toca na seta do primeiro bloco e escolhe a seta para cima.',
            [],
            'os outros blocos',
            'lembrar o gesto sem entregar o caminho',
            ['menu-de-setas', 'aparecer'],
            'bloco-andar',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O menu fecha. Os três blocos ficam à vista.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['menu-de-setas', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'mude as setas e',
            'detalhe',
            'A mão sai da frente. As setas mostram a tentativa para cima, para a direita e para cima.',
            [],
            'palco',
            'onde se muda o caminho',
            ['setas-dos-blocos', 'contorno-progressivo'],
            'fila-de-blocos',
          ),
          l(
            'toque na bandeira verde. Se ele não chegar,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato sobe, anda para a direita e sobe de novo. Ele para acima e à esquerda da estrela.',
            [],
            'mesa',
            'testar o caminho',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'olhe onde parou e mude mais uma.',
            'conjunto',
            'Um contorno marca a casa onde o gato parou. A mão troca a última seta pela da direita e toca de novo na bandeira verde. O gato sobe e anda duas casas para a direita.',
            [],
            'estrela',
            'tentar de novo com calma',
            ['casa-do-gato', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Quando ouvir o sino,',
            'próximo',
            'O gato na casa da estrela, feliz, e o sino tocando.',
            [],
            'mesa',
            'como saber que ele chegou',
            ['gato', 'troca-de-estado'],
            'palco',
          ),
          ...ENVIO,
        ],
        terminaEm: 'a janela de confirmação sobre o Estúdio, com o botão Enviar em destaque',
      },
    ],
  },
  {
    slug: 'de-novo-de-novo',
    clipes: [
      {
        titulo: 'Faz de novo',
        elenco: [HELENA, DEDE],
        cenario: 'sala-de-dancar',
        objetos: ['palco-lagoa', 'sapo', 'bandeira-verde'],
        fala: `[upbeat, welcoming voice] Oi! Levanta daí, que hoje tem dança!

[pleased, lively voice] O Dedé inventou um passo. [short pause] Essa dança eu faço o dia inteiro!

[engaging, energetic, conversational voice] Olha o passo dele: braços para cima! De novo: braços para cima! E de novo!

[interested, animated voice] O passo é sempre igual. Ele só faz mais uma vez.

[curious] Agora é você! Braços para cima, três vezes. Valendo!

[pleased, lively voice] Ufa! Você repetiu o mesmo passo três vezes.

[upbeat, encouraging voice] O sapo do jogo também repete. Toque na bandeira verde e conte os pulos dele.`,
        linhas: [
          l(
            'Oi! Levanta daí,',
            'médio da professora',
            'A Helena no centro, animada, chama com as duas mãos.',
            [h('maos-ao-alto')],
            'sala',
            'convite',
          ),
          l(
            'Essa dança eu faço o dia inteiro!',
            'conjunto',
            'O Dedé e a Helena, lado a lado na sala. Ele fala.',
            [[DEDE, 'falando']],
            'Helena',
            'vontade dele',
          ),
          l(
            'braços para cima! De novo:',
            'conjunto',
            'O Dedé levanta os braços e volta ao repouso, uma vez em cada fala, sempre igual.',
            [[DEDE, 'maos-ao-alto']],
            'Helena e sala',
            'observar a repetição',
            ['dede-crianca', 'contar'],
            'dede-crianca',
          ),
          l(
            'O passo é sempre igual.',
            'comparação',
            'Três desenhos do Dedé com os braços para cima, um ao lado do outro, idênticos.',
            [h('apontar-d')],
            'os três desenhos',
            'o que se repete',
            ['passo', 'copiar'],
            'dede-crianca',
          ),
          l(
            'Braços para cima, três vezes. Valendo!',
            'conjunto',
            'O Dedé e a Helena em repouso. **Pausa de 5 s** para a criança dançar.',
            [h('escuta', 5)],
            'todos',
            'sentir no corpo',
          ),
          l(
            'O sapo do jogo também repete.',
            'próximo',
            'Corte para o palco: a lagoa, com o sapo na margem.',
            [],
            'sapo',
            'levar a ideia para o jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa.',
            [],
            'sapo',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'conte os pulos dele.',
            'próximo',
            'O contorno passa para o sapo, que fica parado.',
            [h('escuta')],
            'lagoa',
            'o que observar',
            ['sapo', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'sapo parado na lagoa e bandeira verde pulsando',
      },
      {
        titulo: 'Dentro do Repetir',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-repetir',
          'gaveta-mover',
          'bloco-comecar',
          'bloco-repetir',
          'bloco-pular',
          'mao-crianca',
          'palco-lagoa',
          'sapo',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[interested, animated voice] O sapo quer pular e pular de novo. Tem um bloco que faz isso!

[confident, clear, unhurried voice] A mesa está vazia. Primeiro, eu toco na bandeira que pisca, e o Começar entra. Agora, a gaveta laranja, a das setinhas que dão a volta. Este é o Repetir. Eu toco nele, e ele encaixa embaixo do Começar.

[curious] Olha o Repetir com atenção. Tem um espaço vazio dentro dele. O que será que vai ali?

[confident, clear, unhurried voice] Vai o passo da dança! Eu pego o Pular, na gaveta azul, levo com o dedo e solto aqui dentro. Se você só tocar no Pular, ele também entra.

[thoughtful] O que está dentro acontece de novo. E este número, o dois, diz quantas vezes.

[curious] Então, quantos pulos o sapo vai dar?

[pleased, lively voice] Dois! O Repetir faz o Pular duas vezes.

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeira que pisca na mesa. Ponha o Repetir e, dentro dele, o Pular. Toque na bandeira verde, em cima do jogo, e conte. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'O sapo quer pular e pular de novo.',
            'próximo',
            'O palco com o sapo parado na margem da lagoa. A Helena ao lado.',
            [h('apontar-d')],
            'lagoa',
            'situar',
            undefined,
            'palco',
          ),
          l(
            'eu toco na bandeira que pisca,',
            'conjunto',
            'O Estúdio, com a mesa vazia. A mão toca na bandeira tracejada, e o Começar do sapo entra na mesa.',
            [],
            'mesa vazia',
            'montar desde o primeiro bloco',
            ['fantasma-comecar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'a gaveta laranja,',
            'próximo',
            'A mão toca na gaveta laranja, e o Repetir aparece.',
            [],
            'bloco Começar',
            'onde procurar',
            ['gaveta-repetir', 'aparecer'],
            'gaveta-repetir',
          ),
          l(
            'ele encaixa embaixo do Começar.',
            'próximo',
            'A mão toca; o Repetir encaixa embaixo do Começar.',
            [],
            'bloco Começar',
            'encaixe',
            ['bloco-repetir', 'mover'],
            'bloco-comecar',
          ),
          l(
            'O que será que vai ali?',
            'detalhe',
            'O espaço de dentro do Repetir pulsa. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'blocos',
            'reparar no lugar vazio',
            ['espaco-do-repetir', 'lugar-vazio-pulsando'],
            'bloco-repetir',
          ),
          l(
            'levo com o dedo e solto aqui dentro.',
            'próximo',
            'A mão segura o Pular, leva devagar até o espaço de dentro e solta. O Repetir cresce para abraçar o bloco.',
            [],
            'bloco Começar',
            'arrastar com o destino à vista',
            ['bloco-pular', 'mover'],
            'bloco-repetir',
          ),
          l(
            'Se você só tocar no Pular, ele também entra.',
            'próximo',
            'De novo, mais rápido: o Pular está na gaveta, a mão só toca nele e ele vai para dentro.',
            [],
            'Repetir',
            'outro gesto para quem prefere tocar',
            ['bloco-pular', 'mover'],
            'bloco-repetir',
          ),
          l(
            'O que está dentro acontece de novo.',
            'detalhe',
            'O Pular, dentro do Repetir, acende e apaga duas vezes. No palco, nada se mexe.',
            [],
            'número',
            'síntese',
            ['bloco-pular', 'contar'],
            'bloco-repetir',
          ),
          l(
            'quantos pulos o sapo vai dar?',
            'detalhe',
            'O número com as duas bolinhas ganha um contorno. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            ['numero-do-repetir', 'contorno-progressivo'],
            'bloco-repetir',
          ),
          l(
            'Dois!',
            'conjunto',
            'Só depois da pausa, a mão toca na bandeira verde. O sapo pula duas vezes, com os números 1 e 2 ao lado, e o Pular acende em cada pulo.',
            [],
            'mesa',
            'a resposta vem do palco',
            ['sapo', 'mover'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A mesa volta a ficar vazia, como no jogo da criança. A Helena volta ao lado do Estúdio.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Toque na bandeira que pisca na mesa.',
            'conjunto',
            'A mão toca na bandeira tracejada, e o Começar entra na mesa.',
            [],
            'palco',
            'o primeiro bloco, com um toque',
            ['fantasma-comecar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Ponha o Repetir e, dentro dele, o Pular.',
            'conjunto',
            'A mão toca a gaveta laranja e o Repetir, que encaixa embaixo do Começar. Depois, toca a gaveta azul e o Pular, que entra sozinho no Repetir.',
            [],
            'palco',
            'os blocos na ordem, só com toques',
            ['bloco-repetir', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde, em cima do jogo,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O sapo dá dois pulos, contados um a um.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'Mais vezes',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'bloco-comecar',
          'bloco-repetir',
          'bloco-pular',
          'menu-de-vezes',
          'mao-crianca',
          'palco-lagoa',
          'sapo',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] Pulou, e pulou de novo! Agora ele quer pular mais!

[thoughtful] Eu podia pôr outro Pular, e outro, e outro… Que fila comprida!

[confident, clear, unhurried voice] Tem um jeito mais fácil. Eu toco no número do Repetir, e aparecem os outros: o três e o quatro.

[interested, animated voice] E este desenho, que parece um oito deitado, quer dizer sem parar!

[curious] Quantas vezes você quer: três, quatro ou sem parar?

[upbeat, encouraging voice] Agora é a sua vez! Toque no número, escolha outro e toque na bandeira verde. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Pulou, e pulou de novo!',
            'conjunto',
            'O Estúdio com Repetir 2 e Pular. O sapo dá dois pulos.',
            [h('comemorar')],
            'blocos',
            'retomar',
            ['sapo', 'contar'],
            'palco',
          ),
          l(
            'Que fila comprida!',
            'detalhe',
            'Só como ideia, num balão: uma fila de muitos blocos Pular que cresce até sair do quadro. O balão some.',
            [h('surpresa')],
            'mesa',
            'ver por que o Repetir ajuda',
            ['fila-comprida', 'copiar'],
            'fila-de-blocos',
          ),
          l(
            'Eu toco no número do Repetir,',
            'detalhe',
            'A mão toca no número; o menu abre com 2, 3, 4 e o oito deitado.',
            [],
            'blocos',
            'um gesto',
            ['menu-de-vezes', 'aparecer'],
            'bloco-repetir',
          ),
          l(
            'quer dizer sem parar!',
            'detalhe',
            'O oito deitado acende, e um pontinho corre por ele, dando voltas.',
            [],
            'os outros números',
            'conhecer o símbolo',
            ['simbolo-sempre', 'trajeto'],
            'menu-de-vezes',
          ),
          l(
            'três, quatro ou sem parar?',
            'detalhe',
            'Cada opção acende quando é falada e apaga. Nenhuma fica escolhida. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'menu',
            'escolher',
            ['menu-de-vezes', 'contar'],
            'menu-de-vezes',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O menu fecha e o número continua no 2. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['menu-de-vezes', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Toque no número,',
            'detalhe',
            'A mão toca o número do Repetir, e o menu abre.',
            [],
            'blocos',
            'onde fica o número',
            ['numero-do-repetir', 'contorno-progressivo'],
            'bloco-repetir',
          ),
          l(
            'escolha outro e',
            'detalhe',
            'A mão toca o 3, como exemplo. O menu fecha e o bloco fica com o 3.',
            [],
            'blocos',
            'como se escolhe',
            ['menu-de-vezes', 'troca-de-estado'],
            'menu-de-vezes',
          ),
          l(
            'toque na bandeira verde. Funcionou?',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O sapo dá três pulos.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'O sino no fim',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-som',
          'bloco-comecar',
          'bloco-repetir',
          'bloco-pular',
          'bloco-sino',
          'menu-de-vezes',
          'mao-crianca',
          'palco-lagoa',
          'sapo',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[upbeat, welcoming voice] Oi! Lembra do sapo que dança? Toda dança fica melhor com música. Vamos pôr um sino!

[confident, clear, unhurried voice] Se o seu sapo estiver pulando sem parar, toque no botão vermelho, do quadradinho. Ele para. Depois, toque no número do Repetir e escolha o três. Assim a dança tem um fim.

[interested, animated voice] Na gaveta rosa, este bloco tem um sino. Eu toco nele, e ele encaixa embaixo do Repetir. Olha onde ele ficou: do lado de fora!

[curious] Quando será que o sino vai tocar?

[pleased, lively voice] Olha o palco! Um pulo, dois pulos, três pulos… e o sino! Ele tocou uma vez só, no fim.

[upbeat, encouraging voice] Agora é a sua vez! Ponha o sino embaixo do Repetir. Toque na bandeira verde e escute. O sino tocou no fim? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Lembra do sapo que dança?',
            'conjunto',
            'A Helena ao lado do Estúdio. O jogo da outra aula continua na mesa: Começar, Repetir com o oito deitado e o Pular dentro. O sapo pula.',
            [h('apresentar')],
            'blocos',
            'retomar o jogo da outra aula',
            ['sapo', 'mover'],
            'palco',
          ),
          l(
            'Vamos pôr um sino!',
            'conjunto',
            'Um sino grande aparece ao lado da Helena, balança e toca uma vez.',
            [h('apontar-d')],
            'Helena',
            'ouvir o som antes de procurar o bloco',
            ['bloco-sino', 'aparecer'],
          ),
          l(
            'toque no botão vermelho, do quadradinho.',
            'próximo',
            'A mão toca no botão vermelho, ao lado da bandeira verde. O sapo para.',
            [],
            'mesa de montar',
            'parar antes de mudar o jogo',
            ['sapo', 'troca-de-estado'],
            'palco',
          ),
          l(
            'toque no número do Repetir e escolha o três.',
            'detalhe',
            'A mão toca no número, o menu abre, e ela toca no 3. O oito deitado vira 3.',
            [],
            'blocos',
            'com um número, a dança tem fim',
            ['menu-de-vezes', 'troca-de-estado'],
            'bloco-repetir',
          ),
          l(
            'Na gaveta rosa, este bloco tem um sino.',
            'próximo',
            'A mão toca na gaveta rosa; o bloco do sino aparece com um contorno.',
            [],
            'blocos',
            'onde procurar',
            ['gaveta-som', 'aparecer'],
            'gaveta-som',
          ),
          l(
            'ele encaixa embaixo do Repetir.',
            'próximo',
            'A mão toca; o bloco do sino encaixa embaixo do Repetir. A mão sai, e o contorno mostra o bloco do lado de fora.',
            [],
            'Repetir e Pular',
            'encaixe',
            ['bloco-sino', 'mover'],
            'bloco-repetir',
          ),
          l(
            'Quando será que o sino vai tocar?',
            'conjunto',
            'A tela inteira, sem destaque e com o jogo parado. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Um pulo, dois pulos, três pulos…',
            'próximo',
            'A mão toca na bandeira verde. No palco, o sapo pula três vezes, com o número ao lado de cada pulo.',
            [],
            'lagoa',
            'ver no palco o que a fala conta',
            ['sapo', 'contar'],
            'palco',
          ),
          l(
            'e o sino!',
            'conjunto',
            'O sapo descansa. O sino toca uma vez, e o contorno acende no bloco do lado de fora.',
            [],
            'palco',
            'ligar o som ao bloco',
            ['bloco-sino', 'contorno-progressivo'],
            'bloco-repetir',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A mesa volta ao Repetir com o Pular dentro, sem o sino, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-sino', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha o sino embaixo do Repetir.',
            'conjunto',
            'A mão toca a gaveta rosa e o bloco do sino, que encaixa embaixo do Repetir.',
            [],
            'palco',
            'onde fica o sino',
            ['bloco-sino', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e escute.',
            'próximo',
            'A mão toca a bandeira verde, em cima do jogo. O sapo dá três pulos e, no fim, o sino toca.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'A música da dança',
        elenco: [HELENA, ZAPPY],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-som',
          'bloco-comecar',
          'bloco-repetir',
          'bloco-pular',
          'bloco-sino',
          'mao-crianca',
          'palco-lagoa',
          'sapo',
          'botao-enviar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] O sino tocou no fim da dança. [short pause] E se o sino ficar lá dentro? [short pause] Que ideia, Zappy!

[confident, clear, unhurried voice] Eu seguro o sino, levo com o dedo e solto dentro do Repetir, embaixo do Pular.

[curious] Quantas vezes ele vai tocar agora?

[pleased, lively voice] Olha o palco! Pula e toca, pula e toca, pula e toca! Três pulos e três sinos.

[thoughtful] O que está dentro do Repetir acontece de novo. O que está fora acontece uma vez só.

[curious] E a sua dança, vai ter o sino dentro ou fora?

[upbeat, encouraging voice] Agora é a sua vez! Leve o sino com o dedo e solte onde você quiser. Toque na bandeira verde e escute. Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          l(
            'O sino tocou no fim da dança.',
            'conjunto',
            'O Estúdio com o sino embaixo do Repetir. O contorno mostra o bloco do sino.',
            [],
            'palco',
            'retomar',
            ['bloco-sino', 'contorno-progressivo'],
            'bloco-repetir',
          ),
          l(
            'E se o sino ficar lá dentro?',
            'conjunto',
            'O Zappy entra pelo lado do palco, longe dos blocos, e pergunta.',
            [[ZAPPY, 'falando']],
            'blocos',
            'uma ideia para experimentar',
          ),
          l(
            'levo com o dedo e solto dentro do Repetir,',
            'próximo',
            'A mão segura o sino, leva devagar para dentro do Repetir e solta embaixo do Pular. O Repetir cresce para abraçar os dois.',
            [],
            'Começar',
            'arrastar com o destino à vista',
            ['bloco-sino', 'mover'],
            'bloco-repetir',
          ),
          l(
            'Quantas vezes ele vai tocar agora?',
            'conjunto',
            'A tela inteira, sem destaque e com o jogo parado. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Pula e toca, pula e toca, pula e toca!',
            'conjunto',
            'A mão toca na bandeira verde. No palco, cada pulo vem com um sino: três de cada. Na mesa, o bloco que está acontecendo acende.',
            [],
            'os outros blocos',
            'ver e ouvir a diferença',
            ['sapo', 'contar'],
            'palco',
          ),
          l(
            'O que está dentro do Repetir acontece de novo.',
            'comparação',
            'As duas montagens lado a lado: numa, o sino está dentro; na outra, está fora. Cada uma acende na sua frase.',
            [],
            'tudo',
            'síntese',
            ['duas-montagens', 'comparar-lado-a-lado'],
            'fila-de-blocos',
          ),
          l(
            'vai ter o sino dentro ou fora?',
            'comparação',
            'Cada montagem acende quando é falada e apaga. Nenhuma fica escolhida. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'as duas montagens',
            'escolher',
            ['duas-montagens', 'contorno-progressivo'],
            'fila-de-blocos',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A mesa volta ao sino do lado de fora, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-sino', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Leve o sino com o dedo e solte onde você quiser.',
            'conjunto',
            'A mão leva o sino para dentro do Repetir, como exemplo, e solta.',
            [],
            'palco',
            'como mudar o bloco de lugar',
            ['bloco-sino', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e escute.',
            'próximo',
            'A mão toca a bandeira verde, em cima do jogo. Cada pulo do sapo vem com um sino.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          ...ENVIO,
        ],
        terminaEm: 'a janela Enviar o seu projeto?, com o Enviar em destaque',
      },
    ],
  },
  {
    slug: 'acende-e-apaga',
    clipes: [
      {
        titulo: 'No escuro e no claro',
        elenco: [HELENA, DEBINHA],
        cenario: 'quarto-escuro',
        objetos: [
          'interruptor',
          'lampada-do-teto',
          'chinelo',
          'palco-noite',
          'gato',
          'lampada',
          'bandeira-verde',
        ],
        fala: `[upbeat, welcoming voice] Oi! Este é o quarto da Debinha. A luz está apagada.

[curious] Cadê o meu chinelo neste escuro? [short pause] Boa pergunta, Debinha! Está difícil de ver.

[interested, animated voice] Ela toca no botão da parede… clique! A luz acendeu.

[curious] E agora, onde está o chinelo?

[engaging, energetic, conversational voice] Do lado da cama! Ele estava ali o tempo todo.

[thoughtful] A luz fica de dois jeitos: apagada ou acesa. E cada jeito muda o que a gente faz.

[upbeat, encouraging voice] No jogo também tem uma lâmpada, e ela está apagada. Toque na bandeira verde. Depois, toque na lâmpada e olhe o gato!`,
        linhas: [
          l(
            'Este é o quarto da Debinha.',
            'conjunto',
            'Quarto escuro, em tons de azul; só as silhuetas. A Helena e a Debinha à esquerda, ainda visíveis.',
            [h('apresentar'), [DEBINHA, 'repouso']],
            'quarto',
            'situar',
          ),
          l(
            'Cadê o meu chinelo neste escuro?',
            'conjunto',
            'A Debinha fala e olha para o chão.',
            [[DEBINHA, 'falando']],
            'quarto',
            'o problema dela',
          ),
          l(
            'clique! A luz acendeu.',
            'conjunto',
            'A Debinha toca no interruptor. Só depois do toque a lâmpada do teto acende e as cores do quarto aparecem.',
            [[DEBINHA, 'apontar-d']],
            'móveis',
            'ação e mudança de estado',
            ['luz-do-quarto', 'troca-de-estado'],
            'interruptor',
          ),
          l(
            'onde está o chinelo?',
            'conjunto',
            'O quarto claro; o chinelo ao lado da cama, sem destaque. **Pausa de 4 s.**',
            [h('escuta', 4)],
            'tudo',
            'procurar',
          ),
          l(
            'Do lado da cama!',
            'próximo',
            'Um contorno passa em volta do chinelo.',
            [h('apontar-d'), [DEBINHA, 'comemorar']],
            'quarto',
            'confirmar',
            ['chinelo', 'contorno-progressivo'],
            'chinelo',
          ),
          l(
            'apagada ou acesa.',
            'comparação',
            'O mesmo quarto duas vezes, lado a lado: escuro com a lâmpada apagada, claro com ela acesa.',
            [],
            'os dois quadros',
            'síntese dos dois estados',
            ['dois-quartos', 'comparar-lado-a-lado'],
            'lampada-do-teto',
          ),
          l(
            'No jogo também tem uma lâmpada,',
            'próximo',
            'Corte para o palco escuro: a lâmpada apagada em cima e o gato embaixo.',
            [],
            'gato',
            'ligar a ideia ao jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde.',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa.',
            [],
            'palco',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'toque na lâmpada e olhe o gato!',
            'próximo',
            'O contorno passa para a lâmpada do palco e, na palavra gato, para ele. Nada acende. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'palco',
            'o segundo toque',
            ['lampada', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'palco escuro, lâmpada apagada e gato parado',
      },
      {
        titulo: 'A lâmpada acende',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-quando',
          'gaveta-jeito',
          'bloco-comecar',
          'bloco-apagar',
          'bloco-ao-tocar',
          'bloco-acender',
          'mao-crianca',
          'palco-noite',
          'lampada',
          'gato',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[interested, animated voice] O jogo começa no escuro. Estes blocos já estão prontos: eles apagam a luz no começo.

[thoughtful] Falta o jeito de acender. Quem vai receber o toque é a lâmpada. Olha: ela está marcada aqui, embaixo do palco.

[confident, clear, unhurried voice] Na gaveta amarela, eu toco no bloco da mãozinha. Ele já vem com a lâmpada.

[confident, clear, unhurried voice] Agora, na gaveta roxa, eu toco na lâmpada acesa. Ela encaixa embaixo da mãozinha.

[curious] O palco ainda está escuro. O que precisa acontecer para a luz acender?

[pleased, lively voice] Alguém precisa tocar na lâmpada!

[upbeat, encouraging voice] Agora é a sua vez! Ponha a mãozinha e, embaixo dela, a lâmpada acesa. Toque na bandeira verde e, depois, na lâmpada do palco. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Estes blocos já estão prontos:',
            'conjunto',
            'O Estúdio com Começar e Apagar na mesa; o palco escuro. Os dois blocos ganham um contorno.',
            [h('apontar-d')],
            'palco',
            'mostrar o que já veio pronto',
            ['blocos-prontos', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'ela está marcada aqui, embaixo do palco.',
            'detalhe',
            'A fileira de personagens; a lâmpada, com a moldura amarela, pulsa.',
            [],
            'gato na fileira',
            'quem recebe o toque',
            ['lampada-na-fileira', 'contorno-progressivo'],
            'fileira-de-personagens',
          ),
          l(
            'eu toco no bloco da mãozinha.',
            'conjunto',
            'A gaveta amarela abre; a mão toca no Ao tocar.',
            [],
            'blocos prontos',
            'onde procurar',
            ['gaveta-quando', 'aparecer'],
            'gaveta-quando',
          ),
          l(
            'Ele já vem com a lâmpada.',
            'próximo',
            'O Ao tocar vai para a mesa, com a lâmpada dentro dele.',
            [],
            'blocos prontos',
            'encaixe',
            ['bloco-ao-tocar', 'mover'],
            'bloco-ao-tocar',
          ),
          l(
            'Ela encaixa embaixo da mãozinha.',
            'próximo',
            'A gaveta roxa abre, a mão toca no bloco da lâmpada acesa e ele encaixa.',
            [],
            'blocos prontos',
            'encaixe',
            ['bloco-acender', 'mover'],
            'bloco-ao-tocar',
          ),
          l(
            'O que precisa acontecer para a luz acender?',
            'conjunto',
            'Blocos montados e palco escuro. **Pausa de 3 s.** Nada acende.',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Alguém precisa tocar na lâmpada!',
            'próximo',
            'Só depois da pausa, a lâmpada do palco ganha um contorno. Ela continua apagada.',
            [],
            'gato',
            'confirmar a resposta',
            ['lampada', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'Os dois blocos novos somem; ficam os prontos, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha a mãozinha e, embaixo dela, a lâmpada acesa.',
            'conjunto',
            'A mão toca a gaveta amarela e o bloco da mãozinha, que vai para a mesa. Depois, toca a gaveta roxa e a lâmpada acesa, que encaixa embaixo.',
            [],
            'palco',
            'os blocos na ordem',
            ['bloco-ao-tocar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O palco continua escuro.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'na lâmpada do palco.',
            'próximo',
            'A mão toca a lâmpada do palco, e a luz acende.',
            [],
            'gato',
            'o toque que acende a luz',
            ['luz-do-palco', 'troca-de-estado'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'O gato espera a luz',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'fileira-de-personagens',
          'gaveta-quando',
          'gaveta-mover',
          'bloco-ao-acender',
          'bloco-pular',
          'bloco-ao-tocar',
          'bloco-acender',
          'mao-crianca',
          'palco-noite',
          'gato',
          'lampada',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] A luz acendeu! Só que o gato nem ligou. Vamos fazer ele acordar!

[confident, clear, unhurried voice] Agora quem vai fazer alguma coisa é o gato. Então, primeiro, eu toco no gato, embaixo do palco. Ele ficou marcado.

[confident, clear, unhurried voice] Na gaveta amarela tem um bloco com a lâmpada brilhando. É o Ao acender. Eu toco nele. E, da gaveta azul, eu ponho o Pular.

[thoughtful] A lâmpada espera o seu toque. O gato espera a luz.

[curious] E se a luz ficar apagada, o gato pula?

[pleased, lively voice] Não pula! Ele espera a luz acender.

[upbeat, encouraging voice] Agora é a sua vez! Toque no gato, embaixo do palco. Ponha o Ao acender e, embaixo dele, o Pular. Depois, toque na bandeira verde: fica escuro outra vez. Agora toque na lâmpada do palco. O gato pulou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Só que o gato nem ligou.',
            'próximo',
            'O palco claro, com a lâmpada acesa. O gato parado, com a mesma cara de antes.',
            [h('surpresa')],
            'gato e lâmpada',
            'abrir a questão',
            undefined,
            'palco',
          ),
          l(
            'eu toco no gato, embaixo do palco.',
            'detalhe',
            'A mão toca no gato da fileira; a moldura amarela passa da lâmpada para ele.',
            [],
            'palco',
            'escolher quem faz',
            ['moldura-da-fileira', 'mover'],
            'fileira-de-personagens',
          ),
          l(
            'É o Ao acender.',
            'conjunto',
            'A gaveta amarela abre; o bloco da lâmpada brilhando ganha um contorno.',
            [],
            'blocos',
            'reconhecer pela figura',
            ['bloco-ao-acender', 'contorno-progressivo'],
            'gaveta-quando',
          ),
          l(
            'eu ponho o Pular.',
            'próximo',
            'O Ao acender vai para a mesa, com o gato dentro. Depois, o Pular encaixa embaixo dele.',
            [],
            'os outros blocos',
            'encaixe',
            ['bloco-pular', 'mover'],
            'bloco-ao-acender',
          ),
          l(
            'O gato espera a luz.',
            'detalhe',
            'O grupo da lâmpada acende e apaga; depois, o grupo do gato.',
            [],
            'palco',
            'quem espera o quê',
            ['grupos-de-blocos', 'contar'],
            'mesa-de-montar',
          ),
          l(
            'E se a luz ficar apagada, o gato pula?',
            'próximo',
            'O palco volta ao escuro. O gato parado. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            ['luz-do-palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Não pula!',
            'próximo',
            'Só depois da pausa, o Ao acender ganha um contorno. O palco continua escuro e o gato, parado.',
            [],
            'gato',
            'confirmar a resposta',
            ['bloco-ao-acender', 'contorno-progressivo'],
            'mesa-de-montar',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O grupo do gato some da mesa e a lâmpada volta a ficar marcada na fileira, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Toque no gato, embaixo do palco.',
            'próximo',
            'A câmera aproxima da fileira embaixo do palco. A mão toca o gato, e a moldura amarela passa para ele.',
            [],
            'palco',
            'escolher quem vai pular',
            ['gato-na-fileira', 'contorno-progressivo'],
            'gato-na-fileira',
          ),
          l(
            'Ponha o Ao acender e, embaixo dele, o Pular.',
            'conjunto',
            'A mão toca a gaveta amarela e o Ao acender, que vai para a mesa com o gato. Depois, toca a gaveta azul e o Pular, que encaixa embaixo.',
            [],
            'palco',
            'os blocos na ordem',
            ['bloco-ao-acender', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Depois, toque na bandeira verde: fica escuro outra vez.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O palco fica escuro e o gato espera.',
            [],
            'mesa',
            'o jogo recomeça no escuro',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Agora toque na lâmpada do palco.',
            'próximo',
            'A mão toca a lâmpada do palco. A luz acende, e o gato pula.',
            [],
            'mesa',
            'a luz que faz o gato pular',
            ['luz-do-palco', 'troca-de-estado'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'No claro, do seu jeito',
        elenco: [HELENA, ZAPPY],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-jeito',
          'gaveta-mover',
          'bloco-ao-acender',
          'bloco-pular',
          'bloco-carinha',
          'mao-crianca',
          'palco-noite',
          'gato',
          'botao-enviar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] Eu também acendo, olha só! [short pause] Que luz bonita, Zappy!

[curious] Mostra com o corpo uma coisa que você faz quando o dia clareia!

[interested, animated voice] O gato também pode fazer mais uma coisa no claro. Pode ser uma carinha, ou outro pulo.

[confident, clear, unhurried voice] Primeiro, eu toco no bloco Ao acender. Assim, o bloco novo vai para o lugar certo. Depois, eu abro uma gaveta e escolho.

[curious] O que o seu gato vai fazer quando a luz chegar?

[upbeat, encouraging voice] Agora é a sua vez! Se quiser, toque no Ao acender e ponha mais uma coisa. Toque na bandeira verde e, depois, na lâmpada do palco. Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          l(
            'Eu também acendo, olha só!',
            'conjunto',
            'Fundo de noite. O Zappy chega voando, fala e acende a barriguinha.',
            [[ZAPPY, 'falando']],
            'Helena',
            'surpresa ligada ao assunto',
            ['luz-do-zappy', 'troca-de-estado'],
            'zappy',
          ),
          l(
            'Mostra com o corpo uma coisa que você faz quando o dia clareia!',
            'médio da professora',
            'O dia clareia atrás da Helena e para. **Pausa de 4 s.**',
            [h('escuta', 4)],
            'fundo',
            'ligar à vida dela',
          ),
          l(
            'O gato também pode fazer mais uma coisa no claro.',
            'conjunto',
            'O Estúdio, com os dois grupos de blocos. O grupo do gato ganha um contorno.',
            [h('apresentar'), [ZAPPY, 'pensando']],
            'palco',
            'situar',
            ['grupo-do-gato', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'eu toco no bloco Ao acender.',
            'próximo',
            'A mão toca no Ao acender; o espaço no fim do grupo pulsa.',
            [],
            'grupo da lâmpada',
            'destino antes da peça',
            ['bloco-ao-acender', 'contorno-progressivo'],
            'bloco-ao-acender',
          ),
          l(
            'eu abro uma gaveta e escolho.',
            'conjunto',
            'As gavetas azul e roxa abrem, uma de cada vez. A mão fica entre elas, sem escolher.',
            [],
            'blocos',
            'mostrar que há escolha',
            ['gavetas', 'aparecer'],
            'gavetas',
          ),
          l(
            'O que o seu gato vai fazer quando a luz chegar?',
            'conjunto',
            'Palco escuro e gato parado. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'escolher',
            undefined,
            'estudio',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'As gavetas fecham. A mesa tem os dois grupos, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Se quiser, toque no Ao acender',
            'próximo',
            'A mão toca o Ao acender, na mesa, e o bloco ganha um contorno.',
            [],
            'os outros blocos',
            'escolher o grupo certo',
            ['bloco-ao-acender', 'contorno-progressivo'],
            'bloco-ao-acender',
          ),
          l(
            'e ponha mais uma coisa.',
            'conjunto',
            'A mão toca a gaveta roxa e a Carinha, como exemplo. Ela encaixa no fim do grupo do gato.',
            [],
            'palco',
            'pôr a ideia no lugar',
            ['bloco-carinha', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O palco fica escuro.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'na lâmpada do palco.',
            'próximo',
            'A mão toca a lâmpada do palco. A luz acende, e o gato pula e muda de cara.',
            [],
            'mesa',
            'ver como ficou',
            ['luz-do-palco', 'troca-de-estado'],
            'palco',
          ),
          ...ENVIO,
        ],
        terminaEm: 'a janela de confirmação sobre o Estúdio, com o botão Enviar em destaque',
      },
    ],
  },
  {
    slug: 'pega-tres-estrelas',
    clipes: [
      {
        titulo: 'O combinado do jogo',
        elenco: [HELENA, DEBINHA, DEDE],
        cenario: 'quintal',
        objetos: [
          'estrela-de-papel',
          'caixa-com-tres-lugares',
          'palco-floresta',
          'gato',
          'estrela',
          'placar-de-estrelas',
          'bandeira-verde',
        ],
        fala: `[upbeat, welcoming voice] Oi! O Dedé e a Debinha inventaram uma brincadeira com estrelas de papel.

[interested, animated voice] Antes de começar, eles fizeram um combinado: encostou na estrela, guarda na caixa. Com três estrelas, tem festa!

[pleased, lively voice] Hoje quem começa sou eu! [short pause] Vai, Debinha! O Dedé espera a vez dele.

[engaging, energetic, conversational voice] Encostou… uma! Encostou… duas!

[curious] Mostra nos dedos quantas faltam para completar três!

[pleased, lively voice] Falta uma! Encostou… três! Festa!

[upbeat, encouraging voice] O jogo do gato tem o mesmo combinado. Toque na bandeira verde e conte as estrelas que ele ganha.`,
        linhas: [
          l(
            'uma brincadeira com estrelas de papel.',
            'conjunto',
            'Quintal com três estrelas de papel penduradas e uma caixa com três lugares marcados. O Dedé e a Debinha ao lado.',
            [h('apresentar')],
            'quintal',
            'situar',
          ),
          l(
            'encostou na estrela, guarda na caixa.',
            'próximo',
            'Um contorno passa pela estrela e, depois, pelos três lugares da caixa.',
            [h('apontar-d')],
            'crianças',
            'o combinado',
            ['estrela-e-caixa', 'contorno-progressivo'],
            'caixa-com-tres-lugares',
          ),
          l(
            'Hoje quem começa sou eu!',
            'conjunto',
            'A Debinha fala e dá um passo; o Dedé fica parado, esperando.',
            [
              [DEBINHA, 'falando'],
              [DEDE, 'repouso'],
            ],
            'estrelas',
            'a vez de cada um',
          ),
          l(
            'Encostou… uma!',
            'conjunto',
            'A Debinha encosta em uma estrela, e ela vai para o primeiro lugar da caixa. Depois, a segunda.',
            [[DEBINHA, 'apontar-d']],
            'a terceira estrela e Dedé',
            'contato e contagem',
            ['estrela-de-papel', 'contar'],
            'caixa-com-tres-lugares',
          ),
          l(
            'Mostra nos dedos quantas faltam para completar três!',
            'detalhe',
            'A caixa com duas estrelas e um lugar vazio pulsando. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'comparar com a quantidade combinada',
            ['lugar-vazio', 'lugar-vazio-pulsando'],
            'caixa-com-tres-lugares',
          ),
          l(
            'Encostou… três! Festa!',
            'conjunto',
            'A terceira estrela enche a caixa. A Debinha e o Dedé comemoram juntos.',
            [
              [DEBINHA, 'comemorar'],
              [DEDE, 'comemorar'],
            ],
            'caixa',
            'o fim combinado',
            ['estrela-de-papel', 'mover'],
            'caixa-com-tres-lugares',
          ),
          l(
            'O jogo do gato tem o mesmo combinado.',
            'próximo',
            'Corte para o palco: o gato, a estrela e os três lugares do placar, vazios.',
            [],
            'gato e estrela',
            'ligar a ideia ao jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa.',
            [],
            'gato',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'conte as estrelas que ele ganha.',
            'próximo',
            'O contorno passa para os três lugares do placar, ainda vazios. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'gato',
            'o que observar',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'gato e estrela parados e os três lugares do placar vazios',
      },
      {
        titulo: 'Encostou, ganhou',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-cena',
          'bloco-encostar',
          'bloco-estrela',
          'mao-crianca',
          'palco-floresta',
          'gato',
          'estrela',
          'placar-de-estrelas',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[interested, animated voice] Olha o seu jogo: o gato anda, encosta na estrela, e ela foge para a frente. Encostou de novo… e fugiu!

[curious] E os três lugares aqui de cima, encheram?

[thoughtful] Continuam vazios. O jogo ainda não sabe guardar as estrelas.

[interested, animated voice] É a mesma estrela. Cada vez que o gato encosta nela, você ganha mais uma lá em cima.

[confident, clear, unhurried voice] Este bloco já está pronto. É o Encostar: ele percebe quando o gato chega na estrela. Eu toco nele primeiro.

[confident, clear, unhurried voice] Agora, na gaveta verde, eu toco em Ganhar estrela. Ele encaixa no fim da fila do Encostar.

[curious] O que vai mudar lá em cima quando o gato encostar?

[pleased, lively voice] Vai entrar uma estrela de cada vez!

[upbeat, encouraging voice] Agora é a sua vez! Toque no Encostar e ponha a estrela. Depois, toque na bandeira verde e conte. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'o gato anda, encosta na estrela, e ela foge para a frente.',
            'próximo',
            'O palco: o gato anda e alcança a estrela; ela foge uma casa, e o gato dá um pulinho. Acontece de novo.',
            [h('apontar-d')],
            'placar',
            'observar o que já funciona',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'encheram?',
            'detalhe',
            'Os três lugares do placar, vazios. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'tudo',
            'perceber o que falta',
            undefined,
            'placar-de-estrelas',
          ),
          l(
            'você ganha mais uma lá em cima.',
            'detalhe',
            'A câmera aproxima dos três lugares do placar. Os três pulsam, um depois do outro, e continuam vazios.',
            [],
            'gato e estrela',
            'uma estrela, três encontros',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'placar-de-estrelas',
          ),
          l(
            'Este bloco já está pronto.',
            'conjunto',
            'O Estúdio. Entre os grupos prontos, só o do Encostar ganha um contorno; os outros ficam apagados.',
            [],
            'os outros grupos',
            'uma regra por vez',
            ['bloco-encostar', 'contorno-progressivo'],
            'mesa-de-montar',
          ),
          l(
            'Eu toco nele primeiro.',
            'próximo',
            'A mão toca no Encostar; o espaço no fim do grupo pulsa.',
            [],
            'os outros grupos',
            'destino antes da peça',
            ['bloco-encostar', 'contorno-progressivo'],
            'bloco-encostar',
          ),
          l(
            'Ele encaixa no fim da fila do Encostar.',
            'próximo',
            'A gaveta verde abre, a mão toca em Ganhar estrela e o bloco encaixa.',
            [],
            'os outros grupos',
            'encaixe',
            ['bloco-estrela', 'mover'],
            'bloco-encostar',
          ),
          l(
            'O que vai mudar lá em cima quando o gato encostar?',
            'conjunto',
            'Blocos prontos, gato no começo e placar vazio. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Vai entrar uma estrela de cada vez!',
            'detalhe',
            'Só depois da pausa, os três lugares do placar ganham um contorno, um por vez. Eles continuam vazios.',
            [],
            'blocos',
            'confirmar a resposta',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'placar-de-estrelas',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O bloco Ganhar estrela some da mesa, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-estrela', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Toque no Encostar e',
            'próximo',
            'A mão toca o Encostar, na mesa, e o bloco ganha um contorno.',
            [],
            'os outros blocos',
            'escolher o grupo certo',
            ['bloco-encostar', 'contorno-progressivo'],
            'bloco-encostar',
          ),
          l(
            'ponha a estrela.',
            'conjunto',
            'A mão toca a gaveta verde e o Ganhar estrela, que encaixa no fim do grupo do Encostar.',
            [],
            'palco',
            'o bloco no lugar',
            ['bloco-estrela', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Depois, toque na bandeira verde e conte.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato encosta três vezes, e os três lugares do placar enchem, um por vez.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'Um som para cada estrela',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-som',
          'bloco-encostar',
          'bloco-estrela',
          'bloco-som',
          'menu-de-sons',
          'mao-crianca',
          'palco-floresta',
          'gato',
          'estrela',
          'placar-de-estrelas',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] Uma, duas, três estrelas… e festa! O seu jogo tem um combinado e tem um final.

[curious] Agora fecha os olhos e escuta. [short pause] Quantas palmas eu bati?

[interested, animated voice] Foram três! O som também ajuda a contar.

[confident, clear, unhurried voice] Então, cada estrela vai ganhar um som. Eu toco no Encostar. Depois, na gaveta rosa, eu toco no Som.

[thoughtful] Ele ficou no mesmo grupo da estrela. Encostou, acontece tudo o que está ali.

[curious] Quantas vezes o som vai tocar no jogo inteiro?

[pleased, lively voice] Três! Um som para cada estrela.

[upbeat, encouraging voice] Agora é a sua vez! Toque no Encostar e ponha o Som. Depois, toque na bandeira verde. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Uma, duas, três estrelas… e festa!',
            'próximo',
            'O palco: os três lugares do placar enchem, um em cada número, e o gato comemora.',
            [h('comemorar')],
            'blocos',
            'retomar',
            ['placar-de-estrelas', 'contar'],
            'palco',
          ),
          l(
            'Agora fecha os olhos e escuta.',
            'médio da professora',
            'A Helena fecha os olhos e bate três palmas de verdade, com o mesmo intervalo. A imagem não mostra número. **Pausa de 3 s** para as palmas.',
            [h('palma'), h('escuta', 3)],
            'fundo',
            'ouvir',
          ),
          l(
            'Quantas palmas eu bati?',
            'médio da professora',
            'A Helena espera, com as mãos juntas. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'fundo',
            'contar de ouvido',
          ),
          l(
            'Foram três!',
            'médio da professora',
            'A Helena mostra três dedos.',
            [h('contar-dedos')],
            'fundo',
            'conferir',
          ),
          l(
            'Eu toco no Encostar.',
            'próximo',
            'O Estúdio. A mão toca no Encostar; o espaço no fim do grupo pulsa.',
            [],
            'os outros grupos',
            'destino antes da peça',
            ['bloco-encostar', 'contorno-progressivo'],
            'bloco-encostar',
          ),
          l(
            'eu toco no Som.',
            'próximo',
            'A gaveta rosa abre, a mão toca no Som e ele encaixa embaixo do Ganhar estrela.',
            [],
            'os outros grupos',
            'encaixe',
            ['bloco-som', 'mover'],
            'bloco-encostar',
          ),
          l(
            'acontece tudo o que está ali.',
            'detalhe',
            'Os blocos do grupo acendem de cima para baixo, um por vez.',
            [],
            'os outros grupos',
            'síntese',
            ['grupo-do-encostar', 'contar'],
            'bloco-encostar',
          ),
          l(
            'Quantas vezes o som vai tocar no jogo inteiro?',
            'conjunto',
            'Blocos prontos e placar vazio. Nenhum som. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Três!',
            'detalhe',
            'Só depois da pausa, os três lugares do placar ganham um contorno, um por vez. Nenhum som toca.',
            [],
            'blocos',
            'confirmar a resposta',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'placar-de-estrelas',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O Som some da mesa, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['bloco-som', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Toque no Encostar e',
            'próximo',
            'A mão toca o Encostar, na mesa, e o bloco ganha um contorno.',
            [],
            'os outros blocos',
            'escolher o grupo certo',
            ['bloco-encostar', 'contorno-progressivo'],
            'bloco-encostar',
          ),
          l(
            'ponha o Som.',
            'conjunto',
            'A mão toca a gaveta rosa e o Som, que encaixa embaixo do Ganhar estrela.',
            [],
            'palco',
            'o bloco no lugar',
            ['bloco-som', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Depois, toque na bandeira verde.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato encosta três vezes. Em cada uma, a palma toca e uma estrela entra no placar.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'O lugar do seu jogo',
        elenco: [HELENA, ZAPPY],
        cenario: ESTUDIO,
        objetos: [
          'fileira-de-cenarios',
          'mao-crianca',
          'palco-floresta',
          'palco-praia',
          'gato',
          'estrela',
          'placar-de-estrelas',
          'botao-enviar',
          'bandeira-verde',
        ],
        fala: `[engaging, energetic, conversational voice] O seu jogo já tem começo, combinado e festa. Agora ele vai ganhar um lugar escolhido por você.

[confident, clear, unhurried voice] Embaixo do palco ficam os lugares: a praia, a floresta, a noite e a lagoa. Eu toco em um, e o jogo muda de lugar.

[curious] Na praia, ainda precisa de três estrelas? [short pause] Ótima pergunta, Zappy!

[curious] O que você acha: o combinado mudou ou continua igual?

[pleased, lively voice] Continua igual! Só o lugar mudou.

[upbeat, encouraging voice] Agora é a sua vez! Escolha o lugar e toque na bandeira verde para ver.

[pleased, lively voice] Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar. E chame alguém para jogar: uma vez cada um!`,
        linhas: [
          l(
            'Agora ele vai ganhar um lugar escolhido por você.',
            'conjunto',
            'O Estúdio com o jogo na floresta. A Helena ao lado.',
            [h('apresentar')],
            'blocos',
            'convite',
            undefined,
            'estudio',
          ),
          l(
            'Embaixo do palco ficam os lugares:',
            'detalhe',
            'A fileira de cenários; cada um acende quando é falado.',
            [],
            'palco',
            'conhecer as opções',
            ['fileira-de-cenarios', 'contar'],
            'fileira-de-cenarios',
          ),
          l(
            'o jogo muda de lugar.',
            'próximo',
            'A mão toca na praia. O fundo do palco troca; o gato, a estrela e o placar continuam onde estavam.',
            [],
            'gato, estrela e placar',
            'mudar uma coisa só',
            ['fundo-do-palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Na praia, ainda precisa de três estrelas?',
            'conjunto',
            'O Zappy chega pelo lado da Helena, longe do placar, e pergunta.',
            [[ZAPPY, 'falando']],
            'palco',
            'a dúvida que a criança teria',
          ),
          l(
            'o combinado mudou ou continua igual?',
            'conjunto',
            'O jogo parado na praia, com o placar vazio. **Pausa de 3 s.**',
            [h('escuta', 3), [ZAPPY, 'pensando']],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Continua igual!',
            'próximo',
            'Só depois da pausa, os três lugares do placar ganham um contorno, com a praia no fundo.',
            [],
            'gato e estrela',
            'confirmar a resposta',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O palco volta à floresta, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['fundo-do-palco', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Escolha o lugar e',
            'próximo',
            'A mão passa pela fileira de cenários, embaixo do palco, e toca na praia, como exemplo. O fundo troca.',
            [],
            'blocos',
            'onde se escolhe o lugar',
            ['fileira-de-cenarios', 'contorno-progressivo'],
            'fileira-de-cenarios',
          ),
          l(
            'toque na bandeira verde para ver.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato encosta três vezes e o placar enche, igual a antes.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          ...ENVIO,
          l(
            'uma vez cada um!',
            'médio da professora',
            'A janela fecha. A Helena abre as mãos, para um lado e para o outro.',
            [h('apresentar')],
            'Estúdio',
            'jogar junto e esperar a vez',
          ),
        ],
        terminaEm: 'a Helena com as mãos abertas, ao lado do jogo na praia',
      },
    ],
  },
  {
    slug: 'meu-jogo-na-mesa-3d',
    clipes: [
      {
        titulo: 'Perto, longe e em cima',
        elenco: [HELENA],
        cenario: 'mesa-de-brinquedos',
        objetos: [
          'mesa',
          'ursinho',
          'bola',
          'copo',
          'livro',
          'palco-mesa-3d',
          'gato',
          'estrela',
          'bandeira-verde',
        ],
        fala: `[upbeat, welcoming voice] Oi! Olha a minha mesa: tem um ursinho, uma bola, um copo e um livro.

[interested, animated voice] O ursinho está em cima do livro. O copo está bem perto dele. E a bola está longe, lá na ponta.

[curious] Vou mudar uma coisa. Olha a bola andando… Agora ela está perto ou longe do ursinho?

[pleased, lively voice] Ficou perto! Eu mudei a bola de lugar, e o ursinho nem saiu dali.

[engaging, energetic, conversational voice] Hoje o seu jogo também vai ficar em cima de uma mesa. É o mesmo gato, a mesma estrela e os mesmos blocos.

[upbeat, encouraging voice] Toque na bandeira verde e, depois, toque no gato. Descubra se ele fica perto ou longe da estrela.`,
        linhas: [
          l(
            'Olha a minha mesa:',
            'conjunto',
            'Uma mesa vista um pouco de cima. O ursinho em cima do livro, o copo ao lado e a bola na outra ponta. A Helena atrás da mesa.',
            [h('apresentar')],
            'objetos',
            'situar',
          ),
          l(
            'O ursinho está em cima do livro.',
            'próximo',
            'O ursinho e o livro acendem juntos; depois o copo e, por fim, a bola.',
            [h('apontar-d')],
            'mesa',
            'posição com ponto de referência',
            ['objetos-da-mesa', 'contar'],
            'mesa',
          ),
          l(
            'Olha a bola andando…',
            'próximo',
            'A bola rola e para ao lado do ursinho. O lugar de onde ela saiu fica marcado.',
            [],
            'ursinho, copo e livro',
            'mudar uma coisa só',
            ['bola', 'mover'],
            'mesa',
          ),
          l(
            'perto ou longe do ursinho?',
            'próximo',
            'A mesa parada. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'comparar',
            undefined,
            'mesa',
          ),
          l(
            'o ursinho nem saiu dali.',
            'próximo',
            'Um contorno passa pelo ursinho, no mesmo lugar.',
            [h('apontar-d')],
            'mesa',
            'síntese',
            ['ursinho', 'contorno-progressivo'],
            'mesa',
          ),
          l(
            'É o mesmo gato, a mesma estrela e os mesmos blocos.',
            'próximo',
            'Corte para o palco da mesa 3D, com a câmera do jogo: o gato e a estrela nas casas.',
            [],
            'gato e estrela',
            'reconhecer no palco novo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa.',
            [],
            'gato',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'toque no gato.',
            'próximo',
            'O contorno sai da bandeira e passa para o gato, na mesa 3D.',
            [],
            'bandeira',
            'o segundo toque',
            ['gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Descubra se ele fica perto ou longe da estrela.',
            'próximo',
            'O gato continua parado. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'palco',
            'prever',
            undefined,
            'palco',
          ),
        ],
        terminaEm: 'gato e estrela parados na mesa 3D e bandeira verde pulsando',
      },
      {
        titulo: 'O gato chega à estrela',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-quando',
          'gaveta-mover',
          'bloco-comecar',
          'bloco-andar',
          'bloco-encostar-pronto',
          'mao-crianca',
          'palco-mesa-3d',
          'gato',
          'estrela',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[interested, animated voice] Este pedaço do jogo já está pronto: encostou na estrela, ganhou. Só que o gato está parado lá longe!

[thoughtful] Você já sabe fazer ele andar. Qual bloco vem primeiro?

[confident, clear, unhurried voice] É o Começar, da gaveta amarela, o da bandeira. Eu toco nele, e ele vai para a mesa de montar. Embaixo dele vai o Andar, da gaveta azul.

[curious] Comece no gato. Conte cada casa em que ele vai pisar, até a da estrela. De quantos Andar ele precisa?

[reassuring, encouraging voice] Dois! Uma casa e, depois, a da estrela. Se ele parar antes, tudo bem: é só pôr mais um Andar.

[upbeat, encouraging voice] Agora é a sua vez! Ponha o Começar e leve o gato até a estrela. Toque na bandeira verde para ver. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'Este pedaço do jogo já está pronto:',
            'conjunto',
            'O Estúdio com o palco da mesa 3D. O grupo do Encostar ganha um contorno.',
            [h('apontar-d')],
            'palco',
            'mostrar o que já veio pronto',
            ['bloco-encostar-pronto', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Qual bloco vem primeiro?',
            'médio da professora',
            'A Helena olha para a câmera, com o Estúdio ao fundo. **Pausa de 2 s.**',
            [h('escuta', 2)],
            'Estúdio',
            'puxar da memória',
          ),
          l(
            'ele vai para a mesa de montar.',
            'conjunto',
            'A gaveta amarela abre, a mão toca no Começar e ele vai para o espaço livre, ao lado do grupo pronto.',
            [],
            'grupo pronto',
            'encaixe',
            ['bloco-comecar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Embaixo dele vai o Andar,',
            'próximo',
            'A gaveta azul abre, a mão toca no Andar e ele encaixa embaixo do Começar. Só um.',
            [],
            'grupo pronto',
            'encaixe',
            ['bloco-andar', 'mover'],
            'bloco-comecar',
          ),
          l(
            'Conte cada casa em que ele vai pisar,',
            'próximo',
            'O palco 3D. A casa vazia acende e, depois, a casa da estrela. O gato não anda.',
            [],
            'gato',
            'contar passos, não o espaço entre eles',
            ['casas-da-mesa', 'contar'],
            'palco',
          ),
          l(
            'De quantos Andar ele precisa?',
            'próximo',
            'O palco 3D: a casa vazia e a casa da estrela ficam visíveis, sem número. **Pausa de 4 s.**',
            [h('escuta', 4)],
            'tudo',
            'contar',
            undefined,
            'palco',
          ),
          l(
            'Dois!',
            'próximo',
            'Só depois da pausa, a casa vazia e a casa da estrela ganham um contorno, uma por vez. O gato não anda.',
            [],
            'gato',
            'confirmar a resposta',
            ['casas-da-mesa', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'é só pôr mais um Andar.',
            'conjunto',
            'A gaveta azul abre e o Andar ganha um contorno.',
            [h('apresentar')],
            'palco',
            'dar segurança para tentar',
            ['gavetas', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O Começar e o Andar somem da mesa; fica o grupo pronto, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha o Começar e',
            'conjunto',
            'A mão toca a gaveta amarela e o Começar, que vai para a mesa.',
            [],
            'palco',
            'o primeiro bloco',
            ['bloco-comecar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'leve o gato até a estrela.',
            'conjunto',
            'A mão toca a gaveta azul e o Andar, que encaixa embaixo do Começar. Toca o Andar mais uma vez, e o segundo encaixa embaixo do primeiro.',
            [],
            'palco',
            'os passos que faltam',
            ['bloco-andar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde para ver.',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato anda duas casas na mesa 3D e encosta na estrela. O sino toca.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'O pulo na mesa',
        elenco: [HELENA, ZAPPY],
        cenario: ESTUDIO,
        objetos: [
          'gaveta-quando',
          'gaveta-mover',
          'bloco-ao-tocar',
          'bloco-pular',
          'mao-crianca',
          'palco-mesa-3d',
          'gato',
          'botao-verificar',
          'bandeira-verde',
        ],
        fala: `[pleased, lively voice] O gato chegou na estrela! Agora ele vai responder ao seu toque.

[curious] Na mesa, ele também sabe pular? [short pause] Vamos descobrir, Zappy!

[confident, clear, unhurried voice] Na gaveta amarela, o bloco da mãozinha: Ao tocar. E, embaixo dele, o Pular, da gaveta azul. São os mesmos blocos de antes.

[curious] Quando o gato pula, ele sai de cima da mesa. Aponta para onde ele vai!

[pleased, lively voice] Para cima! Depois, ele volta para a mesa.

[upbeat, encouraging voice] Agora é a sua vez! Ponha a mãozinha e, embaixo dela, o Pular. Toque na bandeira verde e, depois, no gato. Funcionou? Toque em Verificar projeto.`,
        linhas: [
          l(
            'O gato chegou na estrela!',
            'próximo',
            'O palco 3D: o gato na casa da estrela, e uma estrela acesa no placar.',
            [h('comemorar')],
            'mesa',
            'retomar',
            undefined,
            'palco',
          ),
          l(
            'Na mesa, ele também sabe pular?',
            'conjunto',
            'O Zappy chega ao lado da Helena, longe do palco, e pergunta.',
            [[ZAPPY, 'falando']],
            'palco',
            'a pergunta que a criança faria',
          ),
          l(
            'o bloco da mãozinha: Ao tocar.',
            'conjunto',
            'A gaveta amarela abre, a mão toca no Ao tocar e ele vai para a mesa de montar.',
            [],
            'os outros grupos',
            'encaixe',
            ['bloco-ao-tocar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'embaixo dele, o Pular, da gaveta azul.',
            'próximo',
            'A gaveta azul abre, a mão toca no Pular e ele encaixa.',
            [],
            'os outros grupos',
            'encaixe',
            ['bloco-pular', 'mover'],
            'bloco-ao-tocar',
          ),
          l(
            'Aponta para onde ele vai!',
            'próximo',
            'O gato parado na mesa 3D. Nenhuma seta. **Pausa de 3 s.**',
            [h('escuta', 3), [ZAPPY, 'pensando']],
            'tudo',
            'posição no espaço',
            undefined,
            'palco',
          ),
          l(
            'Para cima!',
            'próximo',
            'Só depois da pausa, uma setinha para cima aparece ao lado do gato. Ele continua parado.',
            [],
            'estrela',
            'confirmar a resposta',
            ['trajeto', 'aparecer'],
            'palco',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'O grupo do Ao tocar some da mesa de montar, como no jogo da criança. A Helena volta.',
            [h('apresentar')],
            'palco',
            'passar a vez',
            ['mesa-de-montar', 'troca-de-estado'],
            'estudio',
          ),
          l(
            'Ponha a mãozinha e, embaixo dela, o Pular.',
            'conjunto',
            'A mão toca a gaveta amarela e o Ao tocar, que vai para a mesa de montar. Depois, toca a gaveta azul e o Pular, que encaixa embaixo.',
            [],
            'palco',
            'os blocos na ordem',
            ['bloco-ao-tocar', 'mover'],
            'mesa-de-montar',
          ),
          l(
            'Toque na bandeira verde e, depois,',
            'conjunto',
            'A mão toca a bandeira verde, em cima do jogo. O gato anda até a estrela e para.',
            [],
            'mesa',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'no gato. Funcionou?',
            'próximo',
            'A mão toca o gato na mesa 3D, e ele pula.',
            [],
            'mesa de montar',
            'o toque que faz o gato pular',
            ['gato', 'mover'],
            'palco',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a faixa Objetivos do projeto, embaixo do editor, com Verificar projeto em destaque à direita',
      },
      {
        titulo: 'O jogo é seu',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'grupo-comecar',
          'grupo-encostar',
          'grupo-ao-tocar',
          'gavetas',
          'palco-mesa-3d',
          'gato',
          'estrela',
          'botao-enviar',
        ],
        fala: `[pleased, lively voice] Olha tudo o que o seu jogo já faz! Quando começa, o gato anda. Quando encosta, ele ganha a estrela. Quando você toca, ele pula.

[engaging, energetic, conversational voice] Você fez o gato andar até a estrela e pular com o seu toque! Agora, quem decide o resto é você!

[interested, animated voice] Dá para trocar o som, pôr uma carinha ou fazer o gato pular de novo.

[curious] Conta para quem está perto de você o que você quer mudar no seu jogo!

[reassuring, encouraging voice] Mude uma coisa de cada vez e veja como ficou. Se gostou, deixa assim. Se não gostou, muda de novo!

[upbeat, encouraging voice] Agora é a sua vez! Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.

[pleased, lively voice] E sabe de uma coisa? Este jogo quem fez foi você!`,
        linhas: [
          l(
            'Quando começa, o gato anda.',
            'conjunto',
            'O Estúdio com os três grupos. Cada grupo acende na sua frase, e o palco mostra o que ele faz.',
            [h('apontar-d')],
            'os outros grupos',
            'reconhecer o que já sabe',
            ['grupos-de-blocos', 'contar'],
            'estudio',
          ),
          l(
            'Você fez o gato andar até a estrela e pular com o seu toque!',
            'médio da professora',
            'A Helena perto da câmera, com o Estúdio ao fundo.',
            [h('comemorar')],
            'Estúdio',
            'reconhecer a autoria',
          ),
          l(
            'Dá para trocar o som, pôr uma carinha ou fazer o gato pular de novo.',
            'conjunto',
            'As gavetas rosa, roxa e laranja pulsam, uma em cada ideia. Nada é escolhido.',
            [],
            'mesa e palco',
            'abrir possibilidades',
            ['gavetas', 'contar'],
            'gavetas',
          ),
          l(
            'Conta para quem está perto de você o que você quer mudar no seu jogo!',
            'médio da professora',
            'A Helena põe a mão na orelha e escuta. **Pausa de 5 s.**',
            [h('escuta', 5)],
            'Estúdio',
            'dizer a própria ideia',
          ),
          l(
            'Mude uma coisa de cada vez e veja como ficou.',
            'conjunto',
            'A bandeira verde pulsa ao lado dos blocos.',
            [h('apresentar')],
            'blocos',
            'como experimentar',
            ['bandeira-verde', 'contorno-progressivo'],
            'estudio',
          ),
          l(
            'Agora é a sua vez!',
            'conjunto',
            'A Helena ao lado do Estúdio, com os três grupos da criança na mesa.',
            [h('apresentar')],
            'blocos',
            'passar a vez',
            ['grupos-de-blocos', 'contorno-progressivo'],
            'estudio',
          ),
          ...ENVIO,
          l(
            'Este jogo quem fez foi você!',
            'conjunto',
            'A janela fecha. O palco da mesa 3D fica grande ao lado da Helena, que comemora.',
            [h('comemorar')],
            'blocos',
            'fechar o percurso',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
        ],
        terminaEm: 'o jogo da mesa 3D ao lado da Helena, sorrindo para a câmera',
      },
    ],
  },
]

const dois = (n: number) => String(n).padStart(2, '0')

export const CLIPES: readonly ClipeDaAula[] = AULAS.flatMap(({ slug, clipes }, i) =>
  clipes.map((clipe, j) => ({
    id: `${CURSO_DOS_VIDEOS}-a${dois(i + 1)}-p${dois(j + 1)}`,
    aula: i + 1,
    parte: j + 1,
    slug,
    ...clipe,
  })),
)

export function clipesDoCurso(slug: string): ClipeDaAula[] {
  const clipes = CLIPES.filter((clipe) => clipe.slug === slug)
  if (!clipes.length) throw new Error(slug)
  return clipes
}

/** A fala sem as direções de voz, como a criança ouve. */
export function falaLimpa(fala: string): string {
  return fala
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Uma estimativa pela fala (2,5 palavras por segundo), com as pausas e a folga das pontas. */
export function duracaoEstimada(clipe: ClipeDaAula): number {
  const palavras = falaLimpa(clipe.fala).split(' ').length
  const pausas = clipe.linhas
    .flatMap((linha) => linha.poses)
    .reduce((s, [, , p]) => s + (p ?? 0), 0)
  return Math.round(palavras / 2.5 + pausas + 3)
}
