/**
 * Os vídeos em flat 2D dos oito cursos da trilha "Criação de Jogos · Explorador" (23/12/2026): a
 * fala e a tela, frase por frase. É a fonte única: o gerador tira daqui os roteiros, os textos para
 * voz, o `cenas.json`, os storyboards e a fala que o manifesto leva.
 *
 * Contrato das cenas: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`. O Estúdio dos
 * vídeos é o do Explorador: as gavetas ficam à vista na coluna da esquerda, com a figura e o
 * nome; a criança escolhe o personagem embaixo do palco e aperta Rodar.
 *
 * Cada clipe é uma lista: um texto entre colchetes abre um parágrafo com o tom da voz; um texto solto
 * é fala sem plano próprio; uma `Batida` é a fala com o que aparece nela. A frase da batida é a âncora,
 * então não se repete no clipe. Régua dos vídeos de montagem: retomar o jogo, explicar cada bloco com
 * o gesto, perguntar, esperar, mostrar o resultado e passar a vez com uma instrução por plano.
 */
import type { ClipeDaAula, LinhaDaCena } from './faixa-faisca-cena-viva-videos'

export const CURSO_DOS_VIDEOS = 'criacao-de-jogos-explorador'
const HELENA = 'helena'
const ZAPPY = 'zappy'
const DEDE = 'dede-crianca'
/** O Dedé de 12 anos, a idade dele na turma do Explorador. O robô explorador já foi gravado com ele. */
const DEDE_12 = 'dede-inventor'
const DEBINHA = 'debinha-crianca'
const ESTUDIO = 'estudio-cena-viva'

const OI = '[upbeat, welcoming voice]'
const ENERGIA = '[engaging, energetic, conversational voice]'
const ANIMA = '[upbeat, encouraging voice]'
const CURIOSA = '[curious]'
const PENSATIVA = '[thoughtful]'
const ALEGRE = '[pleased, lively voice]'
const VIVA = '[interested, animated voice]'
const CALMA = '[confident, clear, unhurried voice]'
const APOIO = '[reassuring, encouraging voice]'

type Pose = LinhaDaCena['poses'][number]
/**
 * `ver`: segundos em que a fala para depois do passo, para a criança ver a mão, o toque e o resultado.
 * `ancora`: só quando a frase se repete no clipe. Ela pode começar no fim da frase anterior.
 */
type Batida = Omit<LinhaDaCena, 'ancora'> & { diz: string; ver?: number; ancora?: string }
type Parte = string | Batida
interface Rascunho {
  titulo: string
  cenario: string
  partes: readonly Parte[]
  terminaEm: string
}

const h = (pose: string, pausaS?: number): Pose =>
  pausaS ? [HELENA, pose, pausaS] : [HELENA, pose]

/** A professora ou os personagens em cena. */
const cena = (
  diz: string,
  imagem: string,
  poses: Pose[],
  funcao: string,
  muda?: [string, string],
  alvo?: string,
): Batida => ({
  diz,
  plano: alvo ? 'próximo' : 'conjunto',
  imagem,
  poses,
  parado: 'cenário',
  funcao,
  ...(muda ? { muda } : {}),
  ...(alvo ? { alvo } : {}),
})
/** O começo de um curso: a Helena se apresenta e o Zappy diz uma frase. */
const abertura = (diz: string, zappy: string): Parte[] => [
  OI,
  {
    diz: 'Oi! Eu sou a Helena.',
    plano: 'médio da professora',
    imagem: 'A Helena no centro, da cintura para cima, acena. O crachá aparece inteiro.',
    poses: [h('aceno')],
    parado: 'cenário',
    funcao: 'vínculo',
  },
  cena(
    diz,
    'O Zappy entra voando, aceso, e para ao lado da Helena.',
    [h('apontar-d'), [ZAPPY, 'saudacao']],
    'apresentar o companheiro',
    ['zappy', 'mover'],
  ),
  cena(
    zappy,
    'O Zappy fala, batendo as asas; a Helena olha para ele.',
    [[ZAPPY, 'falando']],
    'convite',
  ),
]
const vamos = (imagem: string): Parte[] => [
  ANIMA,
  cena('Vamos começar?', `${imagem} **Pausa de 1 s.**`, [h('escuta', 1)], 'chamar a criança'),
]
/** A aula que continua um jogo: a professora cumprimenta antes de o Estúdio aparecer. */
const OI_DE_NOVO: Batida = {
  diz: 'Oi!',
  plano: 'médio da professora',
  imagem:
    'A Helena sozinha, no centro, desde o primeiro quadro. Ela acena. O Estúdio só entra na fala seguinte.',
  poses: [h('aceno')],
  parado: 'parede',
  funcao: 'cumprimentar antes de retomar o jogo',
}
/** Outro tempo de ver, quando o passo pede mais ou menos que o comum. */
const calma = (ver: number, batida: Batida): Batida => ({ ...batida, ver })
/** Uma coisa da tela em destaque. */
const ve = (diz: string, alvo: string, imagem: string): Batida => ({
  diz,
  ver: 2,
  plano: 'detalhe',
  alvo,
  imagem,
  poses: [],
  parado: 'Estúdio',
  funcao: 'ligar a fala ao que está na tela',
  muda: [alvo, 'contorno-progressivo'],
})
/** O resultado no palco. */
const roda = (diz: string, alvo: string, imagem: string): Batida => ({
  diz,
  ver: 2,
  plano: 'próximo',
  alvo,
  imagem,
  poses: [],
  parado: 'Estúdio',
  funcao: 'mostrar o resultado no palco',
  muda: [alvo, 'mover'],
})
/** A pergunta e o tempo de pensar. Nada se mexe. */
const pensa = (diz: string, imagem: string, s = 3): Batida => ({
  diz,
  plano: 'conjunto',
  imagem: `${imagem} **Pausa de ${s} s.**`,
  poses: [h('escuta', s)],
  parado: 'tudo',
  funcao: 'dar tempo de pensar',
})
/**
 * O respiro entre dois passos: a voz para, a ação termina devagar e o resultado fica na tela. A
 * criança vê o que foi feito antes de o próximo passo começar. A velocidade da fala não muda.
 */
const respira = (batida: Batida, s = 1.5): Batida => ({
  ...batida,
  imagem: `${batida.imagem} **Respiro de ${String(s).replace('.', ',')} s na fala:** a ação termina com calma, e o resultado fica na tela.`,
  poses: [...batida.poses, [HELENA, 'escuta', s, true]],
})
/** A criança pensa por 3 s e, ainda sem fala, vê o robô mostrar a resposta. A voz só confirma. */
const pensaETesta = (diz: string, imagem: string, teste: string, s: number): Batida => ({
  ...pensa(diz, ''),
  imagem: `${imagem} **Pausa de ${String(s).replace('.', ',')} s na fala:** por 3 s nada se mexe. Depois, ${teste}`,
  poses: [[HELENA, 'escuta', s, true]],
})
/** O convite para brincar: a fala para, e os personagens fazem o gesto com a criança. */
const brinca = (diz: string, imagem: string, s: number, ...outros: Pose[]): Batida => ({
  diz,
  plano: 'conjunto',
  imagem: `${imagem} **Pausa de ${s} s na fala**, com todos em movimento.`,
  poses: [[HELENA, 'escuta', s, true], ...outros],
  parado: 'cenário',
  funcao: 'brincar junto',
})

// ── os gestos no Estúdio ─────────────────────────────────────────────────────────────────────
const GAVETAS = {
  quando: 'amarela, Quando',
  mover: 'azul, Mover',
  jeito: 'roxa, Jeito',
  som: 'rosa, Som',
  repetir: 'laranja, Repetir e decidir',
  cena: 'verde, Cena',
} as const
const pega = (diz: string, gaveta: keyof typeof GAVETAS, bloco: string, resto = ''): Batida =>
  ve(
    diz,
    `gaveta-${gaveta}`,
    `A mão abre a gaveta ${GAVETAS[gaveta]}, e toca no bloco ${bloco}. ${resto || 'Ele encaixa embaixo do programa.'}`,
  )
const quem = (diz: string, id: string, nome: string): Batida =>
  ve(
    diz,
    `${id}-na-fileira`,
    `Embaixo do palco, na fileira Personagens, a mão toca ${nome}. A miniatura ganha o contorno dourado.`,
  )
const rodar = (diz: string, imagem: string): Batida =>
  ve(diz, 'botao-rodar', `A mão toca em Rodar, o botão verde em cima do palco. ${imagem}`)
/** Com o jogo rodando, tocar num personagem é jogar: para mudar alguém de casa, ele precisa parar. */
const comeco = (diz: string, imagem: string): Batida =>
  ve(
    diz,
    'botao-comeco',
    `A mão toca em Começo, o botão azul em cima do palco, ao lado de Parar. ${imagem}`,
  )
const VERIFICAR: Batida = {
  diz: 'Toque em Verificar projeto.',
  plano: 'próximo',
  alvo: 'botao-verificar',
  imagem:
    'A câmera acompanha a mão até Verificar projeto, à direita na faixa Objetivos do projeto, embaixo do editor. A mão toca o botão.',
  poses: [],
  parado: 'Estúdio',
  funcao: 'como terminar a parte',
  muda: ['botao-verificar', 'contorno-progressivo'],
}
/** A vez da criança: a mesa volta ao que ela tem, e cada instrução tem o seu plano. */
const vez = (mesa: string, ...passos: Parte[]): Parte[] => [
  ANIMA,
  calma(1, ve('Agora é a sua vez!', 'mesa', mesa)),
  ...passos,
  'Funcionou?',
  VERIFICAR,
]
const ENVIO: Parte[] = [
  {
    diz: 'Quando gostar do resultado, toque em Enviar meu projeto.',
    plano: 'próximo',
    alvo: 'botao-enviar',
    imagem:
      'A câmera aproxima a barra superior do Estúdio, com os botões vizinhos à vista. A mão toca Enviar meu projeto, ao lado de Reduzir.',
    poses: [],
    parado: 'Estúdio',
    funcao: 'como terminar o curso',
    muda: ['botao-enviar', 'contorno-progressivo'],
  },
  {
    diz: 'Depois, toque em Enviar.',
    plano: 'próximo',
    alvo: 'janela-do-envio',
    imagem:
      'Na janela de confirmação, a mão toca Enviar. O recado, que é opcional, fica vazio e sem destaque.',
    poses: [],
    parado: 'Estúdio, atrás da janela',
    funcao: 'mandar o jogo',
    muda: ['botao-confirmar', 'contorno-progressivo'],
  },
]
/** O envio com a pergunta da janela do Explorador, que é opcional. */
const ENVIO_COM_PERGUNTA: Batida[] = [
  ENVIO[0] as Batida,
  {
    diz: 'Se quiser, conte como foi montar o seu jogo.',
    plano: 'próximo',
    alvo: 'janela-do-envio',
    imagem:
      'A janela de confirmação abre com a pergunta “Como foi montar o seu jogo?” e a caixinha. A pergunta ganha um contorno. O botão Falar, que só existe com autorização da família, fica sem destaque.',
    poses: [],
    parado: 'Estúdio, atrás da janela',
    funcao: 'contar só se quiser',
    muda: ['pergunta-do-envio', 'contorno-progressivo'],
  },
  {
    ...(ENVIO[1] as Batida),
    imagem: 'Na janela de confirmação, a mão toca Enviar, com a caixinha ainda vazia.',
  },
]
/** O fim do curso: o Estúdio sai e a turma comemora. */
const festa = (diz: string, dede = DEDE): Batida =>
  cena(
    diz,
    'A janela fecha. A Helena, o Dedé e a Debinha comemoram de frente para a câmera.',
    [h('comemorar'), [dede, 'comemorar'], [DEBINHA, 'comemorar']],
    'fechar o curso',
  )
const FIM_VERIFICAR =
  'o resultado no palco e Verificar projeto em destaque, à direita na faixa Objetivos do projeto'
const FIM_FESTA = 'a Helena, o Dedé e a Debinha comemorando, de frente para a câmera'
const montagem = (titulo: string, ...partes: Parte[]): Rascunho => ({
  titulo,
  cenario: ESTUDIO,
  partes,
  terminaEm: FIM_VERIFICAR,
})
const doSeuJeito = (titulo: string, ...partes: Parte[]): Rascunho => ({
  titulo,
  cenario: ESTUDIO,
  partes,
  terminaEm: FIM_FESTA,
})

