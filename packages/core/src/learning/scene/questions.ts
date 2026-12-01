import type { LearningPredictionContext } from '../prediction-context'
import { SCENE_IDS, type SceneId } from './actions'
import { porCenaDoJeito } from './jeito'

/**
 * A PREVISÃO e a EXPLICAÇÃO de cada cena: o primeiro e o terceiro tempo do ciclo.
 *
 * ⚠️⚠️ Por que isto vive no MODELO, e não em cada bloco.
 *
 * Os dois padrões mais fortes do estudo do Brilliant são apostar antes de mexer e enunciar a
 * regra depois. Nós os construímos como campos OPCIONAIS do bloco (`prediction`, `checkpoint`) e
 * medimos o resultado: de 52 blocos de cena nos cursos, 7 tinham previsão e 8 tinham pergunta.
 * 13% e 15%. Um recurso que depende de alguém lembrar não é recurso, é intenção.
 *
 * A raiz não era a autoria, era o padrão: a pergunta certa para uma cena é uma propriedade DA
 * CENA, não do bloco. "O que acontece quando a velocidade é zero" é a mesma pergunta em toda
 * aula que usa `velocity`, vestida com outro elenco. Escrevendo uma vez aqui, todo bloco de toda
 * aula ganha as duas — inclusive os 52 que já existem, sem tocar em manifesto nenhum.
 *
 * O bloco continua podendo escrever as suas (`block.prediction` e `block.checkpoint` vencem):
 * o que muda é o PADRÃO. Quem não escreve nada recebe o ciclo inteiro em vez de metade dele.
 *
 * ⚠️ A previsão NÃO vale nota, e é deliberado: palpite errado é caminho de aprendizado, e
 * reprovar por ele ensina a criança a não arriscar. A explicação vale, e é o que dá a palavra
 * final sobre a conclusão do bloco.
 *
 * ⚠️ A opção errada é sempre uma crença ingênua PLAUSÍVEL, nunca um espantalho. Uma alternativa
 * obviamente boba transforma a pergunta em clique, que é o oposto do que ela existe para fazer.
 *
 * ⚠️ O texto passa pelo ELENCO (`castText`) como todo o resto do que a plataforma gera: quem
 * escrever aqui precisa escrever de um jeito que sobreviva à troca de personagem.
 *
 * ⚠️⚠️ Toda previsão do modelo diz QUAL META a responde (`revealOn`) e, em cada opção errada, o
 * que olhar (`shows`), desde o lote 2 do Raio-X (16/09/2026). O player congela o palpite no
 * primeiro gesto e o retoma quando essa meta cai. Duas regras que o teste cobra:
 *  - a meta tem de ser uma que a bancada de HOJE consegue fazer cair, e que de fato mostre a
 *    resposta (a `pixel-vector` revela em `smooth`, a pedra de vetor lisa, e não em `stairs`);
 *  - o `shows` conta, no PASSADO, o que a cena mostrou quando a meta caiu, nunca a regra escrita de
 *    novo. ⚠️ No passado (review do lote 2): a linha do palpite fica na tela depois do gesto, e um
 *    "Olhe a tela: o Dino saiu da janela" no presente passava a mentir quando a câmera ligava.
 *
 * ⚠️⚠️ Id de escolha que MUDA DE SENTIDO ganha id novo (review do lote 2). O palpite guardado e a
 * tentativa antiga mostram a frase pelo id: com o id velho, o relatório do professor mostraria
 * uma resposta que a criança nunca escolheu. Frase reescrita com o MESMO sentido fica com o id.
 */

/** Uma alternativa, no formato que o bloco de aula já usa. */
interface Escolha {
  id: string
  label: string
  /**
   * Só nas opções ERRADAS da previsão: o que a cena MOSTROU quando a criança escolheu esta ("Sem
   * gravidade, o Dino continuou subindo."). No passado, porque a linha fica na tela depois. Não é
   * bronca, é o caminho de volta.
   */
  shows?: string
}

export interface ScenePrediction {
  context: LearningPredictionContext
  prompt: string
  choices: Escolha[]
  /** O que acontece de verdade. Não reprova ninguém: serve ao relatório do professor. */
  correctChoiceId: string
  /**
   * A meta cuja queda RESPONDE o palpite. O player compara hipótese e observação nesse instante
   * ("Seu palpite: Nada. Ao testar: …"). Sem ela, o palpite é retomado quando a cena conclui.
   */
  revealOn?: string
}

export interface SceneExplanation {
  prompt: string
  choices: Escolha[]
  correctChoiceId: string
  /** O porquê, que a criança lê depois de acertar. */
  explanation: string
}

export interface SceneQuestions {
  prediction: ScenePrediction
  explain: SceneExplanation
}

export interface ScenePredictionDefinition extends Omit<ScenePrediction, 'context'> {}

export interface SceneQuestionDefinition extends Omit<SceneQuestions, 'prediction'> {
  prediction: ScenePredictionDefinition
}

/**
 * A apresentação do assunto vem antes da pergunta. Cada entrada foi escrita para nomear o que a
 * criança verá na prévia, sem responder à previsão antes de ela apostar.
 */
