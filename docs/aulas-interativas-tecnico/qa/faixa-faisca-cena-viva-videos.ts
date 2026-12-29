/**
 * Os vídeos em flat 2D dos sete cursos da Cena Viva na Faísca (revisão de 23/12/2026): a fala e o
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

/** `junto`: na pausa, os personagens fazem o movimento com a criança. Sem ele, a criança descobre e eles esperam. */
type Pose = [quem: string, pose: string, pausaS?: number, junto?: true]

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
/** A pausa de brincar junto: a fala para, e a Helena e o convidado fazem o gesto com a criança. */
const junto = (pausaS: number): Pose => [HELENA, 'escuta', pausaS, true]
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
const etapa = (
  ancora: string,
  alvo: string,
  imagem: string,
  acao: 'movimento' | 'escuta' | 'mostrar' = 'mostrar',
) =>
  l(
    ancora,
    acao === 'movimento' ? 'próximo' : acao === 'escuta' ? 'conjunto' : 'detalhe',
    imagem,
    acao === 'escuta' ? [h('escuta', 3)] : [],
    'Estúdio',
    acao === 'escuta' ? 'dar tempo de pensar' : 'ligar a fala ao gesto no Estúdio',
    acao === 'escuta' ? undefined : [alvo, acao === 'movimento' ? 'mover' : 'contorno-progressivo'],
    alvo,
  )

/** A aula que continua um jogo abre com a professora sozinha; o Estúdio só entra depois do "Oi!". */
const OI = l(
  'Oi!',
  'médio da professora',
  'A Helena sozinha, no centro, desde o primeiro quadro. Ela acena. A mesa e o palco só entram na fala seguinte.',
  [h('aceno')],
  'parede',
  'cumprimentar a criança antes de retomar o jogo',
  undefined,
  HELENA,
)