const AULAS: readonly { slug: string; clipes: readonly Rascunho[] }[] = [
  {
    slug: 'o-robo-explorador',
    clipes: [
      {
        titulo: 'O caminho mais esperto',
        cenario: 'corredor-da-escola',
        terminaEm: 'o jogo parado, com o contorno no robô e a bandeira verde à vista',
        partes: [
          ...abertura('Este é o Zappy, o vaga-lume.', 'Hoje eu quero ajudar um robô!'),
          ENERGIA,
          cena(
            'Você vai montar um jogo em que um robô atravessa a floresta e chega ao foguete.',
            'O palco do jogo entra ao lado da Helena: o robô, o cachorro no meio e o foguete.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-floresta', 'aparecer'],
          ),
          ...vamos('O palco sai. A Helena sorri para a câmera.'),
          VIVA,
          cena(
            'Olha o Dedé: ele quer chegar até a porta.',
            'O Dedé numa ponta do corredor, a porta na outra. Uma poça no meio do piso de quadrados.',
            [[DEDE_12, 'apontar-d']],
            'situar',
            ['porta', 'contorno-progressivo'],
          ),
          CURIOSA,
          pensa(
            'Tem uma poça bem no meio. Por onde ele passa?',
            'O Dedé olha para a poça e pensa. Nenhum caminho aparece no chão.',
          ),
          ALEGRE,
          cena(
            'Boa: ele dá a volta!',
            'O Dedé aponta para o lado da poça, perto da câmera.',
            [[DEDE_12, 'comemorar']],
            'confirmar a ideia da criança',
          ),
          respira(
            cena(
              'Um passo para o lado, três para a frente e um de volta.',
              'O Dedé contorna a poça, um quadrado por vez. Uma seta fica no chão a cada passo.',
              [[DEDE_12, 'andar']],
              'mostrar o desvio',
              [DEDE_12, 'trajeto'],
            ),
            2,
          ),
          VIVA,
          respira(
            ve(
              'No jogo, um cachorro está bem no caminho do robô.',
              'cachorro',
              'O palco do jogo pronto em cheio. O robô parado, o cachorro no meio, o foguete no fim.',
            ),
            1,
          ),
          'Este jogo já está pronto, com o caminho planejado.',
          ANIMA,
          respira(
            ve(
              'Toque na bandeira verde.',
              'botao-rodar',
              'A bandeira verde, em cima do palco, ganha um contorno, e o dedo toca nela. O jogo pronto não escreve o nome do botão.',
            ),
            1.5,
          ),
          roda(
            'Siga o robô com o dedo e descubra por onde ele passa.',
            'robo',
            'O jogo pronto roda: o robô sobe, passa por cima do cachorro, desce no foguete, e as palmas tocam. O dedo segue junto.',
          ),
        ],
      },
      montagem(
        'A primeira ordem',
        ALEGRE,
        OI_DE_NOVO,
        respira(
          roda(
            'Lembra do robô que deu a volta no cachorro?',
            'robo',
            'O jogo pronto da primeira parte: o robô passa por cima do cachorro e chega ao foguete.',
          ),
          1.5,
        ),
        ve(
          'Agora vamos montar o nosso jogo, e quem dá as ordens é você.',
          'mesa',
          'O Estúdio da aula, com a mesa vazia.',
        ),
        CALMA,
        respira(
          ve(
            'Os blocos de um lado e o jogo do outro!',
            'mesa',
            'O Estúdio já ocupa a tela: a coluna das gavetas, a mesa vazia no meio e o palco à direita. A câmera vai até o palco.',
          ),
          1.5,
        ),
        respira(
          ve(
            'Os blocos moram nestas gavetas coloridas.',
            'gavetas',
            'As gavetas da coluna da esquerda ganham um contorno, uma de cada vez: Quando, Mover e Som. Ninguém toca nelas.',
          ),
          1,
        ),
        respira(
          pega(
            'O primeiro bloco é o Começar, na gaveta amarela.',
            'quando',
            'Começar',
            'Ele aparece na mesa, com o robô dentro.',
          ),
          1.8,
        ),
        respira(
          ve(
            'Olha o robô dentro dele: as ordens são para o robô.',
            'bloco-comecar',
            'A câmera aproxima o bloco, e o robô ganha um contorno.',
          ),
          1,
        ),
        CALMA,
        respira(pega('Na gaveta azul mora o Andar.', 'mover', 'Andar'), 2),
        respira(
          ve('A seta diz para que lado.', 'seta-do-andar', 'A seta do bloco ganha um contorno.'),
          1,
        ),
        respira(
          ve(
            'O número diz quantas casas.',
            'numero-do-andar',
            'O número 1 do bloco ganha um contorno.',
          ),
          1,
        ),
        respira(
          ve(
            'Cada quadrado do jogo é uma casa.',
            'palco-floresta',
            'O palco de perto. Algumas casas da grade ganham um contorno, uma de cada vez.',
          ),
          1.5,
        ),
        CURIOSA,
        pensa(
          'O cachorro está logo ali na frente. Para que lado o robô vai primeiro?',
          'O palco com o robô parado. Nenhuma seta aparece.',
        ),
        ALEGRE,
        respira(
          ve(
            'Eu escolho para cima!',
            'menu-de-setas',
            'A mão toca na seta do bloco. A cruz de setas abre, e ela toca na que aponta para cima.',
          ),
          2.5,
        ),
        respira(rodar('Rodar!', 'O robô sobe uma casa.'), 1.5),
        respira(
          roda('O robô subiu uma casa.', 'robo', 'O robô na casa de cima, com um contorno.'),
          1,
        ),
        ANIMA,
        ve(
          'Agora é a sua vez!',
          'mesa',
          'A mesa volta a ficar vazia, e o robô volta ao começo, como no jogo da criança.',
        ),
        respira(
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          1.8,
        ),
        respira(pega('Na azul, toque no Andar.', 'mover', 'Andar'), 1.8),
        respira(
          ve(
            'Mude a seta para cima.',
            'menu-de-setas',
            'A mão toca na seta do bloco e escolhe a que aponta para cima.',
          ),
          2.2,
        ),
        respira(rodar('Aperte Rodar, a bandeira verde.', 'O robô sobe uma casa.'), 1.8),
        respira(ve('O robô subiu?', 'robo', 'O robô uma casa acima, no palco de perto.'), 1),
        VERIFICAR,
      ),
      montagem(
        'Por cima do cachorro',
        ALEGRE,
        OI_DE_NOVO,
        respira(
          ve(
            'O nosso robô já sobe uma casa.',
            'palco-floresta',
            'O Estúdio com o Começar e o primeiro Andar. O robô está uma casa acima, com o cachorro mais à frente.',
          ),
          1,
        ),
        VIVA,
        respira(
          ve(
            'Agora ele vai passar por cima do cachorro e parar em cima do foguete.',
            'palco-floresta',
            'O palco de perto. O cachorro ganha um contorno e, depois, a casa em cima do foguete.',
          ),
          1,
        ),
        CALMA,
        respira(
          pega(
            'Eu pego outro Andar, e ele encaixa embaixo do primeiro.',
            'mover',
            'Andar',
            'Os dois Andar ficam um embaixo do outro.',
          ),
          1.2,
        ),
        respira(
          ve(
            'O robô lê de cima para baixo: primeiro sobe, depois vai para o lado.',
            'grupo-comecar',
            'Um contorno passa pelos dois Andar, um de cada vez, de cima para baixo.',
          ),
          1,
        ),
        CURIOSA,
        pensaETesta(
          'Se eu deixar o número um, onde ele para?',
          'O robô no começo. O bloco mostra a seta para a direita e o número 1.',
          'a mão toca em Rodar. O robô sobe, anda uma casa e para antes do cachorro.',
          5.6,
        ),
        respira(
          roda(
            'Uma casa só. Ainda está longe!',
            'robo',
            'O robô parado antes do cachorro, com um contorno. O foguete ganha outro.',
          ),
          1.2,
        ),
        ANIMA,
        respira(
          ve(
            'Vamos contar as casas até o foguete. Conte comigo!',
            'palco-floresta',
            'O palco de perto, com o robô na primeira casa e a mão ao lado dele.',
          ),
          1,
        ),
        respira(
          ve(
            'Um... dois... três... quatro!',
            'palco-floresta',
            'O dedo toca em uma casa a cada palavra. Ela acende e mostra o número dela: 1, 2, 3 e 4.',
          ),
          1.5,
        ),
        CALMA,
        respira(
          ve(
            'São quatro casas.',
            'palco-floresta',
            'As quatro casas continuam acesas, com os números.',
          ),
          1,
        ),
        respira(
          ve(
            'Eu toco no número e escolho o quatro.',
            'menu-de-casas',
            'A mão toca no número do segundo Andar. O menu abre, ela toca no 4, e o bloco mostra o 4.',
          ),
          2,
        ),
        respira(rodar('Rodar!', 'O robô sobe uma casa.'), 1.5),
        respira(
          roda('Um, dois, três, quatro!', 'robo', 'O robô anda uma casa a cada palavra.'),
          0.8,
        ),
        respira(
          roda(
            'Ele parou em cima do foguete!',
            'robo',
            'O robô em cima do foguete, com um contorno.',
          ),
          1.2,
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'O segundo Andar some, como na mesa da criança.'),
        respira(pega('Na gaveta azul, toque no Andar.', 'mover', 'Andar'), 1.8),
        respira(
          ve(
            'Conte as casas: um, dois, três, quatro.',
            'palco-floresta',
            'O dedo toca em cada casa outra vez, e o número dela aparece.',
          ),
          1.5,
        ),
        respira(
          ve(
            'Toque no número.',
            'numero-do-andar',
            'A mão toca no número do bloco, e o menu abre.',
          ),
          1.2,
        ),
        respira(
          ve('Escolha o quatro.', 'menu-de-casas', 'A mão toca no 4, e o bloco mostra o 4.'),
          1.8,
        ),
        respira(rodar('Aperte Rodar.', 'O robô sobe e anda as quatro casas.'), 2.9),
        respira(
          ve(
            'Ele parou em cima do foguete?',
            'casa-em-cima-do-foguete',
            'O robô em cima do foguete, com um contorno.',
          ),
          1,
        ),
        VERIFICAR,
      ),
      montagem(
        'A chegada',
        ALEGRE,
        OI_DE_NOVO,
        respira(
          ve(
            'O nosso robô já para bem em cima do foguete.',
            'palco-floresta',
            'O Estúdio com os dois Andar. O robô está uma casa acima do foguete, e o cachorro continua no lugar dele.',
          ),
          1,
        ),
        CURIOSA,
        pensa(
          'Que ordem falta para ele chegar?',
          'O palco de perto, com o robô e o foguete embaixo dele. Nenhuma seta aparece.',
        ),
        CALMA,
        respira(pega('Falta descer. Mais um Andar!', 'mover', 'Andar'), 2),
        respira(
          ve(
            'Desta vez, a seta aponta para baixo.',
            'menu-de-setas',
            'A mão toca na seta do terceiro Andar e escolhe a que aponta para baixo.',
          ),
          2,
        ),
        VIVA,
        respira(
          pega(
            'E na gaveta rosa tem o Som, para comemorar a chegada.',
            'som',
            'Som',
            'Ele encaixa embaixo do último Andar.',
          ),
          1.8,
        ),
        respira(rodar('Rodar!', 'O jogo começa, com o robô na primeira casa.'), 1),
        respira(
          roda(
            'Subiu, passou,',
            'robo',
            'O robô sobe e, depois, passa por cima do cachorro, uma casa por vez.',
          ),
          1.6,
        ),
        respira(
          roda('desceu e tocou.', 'robo', 'O robô desce no foguete, e as palmas tocam.'),
          1.2,
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'Os dois últimos blocos somem, como na mesa da criança.'),
        respira(pega('Na gaveta azul, toque no Andar.', 'mover', 'Andar'), 1.8),
        respira(
          ve(
            'Mude a seta para baixo.',
            'menu-de-setas',
            'A mão toca na seta do bloco novo e escolhe a que aponta para baixo.',
          ),
          2,
        ),
        respira(pega('Na gaveta rosa, toque no Som.', 'som', 'Som'), 1.8),
        respira(rodar('Aperte Rodar.', 'O robô chega ao foguete, e o som toca.'), 2.9),
        respira(ve('Ele chegou e tocou?', 'robo', 'O robô com o foguete, no palco de perto.'), 1),
        VERIFICAR,
      ),
      doSeuJeito(
        'O caminho do seu jeito',
        ALEGRE,
        OI_DE_NOVO,
        respira(
          ve(
            'O seu robô chega ao foguete!',
            'palco-floresta',
            'O Estúdio com o programa inteiro. O robô está com o foguete, no fim do caminho.',
          ),
          1,
        ),
        VIVA,
        respira(
          ve(
            'Agora é você quem vai escolher o lugar do foguete!',
            'foguete',
            'O foguete ganha um contorno.',
          ),
          1,
        ),
        CALMA,
        respira(
          ve('Olhe primeiro como eu faço.', 'mesa', 'A Helena ao lado do Estúdio aponta para ele.'),
          1,
        ),
        respira(
          comeco('Eu toco em Começo.', 'O robô volta para a primeira casa, e o jogo para.'),
          1.5,
        ),
        respira(
          ve(
            'Depois, levo o foguete com o dedo.',
            'foguete',
            'Com o jogo parado, a mão segura o foguete e leva uma casa para trás.',
          ),
          1.5,
        ),
        respira(
          ve(
            'Eu vou deixar nesta casa.',
            'foguete',
            'A casa nova do foguete acende, com um contorno.',
          ),
          1.2,
        ),
        VIVA,
        respira(
          ve(
            'Mas, no seu jogo, você pode escolher a casa que quiser!',
            'palco-floresta',
            'Outras casas livres acendem, uma de cada vez: no chão e no alto. O foguete continua na casa da Helena.',
          ),
          2.2,
        ),
        CURIOSA,
        pensaETesta(
          'O programa continua igual. O robô chega?',
          'O foguete na casa nova, o robô no começo e o programa de antes na mesa.',
          'a mão toca em Rodar, e o robô faz o caminho antigo. Ele para uma casa depois do foguete.',
          7,
        ),
        respira(
          roda(
            'Ele passou do foguete!',
            'robo',
            'O robô parado uma casa depois do foguete, com um contorno. Então a mão toca em Começo, e ele volta para a primeira casa.',
          ),
          2.8,
        ),
        APOIO,
        respira(
          ve(
            'Errar faz parte! Vamos contar de novo: um... dois... três!',
            'palco-floresta',
            'O dedo toca em uma casa a cada palavra, e o número dela aparece: 1, 2 e 3.',
          ),
          1.5,
        ),
        CALMA,
        respira(
          ve(
            'Agora são três casas.',
            'palco-floresta',
            'As três casas continuam acesas, com os números.',
          ),
          1,
        ),
        respira(
          ve(
            'Eu toco no número e escolho o três.',
            'menu-de-casas',
            'A mão toca no número 4 do segundo Andar. O menu abre, ela toca no 3, e o bloco mostra o 3.',
          ),
          2,
        ),
        respira(
          {
            ...rodar('Rodar!', 'O robô anda três casas e desce no foguete.'),
            ancora: 'três. Rodar!',
          },
          2.9,
        ),
        respira(roda('Agora chegou!', 'robo', 'O robô com o foguete, com um contorno.'), 1.2),
        ANIMA,
        respira(
          ve(
            'Agora é a sua vez!',
            'mesa',
            'O foguete volta ao lugar de antes, e o número volta a 4, como no jogo da criança.',
          ),
          1,
        ),
        respira(
          comeco('Toque em Começo, o botão azul.', 'O robô volta para a primeira casa.'),
          1.5,
        ),
        respira(
          ve(
            'Leve o foguete com o dedo para a casa que você quiser.',
            'foguete',
            'A mão leva o foguete para a mesma casa que a Helena escolheu antes.',
          ),
          1.8,
        ),
        respira(
          ve(
            'Pode ser a mesma casa que eu escolhi ou outra.',
            'palco-floresta',
            'A casa do foguete acende. Depois, as outras casas livres acendem, as mesmas de antes.',
          ),
          2,
        ),
        respira(rodar('Aperte Rodar.', 'O robô passa do foguete, como antes.'), 2.9),
        CALMA,
        respira(
          ve(
            'Se ele não chegar, conte as casas até o foguete.',
            'palco-floresta',
            'O robô volta para a primeira casa. O dedo toca em uma casa de cada vez, e os números 1, 2 e 3 aparecem.',
          ),
          3.2,
        ),
        respira(
          ve(
            'Depois, mude o número ou a seta.',
            'menu-de-casas',
            'O número e a seta ganham um contorno, um de cada vez. A mão toca no número 4 e escolhe o 3.',
          ),
          2.8,
        ),
        respira(rodar('Rode de novo!', 'O robô anda três casas e desce no foguete.'), 2.9),
        VIVA,
        respira(
          pega(
            'Se quiser um desafio extra, abra a gaveta azul e toque no Pular.',
            'mover',
            'Pular',
            'Ele encaixa embaixo do Som.',
          ),
          2,
        ),
        respira(
          rodar(
            'Aperte Rodar, e o robô comemora!',
            'O robô chega ao foguete, as palmas tocam, e ele pula.',
          ),
          4,
        ),
        ANIMA,
        ...ENVIO_COM_PERGUNTA.map((parte) => respira(parte, 1.6)),
        ALEGRE,
        festa('Este caminho quem planejou foi você!', DEDE_12),
      ),
    ],
  },
  {
    slug: 'cade-o-passaro',
    clipes: [
      {
        titulo: 'Cada um do seu jeito',
        cenario: 'sala-do-clube',
        terminaEm: 'o jogo pronto, com um contorno no cachorro e outro no pássaro',
        partes: [
          ...abertura('O Zappy também veio.', 'Eu adoro brincar de esconder!'),
          ENERGIA,
          cena(
            'Você vai montar um jogo com um cachorro que responde e um pássaro que some e aparece.',
            'O palco entra ao lado da Helena, com o cachorro e o pássaro.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-floresta', 'aparecer'],
          ),
          ...vamos('O palco sai. A Helena olha para a câmera.'),
          VIVA,
          calma(
            2,
            cena(
              'O Dedé e a Debinha fizeram um combinado: cada um tem a sua plaquinha.',
              'O Dedé está ao lado de uma plaquinha com um sapato; a Debinha, ao lado de uma com uma mão aberta. Cada plaquinha fica em pé, no chão.',
              [
                [DEDE, 'apresentar'],
                [DEBINHA, 'apresentar'],
              ],
              'situar o combinado',
            ),
          ),
          ALEGRE,
          calma(
            2,
            cena(
              'Eu toco no sapato, e o Dedé pula.',
              'A mão toca na plaquinha do sapato. O Dedé pula. A Debinha continua parada.',
              [h('apontar-e'), [DEDE, 'pular']],
              'uma resposta',
              ['plaquinha-do-sapato', 'contorno-progressivo'],
            ),
          ),
          CURIOSA,
          pensa(
            'E se eu tocar na mão aberta, quem responde?',
            'A mão para perto da plaquinha da mão aberta, sem tocar. As crianças esperam.',
          ),
          ALEGRE,
          calma(
            2,
            cena(
              'A Debinha bate palma, e o Dedé fica quieto.',
              'A mão toca na plaquinha. A Debinha bate palma. O Dedé fica parado e sorri.',
              [
                [DEBINHA, 'palma'],
                [DEDE, 'repouso'],
              ],
              'só um responde',
              ['plaquinha-da-mao', 'contorno-progressivo'],
            ),
          ),
          VIVA,
          'No jogo é igual: cada personagem tem a sua resposta.',
          ANIMA,
          calma(
            1,
            ve(
              'Toque na bandeira verde',
              'botao-rodar',
              'O palco do jogo pronto. A mão toca na bandeira verde, e o pássaro some.',
            ),
          ),
          ve(
            'e espere o pássaro voltar.',
            'palco-floresta',
            'O palco só com o cachorro. O pássaro aparece de novo na mesma casa.',
          ),
          ve(
            'Depois, toque no cachorro e no pássaro.',
            'palco-floresta',
            'Um contorno passa pelo cachorro e pelo pássaro.',
          ),
        ],
      },
      montagem(
        'O cachorro responde',
        ALEGRE,
        ve(
          'Vamos montar o nosso, começando pelo cachorro.',
          'palco-floresta',
          'O palco com o cachorro e o pássaro. A mesa está vazia.',
        ),
        CALMA,
        quem('Primeiro, eu escolho quem vai responder.', 'cachorro', 'no cachorro'),
        calma(
          3,
          pega(
            'Este é o Ao tocar: ele espera um toque no personagem.',
            'quando',
            'Ao tocar',
            'O bloco aparece na mesa, com o cachorro dentro.',
          ),
        ),
        calma(3, pega('E este é o Som.', 'som', 'Som')),
        calma(
          1,
          ve(
            'Eu posso escolher o som:',
            'menu-de-sons',
            'A mão toca na figura do Som, e o menu abre.',
          ),
        ),
        calma(1.2, ve('palma,', 'menu-de-sons', 'A palma ganha um contorno, e o som dela toca.')),
        calma(1.2, ve('sino,', 'menu-de-sons', 'O sino ganha um contorno, e o som dele toca.')),
        calma(
          1.2,
          ve('bichinho.', 'menu-de-sons', 'O bichinho ganha um contorno, e o som dele toca.'),
        ),
        calma(
          1,
          ve(
            'Eu vou deixar a palma.',
            'menu-de-sons',
            'A palma ganha um contorno, e a mão aponta para ela. O menu continua aberto.',
          ),
        ),
        ve(
          'No seu jogo, você pode escolher o som que quiser!',
          'menu-de-sons',
          'As três figuras do menu, palma, sino e bichinho, ganham um contorno juntas. Depois, a mão toca na palma, o menu fecha, e o bloco continua com a palma.',
        ),
        CURIOSA,
        pensa(
          'Eu apertei Rodar. O cachorro já faz o som?',
          'O jogo está rodando, e o cachorro está parado. Rodar ficou apagado, e a pílula diz Rodando.',
        ),
        roda(
          'Ainda não! Ele espera o meu toque.',
          'cachorro',
          'A mão toca no cachorro, e só então as ondas de som saem dele.',
        ),
        ...vez(
          'A mesa volta a ficar vazia.',
          quem('Escolha o cachorro.', 'cachorro', 'no cachorro'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na gaveta rosa, toque no Som.', 'som', 'Som'),
          ve(
            'Pode ser a palma ou outro som.',
            'campo-som',
            'O bloco mostra a palma. A figura do Som ganha um contorno.',
          ),
          rodar('Aperte Rodar.', 'O jogo começa, e nada acontece ainda.'),
          ve(
            'Depois, toque no cachorro.',
            'cachorro',
            'A mão toca no cachorro, no palco, e o som sai.',
          ),
        ),
      ),
      montagem(
        'O pássaro também responde',
        ALEGRE,
        ve(
          'O cachorro já tem o programa dele.',
          'grupo-ao-tocar',
          'O programa do cachorro com um contorno.',
        ),
        CURIOSA,
        pensa(
          'Se eu tocar no pássaro agora, acontece alguma coisa?',
          'O jogo rodando. A mão para perto do pássaro, sem tocar.',
        ),
        roda('Nada!', 'passaro', 'A mão toca no pássaro. Ele continua parado.'),
        ve(
          'O pássaro ainda não tem programa.',
          'mesa',
          'A mesa só tem o programa do cachorro. O lugar embaixo dele está vazio.',
        ),
        CALMA,
        quem('Por isso, eu escolho o pássaro antes de pegar o bloco.', 'passaro', 'no pássaro'),
        calma(
          3,
          pega(
            'Pego outro Ao tocar, e olha quem está dentro dele!',
            'quando',
            'Ao tocar',
            'Um segundo Ao tocar aparece na mesa, embaixo do programa do cachorro e separado dele, com o pássaro dentro.',
          ),
        ),
        calma(
          3,
          pega('Embaixo, o Pular.', 'mover', 'Pular', 'Ele encaixa no programa do pássaro.'),
        ),
        calma(
          3,
          roda(
            'Agora os dois respondem, cada um do seu jeito.',
            'passaro',
            'A mão toca em Rodar. Toca no pássaro, e ele pula. Toca no cachorro, e o som sai.',
          ),
        ),
        ...vez(
          'O programa do pássaro some. O do cachorro fica.',
          quem('Escolha o pássaro.', 'passaro', 'no pássaro'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece embaixo do programa do cachorro.',
          ),
          pega('Na gaveta azul, toque no Pular.', 'mover', 'Pular'),
          rodar('Aperte Rodar.', 'O jogo começa.'),
          calma(
            3,
            ve(
              'Depois, toque nos dois.',
              'palco-floresta',
              'A mão toca no pássaro e, depois, no cachorro.',
            ),
          ),
        ),
      ),
      montagem(
        'O pássaro some',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O nosso jogo já responde ao toque.',
          'palco-floresta',
          'O Estúdio entra com os dois programas prontos. A mão toca nos dois, e eles respondem.',
        ),
        VIVA,
        cena(
          'Agora o pássaro vai brincar de esconder!',
          'O Dedé e a Debinha aparecem ao lado do palco. A Debinha cobre os olhos com as mãos.',
          [
            [DEDE, 'comemorar'],
            [DEBINHA, 'cobrir-os-olhos'],
          ],
          'a ideia nova',
        ),
        CALMA,
        quem('Escolho o pássaro.', 'passaro', 'no pássaro'),
        pega(
          'Pego o Começar, porque ele some assim que o jogo começa.',
          'quando',
          'Começar',
          'O bloco aparece na mesa, com o pássaro dentro.',
        ),
        pega('Na gaveta roxa está o Aparecer.', 'jeito', 'Aparecer'),
        ve(
          'O olho aberto mostra. O olho riscado esconde.',
          'menu-de-aparecer',
          'O menu do bloco abre, com as duas figuras. A mão escolhe o olho riscado, e a palavra vira Sumir.',
        ),
        roda('Rodar! Sumiu!', 'passaro', 'A mão toca em Rodar. O pássaro some do palco.'),
        CURIOSA,
        pensa(
          'E agora, ele volta sozinho?',
          'O palco só com o cachorro. A casa do pássaro continua vazia.',
        ),
        PENSATIVA,
        roda(
          'Não voltou. O programa acabou no sumir.',
          'grupo-comecar',
          'A câmera desce até o fim do programa: não há nenhum bloco embaixo do Sumir.',
        ),
        'Daqui a pouco a gente resolve!',
        ...vez(
          'O programa novo some. Os dois de antes ficam.',
          quem('Escolha o pássaro.', 'passaro', 'no pássaro'),
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na gaveta roxa, toque no Aparecer.', 'jeito', 'Aparecer'),
          ve(
            'Mude para o olho riscado.',
            'menu-de-aparecer',
            'A mão toca no olho do bloco e escolhe o riscado.',
          ),
          rodar('Aperte Rodar.', 'O pássaro some.'),
        ),
      ),
      montagem(
        'E aparece de novo',
        PENSATIVA,
        ve(
          'O pássaro sumiu e não voltou.',
          'palco-floresta',
          'O palco só com o cachorro. A Debinha espia pela beirada.',
        ),
        CURIOSA,
        pensa(
          'Que bloco faz ele voltar?',
          'O programa do pássaro com um lugar vazio embaixo do Sumir.',
        ),
        CALMA,
        ve(
          'Outro Aparecer, com o olho aberto! Mas antes ele precisa esperar.',
          'grupo-comecar',
          'O lugar vazio embaixo do Sumir se divide em dois.',
        ),
        pega(
          'Este bloco com o reloginho é o Esperar.',
          'repetir',
          'Esperar',
          'Ele encaixa embaixo do Sumir.',
        ),
        pega('E agora, o Aparecer.', 'jeito', 'Aparecer', 'Ele encaixa no fim, com o olho aberto.'),
        ENERGIA,
        roda(
          'Rodar! Sumiu…',
          'passaro',
          'A mão toca em Rodar. O pássaro some. O Esperar acende na mesa.',
        ),
        roda('Apareceu!', 'passaro', 'O pássaro volta para a mesma casa. O Aparecer acende.'),
        ...vez(
          'Os dois últimos blocos somem. O Sumir fica.',
          ve(
            'Primeiro, toque no bloco de sumir.',
            'bloco-sumir',
            'A mão toca no Sumir. O contorno mostra que os próximos blocos vão para esse programa.',
          ),
          pega('Na gaveta laranja, toque no Esperar.', 'repetir', 'Esperar'),
          pega('Na gaveta roxa, toque no Aparecer.', 'jeito', 'Aparecer'),
          rodar('Aperte Rodar.', 'O pássaro some, espera e aparece.'),
        ),
      ),
      doSeuJeito(
        'O susto do seu jeito',
        ALEGRE,
        ve('O esconde-esconde está pronto!', 'palco-floresta', 'O pássaro some, espera e aparece.'),
        cena(
          'Eu levo o maior susto!',
          'A Debinha, ao lado do palco, dá um pulinho para trás e ri.',
          [
            [DEBINHA, 'falando'],
            [DEDE, 'surpresa'],
          ],
          'reação de criança',
        ),
        CALMA,
        'O pássaro também pode mostrar o que sente.',
        ve(
          'Eu toco no Pular do pássaro.',
          'bloco-pular',
          'A mão toca no Pular. O contorno mostra que o próximo bloco vai embaixo dele.',
        ),
        pega(
          'Abro a gaveta roxa e pego a Carinha.',
          'jeito',
          'Carinha',
          'Ela encaixa embaixo do Pular.',
        ),
        ve(
          'E escolho a cara de surpresa.',
          'menu-de-carinhas',
          'A mão toca na figura da Carinha. O menu abre, e ela escolhe a surpresa.',
        ),
        ve(
          'E no Esperar, eu escolho se é pouco ou bastante tempo.',
          'menu-de-esperar',
          'O menu do Esperar abre, com Pouco, Mais e Bastante.',
        ),
        CURIOSA,
        pensa(
          'Com bastante tempo, o susto fica maior ou menor?',
          'O menu do Esperar aberto. O palco está sem o pássaro.',
        ),
        VIVA,
        'Experimente dos dois jeitos!',
        ve(
          'Se quiser um desafio extra, faça o pássaro aparecer em outro lugar.',
          'grupo-comecar',
          'O espaço entre o Esperar e o Aparecer ganha um contorno. Nenhum bloco entra.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'A Carinha some, como na mesa da criança.'),
        ve(
          'Toque no Pular do pássaro.',
          'bloco-pular',
          'A mão toca no Pular, no programa do pássaro.',
        ),
        pega('Na gaveta roxa, toque na Carinha.', 'jeito', 'Carinha'),
        ve(
          'Escolha a carinha que você quiser.',
          'menu-de-carinhas',
          'O menu da Carinha abre, e o contorno passa por todas as figuras.',
        ),
        rodar('Aperte Rodar e espere o pássaro voltar.', 'O pássaro some, espera e aparece.'),
        ve(
          'Depois, toque nele!',
          'passaro',
          'A mão toca no pássaro. Ele pula e mostra a carinha que a criança escolheu.',
        ),
        ...ENVIO,
        ALEGRE,
        festa('Este esconde-esconde quem fez foi você!'),
      ),
    ],
  },
  {
    slug: 'o-peixe-vai-e-volta',
    clipes: [
      {
        titulo: 'De novo e uma vez só',
        cenario: 'sala-de-dancar',
        terminaEm: 'o peixe parado na lagoa e o contorno em Rodar',
        partes: [
          ...abertura('O Zappy está animado.', 'Hoje tem música, e eu vou dançar!'),
          ENERGIA,
          cena(
            'Você vai montar um peixe que nada para lá e para cá e termina com uma música.',
            'O palco da lagoa entra ao lado da Helena, com o peixe.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-lagoa', 'aparecer'],
          ),
          ...vamos('O palco sai. A sala tem espaço livre no chão.'),
          VIVA,
          brinca(
            'Dance com a gente: um passo para lá e um passo para cá!',
            'A Helena, o Dedé e a Debinha dão um passo para a direita e um para a esquerda.',
            4,
            [DEDE, 'dancar'],
            [DEBINHA, 'dancar'],
          ),
          ALEGRE,
          cena(
            'De novo! E, no fim, uma palma só.',
            'Eles repetem os dois passos e batem uma palma juntos.',
            [h('palma'), [DEDE, 'palma'], [DEBINHA, 'palma']],
            'o que repete e o que acontece uma vez',
            ['passos-da-danca', 'contar'],
          ),
          CURIOSA,
          pensa(
            'O que a gente repetiu: o passo ou a palma?',
            'No chão, as pegadas de um lado e o desenho de uma palma do outro. Todos esperam.',
          ),
          ALEGRE,
          cena(
            'O passo! A palma foi só no final.',
            'As pegadas se copiam. O desenho da palma continua um só.',
            [h('apresentar')],
            'separar dentro e fora',
            ['passos-da-danca', 'copiar'],
          ),
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'O jogo pronto em cheio. A mão toca na bandeira verde.',
          ),
          ve(
            'Conte nos dedos quantas vezes o peixe vai e volta.',
            'peixe',
            'O jogo pronto roda: o peixe vai e volta duas vezes e toca as duas notas no fim.',
          ),
        ],
      },
      montagem(
        'O bloco que repete',
        ALEGRE,
        ve(
          'Este é o nosso peixe, e a mesa está vazia.',
          'palco-lagoa',
          'O peixe na lagoa e a mesa vazia.',
        ),
        CALMA,
        pega(
          'Pego o Começar: quando eu aperto Rodar, o programa dele começa.',
          'quando',
          'Começar',
          'O bloco aparece na mesa, com o peixe dentro.',
        ),
        pega('Agora, o Repetir.', 'repetir', 'Repetir'),
        ve(
          'Olha o espaço vazio: o que fica aqui dentro acontece de novo.',
          'bloco-repetir',
          'O espaço de dentro do Repetir pulsa. Depois, o número 2 ganha um contorno.',
        ),
        pega(
          'Eu toco no Andar, e ele entra sozinho.',
          'mover',
          'Andar',
          'Ele entra no espaço de dentro do Repetir.',
        ),
        CURIOSA,
        pensa(
          'Anda uma casa, e repete duas vezes. Quantas casas o peixe vai andar?',
          'O peixe parado, com as casas da frente à vista.',
        ),
        ALEGRE,
        roda(
          'Uma… duas!',
          'peixe',
          'A mão toca em Rodar. O peixe anda uma casa por volta, e cada volta acende o Andar.',
        ),
        ...vez(
          'A mesa volta a ficar vazia.',
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na gaveta laranja, toque no Repetir.', 'repetir', 'Repetir'),
          pega('Na gaveta azul, toque no Andar.', 'mover', 'Andar', 'Ele entra no Repetir.'),
          rodar('Aperte Rodar e conte.', 'O peixe anda duas casas.'),
        ),
      ),
      montagem(
        'Vai e volta',
        ALEGRE,
        ve(
          'O peixe só vai. Agora ele também vai voltar!',
          'palco-lagoa',
          'O peixe parado duas casas à frente.',
        ),
        CALMA,
        pega(
          'Pego outro Andar e mudo a seta para a esquerda.',
          'mover',
          'Andar',
          'Ele encaixa embaixo do Repetir, do lado de fora. A mão troca a seta para a esquerda.',
        ),
        ve(
          'Olha onde ele ficou: do lado de fora do Repetir.',
          'bloco-andar-de-volta',
          'O Andar de fora ganha um contorno.',
        ),
        CURIOSA,
        pensa(
          'Do lado de fora, quantas vezes o peixe volta?',
          'O programa inteiro e o peixe parado, lado a lado.',
        ),
        roda(
          'Uma só. Ele não chegou aonde começou.',
          'peixe',
          'A mão toca em Rodar. O peixe anda duas casas e volta uma.',
        ),
        CALMA,
        ve(
          'Então eu seguro o bloco, levo com o dedo e solto lá dentro.',
          'bloco-repetir',
          'A mão leva o Andar de volta para dentro do Repetir, embaixo do outro. O Repetir cresce e abraça os dois.',
        ),
        ALEGRE,
        roda(
          'Agora sim: vai e volta, vai e volta!',
          'peixe',
          'A mão toca em Rodar. O peixe vai e volta duas vezes e termina onde começou.',
        ),
        ...vez(
          'O segundo Andar some.',
          pega(
            'Na gaveta azul, toque no Andar.',
            'mover',
            'Andar',
            'Ele fica do lado de fora do Repetir.',
          ),
          ve(
            'Mude a seta para a esquerda.',
            'menu-de-setas',
            'A mão toca na seta do bloco e escolhe a que aponta para a esquerda.',
          ),
          rodar('Aperte Rodar para ver.', 'O peixe volta uma vez só.'),
          ve(
            'Agora leve o bloco com o dedo para dentro do Repetir.',
            'bloco-repetir',
            'A mão segura o Andar de fora e solta dentro do Repetir, embaixo do outro.',
          ),
          rodar('Rode de novo.', 'O peixe vai e volta duas vezes.'),
        ),
      ),
      montagem(
        'A virada',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O nosso peixe já vai e volta.',
          'palco-lagoa',
          'O Estúdio entra com o programa pronto. O peixe vai e volta.',
        ),
        CURIOSA,
        pensa(
          'Repare na volta. O que está engraçado?',
          'O peixe volta de costas, em câmera lenta, e para no meio.',
        ),
        ALEGRE,
        cena(
          'Ele está nadando de ré!',
          'O Dedé, ao lado do palco, anda para trás imitando o peixe.',
          [[DEDE, 'falando']],
          'reação de criança',
        ),
        CALMA,
        pega(
          'Na roxa está o Virar: ele olha para o outro lado.',
          'jeito',
          'Virar',
          'O bloco encaixa embaixo do Repetir, do lado de fora.',
        ),
        ve(
          'Eu levo o Virar para dentro, embaixo do primeiro Andar.',
          'bloco-repetir',
          'A mão leva o Virar para entre os dois Andar.',
        ),
        ve(
          'E ponho outro Virar no fim, para ele começar a volta seguinte do lado certo.',
          'bloco-virar',
          'A mão pega mais um Virar e solta embaixo do segundo Andar, dentro do Repetir.',
        ),
        roda(
          'Vai, vira, volta, vira!',
          'peixe',
          'A mão toca em Rodar. O peixe vira em cada ponta. Cada bloco acende na sua vez.',
        ),
        ...vez(
          'Os dois Virar somem.',
          pega(
            'Na gaveta roxa, toque no Virar.',
            'jeito',
            'Virar',
            'Ele fica do lado de fora do Repetir.',
          ),
          ve(
            'Leve o bloco para baixo do primeiro Andar.',
            'bloco-repetir',
            'A mão solta o Virar entre os dois Andar.',
          ),
          ve(
            'Ponha outro Virar embaixo do segundo Andar.',
            'bloco-virar',
            'A mão pega outro Virar na gaveta e solta no fim do Repetir, do lado de dentro.',
          ),
          rodar('Aperte Rodar.', 'O peixe vira nas duas pontas.'),
        ),
      ),
      montagem(
        'A música do final',
        ALEGRE,
        ve(
          'O peixe já sabe nadar. Falta a música!',
          'palco-lagoa',
          'O peixe vai, vira, volta e vira.',
        ),
        CALMA,
        pega(
          'Na gaveta rosa está o Tocar, com os sinos.',
          'som',
          'Tocar',
          'Ele encaixa embaixo do Repetir, do lado de fora.',
        ),
        ve(
          'Cada sino tem uma nota. Eu ponho dois, um diferente do outro.',
          'menu-de-notas',
          'A mão põe outro Tocar e troca o sino dele. Cada sino balança quando é tocado.',
        ),
        CURIOSA,
        pensa(
          'Os sinos estão do lado de fora. Quantas vezes a música vai tocar?',
          'O programa inteiro: o Repetir em cima e os dois Tocar embaixo.',
        ),
        ALEGRE,
        roda(
          'Uma vez só, depois do nado!',
          'peixe',
          'A mão toca em Rodar. O peixe nada as duas voltas e, no fim, os dois sinos tocam.',
        ),
        ...vez(
          'Os dois Tocar somem.',
          pega('Na gaveta rosa, toque no Tocar.', 'som', 'Tocar', 'Ele fica do lado de fora.'),
          pega(
            'Toque de novo, para ter dois.',
            'som',
            'Tocar',
            'O segundo encaixa embaixo do primeiro.',
          ),
          ve(
            'Mude o segundo sino.',
            'menu-de-notas',
            'A mão toca no sino do último bloco e escolhe outro.',
          ),
          rodar('Aperte Rodar e escute.', 'O peixe nada, e a música toca no fim.'),
        ),
      ),
      doSeuJeito(
        'O nado do seu jeito',
        ALEGRE,
        ve('O peixe nada, vira e toca!', 'palco-lagoa', 'O jogo inteiro, do começo ao fim.'),
        CURIOSA,
        pensa(
          'Se eu mudar o número do Repetir para três, o que muda?',
          'O número do Repetir pulsa. O peixe está parado.',
        ),
        ALEGRE,
        roda(
          'O nado fica mais comprido, e a música continua no fim.',
          'peixe',
          'A mão troca o número para 3 e toca em Rodar. O peixe vai e volta três vezes, e os sinos tocam uma vez.',
        ),
        CALMA,
        'Uma mudança por vez deixa ver o que mudou.',
        VIVA,
        ve(
          'Se quiser um desafio extra, faça o peixe trocar de pose enquanto nada.',
          'gaveta-jeito',
          'A gaveta roxa abre, e o bloco Trocar pose ganha um contorno. Ninguém toca nele.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'O número volta ao que estava, como na mesa da criança.'),
        ve(
          'Mude um número ou um sino.',
          'grupo-comecar',
          'O número do Repetir, os dos Andar e os sinos ganham um contorno, um de cada vez.',
        ),
        rodar('Aperte Rodar para ver o que mudou.', 'O peixe começa a nadar.'),
        ...ENVIO,
        ALEGRE,
        festa('Este nado quem criou foi você!'),
      ),
    ],
  },
  {
    slug: 'guarda-estrelas',
    clipes: [
      {
        titulo: 'O número que sobe e desce',
        cenario: 'patio-do-clube',
        terminaEm: 'o placar vazio e o contorno em Rodar',
        partes: [
          ...abertura('E o Zappy trouxe uma ideia.', 'Vamos juntar estrelas!'),
          ENERGIA,
          cena(
            'Você vai montar um jogo com um placar que sobe e desce, e escolher quando ele acaba.',
            'O palco da praia entra ao lado da Helena: o gato, a estrela, o pássaro e o placar.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-praia', 'aparecer'],
          ),
          ...vamos('O palco sai. Uma cesta e três bolas ficam no pátio.'),
          VIVA,
          cena(
            'O Dedé acertou uma bola na cesta: ganhou uma estrela de papel.',
            'O Dedé acerta a cesta. Uma estrela de papel gruda no mural.',
            [[DEDE, 'comemorar']],
            'ganhar',
            ['mural-de-estrelas', 'contar'],
          ),
          cena(
            'Acertou outra: agora são duas.',
            'A segunda bola entra, e a segunda estrela gruda.',
            [[DEDE, 'comemorar']],
            'ganhar de novo',
            ['estrela-de-papel', 'mover'],
          ),
          PENSATIVA,
          cena(
            'Errou uma: devolve uma estrela.',
            'A bola passa ao lado da cesta. Uma estrela sai do mural, mas o lugar dela continua desenhado.',
            [[DEDE, 'surpresa']],
            'perder',
            ['estrela-que-sai', 'mover'],
          ),
          CURIOSA,
          pensa('Com quantas ele ficou?', 'O mural com uma estrela e dois lugares vazios.'),
          ALEGRE,
          'Uma!',
          ve(
            'O placar do jogo faz a mesma conta.',
            'placar-de-estrelas',
            'O jogo pronto em cheio, com um contorno no placar vazio.',
          ),
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'A mão toca na bandeira verde, em cima do palco.',
          ),
          ve(
            'Depois, toque na estrela e no pássaro e olhe o placar.',
            'palco-praia',
            'A mão toca na estrela, e o placar sobe. Toca no pássaro, e ele desce.',
          ),
        ],
      },
      montagem(
        'Mais uma estrela',
        ALEGRE,
        ve(
          'Vamos montar o nosso placar.',
          'palco-praia',
          'O palco com o gato, a estrela e o pássaro. A mesa vazia.',
        ),
        CALMA,
        quem('Quem vai dar estrelas é a estrela, então eu escolho ela.', 'estrela', 'na estrela'),
        pega(
          'O Ao tocar espera um toque na estrela.',
          'quando',
          'Ao tocar',
          'O bloco aparece na mesa, com a estrela dentro.',
        ),
        pega('Na gaveta verde está o Mais estrelas.', 'cena', 'Mais estrelas'),
        ve(
          'O número um quer dizer: soma uma.',
          'bloco-mais-estrelas',
          'O número do bloco ganha um contorno.',
        ),
        CURIOSA,
        pensa(
          'Se eu tocar duas vezes na estrela, como fica o placar?',
          'O jogo rodando, com o placar vazio. A mão está perto da estrela.',
        ),
        ALEGRE,
        roda(
          'Uma… duas!',
          'placar-de-estrelas',
          'A mão toca duas vezes na estrela. A cada toque, uma estrela voa para o placar.',
        ),
        ...vez(
          'A mesa volta a ficar vazia, e o placar, a zero.',
          quem('Escolha a estrela.', 'estrela', 'na estrela'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na gaveta verde, toque no Mais estrelas.', 'cena', 'Mais estrelas'),
          rodar('Aperte Rodar.', 'O jogo começa com o placar vazio.'),
          ve(
            'Depois, toque na estrela do palco.',
            'estrela',
            'A mão toca na estrela, e o placar sobe.',
          ),
        ),
      ),
      montagem(
        'O pássaro pega uma',
        ALEGRE,
        ve('Ganhar está fácil demais!', 'placar-de-estrelas', 'O placar se enche com três toques.'),
        VIVA,
        cena(
          'O pássaro pode atrapalhar!',
          'A Debinha aponta para o pássaro no palco, com cara de quem teve uma ideia.',
          [[DEBINHA, 'falando']],
          'a ideia da regra nova',
        ),
        CALMA,
        quem('Boa ideia. Eu escolho o pássaro.', 'passaro', 'no pássaro'),
        pega(
          'Ponho um Ao tocar para ele.',
          'quando',
          'Ao tocar',
          'O segundo programa aparece na mesa, com o pássaro dentro.',
        ),
        pega('E este é o Menos estrelas: ele tira uma.', 'cena', 'Menos estrelas'),
        CURIOSA,
        pensa(
          'Tenho duas estrelas e toco no pássaro. Com quantas eu fico?',
          'O placar com duas estrelas. A mão está perto do pássaro.',
        ),
        roda(
          'Fiquei com uma.',
          'placar-de-estrelas',
          'A mão toca no pássaro. Uma estrela apaga no placar.',
        ),
        ...vez(
          'O programa do pássaro some.',
          quem('Escolha o pássaro.', 'passaro', 'no pássaro'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece ao lado do programa da estrela.',
          ),
          pega('Na gaveta verde, toque no Menos estrelas.', 'cena', 'Menos estrelas'),
          rodar(
            'Aperte Rodar e ganhe duas estrelas.',
            'A mão toca duas vezes na estrela do palco.',
          ),
          ve(
            'Depois, toque no pássaro do palco.',
            'passaro',
            'A mão toca no pássaro, e o placar desce.',
          ),
        ),
      ),
      montagem(
        'O placar do começo',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O nosso placar já sobe e desce.',
          'placar-de-estrelas',
          'O Estúdio entra com os dois programas. O placar sobe e desce uma vez.',
        ),
        VIVA,
        'Toda partida começa do zero. Mas isso também é uma regra, e regra a gente escolhe!',
        CALMA,
        quem('Eu escolho o gato: ele vai cuidar do placar.', 'gato', 'no gato'),
        pega('Pego o Começar.', 'quando', 'Começar', 'O bloco aparece na mesa, com o gato dentro.'),
        pega('Na gaveta verde, pego o Começar com.', 'cena', 'Começar com'),
        ve(
          'Ele diz com quantas estrelas o jogo abre.',
          'menu-de-estrelas',
          'O menu do bloco abre, de zero a três. A mão escolhe uma estrela.',
        ),
        roda(
          'Rodar! O placar já abriu com uma.',
          'placar-de-estrelas',
          'A mão toca em Rodar. Uma estrela acende no placar antes de qualquer toque.',
        ),
        CURIOSA,
        pensa(
          'Com uma estrela de presente, o jogo fica mais fácil ou mais difícil?',
          'O placar com uma estrela e dois lugares vazios.',
        ),
        ALEGRE,
        'Mais fácil: falta menos para encher!',
        ...vez(
          'O programa do gato some.',
          quem('Escolha o gato.', 'gato', 'no gato'),
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na gaveta verde, ponha o Começar com.', 'cena', 'Começar com'),
          ve(
            'Mude para uma estrela.',
            'menu-de-estrelas',
            'A mão toca no número do bloco e escolhe uma estrela.',
          ),
          rodar('Aperte Rodar e olhe o placar.', 'O placar abre com uma estrela.'),
        ),
      ),
      montagem(
        'Três e acabou',
        ALEGRE,
        ve(
          'O placar já tem um começo. Falta o final!',
          'placar-de-estrelas',
          'O placar com uma estrela.',
        ),
        CALMA,
        quem('Com o gato escolhido, eu volto à gaveta amarela.', 'gato', 'no gato'),
        pega(
          'Este é o Juntar: ele espera o placar chegar a um número.',
          'quando',
          'Juntar',
          'O bloco aparece na mesa, com o gato dentro.',
        ),
        ve(
          'A nossa meta é três.',
          'numero-do-juntar',
          'A mão toca no número do Juntar e escolhe três estrelas.',
        ),
        pega('Embaixo, um Som para a festa.', 'som', 'Som'),
        pega('E o Fim, que termina o jogo.', 'cena', 'Fim', 'Ele encaixa embaixo do Som.'),
        CURIOSA,
        pensa(
          'O jogo começa com uma. Quantas estrelas faltam para acabar?',
          'O placar com uma estrela e dois lugares vazios.',
        ),
        ENERGIA,
        roda(
          'Duas! Uma… duas… acabou!',
          'placar-de-estrelas',
          'A mão toca em Rodar e duas vezes na estrela. O placar enche, o som toca e a estrela grande do fim aparece.',
        ),
        ...vez(
          'O programa do Juntar some.',
          pega(
            'Na gaveta amarela, toque no Juntar.',
            'quando',
            'Juntar',
            'Ele aparece na mesa, com o gato dentro.',
          ),
          ve(
            'Mude o número para três.',
            'numero-do-juntar',
            'A mão toca no número do Juntar e escolhe três.',
          ),
          pega('Na gaveta rosa, toque no Som.', 'som', 'Som'),
          pega('Na verde, toque no Fim.', 'cena', 'Fim'),
          rodar('Aperte Rodar e encha o placar.', 'O placar enche, e o jogo acaba.'),
        ),
      ),
      doSeuJeito(
        'As suas regras',
        ALEGRE,
        ve(
          'O jogo tem começo, regras e fim!',
          'palco-praia',
          'O jogo inteiro, com o placar cheio.',
        ),
        CURIOSA,
        pensa(
          'E se o pássaro tirar duas de uma vez?',
          'O número do Menos estrelas pulsa. O placar tem duas estrelas.',
        ),
        PENSATIVA,
        roda(
          'O placar voltou ao zero. Ficou mais difícil!',
          'placar-de-estrelas',
          'A mão troca o número para 2 e toca em Rodar. Um toque no pássaro apaga duas estrelas.',
        ),
        CALMA,
        'O jogo é seu: você decide se fica fácil ou difícil.',
        VIVA,
        ve(
          'Se quiser um desafio extra, faça o gato devolver o placar do começo.',
          'gaveta-cena',
          'A gaveta verde abre, e o bloco Estrelas do começo ganha um contorno. Ninguém toca nele.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'O número volta ao que estava.'),
        ve(
          'Mude um número do placar.',
          'grupo-ao-tocar',
          'Os números do Mais estrelas, do Menos estrelas e do Começar com ganham um contorno.',
        ),
        rodar('Aperte Rodar e jogue de novo.', 'O placar abre com o valor do começo.'),
        ...ENVIO,
        ALEGRE,
        festa('Estas regras quem inventou foi você!'),
      ),
    ],
  },
  {
    slug: 'decola-foguete',
    clipes: [
      {
        titulo: 'Só se for sim',
        cenario: 'entrada-do-clube',
        terminaEm: 'o palco escuro e o contorno em Rodar',
        partes: [
          ...abertura('Hoje o Zappy ilumina o caminho.', 'No escuro, pode contar comigo!'),
          ENERGIA,
          cena(
            'Você vai montar um foguete que só sobe quando a luz está acesa.',
            'O palco da noite entra ao lado da Helena: a lâmpada, o foguete e o pássaro.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-noite', 'aparecer'],
          ),
          ...vamos('O palco sai. Aparece a porta do clube.'),
          VIVA,
          cena(
            'Para entrar no clube, a Debinha faz uma pergunta: está com o crachá?',
            'A Debinha na porta, com um crachá desenhado na placa. O Dedé chega com o crachá no peito.',
            [[DEBINHA, 'apresentar'], [DEDE, 'repouso'], h('escuta', 1)],
            'a pergunta',
          ),
          ALEGRE,
          cena(
            'O Dedé está. Ele entra!',
            'A porta abre, e o Dedé passa.',
            [[DEDE, 'andar']],
            'quando a resposta é sim',
            ['porta-do-clube', 'troca-de-estado'],
          ),
          CURIOSA,
          pensa(
            'O ursinho chegou sem crachá. O que acontece?',
            'O ursinho na frente da porta fechada, sem crachá.',
          ),
          PENSATIVA,
          cena(
            'A porta fica fechada. Ele espera.',
            'A porta não se mexe. O Dedé traz um banquinho para o ursinho esperar.',
            [[DEDE, 'apresentar']],
            'quando a resposta é não',
            ['ursinho', 'mover'],
          ),
          VIVA,
          'O foguete do jogo também faz uma pergunta antes de subir.',
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'O jogo pronto em cheio. A mão toca na bandeira verde.',
          ),
          ve(
            'Depois, toque no foguete e descubra o que ele está esperando.',
            'foguete',
            'A mão toca no foguete, no escuro, e ele não sai do lugar. O pássaro pula sem parar.',
          ),
        ],
      },
      montagem(
        'Começa no escuro',
        ALEGRE,
        ve(
          'A nossa mesa está vazia, e a luz está acesa.',
          'palco-noite',
          'O palco claro, com a lâmpada acesa.',
        ),
        CALMA,
        quem('Eu escolho a lâmpada.', 'lampada', 'na lâmpada'),
        pega(
          'Pego o Começar.',
          'quando',
          'Começar',
          'O bloco aparece na mesa, com a lâmpada dentro.',
        ),
        pega('Na gaveta roxa está o Acender.', 'jeito', 'Acender'),
        ve(
          'Ele tem duas figuras: a lâmpada acesa e a apagada.',
          'menu-da-luz',
          'O menu do bloco abre. A mão escolhe a lâmpada apagada, e a palavra vira Apagar.',
        ),
        CURIOSA,
        pensa(
          'Eu escolhi a apagada. Como o jogo vai começar?',
          'O palco ainda claro. A mão está perto de Rodar.',
        ),
        roda(
          'Tudo escuro!',
          'lampada',
          'A mão toca em Rodar. A lâmpada apaga, e o palco escurece.',
        ),
        ...vez(
          'A mesa volta a ficar vazia, e a luz acende.',
          quem('Escolha a lâmpada.', 'lampada', 'na lâmpada'),
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na gaveta roxa, toque no Acender.', 'jeito', 'Acender'),
          ve(
            'Mude para a lâmpada apagada.',
            'menu-da-luz',
            'A mão toca na lâmpada do bloco e escolhe a apagada.',
          ),
          rodar('Aperte Rodar.', 'O palco escurece.'),
        ),
      ),
      montagem(
        'O toque que acende',
        PENSATIVA,
        ve('O jogo está no escuro.', 'palco-noite', 'O palco escuro, com a lâmpada apagada.'),
        CURIOSA,
        pensa(
          'Que bloco espera um toque?',
          'A gaveta amarela aberta, com todos os blocos à vista e nenhum em destaque.',
        ),
        CALMA,
        pega(
          'O Ao tocar! Ele entra com a lâmpada.',
          'quando',
          'Ao tocar',
          'Um segundo programa aparece na mesa, com a lâmpada dentro.',
        ),
        pega(
          'Embaixo dele, outro Acender.',
          'jeito',
          'Acender',
          'Ele encaixa com a lâmpada acesa.',
        ),
        'Este fica com a lâmpada acesa.',
        ALEGRE,
        roda(
          'Rodar, e toco na lâmpada. Fez-se a luz!',
          'lampada',
          'A mão toca em Rodar: escuro. Depois toca na lâmpada, e o palco clareia.',
        ),
        ...vez(
          'O segundo programa some.',
          quem('Escolha a lâmpada embaixo do palco.', 'lampada', 'na lâmpada'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na gaveta roxa, toque no Acender.', 'jeito', 'Acender'),
          rodar('Aperte Rodar.', 'O palco escurece.'),
          ve(
            'Depois, toque na lâmpada do palco.',
            'lampada',
            'A mão toca na lâmpada, e o palco clareia.',
          ),
        ),
      ),
      montagem(
        'O pássaro percebe',
        ALEGRE,
        ve(
          'A luz já acende com um toque.',
          'palco-noite',
          'A luz acende, e o pássaro continua igual.',
        ),
        VIVA,
        'O pássaro também pode perceber quando ela acende.',
        CALMA,
        quem('Eu escolho o pássaro.', 'passaro', 'no pássaro'),
        pega(
          'Este bloco é o Ao acender: ele espera a luz.',
          'quando',
          'Ao acender',
          'O bloco aparece na mesa, com o pássaro dentro.',
        ),
        pega('E a Carinha mostra o que ele sente.', 'jeito', 'Carinha'),
        CURIOSA,
        pensa(
          'Eu vou tocar na lâmpada, não no pássaro. Ele muda de carinha?',
          'O palco escuro. A mão está perto da lâmpada.',
        ),
        ALEGRE,
        roda(
          'Mudou! Ele esperava a luz, não o toque.',
          'passaro',
          'A mão toca na lâmpada. O palco clareia, e o pássaro sorri.',
        ),
        ...vez(
          'O programa do pássaro some.',
          quem('Escolha o pássaro.', 'passaro', 'no pássaro'),
          pega(
            'Na gaveta amarela, toque no Ao acender.',
            'quando',
            'Ao acender',
            'Ele aparece na mesa.',
          ),
          pega('Na gaveta roxa, toque na Carinha.', 'jeito', 'Carinha'),
          rodar('Aperte Rodar.', 'O palco escurece.'),
          ve('Depois, toque na lâmpada.', 'lampada', 'A mão toca na lâmpada, e o pássaro sorri.'),
        ),
      ),
      montagem(
        'A pergunta do foguete',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O nosso jogo começa no escuro e acende com um toque.',
          'palco-noite',
          'O Estúdio entra com os programas prontos. A luz acende, e o pássaro sorri.',
        ),
        VIVA,
        'Agora é a vez do foguete. Ele só pode subir no claro.',
        CALMA,
        quem('Eu escolho o foguete.', 'foguete', 'no foguete'),
        pega(
          'Ponho um Ao tocar.',
          'quando',
          'Ao tocar',
          'O bloco aparece na mesa, com o foguete dentro.',
        ),
        pega('E este é o Se. Ele faz uma pergunta.', 'repetir', 'Se'),
        ve(
          'Ele pergunta se a luz está acesa. Só quando a resposta é sim, ele faz o que está dentro.',
          'bloco-se',
          'A figura da lâmpada acesa, no Se, ganha um contorno. Depois, o espaço de dentro pulsa.',
        ),
        pega('Dentro dele, o Andar.', 'mover', 'Andar', 'Ele entra sozinho no Se.'),
        ve(
          'Seta para cima, três casas.',
          'bloco-andar',
          'A mão troca a seta para cima e o número para 3.',
        ),
        CURIOSA,
        pensa(
          'Com a luz acesa, o que acontece quando eu toco no foguete?',
          'O palco claro, com o foguete embaixo. A mão está perto dele.',
        ),
        ALEGRE,
        roda('Decolou!', 'foguete', 'A mão toca no foguete, e ele sobe três casas.'),
        ...vez(
          'O programa do foguete some, e ele volta para baixo.',
          quem('Escolha o foguete.', 'foguete', 'no foguete'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na laranja, toque no Se.', 'repetir', 'Se'),
          pega('Na azul, toque no Andar.', 'mover', 'Andar', 'Ele entra no Se.'),
          ve(
            'Mude a seta para cima e o número para três.',
            'bloco-andar',
            'A mão troca a seta e, depois, o número.',
          ),
          rodar('Aperte Rodar.', 'O palco escurece.'),
          ve(
            'Toque na lâmpada e, em seguida, no foguete.',
            'foguete',
            'A mão acende a luz e toca no foguete. Ele sobe.',
          ),
        ),
      ),
      montagem(
        'Pula até a luz acender',
        ALEGRE,
        ve('O foguete já sabe perguntar.', 'foguete', 'O foguete parado no escuro.'),
        VIVA,
        cena(
          'O pássaro podia chamar a luz pulando!',
          'O Dedé, ao lado do palco, pula e balança os braços.',
          [[DEDE, 'falando']],
          'a ideia da regra nova',
        ),
        CALMA,
        quem('Eu escolho o pássaro.', 'passaro', 'no pássaro'),
        pega(
          'Ponho o Começar.',
          'quando',
          'Começar',
          'O bloco aparece na mesa, com o pássaro dentro.',
        ),
        pega('Este é o Repetir até. Ele não tem número.', 'repetir', 'Repetir até'),
        ve(
          'Ele repete até a luz acender.',
          'bloco-repetir-ate',
          'A figura da lâmpada acesa ganha um contorno. O espaço de dentro pulsa.',
        ),
        pega('Dentro, o Pular.', 'mover', 'Pular', 'Ele entra sozinho no Repetir até.'),
        CURIOSA,
        pensa(
          'Quando a luz acender, o que o pássaro faz?',
          'O palco escuro. O pássaro pula sem parar, e a mão está perto da lâmpada.',
        ),
        ALEGRE,
        roda(
          'Ele parou de pular!',
          'passaro',
          'A mão toca na lâmpada. O palco clareia, e o pássaro termina o pulo, para e sorri.',
        ),
        ...vez(
          'O programa novo do pássaro some.',
          quem('Escolha o pássaro.', 'passaro', 'no pássaro'),
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na laranja, toque no Repetir até.', 'repetir', 'Repetir até'),
          pega('Na azul, toque no Pular.', 'mover', 'Pular', 'Ele entra no Repetir até.'),
          rodar('Aperte Rodar.', 'O pássaro pula no escuro.'),
          ve('Depois, toque na lâmpada.', 'lampada', 'A mão toca na lâmpada, e o pássaro para.'),
        ),
      ),
      doSeuJeito(
        'A decolagem do seu jeito',
        ALEGRE,
        ve(
          'Está tudo pronto para decolar!',
          'palco-noite',
          'O jogo inteiro: escuro, luz, carinha e foguete.',
        ),
        CALMA,
        ve(
          'Dá para mudar a altura do foguete.',
          'bloco-andar',
          'O número do Andar do foguete ganha um contorno.',
        ),
        ve('Dá para mudar a carinha.', 'bloco-carinha', 'A Carinha do pássaro ganha um contorno.'),
        CURIOSA,
        pensa(
          'O que você quer que aconteça de outro jeito?',
          'O jogo parado, com todos os personagens à vista.',
        ),
        VIVA,
        ve(
          'Se quiser um desafio extra, faça o foguete avisar com um som quando está escuro.',
          'bloco-se',
          'Um lugar vazio pulsa embaixo do Se do foguete. Nenhum bloco entra.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'A mesa como a da criança, com todos os programas.'),
        ve(
          'Mude uma coisa só.',
          'grupo-ao-tocar',
          'As escolhas dos blocos ganham um contorno, uma de cada vez.',
        ),
        rodar('Aperte Rodar para ver a diferença.', 'O jogo começa no escuro.'),
        ...ENVIO,
        ALEGRE,
        festa('Esta decolagem quem programou foi você!'),
      ),
    ],
  },
  {
    slug: 'o-resgate-do-sapo',
    clipes: [
      {
        titulo: 'O recado que chama',
        cenario: 'patio-do-clube',
        terminaEm: 'o sapo e o robô parados e o contorno em Rodar',
        partes: [
          ...abertura('O Zappy está atento.', 'Tem alguém precisando de ajuda!'),
          ENERGIA,
          cena(
            'Você vai montar uma história: o sapo pede ajuda, e o robô vai buscar.',
            'O palco da lagoa entra ao lado da Helena: o sapo de um lado, o robô do outro.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-lagoa', 'aparecer'],
          ),
          ...vamos('O palco sai. O pátio tem um bambolê de cada lado.'),
          VIVA,
          cena(
            'A Debinha está longe do Dedé. Ela levanta um coração de papel.',
            'A Debinha, num bambolê, levanta um coração de papel. O Dedé, no outro, olha para ela.',
            [[DEBINHA, 'maos-ao-alto']],
            'o aviso',
            ['coracao-de-papel', 'aparecer'],
          ),
          ALEGRE,
          cena(
            'O Dedé viu o coração e foi até ela.',
            'O Dedé corre até a Debinha.',
            [[DEDE, 'andar']],
            'quem recebeu age',
            ['dede-crianca', 'trajeto'],
          ),
          CURIOSA,
          pensa(
            'Se ela levantar um sol, e o Dedé estiver esperando um coração, ele vai?',
            'A Debinha levanta um sol de papel. O Dedé olha para o coração desenhado na mão dele.',
          ),
          PENSATIVA,
          cena(
            'Não vai. O combinado era o coração.',
            'O Dedé fica no lugar e mostra o coração desenhado.',
            [
              [DEDE, 'balancar-cabeca-nao'],
              [DEBINHA, 'surpresa'],
            ],
            'a figura precisa ser a mesma',
            ['coracao-de-papel', 'comparar-lado-a-lado'],
          ),
          VIVA,
          'No jogo, um personagem também avisa o outro.',
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'O jogo pronto em cheio. A mão toca na bandeira verde.',
          ),
          ve(
            'Depois, toque só no sapo e veja o que o robô faz.',
            'sapo',
            'A mão toca no sapo. O robô anda até ele, e a floresta aparece.',
          ),
        ],
      },
      montagem(
        'O sapo pede ajuda',
        ALEGRE,
        ve(
          'Uma história grande a gente monta em pedaços.',
          'palco-lagoa',
          'O palco com o sapo e o robô. A mesa vazia.',
        ),
        'O primeiro pedaço é o sapo pedindo ajuda.',
        CALMA,
        quem('Eu escolho o sapo.', 'sapo', 'no sapo'),
        pega(
          'Ponho o Ao tocar.',
          'quando',
          'Ao tocar',
          'O bloco aparece na mesa, com o sapo dentro.',
        ),
        pega('Um Som, para ele chamar.', 'som', 'Som'),
        pega('E este é o Enviar: ele manda uma figura para os outros.', 'cena', 'Enviar'),
        ve(
          'Eu escolho o coração.',
          'menu-de-sinais',
          'O menu do Enviar abre, com o sol, a lua e o coração. A mão escolhe o coração.',
        ),
        roda(
          'Rodar, e toco no sapo.',
          'sapo',
          'A mão toca no sapo. O som sai, e um coração voa pelo palco.',
        ),
        CURIOSA,
        pensa(
          'O coração saiu. O robô fez alguma coisa?',
          'O coração some. O robô continua parado.',
        ),
        PENSATIVA,
        'Ainda não. Ninguém está esperando o coração.',
        ...vez(
          'A mesa volta a ficar vazia.',
          quem('Escolha o sapo.', 'sapo', 'no sapo'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na rosa, toque no Som.', 'som', 'Som'),
          pega('Na verde, toque no Enviar.', 'cena', 'Enviar'),
          ve(
            'Mude a figura para o coração.',
            'menu-de-sinais',
            'A mão toca na figura do Enviar e escolhe o coração.',
          ),
          rodar('Aperte Rodar.', 'O jogo começa.'),
          ve(
            'Depois, toque no sapo do palco.',
            'sapo',
            'A mão toca no sapo. O som sai, e o coração voa.',
          ),
        ),
      ),
      montagem(
        'O robô recebe o coração',
        ALEGRE,
        ve(
          'O sapo já envia o coração.',
          'grupo-ao-tocar',
          'O programa do sapo, com o coração em destaque.',
        ),
        'O segundo pedaço é o robô.',
        CALMA,
        quem('Eu escolho o robô.', 'robo', 'no robô'),
        pega(
          'Este bloco é o Receber: ele espera uma figura chegar.',
          'quando',
          'Receber',
          'O bloco aparece na mesa, com o robô dentro.',
        ),
        CURIOSA,
        pensa(
          'O sapo manda um coração. Que figura o robô precisa esperar?',
          'O Enviar do sapo e o Receber do robô, lado a lado. O Receber mostra um sol.',
        ),
        ALEGRE,
        ve(
          'O coração também. As duas figuras são iguais!',
          'menu-de-sinais',
          'A mão troca o sol pelo coração. Uma linha liga os dois corações.',
        ),
        CALMA,
        pega('Agora, o Ir até. Ele leva o robô até alguém.', 'mover', 'Ir até'),
        ve(
          'E esse alguém é o sapo.',
          'menu-de-personagens',
          'A mão toca na figura do Ir até e escolhe o sapo.',
        ),
        roda(
          'Eu toco no sapo, e quem anda é o robô!',
          'robo',
          'A mão toca no sapo. O coração voa até o robô, e ele atravessa a lagoa.',
        ),
        ...vez(
          'O programa do robô some.',
          quem('Escolha o robô.', 'robo', 'no robô'),
          pega('Na gaveta amarela, toque no Receber.', 'quando', 'Receber', 'Ele aparece na mesa.'),
          ve(
            'Mude a figura para o coração.',
            'menu-de-sinais',
            'A mão toca na figura do Receber e escolhe o coração.',
          ),
          pega('Na azul, toque no Ir até.', 'mover', 'Ir até'),
          ve(
            'Escolha o sapo no bloco.',
            'menu-de-personagens',
            'A mão toca na figura do Ir até e escolhe o sapo.',
          ),
          rodar('Aperte Rodar.', 'O jogo começa.'),
          ve(
            'Depois, toque no sapo do palco.',
            'sapo',
            'A mão toca no sapo, e o robô vai até ele.',
          ),
        ),
      ),
      montagem(
        'Outro lugar',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O robô já chega até o sapo.',
          'palco-lagoa',
          'O Estúdio entra com os dois programas. O robô vai até o sapo.',
        ),
        VIVA,
        cena(
          'Agora ele leva o sapo para casa!',
          'A Debinha, ao lado do palco, aponta para longe.',
          [[DEBINHA, 'falando']],
          'a ideia do pedaço novo',
        ),
        CALMA,
        quem('Isso! Eu escolho o robô.', 'robo', 'no robô'),
        pega(
          'O Encostar espera os dois ficarem juntinhos.',
          'quando',
          'Encostar',
          'O bloco aparece na mesa, com o robô dentro.',
        ),
        ve(
          'Ele precisa encostar no sapo.',
          'menu-de-personagens',
          'A mão toca na segunda figura do bloco e escolhe o sapo.',
        ),
        pega('E o Mudar cena troca o lugar da história.', 'cena', 'Mudar cena'),
        ve(
          'Eu escolho a floresta.',
          'menu-de-cenarios',
          'O menu do bloco abre, com os quatro cenários. A mão escolhe a floresta.',
        ),
        CURIOSA,
        pensa(
          'Em que momento a floresta aparece?',
          'O palco na lagoa, com o sapo e o robô longe um do outro.',
        ),
        ALEGRE,
        roda(
          'Na hora do encontro!',
          'palco-lagoa',
          'A mão toca no sapo. O robô chega, encosta, e a lagoa vira floresta.',
        ),
        ...vez(
          'O programa do Encostar some.',
          quem('Escolha o robô.', 'robo', 'no robô'),
          pega(
            'Na gaveta amarela, toque no Encostar.',
            'quando',
            'Encostar',
            'Ele aparece na mesa.',
          ),
          ve(
            'Escolha o sapo no bloco.',
            'menu-de-personagens',
            'A mão toca na segunda figura do Encostar e escolhe o sapo.',
          ),
          pega('Na verde, toque no Mudar cena.', 'cena', 'Mudar cena'),
          ve(
            'Mude para a floresta.',
            'menu-de-cenarios',
            'A mão toca no cenário do bloco e escolhe a floresta.',
          ),
          rodar('Aperte Rodar.', 'O jogo começa na lagoa.'),
          ve(
            'Depois, toque no sapo do palco.',
            'sapo',
            'A mão toca no sapo. O robô chega, e a floresta aparece.',
          ),
        ),
      ),
      montagem(
        'A festa na floresta',
        ALEGRE,
        ve(
          'Eles chegaram à floresta!',
          'palco-floresta',
          'O sapo e o robô juntos na floresta, parados.',
        ),
        'Falta o último pedaço: a festa.',
        CALMA,
        quem('Eu escolho o sapo.', 'sapo', 'no sapo'),
        pega(
          'Este é o Na cena: ele espera um lugar aparecer.',
          'quando',
          'Na cena',
          'O bloco aparece na mesa, com o sapo dentro.',
        ),
        ve(
          'O lugar é a floresta.',
          'menu-de-cenarios',
          'A mão toca no cenário do Na cena e escolhe a floresta.',
        ),
        pega('E, quando ela aparece, o sapo pula.', 'mover', 'Pular'),
        CURIOSA,
        pensa(
          'O que acontece primeiro: o robô anda, a floresta aparece ou o sapo pula?',
          'Três quadrinhos embaixo do palco, fora de ordem, cada um com uma dessas figuras.',
        ),
        ALEGRE,
        roda(
          'O robô anda. A floresta aparece. O sapo pula!',
          'sapo',
          'A mão toca no sapo. Cada quadrinho vai para o lugar quando acontece no palco.',
        ),
        ...vez(
          'O programa do Na cena some.',
          quem('Escolha o sapo.', 'sapo', 'no sapo'),
          pega('Na gaveta amarela, toque no Na cena.', 'quando', 'Na cena', 'Ele aparece na mesa.'),
          ve(
            'Mude para a floresta.',
            'menu-de-cenarios',
            'A mão toca no cenário do bloco e escolhe a floresta.',
          ),
          pega('Na azul, toque no Pular.', 'mover', 'Pular'),
          rodar('Aperte Rodar.', 'O jogo começa na lagoa.'),
          ve(
            'Depois, toque no sapo do palco.',
            'sapo',
            'A mão toca no sapo, e a história acontece inteira.',
          ),
        ),
      ),
      doSeuJeito(
        'O final do seu jeito',
        ALEGRE,
        ve(
          'A sua história já vai do começo ao fim!',
          'palco-floresta',
          'A história inteira, do pedido à festa.',
        ),
        CALMA,
        'Chamar, ir, encontrar, comemorar: quatro pedaços.',
        CURIOSA,
        pensa(
          'Qual pedaço você quer mudar?',
          'Os quatro quadrinhos da história em fila embaixo do palco.',
        ),
        VIVA,
        ve(
          'O final pode ter uma carinha, outro som ou outro lugar.',
          'grupo-na-cena',
          'O programa da festa ganha um contorno.',
        ),
        ve(
          'Se quiser um desafio extra, faça o robô comemorar também.',
          'robo',
          'O robô ganha um contorno, parado ao lado do sapo.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'A mesa como a da criança, com os quatro programas.'),
        ve(
          'Escolha um pedaço da história para mudar.',
          'mesa',
          'Os quatro programas ganham um contorno, um de cada vez.',
        ),
        rodar('Aperte Rodar e veja do começo ao fim.', 'A mão toca no sapo, e a história começa.'),
        ...ENVIO,
        ALEGRE,
        festa('Esta história quem contou foi você!'),
      ),
    ],
  },
  {
    slug: 'o-foguete-na-mesa-3d',
    clipes: [
      {
        titulo: 'Para cima também é caminho',
        cenario: 'mesa-de-brinquedos',
        terminaEm: 'o foguete parado na mesa 3D e o contorno em Rodar',
        partes: [
          ...abertura('O Zappy já está voando.', 'Voar é comigo mesmo!'),
          ENERGIA,
          cena(
            'Você vai montar um foguete que voa numa mesa 3D e pousa numa estrela.',
            'A mesa 3D do jogo entra ao lado da Helena: o foguete, o cachorro no meio e a estrela.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['palco-mesa-3d', 'aparecer'],
          ),
          ...vamos('A mesa do jogo sai. Fica uma mesa de verdade, com uma caixa no meio.'),
          VIVA,
          cena(
            'O avião da Debinha precisa chegar até a bandeirinha.',
            'A Debinha segura um avião de brinquedo numa ponta da mesa. A bandeirinha está na outra. A caixa fica no meio.',
            [[DEBINHA, 'apresentar']],
            'situar',
            ['bandeirinha', 'contorno-progressivo'],
          ),
          CURIOSA,
          pensa(
            'A caixa está no meio. Por onde o avião passa?',
            'O avião parado na frente da caixa. A Debinha olha para a caixa.',
          ),
          ALEGRE,
          cena(
            'Por cima! Sobe, passa e desce.',
            'O avião sobe duas alturas, passa por cima da caixa e desce na bandeirinha. A sombra dele anda pela mesa.',
            [[DEBINHA, 'comemorar']],
            'mostrar a altura',
            ['aviao', 'trajeto'],
          ),
          VIVA,
          'Na mesa 3D, o foguete também sobe e desce.',
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'O jogo pronto em cheio. A mão toca na bandeira verde.',
          ),
          ve(
            'Siga o foguete com o dedo e veja por onde ele passa.',
            'foguete',
            'O jogo pronto roda: o foguete sobe, passa por cima do cachorro e desce na estrela. O dedo segue junto.',
          ),
        ],
      },
      montagem(
        'Sobe!',
        ALEGRE,
        ve(
          'Esta é a nossa mesa 3D.',
          'palco-mesa-3d',
          'A mesa 3D com o foguete, o cachorro e a estrela. A mesa dos blocos está vazia.',
        ),
        CALMA,
        quem('Eu escolho o foguete.', 'foguete', 'no foguete'),
        pega(
          'Pego o Começar.',
          'quando',
          'Começar',
          'O bloco aparece na mesa, com o foguete dentro.',
        ),
        pega('E o Andar.', 'mover', 'Andar'),
        ve(
          'Olha quantas setas! Lados, frente, trás, subir e descer.',
          'menu-de-setas',
          'O menu de setas abre. Cada seta ganha um contorno quando é falada.',
        ),
        ve(
          'Eu escolho subir e troco o número para dois.',
          'bloco-andar',
          'A mão escolhe a seta de subir e, depois, o número 2.',
        ),
        CURIOSA,
        pensa(
          'Se o foguete sobe, a sombra dele fica onde?',
          'O foguete na mesa, com a sombra embaixo dele.',
        ),
        roda(
          'A sombra continua na mesa. Assim a gente sabe em que casa ele está.',
          'foguete',
          'A mão toca em Rodar. O foguete sobe duas alturas. A sombra fica na mesma casa.',
        ),
        ...vez(
          'A mesa dos blocos fica vazia, e o foguete volta ao chão.',
          quem('Escolha o foguete.', 'foguete', 'no foguete'),
          pega('Na gaveta amarela, toque no Começar.', 'quando', 'Começar', 'Ele aparece na mesa.'),
          pega('Na azul, toque no Andar.', 'mover', 'Andar'),
          ve(
            'Mude a seta para subir.',
            'menu-de-setas',
            'A mão toca na seta do bloco e escolhe a de subir.',
          ),
          ve(
            'Mude o número para dois.',
            'menu-de-casas',
            'A mão toca no número do bloco e escolhe o 2.',
          ),
          rodar('Aperte Rodar.', 'O foguete sobe duas alturas.'),
        ),
      ),
      montagem(
        'Por cima do cachorro',
        ALEGRE,
        ve(
          'O foguete já está lá no alto.',
          'palco-mesa-3d',
          'O foguete no alto, com a sombra na mesa.',
        ),
        CALMA,
        pega('Outro Andar, com a seta para o lado da estrela.', 'mover', 'Andar'),
        CURIOSA,
        pensa(
          'Quantas casas ele precisa andar para ficar em cima da estrela?',
          'A mesa vista um pouco de cima, com as casas entre o foguete e a estrela.',
        ),
        APOIO,
        ve(
          'Conte as casas pela sombra, lá na mesa.',
          'sombra-do-foguete',
          'A sombra do foguete ganha um contorno. As casas até a estrela piscam, sem número.',
        ),
        roda(
          'Quando a sombra fica embaixo dele e em cima da estrela, está no lugar.',
          'foguete',
          'O foguete passa por cima do cachorro e para em cima da estrela.',
        ),
        ...vez(
          'O segundo Andar some.',
          pega('Na gaveta azul, toque no Andar.', 'mover', 'Andar'),
          ve(
            'Conte as casas até a estrela.',
            'palco-mesa-3d',
            'As casas entre a sombra e a estrela piscam, sem número escrito.',
          ),
          ve(
            'Mude o número do bloco.',
            'menu-de-casas',
            'A mão toca no número do segundo Andar. O menu abre, e nenhum fica marcado.',
          ),
          rodar(
            'Aperte Rodar.',
            'O foguete sobe e começa a atravessar. A câmera volta para a mão.',
          ),
        ),
      ),
      montagem(
        'O pouso',
        ALEGRE,
        ve(
          'O foguete está bem em cima da estrela.',
          'palco-mesa-3d',
          'O foguete no alto, com a estrela embaixo.',
        ),
        CURIOSA,
        pensa(
          'Ele subiu dois. Quantos precisa descer para encostar nela?',
          'A distância entre o foguete e a estrela, vista de lado, com duas marcas.',
        ),
        CALMA,
        pega('Pego mais um Andar.', 'mover', 'Andar'),
        ve(
          'A seta agora é a de descer, e o número é o mesmo da subida.',
          'bloco-andar',
          'A mão escolhe a seta de descer e o número 2. O primeiro Andar ganha um contorno junto.',
        ),
        ALEGRE,
        roda(
          'Pousou!',
          'foguete',
          'A mão toca em Rodar. O foguete sobe, atravessa, desce e encosta na estrela.',
        ),
        ...vez(
          'O terceiro Andar some.',
          pega('Na gaveta azul, toque no Andar.', 'mover', 'Andar'),
          ve(
            'Mude a seta para descer.',
            'menu-de-setas',
            'A mão toca na seta do bloco e escolhe a de descer.',
          ),
          ve(
            'Mude o número para dois.',
            'menu-de-casas',
            'A mão toca no número do bloco e escolhe o 2.',
          ),
          rodar('Aperte Rodar.', 'O foguete pousa na estrela.'),
        ),
      ),
      montagem(
        'Encostou, ganhou',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O nosso foguete já pousa.',
          'palco-mesa-3d',
          'O Estúdio entra com o programa pronto. O foguete pousa na estrela.',
        ),
        cena(
          'E a gente ganha o quê?',
          'O Dedé, ao lado do palco, abre os braços, curioso.',
          [[DEDE, 'falando']],
          'a pergunta que abre a regra',
        ),
        CALMA,
        'Uma estrela no placar. E o jogo termina!',
        quem('Eu escolho o foguete.', 'foguete', 'no foguete'),
        pega(
          'O Encostar espera o foguete tocar na estrela.',
          'quando',
          'Encostar',
          'O bloco aparece na mesa, com o foguete e a estrela.',
        ),
        pega('Embaixo, o Ganhar estrela.', 'cena', 'Ganhar estrela'),
        pega('Um Som de festa.', 'som', 'Som'),
        pega('E o Fim.', 'cena', 'Fim', 'Ele encaixa por último.'),
        CURIOSA,
        pensa(
          'Quando a estrela vai para o placar: na subida ou no pouso?',
          'O foguete na primeira casa. O placar está vazio.',
        ),
        ALEGRE,
        roda(
          'No pouso, quando os dois se encostam!',
          'placar-de-estrelas',
          'A mão toca em Rodar. O foguete pousa, uma estrela voa para o placar, e o jogo termina.',
        ),
        ...vez(
          'O programa do Encostar some.',
          quem('Escolha o foguete.', 'foguete', 'no foguete'),
          pega(
            'Na gaveta amarela, toque no Encostar.',
            'quando',
            'Encostar',
            'Ele já vem com a estrela.',
          ),
          pega('Na verde, toque no Ganhar estrela.', 'cena', 'Ganhar estrela'),
          pega('Na rosa, toque no Som.', 'som', 'Som'),
          pega('Volte à verde e toque no Fim.', 'cena', 'Fim'),
          rodar('Aperte Rodar.', 'O foguete pousa, e o jogo termina.'),
        ),
      ),
      doSeuJeito(
        'A missão do seu jeito',
        ALEGRE,
        ve('Missão completa!', 'palco-mesa-3d', 'O foguete na estrela, com o placar aceso.'),
        VIVA,
        comeco('Eu toco em Começo, para o jogo parar.', 'O foguete volta para a primeira casa.'),
        roda(
          'Agora a estrela vai mudar de lugar.',
          'estrela',
          'Com o jogo parado, a mão leva a estrela uma casa para a frente.',
        ),
        roda(
          'O foguete pousa no lugar errado.',
          'foguete',
          'A mão toca em Rodar. O foguete desce atrás da estrela.',
        ),
        CURIOSA,
        pensa(
          'Que seta falta para chegar até ela?',
          'O foguete e a estrela vistos de cima, em fileiras diferentes.',
        ),
        CALMA,
        ve(
          'A da frente! Eu ponho o Andar antes de descer.',
          'grupo-comecar',
          'A mão pega um Andar, escolhe a seta para a frente e leva o bloco para cima do último Andar.',
        ),
        VIVA,
        ve(
          'Se quiser um desafio extra, toque sinos antes da subida, como uma contagem.',
          'gaveta-som',
          'A gaveta rosa abre, e o bloco Tocar ganha um contorno. Ninguém toca nele.',
        ),
        ANIMA,
        ve(
          'Agora é a sua vez!',
          'mesa',
          'A estrela volta ao lugar de antes, como no jogo da criança.',
        ),
        comeco('Toque em Começo, o botão azul.', 'O foguete volta para a primeira casa.'),
        ve(
          'Leve a estrela para outra casa.',
          'estrela',
          'A mão segura a estrela e mostra várias casas livres, sem soltar.',
        ),
        rodar(
          'Aperte Rodar e veja o que falta.',
          'O foguete voa. A câmera volta para a mesa dos blocos.',
        ),
        ve(
          'Mude uma coisa por vez, até o pouso dar certo.',
          'grupo-comecar',
          'As setas e os números dos blocos ganham um contorno.',
        ),
        ...ENVIO,
        ALEGRE,
        festa('Este voo quem pilotou foi você!'),
      ),
    ],
  },
  {
    slug: 'meu-jogo-de-explorador',
    clipes: [
      {
        titulo: 'O jogo que falta',
        cenario: 'sala-do-clube',
        terminaEm: 'o robô e a estrela parados e o contorno em Rodar',
        partes: [
          ...abertura('E o Zappy não ia perder este dia.', 'Quero ver o seu personagem!'),
          ENERGIA,
          cena(
            'Hoje você vai desenhar um personagem e fazer um jogo inteiro com ele.',
            'Uma folha em branco e o palco do jogo entram ao lado da Helena.',
            [h('apresentar')],
            'mostrar o que ela vai fazer',
            ['folha-em-branco', 'aparecer'],
          ),
          ...vamos('A folha e o palco saem.'),
          VIVA,
          cena(
            'O Dedé e a Debinha brincam de alcançar uma estrela de papel.',
            'A Debinha segura uma estrela de papel num palito. O Dedé dá um passo e encosta nela.',
            [
              [DEDE, 'andar'],
              [DEBINHA, 'apresentar'],
            ],
            'situar',
            ['estrela-de-papel', 'contorno-progressivo'],
          ),
          ALEGRE,
          cena(
            'Toda vez que ele encosta, a estrela foge!',
            'A Debinha dá dois passos para longe, com a estrela. O Dedé ri.',
            [
              [DEBINHA, 'andar'],
              [DEDE, 'surpresa'],
            ],
            'a regra',
            ['estrela-de-papel', 'mover'],
          ),
          CURIOSA,
          pensa(
            'O Dedé pode brincar para sempre. O que falta para a brincadeira terminar?',
            'O Dedé e a Debinha param, cansados, e olham para a câmera.',
          ),
          VIVA,
          cena(
            'Falta combinar um final!',
            'A Helena mostra um cartaz com três estrelas e uma bandeira de chegada.',
            [h('apresentar')],
            'todo jogo tem um fim',
            ['cartaz-do-final', 'aparecer'],
          ),
          ANIMA,
          ve(
            'Toque na bandeira verde.',
            'botao-rodar',
            'O jogo pronto em cheio. A mão toca na bandeira verde.',
          ),
          ve(
            'Depois, toque várias vezes no robô e descubra quando o jogo termina.',
            'robo',
            'A mão toca no robô. A cada encontro, a estrela foge e o placar sobe.',
          ),
        ],
      },
      {
        titulo: 'O seu personagem',
        cenario: 'pinta-do-explorador',
        terminaEm: 'o desenho pronto na folha e o botão de enviar o desenho em destaque',
        partes: [
          VIVA,
          roda(
            'No Pinta, eu começo com uma bola bem grande. É o corpo!',
            'folha-do-pinta',
            'O Pinta do Explorador, com a folha em branco. A mão desenha uma bola que quase enche a folha.',
          ),
          roda(
            'Dois olhos, uma boca, e já tem alguém aqui.',
            'desenho-da-helena',
            'A mão desenha os olhos e a boca com o pincel.',
          ),
          CURIOSA,
          pensa(
            'Quem vai morar no seu jogo?',
            'O desenho da Helena sai. A folha volta a ficar em branco.',
          ),
          APOIO,
          'Pode ser gente, bicho ou uma invenção só sua.',
          CALMA,
          ve(
            'Desenhe grande, no meio da folha, para aparecer bem no jogo.',
            'folha-do-pinta',
            'Uma linha tracejada mostra o tamanho bom, no meio da folha.',
          ),
          ANIMA,
          ve(
            'Agora é a sua vez!',
            'folha-do-pinta',
            'A folha em branco, com as ferramentas à vista.',
          ),
          ve(
            'Escolha uma cor e desenhe o seu personagem.',
            'pincel-do-pinta',
            'As cores e o pincel ganham um contorno.',
          ),
          ve(
            'Quando gostar, toque em Enviar desenho.',
            'botao-enviar-desenho',
            'A mão toca em Enviar desenho, o botão da aula do Pinta.',
          ),
        ],
      },
      montagem(
        'O desenho entra no jogo',
        ALEGRE,
        ve(
          'Olha quem chegou ao palco: o seu desenho!',
          'heroi-da-crianca',
          'O palco da floresta, com um personagem desenhado na primeira casa e a estrela na segunda.',
        ),
        VIVA,
        'Aqui eu uso o meu. No seu Estúdio aparece o que você desenhou.',
        CALMA,
        quem('Eu escolho o personagem.', 'heroi-da-crianca', 'no personagem desenhado'),
        pega(
          'Ponho o Ao tocar.',
          'quando',
          'Ao tocar',
          'O bloco aparece na mesa, com o desenho dentro.',
        ),
        pega('E o Andar.', 'mover', 'Andar'),
        CURIOSA,
        pensa(
          'A cada toque, quantas casas ele anda?',
          'O bloco Andar mostra a seta para a direita e o número 1. O palco está parado.',
        ),
        ALEGRE,
        roda(
          'Uma! E lá vai ele.',
          'heroi-da-crianca',
          'A mão toca no personagem, e ele anda uma casa.',
        ),
        ...vez(
          'A mesa volta a ficar vazia.',
          quem('Escolha o seu personagem.', 'heroi-da-crianca', 'no personagem desenhado'),
          pega(
            'Na gaveta amarela, toque no Ao tocar.',
            'quando',
            'Ao tocar',
            'Ele aparece na mesa.',
          ),
          pega('Na azul, toque no Andar.', 'mover', 'Andar'),
          rodar('Aperte Rodar.', 'O jogo começa.'),
          ve(
            'Depois, toque no seu desenho.',
            'heroi-da-crianca',
            'A mão toca no personagem do palco, e ele anda.',
          ),
        ),
      ),
      montagem(
        'A estrela foge',
        OI,
        OI_DE_NOVO,
        ALEGRE,
        ve(
          'O seu personagem já anda com um toque.',
          'heroi-da-crianca',
          'O Estúdio entra com o programa pronto. O personagem anda uma casa.',
        ),
        VIVA,
        'Agora vem a regra: encostou, ganhou, e a estrela foge.',
        CALMA,
        quem('Quem foge é a estrela, então eu escolho ela.', 'estrela', 'na estrela'),
        pega(
          'Pego o Encostar.',
          'quando',
          'Encostar',
          'O bloco aparece na mesa, com a estrela dentro.',
        ),
        ve(
          'E escolho em quem ela encosta: no personagem.',
          'menu-de-personagens',
          'A mão toca na segunda figura do bloco e escolhe o personagem desenhado.',
        ),
        pega('Embaixo, o Ganhar estrela.', 'cena', 'Ganhar estrela'),
        pega(
          'E o Andar, de duas casas.',
          'mover',
          'Andar',
          'Ele encaixa por último. A mão troca o número para 2.',
        ),
        CURIOSA,
        pensa(
          'Por que duas casas, e não uma?',
          'O personagem e a estrela na mesma casa, com as casas da frente livres.',
        ),
        ALEGRE,
        roda(
          'Para dar tempo de correr atrás dela!',
          'estrela',
          'A mão toca no personagem. Ele encosta, o placar sobe, e a estrela foge duas casas.',
        ),
        ...vez(
          'O programa da estrela some.',
          quem('Escolha a estrela.', 'estrela', 'na estrela'),
          pega(
            'Na gaveta amarela, toque no Encostar.',
            'quando',
            'Encostar',
            'Ele aparece na mesa.',
          ),
          ve(
            'Escolha o seu personagem no bloco.',
            'menu-de-personagens',
            'A mão toca na segunda figura do Encostar e escolhe o personagem.',
          ),
          pega('Na verde, toque no Ganhar estrela.', 'cena', 'Ganhar estrela'),
          pega('Na azul, toque no Andar.', 'mover', 'Andar'),
          ve(
            'Mude o número para dois.',
            'menu-de-casas',
            'A mão toca no número do Andar e escolhe o 2.',
          ),
          rodar('Aperte Rodar e jogue.', 'A mão toca no personagem, e a estrela foge.'),
        ),
      ),
      montagem(
        'O final do jogo',
        ALEGRE,
        ve(
          'Já tem personagem e já tem regra.',
          'palco-floresta',
          'O personagem corre atrás da estrela.',
        ),
        cena(
          'Falta a festa do final!',
          'A Debinha, ao lado do palco, levanta os braços.',
          [[DEBINHA, 'falando']],
          'o que falta no jogo',
        ),
        CALMA,
        quem('Eu escolho o personagem.', 'heroi-da-crianca', 'no personagem desenhado'),
        pega(
          'O Juntar espera o placar chegar a um número.',
          'quando',
          'Juntar',
          'O bloco aparece na mesa, com o personagem dentro.',
        ),
        ve(
          'Eu escolho três.',
          'numero-do-juntar',
          'A mão toca no número do Juntar e escolhe três estrelas.',
        ),
        pega('Uma Carinha feliz.', 'jeito', 'Carinha'),
        pega('Um Som.', 'som', 'Som'),
        pega('E o Fim, sempre por último.', 'cena', 'Fim', 'Ele encaixa embaixo do Som.'),
        CURIOSA,
        pensa(
          'Se o Fim ficasse em cima do Som, a gente ouviria a festa?',
          'O Fim e o Som em destaque. O palco está parado.',
        ),
        PENSATIVA,
        'Não! O jogo terminaria antes do som.',
        ALEGRE,
        roda(
          'Uma, duas, três estrelas! Fim de jogo!',
          'placar-de-estrelas',
          'A mão toca várias vezes no personagem. O placar enche, ele sorri, o som toca e a estrela grande aparece.',
        ),
        ...vez(
          'O programa do Juntar some.',
          quem('Escolha o seu personagem.', 'heroi-da-crianca', 'no personagem desenhado'),
          pega('Na gaveta amarela, toque no Juntar.', 'quando', 'Juntar', 'Ele aparece na mesa.'),
          ve(
            'Mude o número para três.',
            'numero-do-juntar',
            'A mão toca no número do Juntar e escolhe três.',
          ),
          pega('Na roxa, toque na Carinha.', 'jeito', 'Carinha'),
          pega('Na rosa, toque no Som.', 'som', 'Som'),
          pega('Na verde, toque no Fim.', 'cena', 'Fim'),
          rodar('Aperte Rodar e jogue até o final.', 'O placar enche, e o jogo termina.'),
        ),
      ),
      doSeuJeito(
        'Uma mudança, um teste',
        ALEGRE,
        ve('O jogo está completo!', 'palco-floresta', 'O jogo inteiro, do primeiro toque à festa.'),
        VIVA,
        'Quem faz jogos sempre volta para melhorar alguma coisa.',
        CALMA,
        ve(
          'Eu troco só o cenário e aperto Rodar.',
          'fileira-de-cenarios',
          'Na fileira Cenários, embaixo do palco, a mão toca na praia. O palco muda, e o jogo roda.',
        ),
        CURIOSA,
        pensa(
          'O jogo ainda funciona?',
          'O personagem encosta na estrela na praia. O placar tem uma estrela.',
        ),
        ALEGRE,
        'Funciona! Então essa mudança fica.',
        VIVA,
        ve(
          'Se quiser um desafio extra, faça a estrela mudar de tamanho quando foge.',
          'gaveta-jeito',
          'A gaveta roxa abre, e o bloco Crescer ganha um contorno. Ninguém toca nele.',
        ),
        ANIMA,
        ve('Agora é a sua vez!', 'mesa', 'O cenário volta ao de antes.'),
        ve(
          'Escolha uma coisa para melhorar.',
          'mesa',
          'Os cenários, a Carinha e o Som ganham um contorno, um de cada vez.',
        ),
        ve('Mude só ela.', 'fileira-de-cenarios', 'A mão toca em outro cenário.'),
        rodar('Aperte Rodar e jogue até o final para testar.', 'O jogo começa.'),
        ...ENVIO,
        ALEGRE,
        festa('Você desenhou, programou e testou. Este jogo é todo seu!'),
      ),
    ],
  },
]