export const SCENE_PREDICTION_CONTEXTS: Record<SceneId, LearningPredictionContext> = {
  'island-3d': {
    label: 'A ilha em 3D',
    explanation: 'Você pode olhar os mesmos objetos de frente, de lado e de cima.',
  },
  'once-vs-always': {
    label: 'As áreas do projeto',
    explanation:
      'Nesta experiência, vamos pôr ações em áreas diferentes e avançar quadros para ver quando cada uma age.',
  },
  'fixed-vs-read': {
    label: 'Um número escrito ou lido',
    explanation: 'Nesta experiência, você escolhe de onde vem o x de um tiro quando ele nasce.',
  },
  'collision-pair': {
    label: 'Um encontro entre dois grupos',
    explanation:
      'Nesta experiência, um tiro encontra uma pedra. Você escolhe quem cada comando tira depois da batida.',
  },
  invincibility: {
    label: 'Uma proteção que conta para trás',
    explanation:
      'Nesta experiência, três pedras vão encostar na nave em quadros diferentes. Você escolhe por quantos quadros uma batida protege da próxima.',
  },
  'number-line': {
    label: 'Uma régua dos valores abaixo de zero',
    explanation:
      'Nesta experiência, você move um marcador entre -12 e 0 e observa a resposta de uma comparação com -9.',
  },

  'copy-vs-original': {
    label: 'Um arquivo entre dois jogos',
    explanation:
      'Nesta experiência, você exporta um jogo da aula e importa o arquivo no Estúdio. Depois pode mudar cada lado separadamente.',
  },

  coordinates: {
    label: 'Os números x e y',
    explanation:
      'Nesta experiência, vamos usar os números x e y para escolher onde o personagem aparece na tela do jogo.',
  },
  'screen-reader': {
    label: 'Ouvir a tela',
    explanation:
      'Nesta experiência, vamos usar o botão “Ouvir a tela”. Ele lê em voz alta o que aparece no jogo.',
  },
  'stage-size': {
    label: 'A borda da tela do jogo',
    explanation:
      'Nesta experiência, vamos olhar a tela do jogo e a borda que mostra onde ela termina.',
  },
  'draw-loop': {
    label: 'O desenho que se repete',
    explanation:
      'Nesta experiência, vamos observar o que acontece quando o jogo desenha de novo em cada quadro.',
  },

  world: {
    label: 'Bastidores e tela do jogo',
    explanation:
      'Nesta experiência, vamos comparar o que existe nos bastidores com o que já aparece na tela do jogo.',
  },
  layers: {
    label: 'A ordem dos desenhos',
    explanation:
      'Nesta experiência, vamos organizar a ordem em que os desenhos entram para ver o que fica na frente.',
  },
  gravity: {
    label: 'A gravidade do pulo',
    explanation: 'Nesta experiência, vamos observar como a gravidade muda o caminho de um pulo.',
  },
  impulse: {
    label: 'A força do pulo',
    explanation:
      'Nesta experiência, vamos comparar o que muda quando o pulo começa com mais ou menos força.',
  },
  'jump-sound': {
    label: 'O som do pulo',
    explanation:
      'Nesta experiência, vamos comparar o som que o jogo faz com o jeito usado para pular.',
  },
  spawn: {
    label: 'O nascimento dos obstáculos',
    explanation:
      'Nesta experiência, vamos observar de onde os obstáculos surgem enquanto o jogo está rodando.',
  },
  cleanup: {
    label: 'A limpeza dos obstáculos',
    explanation:
      'Nesta experiência, vamos observar o que o jogo faz com um obstáculo que já saiu da tela.',
  },
  'game-state': {
    label: 'O estado do jogo',
    explanation:
      'Nesta experiência, vamos usar o estado do jogo para decidir o que pode acontecer em cada momento.',
  },
  controls: {
    label: 'Os controles do jogo',
    explanation:
      'Nesta experiência, vamos ligar um controle do jogo e observar o que ele permite fazer.',
  },
  'touch-response': {
    label: 'O esconderijo e o toque',
    explanation:
      'Nesta experiência, um personagem está atrás do esconderijo. Você vai testar o que acontece ao tocá-lo.',
  },
  'found-counter': {
    label: 'A contagem dos achados',
    explanation:
      'Nesta experiência, você vai observar o número que o jogo guarda durante uma busca.',
  },
  'lighthouse-key': {
    label: 'A porta do farol',
    explanation: 'Nesta experiência, você vai testar a mesma porta em duas situações.',
  },
  'coin-counter': {
    label: 'O contador de moedas',
    explanation:
      'Nesta experiência, você vai acompanhar o número que o jogo guarda a cada moeda e testar a regra do baú.',
  },
  'two-pieces': {
    label: 'A porta com duas peças',
    explanation:
      'Nesta experiência, você vai testar a cabana sem peça, com uma e com as duas, e comparar o "e" com o "ou".',
  },
  'timed-bridge': {
    label: 'A ponte apressada',
    explanation:
      'Nesta experiência, você vai puxar a alavanca, contar os segundos e ver quando a ponte deixa atravessar.',
  },
  'symbol-sequence': {
    label: 'A ordem dos símbolos',
    explanation:
      'Nesta experiência, você vai tocar os símbolos, acompanhar o passo e ver quando o baú abre.',
  },
  'lighthouse-position': {
    label: 'O lugar da chave no mapa',
    explanation: 'Nesta experiência, você muda um número por vez e acompanha a chave no mapa.',
  },
  'lighthouse-walk': {
    label: 'O personagem e os quadros do jogo',
    explanation:
      'Nesta experiência, você avança os quadros do jogo e acompanha o x do personagem na tela do Farol.',
  },
  'collect-and-remember': {
    label: 'A coleta e a informação guardada',
    explanation:
      'Nesta experiência, você vai comparar a chave, o aviso e temChave ao mudar uma regra da coleta.',
  },
  restart: {
    label: 'O botão de recomeçar',
    explanation:
      'Nesta experiência, vamos observar o que o jogo guarda e o que ele reinicia quando a partida recomeça.',
  },
  hitbox: {
    label: 'A área de colisão',
    explanation:
      'Nesta experiência, vamos comparar a área que encosta com o desenho que aparece no jogo.',
  },
  score: {
    label: 'O placar',
    explanation: 'Nesta experiência, vamos observar quando o placar do jogo muda.',
  },
  lives: {
    label: 'As vidas do jogador',
    explanation:
      'Nesta experiência, vamos observar o que acontece com as vidas durante uma partida.',
  },
  random: {
    label: 'O sorteio do jogo',
    explanation:
      'Nesta experiência, vamos usar um sorteio para escolher entre vários lugares possíveis.',
  },
  acceleration: {
    label: 'A aceleração',
    explanation: 'Nesta experiência, vamos observar como a velocidade muda enquanto o tempo passa.',
  },
  velocity: {
    label: 'A velocidade',
    explanation:
      'Nesta experiência, vamos comparar para onde o personagem vai quando a velocidade muda.',
  },

  variable: {
    label: 'A caixa que guarda um número',
    explanation:
      'Nesta experiência, vamos observar uma caixa que guarda um número e muda durante o jogo.',
  },

  'score-goal': {
    label: 'O placar e a placa da meta',
    explanation:
      'Nesta experiência, o placar sobe a cada acerto e a placa da meta fica parada. Você troca o sinal da vitória e compara.',
  },
  'timed-shield': {
    label: 'Um escudo que conta para trás',
    explanation:
      'Nesta experiência, pedras batem na nave nos segundos 2, 5, 8 e 11. Você pega o item do escudo e avança um segundo de cada vez.',
  },
  'spread-shot': {
    label: 'Um tiro, três caminhos',
    explanation:
      'Nesta experiência, a nave dispara contra três pedras paradas no alto da tela. Você liga o tiro triplo, escolhe o desvio e olha onde cada laser chega.',
  },
  'enemy-fire': {
    label: 'Uma inimiga com tiros próprios',
    explanation:
      'Nesta experiência, a nave inimiga anda de um lado para o outro no alto da tela e atira a cada um segundo e meio. Você escolhe a origem do tiro e avança o tempo.',
  },
  'boss-health': {
    label: 'Um chefão que aguenta vários lasers',
    explanation:
      'Nesta experiência, o chefão começa com 5 de vida no alto da tela. Você dispara, liga ou desliga a Guarda do prêmio e avança um quadro de cada vez.',
  },
  'weapon-swap': {
    label: 'Uma arma que muda o tiro',
    explanation:
      'Nesta experiência, a nave começa com o laser, e o plasma está trancado. Você pega o item de plasma, aperta E para trocar a arma e Espaço para disparar.',
  },
  // ⭐ As cenas `jeito-*` (O Jogo do Meu Jeito, 29/11/2026): o contexto mora no arquivo da cena.
  ...porCenaDoJeito((c) => c.contexto),
}

/**
 * ⚠️ `Record<SceneId, …>`: o TS reprova a cena nova que chegar sem as duas perguntas.
 *
 * ⚠️⚠️ A ORDEM das alternativas é conteúdo, e foi alternada à mão (lote 2 do Raio-X, 16/09/2026).
 * Antes a resposta certa era a PRIMEIRA em 80 das 84 perguntas, e o player não embaralha: a
 * criança aprendia depressa que "a primeira é a certa", e o palpite deixava de ser palpite. Hoje
 * a certa vem primeiro em cerca de metade.
 *
 * ⚠️⚠️ E sem VAIVÉM (review do lote 2): a primeira alternância trocava a certa de lado em 37 de 44
 * cenas vizinhas, com trechos de onze em alternância perfeita, que é tão adivinhável quanto "a
 * primeira é a certa". `questions-order.test.ts` reprova trecho de alternância maior que 4 e de
 * repetição maior que 3, na ordem do catálogo E na ordem real de cada curso. Mudou uma ordem aqui?
 * Rode aquele teste: ele diz em que trecho quebrou.
 */
