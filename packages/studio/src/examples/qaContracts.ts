import type { ExampleExperience } from '#core'

export type ExampleQAInteraction =
  | 'start'
  | 'arrows'
  | 'wasd'
  | 'space'
  | 'click'
  | 'drag'
  | 'escape'
  | 'action-j'
  | 'action-fight'
  | 'interact-e'
  | 'horn-h'
  | 'digit-1'
  | 'choice-2'
  | 'place-c'
  | 'remove-x'
  | 'auto'

export interface ExampleQAContract {
  /** Chave idêntica à construída pela KitGallery: extensão:nome. */
  key: string
  name: string
  experience: ExampleExperience
  /** Promessa observável do cartão, mantida independente do manifest. */
  promise: string
  /** Caminho de aceite que deve funcionar no harness e/ou Chromium. */
  scenario: string
  interactions: readonly ExampleQAInteraction[]
  /**
   * Teto EXCEPCIONAL, em ms, para o preview aparecer no e2e. O default de 15s
   * serve aos 152 outros cartões com folga enorme — medido em Chrome nesta
   * máquina: Pegue a moeda 1,3s · Reino Zero Pro 1,4s · Invasores 1,8s. Só
   * declare aqui quem tem motivo ESTRUTURAL para demorar, e diga o motivo.
   *
   * ⚠️ Isto NÃO é licença para exemplo lento: é o reconhecimento de que o teste
   * é de CORREÇÃO ("o exemplo funciona"), e usá-lo como orçamento de desempenho
   * por acidente esconde o número em vez de mostrá-lo. Quem quiser tratar o
   * tempo de montagem como requisito precisa de uma medição própria, não de um
   * timeout.
   */
  slowMountMs?: number
}

/**
 * Tetos que o harness do e2e gasta EM SEQUÊNCIA dentro de um único cartão.
 * Ficam aqui, ao lado dos contratos, porque o teto do TESTE precisa conter a
 * soma deles — e foi justamente essa conta que faltava (ver abaixo).
 */
export const EXAMPLE_QA_TIMEOUTS: {
  readonly mountMs: number
  readonly navigationMs: number
  readonly firstFrameMs: number
  readonly interactionsMs: number
} = {
  /** Espera pelo `srcdoc` e pelo `body` do preview (usada DUAS vezes). */
  mountMs: 15_000,
  /** Clicar no cartão até a URL do editor. */
  navigationMs: 15_000,
  /** `expect.poll` do primeiro quadro pintado. */
  firstFrameMs: 15_000,
  /** Interações do cenário depois do primeiro quadro. */
  interactionsMs: 15_000,
}

/**
 * Teto do TESTE para um cartão, derivado das esperas que o próprio harness faz.
 *
 * ⚠️⚠️ Por que existe: o Playwright estava no default de 30 s, e só a
 * navegação (15 s) somada ao poll do primeiro quadro (15 s) já o consumia
 * INTEIRO — sem sobrar nada para a montagem. Duas consequências, ambas reais:
 *
 * 1. Os cartões 3D (`world-3d`, `game-3d*`) reprovavam sob contenção de CPU no
 *    CI, sempre em ~31 s e queimando as 3 tentativas, exigindo rerun manual em
 *    três levas seguidas (~17 min de parede cada). Cena WebGL esperando o
 *    primeiro quadro é lenta por natureza, não por defeito.
 * 2. ⭐ O `slowMountMs: 45_000` do "Reino Zero Ultra" NUNCA pôde ser honrado: a
 *    folga declarada era maior que o teto do teste que a continha. A declaração
 *    existia e não valia nada.
 *
 * ⚠️ Isto continua NÃO sendo orçamento de desempenho — vale a mesma ressalva do
 * `slowMountMs`: é teto de CORREÇÃO. Cartão que passa segue levando 1–2 s; o
 * número só decide quando desistir.
 */
export function exampleQaTestTimeoutMs(contract: ExampleQAContract): number {
  const mount = contract.slowMountMs ?? EXAMPLE_QA_TIMEOUTS.mountMs
  return (
    EXAMPLE_QA_TIMEOUTS.navigationMs +
    mount * 2 +
    EXAMPLE_QA_TIMEOUTS.firstFrameMs +
    EXAMPLE_QA_TIMEOUTS.interactionsMs
  )
}

/**
 * Contrato explícito da vitrine privilegiada. Não é derivado do catálogo:
 * adicionar, remover ou renomear um card exige decidir sua classificação e seu
 * cenário de aceite aqui, impedindo cobertura "por acidente".
 */