const dois = (n: number) => String(n).padStart(2, '0')
const tom = (parte: Parte): parte is string => typeof parte === 'string' && parte.startsWith('[')

/** Abrir a gaveta e tocar no bloco são dois passos: cada um ganha o seu tempo quando a frase é única na parte. */
function abreEToca(batida: Batida, frases: string): Batida[] {
  const [, abre, toca] = /^(Na (?:gaveta )?[a-z]+,) (.+)$/.exec(batida.diz) ?? []
  const [abrir, tocar] = batida.imagem.split(', e toca no bloco ')
  const unica = (frase: string) => frases.split(frase).length === 2
  if (!abre || !toca || !tocar || !unica(abre) || !unica(toca)) return [batida]
  return [
    { ...batida, diz: abre, imagem: `${abrir}.`, ver: 1.5 },
    { ...batida, diz: toca, imagem: `A mão toca no bloco ${tocar}` },
  ]
}

/**
 * O ritmo da aula: a fala segue normal, e entre um passo e outro ela para, com a mão e o resultado na tela. O robô
 * explorador fica de fora: ele tem as próprias pausas (`respira`), e a voz dele já está gravada com elas.
 */
function comTempoDeVer(partes: readonly Parte[]): Parte[] {
  const frases = partes.map((p) => (typeof p === 'string' ? p : p.diz)).join(' ')
  const soltas = partes.flatMap<Parte>((p) => (typeof p === 'string' ? [p] : abreEToca(p, frases)))
  let ultima = soltas.length - 1
  while (ultima >= 0 && typeof soltas[ultima] === 'string') ultima--
  return soltas.map((p, i) => {
    if (typeof p === 'string' || !p.ver || i === ultima || p.poses.some(([, , s]) => s)) return p
    return {
      ...p,
      imagem: `${p.imagem} **Tempo de ver: ${String(p.ver).replace('.', ',')} s sem fala.**`,
      poses: [...p.poses, [HELENA, 'escuta', p.ver, true]],
    }
  })
}