const VERIFICAR = verificar('Toque em Verificar projeto.')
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
            'A Helena mostra o passinho com os dedos e depois pula: os pés saem do chão. Na **pausa de 4 s na fala**, ela faz de novo, rindo, com a criança: o passinho e, depois, o pulo.',
            [h('maos-ao-alto'), junto(4)],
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
            'A Helena bate palma duas vezes, no ritmo da fala. Na **pausa de 3 s na fala**, ela bate as duas de novo, devagar, com o som e os números 1 e 2: a criança bate com ela.',
            [h('palma'), junto(3)],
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
            'A Helena se aproxima da câmera e espera com cara de curiosa: uma sobrancelha sobe. **Pausa de 4 s.** Ela só mostra a dela depois.',
            [h('escuta', 4)],
            'fundo',
            'reconhecer o que sente',
          ),
          l(
            'Eu faço assim: surpresa!',
            'médio da professora',
            'Cara de surpresa: sobrancelhas no alto, olhos grandes e boca redonda.',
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
            'O bloco da Carinha já está na mesa, com o menu aberto, e a Helena aparece de perto, ao lado. Cada carinha ganha um contorno quando é falada, e a Helena faz a mesma cara. Nenhuma fica escolhida.',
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
            'A Helena, ao lado do chão de quadrados, aponta para a Debinha: ela mostra onde a Debinha está e como se aponta. Corte para perto da Debinha. Na **pausa de 3 s**, ela faz “e agora?” com as duas mãos, com cara de curiosa, e espera a criança. Ninguém aponta nem olha para o caminho.',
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
            'Acompanhar o gato andando duas casas para a direita e uma para cima. O contorno marca a chegada à estrela.',
            [h('escuta')],
            'estrela',
            'o que observar',
            ['gato', 'mover'],
            'palco',
          ),
        ],
        terminaEm: 'gato e estrela parados na floresta e bandeira verde pulsando',
      },
      {
        titulo: 'Duas casas para a direita',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'bandeira-da-mesa',
          'gaveta-mover',
          'bloco-andar',
          'gato',
          'numero',
          'estrela',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Agora vamos montar o caminho do gato! O gato e a estrela já estão no palco. A mesa está vazia.

[confident, clear, unhurried voice] Toque na bandeirinha clarinha da mesa. Apareceu o Começar, com o gato. Ele vai obedecer quando a gente tocar na bandeira verde.

[interested, animated voice] Abra a gaveta azul e toque em Andar. A seta aponta pra direita, pro lado da estrela. O número um é uma casa.

[engaging, energetic, conversational voice] Vou tocar na bandeira verde. Olha o gato! Andou uma casa. Ainda falta uma pra ficar bem embaixo da estrela.

[thoughtful] Em vez de pegar outro bloco, toque no um e escolha o dois.

[pleased, lively voice] Bandeira verde de novo! Ele volta pro começo e anda... uma, duas casas!

[curious] Aponta onde o gato parou. O que tem bem em cima dele?

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeirinha da mesa. Na gaveta azul, pegue o Andar. Mude o um pra dois. Toque na bandeira verde. Toque em Verificar projeto.`,
        linhas: [
          etapa('Agora vamos', 'palco', 'Gato e estrela no palco, sem código na mesa.'),
          etapa(
            'Toque na bandeirinha clarinha',
            'bandeira-da-mesa',
            'Tocar a bandeira tracejada e ver Começar com o gato.',
          ),
          etapa('Abra a gaveta azul', 'gaveta-mover', 'Mover e o encaixe de Andar sob Começar.'),
          etapa(
            'A seta aponta',
            'bloco-andar',
            'Ligar a seta para a direita ao trajeto de uma casa no palco.',
          ),
          etapa(
            'Vou tocar',
            'gato',
            'Bandeira e uma casa para a direita. Mostrar o espaço que falta.',
            'movimento',
          ),
          etapa('Em vez de pegar', 'numero', 'Abrir a lista no 1 e tocar o 2. Um único Andar.'),
          etapa(
            'Bandeira verde de novo',
            'gato',
            'Reinício e duas casas no palco, com a contagem.',
            'movimento',
          ),
          etapa(
            'Aponta onde o gato parou.',
            'gato',
            'A mão aponta para o gato, para mostrar o gesto, e sai antes da pergunta.',
          ),
          etapa(
            'O que tem bem em cima dele?',
            'estrela',
            'Manter o gato embaixo da estrela.',
            'escuta',
          ),
          etapa('Agora é a sua vez!', 'mesa', 'Voltar à mesa vazia.'),
          etapa('Toque na bandeirinha da mesa.', 'bandeira-da-mesa', 'Indicar a bandeira na mesa.'),
          etapa('Na gaveta azul, pegue', 'gaveta-mover', 'Mostrar Andar na gaveta azul.'),
          etapa('Mude o um pra dois.', 'numero', 'Abrir o menu e selecionar dois.'),
          etapa('Toque na bandeira verde.', 'bandeira-verde', 'Testar e acompanhar no palco.'),
          VERIFICAR,
        ],
        terminaEm: 'Testar as duas casas e verificar.',
      },
      {
        titulo: 'Uma casa para cima',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'bloco-andar',
          'gato',
          'estrela',
          'gaveta-mover',
          'seta',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Vamos buscar a estrela! Veja o caminho que você já montou. Um Andar com o dois.

[interested, animated voice] Na bandeira verde, o gato anda duas casas pra direita. Uma, duas. A estrela está uma casa acima dele.

[confident, clear, unhurried voice] Agora vamos mudar de direção. Abra a gaveta azul e toque em Andar mais uma vez. Ele entra embaixo do primeiro.

[thoughtful] Cuidado pra mudar só o de baixo. Toque na seta dele. Escolha a seta que aponta pra cima. Deixe o um. É só uma casa!

[engaging, energetic, conversational voice] Vamos testar na bandeira verde. Olha no palco! Pra direita... um, dois. Pra cima... um!

[pleased, lively voice] Chegou! Repara que o gato parou na estrela, bem quietinho.

[curious] Qual das duas setas fez o gato subir?

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta azul, pegue mais um Andar. No bloco de baixo, toque na seta. Escolha pra cima. Toque na bandeira verde. Toque em Verificar projeto.`,
        linhas: [
          etapa('Vamos buscar', 'bloco-andar', 'Retomar o Andar com o dois.'),
          etapa(
            'Na bandeira verde,',
            'gato',
            'Mostrar a largada e as duas casas no palco.',
            'movimento',
          ),
          etapa('A estrela está', 'estrela', 'Sinalizar uma casa para cima no palco.'),
          etapa('Agora vamos mudar', 'gaveta-mover', 'Abrir Mover e encaixar outro Andar.'),
          etapa('Cuidado pra mudar', 'bloco-andar', 'Destacar apenas o bloco de baixo.'),
          etapa(
            'Toque na seta dele.',
            'seta',
            'Abrir o menu de direções e selecionar a seta de cima com uma casa.',
          ),
          etapa(
            'Vamos testar',
            'gato',
            'Bandeira e caminho inteiro, duas para a direita e uma para cima.',
            'movimento',
          ),
          etapa('Chegou!', 'estrela', 'Mostrar a chegada silenciosa.'),
          etapa(
            'Qual das duas setas fez o gato subir?',
            'mesa',
            'Mostrar os dois blocos sem destacar a resposta.',
            'escuta',
          ),
          etapa('Agora é a sua vez!', 'mesa', 'Retomar o primeiro Andar.'),
          etapa('Na gaveta azul, pegue', 'gaveta-mover', 'Abrir Mover e indicar Andar.'),
          etapa('No bloco de baixo, toque na seta.', 'seta', 'Abrir a direção no segundo Andar.'),
          etapa('Escolha pra cima.', 'seta', 'Indicar a seta superior.'),
          etapa('Toque na bandeira verde.', 'bandeira-verde', 'Mostrar o teste no palco.'),
          VERIFICAR,
        ],
        terminaEm: 'Chegar à estrela e verificar.',
      },
      {
        titulo: 'O som da estrela',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'mesa',
          'gato',
          'bloco-comecar',
          'gaveta-quando',
          'bloco-encostar',
          'gaveta-som',
          'estrela',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Oi! Hoje vamos fazer uma festa quando o gato chegar à estrela!

[interested, animated voice] Vamos lembrar do caminho que você montou. Vou tocar na bandeira verde. Duas casas pra direita, uma pra cima. Chegou... e ficou tudo em silêncio.

[thoughtful] O Começar manda o gato andar. Mas eu quero ouvir uma palma só quando ele encostar na estrela.

[confident, clear, unhurried voice] Abra a gaveta amarela. Toque em Encostar, o bloco com o gato e a estrela.

[interested, animated voice] Olha onde ele ficou! Separado do Começar. É aqui embaixo que vai a surpresa da chegada.

[engaging, energetic, conversational voice] Abra a gaveta rosa e toque em Som. Ele entra embaixo do Encostar. Já vem com a palma!

[pleased, lively voice] Vamos testar na bandeira verde. Olha o gato e escuta bem. [short pause] Aí!

[curious] Quando você ouviu a palma?

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta amarela, pegue o Encostar. Na rosa, pegue o Som. Toque na bandeira verde. Toque em Verificar projeto.`,
        linhas: [
          l(
            'Oi! Hoje',
            'médio da professora',
            'Mostrar a Helena sozinha no centro desde o primeiro quadro. Depois do aceno, abrir o plano para mostrar o Estúdio ao lado dela.',
            [h('aceno')],
            'parede',
            'cumprimentar a criança antes de retomar o caminho',
            undefined,
            HELENA,
          ),
          etapa('Vamos lembrar', 'mesa', 'Retomar os dois Andar da aula anterior.'),
          etapa(
            'Vou tocar na bandeira verde.',
            'gato',
            'Percorrer as três casas e esperar em silêncio.',
            'movimento',
          ),
          etapa(
            'O Começar manda',
            'bloco-comecar',
            'Mostrar o grupo de movimento separado do espaço para a reação.',
          ),
          etapa(
            'Abra a gaveta amarela.',
            'gaveta-quando',
            'Tocar Quando e Encostar com gato e estrela.',
          ),
          etapa(
            'Olha onde ele ficou!',
            'bloco-encostar',
            'Mostrar a separação dos grupos e o destino do Som.',
          ),
          etapa('Abra a gaveta rosa', 'gaveta-som', 'Tocar em Som e mostrar o encaixe e a palma.'),
          etapa(
            'Vamos testar',
            'gato',
            'Percorrer o caminho completo no palco. Palma no contato.',
            'movimento',
          ),
          etapa('Quando você ouviu a palma?', 'estrela', 'Pausa na chegada.', 'escuta'),
          etapa('Agora é a sua vez!', 'mesa', 'Retomar o caminho.'),
          etapa('Na gaveta amarela, pegue', 'gaveta-quando', 'Mostrar Encostar.'),
          etapa('Na rosa, pegue', 'gaveta-som', 'Mostrar Som no grupo de chegada.'),
          etapa('Toque na bandeira verde.', 'bandeira-verde', 'Testar no palco.'),
          VERIFICAR,
        ],
        terminaEm: 'Ouvir a palma na chegada e verificar.',
      },
      {
        titulo: 'O sorriso do gato',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'mesa',
          'bloco-som',
          'gaveta-jeito',
          'gato',
          'estrela',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-enviar',
          'janela-do-envio',
        ],
        fala: `[upbeat, welcoming voice] Já fizemos o gato bater palma quando encontra a estrela. Agora ele também vai sorrir!

[thoughtful] Olha os dois grupos. Aqui está o caminho. E aqui, o que acontece na chegada.

[confident, clear, unhurried voice] Toque no bloco Som, embaixo do Encostar. Assim a próxima peça vai entrar logo depois do Som.

[interested, animated voice] Abra a gaveta roxa e toque em Carinha. Olha o sorriso que veio no bloco!

[engaging, energetic, conversational voice] Vamos testar na bandeira verde. Fica de olho no rostinho do gato. [short pause] Lá vai ele!

[pleased, lively voice] Chegou! Ouvi a palma e vi o sorriso!

[curious] Se a gente quiser trocar o sorriso, em qual bloco mexe?

[upbeat, encouraging voice] Agora é a sua vez! Toque no Som. Na gaveta roxa, pegue a Carinha. Toque na bandeira verde. Quando estiver do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          etapa('Já fizemos', 'palco', 'Retomar o palco e os dois grupos.'),
          etapa('Olha os dois grupos.', 'mesa', 'Comparar o grupo do caminho com o da chegada.'),
          etapa('Toque no bloco Som', 'bloco-som', 'Selecionar o Som no grupo Encostar.'),
          etapa(
            'Abra a gaveta roxa',
            'gaveta-jeito',
            'Tocar Carinha em Jeito. Mostrar o sorriso embaixo de Som.',
          ),
          etapa(
            'Vamos testar',
            'gato',
            'Mostrar as três casas, a palma e o sorriso no contato.',
            'movimento',
          ),
          etapa('Chegou!', 'estrela', 'Manter o sorriso no palco.'),
          etapa(
            'Se a gente quiser trocar o sorriso, em qual bloco mexe?',
            'mesa',
            'Pausa com o grupo da chegada em quadro.',
            'escuta',
          ),
          etapa('Agora é a sua vez!', 'mesa', 'Retomar o grupo antes de Carinha.'),
          etapa('Toque no Som.', 'bloco-som', 'Selecionar Som.'),
          etapa('Na gaveta roxa, pegue', 'gaveta-jeito', 'Mostrar Carinha e o encaixe.'),
          etapa('Toque na bandeira verde.', 'bandeira-verde', 'Testar no palco antes de enviar.'),
          ...ENVIO,
        ],
        terminaEm: 'Testar a carinha e enviar o jogo.',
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
            'O Dedé e a Helena levantam e abaixam os braços três vezes, no ritmo, com os números 1, 2 e 3 na tela e um sorriso grande. **Pausa de 5 s na fala**: a criança dança com eles. No “ufa!”, o Dedé faz cara de cansado e volta a rir.',
            [junto(5)],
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
            'Depois do toque, a câmera acompanha os três pulos do sapo na lagoa. Cada pouso tem som. A criança conta.',
            [h('escuta')],
            'lagoa',
            'o que observar',
            ['sapo', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'sapo de volta à margem após o terceiro pulo',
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
            'A câmera mostra os dois pulos de perto. A Helena volta ao lado do Estúdio, com a mesa ainda vazia.',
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
            'Só depois da pausa, a mão toca na bandeira verde. A câmera mostra o sapo dando dois pulos, com os números 1 e 2 ao lado.',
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
            'A mão toca na bandeira e a câmera mostra os dois pulos de perto antes de voltar à Helena.',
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
          { ...OI, ancora: 'Oi! Lembra' },
          l(
            'do sapo que dança?',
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
            'A mão toca na bandeira verde. A câmera aproxima o sapo. Uma nota musical aparece e o sino toca a cada pouso. São três pulos e três sons.',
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

[upbeat, encouraging voice] No jogo também tem uma lâmpada. Primeiro, vamos brincar com o jogo pronto. Toque na bandeira verde, e fica tudo escuro. Depois, toque na lâmpada e olhe o gato! A luz acende e ele pula! Agora é a sua vez de testar.`,
        linhas: [
          OI,
          l(
            'Este é o quarto da Debinha.',
            'conjunto',
            'Quarto escuro em tons de azul. À esquerda, a Debinha procura o chinelo com expressão preocupada.',
            [h('apresentar'), [DEBINHA, 'repouso']],
            'quarto',
            'situar',
          ),
          l(
            'Cadê o meu chinelo neste escuro?',
            'próximo',
            'A Debinha pergunta e olha para o chão. A boca acompanha a fala e volta à expressão preocupada.',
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
            'A Debinha fica curiosa. A Helena abre os braços enquanto a criança procura. O chinelo continua sem destaque. **Pausa de 4 s.**',
            [h('escuta', 4)],
            'tudo',
            'procurar',
          ),
          l(
            'Do lado da cama!',
            'próximo',
            'O contorno aparece ao redor do chinelo. No plano aberto, a Debinha sorri e pula.',
            [[DEBINHA, 'comemorar']],
            'quarto',
            'confirmar',
            ['chinelo', 'contorno-progressivo'],
            'chinelo',
          ),
          l(
            'apagada ou acesa.',
            'conjunto',
            'O mesmo quarto escurece em “apagada” e se ilumina em “acesa”.',
            [],
            'móveis',
            'síntese dos dois estados',
            ['luz-do-quarto', 'troca-de-estado'],
            'lampada-do-teto',
          ),
          l(
            'No jogo também tem uma lâmpada.',
            'próximo',
            'Corte para o palco claro: a lâmpada acesa em cima e o gato embaixo.',
            [],
            'gato',
            'ligar a ideia ao jogo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'Toque na bandeira verde, e fica tudo escuro.',
            'próximo',
            'A bandeira verde, em cima do jogo, ganha um contorno e pulsa. O palco escurece.',
            [],
            'palco',
            'como o jogo começa',
            ['bandeira-verde', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'toque na lâmpada e olhe o gato!',
            'próximo',
            'A mão toca na lâmpada. O palco clareia e o gato pula. Mostrar a chegada ao chão antes de passar a vez.',
            [],
            'palco',
            'o segundo toque',
            ['lampada', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'luz acesa e gato de volta ao chão',
      },
      {
        titulo: 'Começa no escuro',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'bandeira-da-mesa',
          'gaveta-jeito',
          'bloco-apagar',
          'menu-da-luz',
          'mesa',
          'lampada',
          'gato',
          'bandeira-verde',
          'mao-crianca',
          'palco-noite',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Vamos montar o jogo da lâmpada! A lâmpada e o gato já estão no palco. A mesa está vazia, e está tudo claro.

[confident, clear, unhurried voice] Toque na bandeirinha clarinha da mesa. Apareceu o Começar, com a lâmpada. O que fica embaixo dele acontece quando o jogo começa.

[interested, animated voice] Abra a gaveta roxa e toque em Acender. Ele entra embaixo do Começar.

[thoughtful] Olha o desenho dele: uma lâmpada brilhando. Assim, a luz fica acesa. Só que este jogo começa no escuro!

[confident, clear, unhurried voice] Então, eu toco no desenho da lâmpada. Aparecem duas: a acesa e a apagada. Eu escolho a apagada. Agora o bloco virou Apagar!

[curious] O que vai acontecer com o palco quando eu tocar na bandeira verde?

[pleased, lively voice] Olha! Ficou tudo escuro. A lâmpada apagou!

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeirinha da mesa. Na gaveta roxa, pegue o Acender. Toque no desenho da lâmpada. Escolha a apagada. Toque na bandeira verde. Ficou escuro? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'Vamos montar o jogo da lâmpada!',
            'palco',
            'A lâmpada acesa e o gato no palco claro. A mesa sem nenhum bloco.',
          ),
          etapa(
            'Toque na bandeirinha clarinha',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra com a lâmpada.',
          ),
          etapa(
            'Abra a gaveta roxa',
            'gaveta-jeito',
            'A gaveta roxa abre. A mão toca em Acender, e ele encaixa embaixo do Começar.',
          ),
          etapa(
            'Olha o desenho dele:',
            'bloco-apagar',
            'O desenho da lâmpada brilhando, dentro do bloco, ganha um contorno. O palco claro fica à vista.',
          ),
          etapa(
            'eu toco no desenho da lâmpada.',
            'menu-da-luz',
            'A mão toca no desenho. O menu abre com a lâmpada acesa e a apagada, e cada uma acende quando é falada. A mão toca na apagada.',
          ),
          etapa(
            'O que vai acontecer com o palco quando eu tocar na bandeira verde?',
            'palco',
            'A tela inteira, com o palco ainda claro e o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Olha! Ficou tudo escuro.',
            'lampada',
            'Só depois da pausa, a mão toca na bandeira verde. A lâmpada apaga e o palco fica escuro.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'A mesa volta a ficar vazia e o palco, claro, como no jogo da criança.',
          ),
          etapa(
            'Toque na bandeirinha da mesa.',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra.',
          ),
          etapa(
            'Na gaveta roxa, pegue',
            'gaveta-jeito',
            'A mão abre a gaveta roxa e toca em Acender.',
          ),
          etapa(
            'Toque no desenho da lâmpada.',
            'bloco-apagar',
            'A mão toca no desenho, e o menu abre.',
          ),
          etapa(
            'Escolha a apagada.',
            'menu-da-luz',
            'A mão toca na lâmpada apagada. O desenho do bloco troca.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O palco fica escuro.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o palco escuro e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'O toque acende',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'bloco-comecar',
          'gaveta-quando',
          'bloco-ao-tocar',
          'gaveta-jeito',
          'bloco-acender',
          'mesa',
          'lampada',
          'bandeira-verde',
          'mao-crianca',
          'palco-noite',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O jogo já começa no escuro. Agora, o seu toque vai acender a luz!

[thoughtful] Este grupo aqui apaga a luz quando o jogo começa. Para acender com o toque, a gente faz outro grupo.

[confident, clear, unhurried voice] Abra a gaveta amarela e toque na mãozinha. É o Ao tocar, e ele veio com a lâmpada. Este bloco espera alguém tocar nela.

[interested, animated voice] Agora, abra a gaveta roxa e toque em Acender. A lâmpada dele já vem acesa. Ele entra embaixo da mãozinha.

[curious] Se ninguém tocar na lâmpada, o palco fica claro ou escuro?

[engaging, energetic, conversational voice] Vamos ver! Bandeira verde: ficou escuro. E continua escuro, esperando. Agora, eu toco na lâmpada. Acendeu!

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta amarela, pegue a mãozinha. Na roxa, pegue o Acender. Toque na bandeira verde. Depois, toque na lâmpada do palco. A luz acendeu? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'O jogo já começa no escuro.',
            'palco',
            'A mão toca na bandeira verde, e o palco fica escuro. O grupo do Começar continua na mesa.',
          ),
          etapa(
            'Este grupo aqui apaga',
            'bloco-comecar',
            'O grupo do Começar ganha um contorno. Depois, o espaço vazio embaixo dele pulsa.',
          ),
          etapa(
            'Abra a gaveta amarela',
            'gaveta-quando',
            'A gaveta amarela abre. A mão toca na mãozinha, e o Ao tocar vai para o espaço livre, com a lâmpada.',
          ),
          etapa(
            'Este bloco espera',
            'bloco-ao-tocar',
            'A figura da lâmpada, dentro do Ao tocar, e a lâmpada do palco ganham um contorno, uma depois da outra.',
          ),
          etapa(
            'Agora, abra a gaveta roxa',
            'gaveta-jeito',
            'A gaveta roxa abre. A mão toca em Acender, que encaixa embaixo do Ao tocar.',
          ),
          etapa(
            'Se ninguém tocar na lâmpada, o palco fica claro ou escuro?',
            'palco',
            'Os dois grupos na mesa e o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Bandeira verde: ficou escuro.',
            'palco',
            'Só depois da pausa, a mão toca na bandeira verde. O palco escurece e nada mais muda.',
            'movimento',
          ),
          etapa(
            'Agora, eu toco na lâmpada.',
            'lampada',
            'A mão toca na lâmpada do palco. A luz acende, e o Ao tocar brilha na mesa.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O segundo grupo some. Fica só o que a criança já montou.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca na mãozinha.',
          ),
          etapa(
            'Na roxa, pegue',
            'gaveta-jeito',
            'A mão abre a gaveta roxa e toca em Acender, que encaixa embaixo da mãozinha.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O palco escurece.',
          ),
          etapa(
            'Depois, toque na lâmpada do palco.',
            'lampada',
            'A mão toca na lâmpada do palco, e a luz acende.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o palco claro e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'O gato espera a luz',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'gato',
          'gato-na-fileira',
          'gaveta-quando',
          'bloco-ao-acender',
          'gaveta-mover',
          'bloco-pular',
          'mesa',
          'lampada',
          'bandeira-verde',
          'mao-crianca',
          'palco-noite',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Oi! Vamos lembrar do jogo que você montou. Bandeira verde: fica escuro. Um toque na lâmpada, e a luz acende! Só que o gato nem ligou.

[interested, animated voice] Hoje, vamos fazer o gato pular quando a luz acender!

[confident, clear, unhurried voice] Quem vai pular é o gato. Então, primeiro, eu toco no gato, aqui embaixo do palco. Ele ficou marcado.

[confident, clear, unhurried voice] Abra a gaveta amarela. Este bloco, com a lâmpada brilhando, é o Ao acender. Eu toco nele, e ele vem com o gato.

[interested, animated voice] Agora, abra a gaveta azul e toque em Pular. Ele entra embaixo do Ao acender.

[thoughtful] A lâmpada espera o seu toque. O gato espera a luz.

[curious] Enquanto estiver escuro, o gato pula ou fica parado?

[engaging, energetic, conversational voice] Vamos testar! Bandeira verde: tudo escuro, e o gato quietinho. Agora, a lâmpada. Acendeu, e ele pulou!

[upbeat, encouraging voice] Agora é a sua vez! Toque no gato, embaixo do palco. Na gaveta amarela, pegue o Ao acender. Na azul, pegue o Pular. Toque na bandeira verde. Depois, toque na lâmpada do palco. O gato pulou? Toque em Verificar projeto.`,
        linhas: [
          OI,
          etapa('Vamos lembrar do jogo', 'mesa', 'Os dois grupos da outra aula na mesa.'),
          etapa(
            'Bandeira verde: fica escuro.',
            'palco',
            'A mão toca na bandeira verde, e o palco escurece.',
            'movimento',
          ),
          etapa(
            'Um toque na lâmpada,',
            'lampada',
            'A mão toca na lâmpada do palco, e a luz acende. O gato continua parado.',
            'movimento',
          ),
          etapa(
            'eu toco no gato,',
            'gato-na-fileira',
            'A câmera aproxima da fileira, embaixo do palco. A mão toca no gato, e a moldura amarela passa da lâmpada para ele.',
          ),
          etapa(
            'Este bloco, com a lâmpada brilhando,',
            'gaveta-quando',
            'A gaveta amarela aberta. O Ao acender ganha um contorno. A mão toca nele.',
          ),
          etapa(
            'ele vem com o gato.',
            'bloco-ao-acender',
            'O Ao acender na mesa, com a figura do gato em destaque.',
          ),
          etapa(
            'Agora, abra a gaveta azul',
            'gaveta-mover',
            'A gaveta azul abre. A mão toca em Pular, que encaixa embaixo do Ao acender.',
          ),
          etapa(
            'A lâmpada espera',
            'mesa',
            'O grupo do Ao tocar acende na primeira frase; o do Ao acender, na segunda.',
          ),
          etapa(
            'Enquanto estiver escuro, o gato pula ou fica parado?',
            'palco',
            'A tela inteira, com o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Bandeira verde: tudo escuro,',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. O palco escurece e o gato fica parado.',
            'movimento',
          ),
          etapa(
            'Agora, a lâmpada.',
            'gato',
            'A mão toca na lâmpada do palco. A luz acende e o gato pula.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O grupo do gato some, e a moldura amarela volta para a lâmpada.',
          ),
          etapa(
            'Toque no gato, embaixo do palco.',
            'gato-na-fileira',
            'A mão toca no gato da fileira, e a moldura passa para ele.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca no Ao acender.',
          ),
          etapa('Na azul, pegue', 'gaveta-mover', 'A mão abre a gaveta azul e toca em Pular.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O palco escurece.',
          ),
          etapa(
            'Depois, toque na lâmpada do palco.',
            'lampada',
            'A mão toca na lâmpada do palco. A luz acende e o gato pula.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o palco claro e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'A carinha no claro',
        elenco: [HELENA, ZAPPY, DEBINHA],
        cenario: ESTUDIO,
        objetos: [
          'luz-do-zappy',
          'mesa',
          'bloco-pular',
          'gaveta-jeito',
          'bloco-carinha',
          'menu-de-caras',
          'gato',
          'lampada',
          'bandeira-verde',
          'mao-crianca',
          'palco-noite',
          'botao-enviar',
          'janela-do-envio',
        ],
        fala: `[pleased, lively voice] Eu também acendo, olha só! [short pause] Que luz bonita, Zappy!

[upbeat, encouraging voice] Faz uma carinha de surpresa com a Debinha! Olhos bem abertos... e a boca redondinha! [short pause] Agora, um sorrisão!

[interested, animated voice] O gato também vai mudar de carinha no claro. Olha os grupos: este apaga, este acende, e este aqui é o do gato.

[confident, clear, unhurried voice] Eu toco no Pular, no grupo do gato. Assim, a próxima peça entra embaixo dele.

[interested, animated voice] Agora, abra a gaveta roxa e toque em Carinha. Ela já vem com um sorriso!

[engaging, energetic, conversational voice] Vamos testar! Bandeira verde: escuro. Um toque na lâmpada. Ele pulou e sorriu!

[confident, clear, unhurried voice] Para trocar o sorriso, eu toco no desenho da carinha. Tem feliz, triste, bravo e surpreso.

[curious] Qual carinha o seu gato vai fazer quando a luz acender?

[upbeat, encouraging voice] Agora é a sua vez! Toque no Pular, no grupo do gato. Na gaveta roxa, pegue a Carinha. Se quiser, escolha outra. Toque na bandeira verde. Depois, toque na lâmpada do palco. Quando ficar do seu jeito, toque em Enviar meu projeto. Se quiser, conte como foi montar o seu jogo. Depois, toque em Enviar.`,
        linhas: [
          l(
            'Eu também acendo, olha só!',
            'próximo',
            'O Zappy fala e um brilho dourado se abre ao redor dele. A câmera abre para mostrar a reação da Helena.',
            [[ZAPPY, 'falando']],
            'Helena',
            'surpresa ligada ao assunto',
            ['luz-do-zappy', 'troca-de-estado'],
            'zappy',
          ),
          l(
            'Faz uma carinha de surpresa com a Debinha!',
            'próximo',
            'Mostrar a Debinha de perto. Ela abre os olhos e arredonda a boca com a criança.',
            [[DEBINHA, 'surpresa']],
            'fundo',
            'fazer o gesto junto',
          ),
          l(
            'Agora, um sorrisão!',
            'conjunto',
            'A Debinha sorri e pula com a criança. A Helena sorri e ergue os braços. **Pausa de 4 s na fala.**',
            [junto(4)],
            'fundo',
            'ligar à vida dela',
          ),
          etapa(
            'este apaga, este acende,',
            'mesa',
            'Na mesa, o contorno destaca quem apaga a luz, quem acende e quem pula, na ordem da fala.',
          ),
          etapa(
            'Eu toco no Pular,',
            'bloco-pular',
            'A mão toca no Pular do grupo do gato. O espaço embaixo dele pulsa.',
          ),
          etapa(
            'Agora, abra a gaveta roxa',
            'gaveta-jeito',
            'A gaveta roxa abre. A mão toca em Carinha, que encaixa embaixo do Pular, com o sorriso.',
          ),
          etapa(
            'Bandeira verde: escuro.',
            'gato',
            'A mão toca na bandeira verde, e o palco escurece.',
            'movimento',
          ),
          etapa(
            'Um toque na lâmpada.',
            'gato',
            'A mão toca na lâmpada. A luz acende, o gato pula e sorri.',
            'movimento',
          ),
          etapa(
            'eu toco no desenho da carinha.',
            'menu-de-caras',
            'A mão abre o menu. Ao lado das opções, o gato ilustra feliz, triste, bravo e surpreso na fala correspondente. A ilustração sai antes da pergunta, sem alterar a escolha.',
          ),
          etapa(
            'Qual carinha o seu gato vai fazer quando a luz acender?',
            'menu-de-caras',
            'O menu aberto, sem destaque. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O menu fecha e a Carinha some, como no jogo da criança.',
          ),
          etapa(
            'Toque no Pular, no grupo do gato.',
            'bloco-pular',
            'A mão toca no Pular do grupo do gato.',
          ),
          etapa(
            'Na gaveta roxa, pegue',
            'gaveta-jeito',
            'A mão abre a gaveta roxa e toca em Carinha.',
          ),
          etapa(
            'Se quiser, escolha outra.',
            'menu-de-caras',
            'A mão toca no desenho e passa pelas carinhas, sem escolher.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O palco escurece.',
          ),
          etapa(
            'Depois, toque na lâmpada do palco.',
            'lampada',
            'A mão toca na lâmpada do palco. A luz acende, o gato pula e sorri.',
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

[curious] Já temos duas. Quantas faltam para completar três?

[pleased, lively voice] Falta uma! Encostou… três! Festa!

[upbeat, encouraging voice] O jogo do gato tem o mesmo combinado. É a mesma estrela que foge! Cada vez que o gato encosta nela, você ganha uma lá em cima. Toque na bandeira verde e conte as estrelas que ele ganha.`,
        linhas: [
          OI,
          l(
            'uma brincadeira com estrelas de papel.',
            'conjunto',
            'Quintal com três estrelas de papel e uma caixa com um coração. O Dedé e a Debinha ao lado.',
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
            'Já temos duas. Quantas faltam para completar três?',
            'conjunto',
            'A caixa tem duas estrelas. A Helena e as crianças esperam com expressão curiosa, sem apontar. **Pausa de 3 s.**',
            [h('escuta', 3)],
            'tudo',
            'comparar com a quantidade combinada',
            undefined,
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
            'O gato encosta na estrela. Ela foge uma casa e o primeiro ponto se acende no alto. O jogo volta ao início para a criança contar.',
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
            'Após o toque, o gato corre e pula, a estrela foge a cada encontro e o placar se enche. A festa vem no terceiro ponto. **Pausa de 2 s na fala.**',
            [junto(2)],
            'gato',
            'o que observar',
            ['placar-de-estrelas', 'contorno-progressivo'],
            'palco',
          ),
        ],
        terminaEm: 'festa do gato com três pontos no placar',
      },
      {
        titulo: 'Anda de novo',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'bandeira-da-mesa',
          'gaveta-repetir',
          'bloco-repetir',
          'gaveta-mover',
          'gato',
          'mesa',
          'estrela',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Você brincou com o jogo pronto. Vamos montar o jogo das três estrelas, um pedaço de cada vez! O gato e a estrela já estão no palco. A mesa está vazia.

[interested, animated voice] Primeiro, o gato precisa correr. Uma casa, e mais uma.

[confident, clear, unhurried voice] Toque na bandeirinha clarinha da mesa. Apareceu o Começar, com o gato.

[confident, clear, unhurried voice] Abra a gaveta laranja e toque em Repetir. Você já conhece este bloco. O que fica dentro dele acontece de novo. E o número dois diz quantas vezes.

[interested, animated voice] Agora, abra a gaveta azul e toque em Andar. Ele entra dentro do Repetir. A seta aponta para a direita, pro lado da estrela. E o número um é uma casa.

[curious] Uma casa, repetida duas vezes. Até onde o gato vai?

[pleased, lively voice] Vamos contar no palco! Eu toco na bandeira verde. Uma... duas! Ele passou pela estrela, e não aconteceu nada. Por enquanto!

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeirinha da mesa. Na gaveta laranja, pegue o Repetir. Na azul, pegue o Andar. Toque na bandeira verde. O gato andou duas casas? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'Vamos montar o jogo das três estrelas,',
            'palco',
            'O gato e a estrela na floresta. A mesa sem nenhum bloco.',
          ),
          etapa(
            'Uma casa, e mais uma.',
            'gato',
            'A câmera aproxima o palco. O gato anda uma casa a cada seta. A mesa volta vazia para montar o caminho.',
          ),
          etapa(
            'Toque na bandeirinha clarinha',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra com o gato.',
          ),
          etapa(
            'Abra a gaveta laranja',
            'gaveta-repetir',
            'A gaveta laranja abre. A mão toca em Repetir, que encaixa embaixo do Começar.',
          ),
          etapa(
            'O que fica dentro dele',
            'bloco-repetir',
            'O espaço vazio de dentro pulsa. Depois, o número 2 ganha um contorno.',
          ),
          etapa(
            'Agora, abra a gaveta azul',
            'gaveta-mover',
            'A gaveta azul abre. A mão toca em Andar, que entra no espaço de dentro do Repetir.',
          ),
          etapa(
            'Até onde o gato vai?',
            'palco',
            'A tela inteira, com o gato parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Vamos contar no palco!',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. O gato anda duas casas, com o número em cada uma. O placar continua vazio.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'A mesa volta a ficar vazia, e o gato volta ao começo.',
          ),
          etapa(
            'Toque na bandeirinha da mesa.',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra.',
          ),
          etapa(
            'Na gaveta laranja, pegue',
            'gaveta-repetir',
            'A mão abre a gaveta laranja e toca em Repetir.',
          ),
          etapa(
            'Na azul, pegue',
            'gaveta-mover',
            'A mão abre a gaveta azul e toca em Andar, que entra no Repetir.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O gato anda duas casas.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o gato duas casas à frente e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'Anda e pula',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'gaveta-mover',
          'bloco-pular',
          'bloco-repetir',
          'numero-do-repetir',
          'gato',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O gato já anda duas casas. Agora ele vai correr do jeito dele: anda e pula, anda e pula!

[confident, clear, unhurried voice] Abra a gaveta azul e toque em Pular. Olha onde ele ficou: do lado de fora do Repetir.

[curious] Com o Pular aqui fora, quantos pulos o gato vai dar?

[engaging, energetic, conversational voice] Vamos ver! Eu toco na bandeira verde. Andou, andou... e pulou uma vez só, no fim.

[interested, animated voice] Eu quero um pulo em cada casa. Então, seguro o Pular, levo com o dedo e solto dentro do Repetir, bem embaixo do Andar.

[confident, clear, unhurried voice] E quero mais uma volta. Eu toco no número dois e escolho o três.

[pleased, lively voice] Bandeira verde de novo! Anda e pula, um. Anda e pula, dois. Anda e pula, três!

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta azul, pegue o Pular. Leve o Pular com o dedo para dentro do Repetir, embaixo do Andar. Toque no número dois. Escolha o três. Toque na bandeira verde. O gato pulou três vezes? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'O gato já anda duas casas.',
            'mesa',
            'O gato anda duas casas. A prévia da dança mostra o que a criança vai programar, um pulo depois de cada passo. A mesa volta ao programa que só anda.',
          ),
          etapa('Abra a gaveta azul', 'gaveta-mover', 'A gaveta azul abre. A mão toca em Pular.'),
          etapa(
            'Olha onde ele ficou:',
            'bloco-pular',
            'O Pular embaixo do Repetir, do lado de fora, com um contorno.',
          ),
          etapa(
            'Com o Pular aqui fora, quantos pulos o gato vai dar?',
            'palco',
            'A tela inteira, com o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Andou, andou...',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. O gato anda duas casas e pula uma vez, no fim.',
            'movimento',
          ),
          etapa(
            'seguro o Pular, levo com o dedo',
            'bloco-repetir',
            'A mão segura o Pular, leva devagar para dentro do Repetir e solta embaixo do Andar. O Repetir cresce para abraçar os dois.',
          ),
          etapa(
            'Eu toco no número dois',
            'numero-do-repetir',
            'A mão toca no número, o menu abre, e ela toca no 3.',
          ),
          etapa(
            'Bandeira verde de novo!',
            'gato',
            'A mão toca na bandeira verde. O gato anda e pula três vezes, com o número ao lado de cada pulo.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O Pular some e o número volta ao 2, como no jogo da criança.',
          ),
          etapa(
            'Na gaveta azul, pegue',
            'gaveta-mover',
            'A mão abre a gaveta azul e toca em Pular, que fica do lado de fora.',
          ),
          etapa(
            'Leve o Pular com o dedo',
            'bloco-repetir',
            'A mão leva o Pular para dentro do Repetir, embaixo do Andar.',
          ),
          etapa(
            'Toque no número dois.',
            'numero-do-repetir',
            'A mão toca no número do Repetir, e o menu abre.',
          ),
          etapa(
            'Escolha o três.',
            'numero-do-repetir',
            'A mão toca no 3. O número do bloco troca.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O gato anda e pula três vezes.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o gato três casas à frente e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'A estrela foge',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'palco',
          'gato',
          'estrela',
          'estrela-na-fileira',
          'gaveta-quando',
          'bloco-encostar',
          'gaveta-mover',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Oi! Vamos lembrar do jogo que você montou. Bandeira verde: o gato anda e pula, três vezes. Ele passa pela estrela, e ela nem se mexe.

[interested, animated voice] Hoje, a estrela entra na brincadeira. Quando o gato encostar, ela foge!

[confident, clear, unhurried voice] Quem vai fugir é a estrela. Então, primeiro, eu toco na estrela, aqui embaixo do palco. Ela ficou marcada.

[confident, clear, unhurried voice] Abra a gaveta amarela e toque em Encostar. Ele veio com a estrela e o gato. Este grupo espera os dois se encontrarem.

[interested, animated voice] Agora, abra a gaveta azul e toque em Andar. Ele entra embaixo do Encostar. Este Andar é da estrela. Ela vai uma casa para a direita.

[curious] O que a estrela vai fazer quando o gato encostar nela?

[pleased, lively voice] Olha o palco! Vou tocar na bandeira verde. Encostou, fugiu! Encostou, fugiu! Encostou, fugiu outra vez!

[upbeat, encouraging voice] Agora é a sua vez! Toque na estrela, embaixo do palco. Na gaveta amarela, pegue o Encostar. Na azul, pegue o Andar. Toque na bandeira verde. A estrela fugiu? Toque em Verificar projeto.`,
        linhas: [
          OI,
          etapa('Vamos lembrar do jogo', 'mesa', 'O grupo do gato, montado na outra aula.'),
          etapa(
            'Bandeira verde: o gato anda e pula,',
            'gato',
            'A mão toca na bandeira verde. O gato anda e pula três vezes e passa pela estrela, que fica parada.',
            'movimento',
          ),
          etapa(
            'eu toco na estrela,',
            'estrela-na-fileira',
            'A câmera aproxima da fileira, embaixo do palco. A mão toca na estrela, e a moldura amarela passa do gato para ela.',
          ),
          etapa(
            'Abra a gaveta amarela',
            'gaveta-quando',
            'A gaveta amarela abre. A mão toca em Encostar, que vai para o espaço livre da mesa.',
          ),
          etapa(
            'Ele veio com a estrela e o gato.',
            'bloco-encostar',
            'As figuras da estrela e do gato, dentro do bloco, acendem uma depois da outra.',
          ),
          etapa(
            'Agora, abra a gaveta azul',
            'gaveta-mover',
            'A gaveta azul abre. A mão toca em Andar, que encaixa embaixo do Encostar.',
          ),
          etapa(
            'O que a estrela vai fazer quando o gato encostar nela?',
            'palco',
            'O gato e a estrela no começo, com o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Olha o palco!',
            'estrela',
            'Só depois da pausa, a mão toca na bandeira verde. Em cada encontro, a estrela anda uma casa e o gato vai atrás.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O grupo da estrela some, e a moldura amarela volta para o gato.',
          ),
          etapa(
            'Toque na estrela, embaixo do palco.',
            'estrela-na-fileira',
            'A mão toca na estrela da fileira, e a moldura passa para ela.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca em Encostar.',
          ),
          etapa('Na azul, pegue', 'gaveta-mover', 'A mão abre a gaveta azul e toca em Andar.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. A estrela foge três vezes.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a estrela à frente do gato e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'Encostou, ganhou',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'placar-de-estrelas',
          'bloco-encostar',
          'bloco-andar-da-estrela',
          'gaveta-cena',
          'gato',
          'mesa',
          'palco',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O gato encosta, e a estrela foge. Falta o prêmio!

[interested, animated voice] Olha os três lugares vazios, em cima do jogo. É sempre a mesma estrela no palco. Cada vez que o gato encosta nela, você ganha uma lá em cima.

[thoughtful] O prêmio vem quando os dois se encontram. Então, ele fica neste grupo, o do Encostar.

[confident, clear, unhurried voice] Eu toco no Andar deste grupo. Assim, a próxima peça entra embaixo dele.

[interested, animated voice] Agora, abra a gaveta verde e toque em Ganhar estrela. Entrou no lugar certo!

[curious] Se ele encostar três vezes, quantas estrelas o gato vai ganhar?

[engaging, energetic, conversational voice] Vamos contar no palco! Bandeira verde. Encostou, uma! Encostou, duas! Encostou, três!

[upbeat, encouraging voice] Agora é a sua vez! Toque no Andar, embaixo do Encostar. Na gaveta verde, pegue o Ganhar estrela. Toque na bandeira verde. Apareceram três estrelas? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'O gato encosta, e a estrela foge.',
            'gato',
            'O jogo roda como ficou na parte anterior. O placar continua vazio.',
            'movimento',
          ),
          etapa(
            'Olha os três lugares vazios,',
            'placar-de-estrelas',
            'Os três lugares do placar, em cima do jogo, ganham um contorno, um por um.',
          ),
          etapa(
            'ele fica neste grupo,',
            'bloco-encostar',
            'O grupo do Encostar ganha um contorno. O do Começar fica sem destaque.',
          ),
          etapa(
            'Eu toco no Andar deste grupo.',
            'bloco-andar-da-estrela',
            'A mão toca no Andar embaixo do Encostar. O espaço embaixo dele pulsa.',
          ),
          etapa(
            'Agora, abra a gaveta verde',
            'gaveta-cena',
            'A gaveta verde abre. A mão toca em Ganhar estrela, que encaixa embaixo do Andar.',
          ),
          etapa(
            'quantas estrelas o gato vai ganhar?',
            'palco',
            'O jogo parado, com o placar vazio, e a Helena ao lado. Ela espera curiosa, sem indicar a resposta. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Vamos contar no palco!',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. Em cada encontro, um lugar do placar se enche.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O Ganhar estrela some, e o placar volta a ficar vazio.',
          ),
          etapa(
            'Toque no Andar, embaixo do Encostar.',
            'bloco-andar-da-estrela',
            'A mão toca no Andar do grupo do Encostar.',
          ),
          etapa(
            'Na gaveta verde, pegue',
            'gaveta-cena',
            'A mão abre a gaveta verde e toca em Ganhar estrela.',
          ),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O placar se enche.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o placar com três estrelas e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'Um som para cada estrela',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gato',
          'bloco-ganhar-estrela',
          'gaveta-som',
          'bloco-encostar',
          'mesa',
          'palco',
          'placar-de-estrelas',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O gato ganha três estrelas! Só que está tudo em silêncio. Vamos pôr um som em cada uma.

[confident, clear, unhurried voice] Eu toco no Ganhar estrela, no grupo do Encostar. A próxima peça entra embaixo dele.

[interested, animated voice] Agora, abra a gaveta rosa e toque em Som. Ele já vem com a palma!

[curious] Quantas palmas você vai ouvir?

[engaging, energetic, conversational voice] Escuta e olha o palco! Bandeira verde. Uma... duas... três!

[upbeat, encouraging voice] Agora, bate três palmas comigo!

[pleased, lively voice] As duas peças ficam no mesmo grupo. Por isso, cada estrela vem com a palma dela.

[upbeat, encouraging voice] Agora é a sua vez! Toque no Ganhar estrela. Na gaveta rosa, pegue o Som. Toque na bandeira verde. Ouviu três palmas? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'O gato ganha três estrelas!',
            'gato',
            'O jogo roda, sem som. O placar se enche.',
            'movimento',
          ),
          etapa(
            'Eu toco no Ganhar estrela,',
            'bloco-ganhar-estrela',
            'A mão toca no Ganhar estrela do grupo do Encostar. O espaço embaixo dele pulsa.',
          ),
          etapa(
            'Agora, abra a gaveta rosa',
            'gaveta-som',
            'A gaveta rosa abre. A mão toca em Som, que encaixa no fim do grupo, com a palma.',
          ),
          etapa(
            'Quantas palmas você vai ouvir?',
            'palco',
            'O jogo parado, com o placar vazio. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Escuta e olha o palco!',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. Em cada encontro, uma estrela entra no placar e uma palma toca.',
            'movimento',
          ),
          l(
            'Agora, bate três palmas comigo!',
            'conjunto',
            'A Helena bate três palmas com a criança. Cada encontro das mãos tem um som. **Pausa de 4 s na fala.**',
            [junto(4)],
            'fundo',
            'brincar junto',
          ),
          etapa(
            'As duas peças ficam no mesmo grupo.',
            'bloco-encostar',
            'O Ganhar estrela e o Som ganham um contorno juntos.',
          ),
          etapa('Agora é a sua vez!', 'mesa', 'O Som some, e o placar volta a ficar vazio.'),
          etapa(
            'Toque no Ganhar estrela.',
            'bloco-ganhar-estrela',
            'A mão toca no Ganhar estrela.',
          ),
          etapa('Na gaveta rosa, pegue', 'gaveta-som', 'A mão abre a gaveta rosa e toca em Som.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. Três estrelas e três palmas.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o placar com três estrelas e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'Três estrelas, festa!',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'mesa',
          'gato',
          'gato-na-fileira',
          'gaveta-quando',
          'bloco-juntar',
          'gaveta-cena',
          'numero-do-juntar',
          'palco',
          'placar-de-estrelas',
          'bandeira-verde',
          'mao-crianca',
          'palco-floresta',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Oi! Vamos lembrar do seu jogo. Bandeira verde: uma estrela, duas, três! E depois... nada. Falta a festa!

[interested, animated voice] O combinado é assim: juntou três, tem festa. Quem vai comemorar é o gato.

[confident, clear, unhurried voice] Então, primeiro, eu toco no gato, aqui embaixo do palco.

[confident, clear, unhurried voice] Abra a gaveta amarela e toque em Juntar. Ele tem o gato, a estrela e o número um. Esse número diz quantas estrelas a gente precisa juntar.

[interested, animated voice] Agora, abra a gaveta verde e toque em Fim. Ele entra embaixo do Juntar.

[engaging, energetic, conversational voice] Vamos testar com o um. Bandeira verde. Encostou, ganhou uma... e já acabou! Foi cedo demais.

[curious] Que número eu ponho para a festa esperar as três estrelas?

[pleased, lively voice] O três! Eu toco no um e escolho o três. Bandeira verde de novo! Uma... duas... três! Festa!

[upbeat, encouraging voice] Agora é a sua vez! Toque no gato, embaixo do palco. Na gaveta amarela, pegue o Juntar. Na verde, pegue o Fim. Toque no número um do Juntar. Escolha o três. Toque na bandeira verde. Teve festa com três estrelas? Toque em Verificar projeto.`,
        linhas: [
          OI,
          etapa('Vamos lembrar do seu jogo.', 'mesa', 'Os dois grupos das outras aulas.'),
          etapa(
            'Bandeira verde: uma estrela,',
            'gato',
            'A mão toca na bandeira verde. O placar se enche, com as palmas, e o jogo só para.',
            'movimento',
          ),
          etapa(
            'eu toco no gato,',
            'gato-na-fileira',
            'A câmera aproxima da fileira, embaixo do palco. A mão toca no gato, e ele fica com a moldura amarela.',
          ),
          etapa(
            'Abra a gaveta amarela',
            'gaveta-quando',
            'A gaveta amarela abre. A mão toca em Juntar, que vai para o espaço livre da mesa.',
          ),
          etapa(
            'Ele tem o gato, a estrela e o número um. Esse número diz quantas estrelas a gente precisa juntar.',
            'bloco-juntar',
            'O gato, a estrela e o número acendem, um por um, quando são falados.',
          ),
          etapa(
            'Agora, abra a gaveta verde',
            'gaveta-cena',
            'A gaveta verde abre. A mão toca em Fim, que encaixa embaixo do Juntar.',
          ),
          etapa(
            'Vamos testar com o um.',
            'gato',
            'A mão toca na bandeira verde. O gato ganha uma estrela, e a festa começa ali, com dois lugares vazios.',
            'movimento',
          ),
          etapa(
            'Que número eu ponho para a festa esperar as três estrelas?',
            'bloco-juntar',
            'O grupo do Juntar, com o 1 à vista e o menu fechado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Eu toco no um e escolho o três.',
            'numero-do-juntar',
            'Só depois da pausa, a mão toca no número, o menu abre, e ela toca no 3.',
          ),
          etapa(
            'Bandeira verde de novo!',
            'gato',
            'A mão toca na bandeira verde. O placar se enche e, na terceira estrela, a festa começa.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O grupo do Juntar some, e o placar volta a ficar vazio.',
          ),
          etapa(
            'Toque no gato, embaixo do palco.',
            'gato-na-fileira',
            'A mão toca no gato da fileira.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca em Juntar.',
          ),
          etapa('Na verde, pegue', 'gaveta-cena', 'A mão abre a gaveta verde e toca em Fim.'),
          etapa(
            'Toque no número um do Juntar.',
            'numero-do-juntar',
            'A mão toca no número do Juntar, e o menu abre.',
          ),
          etapa('Escolha o três.', 'numero-do-juntar', 'A mão toca no 3. O número do bloco troca.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. Três estrelas e a festa.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'a festa no palco e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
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

[confident, clear, unhurried voice] Embaixo do palco ficam os lugares: a praia, a floresta, a noite e a lagoa. Vou tocar na praia. Ela ficou marcada. Quando eu tocar na bandeira verde, o jogo muda de lugar.

[curious] Na praia, ainda precisa de três estrelas? [short pause] Ótima pergunta, Zappy!

[curious] O que você acha: o combinado mudou ou continua igual?

[pleased, lively voice] Continua igual! Bandeira verde! Olha a praia! Uma, duas, três... festa! Só o lugar mudou.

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
            'A mão toca na praia. A moldura marca a praia. O fundo muda ao rodar o jogo.',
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
            'A praia está selecionada. O jogo aguarda a bandeira verde. **Pausa de 3 s.**',
            [h('escuta', 3), [ZAPPY, 'pensando']],
            'tudo',
            'prever',
            undefined,
            'estudio',
          ),
          l(
            'Continua igual!',
            'próximo',
            'Só depois da pausa, a mão toca na bandeira verde. Na praia, o gato ganha as três estrelas e a festa começa.',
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

[upbeat, encouraging voice] Agora, mostra com os braços comigo: bem perto... e bem longe!

[engaging, energetic, conversational voice] Hoje o seu jogo também vai ficar em cima de uma mesa. É o mesmo gato, a mesma estrela e os mesmos blocos.

[interested, animated voice] Olha o gato: ele está longe da estrela.

[upbeat, encouraging voice] Toque na bandeira verde e, depois, toque no gato. Agora é a sua vez de brincar!`,
        linhas: [
          OI,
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
            'bem perto... e bem longe!',
            'médio da professora',
            'A Helena faz com a criança: junta as mãos na frente do corpo para o perto e abre bem os braços para o longe. **Pausa de 4 s na fala.**',
            [junto(4)],
            'fundo',
            'sentir perto e longe no corpo',
            undefined,
            HELENA,
          ),
          l(
            'É o mesmo gato, a mesma estrela e os mesmos blocos.',
            'próximo',
            'Corte para o palco da mesa 3D, com a câmera do jogo: o gato e a estrela nas casas. Em “os mesmos blocos”, o Começar e o Andar aparecem no canto.',
            [],
            'gato e estrela',
            'reconhecer no palco novo',
            ['palco', 'troca-de-estado'],
            'palco',
          ),
          l(
            'ele está longe da estrela.',
            'próximo',
            'O gato e, depois, a estrela ganham um contorno. Ela fica três casas à frente dele.',
            [],
            'palco',
            'ligar longe ao jogo',
            ['gato', 'contorno-progressivo'],
            'palco',
          ),
          l(
            'Toque na bandeira verde',
            'próximo',
            'O jogo pronto roda inteiro. A mão toca na bandeira verde. O gato anda três casas, com as patinhas se mexendo, e chega ao lado da estrela. A estrela voa para o placar e a palma toca. **Pausa de 3 s na fala.**',
            [junto(3)],
            'gato',
            'ver o jogo acontecer',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'e, depois, toque no gato.',
            'próximo',
            'A mão toca no gato, que está ao lado da estrela, e ele pula. **Pausa de 1,4 s na fala.**',
            [junto(1.4)],
            'palco',
            'o segundo toque',
            ['gato', 'mover'],
            'palco',
          ),
          l(
            'Agora é a sua vez de brincar!',
            'conjunto',
            'A Helena ao lado do jogo, que voltou ao começo. A bandeira verde ganha um contorno.',
            [h('apresentar')],
            'palco',
            'convidar',
            ['bandeira-verde', 'contorno-progressivo'],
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
          'palco',
          'estrela',
          'bandeira-da-mesa',
          'gaveta-mover',
          'bloco-andar',
          'gato',
          'numero',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-mesa-3d',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Olha o palco! Agora o gato e a estrela ficam em cima de uma mesa. E aqui do lado, o lugar dos blocos está vazio.

[curious] A estrela está perto ou longe do gato?

[pleased, lively voice] Está longe! Conta as casas comigo. Uma... duas.

[confident, clear, unhurried voice] Toque na bandeirinha clarinha, no lugar dos blocos. Apareceu o Começar, com o gato.

[interested, animated voice] Abra a gaveta azul e toque em Andar. A seta aponta para o lado da estrela. O número um é uma casa.

[engaging, energetic, conversational voice] Vou testar assim. Bandeira verde: andou uma casa. Chegou mais perto, mas ainda falta uma!

[confident, clear, unhurried voice] Então, eu toco no um e escolho o dois.

[pleased, lively voice] Bandeira verde de novo! Uma... duas! Chegou à estrela!

[upbeat, encouraging voice] Agora é a sua vez! Toque na bandeirinha clarinha que pisca. Na gaveta azul, pegue o Andar. Mude o um para dois. Toque na bandeira verde. O gato chegou à estrela? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'Olha o palco!',
            'palco',
            'A mesa 3D, com o gato e a estrela. Depois, o lugar dos blocos, vazio, ganha um contorno.',
          ),
          etapa(
            'A estrela está perto ou longe do gato?',
            'palco',
            'O gato e a estrela parados na mesa. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Conta as casas comigo.',
            'estrela',
            'As duas casas entre o gato e a estrela acendem, uma por uma, com o número. A mão aponta cada casa na palavra dela, no ritmo de quem conta junto.',
          ),
          etapa(
            'Toque na bandeirinha clarinha, no lugar',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra com o gato.',
          ),
          etapa(
            'Abra a gaveta azul',
            'gaveta-mover',
            'A gaveta azul abre. A mão toca em Andar, que encaixa embaixo do Começar.',
          ),
          etapa(
            'A seta aponta',
            'bloco-andar',
            'A seta e, depois, o número 1 ganham um contorno. O caminho até a estrela fica à vista.',
          ),
          etapa(
            'Bandeira verde: andou uma casa.',
            'gato',
            'A mão toca na bandeira verde. O gato anda uma casa, e a casa que falta pulsa.',
            'movimento',
          ),
          etapa(
            'eu toco no um e escolho o dois.',
            'numero',
            'A mão toca no número, o menu abre, e ela toca no 2.',
          ),
          etapa(
            'Bandeira verde de novo!',
            'gato',
            'O gato volta ao começo, anda duas casas e chega à estrela.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O lugar dos blocos volta a ficar vazio, e o gato volta ao começo.',
          ),
          etapa(
            'Toque na bandeirinha clarinha que pisca.',
            'bandeira-da-mesa',
            'A mão toca na bandeira tracejada, e o Começar entra.',
          ),
          etapa(
            'Na gaveta azul, pegue',
            'gaveta-mover',
            'A mão abre a gaveta azul e toca em Andar.',
          ),
          etapa('Mude o um para dois.', 'numero', 'A mão toca no número e, no menu, no 2.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O gato chega à estrela.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'o gato na estrela e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'Encostou, ganhou',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'gato',
          'gaveta-quando',
          'bloco-encostar',
          'gaveta-cena',
          'gaveta-som',
          'palco',
          'placar-de-estrelas',
          'mesa',
          'estrela',
          'bandeira-verde',
          'mao-crianca',
          'palco-mesa-3d',
          'botao-verificar',
        ],
        fala: `[pleased, lively voice] O gato chega à estrela! E depois... nada. Vamos fazer essa chegada valer!

[confident, clear, unhurried voice] Abra a gaveta amarela e toque em Encostar. Ele veio com o gato e a estrela. Este grupo espera os dois se encontrarem.

[interested, animated voice] Agora, abra a gaveta verde e toque em Ganhar estrela. Ele entra embaixo do Encostar.

[interested, animated voice] Na gaveta rosa, eu toco em Som. Ele entra logo depois, e já vem com a palma.

[curious] Quando é que a palma vai tocar: no começo ou na chegada?

[engaging, energetic, conversational voice] Vamos testar! Uma casa, duas casas... encostou! Ganhou a estrela, e a palma tocou na chegada!

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta amarela, pegue o Encostar. Na verde, pegue o Ganhar estrela. Na rosa, pegue o Som. Toque na bandeira verde. O gato ganhou a estrela? Toque em Verificar projeto.`,
        linhas: [
          etapa(
            'O gato chega à estrela!',
            'gato',
            'A mão toca na bandeira verde. O gato anda duas casas e para na estrela. O placar continua vazio.',
            'movimento',
          ),
          etapa(
            'Abra a gaveta amarela',
            'gaveta-quando',
            'A gaveta amarela abre. A mão toca em Encostar, que vai para o espaço livre, separado do Começar.',
          ),
          etapa(
            'Ele veio com o gato e a estrela.',
            'bloco-encostar',
            'As figuras do gato e da estrela, dentro do bloco, acendem uma depois da outra.',
          ),
          etapa(
            'Agora, abra a gaveta verde',
            'gaveta-cena',
            'A gaveta verde abre. A mão toca em Ganhar estrela, que encaixa embaixo do Encostar.',
          ),
          etapa(
            'Na gaveta rosa, eu toco em Som.',
            'gaveta-som',
            'A gaveta rosa abre. A mão toca em Som, que encaixa embaixo do Ganhar estrela.',
          ),
          etapa(
            'Quando é que a palma vai tocar: no começo ou na chegada?',
            'palco',
            'O gato no começo, com o jogo parado. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Uma casa, duas casas...',
            'gato',
            'Só depois da pausa, a mão toca na bandeira verde. O gato chega, a estrela entra no placar e a palma toca.',
            'movimento',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O grupo do Encostar some, e o gato volta ao começo.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca em Encostar.',
          ),
          etapa(
            'Na verde, pegue',
            'gaveta-cena',
            'A mão abre a gaveta verde e toca em Ganhar estrela.',
          ),
          etapa('Na rosa, pegue', 'gaveta-som', 'A mão abre a gaveta rosa e toca em Som.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O gato chega, ganha a estrela e a palma toca.',
          ),
          VERIFICAR,
        ],
        terminaEm:
          'uma estrela no placar e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'O pulo na mesa',
        elenco: [HELENA],
        cenario: ESTUDIO,
        objetos: [
          'mesa',
          'gato',
          'gaveta-quando',
          'bloco-ao-tocar',
          'gaveta-mover',
          'palco',
          'estrela',
          'bandeira-verde',
          'mao-crianca',
          'palco-mesa-3d',
          'botao-verificar',
        ],
        fala: `[upbeat, welcoming voice] Oi! Vamos lembrar do seu jogo na mesa. Bandeira verde: o gato anda duas casas, encosta na estrela e ganha!

[curious] E se eu tocar no gato, o que ele faz?

[thoughtful] Nada! Toquei, e ele nem se mexeu. É que ainda não tem bloco para isso. Vamos pôr!

[confident, clear, unhurried voice] Abra a gaveta amarela e toque na mãozinha. É o Ao tocar, com o gato. Ele espera o seu dedo.

[interested, animated voice] Agora, abra a gaveta azul e toque em Pular. Ele entra embaixo da mãozinha.

[engaging, energetic, conversational voice] Vamos testar! Primeiro, a bandeira verde. O gato anda e ganha a estrela. Agora, eu toco nele. Pulou! Toco de novo. Pulou outra vez!

[upbeat, encouraging voice] Agora, pula comigo, igual ao gato!

[upbeat, encouraging voice] Agora é a sua vez! Na gaveta amarela, pegue a mãozinha. Na azul, pegue o Pular. Toque na bandeira verde. Depois, toque no gato. Ele pulou? Toque em Verificar projeto.`,
        linhas: [
          OI,
          etapa('Vamos lembrar do seu jogo na mesa.', 'mesa', 'Os dois grupos da outra aula.'),
          etapa(
            'Bandeira verde: o gato anda duas casas,',
            'gato',
            'A mão toca na bandeira verde. O gato anda, encosta na estrela, ganha e a palma toca.',
            'movimento',
          ),
          etapa(
            'E se eu tocar no gato, o que ele faz?',
            'palco',
            'O gato parado ao lado do placar com uma estrela. **Pausa de 3 s.**',
            'escuta',
          ),
          etapa(
            'Toquei, e ele nem se mexeu.',
            'gato',
            'Só depois da pausa, a mão toca no gato da mesa. Ele continua parado.',
          ),
          etapa(
            'Abra a gaveta amarela',
            'gaveta-quando',
            'A gaveta amarela abre. A mão toca na mãozinha, e o Ao tocar vai para o espaço livre, com o gato.',
          ),
          etapa(
            'Ele espera o seu dedo.',
            'bloco-ao-tocar',
            'A mãozinha e o gato, dentro do bloco, ganham um contorno.',
          ),
          etapa(
            'Agora, abra a gaveta azul',
            'gaveta-mover',
            'A gaveta azul abre. A mão toca em Pular, que encaixa embaixo do Ao tocar.',
          ),
          etapa(
            'Primeiro, a bandeira verde.',
            'gato',
            'A mão toca na bandeira verde. O gato anda e ganha a estrela.',
            'movimento',
          ),
          etapa(
            'Agora, eu toco nele.',
            'gato',
            'A mão toca no gato duas vezes. Ele pula em cada toque, e o Ao tocar brilha.',
            'movimento',
          ),
          l(
            'pula comigo, igual ao gato!',
            'conjunto',
            'A Helena pula duas vezes com a criança, com o som do pé no chão. **Pausa de 3 s na fala.**',
            [junto(3)],
            'fundo',
            'brincar junto',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'O grupo do Ao tocar some, e o gato volta ao começo.',
          ),
          etapa(
            'Na gaveta amarela, pegue',
            'gaveta-quando',
            'A mão abre a gaveta amarela e toca na mãozinha.',
          ),
          etapa('Na azul, pegue', 'gaveta-mover', 'A mão abre a gaveta azul e toca em Pular.'),
          etapa(
            'Toque na bandeira verde.',
            'bandeira-verde',
            'A mão toca na bandeira verde, em cima do jogo. O gato anda e ganha a estrela.',
          ),
          etapa('Depois, toque no gato.', 'gato', 'A mão toca no gato da mesa, e ele pula.'),
          VERIFICAR,
        ],
        terminaEm:
          'o gato na mesa 3D e Verificar projeto em destaque, à direita na faixa Objetivos do projeto',
      },
      {
        titulo: 'O jogo é seu',
        elenco: [HELENA, ZAPPY, DEDE, DEBINHA],
        cenario: ESTUDIO,
        objetos: [
          'grupo-comecar',
          'grupo-encostar',
          'grupo-ao-tocar',
          'bloco-pular',
          'gaveta-jeito',
          'bloco-som',
          'menu-de-sons',
          'gaveta-mover',
          'gato',
          'mesa',
          'bandeira-verde',
          'mao-crianca',
          'palco-mesa-3d',
          'botao-enviar',
          'janela-do-envio',
        ],
        fala: `[pleased, lively voice] Olha tudo o que o seu jogo já faz! Quando começa, o gato anda. Quando encosta, ele ganha a estrela. Quando você toca, ele pula.

[engaging, energetic, conversational voice] Agora, quem decide o resto é você! Vou mudar uma coisa só, para você ver como é.

[confident, clear, unhurried voice] Eu toco no Pular, para a próxima peça entrar embaixo dele. Abro a gaveta roxa e toco em Carinha.

[pleased, lively voice] Bandeira verde. E agora, um toque no gato. Pulou e sorriu!

[curious] E se eu quiser outro som? [short pause] Boa ideia, Zappy! É só tocar na palma e escolher outro. Ou pôr mais um Pular!

[curious] Conta para quem está perto de você: o que você quer mudar no seu jogo?

[reassuring, encouraging voice] Mude uma coisa de cada vez e veja como ficou. Se não gostou, muda de novo!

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
            'Agora, quem decide o resto é você!',
            'médio da professora',
            'A Helena perto da câmera, com o Estúdio ao fundo.',
            [h('comemorar')],
            'Estúdio',
            'reconhecer a autoria',
          ),
          etapa(
            'Eu toco no Pular,',
            'bloco-pular',
            'A mão toca no Pular do grupo do Ao tocar. O espaço embaixo dele pulsa.',
          ),
          etapa(
            'Abro a gaveta roxa',
            'gaveta-jeito',
            'A gaveta roxa abre. A mão toca em Carinha, que encaixa embaixo do Pular.',
          ),
          etapa(
            'E agora, um toque no gato.',
            'gato',
            'Depois da bandeira verde, a mão toca no gato da mesa. Ele pula e sorri.',
            'movimento',
          ),
          l(
            'E se eu quiser outro som?',
            'conjunto',
            'O Zappy chega ao lado da Helena e pergunta. Ela olha para ele.',
            [
              [ZAPPY, 'falando'],
              [HELENA, 'olhar'],
            ],
            'fundo',
            'mostrar que o jogo aceita outras ideias',
          ),
          etapa(
            'É só tocar na palma e escolher outro.',
            'bloco-som',
            'A mão toca na palma, dentro do bloco Som, e o menu abre com os outros sons. Ela toca no sino, e ele entra no lugar da palma.',
          ),
          etapa(
            'Ou pôr mais um Pular!',
            'gaveta-mover',
            'A gaveta azul abre, e o Pular ganha um contorno.',
          ),
          l(
            'o que você quer mudar no seu jogo?',
            'médio da professora',
            'A Helena põe a mão na orelha e escuta. **Pausa de 5 s.**',
            [h('escuta', 5)],
            'Estúdio',
            'dizer a própria ideia',
          ),
          etapa(
            'Mude uma coisa de cada vez',
            'bandeira-verde',
            'A mão toca na bandeira verde. O gato anda, ganha a estrela, e agora quem toca na chegada é o sino.',
          ),
          etapa(
            'Agora é a sua vez!',
            'mesa',
            'A mesa volta a ter só os três grupos da criança, sem a Carinha e com a palma.',
          ),
          ...ENVIO,
          l(
            'Este jogo quem fez foi você!',
            'conjunto',
            'A janela fecha. O Zappy, o Dedé e a Debinha comemoram com a Helena.',
            [h('comemorar'), [ZAPPY, 'celebrando'], [DEDE, 'comemorar'], [DEBINHA, 'comemorar']],
            'blocos',
            'fechar o percurso',
          ),
        ],
        terminaEm: 'a Helena, o Zappy, o Dedé e a Debinha comemorando, de frente para a câmera',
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