export const EXAMPLE_QA_CONTRACTS = [
  {
    key: 'game-2d:A Vila e a Floresta',
    name: 'A Vila e a Floresta',
    experience: 'game',
    promise:
      'Explorar o cenário completo do Pinta com água animada, frente, objetos tipados e conjuntos.',
    scenario:
      'Andar com setas, respeitar as paredes, entrar na cabana pela porta e voltar à vila; conferir as propriedades nos blocos.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d-advanced:A Vila e a Floresta (Avançado)',
    name: 'A Vila e a Floresta (Avançado)',
    experience: 'game',
    promise: 'Explorar as mesmas 18 camadas do Pinta no motor avançado, sem achatar o cenário.',
    scenario:
      'Iniciar, andar com setas, atravessar a porta da cabana e voltar; ler objetos, propriedades e áreas.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'core:Descida da Neve (Canvas)',
    name: 'Descida da Neve (Canvas)',
    experience: 'game',
    promise:
      'Descer uma pista em perspectiva feita com contas e Canvas, sem extensão, coletando 12 estrelas e desviando das bandeiras.',
    scenario:
      'Enter/toque inicia; setas/A-D e arrasto movem. P pausa. Chegar a 6600 unidades vence; três colisões perdem; R ou Enter no final reinicia.',
    interactions: ['start', 'arrows', 'drag'],
  },
  {
    key: 'game-2d:Descida da Neve (Jogo 2D)',
    name: 'Descida da Neve (Jogo 2D)',
    experience: 'game',
    promise:
      'Usar sprites animados e uma pista automática, sem funções nem objetos de dados, no mesmo percurso da versão Canvas.',
    scenario:
      'Enter/toque inicia; setas/A-D e arrasto movem. P pausa. Coletar estrelas, evitar bandeiras, vencer ou perder e reiniciar com R.',
    interactions: ['start', 'arrows', 'drag'],
  },
  {
    key: 'game-2d-advanced:Descida da Neve (Jogo 2D Avançado)',
    name: 'Descida da Neve (Jogo 2D Avançado)',
    experience: 'game',
    promise:
      'Combinar sprites animados, controles, movimento, vidas, placar e telas nativas; vencer com seis estrelas.',
    scenario:
      'Descer a montanha inicia; setas/A-D e arrasto movem. P ou Pausar abre a pausa; Continuar retoma. A tela final oferece um botão para recomeçar.',
    interactions: ['start', 'arrows', 'drag'],
  },
  {
    key: 'game-2d:Chuva de números',
    name: 'Chuva de números',
    experience: 'game',
    promise: 'Gerar números de 1 a 100 como sprites, coletar dez pares e desviar dos ímpares.',
    scenario:
      'Começar com Enter ou toque, mover a cesta, coletar pares, perder vida com ímpares, vencer ou perder e reiniciar.',
    interactions: ['start', 'arrows', 'drag'],
  },
  {
    key: 'game-2d:Quiz de números',
    name: 'Quiz de números',
    experience: 'game',
    promise:
      'Escolher alternativas geradas de uma lista, receber feedback e avançar entre perguntas.',
    scenario:
      'Responder por toque ou teclas 1, 2 e 3, conferir o feedback, avançar com Enter, terminar e jogar de novo.',
    interactions: ['click', 'digit-1', 'choice-2', 'start'],
  },
  {
    key: 'core:Reino Zero Ultra (na mão)',
    name: 'Reino Zero Ultra (na mão)',
    experience: 'game',
    promise:
      'Atravessar uma campanha profissional de plataforma feita só com blocos nativos, sem extensão.',
    scenario:
      'Começar com Enter, jogar em cooperação local, correr, pular, coletar moedas e gemas, ativar checkpoints, vencer guardiões, salvar o progresso e reproduzir o replay com R.',
    interactions: ['start', 'arrows', 'wasd', 'space', 'escape'],
    // ⚠️ É o exemplo "na mão": a campanha inteira escrita com blocos do NÚCLEO,
    // sem extensão. Medido nesta máquina: 7.279 nós de IR contra 450 do
    // "Invasores do Espaço (na mão)" e 190 do "Cidade & Moinho" — 16× o próximo
    // maior. Montar o Blockly com esses milhares de blocos leva ~8,5s e o
    // preview fica pronto em ~18,2s, contra 1,3–1,8s de todos os outros. Não é
    // defeito pontual: montar os blocos fora do navegador custa 102ms, então o
    // tempo é do Blockly, proporcional ao tamanho. O exemplo já vinha passando
    // por MARGEM (829 KB em main) e o lote de 13/08 o levou a 960 KB.
    slowMountMs: 45_000,
  },
  {
    key: 'game-2d:Pegue a moeda',
    name: 'Pegue a moeda',
    experience: 'game',
    promise: 'Andar com as setas, encostar na moeda e fazer cinco pontos para vencer.',
    scenario: 'Começar, mover o herói, coletar cinco moedas, vencer e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Cenário do meu desenho',
    name: 'Cenário do meu desenho',
    experience: 'demo',
    promise: 'Pôr um desenho seu como fundo do jogo e andar na frente dele.',
    scenario:
      'Abrir, ver o cenário cobrindo a tela inteira sem deformar e mover o herói com as setas por cima dele.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Pong',
    name: 'Pong',
    experience: 'game',
    promise: 'Disputar uma partida de Pong contra o computador até cinco pontos.',
    scenario:
      'Começar, mover a raquete com as setas, rebater a bola nas paredes e raquetes, marcar/sofrer cinco pontos e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d-advanced:Pong Profissional',
    name: 'Pong Profissional',
    experience: 'game',
    promise:
      'Ganhar o Pong no motor avançado com ângulo por contato e bola que acelera a cada troca.',
    scenario:
      'Começar, mover a raquete com as setas, rebater dando ângulo, ver a bola acelerar no rally, fazer sete pontos e ver vitória ou derrota.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'core:Pong (na mão)',
    name: 'Pong (na mão)',
    experience: 'game',
    promise:
      'O Pong feito só com o núcleo Canvas 2D: classes Paddle e Ball, deltaTime e rebote por ângulo.',
    scenario:
      'Mover a raquete com as setas, rebater a bola com ângulo pelo ponto de contato, marcar até cinco contra o computador e apertar Enter para recomeçar.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Mundo Pirata',
    name: 'Mundo Pirata',
    experience: 'game',
    promise:
      'Atravessar uma fase de plataforma lateral pegando moedas e pisando nos inimigos até a bandeira.',
    scenario:
      'Começar, correr e pular pelas plataformas com as setas, pegar moedas, pisar nos caranguejos, desviar dos buracos, chegar na bandeira e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Mundo das Portas',
    name: 'Mundo das Portas',
    experience: 'game',
    promise:
      'Explorar um mundo grande do Pinta em seis regiões, entrando nas cavernas e nas casas pelas portas, pegando moedas e guardando o jogo na cama.',
    scenario:
      'Andar pelas setas ou WASD entre as regiões (as entidades da região e das vizinhas aparecem), passar por uma porta e voltar à boca da caverna com as moedas ainda pegas, e deitar na cama de uma casa.',
    interactions: ['arrows', 'wasd'],
  },
  {
    key: 'game-2d-advanced:Mundo Pirata Profissional',
    name: 'Mundo Pirata Profissional',
    experience: 'game',
    promise:
      'Vencer uma fase de plataforma com controlador do motor, tábuas atravessáveis, 3 inimigos e vidas.',
    scenario:
      'Começar, correr e pular, descer pelas tábuas, pisar em 3 tipos de inimigo, desviar das pérolas, pegar moedas, usar as vidas e o checkpoint e chegar na bandeira.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'core:Mundo Pirata (na mão)',
    name: 'Mundo Pirata (na mão)',
    experience: 'game',
    promise:
      'A plataforma pirata feita só com o núcleo Canvas 2D: classes, deltaTime, gravidade e câmera que rola.',
    scenario:
      'Correr e pular com as setas, pegar moedas, pisar nos inimigos, desviar dos buracos com 3 vidas e chegar na bandeira do fim.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Safári de Monstros',
    name: 'Safári de Monstros',
    experience: 'game',
    promise:
      'Explorar um mundo, capturar monstros selvagens no próprio mapa e ver o parceiro evoluir.',
    scenario:
      'Começar, andar pelo mundo com as setas, entrar no mato para um monstro aparecer, apertar Espaço colado nele para capturar, juntar 5 no caderno e ver o parceiro evoluir.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Safári de Monstros Profissional',
    name: 'Safári de Monstros Profissional',
    experience: 'game',
    promise:
      'Explorar dois biomas em grade, capturar os monstros no overworld sem batalha e evoluir o parceiro.',
    scenario:
      'Começar, andar pela grade com as setas, conversar com o Sábio, apertar Espaço de frente para cada monstro selvagem e capturá-lo, cruzar a borda leste para a Caverna, juntar os 5 e ver o parceiro evoluir na vitória.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'core:Safári de Monstros (na mão)',
    name: 'Safári de Monstros (na mão)',
    experience: 'game',
    promise:
      'O overworld de captura só com o núcleo Canvas 2D: classes, tilemap por texto, câmera e AABB.',
    scenario:
      'Começar, andar com WASD por um mundo maior que a tela com câmera que segue, apertar espaço colado num monstro na grama para capturar, juntar 5 e ver o parceiro evoluir no HUD.',
    interactions: ['start', 'wasd', 'space'],
  },
  {
    key: 'game-2d:Herói que anda',
    name: 'Herói que anda',
    experience: 'demo',
    promise: 'Mostrar sprite, spritesheet e movimento pelas setas.',
    scenario: 'Mover nas quatro direções e observar a animação trocar.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Mini plataforma',
    name: 'Mini plataforma',
    experience: 'demo',
    promise: 'Mostrar movimento, pulo, gravidade e limite de tela.',
    scenario: 'Andar, pular, cair e permanecer dentro da tela.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d:Plataforma com inimigos',
    name: 'Plataforma com inimigos',
    experience: 'game',
    promise: 'Combater três comportamentos de inimigo com vida e pontos.',
    scenario: 'Começar, mover, atirar, sofrer dano, pontuar e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Jogo desenhado por código',
    name: 'Jogo desenhado por código',
    experience: 'demo',
    promise: 'Desenhar herói e moeda apenas com formas.',
    scenario: 'Mover o herói e coletar uma moeda sem carregar imagem.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Sala com paredes',
    name: 'Sala com paredes',
    experience: 'demo',
    promise: 'Mostrar um tilemap cujas paredes bloqueiam o herói.',
    scenario: 'Andar pelo piso e confirmar colisão em todas as paredes.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d:Nave contra Asteroides',
    name: 'Nave contra Asteroides',
    experience: 'game',
    promise: 'Atirar, pontuar, sobreviver e chegar a vitória ou derrota.',
    scenario: 'Passar pelo menu, mover, atirar, concluir e jogar novamente.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Asteroides clássico',
    name: 'Asteroides clássico',
    experience: 'game',
    promise: 'Girar, impulsionar e atirar como no Asteroids clássico.',
    scenario: 'Começar, pilotar, destruir asteroides e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Dino Run',
    name: 'Dino Run',
    experience: 'game',
    promise: 'Correr, pular, abaixar, coletar bônus e manter recorde.',
    scenario: 'Começar, evitar os três obstáculos, pontuar, perder e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Dino Corredor',
    name: 'Dino Corredor',
    experience: 'game',
    promise: 'Pular cactos com colisão perdoadora enquanto o placar sobe e o jogo acelera.',
    scenario: 'Enter ou espaço começa; pular cactos, pontuar por segundo, bater e reiniciar.',
    interactions: ['start', 'space'],
  },
  {
    key: 'game-2d:Chuva de Meteoros',
    name: 'Chuva de Meteoros',
    experience: 'game',
    promise:
      'Voar nas quatro direções sob uma chuva vertical de meteoros e atirar para sobreviver.',
    scenario:
      'Enter ou espaço começa; voar com as setas, atirar, destruir meteoros, pontuar por tempo e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Herói que Evolui',
    name: 'Herói que Evolui',
    experience: 'game',
    promise:
      'Cortar monstros com a espada para ganhar experiência, subir de nível (mais forte e curando) e chegar ao nível 5.',
    scenario:
      'Enter ou espaço começa; andar com as setas, golpear com espaço, derrotar monstros para ganhar EXP, subir de nível e vencer no nível 5.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Fazenda Feliz',
    name: 'Fazenda Feliz',
    experience: 'game',
    promise:
      'Cuidar de uma fazendinha: plantar nos canteiros, esperar crescer, colher o que estiver maduro e juntar 30 moedas.',
    scenario:
      'Enter ou espaço começa; andar com as setas, plantar com espaço, esperar os brotos crescerem, colher os maduros e vencer com 30 moedas.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Sobrevivente',
    name: 'Sobrevivente',
    experience: 'game',
    promise:
      'Fugir da horda numa arena enquanto a arma atira sozinha no monstrinho mais perto, aguentando o máximo de tempo.',
    scenario:
      'Enter ou espaço começa; andar com as setas, deixar a arma automática derrotar os monstrinhos, perder os corações ao encostar e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Batalha de Monstrinhos',
    name: 'Batalha de Monstrinhos',
    experience: 'game',
    promise: 'Batalha por turnos com vantagem de tipo: fogo tira o dobro da planta e a poção cura.',
    scenario:
      'Enter começa; após a abertura os golpes liberam nas teclas 1/2/3, o rival devolve e a vida zerada troca a cena.',
    interactions: ['start', 'digit-1', 'choice-2'],
  },
  {
    key: 'game-2d:Aventura do Herói',
    name: 'Aventura do Herói',
    experience: 'game',
    promise: 'Mundo top-down maior que a tela com mato cortável, espada temporária e guardiões.',
    scenario:
      'Enter começa; setas andam com a câmera seguindo; espaço corta o mato e fere guardiões; derrotar os quatro vence.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d:Guerra de Gorilas',
    name: 'Guerra de Gorilas',
    experience: 'game',
    promise: 'Dois jogadores lançam bananas com vento, gravidade e crateras.',
    scenario: 'Começar, arrastar a mira, alternar turnos, acertar e reiniciar.',
    interactions: ['start', 'drag'],
  },
  {
    key: 'game-2d:Guerra de Gorilas vs Robô',
    name: 'Guerra de Gorilas vs Robô',
    experience: 'game',
    promise: 'Enfrentar um robô que calcula e executa a própria jogada.',
    scenario: 'Começar, lançar, observar a resposta automática e concluir.',
    interactions: ['start', 'drag', 'auto'],
  },
  {
    key: 'game-2d:Equilibrista',
    name: 'Equilibrista',
    experience: 'game',
    promise:
      'Montar a regra do mouse (segurado cresce o bastão, solto derruba) e atravessar somando pontos numa variável.',
    scenario:
      'Enter começa; segurar, soltar, atravessar, pontuar nos eventos, cair e recomeçar limpo.',
    interactions: ['start', 'drag'],
  },
  {
    key: 'game-2d:Balão',
    name: 'Balão',
    experience: 'game',
    promise:
      'Acender o fogo com o mouse segurado, voar com combustível limitado e desviar das árvores do caminho.',
    scenario:
      'Enter começa; sustentar o balão, gastar combustível, bater ou pousar seco e reiniciar.',
    interactions: ['start', 'click'],
  },
  {
    key: 'game-2d:Aventura com câmera',
    name: 'Aventura com câmera',
    experience: 'exploration',
    promise: 'Explorar um caminho grande e visível com câmera, paisagem, moedas, som e música.',
    scenario: 'Percorrer o caminho, acompanhar a câmera e coletar as quatro moedas.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d-advanced:Meu primeiro jogo',
    name: 'Meu primeiro jogo',
    experience: 'demo',
    promise: 'Apresentar a base mínima de personagem e movimento.',
    scenario: 'Abrir pelo botão Jogar e mover o personagem pelas setas.',
    interactions: ['click', 'arrows'],
  },
  {
    key: 'game-2d-advanced:Reino Zero Pro',
    name: 'Reino Zero Pro',
    experience: 'game',
    promise:
      'Explorar uma campanha vetorial profissional com oito mundos, 32 fases, segredos, gemas e guardiões.',
    scenario:
      'Começar, atravessar a 1-1 andando e pulando, pisar num bicho, recolher um casco, desviar do espinho, usar checkpoint e poder, e vencer um guardião.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Caça-moedas profissional',
    name: 'Caça-moedas profissional',
    experience: 'game',
    promise: 'Usar menu, pausa, estados e vitória ao pegar cinco moedas.',
    scenario: 'Começar, pausar, coletar cinco moedas, vencer e jogar novamente.',
    interactions: ['click', 'arrows', 'escape'],
  },
  {
    key: 'game-2d-advanced:Arena dos Goblins',
    name: 'Arena dos Goblins',
    experience: 'game',
    promise: 'Derrotar dez goblins com spawner, combate e invencibilidade.',
    scenario: 'Mover, golpear, sofrer dano, cumprir a missão e reiniciar.',
    interactions: ['wasd', 'action-j'],
  },
  {
    key: 'game-2d-advanced:Vila do Dragão',
    name: 'Vila do Dragão',
    experience: 'game',
    promise: 'Viver um RPG com missão, chave, poção, caverna e dragão.',
    scenario: 'Vila, ferreiro, chave, porta, caverna, batalha, vitória e novo jogo.',
    interactions: ['click', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Floresta Ninja',
    name: 'Floresta Ninja',
    experience: 'game',
    promise: 'Golpear na direção e derrotar dois ninjas patrulheiros.',
    scenario: 'Mover, atacar os dois inimigos, vencer e reiniciar.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-2d-advanced:Salto na Floresta',
    name: 'Salto na Floresta',
    experience: 'game',
    promise: 'Usar pulo tolerante, plataformas especiais e pisão.',
    scenario: 'Atravessar a fase, derrotar bichos, pegar cinco frutas e reiniciar.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-2d-advanced:Dino Corredor Profissional',
    name: 'Dino Corredor Profissional',
    experience: 'game',
    promise: 'Pular cactos com molde, pool, parallax e recorde salvo de verdade.',
    scenario: 'Correr, saltar obstáculos cada vez mais rápidos, bater e ver o recorde guardado.',
    interactions: ['space', 'arrows', 'click'],
  },
  {
    key: 'game-2d-advanced:Chuva de Meteoros Profissional',
    name: 'Chuva de Meteoros Profissional',
    experience: 'game',
    promise: 'Sobreviver a uma chuva que acelera, com moldes, efeitos de explosão e recorde salvo.',
    scenario:
      'Decolar pelo botão, voar, atirar com recarga, destruir meteoros, bater e ver o recorde guardado.',
    interactions: ['click', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Herói que Evolui Profissional',
    name: 'Herói que Evolui Profissional',
    experience: 'game',
    promise:
      'Combate top-down com câmera e FSM de inimigo, mais o menu de melhoria: cada nível deixa escolher espada, alcance ou velocidade.',
    scenario:
      'Começar pelo botão, andar com WASD, golpear com espaço, derrotar monstros para ganhar EXP, escolher a melhoria no menu e chegar ao nível 6.',
    interactions: ['click', 'wasd', 'space'],
  },
  {
    key: 'game-2d-advanced:Fazenda Feliz Profissional',
    name: 'Fazenda Feliz Profissional',
    experience: 'game',
    promise:
      'Cuidar da fazenda com câmera e ferramentas: arar, plantar, regar, dormir para crescer e vender a colheita por moedas.',
    scenario:
      'Começar pelo botão, andar com WASD, trocar de ferramenta e usar com espaço, dormir para o dia passar, colher, vender na loja e juntar 50 moedas.',
    interactions: ['click', 'wasd', 'space'],
  },
  {
    key: 'game-2d-advanced:Sobrevivente Profissional',
    name: 'Sobrevivente Profissional',
    experience: 'game',
    promise:
      'Sobreviver num mundo com câmera, mira contínua no mouse, horda com pool e EXP que sobe de nível e acelera a arma.',
    scenario:
      'Começar pelo botão, fugir com WASD, a arma mira o mouse e atira sozinha, derrotar monstrinhos para subir de nível e cumprir a missão.',
    interactions: ['click', 'wasd'],
  },
  {
    key: 'game-2d-advanced:Batalha de Monstrinhos Profissional',
    name: 'Batalha de Monstrinhos Profissional',
    experience: 'game',
    promise: 'Montar o time, escrever a tabela de vantagem e capturar o lendário.',
    scenario:
      'Andar até a rival, batalhar pelos menus do kit, curar na fonte e capturar no mato fundo.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Aventura do Herói Profissional',
    name: 'Aventura do Herói Profissional',
    experience: 'game',
    promise: 'Explorar um mundo maior que a tela e derrotar os sete monstros com a espada.',
    scenario:
      'Cortar o mato, passar atrás das árvores e vencer javalis e lobos até a tela de vitória.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Bichinhos do Quintal',
    name: 'Bichinhos do Quintal',
    experience: 'game',
    promise: 'Encontrar, batalhar e capturar três criaturas.',
    scenario: 'Explorar o mapa, vencer turnos, capturar três bichos e reiniciar.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Invasão dos Óvnis',
    name: 'Invasão dos Óvnis',
    experience: 'game',
    promise: 'Defender-se de uma formação que marcha, atira e acelera.',
    scenario: 'Mover, atirar, usar power-up, vencer/perder e jogar novamente.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Duelo dos Bonecos',
    name: 'Duelo dos Bonecos',
    experience: 'game',
    promise: 'Disputar melhor de três contra o computador com golpes variados.',
    scenario: 'Mover, defender, atacar, agarrar, concluir rounds e reiniciar.',
    interactions: ['action-fight'],
  },
  {
    key: 'game-2d-advanced:Defesa do Reino',
    name: 'Defesa do Reino',
    experience: 'game',
    promise: 'Comprar torres e defender cinco vidas em ondas crescentes.',
    scenario: 'Comprar, negar compra inválida, vencer/perder ondas e reiniciar.',
    interactions: ['click', 'auto'],
  },
  {
    key: 'game-2d-advanced:Reino Aberto',
    name: 'Reino Aberto',
    experience: 'exploration',
    promise: 'Explorar quatro mapas ligados e conversar com personagens.',
    scenario: 'Cruzar cada borda, visitar mapa grande e falar com os dois NPCs.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Batalha em Equipe',
    name: 'Batalha em Equipe',
    experience: 'game',
    promise: 'Lutar por turnos com aliado, cura, fichas e dois inimigos.',
    scenario: 'Falar com o capitão, inspecionar, escolher alvos, vencer e reiniciar.',
    interactions: ['arrows', 'space', 'click'],
  },
  {
    key: 'game-2d-advanced:O Chefao',
    name: 'O Chefao',
    experience: 'game',
    promise: 'Enfrentar um chefe que muda de fase e acerta o time.',
    scenario: 'Falar com o guardião, lutar, observar a segunda fase e concluir.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:O Chefao da Ficha',
    name: 'O Chefao da Ficha',
    experience: 'game',
    promise: 'Criar e enfrentar um chefe definido por ficha.',
    scenario: 'Começar na caverna, falar, abrir a batalha e concluir/reiniciar.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Corrida de Tabuleiro',
    name: 'Corrida de Tabuleiro',
    experience: 'game',
    promise: 'Rolar dado, mover peões e alternar dois turnos.',
    scenario: 'Rolar várias vezes, pontuar em casa premiada e concluir a corrida.',
    interactions: ['click'],
  },
  {
    key: 'game-2d-advanced:Jogo da Memoria',
    name: 'Jogo da Memoria',
    experience: 'game',
    promise: 'Virar cartas e encontrar três pares embaralhados.',
    scenario: 'Virar duas, ocultar erro, manter acerto, vencer e reiniciar.',
    interactions: ['click'],
  },
  {
    key: 'game-2d-advanced:Duelo de Cartas',
    name: 'Duelo de Cartas',
    experience: 'game',
    promise: 'Jogar cartas com energia contra uma intenção inimiga.',
    scenario: 'Comprar, atacar, defender, passar turnos, concluir e reiniciar.',
    interactions: ['click', 'space'],
  },
  {
    key: 'game-2d-advanced:Cobrinha',
    name: 'Cobrinha',
    experience: 'game',
    promise: 'Mover uma cobrinha em grade, comer e crescer.',
    scenario: 'Virar, comer, colidir com parede/corpo e recomeçar limpa.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d-advanced:Quebra-blocos',
    name: 'Quebra-blocos',
    experience: 'game',
    promise: 'Rebater a bola com ângulo e destruir todos os blocos.',
    scenario: 'Mover a raquete, perder bola, limpar blocos e reiniciar.',
    interactions: ['arrows'],
  },
  {
    key: 'game-3d:Boneco de formas',
    name: 'Boneco de formas',
    experience: 'demo',
    promise: 'Montar e girar um modelo feito de formas 3D.',
    scenario: 'Observar formas, materiais, chão e rotação contínua.',
    interactions: ['auto'],
  },
  {
    key: 'game-3d:Noite enevoada',
    name: 'Noite enevoada',
    experience: 'demo',
    promise: 'Mostrar céu noturno, neblina, sombras e luz pontual.',
    scenario: 'Observar o primeiro frame e a rotação sob luz e neblina.',
    interactions: ['auto'],
  },
  {
    key: 'game-3d:Enxame que gira',
    name: 'Enxame que gira',
    experience: 'demo',
    promise: 'Criar cinco cópias de um molde e iterar sobre elas.',
    scenario: 'Contar as cinco cópias e observar a rotação do conjunto.',
    interactions: ['auto'],
  },
  {
    key: 'game-3d:Torre maluca',
    name: 'Torre maluca',
    experience: 'game',
    promise: 'Soltar andares móveis e pontuar pelos encaixes.',
    scenario: 'Soltar peças, pontuar, falhar e recomeçar sem torre antiga.',
    interactions: ['click'],
  },
  {
    key: 'game-3d:Corrida Maluca',
    name: 'Corrida Maluca',
    experience: 'game',
    promise: 'Completar voltas desviando de rivais.',
    scenario: 'Acelerar, frear, virar, completar volta e reiniciar.',
    interactions: ['arrows'],
  },
  {
    key: 'game-3d:Atravesse a Rua',
    name: 'Atravesse a Rua',
    experience: 'game',
    promise: 'Cruzar uma grade isométrica desviando do trânsito.',
    scenario: 'Pular casas, pontuar, colidir, ver fim e reiniciar.',
    interactions: ['arrows'],
  },
  {
    key: 'game-3d:Defesa da Torre',
    name: 'Defesa da Torre',
    experience: 'game',
    promise: 'Uma torre no centro defende o cristal sozinha zapeando os invasores do enxame.',
    scenario:
      'Ver os invasores nascerem na beirada, a torre zapear um a um, pontuar até 20 e recomeçar.',
    interactions: ['click'],
  },
  {
    key: 'game-3d:Reunir o Rebanho',
    name: 'Reunir o Rebanho',
    experience: 'game',
    promise:
      'Guiar os bichinhos que vagam pelo campo até o curral, gerenciando o rebanho que segue você.',
    scenario:
      'Andar com as setas para os bichinhos seguirem, levá-los ao curral, reunir 8 antes do tempo acabar e recomeçar.',
    interactions: ['wasd', 'arrows'],
  },
  {
    key: 'game-3d:A Lenda do Herói',
    name: 'A Lenda do Herói',
    experience: 'game',
    promise:
      'Um herói que ataca de perto com a espada os monstros que vagam e perseguem pela clareira.',
    scenario:
      'Andar com as setas ou WASD, atacar com a barra de espaço os monstros por perto, derrotar 10 antes que os 3 corações acabem e recomeçar.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d:Caça Estelar',
    name: 'Caça Estelar',
    experience: 'game',
    promise:
      'Uma nave que voa livre pela arena e dispara no inimigo mais perto para abater as naves inimigas.',
    scenario:
      'Voar com as setas ou WASD, disparar com a barra de espaço nas naves por perto, abater 10 antes que os 3 escudos acabem e recomeçar.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d:Cerco na Base',
    name: 'Cerco na Base',
    experience: 'game',
    promise:
      'Um FPS de arena em 1ª pessoa: mirar com o mouse e segurar o espaço para carregar o tiro, com munição que recarrega.',
    scenario:
      'Mirar com o mouse, segurar o espaço para carregar e soltar para atirar nos aliens em ondas, abater 12 antes que as 3 vidas acabem e recomeçar.',
    interactions: ['wasd', 'arrows', 'space', 'click'],
  },
  {
    key: 'game-3d:Mina de Cristais',
    name: 'Mina de Cristais',
    experience: 'game',
    promise:
      'Uma mina isométrica: clicar nos blocos para cavar, coletando os cristais brilhantes e ignorando a pedra, contra o relógio.',
    scenario:
      'Clicar nos blocos para cavar, coletar 10 cristais entre a pedra enquanto veias novas surgem, e ganhar ou perder quando o tempo acaba.',
    interactions: ['click'],
  },
  {
    key: 'game-3d:Pega-Estrelas',
    name: 'Pega-Estrelas',
    experience: 'game',
    promise: 'O primeiro jogo completo só com o núcleo: pegar estrelas de um grupo em 30 s.',
    scenario:
      'Clicar em Jogar, andar e pular até as estrelas, somar pontos, ver a tela final com os pontos e jogar de novo.',
    interactions: ['click', 'wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d:Desvie dos blocos',
    name: 'Desvie dos blocos',
    experience: 'game',
    promise: 'Correr e pular dos blocos com três corações, pontos por tempo e fim de jogo.',
    scenario:
      'Clicar em Jogar, mover, pular, perder corações ao encostar, ver o fim e jogar de novo.',
    interactions: ['click', 'wasd', 'space'],
  },
  {
    key: 'game-3d:Corrida Infinita 3D',
    name: 'Corrida Infinita 3D',
    experience: 'game',
    promise: 'Trocar de pista, pular e sobreviver a caixas que aceleram.',
    scenario: 'Trocar de pista, pular caixa, marcar pontos por tempo, bater e jogar de novo.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-3d:Meu herói do Molda',
    name: 'Meu herói do Molda',
    experience: 'game',
    promise: 'Um personagem do Molda com ossos anda pela cena e troca de animação ao parar.',
    scenario:
      'Andar com as setas ou WASD (animação de andar), parar (animação parado) e pular com som.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d:Patrulha Espacial',
    name: 'Patrulha Espacial',
    experience: 'game',
    promise:
      'Pilotar a nave vista de trás, inclinar nas curvas e atirar lasers em meteoros que aceleram.',
    scenario:
      'Andar com setas ou A/D, atirar com espaço, destruir meteoro, marcar tempo, bater e recomeçar.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d:Labirinto dos Robôs',
    name: 'Labirinto dos Robôs',
    experience: 'game',
    promise: 'Andar em primeira pessoa pelo labirinto e derrotar robôs com a mira central.',
    scenario:
      'Andar com WASD, pular, clicar para travar a mira e atirar, tomar dano e vencer ou reiniciar.',
    interactions: ['wasd', 'space', 'click'],
  },
  {
    key: 'game-3d:Mundo de Blocos',
    name: 'Mundo de Blocos',
    experience: 'game',
    promise: 'Construir com blocos na grade isométrica e empilhar uma torre de cinco.',
    scenario:
      'Mover o cursor com as setas, colocar com espaço, trocar o tipo com 1 e quebrar com o clique.',
    interactions: ['arrows', 'space', 'digit-1', 'click'],
  },
  {
    key: 'game-3d:Reino Cogumelo',
    name: 'Reino Cogumelo',
    experience: 'game',
    promise:
      'Um jogo de correr e pular com 32 fases: pisar nos inimigos, quebrar tijolos, achar blocos escondidos e chegar ao mastro antes do tempo acabar.',
    scenario:
      'Andar com as setas, correr com shift e pular no espaco; pisar num inimigo, dar cabecada num bloco de surpresa, pegar a moeda e seguir ate o mastro da fase.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-3d:Cubo girando',
    name: 'Cubo girando',
    experience: 'demo',
    promise: 'Mostrar um cubo Three.js em rotação contínua.',
    scenario: 'Observar frames sucessivos e confirmar a rotação nos três eixos.',
    interactions: ['auto'],
  },
  {
    key: 'game-3d-advanced:Defesa da Torre Profissional',
    name: 'Defesa da Torre Profissional',
    experience: 'game',
    promise: 'Torres autônomas defendem um cristal com máquina de estados.',
    scenario: 'Observar mira, tiro, recarga, vitória/derrota e reinício.',
    interactions: ['auto'],
  },
  {
    key: 'game-3d-advanced:Reunir o Rebanho Profissional',
    name: 'Reunir o Rebanho Profissional',
    experience: 'game',
    promise:
      'Bichinhos com cérebro próprio vagam e seguem o pastor, gerenciados pela vizinhança do motor.',
    scenario:
      'Andar com WASD, chegar perto para os bichinhos seguirem, levar o rebanho ao curral, reunir 8 antes do tempo e ver vitória ou derrota.',
    interactions: ['wasd', 'arrows'],
  },
  {
    key: 'game-3d-advanced:A Lenda do Herói Profissional',
    name: 'A Lenda do Herói Profissional',
    experience: 'game',
    promise:
      'Monstros com cérebro próprio vagam e perseguem o herói; a espada os derrota de perto.',
    scenario:
      'Andar com WASD, atacar com espaço ou clique os monstros por perto, derrotar 10 antes dos corações acabarem e ver vitória ou derrota.',
    interactions: ['wasd', 'arrows', 'space', 'click'],
  },
  {
    key: 'game-3d-advanced:Caça Estelar Profissional',
    name: 'Caça Estelar Profissional',
    experience: 'game',
    promise:
      'Naves inimigas com cérebro próprio vagam, perseguem e fogem; o tiro pra frente as derruba.',
    scenario:
      'Voar com WASD, atirar com espaço ou clique nas naves inimigas, abater 10 antes dos escudos acabarem e ver vitória ou derrota.',
    interactions: ['wasd', 'arrows', 'space', 'click'],
  },
  {
    key: 'game-3d-advanced:Cerco na Base Profissional',
    name: 'Cerco na Base Profissional',
    experience: 'game',
    promise:
      'FPS de defesa em 1ª pessoa (cameraFps) com tiro carregado e munição limitada; aliens avançam em ondas.',
    scenario:
      'Olhar com o mouse, andar com WASD, carregar e soltar o espaço para disparar nos aliens, abater 12 antes da vida acabar e ver vitória ou derrota.',
    interactions: ['wasd', 'arrows', 'space', 'click'],
  },
  {
    key: 'game-3d-advanced:Mina de Cristais Profissional',
    name: 'Mina de Cristais Profissional',
    experience: 'game',
    promise:
      'Minerador em 3ª pessoa (moveWithKeys + cameraFollow) que anda pela mina e clica nos blocos para cavar cristais, contra o relógio.',
    scenario:
      'Andar com WASD, clicar nos blocos para cavar (pick + recycle) coletando 10 cristais entre a pedra enquanto veias novas surgem, e ver vitória ou derrota quando o tempo acaba.',
    interactions: ['wasd', 'click'],
  },
  {
    key: 'game-3d-advanced:Salto nas Nuvens',
    name: 'Salto nas Nuvens',
    experience: 'game',
    promise: 'Pular em física 3D, coletar moedas e usar câmera seguidora.',
    scenario: 'Mover, pular, cair, coletar tudo, vencer e reiniciar.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-3d-advanced:Parkour do Vulcão',
    name: 'Parkour do Vulcão',
    experience: 'game',
    promise: 'Percorrer rampa, elevador, trampolim e zonas físicas.',
    scenario: 'Usar cada obstáculo, coletar três gemas, vencer e reiniciar.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-3d-advanced:Quadra Maluca',
    name: 'Quadra Maluca',
    experience: 'game',
    promise: 'Mover relativo à câmera e apanhar bolas de físicas distintas.',
    scenario: 'Girar câmera, andar no gelo, coletar cinco bolas e reiniciar.',
    interactions: ['wasd', 'drag'],
  },
  {
    key: 'game-3d-advanced:Guardião do Portal',
    name: 'Guardião do Portal',
    experience: 'game',
    promise: 'Defender um portal durante trinta segundos determinísticos.',
    scenario: 'Perder parado, defender até vencer e reiniciar a mesma semente.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-3d-advanced:O Chefão das Sombras',
    name: 'O Chefão das Sombras',
    experience: 'game',
    promise: 'Enfrentar um chefão em três fases, atacando com clique e desviando do anel de tiros.',
    scenario: 'Clicar no chefão, sobreviver às três fases, vencer/perder e reiniciar.',
    interactions: ['click', 'wasd'],
  },
  {
    key: 'game-3d-advanced:Tiro ao Alvo',
    name: 'Tiro ao Alvo',
    experience: 'game',
    promise: 'Clicar em alvos móveis e fazer doze pontos em 25 segundos.',
    scenario: 'Fechar dica, acertar alvos comuns/dourado, vencer/perder e reiniciar.',
    interactions: ['click'],
  },
  {
    key: 'game-3d-advanced:Arena dos Cristais',
    name: 'Arena dos Cristais',
    experience: 'game',
    promise:
      'Pegar cristais, guardar a chave na mochila e sair pela porta em duas fases, fugindo dos guardas que patrulham.',
    scenario:
      'Andar com WASD, pegar os cristais e a chave, abrir a porta, vencer a fase 2, ver o recorde guardado e voltar ao menu.',
    interactions: ['wasd', 'arrows'],
  },
  {
    key: 'game-3d-advanced:Herói do Molda',
    name: 'Herói do Molda',
    experience: 'game',
    promise: 'Um personagem do Molda troca de animação conforme anda, para e pula.',
    scenario:
      'Andar com WASD, pular com espaço, ver as animações trocarem, congelar no floco de gelo e pegar as cinco estrelas.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'game-3d-advanced:Noite das Fogueiras',
    name: 'Noite das Fogueiras',
    experience: 'game',
    promise:
      'Juntar gravetos na mochila, acender quatro fogueiras sob um céu de foto com música e fugir dos fantasmas que roubam a lenha.',
    scenario:
      'Andar com WASD, pegar gravetos, acender as fogueiras (jorro de fogo e som), perder a lenha para um fantasma, abrir o portal e vencer ou ver o dia nascer.',
    interactions: ['wasd', 'arrows'],
  },
  {
    key: 'game-3d-advanced:Corrida Infinita Profissional',
    name: 'Corrida Infinita Profissional',
    experience: 'game',
    promise:
      'Correr sem fim em três faixas, pulando barreiras e pegando moedas num jogo que acelera.',
    scenario:
      'Começar, trocar de faixa com A/D ou setas, pular com espaço, pegar moeda, bater e reiniciar.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d-advanced:Patrulha Espacial Profissional',
    name: 'Patrulha Espacial Profissional',
    experience: 'game',
    promise: 'Destruir vinte meteoros que brilham antes de explodir, numa chuva que acelera.',
    scenario:
      'Patrulhar pelo botão, andar com A/D ou setas, atirar com espaço, ver a morte dramática, encostar três vezes e vencer.',
    interactions: ['click', 'wasd', 'arrows', 'space'],
  },
  {
    key: 'game-3d-advanced:Labirinto dos Robôs Profissional',
    name: 'Labirinto dos Robôs Profissional',
    experience: 'game',
    promise: 'Atirar em primeira pessoa em robôs com cérebro de patrulha, perseguição e ataque.',
    scenario:
      'Travar a mira, andar, derrotar um robô por tiro, morrer encostado, limpar os cinco e vencer.',
    interactions: ['click', 'wasd'],
  },
  {
    key: 'game-3d-advanced:Mundo de Blocos Profissional',
    name: 'Mundo de Blocos Profissional',
    experience: 'game',
    promise: 'Plantar blocos sólidos na grade com o clique e subir até o topo da muralha.',
    scenario:
      'Andar, plantar bloco, subir nele, trocar o tipo com E/Q/F, reciclar com Enter e vencer no topo.',
    interactions: ['click', 'wasd', 'space', 'interact-e'],
  },
  {
    key: 'game-3d-advanced:Atravesse a Rua Profissional',
    name: 'Atravesse a Rua Profissional',
    experience: 'game',
    promise: 'Pular em grade e atravessar 20 faixas desviando dos carros que cruzam a pista.',
    scenario:
      'Pular com as setas, esperar a brecha entre os carros, avançar as faixas e vencer na faixa 20.',
    interactions: ['wasd'],
  },
  {
    key: 'jogo-de-treino:Grupos iguais',
    name: 'Grupos iguais',
    experience: 'game',
    promise: 'Contar grupos iguais de maçãs e tocar no total.',
    scenario: 'Ler a pergunta, tocar na resposta errada e depois na certa.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Dá dez',
    name: 'Dá dez',
    experience: 'game',
    promise: 'Completar o dez a partir do quadro de dez.',
    scenario: 'Digitar quanto falta para dez e conferir.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Trem dos padrões',
    name: 'Trem dos padrões',
    experience: 'game',
    promise: 'Completar o trem que repete um padrão de cores.',
    scenario: 'Tocar no vagão que vem agora.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Caixas que decidem',
    name: 'Caixas que decidem',
    experience: 'game',
    promise: 'Separar peças nas caixas pela regra secreta.',
    scenario: 'Tocar em cada peça, escolher a caixa e conferir.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Caminho do robô',
    name: 'Caminho do robô',
    experience: 'game',
    promise: 'Montar comandos para o robô chegar ao tesouro.',
    scenario: 'Montar setas, rodar o robô e chegar ao tesouro.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Conto ou não conto?',
    name: 'Conto ou não conto?',
    experience: 'game',
    promise: 'Escolher o que fazer quando um site pede dados.',
    scenario: 'Ler a cena e tocar numa escolha.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:A lista sumiu',
    name: 'A lista sumiu',
    experience: 'game',
    promise: 'Memorizar uma lista e reconstruir sua ordem.',
    scenario: 'Observar sol, lua e mar e repetir a sequência depois que ela sumir.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:O céu de noite',
    name: 'O céu de noite',
    experience: 'game',
    promise: 'Encontrar todas as luas entre os sóis.',
    scenario: 'Identificar e tocar nas três luas de cada rodada.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Quando passar',
    name: 'Quando passar',
    experience: 'game',
    promise: 'Esperar o barco e deixar as pedras passarem.',
    scenario: 'Tocar quando aparecer o barco e esperar quando aparecer uma pedra.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:O salto',
    name: 'O salto',
    experience: 'game',
    promise: 'Ajustar a força de um salto para atingir o alvo.',
    scenario: 'Mudar a força inicial, testar e ajustar até chegar à marca sete.',
    interactions: ['click'],
  },
  {
    key: 'jogo-de-treino:Qual é a pista?',
    name: 'Qual é a pista?',
    experience: 'game',
    promise: 'Descobrir uma palavra a partir de uma pista.',
    scenario: 'Ler a palavra, dar uma pista e passar o aparelho para a outra pessoa escolher.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Um programa na Cena Viva',
    name: 'Um programa na Cena Viva',
    experience: 'game',
    promise: 'Ver o gato andar, pular e sorrir e juntar três estrelas até a comemoração.',
    scenario:
      'A bandeira começa; tocar no gato faz ele subir batendo palma; a estrela some ao encostar.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Dança dos sinos',
    name: 'Dança dos sinos',
    experience: 'game',
    promise: 'Ver o peixe dançar sem parar e ouvir a música de sinos que se repete.',
    scenario: 'A bandeira começa a dança e a música; trocar a ordem dos sinos muda a música.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Acende e apaga',
    name: 'Acende e apaga',
    experience: 'game',
    promise: 'Acender a luz tocando na lâmpada e fazer o gato aparecer.',
    scenario: 'Começa no escuro; tocar na lâmpada acende; tocar no gato apaga de novo.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Minha historinha',
    name: 'Minha historinha',
    experience: 'game',
    promise: 'Uma história em começo, meio e fim que muda da praia para a floresta.',
    scenario: 'O gato triste vai até o peixe, a cena muda e ele comemora no fim.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Pula com a luz',
    name: 'Pula com a luz',
    experience: 'game',
    promise: 'Fazer o gato pular somente quando a luz corresponde à condição escolhida.',
    scenario:
      'Tocar no gato no escuro e com a luz acesa; trocar a condição para comparar as respostas.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:A luz manda parar',
    name: 'A luz manda parar',
    experience: 'game',
    promise: 'Repetir uma ação até a luz acender e então continuar a sequência.',
    scenario:
      'Acender a lâmpada enquanto o gato pula; testar outra ação e começar com a condição satisfeita.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Monte seu céu',
    name: 'Monte seu céu',
    experience: 'game',
    promise: 'Escolher o começo do placar, acrescentar e retirar estrelas e voltar ao início.',
    scenario:
      'Tocar no gato para acrescentar, no peixe para retirar e na estrela para reiniciar o placar.',
    interactions: ['click'],
  },
  {
    key: 'cena-viva:Chame o amigo',
    name: 'Chame o amigo',
    experience: 'game',
    promise: 'Fazer um personagem reagir ao sinal enviado por outro na mesa 3D.',
    scenario:
      'Tocar no gato; combinar os sinais e depois trocar só um para descobrir qual personagem reage.',
    interactions: ['click'],
  },
  {
    key: 'world-3d:Meu Mundo',
    name: 'Meu Mundo',
    experience: 'exploration',
    promise: 'Dirigir em floresta com ciclo de dia, turbo e segredo.',
    scenario: 'Dirigir, usar turbo, buzinar, achar o segredo e entrar na área.',
    interactions: ['wasd', 'horn-h'],
  },
  {
    key: 'world-3d:Inverno Mágico',
    name: 'Inverno Mágico',
    experience: 'exploration',
    promise: 'Explorar neve, vento, gelo escorregadio e totens.',
    scenario: 'Dirigir pelo gelo, observar derrapagem, neve e todos os totens.',
    interactions: ['wasd'],
  },
  {
    key: 'world-3d:Fazendinha',
    name: 'Fazendinha',
    experience: 'exploration',
    promise: 'Explorar uma fazenda viva e responder à Rosa.',
    scenario: 'Visitar plantações e animais, observar moinho e escolher uma colheita.',
    interactions: ['wasd', 'interact-e', 'choice-2'],
  },
  {
    key: 'world-3d:Base da Lua',
    name: 'Base da Lua',
    experience: 'game',
    promise: 'Usar baixa gravidade e jetpack para coletar doze moedas.',
    scenario: 'Pular/voar, visitar a cratera, coletar tudo, conquistar e reiniciar.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'world-3d:Parque dos Brinquedos',
    name: 'Parque dos Brinquedos',
    experience: 'exploration',
    promise: 'Oferecer boliche, TNT, tornado, buzina e objetos físicos.',
    scenario: 'Exercitar letras, pinos, TNT em cadeia, botão, buzina e recado.',
    interactions: ['wasd', 'click', 'horn-h'],
  },
  {
    key: 'world-3d:Caça às Estrelas',
    name: 'Caça às Estrelas',
    experience: 'game',
    promise: 'Pegar 10 estrelas antes do cronômetro zerar, com vida, frutas que curam e cactos.',
    scenario:
      'Apertar Jogar, correr pelas estrelas, curar nas frutas, machucar nos cactos, vencer ou perder e jogar de novo.',
    interactions: ['wasd', 'click'],
  },
  {
    key: 'world-3d:Boliche na Praça',
    name: 'Boliche na Praça',
    experience: 'game',
    promise: 'Derrubar dez pinos e pilhas com o jipe.',
    scenario: 'Acelerar, atingir os pinos, obter strike e reiniciar.',
    interactions: ['wasd'],
  },
  {
    key: 'world-3d:Corrida do Pôr do Sol',
    name: 'Corrida do Pôr do Sol',
    experience: 'game',
    promise: 'Completar checkpoints ordenados com cronômetro e recorde.',
    scenario: 'Passar pelos cinco checkpoints, fechar volta e registrar recorde.',
    interactions: ['wasd'],
  },
  {
    key: 'world-3d:Ilha dos Criadores',
    name: 'Ilha dos Criadores',
    experience: 'game',
    promise: 'Explorar a pé, de carro e barco e coletar quinze moedas.',
    scenario: 'Alternar veículos, conversar, coletar a missão e obter conquista.',
    interactions: ['wasd', 'interact-e'],
  },
  {
    key: 'world-3d:Vila das Vocações',
    name: 'Vila das Vocações',
    experience: 'exploration',
    promise: 'Explorar cidade com trânsito, portas, diálogo e minimapa.',
    scenario: 'Falar com Guia, escolher opção, abrir dois locais, coletar e teleportar.',
    interactions: ['wasd', 'interact-e', 'choice-2', 'click'],
  },
  {
    key: 'world-3d:Pista Maluca',
    name: 'Pista Maluca',
    experience: 'game',
    promise: 'Dirigir pela cidadezinha desviando do trânsito e fechar as voltas nos anéis.',
    scenario:
      'Acelerar pela cidade, evitar os carros do transito, passar pelos aneis na ordem e registrar o recorde.',
    interactions: ['wasd'],
  },
  {
    key: 'world-3d:Passeio das Letras',
    name: 'Passeio das Letras',
    experience: 'exploration',
    promise:
      'Passear a pé e de jipe entre letras empurráveis, objetos físicos e um bairro criativo.',
    scenario: 'Explorar a pé e de jipe, empurrar objetos e atravessar o distrito criativo.',
    interactions: ['wasd', 'space', 'interact-e'],
  },
  {
    key: 'world-3d:Costa das Ilhas',
    name: 'Costa das Ilhas',
    experience: 'exploration',
    promise: 'Explorar um arquipélago costeiro completo criado apenas com primitivas.',
    scenario: 'Alternar personagem, barco e jetpack, cruzar pontes e chegar ao farol.',
    interactions: ['wasd', 'space', 'interact-e'],
  },
  {
    key: 'world-3d:Cidade das Carreiras',
    name: 'Cidade das Carreiras',
    experience: 'exploration',
    promise: 'Explorar uma cidade educativa procedural com bairros, casas e inventário.',
    scenario: 'Visitar os três distritos, conversar, abrir locais e concluir a missão.',
    interactions: ['wasd', 'interact-e', 'choice-2'],
  },
  {
    key: 'core:Cidade & Moinho (na mão)',
    name: 'Cidade & Moinho (na mão)',
    experience: 'game',
    promise: 'Jogar mini-Gorillas feito somente com blocos genéricos.',
    scenario: 'Arrastar a bomba, observar vento/moinho, acertar e reiniciar.',
    interactions: ['drag'],
  },
  {
    key: 'core:Invasores do Espaço (na mão)',
    name: 'Invasores do Espaço (na mão)',
    experience: 'game',
    promise: 'Jogar Space Invaders feito somente com o núcleo.',
    scenario: 'Mover, atirar, enfrentar ondas, perder/vencer e reiniciar.',
    interactions: ['arrows', 'digit-1'],
  },
  {
    key: 'core:Passeio 3D (na mão)',
    name: 'Passeio 3D (na mão)',
    experience: 'exploration',
    promise: 'Dirigir num mundo Three.js com câmera, clima e áudio posicional.',
    scenario: 'Dirigir pela floresta, buzinar e observar câmera, névoa e ciclo diário.',
    interactions: ['wasd', 'horn-h'],
  },
  {
    key: 'core:Atravesse a Rua (na mão)',
    name: 'Atravesse a Rua (na mão)',
    experience: 'game',
    promise: 'O Crossy Road feito só com o núcleo Canvas 3D: pular em grade e desviar dos carros.',
    scenario:
      'Pular pelas faixas com as setas, desviar dos carros que cruzam, o céu fica verde ao chegar do outro lado e vermelho ao ser atropelado.',
    interactions: ['arrows'],
  },
  {
    key: 'core:Corrida Maluca (na mão)',
    name: 'Corrida Maluca (na mão)',
    experience: 'game',
    promise:
      'A Corrida Maluca feita só com o núcleo Canvas 3D: dar voltas na pista desviando dos rivais.',
    scenario:
      'Acelerar e frear com as setas, trocar de faixa para os lados, desviar dos carros rivais e completar 3 voltas.',
    interactions: ['arrows'],
  },
  {
    key: 'core:Defesa da Torre (na mão)',
    name: 'Defesa da Torre (na mão)',
    experience: 'game',
    promise:
      'O Tower Defense feito só com o núcleo Canvas 3D: a torre zapeia sozinha os invasores do enxame.',
    scenario:
      'Ver os invasores nascerem na beirada e caminharem ao centro, a torre girar e zapear um a um, o céu ficar verde ao parar 20 (ou vermelho se um chegar no cristal) e apertar uma tecla para recomeçar.',
    interactions: ['auto'],
  },
  {
    key: 'core:Reunir o Rebanho (na mão)',
    name: 'Reunir o Rebanho (na mão)',
    experience: 'game',
    promise:
      'O Entity Management feito só com o núcleo Canvas 3D: guiar com as setas os bichinhos que vagam até o curral.',
    scenario:
      'Andar com as setas ou WASD, encostar nos bichinhos para eles seguirem, levar o rebanho ao curral dourado, reunir 10 e ver o céu ficar verde.',
    interactions: ['wasd', 'arrows'],
  },
  {
    key: 'core:A Lenda do Herói (na mão)',
    name: 'A Lenda do Herói (na mão)',
    experience: 'game',
    promise:
      'O RPG de ação feito só com o núcleo Canvas 3D: um herói que ataca com a espada os monstros que perseguem.',
    scenario:
      'Andar com as setas ou WASD, atacar com a barra de espaço os monstros por perto, derrotar 10 e ver o céu ficar dourado.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'core:Caça Estelar (na mão)',
    name: 'Caça Estelar (na mão)',
    experience: 'game',
    promise:
      'A batalha espacial feita só com o núcleo Canvas 3D: uma nave que voa livre e dispara para abater as naves inimigas.',
    scenario:
      'Voar com as setas ou WASD, disparar com a barra de espaço nas naves inimigas, abater 10 e ver o céu ficar dourado.',
    interactions: ['wasd', 'arrows', 'space'],
  },
  {
    key: 'core:Cerco na Base (na mão)',
    name: 'Cerco na Base (na mão)',
    experience: 'game',
    promise:
      'O FPS feito só com o núcleo Canvas 3D: câmera em 1ª pessoa (Raycaster de mira) e aliens em ondas num pool instanciado.',
    scenario:
      'Olhar arrastando o mouse, segurar e soltar o espaço para atirar na mira nos aliens, abater 12 e ver o céu ficar dourado.',
    interactions: ['space', 'click'],
  },
  {
    key: 'core:Mina de Cristais (na mão)',
    name: 'Mina de Cristais (na mão)',
    experience: 'game',
    promise:
      'A mina feita só com o núcleo Canvas 3D: câmera isométrica (OrthographicCamera) e mira por clique (Raycaster) sobre dois pools instanciados de pedra e cristal.',
    scenario:
      'Clicar nos blocos para cavar, coletar 10 cristais entre a pedra enquanto veias novas surgem, e ver o céu ficar dourado na vitória ou vermelho no fim do tempo.',
    interactions: ['click'],
  },
  {
    key: 'core:Folio 3D procedural (na mão)',
    name: 'Folio 3D procedural (na mão)',
    experience: 'exploration',
    promise: 'Construir terreno, estrada, prédios e física usando somente blocos nativos.',
    scenario: 'Mover o personagem, pular e colidir no cenário Three.js sem extensão ou asset.',
    interactions: ['wasd', 'space'],
  },
  {
    key: 'core:Dino Corredor (na mão)',
    name: 'Dino Corredor (na mão)',
    experience: 'game',
    promise: 'Ver o motor do Dino runner por dentro: classes, deltaTime e timer de spawn.',
    scenario: 'Correr, pular cactos, ver o placar subir, colidir e recomeçar com Enter.',
    interactions: ['space', 'arrows', 'start'],
  },
  {
    key: 'core:Corrida Infinita (na mão)',
    name: 'Corrida Infinita (na mão)',
    experience: 'game',
    promise: 'Correr sem fim em three.js puro com esteira, pool e colisão na mão.',
    scenario: 'Trocar de pista, pular obstáculos, ver a velocidade crescer, bater e reiniciar.',
    interactions: ['arrows', 'space', 'click'],
  },
  {
    key: 'core:Batalha de Monstrinhos (na mão)',
    name: 'Batalha de Monstrinhos (na mão)',
    experience: 'game',
    promise: 'Vencer a batalha por turnos com golpes, vantagem de elemento, cura e troca.',
    scenario:
      'Começar, escolher golpe no menu com cursor, trocar de monstrinho, aguardar o turno do inimigo e vencer ou reiniciar.',
    interactions: ['start', 'arrows', 'escape'],
  },
  {
    key: 'core:Aventura do Herói (na mão)',
    name: 'Aventura do Herói (na mão)',
    experience: 'game',
    promise: 'Explorar o mundo com câmera, cortar mato e derrotar quatro inimigos com a espada.',
    scenario:
      'Começar, andar com deslize na parede, golpear mato e inimigos com knockback e vencer ou perder e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'core:Labirinto dos Robôs (na mão)',
    name: 'Labirinto dos Robôs (na mão)',
    experience: 'game',
    promise: 'Andar pelo labirinto em primeira pessoa, mirar pelo centro e derrotar os robôs.',
    scenario:
      'Arrastar para olhar, andar com WASD, atirar com espaço num robô, tomar dano, vencer ou perder e reiniciar.',
    interactions: ['drag', 'wasd', 'space', 'click'],
  },
  {
    key: 'core:Mundo de Blocos (na mão)',
    name: 'Mundo de Blocos (na mão)',
    experience: 'game',
    promise: 'Colocar e remover blocos na face mirada e construir uma torre até a nuvem.',
    scenario:
      'Arrastar para olhar, andar e pular, trocar o tipo com 1/2/3, colocar com C na face mirada e remover com X.',
    interactions: ['drag', 'wasd', 'space', 'digit-1', 'place-c', 'remove-x'],
  },
  {
    key: 'core:Chuva de Meteoros (na mão)',
    name: 'Chuva de Meteoros (na mão)',
    experience: 'game',
    promise:
      'Ver o Space Shooter por dentro: herança de sprites, diagonal normalizada e giro com rotate.',
    scenario:
      'Enter começa; voar na diagonal, atirar num meteoro, ver a explosão animada, colidir e recomeçar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'core:Patrulha Espacial (na mão)',
    name: 'Patrulha Espacial (na mão)',
    experience: 'game',
    promise:
      'Patrulhar em three.js puro com nave que inclina e flutua, flash sem shader e sombras fake.',
    scenario:
      'Começar com Enter ou clique, mover com as setas, atirar e ver o flash, colidir e reiniciar.',
    interactions: ['start', 'arrows', 'space', 'click'],
  },
  {
    key: 'game-2d:Muralha do Reino',
    name: 'Muralha do Reino',
    experience: 'game',
    promise: 'Segurar as ondas de invasores comprando torres que atiram sozinhas.',
    scenario: 'Começar, comprar torres no clique, derrotar as ondas, perder ou vencer e reiniciar.',
    interactions: ['start', 'click'],
  },
  {
    key: 'game-2d:Escalada do Guerreiro',
    name: 'Escalada do Guerreiro',
    experience: 'game',
    promise: 'Subir pulando de plataforma em plataforma até a bandeira do topo.',
    scenario: 'Começar, andar e pular com as setas, subir com a câmera e alcançar a bandeira.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d-advanced:Muralha do Reino Profissional',
    name: 'Muralha do Reino Profissional',
    experience: 'game',
    promise: 'Defender o reino com o kit de torres: caminho, ondas crescentes e moedas.',
    scenario:
      'Comprar torres no clique, mirar os invasores, ganhar moedas, perder corações e recomeçar.',
    interactions: ['click'],
  },
  {
    key: 'game-2d-advanced:Escalada do Guerreiro Profissional',
    name: 'Escalada do Guerreiro Profissional',
    experience: 'game',
    promise: 'Subir com o kit de plataforma: pulo gostoso, tábuas e câmera que acompanha.',
    scenario:
      'Andar e pular com as setas, subir pelas tábuas, renascer ao cair e alcançar a bandeira.',
    interactions: ['arrows'],
  },
  {
    key: 'core:Muralha do Reino (na mão)',
    name: 'Muralha do Reino (na mão)',
    experience: 'game',
    promise: 'Defender o reino com a lógica de torre feita só com o núcleo.',
    scenario:
      'Comprar torres no clique, encarar as 5 ondas, perder ou vencer e reiniciar com Enter.',
    interactions: ['start', 'click'],
  },
  {
    key: 'core:Escalada do Guerreiro (na mão)',
    name: 'Escalada do Guerreiro (na mão)',
    experience: 'game',
    promise: 'Subir a plataforma vertical feita só com o núcleo, com câmera que acompanha.',
    scenario: 'Andar com A e D, pular com W, atravessar tábuas por baixo e alcançar a bandeira.',
    interactions: ['wasd'],
  },
  {
    key: 'game-2d:Duelo de Heróis',
    name: 'Duelo de Heróis',
    experience: 'game',
    promise: 'Dois jogadores no mesmo teclado lutam até zerar a vida do rival ou o tempo acabar.',
    scenario:
      'Começar, andar e pular, golpear com a caixa de golpe, vencer por nocaute ou tempo e reiniciar.',
    interactions: ['start', 'action-fight', 'arrows'],
  },
  {
    key: 'game-2d:Portas do Castelo',
    name: 'Portas do Castelo',
    experience: 'game',
    promise: 'Guiar o rei pelas plataformas e achar a porta de cada fase até vencer o castelo.',
    scenario: 'Começar, andar e pular com as setas, encostar na porta, trocar de fase e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Reino Zero',
    name: 'Reino Zero',
    experience: 'game',
    promise:
      'Atravessar uma campanha vetorial de 8 mundos e 32 fases, com segredos e segunda volta.',
    scenario:
      'Escolher um ou dois jogadores, correr e pular, ativar blocos, usar atalhos, vencer chefes, continuar e concluir as duas voltas.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d-advanced:Duelo de Heróis Profissional',
    name: 'Duelo de Heróis Profissional',
    experience: 'game',
    promise: 'Luta com o kit de combate: soco, chute e especial em melhor de três rounds.',
    scenario: 'Andar e pular, golpear e defender, encher o especial, vencer o round e a revanche.',
    interactions: ['action-fight', 'arrows', 'digit-1'],
  },
  {
    key: 'game-2d-advanced:Portas do Castelo Profissional',
    name: 'Portas do Castelo Profissional',
    experience: 'game',
    promise: 'Atravessar salas do castelo com o kit de plataforma e câmera que acompanha.',
    scenario: 'Andar e pular pelas salas, encostar na porta para trocar de fase e chegar à saída.',
    interactions: ['arrows'],
  },
  {
    key: 'core:Duelo de Heróis (na mão)',
    name: 'Duelo de Heróis (na mão)',
    experience: 'game',
    promise: 'Luta de dois no mesmo teclado feita só com o núcleo, com barra de vida e cronômetro.',
    scenario:
      'Andar e pular, golpear com a caixa que tira vida ao encostar, vencer por nocaute ou tempo e reiniciar.',
    interactions: ['start', 'action-fight', 'arrows'],
  },
  {
    key: 'core:Portas do Castelo (na mão)',
    name: 'Portas do Castelo (na mão)',
    experience: 'game',
    promise: 'Plataforma de fases feita só com o núcleo, com fade preto na mão entre as fases.',
    scenario:
      'Andar com A e D, pular com W, encostar na porta e apertar para cima para trocar de fase.',
    interactions: ['wasd'],
  },
  {
    key: 'game-2d:Vale Ensolarado',
    name: 'Vale Ensolarado',
    experience: 'game',
    promise: 'Pular pelas plataformas, juntar gemas e desviar do gambá e da águia no vale.',
    scenario:
      'Começar, andar e pular com as setas, coletar gemas, encostar em inimigo, vencer e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Vila Ninja',
    name: 'Vila Ninja',
    experience: 'game',
    promise: 'Explorar a vila de cima nas quatro direções e golpear os inimigos com a espada.',
    scenario:
      'Começar, andar nas quatro direções com a câmera seguindo, golpear com espaço, vencer e reiniciar.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Vale Ensolarado Profissional',
    name: 'Vale Ensolarado Profissional',
    experience: 'game',
    promise: 'Plataforma de coleta com o kit: pulo gostoso, pisar nos bichos e juntar as gemas.',
    scenario:
      'Andar e pular com as setas, coletar gemas, pisar nos inimigos, renascer ao cair e vencer.',
    interactions: ['arrows'],
  },
  {
    key: 'game-2d-advanced:Vila Ninja Profissional',
    name: 'Vila Ninja Profissional',
    experience: 'game',
    promise: 'Aventura top-down com o kit de RPG: lançar a espada e derrotar os monstros da vila.',
    scenario:
      'Andar nas quatro direções com a câmera seguindo, golpear com espaço, derrotar os monstros e vencer.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'core:Vale Ensolarado (na mão)',
    name: 'Vale Ensolarado (na mão)',
    experience: 'game',
    promise: 'Plataforma de coleta feita só com o núcleo: gemas, inimigos e câmera que segue.',
    scenario:
      'Andar com A e D, pular com W, coletar gemas, pisar nos inimigos, vencer e reiniciar com Enter.',
    interactions: ['start', 'wasd'],
  },
  {
    key: 'core:Vila Ninja (na mão)',
    name: 'Vila Ninja (na mão)',
    experience: 'game',
    promise: 'Aventura top-down feita só com o núcleo, num mini-mundo com câmera que segue.',
    scenario:
      'Andar com A/W/S/D, golpear com espaço, derrotar os inimigos, vencer e reiniciar com Enter.',
    interactions: ['start', 'wasd', 'space'],
  },
  {
    key: 'core:Herói que Evolui (na mão)',
    name: 'Herói que Evolui (na mão)',
    experience: 'game',
    promise:
      'Zelda com evolução feito só com o núcleo: câmera que segue, ataque de caixa na direção e tela de melhoria a cada nível.',
    scenario:
      'Enter começa; andar com A/W/S/D, golpear com espaço, derrotar monstros, escolher a melhoria com 1/2/3 ao subir de nível e vencer no nível 5.',
    interactions: ['start', 'wasd', 'space', 'digit-1'],
  },
  {
    key: 'core:Fazenda Feliz (na mão)',
    name: 'Fazenda Feliz (na mão)',
    experience: 'game',
    promise:
      'Fazendinha feita só com o núcleo: grade de canteiros numa lista, câmera que segue, ferramentas e o ciclo do dia.',
    scenario:
      'Enter começa; andar com as setas, trocar ferramenta com Q, usar com espaço, dormir com C, colher, vender com V e juntar 40 moedas.',
    interactions: ['start', 'wasd', 'space'],
  },
  {
    key: 'core:Sobrevivente (na mão)',
    name: 'Sobrevivente (na mão)',
    experience: 'game',
    promise:
      'Atirador de sobrevivência feito só com o núcleo: classes com pool, câmera que segue e arma que mira sozinha no mais perto.',
    scenario:
      'Enter começa; andar com as setas, a arma automática derrota os monstrinhos que perseguem, perder a vida ao encostar e reiniciar.',
    interactions: ['start', 'arrows'],
  },
  {
    key: 'game-2d:Treinador de Criaturas',
    name: 'Treinador de Criaturas',
    experience: 'game',
    promise:
      'Andar no mapa, entrar no mato alto e vencer uma batalha por turnos contra a criatura.',
    scenario:
      'Começar, andar com as setas, encostar no mato, batalhar com as teclas 1/2/3, vencer e reiniciar.',
    interactions: ['start', 'arrows', 'digit-1', 'choice-2'],
  },
  {
    key: 'game-2d-advanced:Treinador de Criaturas Profissional',
    name: 'Treinador de Criaturas Profissional',
    experience: 'game',
    promise:
      'Explorar a cidade com o kit, achar criaturas na grama e capturar por batalha de turnos.',
    scenario:
      'Andar pela cidade com as setas, falar com os aldeões, entrar na grama, batalhar e capturar.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'core:Treinador de Criaturas (na mão)',
    name: 'Treinador de Criaturas (na mão)',
    experience: 'game',
    promise:
      'O jogo estilo caça-monstrinhos feito só com o núcleo: explorar o mapa e batalhar por turnos.',
    scenario:
      'Andar com A/W/S/D, falar com o morador no espaço, entrar no mato, batalhar com as setas e Enter, vencer ou perder.',
    interactions: ['start', 'wasd', 'space', 'arrows'],
  },
  {
    key: 'game-2d:Meu personagem do Pinta',
    name: 'Meu personagem do Pinta',
    experience: 'demo',
    promise:
      'Setas movem o personagem. Espaço toca uma animação uma vez; ao terminar ele volta a andar. A tecla I troca a imagem e R recomeça.',
    scenario:
      'Setas movem o personagem. Espaço toca uma animação uma vez; ao terminar ele volta a andar. A tecla I troca a imagem e R recomeça.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d:Placas e camadas',
    name: 'Placas e camadas',
    experience: 'demo',
    promise:
      'Clique nas placas para trazê-las à frente. As teclas 1 e 2 mudam a letra e o tamanho; 3 manda a placa para trás e 4 muda sua visibilidade.',
    scenario:
      'Clique nas placas para trazê-las à frente. As teclas 1 e 2 mudam a letra e o tamanho; 3 manda a placa para trás e 4 muda sua visibilidade.',
    interactions: ['click', 'digit-1', 'choice-2'],
  },
  {
    key: 'game-2d:Quatro jeitos de mover',
    name: 'Quatro jeitos de mover',
    experience: 'demo',
    promise:
      'Escolha 1 para voo com inércia, 2 para bater asas, 3 para seguir o ponteiro ou 4 para pilotar com impulso. Um companheiro acompanha você.',
    scenario:
      'Escolha 1 para voo com inércia, 2 para bater asas, 3 para seguir o ponteiro ou 4 para pilotar com impulso. Um companheiro acompanha você.',
    interactions: ['digit-1', 'arrows', 'choice-2', 'space'],
  },
  {
    key: 'game-2d:Caixas, círculos e plataformas',
    name: 'Caixas, círculos e plataformas',
    experience: 'demo',
    promise:
      'Ande e pule nas plataformas. A caixa de contato mostra por que o círculo amarelo é coletado. O bloco vermelho tira vida com recarga; R recomeça.',
    scenario:
      'Ande e pule nas plataformas. A caixa de contato mostra por que o círculo amarelo é coletado. O bloco vermelho tira vida com recarga; R recomeça.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d:Mesa de som',
    name: 'Mesa de som',
    experience: 'demo',
    promise:
      '1 toca um arquivo, 2 para o efeito, 3 repete como música e 4 para a música. As teclas 5 e 6 tocam uma nota e um tom. O arquivo está no projeto.',
    scenario:
      '1 toca um arquivo, 2 para o efeito, 3 repete como música e 4 para a música. As teclas 5 e 6 tocam uma nota e um tom. O arquivo está no projeto.',
    interactions: ['digit-1', 'choice-2'],
  },
  {
    key: 'game-2d:Mapa do Pinta e duas fases',
    name: 'Mapa do Pinta e duas fases',
    experience: 'demo',
    promise:
      'Setas movem e Espaço pula pelo mapa do Pinta. N troca para uma fase vetorial, onde encostar na moeda a recolhe; R restaura a fase e a moeda. A câmera acompanha e as plataformas são atravessáveis por baixo.',
    scenario:
      'Setas movem e Espaço pula pelo mapa do Pinta. N troca para uma fase vetorial, onde encostar na moeda a recolhe; R restaura a fase e a moeda. A câmera acompanha e as plataformas são atravessáveis por baixo.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d:Pista do meu desenho',
    name: 'Pista do meu desenho',
    experience: 'demo',
    promise:
      'Desça a pista com as setas, escolha a vista com 1, 2 ou 3 e alcance a chegada. As bandeiras se movem; o placar mostra a distância percorrida.',
    scenario:
      'Desça a pista com as setas, escolha a vista com 1, 2 ou 3 e alcance a chegada. As bandeiras se movem; o placar mostra a distância percorrida.',
    interactions: ['arrows', 'digit-1', 'choice-2'],
  },
  {
    key: 'game-2d:Inimigo que muda ao levar dano',
    name: 'Inimigo que muda ao levar dano',
    experience: 'demo',
    promise:
      'Desvie com as setas e atire com Espaço. Ao levar dano, o inimigo passa a perseguir o jogador. Seus raios tiram vida com invencibilidade; R recomeça.',
    scenario:
      'Desvie com as setas e atire com Espaço. Ao levar dano, o inimigo passa a perseguir o jogador. Seus raios tiram vida com invencibilidade; R recomeça.',
    interactions: ['arrows', 'space'],
  },
  {
    key: 'game-2d:Tela que acompanha a janela',
    name: 'Tela que acompanha a janela',
    experience: 'demo',
    promise:
      'Toque ou aperte uma tecla para começar. O personagem pula na borda da tela, que acompanha a janela. Veja o tamanho do jogo e os quadros por segundo.',
    scenario:
      'Toque ou aperte uma tecla para começar. O personagem pula na borda da tela, que acompanha a janela. Veja o tamanho do jogo e os quadros por segundo.',
    interactions: ['space', 'click'],
  },
  {
    key: 'game-2d-advanced:Oficina de animações e som',
    name: 'Oficina de animações e som',
    experience: 'demo',
    promise: 'Experimentar um personagem com folha de animação, fundo e som de arquivo do projeto.',
    scenario:
      'Começar, andar com I/J/K/L, acenar no Espaço, ouvir o sino e abrir e fechar a ajuda com H e o botão Continuar.',
    interactions: ['start', 'space', 'digit-1'],
  },
  {
    key: 'game-2d-advanced:Laboratório de movimento e efeitos',
    name: 'Laboratório de movimento e efeitos',
    experience: 'demo',
    promise: 'Experimentar inércia, seleção de alvos, caminhos, transparência, rastro e ondas.',
    scenario:
      'Mover com setas, abrir as ferramentas com H, escolher um efeito, selecionar alvos com 8 ou 9 e clicar neles.',
    interactions: ['start', 'arrows', 'click'],
  },
  {
    key: 'game-2d-advanced:Mapa do Pinta com escada e paredes',
    name: 'Mapa do Pinta com escada e paredes',
    experience: 'demo',
    promise: 'Explorar um mapa de peças do Pinta com chão, parede, escada e pulo duplo.',
    scenario: 'Andar com setas, pular com Espaço, pular novamente no ar e subir a escada do mapa.',
    interactions: ['start', 'arrows', 'space'],
  },
  {
    key: 'game-2d-advanced:Grave e repita a aventura',
    name: 'Grave e repita a aventura',
    experience: 'demo',
    promise: 'Gravar, reproduzir e guardar uma aventura de duas fases com relógio fixo.',
    scenario:
      'Gravar com 1, andar e pular, terminar com 2, repetir com 3, guardar com 4, mudar de fase com N e continuar com 5.',
    interactions: ['start', 'arrows', 'digit-1'],
  },
  {
    key: 'game-2d-advanced:A vila que guarda sua aventura',
    name: 'A vila que guarda sua aventura',
    experience: 'demo',
    promise: 'Guardar e continuar uma vila com amigos, mochila e passagem para outro mapa.',
    scenario:
      'Explorar com setas, pegar chave com C, guardar com 1, gastar chave com V e continuar com 2 para recuperar o estado salvo.',
    interactions: ['start', 'arrows', 'digit-1'],
  },
  {
    key: 'game-2d-advanced:Painel do lutador',
    name: 'Painel do lutador',
    experience: 'demo',
    promise: 'Acompanhar os dados reais da luta e ver o soco com uma folha de animação.',
    scenario:
      'Andar e golpear com os controles dos dois jogadores, defender e acompanhar round, vitórias, combinações e especial.',
    interactions: ['start', 'action-fight', 'arrows'],
  },
  {
    key: 'game-2d-advanced:Troque a posição das torres',
    name: 'Troque a posição das torres',
    experience: 'demo',
    promise: 'Desmontar torres durante as ondas e liberar seus lugares para uma nova defesa.',
    scenario:
      'Comprar uma torre num lugar marcado, segurar Shift e clicar nela para desmontar, recuperar 25 moedas e construir no lugar liberado.',
    interactions: ['start', 'click'],
  },
  {
    key: 'game-2d-advanced:Peças e cartas na mesa',
    name: 'Peças e cartas na mesa',
    experience: 'demo',
    promise: 'Marcar uma grade e consultar ou trocar a carta do topo de uma pilha.',
    scenario:
      'Marcar casas com o mouse e ver o contador, virar a carta com Espaço e trocar a carta com Enter.',
    interactions: ['start', 'click', 'space'],
  },
  {
    key: 'game-2d-advanced:O gramado das criaturas',
    name: 'O gramado das criaturas',
    experience: 'demo',
    promise: 'Encontrar criaturas em peças de grama e consultar o time e os níveis.',
    scenario:
      'Andar na grama com setas, entrar num encontro e consultar o time e os níveis durante a exploração.',
    interactions: ['start', 'arrows', 'digit-1'],
  },
  {
    key: 'game-2d-advanced:Uma pista de cópias em movimento',
    name: 'Uma pista de cópias em movimento',
    experience: 'demo',
    promise:
      'Percorrer uma pista com cópias que se movem lateralmente e são coletadas individualmente.',
    scenario:
      'Começar, mover com setas ou arrastar até os objetos e ver cada cópia coletada sair da pista e aumentar o contador.',
    interactions: ['start', 'arrows', 'drag'],
  },
] as const satisfies readonly ExampleQAContract[]