function montar(
  rascunho: Rascunho,
  partes: readonly Parte[],
): Omit<ClipeDaAula, 'id' | 'aula' | 'parte' | 'slug'> {
  const paragrafos: string[] = []
  const linhas: LinhaDaCena[] = []
  for (const parte of partes) {
    if (tom(parte)) {
      paragrafos.push(parte)
      continue
    }
    const texto = typeof parte === 'string' ? parte : parte.diz
    paragrafos[paragrafos.length - 1] += ` ${texto}`
    if (typeof parte !== 'string') {
      const { diz, ver: _, ancora = diz, ...linha } = parte
      linhas.push({ ancora, ...linha })
    }
  }
  const elenco = [HELENA, ZAPPY, DEDE, DEDE_12, DEBINHA].filter(
    (id) => id === HELENA || linhas.some((l) => l.poses.some(([quem]) => quem === id)),
  )
  const objetos = [
    ...new Set([
      ...linhas.flatMap((l) => [l.alvo, l.muda?.[0]]).filter((o): o is string => !!o),
      ...(rascunho.cenario === ESTUDIO || rascunho.cenario === 'pinta-do-explorador'
        ? ['mao-crianca']
        : []),
    ]),
  ].filter((o) => !elenco.includes(o))
  return {
    titulo: rascunho.titulo,
    elenco,
    cenario: rascunho.cenario,
    objetos,
    fala: paragrafos.join('\n\n'),
    linhas,
    terminaEm: rascunho.terminaEm,
  }
}

export const CLIPES: readonly ClipeDaAula[] = AULAS.flatMap(({ slug, clipes }, i) =>
  clipes.map((rascunho, j) => ({
    id: `${CURSO_DOS_VIDEOS}-a${dois(i + 1)}-p${dois(j + 1)}`,
    aula: i + 1,
    parte: j + 1,
    slug,
    ...montar(
      rascunho,
      slug === 'o-robo-explorador' ? rascunho.partes : comTempoDeVer(rascunho.partes),
    ),
  })),
)

export function clipesDoCurso(slug: string): ClipeDaAula[] {
  const clipes = CLIPES.filter((clipe) => clipe.slug === slug)
  if (!clipes.length) throw new Error(slug)
  return clipes
}