const SCENE_QUESTION_DEFINITIONS: Record<SceneId, SceneQuestionDefinition> = {
  'island-3d': {
    prediction: {
      prompt: 'A chave está atrás da pedra. O que pode acontecer ao olhar de lado?',
      choices: [
        { id: 'aparece', label: 'A chave pode aparecer sem sair do lugar' },
        {
          id: 'anda',
          label: 'A chave precisa andar para aparecer',
          shows: 'A chave apareceu em outra vista, no mesmo lugar.',
        },
      ],
      correctChoiceId: 'aparece',
      revealOn: 'other-view',
    },
    explain: {
      prompt: 'Ao mudar o ponto de vista, o que mudou no mundo?',
      choices: [
        { id: 'objeto', label: 'A chave mudou de lugar' },
        { id: 'vista', label: 'Mudou o lugar de onde olhamos' },
      ],
      correctChoiceId: 'vista',
      explanation: 'A câmera mudou. A chave e a pedra continuaram no mesmo lugar.',
    },
  },
  /* ── A tela e quem a lê ──────────────────────────────────────────────────────────────────── */
  'fixed-vs-read': {
    prediction: {
      prompt:
        'O x do tiro está com o número 400 escrito. Você leva a nave para a beirada da direita e atira. De onde sai o tiro?',
      choices: [
        {
          id: 'nave',
          label: 'De perto da nave',
          shows: 'As duas marquinhas caíram no mesmo lugar: x 400.',
        },
        { id: 'meio', label: 'Do meio da tela, onde está o 400' },
      ],
      correctChoiceId: 'meio',
      revealOn: 'same-spot',
    },
    explain: {
      prompt: 'A nave anda o tempo todo. O que faz o tiro novo nascer sempre nela?',
      choices: [
        { id: 'leitura', label: 'Ler o centro x da nave na hora do disparo' },
        { id: 'escrito', label: 'Escrever o número 400 no x do tiro' },
      ],
      correctChoiceId: 'leitura',
      explanation:
        'O número escrito fica igual. O bloco de leitura pergunta onde a nave está na hora do disparo. O tiro que já saiu segue o caminho dele.',
    },
  },
  'collision-pair': {
    prediction: {
      prompt:
        'Três tiros e três pedras estão no jogo. Um tiro encosta numa pedra, e o comando manda tirar o grupo asteroides. O que some?',
      choices: [
        {
          id: 'uma',
          label: 'Só a pedra que foi atingida',
          shows: 'O contador de pedras foi de 3 para 0.',
        },
        { id: 'todas', label: 'Todas as pedras do jogo' },
      ],
      correctChoiceId: 'todas',
      revealOn: 'whole-group',
    },
    explain: {
      prompt: 'Dentro dessa colisão, quem é asteroide?',
      choices: [
        { id: 'uma', label: 'A pedra que participou daquele encontro' },
        { id: 'todas', label: 'Todas as pedras do grupo ao mesmo tempo' },
      ],
      correctChoiceId: 'uma',
      explanation:
        'O bloco dá um apelido para cada um dos dois que se encostaram. O apelido vale só dentro daquela trombada, e as outras pedras continuam no jogo.',
    },
  },
  invincibility: {
    prediction: {
      prompt:
        'Imagine a nave com três vidas e três pedras diferentes a caminho, com 45 quadros de proteção. Quantas vidas sobram?',
      choices: [
        {
          id: 'nenhuma',
          label: 'Nenhuma',
          shows: 'As três pedras bateram. Só a primeira tirou vida; restaram dois corações.',
        },
        { id: 'duas', label: 'Duas' },
      ],
      correctChoiceId: 'duas',
      revealOn: 'window',
    },
    explain: {
      prompt: 'Por que só a primeira batida tirou vida quando a proteção estava em 45?',
      choices: [
        { id: 'janela', label: 'Os danos seguintes foram ignorados enquanto a proteção contava' },
        { id: 'infinitas', label: 'A nave ficou com vidas infinitas até o fim da partida' },
      ],
      correctChoiceId: 'janela',
      explanation:
        'A proteção é uma janela de tempo. Enquanto conta, dano novo não entra. Quando chega a zero, a próxima batida volta a tirar vida.',
    },
  },
  'number-line': {
    prediction: {
      prompt: 'Na régua, qual dos dois é o maior: -5 ou -9?',
      choices: [
        { id: 'menos-cinco', label: '-5, porque está mais à direita' },
        {
          id: 'menos-nove',
          label: '-9, porque 9 é maior que 5',
          shows: 'Na régua, o -9 mora à esquerda do -5. Quem está mais à direita é o maior.',
        },
      ],
      correctChoiceId: 'menos-cinco',
      revealOn: 'greater',
    },
    explain: {
      prompt: 'Se o sinal ficar no igual, o que acontece com uma base que começa em -5?',
      choices: [
        { id: 'para', label: 'Ela para no -9, igual.' },
        { id: 'nao-muda', label: 'Ela nunca muda, porque -5 não é igual a -9' },
      ],
      correctChoiceId: 'nao-muda',
      explanation:
        'Com o igual, a pergunta só diz sim no -9 exato. A base começa no -5, então a resposta é não já na primeira vez e ela fica parada.',
    },
  },

  'copy-vs-original': {
    prediction: {
      prompt:
        'Você exporta o jogo que está na aula do Desafio. O que acontece com o jogo que estava lá?',
      choices: [
        { id: 'continua', label: 'Ele continua na aula, inteiro' },
        {
          id: 'sai',
          label: 'Ele sai da aula e vai para dentro do arquivo',
          shows: 'O jogo continuou na aula. O arquivo levou uma cópia.',
        },
      ],
      correctChoiceId: 'continua',
      revealOn: 'exported',
    },
    explain: {
      prompt: 'Você pintou a nave de outra cor no projeto do Estúdio. E a nave do jogo da aula?',
      choices: [
        { id: 'junto', label: 'Muda junto, porque é o mesmo jogo' },
        { id: 'antes', label: 'Continua com a cor de antes' },
      ],
      correctChoiceId: 'antes',
      explanation:
        'O arquivo levou uma cópia. Depois de importar, são dois jogos separados: cada um guarda o que você fizer nele.',
    },
  },

  'once-vs-always': {
    prediction: {
      prompt: 'Uma ficha em Ao iniciar age quantas vezes quando o jogo começa?',
      choices: [
        { id: 'uma', label: 'Uma vez, no começo.' },
        {
          id: 'sempre',
          label: 'Uma vez em cada passo.',
          shows: 'Depois de três passos, o contador da ficha em Ao iniciar marcou 1.',
        },
      ],
      correctChoiceId: 'uma',
      revealOn: 'once',
    },
    explain: {
      prompt: 'Uma ação prepara o jogo; outra continua enquanto ele funciona. Onde vai cada uma?',
      choices: [
        { id: 'juntas', label: 'As duas em Enquanto estiver rodando.' },
        { id: 'separadas', label: 'Preparar em Ao iniciar; repetir no motor.' },
      ],
      correctChoiceId: 'separadas',
      explanation:
        'Ao iniciar acontece uma vez. Enquanto estiver rodando continua agindo a cada passo do jogo.',
    },
  },
  coordinates: {
    prediction: {
      prompt: 'Se você AUMENTAR o y, para onde o Dino vai?',
      choices: [
        { id: 'cima', label: 'Para cima', shows: 'Aumentando o y, o Dino desceu.' },
        { id: 'baixo', label: 'Para baixo' },
      ],
      correctChoiceId: 'baixo',
      revealOn: 'down',
    },
    explain: {
      // ⚠️ Aplicar num caso novo, que é o que o pulo da Aula 3 vai pedir. A pergunta antiga ("o
      // que é o endereço?") tinha como errada "um número só", que ninguém escolhe.
      prompt: 'Você quer o Dino mais perto da beirada de baixo da tela. O que faz com o y?',
      choices: [
        { id: 'diminui', label: 'Diminuo o y.' },
        { id: 'aumenta', label: 'Aumento o y.' },
      ],
      correctChoiceId: 'aumenta',
      explanation:
        'Na tela, o y começa em 0 lá no alto. Quanto maior o y, mais embaixo o Dino fica.',
    },
  },
  'screen-reader': {
    prediction: {
      // ⚠️ "Quem não enxerga consegue saber como se joga?" já dizia a resposta na pergunta, e a
      // errada ("o desenho conta sozinho") era espantalho. A crença de verdade é achar que o
      // computador descreve o desenho.
      prompt:
        'Quando você apertar “Ouvir a tela” sem escrever uma descrição do jogo, o que o leitor de tela vai dizer?',
      choices: [
        {
          id: 'dino',
          label: 'Um Dino correndo e pulando cactos.',
          // ⚠️ Com aspas: sem elas "Tela do jogo. Imagem." se lia como duas frases soltas.
          shows: 'O leitor de tela disse só "Tela do jogo. Imagem."',
        },
        { id: 'imagem', label: 'Só "Tela do jogo. Imagem."' },
      ],
      correctChoiceId: 'imagem',
      revealOn: 'heard-empty',
    },
    explain: {
      prompt: 'Qual frase ajuda mais quem não está vendo a tela?',
      choices: [
        { id: 'ajuda', label: 'Corra com o Dino e pule os cactos apertando espaço.' },
        { id: 'vaga', label: 'Um jogo muito legal com o Dino.' },
      ],
      correctChoiceId: 'ajuda',
      explanation:
        'A frase que serve diz o que fazer no jogo e como jogar. Sem ela, quem usa o leitor de tela ouve só que ali tem uma imagem.',
    },
  },
  'stage-size': {
    prediction: {
      prompt: 'Sem a borda, dá para ver onde a tela do jogo acaba?',
      choices: [
        { id: 'nao', label: 'Não dá, a tela some no fundo.' },
        {
          id: 'da',
          label: 'Dá, a tela aparece sozinha.',
          shows: 'Sem a borda, a tela sumia no fundo, e só apareceu quando a borda ligou.',
        },
      ],
      correctChoiceId: 'nao',
      revealOn: 'border-on',
    },
    explain: {
      prompt: 'Quem decide o tamanho da tela do jogo?',
      choices: [
        { id: 'monitor', label: 'O tamanho do monitor de quem joga.' },
        { id: 'escolha', label: 'Você, com dois números: largura e altura.' },
      ],
      correctChoiceId: 'escolha',
      explanation:
        'A tela do jogo é uma medida que você escolhe. A borda só mostra esse limite. Ela não cria o limite.',
    },
  },
  'draw-loop': {
    prediction: {
      prompt: 'Se o jogo desenhar sem limpar antes, o que aparece?',
      choices: [
        {
          id: 'um',
          label: 'Um Dino só, andando',
          shows: 'Sem limpar, os desenhos de antes continuaram na tela.',
        },
        // ⚠️ "Um rastro de vários Dinos" saía "Um rastro de vários naves" com o elenco.
        { id: 'rastro', label: 'Um rastro de Dinos' },
      ],
      correctChoiceId: 'rastro',
      revealOn: 'trail',
    },
    explain: {
      prompt: 'O que faz o desenho parecer que se mexe?',
      choices: [
        { id: 'repetir', label: 'Desenhar de novo a cada quadro, limpando antes.' },
        { id: 'empurrar', label: 'Empurrar o desenho que já estava lá.' },
      ],
      correctChoiceId: 'repetir',
      explanation:
        'O jogo apaga e redesenha muitas vezes por segundo. Sem desenhar de novo, a tela não muda; sem limpar, sobra rastro.',
    },
  },

  /* ── Desenho e animação ──────────────────────────────────────────────────────────────────── */

  /* ── O mundo do jogo ─────────────────────────────────────────────────────────────────────── */
  world: {
    prediction: {
      prompt:
        'Imagine: o Dino já está nos bastidores, mas ainda não apareceu na tela do jogo. Onde está o Dino?',
      choices: [
        { id: 'bastidores', label: 'Nos bastidores, sem aparecer na tela.' },
        {
          id: 'nenhum',
          label: 'Em lugar nenhum. O Dino só existe quando aparece na tela.',
          shows: 'A ficha do Dino ficou nos bastidores, com a tela vazia.',
        },
      ],
      correctChoiceId: 'bastidores',
      revealOn: 'hidden',
    },
    explain: {
      prompt: 'Por que o Dino pode existir nos bastidores sem aparecer na tela?',
      choices: [
        { id: 'duas', label: 'Criar o Dino e mostrar na tela são duas ações diferentes.' },
        { id: 'lento', label: 'O jogo ainda estava carregando o Dino.' },
      ],
      correctChoiceId: 'duas',
      explanation:
        'Criar prepara o Dino nos bastidores. Mostrar na tela é outra ação. Tirar da tela faz o Dino deixar de aparecer, sem apagar o que foi criado.',
    },
  },
  layers: {
    prediction: {
      // ⚠️ A seção é "Quem fica na frente?", e a previsão antiga perguntava se a peça de trás
      // EXISTE, com a ponta do Dino à vista embaixo. ⚠️ Sem particípio ("for desenhado"): o elenco
      // não flexiona o que vem depois de "for".
      prompt: 'Na ordem de desenhar, o Dino vem DEPOIS da floresta. Onde o Dino aparece?',
      choices: [
        { id: 'frente', label: 'Na frente da floresta' },
        {
          id: 'atras',
          label: 'Atrás da floresta',
          shows: 'O Dino ficou na frente da floresta.',
        },
      ],
      correctChoiceId: 'frente',
      revealOn: 'front',
    },
    explain: {
      prompt: 'Quem aparece por cima?',
      choices: [
        { id: 'primeiro', label: 'A peça desenhada primeiro.' },
        { id: 'ultimo', label: 'A peça desenhada por último.' },
      ],
      correctChoiceId: 'ultimo',
      explanation:
        'O jogo pinta uma peça de cada vez. A última pintura fica por cima das outras, como um adesivo colado depois.',
    },
  },
  gravity: {
    prediction: {
      prompt: 'A gravidade está desligada, e o Dino pula. O que acontece?',
      choices: [
        {
          id: 'volta',
          label: 'Sobe e volta ao chão',
          shows: 'Sem gravidade, o Dino continuou subindo e não voltou.',
        },
        { id: 'sobe', label: 'Sobe e não para mais' },
      ],
      correctChoiceId: 'sobe',
      revealOn: 'floating',
    },
    explain: {
      prompt: 'Por que o Dino voltou ao chão?',
      choices: [
        // ⚠️ "O chão atrai quem está no ar" era espantalho. O erro de verdade é achar que o pulo
        // perde a força sozinho, e a explicação antiga ("um empurrão que acaba") reforçava isso.
        { id: 'forca', label: 'O pulo perde a força sozinho.' },
        { id: 'gravidade', label: 'A gravidade puxa para baixo o tempo todo.' },
      ],
      correctChoiceId: 'gravidade',
      explanation:
        'O pulo dá ao Dino uma velocidade para cima. Sem gravidade ela nunca acaba, e o Dino sobe para sempre. A gravidade tira um pouco dessa velocidade a cada quadro, até a subida virar descida.',
    },
  },
  impulse: {
    prediction: {
      // ⚠️ "Um impulso maior leva mais alto?" ninguém erra. O erro típico é achar que a altura
      // cresce na MESMA proporção do número: com 9 o salto chega a 68, com 14 passa de 160.
      prompt:
        'Com impulso 9, o salto chega a 68 de altura. Com impulso 14, até onde o salto chega?',
      // ⚠️⚠️ Ids NOVOS (review do lote 2): `igual` já foi "Não, a altura é sempre a mesma", e o palpite
      // antigo apareceria ao professor com a frase de "Uns 100".
      choices: [
        { id: 'mais-150', label: 'Mais de 150, mais que o dobro' },
        {
          id: 'uns-100',
          label: 'Uns 100, um pouco mais alto',
          shows: 'Com impulso 14, o salto passou de 150 de altura.',
        },
      ],
      correctChoiceId: 'mais-150',
      revealOn: 'other-height',
    },
    explain: {
      prompt: 'Quem decide a altura do salto?',
      choices: [
        { id: 'impulso', label: 'A força do impulso, contra a mesma gravidade.' },
        { id: 'tempo', label: 'O tempo que você segura a tecla.' },
      ],
      correctChoiceId: 'impulso',
      explanation:
        'A gravidade não mudou. Um empurrão maior faz a subida durar mais, e por isso a altura cresce muito.',
    },
  },
  'jump-sound': {
    prediction: {
      // ⚠️ "O som DEVE tocar…?" pedia opinião, e o título da Aula 4 respondia.
      prompt:
        'O som ainda escuta a tecla Espaço. Com o Dino no ar, você aperta Espaço de novo. O que acontece?',
      choices: [
        {
          id: 'nada',
          label: 'Nada: sem pulo novo, sem som',
          // ⚠️ "pulo", a palavra da cena, e o que OLHAR (a coluna da linha do tempo), sem a conta "os sons
          // passaram dos saltos" nem a certa repetida (consertos do review da onda A do lote 5).
          shows: 'A linha do tempo ganhou um som sem pulo.',
        },
        { id: 'toca', label: 'Toca o som, e o Dino não pula de novo' },
      ],
      correctChoiceId: 'toca',
      revealOn: 'false-sound',
    },
    explain: {
      // ⚠️ Com o nome da caixa para onde a PEÇA foi (lote 5 do Raio-X): o fio "Som → Pulou" saiu.
      prompt: 'Por que Tocar efeito foi para Quando o Dino pular?',
      choices: [
        {
          id: 'acontece',
          label: 'Assim o som toca uma vez por pulo, venha da tecla ou do toque.',
        },
        { id: 'igual', label: 'Tanto faz: a tecla e o pulo tocam nas mesmas horas.' },
      ],
      correctChoiceId: 'acontece',
      explanation:
        'A tecla é o que você faz. O pulo é o que o Dino faz. Nem toda tecla vira pulo, e tocar na tela também faz pular. O som que escuta o pulo nunca erra.',
    },
  },
  spawn: {
    prediction: {
      // ⚠️ "a tela", e não "a pista": o Desafio e o Meu Jeito usam a cena no espaço.
      prompt: 'Criando um cacto em CADA quadro, como fica a tela?',
      choices: [
        { id: 'parede', label: 'Uma parede de cactos' },
        {
          id: 'espacada',
          label: 'Cactos bem espaçados',
          shows: 'Em um segundo nasceram cactos colados uns nos outros.',
        },
      ],
      correctChoiceId: 'parede',
      revealOn: 'every-frame',
    },
    explain: {
      prompt: 'O que abriu espaço entre os cactos?',
      choices: [
        { id: 'velocidade', label: 'Deixar os cactos mais rápidos.' },
        { id: 'intervalo', label: 'Esperar um tempo entre uma criação e a outra.' },
      ],
      correctChoiceId: 'intervalo',
      explanation:
        // ⚠️ "deles" não concorda com um obstáculo feminino.
        'A velocidade dos cactos não mudou. O que mudou foi o tempo entre um nascimento e o seguinte, e é isso que vira espaço.',
    },
  },
  cleanup: {
    prediction: {
      prompt: 'Um cacto sai pela esquerda da tela. E agora?',
      choices: [
        {
          id: 'some',
          label: 'Some do jogo',
          // ⚠️ Os NÚMEROS, e não "saiu da tela e continua no grupo", que era a certa repetida.
          // ⚠️ A PRATELEIRA (consertos do review da onda A do lote 5): desde o redesenho a prova é o
          // desenho dos bastidores, e não os números da faixa.
          shows: 'Os cactos que saíram foram para a prateleira dos bastidores.',
        },
        { id: 'fica', label: 'Continua no grupo, fora da vista' },
      ],
      correctChoiceId: 'fica',
      revealOn: 'invisible-stored',
    },
    explain: {
      prompt: 'Por que é preciso uma regra para retirar os cactos que saem?',
      choices: [
        {
          id: 'acumula',
          label: 'Porque sair da tela não apaga nada: eles se acumulam nos bastidores.',
        },
        { id: 'volta', label: 'Porque senão eles voltam pelo outro lado.' },
      ],
      correctChoiceId: 'acumula',
      explanation:
        'A tela é só a janela. Quem saiu dela continua no grupo, ocupando lugar, até alguém mandar retirar.',
    },
  },
  'game-state': {
    prediction: {
      // ⚠️ A pergunta antiga ("já DEVERIA estar contando?") pedia opinião, com a certa ao
      // contrário do que a cena mostra primeiro. Esta é a do professor da Aula 7: um fato.
      prompt: 'No início, antes de começar, nascem cactos?',
      // ⚠️⚠️ Ids NOVOS (review do lote 2): `espera` já foi a CERTA ("Não, deve esperar"), e hoje é a
      // errada. Com o id velho, um palpite guardado mudava de lado sem ninguém ver.
      choices: [
        {
          id: 'so-depois',
          label: 'Não, só depois de começar',
          shows: 'Os cactos nasceram no início, antes de começar.',
        },
        { id: 'ja-nascem', label: 'Sim, já nascem' },
      ],
      correctChoiceId: 'ja-nascem',
      revealOn: 'outside',
    },
    explain: {
      prompt: 'O que faz Criar cacto esperar no início?',
      choices: [
        { id: 'botao', label: 'O botão de começar, que liga o relógio.' },
        { id: 'condicao', label: 'Uma condição: só criar cactos enquanto estiver jogando.' },
      ],
      correctChoiceId: 'condicao',
      explanation:
        'O relógio está sempre lá. A condição é um guarda na porta: ela deixa passar só quando a partida está acontecendo.',
    },
  },
  controls: {
    prediction: {
      // ⚠️ A certa antiga ("alguém precisa ligar o toque") já trazia o conserto dentro dela.
      // ⚠️ "Você toca na tela" (lote 5 do Raio-X): a tela inteira é a área de toque, e o botão
      // "Toque para começar" deixou de existir.
      prompt: 'Você toca na tela de início. O que acontece?',
      choices: [
        { id: 'comeca', label: 'A partida começa', shows: 'A tela continuou no INÍCIO.' },
        { id: 'nada', label: 'Nada acontece' },
      ],
      correctChoiceId: 'nada',
      revealOn: 'missing-touch',
    },
    explain: {
      prompt: 'Por que tocar não começava a partida?',
      choices: [
        { id: 'texto', label: 'O convite estava escrito errado.' },
        { id: 'ligacao', label: 'Nada no jogo escutava o toque.' },
      ],
      correctChoiceId: 'ligacao',
      explanation:
        // ⚠️ Sem "o evento escuta" e "a promessa virou verdade" (full review de experiência, B11).
        'Escrever toque na tela não liga nada. O jogo só começa quando o toque está na caixa que chama Começar. Agora o convite e o jogo dizem a mesma coisa.',
    },
  },
  'touch-response': {
    prediction: {
      prompt: 'O que muda quando um toque ganha uma ação?',
      choices: [
        { id: 'responde', label: 'O jogo pode responder ao toque.' },
        {
          id: 'nada',
          label: 'O jogo continua igual.',
          shows: 'Com a reação ligada, o personagem apareceu depois do toque.',
        },
      ],
      correctChoiceId: 'responde',
      revealOn: 'responds',
    },
    explain: {
      prompt: 'O que fez o personagem aparecer?',
      choices: [
        { id: 'toque', label: 'O toque ligado à ação de revelar.' },
        { id: 'tempo', label: 'Esperar o tempo passar.' },
      ],
      correctChoiceId: 'toque',
      explanation: 'O toque foi o acontecimento. A ação ligada a ele revelou o personagem.',
    },
  },
  'found-counter': {
    prediction: {
      prompt: 'Imagine que você procurou, mas não achou ninguém. O número Achados mudaria?',
      choices: [
        { id: 'nao', label: 'Não, porque ninguém foi encontrado.' },
        {
          id: 'sim',
          label: 'Sim, porque eu procurei.',
          shows: 'Ao procurar sem encontrar, Achados não mudou.',
        },
      ],
      correctChoiceId: 'nao',
      revealOn: 'no-find',
    },
    explain: {
      prompt: 'Quando Achados aumenta?',
      choices: [
        { id: 'qualquer-busca', label: 'Sempre que eu procuro.' },
        { id: 'encontro', label: 'Quando encontro mais um personagem.' },
      ],
      correctChoiceId: 'encontro',
      explanation: 'Achados guarda quantos personagens foram encontrados nesta busca.',
    },
  },
  // Modelos disponíveis para outros autores. O Farol não ativa palpite nem pergunta final aqui.
  'collect-and-remember': {
    prediction: {
      prompt:
        'Com Guardar a coleta desligado, a chave sai do chão. O que você espera ver em temChave?',
      choices: [
        {
          id: 'verdadeiro',
          label: 'Verdadeiro, porque a chave saiu do chão.',
          shows: 'A chave saiu do chão e temChave continuou falso.',
        },
        { id: 'falso', label: 'Falso, mesmo com a chave fora da tela.' },
      ],
      correctChoiceId: 'falso',
      revealOn: 'collected-without-memory',
    },
    explain: {
      prompt: 'O aviso de coleta apareceu nos dois modos. O que fez temChave mudar?',
      choices: [
        { id: 'aviso', label: 'A mensagem que apareceu na tela.' },
        { id: 'guardar', label: 'A regra de guardar a coleta ligada no encontro.' },
      ],
      correctChoiceId: 'guardar',
      explanation:
        'O aviso mostra uma mensagem. A regra de guardar a coleta é que altera temChave no encontro com a chave.',
    },
  },
  'lighthouse-key': {
    prediction: {
      prompt: 'O personagem chega à porta sem a chave. O que você acha que acontece?',
      choices: [
        { id: 'abre', label: 'A porta abre.', shows: 'A porta continuou fechada.' },
        { id: 'fecha', label: 'A porta continua fechada.' },
      ],
      correctChoiceId: 'fecha',
      revealOn: 'locked-without-key',
    },
    explain: {
      prompt: 'Por que a mesma porta abriu na segunda tentativa?',
      choices: [
        // ⚠️ A certa em primeiro AQUI é a régua do catálogo (`questions-order.test.ts`): com a cena da
        // coleta entrando antes, a alternância do catálogo inteiro pede esta ordem.
        { id: 'chave', label: 'Porque o personagem estava com a chave.' },
        { id: 'tempo', label: 'Porque passou mais tempo.' },
      ],
      correctChoiceId: 'chave',
      explanation: 'O jogo conferiu se o personagem tinha a chave antes de abrir a porta.',
    },
  },
  'coin-counter': {
    prediction: {
      prompt:
        'Com A moeda some ligado, o personagem pega uma moeda, se afasta e volta ao mesmo lugar. O que acontece com moedas?',
      choices: [
        {
          id: 'soma',
          label: 'moedas soma 1 de novo.',
          shows: 'moedas ficou igual: a moeda já tinha sumido.',
        },
        { id: 'igual', label: 'moedas continua igual.' },
      ],
      correctChoiceId: 'igual',
      revealOn: 'no-double',
    },
    explain: {
      prompt: 'Por que o baú não abriu com 6 moedas na regra "igual a 5"?',
      choices: [
        { id: 'igual', label: 'Porque 6 não é igual a 5.' },
        { id: 'pouco', label: 'Porque 6 moedas ainda é pouco.' },
      ],
      correctChoiceId: 'igual',
      explanation:
        '"Igual a 5" só abre com exatamente 5. "Pelo menos 5" abre com 5, 6 ou mais: é a regra que o jogo precisa.',
    },
  },
  'two-pieces': {
    prediction: {
      prompt:
        'A pergunta da cabana é temChave e temEmblema. O personagem pega só a chave e encosta na cabana. O que acontece?',
      choices: [
        {
          id: 'abre',
          label: 'A cabana abre.',
          shows: 'A cabana continuou fechada: falta o emblema.',
        },
        { id: 'fechada', label: 'A cabana continua fechada.' },
      ],
      correctChoiceId: 'fechada',
      revealOn: 'one-closed',
    },
    explain: {
      prompt: 'Por que, com "ou", a cabana abriu com uma peça só?',
      choices: [
        { id: 'basta', label: 'Porque com "ou" basta uma das duas ser verdadeira.' },
        { id: 'chave', label: 'Porque a chave sozinha sempre abre portas.' },
      ],
      correctChoiceId: 'basta',
      explanation:
        'Com "ou", uma resposta verdadeira já basta. Com "e", as duas precisam ser verdadeiras: é a regra que a cabana precisa.',
    },
  },
  'timed-bridge': {
    prediction: {
      prompt:
        'Imagine que o personagem puxa a alavanca, espera 2 segundos e encosta na ponte. A ponte sobe 4 segundos depois da puxada. O que acontece?',
      choices: [
        { id: 'atravessa', label: 'Ele atravessa e o sino toca.' },
        {
          id: 'fica',
          label: 'A ponte já subiu e ele fica na praia.',
          shows: 'Com 2 segundos a ponte ainda estava baixada, e o personagem atravessou.',
        },
      ],
      correctChoiceId: 'atravessa',
      revealOn: 'in-time',
    },
    explain: {
      prompt: 'Por que, no começo do jogo, o "depois de 4 segundos" não fez a ponte subir de novo?',
      choices: [
        {
          id: 'uma-vez',
          label: 'Porque o relógio só começa quando o bloco roda, e no começo ele roda uma vez só.',
        },
        { id: 'quebrou', label: 'Porque o relógio quebra depois de contar uma vez.' },
      ],
      correctChoiceId: 'uma-vez',
      explanation:
        'O "depois de" começa a contar quando o bloco roda. Dentro da alavanca, ele roda a cada puxada; no começo do jogo, uma vez só.',
    },
  },
  'symbol-sequence': {
    prediction: {
      prompt:
        'Imagine que o personagem toca o sol e depois a estrela, pulando a lua. O que acontece?',
      choices: [
        { id: 'recomeca', label: 'A tentativa recomeça: passo volta a 0 e o sol apaga.' },
        {
          id: 'abre',
          label: 'O baú abre, porque a estrela é o último símbolo.',
          shows: 'O baú continuou fechado: passo voltou a 0 e o sol apagou.',
        },
      ],
      correctChoiceId: 'recomeca',
      revealOn: 'out-of-turn',
    },
    explain: {
      prompt: 'Por que o baú que só conta abriu com a ordem errada?',
      choices: [
        { id: 'sorte', label: 'Porque a ordem errada às vezes funciona por sorte.' },
        {
          id: 'nao-lembra',
          label: 'Porque contar não lembra a ordem: só o passo lembra até onde a sequência chegou.',
        },
      ],
      correctChoiceId: 'nao-lembra',
      explanation:
        'O contador só sabe quantos símbolos foram tocados. O passo guarda até onde a sequência chegou, e cada símbolo confere se é a vez dele.',
    },
  },
  'lighthouse-position': {
    prediction: {
      prompt: 'Você muda só o x da chave. Para onde a chave vai?',
      choices: [
        { id: 'lado', label: 'Para o lado.' },
        {
          id: 'altura',
          label: 'Para cima ou para baixo.',
          shows: 'A chave mudou de lado e continuou na mesma altura.',
        },
      ],
      correctChoiceId: 'lado',
      revealOn: 'mover-horizontal',
    },
    explain: {
      prompt: 'Qual número você muda para levar a chave mais para baixo?',
      choices: [
        { id: 'x', label: 'Aumento a Posição horizontal x.' },
        { id: 'y', label: 'Aumento a Posição vertical y.' },
      ],
      correctChoiceId: 'y',
      explanation: 'O y cresce para baixo na tela. Mudar só o y conserva o x da chave.',
    },
  },
  // Modelo para outros autores: o Dia 1 do Farol usa a cena sem pergunta final.
  'lighthouse-walk': {
    prediction: {
      prompt: 'A seta para a direita está solta e o jogo avança um quadro. O que o personagem faz?',
      // ⚠️ A certa em primeiro AQUI é a régua do catálogo (`questions-order.test.ts`): com a cena
      // entrando depois da porta, a sequência das previsões repetia o segundo lugar quatro vezes.
      choices: [
        { id: 'parado', label: 'Fica parado no mesmo lugar.' },
        {
          id: 'anda',
          label: 'Anda um pouco para a direita.',
          shows: 'O quadro avançou e o x do personagem continuou o mesmo.',
        },
      ],
      correctChoiceId: 'parado',
      revealOn: 'still-without-arrow',
    },
    explain: {
      prompt: 'O que fez o personagem andar?',
      choices: [
        { id: 'uma-vez', label: 'Apertar a seta uma vez leva até o fim do caminho.' },
        {
          id: 'cada-quadro',
          label: 'A cada quadro com a seta segurada, o personagem anda um pouco.',
        },
      ],
      correctChoiceId: 'cada-quadro',
      explanation:
        'O jogo repete o movimento a cada quadro. Com a seta segurada, cada quadro soma a velocidade ao x.',
    },
  },
  restart: {
    prediction: {
      // ⚠️⚠️ Lote 5 do Raio-X: "recomeça sozinha?" não era a crença ingênua da aula. O erro típico é
      // achar que voltar para o início já recomeça, e a pista com os cactos mostra que não.
      // Ids novos: a pergunta mudou de sentido.
      prompt:
        'Se o toque no fim só voltar para a tela de início, o que acontece com os cactos da partida?',
      choices: [
        {
          id: 'somem',
          label: 'Somem sozinhos',
          shows: 'Os cactos da partida anterior continuaram na pista.',
        },
        { id: 'continuam', label: 'Continuam na pista' },
      ],
      correctChoiceId: 'continuam',
      revealOn: 'screen-only',
    },
    explain: {
      // ⚠️ Sem "placar": a cena não tem placar, e a Aula 9 vem antes de ele existir.
      prompt: 'O que Reiniciar o jogo faz que Mudar o estado do jogo para inicio não faz?',
      choices: [
        { id: 'tela', label: 'Só mostra a tela de início.' },
        { id: 'reinicia', label: 'Limpa a pista para a partida nova começar do zero.' },
      ],
      correctChoiceId: 'reinicia',
      explanation:
        'Trocar de tela não apaga nada. Se ninguém limpar a pista, a partida nova começa com os cactos da velha.',
    },
  },
  hitbox: {
    prediction: {
      // ⚠️⚠️ Lote 5 do Raio-X: a cena abre com a área GRANDE, e a pergunta é sobre QUANDO aparece o
      // BATEU com ela. Ids novos: a pergunta mudou de sentido.
      prompt: 'Com esta área grande, quando vai aparecer BATEU?',
      // ⚠️ A certa em PRIMEIRO aqui, pela régua do vaivém (`questions-order.test.ts`).
      choices: [
        { id: 'antes', label: 'Antes de os desenhos se encostarem' },
        {
          id: 'desenhos',
          label: 'Só quando os desenhos se encostarem',
          shows: 'Apareceu BATEU com um vão entre os dois desenhos.',
        },
      ],
      correctChoiceId: 'antes',
      revealOn: 'contact',
    },
    explain: {
      prompt: 'O que o jogo usa para saber que houve batida?',
      choices: [
        { id: 'area', label: 'Áreas invisíveis em volta de cada um.' },
        { id: 'pixel', label: 'Os pixels coloridos de cada desenho.' },
      ],
      correctChoiceId: 'area',
      explanation:
        'O desenho é para os olhos; a área é para a conta. Diminuir só a área deixa a batida justa, sem mudar o tamanho do Dino.',
    },
  },
  score: {
    prediction: {
      // ⚠️⚠️ Lote 5 do Raio-X: a pergunta é sobre o ERRO que a cena mostra primeiro (a peça solta
      // soma até no início). Ids novos: a pergunta mudou de sentido.
      prompt: 'Com Somar ponto solto, o placar cresce na tela de início?',
      // ⚠️ A certa em PRIMEIRO aqui, pela régua do vaivém (`questions-order.test.ts`).
      choices: [
        { id: 'cresce-no-inicio', label: 'Sim, cresce até no início' },
        {
          id: 'espera',
          label: 'Não, espera o jogo começar',
          shows: 'Com a peça solta, o placar cresceu na tela de início.',
        },
      ],
      correctChoiceId: 'cresce-no-inicio',
      revealOn: 'score-idle-wrong',
    },
    explain: {
      prompt: 'Por que o placar parou no fim?',
      choices: [
        {
          id: 'condicao',
          label: 'Porque Somar ponto está dentro do bloco “o estado do jogo é jogando ?”.',
        },
        { id: 'apaga', label: 'Porque o jogo apaga os pontos no fim.' },
      ],
      correctChoiceId: 'condicao',
      explanation:
        'O número continua guardado no fim. O relógio decide de quanto em quanto tempo somar, e o Se decide em quais telas.',
    },
  },
  lives: {
    prediction: {
      // ⚠️ "Imagine:" (full review de experiência, M5): a faixa de abertura diz "pontos: 0".
      prompt:
        'Imagine: o Dino já tem pontos e bate no cacto, com Perder uma vida em Quando bater. O que muda?',
      choices: [
        { id: 'vidas', label: 'Só as vidas' },
        {
          id: 'as-duas',
          label: 'As vidas e o placar',
          // ⚠️ "a batida não tirou ponto", e não "ficou igual": com o relógio andando, o placar pode
          // subir no mesmo instante da batida.
          shows: 'A batida não tirou nenhum ponto do placar.',
        },
      ],
      correctChoiceId: 'vidas',
      revealOn: 'points-stay',
    },
    explain: {
      prompt: 'Ponto e vida são a mesma contagem?',
      choices: [
        { id: 'duas', label: 'São duas, e cada uma muda pelo seu próprio motivo.' },
        { id: 'uma', label: 'São a mesma coisa, mostrada de dois jeitos.' },
      ],
      correctChoiceId: 'duas',
      explanation:
        'O ponto sobe com o tempo jogado; a vida cai na batida. Uma não mexe na outra, porque são dois números separados.',
    },
  },
  random: {
    prediction: {
      // ⚠️⚠️ Lote 5 do Raio-X: a pergunta VOLTOU a ser a da repetição, porque agora o sorteio é de
      // verdade e a régua mostra a marquinha "2×". Antes os exemplos fixos nunca repetiam, e a
      // pergunta tinha sido trocada por uma que a tela conseguia responder. Ids novos.
      prompt: 'Sorteando o lugar, dois cactos podem nascer no mesmo ponto?',
      choices: [
        {
          id: 'nunca-repete',
          label: 'Nunca, o sorteio evita repetir',
          shows: 'Um lugar saiu de novo, e a marquinha dele ganhou 2×.',
        },
        { id: 'pode-repetir', label: 'Podem sim' },
      ],
      correctChoiceId: 'pode-repetir',
      revealOn: 'repeat',
    },
    explain: {
      prompt: 'O que o sorteio garante?',
      choices: [
        { id: 'diferente', label: 'Um valor diferente do anterior.' },
        { id: 'faixa', label: 'Um valor dentro dos limites que você escolheu.' },
      ],
      correctChoiceId: 'faixa',
      explanation:
        'Sortear é tirar um número da faixa, e a faixa é sua. Repetir é possível, e é por isso que o percurso parece novo sem ser controlado.',
    },
  },
  acceleration: {
    prediction: {
      // ⚠️ Sem "A base parou em −9" (review do lote 2): era a meta `base-limit` dita antes do gesto.
      prompt: 'Com a condição Se velocidade > −9 ligada, um cacto novo ainda pode sair com −10?',
      choices: [
        {
          id: 'nunca',
          label: 'Não, −9 é o limite',
          shows: 'Com a base parada em −9, o sorteio tirou mais 1 e nasceu um cacto −10.',
        },
        { id: 'sorteio', label: 'Pode, se o sorteio tirar mais 1' },
      ],
      correctChoiceId: 'sorteio',
      revealOn: 'variation-limit',
    },
    explain: {
      // ⚠️ Lote 5 do Raio-X: a CONDIÇÃO do Estúdio, e não a "placa de limite".
      prompt: 'A condição Se velocidade > −9 segura o quê?',
      choices: [
        { id: 'tudo', label: 'Qualquer velocidade que aparece no jogo.' },
        { id: 'base', label: 'Só a base, antes do sorteio.' },
      ],
      correctChoiceId: 'base',
      // ⚠️ "A base SOBE até o teto" com um número que desce de −5 para −9.
      explanation:
        'A base fica mais rápida até −9 e para. O sorteio vem depois e ainda pode tirar mais 1, por isso sai −10 às vezes.',
    },
  },

  /* ── O núcleo do Iniciante 2D ────────────────────────────────────────────────────────────── */
  velocity: {
    prediction: {
      // ⚠️ A previsão do zero ficava fora do assunto nas demonstrações do número NEGATIVO (Aulas 5
      // e 12), e a frase embaixo do palco respondia ("a velocidade é zero").
      prompt: 'Com a velocidade para o lado em −5, para que lado o Dino vai?',
      choices: [
        { id: 'esquerda', label: 'Para a esquerda' },
        {
          id: 'direita',
          label: 'Para a direita',
          // ⚠️ "com o número negativo", e não "com −5": a instrução deixa a criança escolher o número.
          shows: 'Com o número negativo, o x diminuiu e o Dino foi para a esquerda.',
        },
      ],
      correctChoiceId: 'esquerda',
      revealOn: 'left',
    },
    explain: {
      prompt: 'O que a velocidade faz em cada quadro?',
      choices: [
        { id: 'soma', label: 'Ela é somada na posição.' },
        { id: 'destino', label: 'Ela marca o lugar de chegada.' },
      ],
      correctChoiceId: 'soma',
      explanation:
        'A cada quadro o jogo faz posição mais velocidade. Por isso zero não move o Dino, e o sinal decide para que lado anda.',
    },
  },

  variable: {
    prediction: {
      // ⚠️ "com a tela desligada" era a metáfora errada: quem fica desligado é o MOSTRAR.
      // ⚠️⚠️ Lote 5 do Raio-X: os números do jogo do Desafio (a caixa nasce com 0 e cada acerto soma
      // 1). Ids novos: a pergunta mudou de números.
      // ⚠️⚠️ UM acerto, e não três (consertos do review da onda A do lote 5): o `revealOn` é
      // `changed-hidden`, que cai no PRIMEIRO "somar", e o palpite "três acertos… 3" voltava com a caixa
      // em 1. A pergunta fica exata no instante da revelação. `zero` é a mesma crença; `um` é id novo.
      // ⚠️ "Imagine:" (full review de experiência, M5): na abertura a caixa pontos ainda não existe.
      prompt:
        'Imagine: a caixa pontos guarda 0. Um acerto soma 1, com Mostrar placar desligado. Quanto a caixa guarda?',
      choices: [
        { id: 'um', label: '1' },
        {
          id: 'zero',
          label: '0, porque ninguém viu',
          shows: 'O número da caixa mudou, mesmo sem aparecer na tela.',
        },
      ],
      correctChoiceId: 'um',
      revealOn: 'changed-hidden',
    },
    explain: {
      prompt: 'Guardar, mudar e mostrar são quantas coisas?',
      choices: [
        { id: 'uma', label: 'Uma só, feita em três passos.' },
        { id: 'tres', label: 'Três coisas diferentes.' },
      ],
      correctChoiceId: 'tres',
      explanation:
        'O valor existe guardado, muda sem ninguém ver, e mostrar só copia para a tela o que já estava lá.',
    },
  },

  /* ── O motor, o 3D e o ateliê ────────────────────────────────────────────────────────────── */

  // A meta do jogo (Nave, Dia 5, 02/11/2026): o erro típico é achar que chegar à meta sempre vale.
  'score-goal': {
    prediction: {
      prompt:
        'A placa diz 26 e o sinal é maior que (>). Quando o placar chegar a 26, o jogo já dá a vitória?',
      choices: [
        { id: 'ainda-nao', label: 'Ainda não: o placar precisa passar de 26' },
        {
          id: 'ja',
          label: 'Já dá, porque chegou à meta',
          shows: 'O placar chegou a 26 e a partida continuou. A vitória veio no acerto seguinte.',
        },
      ],
      correctChoiceId: 'ainda-nao',
      revealOn: 'maior-pula',
    },
    explain: {
      prompt: 'Para chegar a 26 já valer a vitória, qual sinal a meta precisa?',
      choices: [
        { id: 'maior-igual', label: 'Maior ou igual (≥).' },
        { id: 'maior', label: 'Maior que (>).' },
      ],
      correctChoiceId: 'maior-igual',
      explanation:
        'Com maior ou igual, o placar igual à meta já conta. Com maior que, o placar precisa passar da meta. E a placa é uma constante: durante a partida, ela não muda.',
    },
  },
  // O escudo temporário (28/11/2026): o erro típico é achar que pegar o item basta, e que a pedra
  // sempre tira vida (ou que o escudo dura a partida inteira).
  'timed-shield': {
    prediction: {
      prompt:
        'A nave pegou o escudo agora. Uma pedra bate daqui a 2 segundos. O que acontece com as vidas?',
      choices: [
        {
          id: 'perde',
          label: 'A nave perde uma vida, como sem escudo',
          shows: 'A pedra bateu com o Escudo maior que 0 e só saiu. As vidas ficaram iguais.',
        },
        { id: 'iguais', label: 'As vidas ficam iguais: a pedra só sai' },
      ],
      correctChoiceId: 'iguais',
      revealOn: 'shield-protects',
    },
    explain: {
      prompt: 'O Escudo chegou a 0 e outra pedra bateu. O que aconteceu com as vidas?',
      choices: [
        { id: 'perdeu', label: 'A nave perdeu uma vida, como sem escudo.' },
        { id: 'nada', label: 'Nada: o escudo protege até o fim da partida.' },
      ],
      correctChoiceId: 'perdeu',
      explanation:
        'Pegar o item liga o Escudo em 5, e o Escudo desce 1 a cada segundo. Enquanto o Escudo é maior que 0, a pedra só sai. Quando o Escudo chega a 0, a batida volta a tirar vida, até a nave pegar o item de novo.',
    },
  },
  // O tiro triplo (28/11/2026): o erro típico é achar que três lasers sempre acertam três pedras,
  // ou que o laser do lado sai "mais forte" em vez de andar para o lado.
  'spread-shot': {
    prediction: {
      prompt:
        'O tiro triplo está ligado com desvio 0. A nave dispara uma vez. Quantas pedras os lasers acertam?',
      choices: [
        {
          id: 'tres',
          label: 'Três: cada laser acerta uma pedra',
          shows: 'Os três lasers seguiram juntos pelo mesmo caminho, e só a pedra do meio saiu.',
        },
        { id: 'uma', label: 'Uma só: a pedra do meio' },
      ],
      correctChoiceId: 'uma',
      revealOn: 'triple-stacked',
    },
    explain: {
      prompt: 'Com o tiro triplo e desvio 2, por que os lasers chegam a pedras diferentes?',
      choices: [
        { id: 'forca', label: 'Os lasers dos lados saem com mais força.' },
        { id: 'lado', label: 'Cada laser anda para o lado de um jeito diferente.' },
      ],
      correctChoiceId: 'lado',
      explanation:
        'Os três lasers sobem 7 a cada quadro. O laser do meio não anda para o lado; os lasers dos lados andam 2 para a esquerda ou para a direita a cada quadro. A velocidade para o lado escolhe o caminho de cada laser: com desvio 0 os três seguem juntos, e com desvio 1 os lasers dos lados passam entre as pedras.',
    },
  },
  // O inimigo que atira (28/11/2026): o erro típico é achar que todo tiro da inimiga sai de onde ela
  // está, mesmo com a origem num lugar fixo (e, na pergunta final, que o tiro já criado segue a
  // inimiga).
  'enemy-fire': {
    prediction: {
      prompt:
        'A origem do tiro é No meio, e a inimiga está na ponta esquerda. De onde sai o próximo tiro?',
      choices: [
        { id: 'meio', label: 'Do meio da tela, como os outros tiros' },
        {
          id: 'inimiga',
          label: 'Da ponta esquerda, embaixo da inimiga',
          shows: 'Com a origem No meio, os tiros nasceram no meio da tela, longe da inimiga.',
        },
      ],
      correctChoiceId: 'meio',
      revealOn: 'fixed-origin',
    },
    explain: {
      prompt: 'Com a origem Na inimiga, por que cada tiro sai de um lugar diferente?',
      choices: [
        { id: 'onde-esta', label: 'O tiro nasce onde a inimiga está quando atira.' },
        { id: 'sorteio', label: 'A tela sorteia um lugar para cada tiro.' },
      ],
      correctChoiceId: 'onde-esta',
      explanation:
        'Com a origem No meio, o tiro é criado sempre no mesmo lugar fixo, e todos saem do meio da tela. Com a origem Na inimiga, o tiro é criado na posição da inimiga naquele momento: a origem acompanha a inimiga, e cada tiro sai de onde a inimiga estava. Um relógio decide o ritmo: a inimiga atira a cada um segundo e meio. O tiro que encosta na nave sai e tira uma vida, e Recomeçar a partida limpa os tiros.',
    },
  },
  // O chefão com resistência (28/11/2026): o erro típico é achar que um acerto derrota o chefão (e,
  // na pergunta final, que o placar sobe porque o chefão volta, e não porque a regra roda de novo).
  'boss-health': {
    prediction: {
      prompt: 'O chefão tem 5 de vida, e um laser acerta. O que acontece?',
      choices: [
        {
          id: 'cai',
          label: 'O chefão cai na hora',
          shows: 'A vida do chefão foi para 4, e o chefão continuou no alto da tela.',
        },
        { id: 'quatro', label: 'A vida fica em 4 e o chefão continua lá' },
      ],
      correctChoiceId: 'quatro',
      revealOn: 'one-not-enough',
    },
    explain: {
      prompt:
        'Com a Guarda do prêmio desligada, o chefão caiu e passou mais um quadro. Por que o placar subiu de novo?',
      choices: [
        { id: 'regra', label: 'A regra do prêmio rodou de novo, com a vida ainda em 0.' },
        { id: 'voltou', label: 'O chefão voltou e caiu outra vez.' },
      ],
      correctChoiceId: 'regra',
      explanation:
        'A vida do chefão fica guardada numa variável: cada laser tira 1, e no 0 o chefão cai e o placar ganha 10. Mas a regra do prêmio roda a cada quadro: sem a guarda, a vida continua em 0 e o prêmio soma de novo. Com a guarda, o jogo lembra que o chefão já foi derrotado, e o prêmio vale uma vez só.',
    },
  },
  // A troca de arma (28/11/2026): o erro típico é achar que o E troca a arma sempre (e, na pergunta
  // final, que o tiro é o mesmo e só a tecla muda).
  'weapon-swap': {
    prediction: {
      prompt: 'A nave ainda não pegou o item de plasma e aperta E. Qual é a arma agora?',
      choices: [
        { id: 'laser', label: 'Laser, como antes' },
        {
          id: 'plasma',
          label: 'Plasma: o E troca a arma',
          shows: 'Sem o item de plasma, a Arma continuou laser.',
        },
      ],
      correctChoiceId: 'laser',
      revealOn: 'locked',
    },
    explain: {
      prompt: 'Com o plasma escolhido, por que o tiro do Espaço ficou grande e lento?',
      choices: [
        { id: 'sorte', label: 'Cada tiro sai de um jeito, por sorte.' },
        { id: 'arma', label: 'O Espaço dispara a arma guardada, e a arma agora é o plasma.' },
      ],
      correctChoiceId: 'arma',
      explanation:
        'A arma de agora fica guardada numa variável. O Espaço lê a arma guardada e cria o tiro dessa arma: o laser é fino e rápido, o plasma é grande e lento. O E só troca a arma depois de a nave pegar o item de plasma, e uma partida nova volta ao laser e tranca o plasma de novo.',
    },
  },
  // ⭐ As cenas `jeito-*` (29/11/2026): a previsão e a pergunta final moram no arquivo da cena.
  ...porCenaDoJeito((c) => c.perguntas),
}

const sceneQuestionEntries: [SceneId, SceneQuestions][] = SCENE_IDS.map((sceneId) => {
  const questions = SCENE_QUESTION_DEFINITIONS[sceneId]
  return [
    sceneId,
    {
      ...questions,
      prediction: {
        ...questions.prediction,
        context: SCENE_PREDICTION_CONTEXTS[sceneId],
      },
    },
  ]
})

export const SCENE_QUESTIONS: Record<SceneId, SceneQuestions> = Object.fromEntries(
  sceneQuestionEntries,
) as Record<SceneId, SceneQuestions>
