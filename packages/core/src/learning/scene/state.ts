import {
  BOSS_HEALTH,
  BRIDGE_TIMER_PLACES,
  type BridgeTimerPlace,
  CABIN_PIECES,
  CABIN_RULES,
  type CabinPiece,
  type CabinRule,
  CHEST_RULES,
  type ChestRule,
  COIN_COUNTER,
  ENEMY_FIRE,
  ENEMY_FIRE_ORIGINS,
  ENEMY_FIRE_SHIP_XS,
  type EnemyFireOrigin,
  type EnemyFireShipX,
  isRecord,
  LIGHTHOUSE_POSITION,
  LIGHTHOUSE_WALK_PACES,
  LIGHTHOUSE_WALK_SPEEDS,
  type LighthouseWalkPace,
  type LighthouseWalkSpeed,
  MESH_LEVELS,
  type MeshLevel,
  SCENE_LIMITS,
  SCORE_GOAL_OPS,
  type SceneId,
  type SceneSetup,
  type ScoreGoalOp,
  SEQUENCE_MODES,
  SEQUENCE_SYMBOLS,
  type SequenceMode,
  type SequenceSymbol,
  SHEET_CROP_WIDTHS,
  SPREAD_SHOT,
  SPREAD_SHOT_DEVIATIONS,
  type SpreadShotDeviation,
  TIMED_BRIDGE,
  TIMED_SHIELD,
  WEAPON_SWAP,
  WEAPON_SWAP_WEAPONS,
  type WeaponSwapWeapon,
} from './actions'
import { GESTOS_NO_PAPEL, MARCA_DO_PAPEL, MARCAS_NO_PAPEL, type MirrorAxis } from './atelie'
import type { SceneCenarioId } from './cenario'
import { type IslandState, initialIsland, isIslandState } from './island-3d'
import {
  type JeitoStates,
  jeitoClonarEstados,
  jeitoEstadosIniciais,
  jeitoEstadosValidos,
  jeitoGruposComPadrao,
} from './jeito'
import {
  AIM_ORIGIN,
  CONTACT_HEARTS,
  COOLDOWN_SHOT,
  ENEMY_MAX_CACTI,
  HOLD_LANE,
  HUNT_BASE,
  TILEMAP_MARK,
  TILEMAP_MARKS_MAX,
} from './nucleo'
import { cloneOnce, initialOnce, isSceneOnce, type SceneOnce } from './once-vs-always'
import {
  cleanupPreset,
  gameStatePreset,
  isRandomPreset,
  isScoreGoalPreset,
  oncePreset,
} from './presets'

/**
 * O estado de uma cena, agrupado por assunto.
 *
 * Antes era uma struct PLANA de 44 campos, inicializada inteira para todas as cenas — cada
 * uma usava ~6 e ignorava 38. Pior: a validação na volta do servidor descobria os campos
 * por REFLEXÃO sobre o exemplar inicial, então qualquer campo novo de array caía num
 * `length <= 12 && every(finite)` genérico. Aqui cada grupo se valida sozinho e explicitamente.
 */

export interface SceneCactus {
  id: number
  x: number
  /** Altura da pedra no caso de queda da cena spawn. */
  y?: number
  velocity: number
  /**
   * A base de onde a velocidade saiu, na `acceleration` (lote 5 do Raio-X): é o que deixa a fileira
   * escrever "base −9, sorteio −1" embaixo do cacto de −10. Opcional: as outras cenas não sorteiam.
   */
  base?: number
}

/** O retrato do mundo no instante em que a criança descobriu alguma coisa. É o que alimenta
 *  a comparação "antes e depois" e o relatório do professor. */
export interface SceneObservation {
  id: string
  label: string
  height: number
  force: number
  gravity: boolean
  front: boolean
  distance: number
  width: number
  collision: boolean
  points: number
  screen: MatchScreen
  stored: number
  visible: number
  base: number
  x: number
  velocity: number
}

export type MatchScreen = 'start' | 'playing' | 'end'

/** O que a criança fez e o que ela percebeu. É a única parte que a avaliação lê. */
export interface SceneEvidence {
  actions: number
  discoveries: string[]
  observations: SceneObservation[]
  hints: number
}
/** Existir e aparecer são coisas diferentes: `created` é o objeto, `drawn` é o desenho. */
export interface SceneWorld {
  created: boolean
  drawn: boolean
  front: boolean
}
/** O que a criança escolheu levar e a resposta da porta no último teste. */
export interface SceneLighthouseKey {
  hasKey: boolean
  door: 'closed' | 'open'
  /** Ausente nos retratos antigos; null até uma tentativa na situação atual. */
  checkedKey?: boolean | null
  /**
   * A pergunta com o "não" (Ilha do Farol, aula 3, 02/11/2026; só no caso `lighthouseKeyNotCase`):
   * `true` = "a porta não está trancada?", `false` ou ausente = "a porta está trancada?".
   */
  not?: boolean
  /** A pergunta da última tentativa, no caso do não; null até uma tentativa na situação atual. */
  checkedNot?: boolean | null
}

/** As metas do caso do não (`lighthouse-key`): com e sem a chave, as duas perguntas comparadas. */
export const LIGHTHOUSE_NOT_GOALS = ['not-flips-with-key', 'not-flips-without-key'] as const

/**
 * O caso do não da porta (Ilha do Farol, aula 3, 02/11/2026): a atividade, em exploração livre, cobra
 * uma das metas dele. É o que liga o modo no motor, nas falas e na tela; sem ele, a porta do Farol fica
 * como era. ⚠️ Só com `freeExploration`: a bancada antiga não tem o botão do "não", e com as metas do
 * caso o motor abriria a porta trancada sem a criança poder testar a outra pergunta.
 */
export function lighthouseKeyNotCase(setup?: {
  goals?: readonly string[]
  freeExploration?: boolean
}): boolean {
  return (
    setup?.freeExploration === true &&
    (setup.goals ?? []).some((g) => (LIGHTHOUSE_NOT_GOALS as readonly string[]).includes(g))
  )
}

/**
 * A resposta da porta no caso do não. Sem a chave a porta está trancada; com ela, destrancada. "A porta
 * está trancada?" diz sim sem a chave; "a porta não está trancada?" diz sim com a chave. Sim abre.
 */
export function lighthouseDoorAnswer(hasKey: boolean, not: boolean): boolean {
  return not ? hasKey : !hasKey
}
export interface SceneCollectionMemory {
  remember: boolean
  keyPresent: boolean
  hasKey: boolean
  position: 'near' | 'touching' | 'away'
  /** Não creditar afastamento/reinício de uma coleta preparada pelo autor no setup. */
  collectedThisRound: boolean
}

/**
 * O contador de moedas (`coin-counter`, Poder "Moedas no caminho"): o valor de `moedas`, as moedas
 * que ainda estão no caminho, as duas escolhas da regra e onde o personagem está.
 */
export interface SceneCoinCounter {
  moedas: number
  /** As seis moedas, da esquerda para a direita: ainda no caminho? */
  present: boolean[]
  /** A linha "Tirar a moeda do grupo" está na regra da coleta. */
  disappear: boolean
  rule: ChestRule
  /** Numa moeda (0 a 5), no baú, ou afastado. */
  at: number | 'chest' | null
  chest: 'closed' | 'open'
  /** A última soma, antes → agora; null antes da primeira e depois de recomeçar. */
  last: { before: number; after: number } | null
  /** Gesto: as somas desta partida e as moedas que já somaram nela. */
  adds: number
  counted: boolean[]
  /** Gesto: o baú com mais de 5 moedas visto nas duas regras (fechado com "igual", aberto com "pelo menos"). */
  compared: { equals: boolean; atLeast: boolean }
}

/**
 * A porta com duas peças (`two-pieces`, Poder "O segredo da cabana"): as duas informações que o
 * jogo guarda, o bloco que junta as perguntas da cabana e onde o personagem está.
 */
export interface SceneTwoPieces {
  temChave: boolean
  temEmblema: boolean
  rule: CabinRule
  /** Numa das peças, na porta da cabana, ou no começo. */
  at: CabinPiece | 'door' | null
  door: 'closed' | 'open'
  /** As peças pegas nesta partida, na ordem em que foram pegas. */
  order: CabinPiece[]
  /** Gesto: a cabana aberta com "e" começando por cada peça (a ordem não importa). */
  opened: { keyFirst: boolean; emblemFirst: boolean }
}

/**
 * A ponte apressada (`timed-bridge`, Poder "A ponte apressada"): o que o jogo guarda
 * (`ponteAberta`), onde mora o "depois de 4 segundos" e os relógios dele que ainda esperam.
 */
export interface SceneTimedBridge {
  ponteAberta: boolean
  place: BridgeTimerPlace
  /** Os segundos que faltam em cada "depois de" que ainda espera (cada puxada soma um). */
  timers: number[]
  /** Os segundos desde a última puxada (null antes de puxar nesta partida). */
  sincePull: number | null
  /** Os segundos da partida. */
  clock: number
  /** Onde o personagem está: no começo, na alavanca, na entrada da ponte ou na pedra do sino. */
  at: 'start' | 'lever' | 'bridge' | 'stone'
  /** Gesto: puxadas e subidas sozinhas nesta partida. */
  pulls: number
  rises: number
}

/**
 * O baú dos símbolos (`symbol-sequence`, Poder "O baú dos símbolos"): o jeito de o baú decidir,
 * o `passo` que o jogo guarda (na ordem), os símbolos acesos e o baú.
 */
export interface SceneSymbolSequence {
  mode: SequenceMode
  /** Até onde a sequência chegou: 0 antes do sol, 1 depois do sol, 2 depois da lua. */
  passo: number
  /** Os símbolos acesos, na ordem em que acenderam (só contando, é a contagem). */
  lit: SequenceSymbol[]
  chest: 'closed' | 'open'
  /** A pedra em que o personagem encostou por último (null no começo da partida). */
  at: SequenceSymbol | null
  /** Gesto: nesta partida, um símbolo fora da vez já recomeçou a tentativa. */
  missed: boolean
}

/** A posição atual e a anterior permitem comparar um eixo por vez no mapa. */
export interface SceneLighthousePosition {
  x: number
  y: number
  before: { x: number; y: number } | null
}
/**
 * O andar do personagem do Farol, quadro a quadro (`lighthouse-walk`, 05/10/2026).
 *
 * ⭐ É o Dia 1 do Desafio por dentro: "A cada quadro do jogo" → "Mover sprite personagem em 4 direções
 * com setas, velocidade N" → "Manter o sprite personagem dentro da tela". A cada quadro, com a seta
 * segurada, `x += speed`; DEPOIS, com o limite ligado, o x é preso para o personagem caber inteiro na
 * tela (a ordem do jogo: primeiro move, depois confere a borda).
 *
 * ⚠️ "Rodando" NÃO mora aqui: o tempo é o relógio do PLAYER, o mesmo ▶ de toda cena (`advance` no ritmo
 * de `SCENE_FRAME_RATE`), e quem para o "Rodar" é `sceneClockShouldStop`. O motor é puro.
 */
export interface SceneLighthouseWalk {
  /** Campos opcionais para ler retratos anteriores à exploração livre. */
  movement?: boolean
  order?: 'correct' | 'reverse'
  testedOrders?: ('correct' | 'reverse')[]
  orderResult?: boolean
  /**
   * O ritmo escolhido na experiência em câmera lenta (Farol, 01/11/2026): `lenta` ou `real`. Ausente nos
   * outros casos (Nave, limite) e nos retratos anteriores. `walked-real-speed` só cai com `real`.
   */
  pace?: LighthouseWalkPace
  /** Quantos quadros passaram desde o começo (ou desde o Recomeçar). */
  frame: number
  /** O x do canto esquerdo do personagem, na tela de 480 do Farol. */
  x: number
  /** A seta para a direita está segurada? Nasce solta. */
  arrow: boolean
  speed: LighthouseWalkSpeed
  /** O bloco "Manter dentro da tela" está na regra? Nasce fora. */
  keepInside: boolean
  /** O x de cada um dos últimos quadros, do mais antigo ao de agora (`LIGHTHOUSE_WALK.trail`). */
  trail: number[]
  /**
   * O x de cada quadro ANTES do limite, alinhado ao `trail` (mesmo tamanho). Onde ele difere do
   * `trail`, o limite puxou o personagem de volta: é o que a beirada do Farol mostra (01/11/2026).
   * Ausente nos retratos anteriores e até o primeiro quadro.
   */
  reach?: number[]
  /** Quadros seguidos sem o x mudar. É a régua que para o "Rodar" quando nada mais acontece. */
  idle: number
  /**
   * Quadros SEGUIDOS em que o x subiu (`moves-each-frame` pede `LIGHTHOUSE_WALK.runSeen`). Zera num
   * quadro em que ele não sobe e no Recomeçar (o x volta para trás: a sequência acabou).
   */
  run: number
}

/**
 * A régua da `lighthouse-walk`, em unidades da tela do Farol.
 *
 * ⚠️ `screen` e `hero` espelham `FAROL_LAYOUT` (`@sistemazero/studio/arte`: palco de 480 e personagem
 * de 64), que o core não importa. O member-shell confere os dois números contra o layout.
 */
export const LIGHTHOUSE_WALK = {
  screen: 480,
  hero: 64,
  /**
   * Onde ele começa: o meio do personagem no meio da tela. Com velocidade 3 ele encosta na borda em
   * 70 quadros (2,3 s no Rodar) e sai inteiro em 91 (3 s).
   */
  start: 208,
  /**
   * O começo no FAROL (08/11/2026): onde o personagem começa no JOGO do Farol (`FAROL_LAYOUT.personagem.x`,
   * que o core não importa; o member-shell confere os dois). A experiência do andar mostra a tela do
   * jogo como ela é, e o personagem parte do mesmo lugar. A Nave segue no meio da tela (`start`).
   */
  startFarol: 21,
  /**
   * Quanto do personagem precisa passar da borda para "saiu da tela" valer: a METADE da caixa. ⚠️ O
   * desenho tem margem transparente (o corpo vai de 16 a 46 dos 64), e com 2 da caixa para fora nada
   * do desenho tinha saído.
   */
  outSeen: 32,
  /** As últimas posições guardadas (um segundo do Rodar), para o espaçamento contar a velocidade. */
  trail: 30,
  /** Quadros seguidos sem o x mudar até o Rodar parar sozinho (2 s a 30 por segundo). */
  idleStop: 60,
  /**
   * Quantos quadros SEGUIDOS com o x subindo `moves-each-frame` pede: com um só, a criança via um
   * passo e lia "anda a cada quadro".
   */
  runSeen: 2,
  /**
   * Quadros SEGUIDOS andando na velocidade de verdade para `walked-real-speed`: um segundo de
   * caminhada, o bastante para os passinhos virarem movimento aos olhos.
   */
  realWalk: 30,
  /** O teto do x e do quadro no retrato (o Rodar para muito antes). */
  max: 1_000_000,
} as const

/** Onde o personagem começa a andar: no Farol, o lugar do jogo; nos outros cenários, o meio da tela. */
export const lighthouseWalkOrigin = (start?: Pick<SceneStart, 'cenario'>): number =>
  start?.cenario === 'farol' ? LIGHTHOUSE_WALK.startFarol : LIGHTHOUSE_WALK.start

/** O maior x em que o personagem ainda cabe INTEIRO na tela: é onde o limite o prende. */
export const lighthouseWalkMaxX = (): number => LIGHTHOUSE_WALK.screen - LIGHTHOUSE_WALK.hero

/** O x a partir do qual METADE da caixa passou da borda: é a travessia que `left-the-screen` pede. */
export const lighthouseWalkOutSeenX = (): number =>
  LIGHTHOUSE_WALK.screen - LIGHTHOUSE_WALK.hero + LIGHTHOUSE_WALK.outSeen

/** Ele saiu INTEIRO da tela (a caixa toda passou da borda)? */
export const lighthouseWalkGone = (walk: SceneLighthouseWalk): boolean =>
  walk.x >= LIGHTHOUSE_WALK.screen

/** O salto. `atForce`/`atGravity` congelam as condições do voo em curso, para que mexer nos
 *  controles no meio do ar não reescreva a trajetória que já começou. */
export interface SceneFlight {
  gravity: boolean
  force: number
  y: number
  time: number | null
  atForce: number
  atGravity: boolean
  peak: number
  /**
   * A altura de onde o TRECHO atual do voo partiu (lote 5 do Raio-X, `gravity`). Zero num salto que
   * sai do chão. ⚠️⚠️ Ligar ou desligar a gravidade NO AR recomeça o trecho daqui, com a velocidade
   * que o Dino tinha: é o que faz a criança ver a subida frear e virar queda, em vez do teletransporte
   * de antes ("Dino de volta à posição inicial").
   */
  base: number
  /**
   * A marca do salto ANTERIOR que pousou, e o impulso dele (lote 5, `impulse`). Zero antes de haver
   * um. É a marca azul que FICA no palco enquanto a laranja mostra o salto de agora; antes o `jump`
   * zerava o `peak` e a comparação que a instrução pedia não existia na tela.
   */
  before: number
  beforeForce: number
}
/** Um aperto na cena `jump-sound`: se virou pulo e se tocou som. É a linha do tempo do palco. */
export interface SceneSoundBeat {
  pulo: boolean
  som: boolean
}
export interface SceneSound {
  onJump: boolean
  count: number
  jumps: number
  /**
   * ⚠️ Os últimos apertos, em ordem (lote 5 do Raio-X). "Som sem pulo" era só a diferença entre dois
   * números pequenos no pé de um palco de altura; a linha do tempo desenha cada aperto com ↑ e ♪ lado
   * a lado. Com CORTE no motor (`SOUND_BEATS_MAX`): lista que cresce sem teto derruba o retrato.
   */
  beats: SceneSoundBeat[]
}
/** Quantos apertos a linha do tempo da `jump-sound` guarda. */
export const SOUND_BEATS_MAX = 8
/** Os cactos que nascem, andam e somem. */
export interface SceneCrowd {
  timer: boolean
  interval: number
  cleanup: boolean
  remainder: number
  born: number
  removed: number
  cacti: SceneCactus[]
  elapsed: number
  /**
   * O último trecho SEM relógio da `spawn`, guardado quando a criança leva Criar cacto para o
   * relógio (lote 5 do Raio-X): quantos nasceram e em quanto tempo. Zero antes de haver um. Ligar o
   * relógio recomeça a pista, e sem isto o "60 em 2 s" sumia na hora de comparar com o "2 em 2 s".
   */
  untimedBorn: number
  untimedSeconds: number
  /** Quadros desde a última montagem do relógio de pedras. */
  fallFrames?: number
  /** Distância medida da primeira pedra em 60 quadros, com intervalo de 40. */
  fallBaseline?: number
  /** Distância medida da primeira pedra em 60 quadros, com intervalo de 20. */
  fallComparison?: number
}
/** A partida: telas, pontos e as ligações que a fazem começar e recomeçar. */
export interface SceneMatch {
  guarded: boolean
  /** Onde Somar ponto está na cena do placar. Opcional nos retratos anteriores. */
  scoreClock?: 'loose' | 'frame' | 'second'
  /** Quantos quadros pontuaram desde a última troca de lugar. Opcional nos retratos anteriores. */
  scoreFrameTicks?: number
  touch: boolean
  restartConnected: boolean
  screen: MatchScreen
  points: number
  /** Os esconderijos já abertos na busca da cena `found-counter`; ausente nos retratos antigos. */
  foundIds?: number[]
  gardenRound?: 1 | 2
  gardenChosen?: 0 | 1
  gardenFound?: number[]
  counterUpdate?: import('./garden').GardenUpdate
  clockRemainder: number
  scoreIdle: number
  /**
   * As últimas tentativas de começar na `controls`, a mais recente por último (lote 5 do Raio-X):
   * são os selos do palco ("✋ tocou: nada aconteceu", "⌨ Enter: começou"). Com corte no motor.
   */
  tries: SceneStartTry[]
  /**
   * O último placar VISTO em cada tela da `score`, na ordem Início, Jogando, Fim; −1 = a criança
   * ainda não passou por ela (lote 5 do Raio-X). É a fileira embaixo do palco ("Início 3 · Jogando 7
   * · Fim 7"), que deixa a comparação das três telas à vista sem depender de memória.
   */
  seen: number[]
  /**
   * Quantos cactos o último "Reiniciar o jogo" tirou da pista, na `restart` (lote 5); zera quando a
   * partida seguinte começa. É o que separa a pista limpa POR REINICIAR da pista vazia de quem só
   * apertou Recomeçar.
   */
  cleared: number
}
/** Uma tentativa de começar a partida: com qual entrada, e se a partida começou. */
export interface SceneStartTry {
  input: 'key' | 'tap'
  began: boolean
}
/** Quantas tentativas a `controls` guarda. */
export const START_TRIES_MAX = 3
export interface SceneContact {
  distance: number
  width: number
}
/** O endereço do sprite na tela, e de onde ele veio. O par anterior é o que permite comparar
 *  sem guardar de memória: a cena desenha o fantasma da posição de antes. */
export interface ScenePlace {
  /** O canto de CIMA, à esquerda, da caixa do sprite: o mesmo ponto que o Estúdio usa para desenhar. */
  x: number
  y: number
  fromX: number
  fromY: number
  /**
   * A TELA do endereço (lote 5): 480 × 270 de fábrica, a do Corre Dino. Um caso a troca com a ação
   * `stage` (o Desafio abre em 800 × 480, a tela do jogo da criança), e o endereço fica preso nela.
   */
  width: number
  height: number
}
/** A tela que a criança prepara: o tamanho e a moldura que mostra onde ela acaba. */
export interface SceneStageSize {
  width: number
  height: number
  border: boolean
  /** Os formatos que ela já experimentou, para a cena saber que houve comparação. */
  tried: number
}
/** O laço de desenho: repetir a cada quadro e limpar antes. */
export interface SceneRender {
  loop: boolean
  erase: boolean
  /** Quadros que o relógio andou desde a abertura. */
  frames: number
  /** Quantos desenhos estão na tela (o rastro de quem não limpa). É sempre `drawn.length`. */
  trail: number
  /**
   * ⭐⭐ O x do Dino NOS BASTIDORES (lote 5 do Raio-X, 16/09/2026): ele anda uma casa a cada quadro,
   * desenhado ou não, e volta ao começo depois da última (`DRAW_LOOP_LANE`). É o número que a faixa
   * mostra: com o desenho só no começo o x anda e a tela não, e o "congela" vira um contraste que se
   * VÊ, em vez de uma tela parada que podia ser defeito.
   */
  x: number
  /**
   * Os x em que o Dino está DESENHADO na tela agora, do mais antigo para o mais novo. Sem limpar, os
   * desenhos de antes ficam (o rastro); limpando, a lista zera antes de desenhar de novo.
   * ⚠️ Uma casa só aparece uma vez: quando o rastro dá a volta, o desenho novo cobre o velho, e a
   * lista para em `DRAW_LOOP_LANE.places` (a tela cheia).
   */
  drawn: number[]
  /**
   * A tela está VAZIA: o relógio andou com a limpeza ligada e ninguém desenhou de novo.
   *
   * ⚠️⚠️ É o que o palco e a faixa leem para não mostrar um Dino que não está lá. Sem este campo a
   * cena desenhava o Dino inteiro e dizia "a tela continua igual" justamente no estado que a
   * pergunta do modelo pergunta ("E se limpar sem desenhar?"). Quantos Dinos desenhar:
   * `drawLoopOnScreen` (readout). Volta a `false` no primeiro quadro que desenha.
   */
  empty: boolean
}
/** A descrição do jogo e o que o leitor de tela leu em voz alta na última vez. */
export interface SceneDescription {
  text: string
  /** O que foi lido. Vazio antes do primeiro "ouvir". */
  heard: string
  /** Ela ouviu a tela SEM descrição, que é a descoberta que abre a cena. */
  heardEmpty: boolean
  /**
   * A última escuta COM frase (lote 5 do Raio-X). O painel do leitor mostra as duas escutas uma
   * embaixo da outra ("Imagem." e a frase dela), e sem este campo voltar a ouvir a tela vazia
   * apagava a frase do painel: o contraste que a cena existe para mostrar sumia.
   */
  said: string
  /**
   * Quantas vezes ela apertou "Ouvir a tela". ⚠️ É o gatilho da VOZ no palco: ouvir a mesma frase
   * duas vezes não muda `heard`, e a segunda escuta precisa falar também.
   */
  listens: number
}
/**
 * A pista do `draw-loop`, em unidades da tela do jogo (480 de largura, a do Corre Dino). O Dino anda
 * `step` a cada quadro, a partir de `start`, e depois de `places` casas volta ao começo.
 * ⚠️ `x` é o canto de cima da caixa do sprite (64), como no Estúdio e na `coordinates`: a última casa
 * (406) termina em 470, dentro da tela.
 */
export const DRAW_LOOP_LANE = { start: 10, step: 44, places: 10 } as const
/**
 * Os dois quadros do desenho: qual está na tela, a troca automática e o fantasma.
 *
 * ⚠️ Um grupo para DUAS cenas (`frames` e `onion-skin`), como `crowd` serve o nascimento e a
 * limpeza: elas são a mesma bancada de animação vista de dois ângulos, e separá-las faria a
 * criança trocar de mundo entre uma seção e a seguinte da mesma aula.
 */
export interface SceneAnimation {
  /** 1 ou 2. São dois desenhos INTEIROS, não um desenho com partes. */
  frame: number
  /** O quadro 2 é uma cópia do 1. Opcional nos retratos antigos. */
  sameFrames?: boolean
  playing: boolean
  /** Trocas por segundo. */
  rate: number
  /** Quantas trocas o relógio já fez. */
  swaps: number
  elapsed: number
  /** O fantasma do quadro anterior, por baixo. Guia de desenho: não entra na animação. */
  onion: boolean
  /**
   * O quanto o fogo do quadro 2 CRESCE em relação ao do quadro 1 (`onionFireLength`, 4 por
   * quadradinho). ⚠️ Até o lote 5 do Raio-X era o quanto o desenho inteiro ANDAVA: o nome ficou.
   */
  shift: number
}
/** O espelho: se está ligado, o que já foi pintado e com que eixo. */
export interface SceneMirror {
  on: boolean
  /**
   * ⭐ Lote 5 do Raio-X: QUAL espelho do Pinta está ligado (`x` lado a lado, `y` de cima e de
   * baixo, `xy` os dois: no Pinta são duas chaves independentes), sempre no meio da grade 16 × 16.
   * Com `on` desligado, guarda o último escolhido (`mirrorAxes` responde o que está ligado).
   */
  axis: MirrorAxis
  /** As marcas no papel, na ordem em que apareceram (`MARCA_DO_PAPEL`, em `atelie.ts`). */
  marks: string[]
  /** Balde de tinta na asa esquerda. Opcional nos retratos gravados antes desta ação existir. */
  filled?: boolean
  /**
   * Os GESTOS de pintar desde o papel em branco, e as cópias que os espelhos fizeram (consertos do
   * review da onda B do lote 5). ⚠️ As marcas não contam gesto: pintar a asa de novo não é marca
   * nova, e a faixa ficava em "você pintou 3" depois do quarto toque.
   */
  strokes: number
  copies: number
}
/** A lupa sobre as duas pedras: qual delas e de quão perto. */
export interface ScenePixels {
  kind: 'pixel' | 'vector'
  zoom: number
}
/** A folha de desenhos e o tamanho que o recorte tem dentro do jogo. */
export interface SceneSheet {
  /** Onde o recorte está: 1 a 4 com a largura 16, 1 a 2 com 32 e 1 com 64 (`sheetCropCell`). */
  cell: number
  /** O tamanho do sprite no jogo, em pixels. A folha NÃO muda com ele. */
  size: number
  /** As células que ela já recortou. */
  cuts: number[]
  /**
   * ⭐ Lote 5 do Raio-X: a LARGURA do recorte na folha de 64 × 32 da nave (16, 32 ou 64; a altura
   * fica 32). Nasce em 64.
   */
  width: number
  /**
   * O jogo já mostra algum recorte? (consertos do review da onda B do lote 5, A4). ⚠️⚠️ A cena ABRE
   * com o jogo VAZIO: aberta com a folha inteira, a demonstração da Aula 6 desenhava as duas naves
   * espremidas embaixo da previsão "se o jogo mostrar a folha inteira, o que aparece?", e a parte 1
   * não mudava um pixel. Escolher uma largura ou um quadro carrega. ⚠️ O padrão da HIDRATAÇÃO é
   * `true`: o retrato de antes mostrava o recorte, e reabrir não pode esvaziar o jogo de ninguém.
   */
  loaded: boolean
}
/** O placar e as vidas: duas contagens que mudam por motivos diferentes. */
export interface SceneLifeline {
  lives: number
  points: number
  /** O fio que faz a batida custar uma vida. */
  onHit: boolean
  /** O fio que soma ponto enquanto a nave está viva. */
  scoring: boolean
  hits: number
  /** O resto do segundo, para o ponto não depender do tamanho do passo do relógio. */
  remainder: number
  /** Os tiros que acertaram (lote 5 do Raio-X): no Desafio o ponto vem do ACERTO, não do tempo. */
  shots: number
  /** O último acontecimento, para o palco desenhar a causa dele (o tiro ou a batida). */
  last: 'nada' | 'tiro' | 'batida'
}
/* ── Os grupos do núcleo do Iniciante 2D (15/09/2026) ────────────────────────────────────── */
/** A velocidade: quanto o sprite anda em cada quadro, e onde ele está agora. */
export interface SceneDrive {
  vx: number
  vy: number
  x: number
  y: number
  /** Onde ele estava antes do último passo do relógio — é o fantasma que mostra o quanto andou. */
  fromX: number
  fromY: number
  /**
   * Onde o personagem estava quando a velocidade ATUAL foi escolhida (lote 1 do Raio-X, consertos).
   *
   * ⚠️⚠️ As metas de sentido (`moves`, `left`, `down`, `up`) medem o caminho desde AQUI, e não o
   * de uma fatia do relógio. Medindo por fatia, velocidade ±1 anda 0,5 px a cada 0,05 s do ▶ e
   * nenhuma meta caía: a nave cruzava 20 px da tela e a cena dizia que nada tinha acontecido. É
   * também daqui que a frase narra "foi de A para B", para ela contar o movimento que a criança
   * VIU inteiro, e não os dois últimos pixels de uma demonstração tocada em fatias.
   */
  anchorX: number
  anchorY: number
  ticks: number
  /**
   * Os pontinhos do rastro (lote 5 do Raio-X): onde o personagem esteve em cada quadro desde que a
   * velocidade ATUAL foi escolhida, a âncora primeiro. Até 6. São o "passos iguais" que a cena mostra.
   */
  trailX: number[]
  trailY: number[]
  /** O rastro da velocidade ANTERIOR, em cinza: é o que deixa comparar −5 com −6 lado a lado. */
  prevX: number[]
  prevY: number[]
  /** Quantos quadros andaram desde a âncora: a frase conta "4 quadros: o x foi de 400 para 380". */
  steps: number
}
/** O gesto que dispara uma vez contra o que vale enquanto durar. Duas raquetes, um só relógio. */
export interface SceneInput {
  holding: boolean
  presses: number
  /** A raquete ligada ao acontecimento "apertou". */
  pressX: number
  /** A raquete ligada à pergunta "está apertada?". */
  holdX: number
  ticks: number
  /**
   * ⭐ Onde cada raquete estava quando a tecla AFUNDOU (lote 5 do Raio-X): os fantasmas do palco. A
   * cena tinha dois botões, "Apertar uma vez" e "Segurar a tecla", e a criança saía achando que eram
   * duas teclas; hoje a MESMA tecla move as duas, e o fantasma é o ponto de partida do mesmo gesto.
   */
  pressFrom: number
  holdFrom: number
  /** Quantos passos cada raquete deu desde que a tecla afundou. É o que as metas comparam. */
  pressSteps: number
  holdSteps: number
}
/** A caixa que guarda um número. Guardar, mudar e mostrar são três coisas diferentes. */
export interface SceneBox {
  value: number
  shown: boolean
  changes: number
  /**
   * A caixa já foi CRIADA (lote 5 do Raio-X): "Criar variável pontos = 0" é o primeiro bloco do
   * jogo. É o que deixa guardar ZERO ser uma descoberta na criação, e o deslizante no batente (que
   * reenvia o mesmo número) não ser.
   */
  created: boolean
}
/** O laço sobre o grupo: quem já foi olhado e quem acabou escolhido. */
export interface SceneHunt {
  /** As distâncias dos três invasores, na ordem do grupo. */
  distances: number[]
  looked: number[]
  chosen: number
  /** O fio do laço que escolhe o mais perto sozinho. */
  auto: boolean
  ticks: number
  /**
   * A escolha foi feita SEM medir os três (lote 5 do Raio-X). É aceita, mas o palco a marca em âmbar:
   * antes a legenda elogiava o atalho que a cena existe para desaconselhar.
   */
  blind: boolean
  /**
   * Há quantos quadros o laço está LIGADO (consertos do review da onda B do lote 5). "A escolha mudou
   * sozinha" só conta depois de `HUNT_LOOP_SEEN_TICKS`: logo depois de ligar ela lia como o laço
   * trocando a escolha certa da criança.
   */
  loopTicks: number
  /**
   * O número que cada régua mostrou quando a criança MEDIU (0: ainda não medido), na ordem do grupo.
   * ⚠️⚠️ Medir é uma FOTO: sem o laço os cactos andam e a régua fica com o número de quando mediu
   * ("medido antes"); com o laço as três são medidas de novo em todo quadro. Antes as réguas seguiam os
   * cactos sozinhas, e o que o laço faz já acontecia sem ele.
   */
  measured: number[]
}
/** Um cacto que nasceu da ficha: onde está, e o que ele COPIOU da ficha ao nascer. */
export interface SceneTypedCactus {
  id: number
  x: number
  speed: number
  life: number
  /** A ordem do nascimento, comparada com a da última mudança da ficha (`editSeq`). */
  seq: number
}
/** A ficha do tipo de inimigo, e quantos nasceram dela. */
export interface SceneBlueprint {
  speed: number
  life: number
  born: number
  edits: number
  /**
   * ⭐⭐ Os cactos ANDAM (lote 5 do Raio-X): cada um com a posição e a cópia da ficha de quando nasceu.
   * Com o cacto parado e o número escrito embaixo, "a velocidade" era só um número, e o relógio só
   * trocava a legenda.
   */
  cacti: SceneTypedCactus[]
  /** "Copiar a ficha ao nascer": ligado, cada cacto anda com a CÓPIA dele, e não com a ficha. */
  copy: boolean
  ticks: number
  /** A contagem dos gestos na ficha (nascer e mudar), para saber quem nasceu depois de qual mudança. */
  seq: number
  editSeq: number
  /** Houve mudança na ficha que ainda não passou por um quadro do relógio. */
  pending: boolean
}
/** O mundo maior que a tela, e a janela que anda sobre ele. */
export interface SceneView {
  heroX: number
  follow: boolean
  /** Já saiu da tela alguma vez sem a câmera? É a dor que a cena existe para provocar. */
  wasLost: boolean
}
/** O contato: a pergunta contínua contra o acontecimento da batida. */
export interface SceneHit {
  distance: number
  /** Quanto de vida já se foi. */
  damage: number
  /** Estava encostado no passo anterior? É o que separa "encostando" de "acabou de encostar". */
  touching: boolean
  /**
   * Já houve um passo do relógio com os dois LONGE, depois da primeira batida?
   *
   * ⚠️ É o que separa "afastar e voltar" de "ficar encostado": só liga num quadro com os dois LONGE
   * depois de `once`, e sem ele a encostada seguinte fechava `apart` sem o cacto ter se afastado.
   */
  away: boolean
  /**
   * ⭐⭐ As DUAS regras ao mesmo tempo (lote 5 do Raio-X): os corações que restam na pista de cima
   * ("o Dino está encostando?") e na de baixo ("Quando o Dino começar a encostar"). Antes a criança
   * trocava a pergunta numa Escolha, a vida zerava, e o "3 perdidas" sumia no instante de comparar.
   */
  top: number
  bottom: number
  /** Há quantos quadros a encostada atual dura, e quanto cada pista perdeu NELA. */
  frames: number
  topTouch: number
  bottomTouch: number
  /** Quantas vezes o cacto começou a encostar. */
  touches: number
}
/** A arma e a recarga entre dois tiros. */
export interface SceneWeapon {
  /** Segundos de recarga. Zero é "sem recarga". */
  seconds: number
  /** Quanto falta para poder atirar de novo. */
  ready: number
  shots: number
  /** Tiros que a criança pediu enquanto a arma recarregava. */
  refused: number
  /**
   * ⭐⭐ Os tiros VOAM (lote 5 do Raio-X): o relógio da cena em segundos e o quanto cada tiro já andou
   * desde a boca da arma. Sem recarga eles saem colados; com recarga aparece o vão. Antes eram
   * bolinhas paradas igualmente espaçadas, e "juntos" e "espaçados" davam o MESMO desenho.
   */
  time: number
  bullets: number[]
  /** Quando saíram os últimos três tiros: "saíram colados" é três tiros dentro de 1 s. */
  shotTimes: number[]
  /** Quando o último aperto NÃO virou tiro (−1: nunca). O "✕ não saiu" some meio segundo depois. */
  refusedAt: number
}
/** A mira: onde está o alvo e para onde o tiro foi. */
export interface SceneSight {
  targetX: number
  targetY: number
  chasing: boolean
  /** O último tiro, guardado para a comparação: onde ele ACABOU (no alvo, ou onde saiu da tela). */
  shotX: number
  shotY: number
  /**
   * ⭐⭐ O tiro que VOA (lote 5 do Raio-X). Ele sai do Dino com o gesto "Atirar" e anda um trecho por
   * quadro: reto para a direita com a mira desligada, pela seta com ela ligada. Antes o relógio punha
   * uma bolinha JÁ em cima do alvo, e "foi na direção da seta" nunca era visto como caminho.
   */
  flying: boolean
  bulletX: number
  bulletY: number
  bulletVX: number
  bulletVY: number
  /** A mira estava ligada quando o tiro SAIU (mexer na chave com ele no ar não o desvia). */
  aimed: boolean
  result: 'nada' | 'acertou' | 'errou'
}
/** Onde o Dino parou numa andada de 1 segundo, de cada tipo: os fantasmas da comparação. */
export interface SceneStrideGhost {
  kind: 'reto' | 'diagonal' | 'corrigida'
  x: number
  y: number
}
/** As setas do teclado e a correção que iguala a diagonal. */
export interface SceneWalkPad {
  dx: number
  dy: number
  even: boolean
  /** O quanto o personagem andou de verdade no último passo. */
  distance: number
  /** A maior distância já andada num passo — é ela que denuncia a diagonal. */
  best: number
  /**
   * ⭐⭐ O Dino e o rastro (lote 5 do Raio-X): onde ele parou na última andada de 1 segundo, a partir
   * do começo (0, 0), e o último lugar de cada tipo de andada. Antes não havia personagem nem
   * caminho: a descoberta era um número com centésimos numa barra.
   */
  x: number
  y: number
  last: 'nada' | 'reto' | 'diagonal' | 'corrigida'
  ghosts: SceneStrideGhost[]
  strides: number
}
/** O mapa escrito em texto: seis linhas de dez casas. */
export interface SceneGrid {
  rows: string[]
  /** Casas que a criança trocou. */
  edits: number
  /**
   * ⚠️⚠️ Em que LINHAS cada peça (`#` ou `o`) já foi escrita, como `"#3"` (lote 5 do Raio-X). "A mesma
   * letra vira a mesma peça" caía apagando duas casas (escrever "." duas vezes), e escrevendo "ooo"
   * numa linha só ela caía junto com a meta das moedas. Hoje pede a mesma PEÇA em duas linhas.
   * ⚠️⚠️ Consertos do review da onda B do lote 5: a marca é da CASA (`"#3:4"`, `tilemapMark`) e sai
   * quando a casa recebe outra letra; só contam as marcas VIVAS (`tilemapMarkedRows`). No máximo uma
   * por casa (60).
   */
  marks: string[]
  /** A casa que acabou de ser escrita (−1: nenhuma). O palco a acende no texto E no desenho. */
  lastRow: number
  lastCol: number
}

/* ── Os grupos do motor, do 3D e do ateliê (15/09/2026) ──────────────────────────────────── */
/** O nascedouro: quantos existem, quantos foram CRIADOS e se o corpo é reaproveitado. */
export interface SceneNursery {
  alive: number
  /** O contador que só sobe — é ele que denuncia o vazamento. */
  created: number
  recycling: boolean
  /** Quadros desde a última troca da reciclagem: "parou de crescer" conta a partir dela. */
  ticks: number
  /**
   * ⭐ O NÚMERO pintado no cacto que está na tela, 0 antes do primeiro (lote 5 do Raio-X). Sem
   * reciclagem cada um que entra é o seguinte (`created`); reciclando, o mesmo número volta.
   */
  onScreen: number
  /** Quantos quadros o cacto da tela já andou na travessia, de 0 a `POOL_CROSSING − 1`. */
  progress: number
  /**
   * O que aconteceu na ÚLTIMA saída da tela: `novo` (foi para a pilha e entrou outro) ou `voltou`
   * (o mesmo saiu e entrou de novo). É o arco do palco e a frase da situação.
   */
  last: 'nada' | 'novo' | 'voltou'
}
/** O cérebro de cada personagem: em que estado ele está agora. */
export type BrainState = 'parado' | 'mirar' | 'atirar' | 'recarregar'
export interface SceneBrains {
  states: BrainState[]
  ticks: number
  /**
   * O estado MORA no jogo, um só para as três torres (lote 5 do Raio-X)? É a crença errada que a
   * cena deixa testar: com `true`, mandar uma torre atirar muda as três.
   */
  shared: boolean
}
/** Duas máquinas com o mesmo jogo: uma rápida e uma devagar. */
export interface SceneMachines {
  /** O que o jogo conta para medir o tempo. */
  mode: 'frames' | 'seconds'
  fastX: number
  slowX: number
  elapsed: number
  /**
   * Os quadros que cada computador já DESENHOU nesta corrida (lote 5 do Raio-X): as pegadas da pista.
   * O rápido desenha um por quadro da cena; o devagar, um a cada dois.
   */
  fastFrames: number
  slowFrames: number
}
/**
 * A travessia do cacto da `pool`, em quadros (lote 5 do Raio-X): a 10 por segundo, um cacto por
 * segundo. ⚠️ Mexeu aqui, mexa no palco (`scene-motor-stages`), que desenha a posição por ela.
 */
export const POOL_CROSSING = 10
/**
 * A corrida da `delta-time` (lote 5 do Raio-X): onde fica a chegada e quanto o Dino anda por quadro
 * desenhado. Andando "a cada quadro" o passo é o mesmo nos dois computadores (o rápido chega em 3 s e o
 * devagar fica na metade); "a cada segundo" o devagar dá o DOBRO do passo, e os dois chegam juntos.
 */
export const DELTA_RACE = { chegada: 120, passo: 4 } as const
/**
 * Quantos pontos tem o modelo low poly da `mesh` (lote 5 do Raio-X): o cristal de seis lados com uma
 * ponta em cima e outra embaixo. A faixa escreve o número; ⚠️ o palco (`scene-3d-stages`) desenha
 * EXATAMENTE estes, e o teste do member-shell confere.
 */
export const MESH_POINTS = 8
/** A colisão escrita à mão: dois centros e dois raios. */
export interface SceneCircles {
  distance: number
  a: number
  b: number
  /** Já encostaram alguma vez? */
  touched: boolean
}
/** O lugar no espaço. ⚠️ Aqui o y cresce para CIMA. */
export interface SceneSpace {
  x: number
  y: number
  z: number
  /** Os eixos que a criança já mexeu sozinhos, para a cena saber o que ela comparou. */
  moved: string[]
}
/** De onde a câmera olha, e quantas faces isso deixa ver. */
export interface SceneOrbit {
  yaw: number
  pitch: number
  /** Menor número de faces já visto de uma vez. */
  fewest: number
  /** Voltou à vista inicial depois de girar? */
  returned: boolean
}
/** O modelo: os pontos ligados por baixo da pele. */
export interface SceneModelView {
  yaw: number
  /** "Ver os pontos" em três degraus (lote 5 do Raio-X): só a pele, a pele transparente, só a malha. */
  see: MeshLevel
  /** Já passou pelo degrau do meio: é o que faz "a pele por cima dos mesmos pontos" ser vista. */
  sawHalf: boolean
}
/** A mira que sai da câmera e para na primeira coisa. */
export interface SceneRay {
  x: number
  y: number
  /** Qual caixa a reta acertou: 0 = nenhuma. */
  hit: number
  /** As caixas já acertadas, para a cena saber que ela mirou em mais de uma. */
  hits: number[]
}
/** O miolo e o contorno da mesma forma. */
export interface SceneInk {
  fill: boolean
  stroke: boolean
  /** Os arranjos que ela já viu: `fill`, `stroke`, `both`, `none`. */
  seen: string[]
}
/** A luz e a sombra que dão volume ao desenho chapado. */
export interface SceneLight {
  side: 'left' | 'right'
  shade: boolean
  /** Os lados de onde a luz já veio com a sombra pintada. */
  sides: string[]
}

export interface SceneSpeed {
  limited: boolean
  base: number
  ticks: number
  samples: { x: number; velocity: number; positions: number[]; velocities: number[] }
  /**
   * Quantas vezes cada lugar saiu no sorteio da `random`: sete lugares no caso base e 61 no
   * caso da pedra. É a marquinha "2×" da régua quando há repetição.
   */
  spots: number[]
  /** Posição vertical da pedra do preset acima da tela; ausente nas sessões antigas. */
  fallingY?: number
}

/**
 * O relógio de quadro fixo (lote 4 do Raio-X): o tempo que já passou e ainda não fechou um quadro.
 *
 * ⚠️⚠️ É o que faz o ▶ em fatias de ~0,04 s, o "Um passo" e o roteiro de 1 s darem o MESMO mundo
 * para o mesmo tempo: a sobra de uma fatia entra na seguinte, em vez de cada `advance` valer um
 * quadro inteiro. O ritmo de cada cena mora em `SCENE_FRAME_RATE` (`actions.ts`). Zerada onde o
 * gesto é esquecido (`esquecerOGesto`: o caso não deixa meio quadro adiantado para a criança) e, nas
 * cenas de quadro longo, a cada gesto (`stepScene`).
 */
export interface SceneClock {
  /**
   * ⚠️⚠️ Em FRAÇÃO DE QUADRO, de 0 a 1, e nunca em segundos (review do lote 4): em segundos ela
   * dependia do ritmo de quando foi gravada, e subir o ritmo de uma cena soltaria vários quadros de
   * uma vez numa sessão salva. É também a largura da barra do quadro em andamento no player.
   */
  carry: number
}

/** O disparo guarda o x lido no instante em que nasceu; mover a nave não o altera. */
export interface SceneFixedShot {
  id: number
  x: number
  y: number
  heroX: number
  source: 'fixed' | 'read'
}

export interface SceneFixedRead {
  nextId: number
  heroX: number
  source: 'fixed' | 'read'
  boxMarks: boolean
  shots: SceneFixedShot[]
  /** Marcas de nascimento persistem mesmo depois que o tiro sai da tela. */
  marks: SceneFixedShot[]
}

const FIXED_READ_PADRAO: SceneFixedRead = {
  nextId: 1,
  heroX: 400,
  source: 'fixed',
  boxMarks: false,
  shots: [],
  marks: [],
}

function isSceneFixedRead(value: unknown): value is SceneFixedRead {
  if (!isRecord(value)) return false
  if (
    !Number.isInteger(value.nextId) ||
    (value.nextId as number) < 1 ||
    (value.nextId as number) > 1e7
  )
    return false
  if (
    !Number.isInteger(value.heroX) ||
    (value.heroX as number) < 0 ||
    (value.heroX as number) > 800
  )
    return false
  if (value.source !== 'fixed' && value.source !== 'read') return false
  if (typeof value.boxMarks !== 'boolean') return false
  const isShot = (shot: unknown) =>
    isRecord(shot) &&
    Number.isInteger(shot.id) &&
    (shot.id as number) >= 1 &&
    (shot.id as number) < (value.nextId as number) &&
    typeof shot.x === 'number' &&
    Number.isFinite(shot.x) &&
    shot.x >= 0 &&
    shot.x <= 800 &&
    typeof shot.y === 'number' &&
    Number.isFinite(shot.y) &&
    shot.y >= -50 &&
    shot.y <= 480 &&
    typeof shot.heroX === 'number' &&
    Number.isInteger(shot.heroX) &&
    shot.heroX >= 0 &&
    shot.heroX <= 800 &&
    (shot.source === 'fixed' || shot.source === 'read')
  return (
    Array.isArray(value.shots) &&
    value.shots.length <= 12 &&
    value.shots.every(isShot) &&
    Array.isArray(value.marks) &&
    value.marks.length <= 12 &&
    value.marks.every(isShot)
  )
}

export interface SceneCollisionPair {
  shotTarget: 'group' | 'alias'
  rockTarget: 'group' | 'alias'
  frames: number
  collided: boolean
  pairedAliases: boolean
  /** Os três objetos mantêm o mesmo id; os dois de fora continuam a trajetória após a batida. */
  shots: number[]
  rocks: number[]
}

const COLLISION_PAIR_PADRAO: SceneCollisionPair = {
  shotTarget: 'group',
  rockTarget: 'group',
  frames: 0,
  collided: false,
  pairedAliases: false,
  shots: [0, 1, 2],
  rocks: [0, 1, 2],
}

function isSceneCollisionPair(value: unknown): value is SceneCollisionPair {
  if (!isRecord(value)) return false
  if (value.shotTarget !== 'group' && value.shotTarget !== 'alias') return false
  if (value.rockTarget !== 'group' && value.rockTarget !== 'alias') return false
  if (
    !Number.isInteger(value.frames) ||
    (value.frames as number) < 0 ||
    (value.frames as number) > 1e7
  )
    return false
  if (typeof value.collided !== 'boolean') return false
  if (typeof value.pairedAliases !== 'boolean') return false
  const ids = (items: unknown) =>
    Array.isArray(items) &&
    items.length <= 3 &&
    items.every(
      (id, index) =>
        Number.isInteger(id) && id >= 0 && id <= 2 && (index === 0 || id > items[index - 1]),
    )
  return ids(value.shots) && ids(value.rocks)
}

export interface SceneInvincibility {
  protection: 0 | 15 | 45 | 90
  frames: number
  hearts: number
  remaining: number
  /** Cada pedra desaparece no quadro agendado, mesmo quando não causa dano. */
  struck: number[]
  damaged: number[]
}

const INVINCIBILITY_PADRAO: SceneInvincibility = {
  protection: 0,
  frames: 0,
  hearts: 3,
  remaining: 0,
  struck: [],
  damaged: [],
}

function isSceneInvincibility(value: unknown): value is SceneInvincibility {
  if (!isRecord(value)) return false
  if (![0, 15, 45, 90].includes(value.protection as number)) return false
  if (
    !Number.isInteger(value.frames) ||
    (value.frames as number) < 0 ||
    (value.frames as number) > 1e7
  )
    return false
  if (
    !Number.isInteger(value.hearts) ||
    (value.hearts as number) < 0 ||
    (value.hearts as number) > 3
  )
    return false
  if (
    !Number.isInteger(value.remaining) ||
    (value.remaining as number) < 0 ||
    (value.remaining as number) > 90
  )
    return false
  const hits = (items: unknown) =>
    Array.isArray(items) &&
    items.length <= 3 &&
    items.every(
      (frame, index) => [1, 10, 30].includes(frame) && (index === 0 || frame > items[index - 1]),
    )
  return hits(value.struck) && hits(value.damaged)
}

export interface SceneNumberLine {
  value: number
  operator: '>' | '=' | '<'
  presses: number
  equalPresses: number
  sawFalseEqual: boolean
}

export function numberLineAnswer(line: SceneNumberLine): boolean {
  return line.operator === '>'
    ? line.value > -9
    : line.operator === '<'
      ? line.value < -9
      : line.value === -9
}

const NUMBER_LINE_PADRAO: SceneNumberLine = {
  value: -5,
  operator: '=',
  presses: 0,
  equalPresses: 0,
  sawFalseEqual: false,
}

function isSceneNumberLine(value: unknown): value is SceneNumberLine {
  return (
    isRecord(value) &&
    Number.isInteger(value.value) &&
    (value.value as number) >= -12 &&
    (value.value as number) <= 0 &&
    (value.operator === '>' || value.operator === '=' || value.operator === '<') &&
    Number.isInteger(value.presses) &&
    (value.presses as number) >= 0 &&
    (value.presses as number) <= 1e7 &&
    Number.isInteger(value.equalPresses) &&
    (value.equalPresses as number) >= 0 &&
    (value.equalPresses as number) <= (value.presses as number) &&
    typeof value.sawFalseEqual === 'boolean'
  )
}

export interface SceneUniqueNames {
  topPresent: boolean
  bottomName: '' | 'nave' | 'folha-nave' | 'nave2'
  previewX: number
  frames: number
}

const UNIQUE_NAMES_PADRAO: SceneUniqueNames = {
  topPresent: true,
  bottomName: '',
  previewX: 120,
  frames: 0,
}

export function uniqueNamesWarning(state: SceneUniqueNames): 'missing' | 'clash' | null {
  if (!state.topPresent) return 'missing'
  if (state.bottomName === 'nave') return 'clash'
  return null
}

export const UNIQUE_NAME_WARNINGS = {
  missing: 'O nome “nave” ainda não foi criado neste jogo',
  clash: 'O nome “nave” já foi criado neste trecho; escolha um nome diferente',
} as const

function isSceneUniqueNames(value: unknown): value is SceneUniqueNames {
  return (
    isRecord(value) &&
    typeof value.topPresent === 'boolean' &&
    ['', 'nave', 'folha-nave', 'nave2'].includes(value.bottomName as string) &&
    Number.isInteger(value.previewX) &&
    (value.previewX as number) >= 120 &&
    (value.previewX as number) <= 320 &&
    Number.isInteger(value.frames) &&
    (value.frames as number) >= 0 &&
    (value.frames as number) <= 1e7
  )
}

export interface SceneMotionAmount {
  crater: number
  body: number
  playing: boolean
  frames: number
  previewFrame: 0 | 1
  viewedFrames: number
}

const MOTION_AMOUNT_PADRAO: SceneMotionAmount = {
  crater: 0,
  body: 0,
  playing: true,
  frames: 0,
  previewFrame: 0,
  viewedFrames: 0,
}

function isSceneMotionAmount(value: unknown): value is SceneMotionAmount {
  return (
    isRecord(value) &&
    Number.isInteger(value.crater) &&
    (value.crater as number) >= 0 &&
    (value.crater as number) <= 12 &&
    Number.isInteger(value.body) &&
    (value.body as number) >= 0 &&
    (value.body as number) <= 12 &&
    typeof value.playing === 'boolean' &&
    Number.isInteger(value.frames) &&
    (value.frames as number) >= 0 &&
    (value.frames as number) <= 1e7 &&
    (value.previewFrame === 0 || value.previewFrame === 1) &&
    Number.isInteger(value.viewedFrames) &&
    (value.viewedFrames as number) >= 0 &&
    (value.viewedFrames as number) <= 1e7
  )
}

/**
 * A meta do jogo (`score-goal`, Nave contra Asteroides, Dia 5, 02/11/2026): o placar que sobe a cada
 * acerto, a placa da meta (uma CONSTANTE: 26, a mesma do jogo) e o sinal da vitória (`>` ou `>=`).
 * A partida da experiência começa perto do fim (`SCORE_GOAL.start`) para a vitória caber em poucos
 * acertos. `won` é sempre o sinal aplicado ao placar: depois da vitória, acertar não soma mais.
 */
export interface SceneScoreGoal {
  points: number
  op: ScoreGoalOp
  goal: number
  /** Acertos desta partida (zera em Jogar de novo e ao trocar o sinal). */
  hits: number
  won: boolean
}
export const SCORE_GOAL = { goal: 26, start: 23, max: 999 } as const
const SCORE_GOAL_PADRAO: SceneScoreGoal = {
  points: SCORE_GOAL.start,
  op: '>',
  goal: SCORE_GOAL.goal,
  hits: 0,
  won: false,
}
/** A vitória da `score-goal`: o placar comparado à placa com o sinal escolhido. */
export function scoreGoalReached(points: number, op: ScoreGoalOp, goal: number): boolean {
  return op === '>' ? points > goal : points >= goal
}
function isSceneScoreGoal(value: unknown): value is SceneScoreGoal {
  if (!isRecord(value)) return false
  const inteiro = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
  return (
    inteiro(value.points, SCORE_GOAL.max) &&
    inteiro(value.hits, SCORE_GOAL.max) &&
    (value.goal === SCORE_GOAL.goal || value.goal === 20) &&
    SCORE_GOAL_OPS.some((op) => op === value.op) &&
    typeof value.won === 'boolean' &&
    value.won ===
      scoreGoalReached(value.points as number, value.op as ScoreGoalOp, value.goal as number)
  )
}

/**
 * O escudo temporário (`timed-shield`, Poder "Escudo temporário" do Construtor, 28/11/2026): o tempo
 * é DISCRETO, em segundos inteiros (0 a `TIMED_SHIELD.lastSecond`). A cada segundo o Escudo desce 1
 * (se é maior que 0) e, DEPOIS, a pedra daquele segundo (`TIMED_SHIELD.rocks`) bate: com o Escudo
 * maior que 0 ela só sai; com 0, tira uma vida. Pegar o item volta o Escudo a 5.
 *
 * As batidas são derivadas do segundo (as pedras dos segundos já passados bateram: a partida para
 * com 0 vidas, então nenhuma pedra fica para trás); `damaged` guarda as que tiraram vida, e as vidas
 * são sempre `lives − damaged.length`.
 */
export interface SceneTimedShield {
  second: number
  lives: number
  shield: number
  /** O Escudo ANTES da última pegada desta partida; `null` se a nave ainda não pegou o item nela. */
  shieldBefore: number | null
  /** Os segundos em que a pedra tirou vida. */
  damaged: number[]
  /** O último gesto desta partida: o que a tela e o Zappy comentam (`null` na partida que abriu). */
  last: 'pick' | 'tick' | null
}
const TIMED_SHIELD_PADRAO: SceneTimedShield = {
  second: 0,
  lives: TIMED_SHIELD.lives,
  shield: 0,
  shieldBefore: null,
  damaged: [],
  last: null,
}
/** A pedra deste segundo (se houver uma): ela bate quando o tempo chega nele. */
export function timedShieldRock(second: number): boolean {
  return (TIMED_SHIELD.rocks as readonly number[]).includes(second)
}
/** As pedras que já bateram até este segundo, na ordem. */
export function timedShieldStruck(second: number): number[] {
  return TIMED_SHIELD.rocks.filter((rock) => rock <= second)
}
/** A próxima pedra depois deste segundo, ou `null` quando não vem mais nenhuma. */
export function timedShieldNextRock(second: number): number | null {
  return TIMED_SHIELD.rocks.find((rock) => rock > second) ?? null
}
/** A partida acabou: sem vidas, ou no último segundo. Nada mais avança (nem o item é pego). */
export function timedShieldOver(t: Pick<SceneTimedShield, 'second' | 'lives'>): boolean {
  return t.lives === 0 || t.second >= TIMED_SHIELD.lastSecond
}
function isSceneTimedShield(value: unknown): value is SceneTimedShield {
  if (!isRecord(value)) return false
  const inteiro = (v: unknown, max: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
  const { second, lives, shield, shieldBefore, damaged, last } = value
  if (!inteiro(second, TIMED_SHIELD.lastSecond) || !inteiro(shield, TIMED_SHIELD.shield))
    return false
  if (shieldBefore !== null && !inteiro(shieldBefore, TIMED_SHIELD.shield)) return false
  // Sem pegar o item, o Escudo nunca saiu do 0.
  if (shieldBefore === null && shield !== 0) return false
  if (last !== null && last !== 'pick' && last !== 'tick') return false
  // A pegada é o último gesto só com o Escudo cheio; sem gesto, a partida está no começo.
  if (last === 'pick' && (shield !== TIMED_SHIELD.shield || shieldBefore === null)) return false
  if (last === null && (second !== 0 || shieldBefore !== null)) return false
  const batidas = timedShieldStruck(second)
  if (
    !Array.isArray(damaged) ||
    damaged.length > TIMED_SHIELD.lives ||
    !damaged.every(
      (s, i) =>
        batidas.includes(s as number) && (i === 0 || (s as number) > (damaged[i - 1] as number)),
    )
  )
    return false
  return lives === TIMED_SHIELD.lives - damaged.length
}

/**
 * O tiro triplo (`spread-shot`, Poder "Tiro triplo" do Construtor, 28/11/2026). O Tiro triplo e o
 * desvio são as ESCOLHAS (valem para o próximo disparo; trocar com lasers no ar não mexe neles). O
 * Disparar põe as três pedras de volta e cria a rajada: um laser com o tiro simples, três com o tiro
 * triplo (vx −desvio, 0 e +desvio), todos na ponta da nave. "Ver os lasers chegarem" anda os quadros
 * até cada laser acertar uma pedra (os dois saem) ou deixar a tela; `volley.ends` guarda onde cada
 * um terminou, e é o que o palco desenha como o caminho de cada laser.
 */
export interface SceneSpreadShotLaser {
  x: number
  y: number
  /** Quanto o laser anda para o lado a cada quadro (negativo é para a esquerda). */
  vx: number
}
export interface SceneSpreadShotEnd {
  x: number
  y: number
  /** A pedra que o laser acertou (0 esquerda, 1 meio, 2 direita), ou `null` se saiu da tela. */
  rock: number | null
}
export interface SceneSpreadShotVolley {
  triple: boolean
  deviation: SpreadShotDeviation
  /** O vx de cada laser da rajada, na ordem em que saíram. */
  vx: number[]
  /** Onde cada laser terminou, na mesma ordem; vazio enquanto os lasers estão no ar. */
  ends: SceneSpreadShotEnd[]
}
export interface SceneSpreadShot {
  triple: boolean
  deviation: SpreadShotDeviation
  /** As três pedras (esquerda, meio, direita): `true` enquanto está no lugar. */
  rocks: boolean[]
  /** Os lasers no ar, saídos do último Disparar. */
  lasers: SceneSpreadShotLaser[]
  /** A última rajada; `null` antes do primeiro Disparar (e depois de Voltar ao começo). */
  volley: SceneSpreadShotVolley | null
}
const SPREAD_SHOT_PADRAO: SceneSpreadShot = {
  triple: false,
  deviation: 0,
  rocks: [true, true, true],
  lasers: [],
  volley: null,
}
/** Os vx da rajada: um laser reto com o tiro simples; três com o triplo. */
export function spreadShotVx(triple: boolean, deviation: SpreadShotDeviation): number[] {
  // ⚠️ `0 - desvio`, e não `-desvio`: com desvio 0 o `-` dava −0, que o retrato JSON grava como 0.
  return triple ? [0 - deviation, 0, deviation] : [0]
}
/** A rajada chegou: houve um disparo e nenhum laser dele está mais no ar. */
export function spreadShotArrived(sp: Pick<SceneSpreadShot, 'lasers' | 'volley'>): boolean {
  return sp.volley !== null && sp.lasers.length === 0
}
/** As pedras que a última rajada acertou (0, 1 e 2), na ordem dos lasers. */
export function spreadShotHits(sp: Pick<SceneSpreadShot, 'volley'>): number[] {
  return (sp.volley?.ends ?? []).flatMap((end) => (end.rock === null ? [] : [end.rock]))
}
function isSceneSpreadShot(value: unknown): value is SceneSpreadShot {
  if (!isRecord(value)) return false
  const { triple, deviation, rocks, lasers, volley } = value
  const desvio = (v: unknown): v is SpreadShotDeviation =>
    SPREAD_SHOT_DEVIATIONS.some((d) => d === v)
  const inteiro = (v: unknown, min: number, max: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
  if (typeof triple !== 'boolean' || !desvio(deviation)) return false
  if (!Array.isArray(rocks) || rocks.length !== SPREAD_SHOT.rocks.length) return false
  if (!rocks.every((r) => typeof r === 'boolean')) return false
  if (!Array.isArray(lasers)) return false
  const ladoMax = Math.max(...SPREAD_SHOT_DEVIATIONS)
  for (const l of lasers)
    if (
      !isRecord(l) ||
      !inteiro(l.x, 0, SPREAD_SHOT.width) ||
      !inteiro(l.y, 0, SPREAD_SHOT.height) ||
      !inteiro(l.vx, -ladoMax, ladoMax)
    )
      return false
  if (volley === null) return lasers.length === 0 && rocks.every(Boolean)
  if (!isRecord(volley) || typeof volley.triple !== 'boolean' || !desvio(volley.deviation))
    return false
  const vx = spreadShotVx(volley.triple, volley.deviation)
  if (!Array.isArray(volley.vx) || volley.vx.join() !== vx.join()) return false
  if (!Array.isArray(volley.ends)) return false
  // No ar: os lasers da rajada, as pedras todas no lugar e nenhum fim ainda.
  if (lasers.length > 0)
    return (
      lasers.length === vx.length &&
      lasers.every((l, i) => l.vx === vx[i]) &&
      volley.ends.length === 0 &&
      rocks.every(Boolean)
    )
  // Chegou: um fim por laser, cada pedra acertada uma vez só, e fora do lugar.
  if (volley.ends.length !== vx.length) return false
  const acertadas: number[] = []
  for (const end of volley.ends) {
    if (!isRecord(end) || !inteiro(end.x, -1000, 1000) || !inteiro(end.y, -1000, 1000)) return false
    if (end.rock === null) continue
    if (!inteiro(end.rock, 0, SPREAD_SHOT.rocks.length - 1) || acertadas.includes(end.rock))
      return false
    acertadas.push(end.rock)
  }
  return rocks.every((r, i) => r === !acertadas.includes(i))
}

/**
 * O inimigo que atira (`enemy-fire`, Poder "Inimigo que atira" do Construtor, 28/11/2026). O tempo é
 * DISCRETO, em tiques de meio segundo (`ENEMY_FIRE.tickSeconds`). A cada tique, nesta ordem: a
 * inimiga dá um passo no caminho (`enemyFireX`), os tiros no ar descem `ENEMY_FIRE.fall` (o que passa
 * do fim da tela sai; o que chega à fileira da nave no x dela encosta, sai e tira uma vida) e, no
 * tique de tiro (`enemyFireFires`), a inimiga atira. A origem é a ESCOLHA: vale para o próximo tiro,
 * e o tiro que já saiu continua descendo onde nasceu.
 *
 * `middleFrom` e `enemyFrom` guardam, nesta partida, os lugares DIFERENTES onde a inimiga estava nos
 * tiros de cada origem: é a memória das duas primeiras metas (dois tiros, a inimiga em dois lugares).
 */
export interface SceneEnemyFireShot {
  x: number
  y: number
  /** A origem com que o tiro saiu. */
  origin: EnemyFireOrigin
  /** Onde a inimiga estava quando o tiro saiu. */
  from: number
}
export interface SceneEnemyFire {
  tick: number
  origin: EnemyFireOrigin
  shipX: EnemyFireShipX
  lives: number
  /** Os tiros no ar, do mais antigo ao mais novo. */
  shots: SceneEnemyFireShot[]
  /** Os lugares diferentes da inimiga nos tiros com a origem no meio, nesta partida. */
  middleFrom: number[]
  /** Os lugares diferentes da inimiga nos tiros com a origem na inimiga, nesta partida. */
  enemyFrom: number[]
  /**
   * O que o último gesto mostrou, para a tela e o Zappy: um tiro que saiu, um tiro que encostou na
   * nave, o recomeço que limpou a partida; `null` quando o gesto não mostrou nenhum desses.
   */
  last: 'fire' | 'hit' | 'restart' | null
}
const ENEMY_FIRE_PADRAO: SceneEnemyFire = {
  tick: 0,
  origin: 'middle',
  shipX: 400,
  lives: ENEMY_FIRE.lives,
  shots: [],
  middleFrom: [],
  enemyFrom: [],
  last: null,
}
/** A partida nova, com as escolhas da criança (a origem e o lugar da nave). */
export function enemyFireStart(
  origin: EnemyFireOrigin,
  shipX: EnemyFireShipX,
  last: SceneEnemyFire['last'] = null,
): SceneEnemyFire {
  return { ...ENEMY_FIRE_PADRAO, origin, shipX, shots: [], middleFrom: [], enemyFrom: [], last }
}
/** Onde a inimiga está no tique `tick`: um passo do caminho fixo por tique. */
export function enemyFireX(tick: number): number {
  const path: readonly number[] = ENEMY_FIRE.path
  return path[tick % path.length] ?? ENEMY_FIRE.middle
}
/** A inimiga atira neste tique (a cada `ENEMY_FIRE.fireEvery`, nunca no tique 0). */
export function enemyFireFires(tick: number): boolean {
  return tick > 0 && tick % ENEMY_FIRE.fireEvery === 0
}
/** Quantos tiques faltam para o próximo tiro da inimiga. */
export function enemyFireTicksToShot(tick: number): number {
  return ENEMY_FIRE.fireEvery - (tick % ENEMY_FIRE.fireEvery)
}
/** A partida acabou: sem vidas, ou no último tique. Nada mais avança. */
export function enemyFireOver(f: Pick<SceneEnemyFire, 'tick' | 'lives'>): boolean {
  return f.lives === 0 || f.tick >= ENEMY_FIRE.lastTick
}
/**
 * Onde fica um x da tela, como a criança diz ("na ponta esquerda", "no meio"...): o da inimiga no alto
 * e o da nave embaixo, com o mesmo nome para o mesmo x.
 */
export function enemyFirePlace(x: number): string {
  if (x <= 200) return 'na ponta esquerda'
  if (x < ENEMY_FIRE.middle) return 'à esquerda'
  if (x === ENEMY_FIRE.middle) return 'no meio'
  if (x < 600) return 'à direita'
  return 'na ponta direita'
}
/** O tempo da partida, em segundos (o tique é meio segundo). */
export function enemyFireSeconds(tick: number): number {
  return tick * ENEMY_FIRE.tickSeconds
}
function isSceneEnemyFire(value: unknown): value is SceneEnemyFire {
  if (!isRecord(value)) return false
  const { tick, origin, shipX, lives, shots, middleFrom, enemyFrom, last } = value
  const inteiro = (v: unknown, max: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
  const origem = (v: unknown): v is EnemyFireOrigin => ENEMY_FIRE_ORIGINS.some((o) => o === v)
  const lugar = (v: unknown): boolean => (ENEMY_FIRE.path as readonly unknown[]).includes(v)
  if (!inteiro(tick, ENEMY_FIRE.lastTick) || !inteiro(lives, ENEMY_FIRE.lives)) return false
  if (!origem(origin) || !ENEMY_FIRE_SHIP_XS.some((x) => x === shipX)) return false
  // Um tiro vive cinco tiques e a inimiga atira a cada três: no máximo dois no ar.
  if (!Array.isArray(shots) || shots.length > 2) return false
  for (const shot of shots)
    if (
      !isRecord(shot) ||
      !origem(shot.origin) ||
      !lugar(shot.from) ||
      shot.x !== (shot.origin === 'middle' ? ENEMY_FIRE.middle : shot.from) ||
      !inteiro(shot.y, ENEMY_FIRE.shipY) ||
      shot.y < ENEMY_FIRE.enemyY ||
      (shot.y - ENEMY_FIRE.enemyY) % ENEMY_FIRE.fall !== 0
    )
      return false
  // Os lugares guardados são do caminho e não se repetem.
  const lugares = (v: unknown) =>
    Array.isArray(v) &&
    v.length <= new Set(ENEMY_FIRE.path).size &&
    v.every(lugar) &&
    new Set(v).size === v.length
  if (!lugares(middleFrom) || !lugares(enemyFrom)) return false
  // No tique 0 a partida está no começo: nenhum tiro saiu.
  if (
    tick === 0 &&
    (shots.length > 0 || (middleFrom as unknown[]).length > 0 || (enemyFrom as unknown[]).length)
  )
    return false
  if (last === null) return true
  if (last === 'restart') return tick === 0 && lives === ENEMY_FIRE.lives
  if (last === 'fire') return shots.at(-1)?.y === ENEMY_FIRE.enemyY && enemyFireFires(tick)
  if (last === 'hit') return lives < ENEMY_FIRE.lives
  return false
}

/**
 * O chefão com resistência (`boss-health`, Poder "Chefão com resistência" do Construtor, 28/11/2026).
 * O chefão tem a vida própria (`vidaDoChefao`, de `BOSS_HEALTH.life` a 0): cada "Disparar" é um
 * laser que sobe, acerta, sai e tira 1. No 0 o chefão cai e o placar ganha o prêmio. Depois, cada
 * "Avançar um quadro" roda a regra do jogo de novo: sem a guarda, a vida no 0 soma o prêmio outra
 * vez; com a guarda (`chefaoDerrotado`), o prêmio já saiu e não soma mais.
 *
 * A Guarda do prêmio é a ESCOLHA: trocar recomeça a partida (o prêmio de uma partida nunca é decidido
 * por duas regras). `seenGuarded` e `seenUnguarded` são a memória da comparação da última meta:
 * um quadro depois da queda com a guarda ligada (o placar ficou) e com ela desligada (o placar
 * subiu), em qualquer ordem e em partidas diferentes.
 */
export interface SceneBossHealth {
  life: number
  score: number
  guard: boolean
  /** `chefaoDerrotado`: o prêmio já saiu com a guarda ligada. Sem a guarda, nada o liga. */
  defeated: boolean
  /** Os quadros que passaram nesta partida depois da queda do chefão. */
  framesAfter: number
  /** Já viu, num quadro depois da queda com a guarda ligada, o placar ficar no prêmio. */
  seenGuarded: boolean
  /** Já viu, num quadro depois da queda com a guarda desligada, o placar subir de novo. */
  seenUnguarded: boolean
  /** O último gesto, para a tela e o Zappy (`null` na partida que abriu). */
  last: 'hit' | 'defeat' | 'frame' | 'restart' | 'guard' | null
}
const BOSS_HEALTH_PADRAO: SceneBossHealth = {
  life: BOSS_HEALTH.life,
  score: 0,
  guard: false,
  defeated: false,
  framesAfter: 0,
  seenGuarded: false,
  seenUnguarded: false,
  last: null,
}
/** A partida nova: a vida cheia e o placar em 0, com a guarda e a memória da criança. */
export function bossHealthStart(
  b: Pick<SceneBossHealth, 'guard' | 'seenGuarded' | 'seenUnguarded'>,
  last: SceneBossHealth['last'],
): SceneBossHealth {
  return {
    ...BOSS_HEALTH_PADRAO,
    guard: b.guard,
    seenGuarded: b.seenGuarded,
    seenUnguarded: b.seenUnguarded,
    last,
  }
}
/** Quantos lasers acertaram o chefão nesta partida. */
export function bossHealthHits(b: Pick<SceneBossHealth, 'life'>): number {
  return BOSS_HEALTH.life - b.life
}
/** O chefão caiu: a vida chegou a 0 e ele saiu da tela. */
export function bossHealthDown(b: Pick<SceneBossHealth, 'life'>): boolean {
  return b.life <= 0
}
/** Ainda dá para avançar um quadro nesta partida (depois da queda, até `BOSS_HEALTH.maxFrames`). */
export function bossHealthCanAdvance(b: Pick<SceneBossHealth, 'life' | 'framesAfter'>): boolean {
  return !bossHealthDown(b) || b.framesAfter < BOSS_HEALTH.maxFrames
}
/** O placar que a regra dá, com o chefão caído há `framesAfter` quadros. */
export function bossHealthScore(
  b: Pick<SceneBossHealth, 'life' | 'guard' | 'framesAfter'>,
): number {
  if (!bossHealthDown(b)) return 0
  return b.guard ? BOSS_HEALTH.prize : BOSS_HEALTH.prize * (1 + b.framesAfter)
}
function isSceneBossHealth(value: unknown): value is SceneBossHealth {
  if (!isRecord(value)) return false
  const { life, score, guard, defeated, framesAfter, seenGuarded, seenUnguarded, last } = value
  const inteiro = (v: unknown, max: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
  if (!inteiro(life, BOSS_HEALTH.life) || !inteiro(framesAfter, BOSS_HEALTH.maxFrames)) return false
  if (typeof guard !== 'boolean' || typeof defeated !== 'boolean') return false
  if (typeof seenGuarded !== 'boolean' || typeof seenUnguarded !== 'boolean') return false
  if (!['hit', 'defeat', 'frame', 'restart', 'guard', null].includes(last as string | null))
    return false
  if (life > 0 && (framesAfter !== 0 || defeated)) return false
  if (life === 0 && defeated !== guard) return false
  if (score !== bossHealthScore({ life, guard, framesAfter })) return false
  if (last === 'hit') return life > 0 && life < BOSS_HEALTH.life
  if (last === 'defeat') return life === 0 && framesAfter === 0
  if (last === 'restart' || last === 'guard' || last === null) return life === BOSS_HEALTH.life
  return true
}

/**
 * A troca de arma (`weapon-swap`, Poder "Troca de arma" do Construtor, 28/11/2026). A arma de agora
 * (`arma`) é o laser ou o plasma; o plasma começa trancado (`plasmaLiberado` falso) e o item o libera.
 * A tecla E troca laser ⇄ plasma só com o plasma liberado; sem ele, nada muda. O Espaço dispara a
 * arma de agora: o tiro sobe da nave até a pedra, e `shot` guarda o último (a arma e em quantos
 * quadros chegou). `fired` é a memória da comparação dos tiros: as armas já disparadas, que ficam na
 * Nova partida (como as descobertas).
 */
export interface SceneWeaponSwapShot {
  weapon: WeaponSwapWeapon
  /** Em quantos quadros o tiro foi da ponta da nave até a pedra. */
  frames: number
}
export interface SceneWeaponSwap {
  weapon: WeaponSwapWeapon
  unlocked: boolean
  /** O último tiro desta partida, que já chegou à pedra; `null` antes do primeiro Espaço. */
  shot: SceneWeaponSwapShot | null
  /** As armas já disparadas, na ordem do primeiro disparo de cada uma. */
  fired: WeaponSwapWeapon[]
  /**
   * O último gesto, para a tela e o Zappy (`null` na partida que abriu). `back-to-laser` é a Nova
   * partida que saiu do plasma (a arma MUDOU de volta à vista); `new-match`, a que saiu do laser.
   */
  last: 'pickup' | 'locked' | 'swap' | 'fire' | 'new-match' | 'back-to-laser' | null
}
const WEAPON_SWAP_PADRAO: SceneWeaponSwap = {
  weapon: 'laser',
  unlocked: false,
  shot: null,
  fired: [],
  last: null,
}
/** Em quantos quadros o tiro desta arma vai da ponta da nave até a pedra. */
export function weaponSwapFrames(weapon: WeaponSwapWeapon): number {
  return Math.ceil((WEAPON_SWAP.ship.y - WEAPON_SWAP.rockY) / WEAPON_SWAP.shots[weapon].speed)
}
/** A partida nova: o laser, o plasma trancado e nenhum tiro; a memória dos tiros fica. */
export function weaponSwapStart(
  fired: readonly WeaponSwapWeapon[],
  last: SceneWeaponSwap['last'],
): SceneWeaponSwap {
  return { ...WEAPON_SWAP_PADRAO, fired: [...fired], last }
}
/** A partida está como abriu: nada a recomeçar. */
export function weaponSwapFresh(w: Pick<SceneWeaponSwap, 'weapon' | 'unlocked' | 'shot'>): boolean {
  return w.weapon === 'laser' && !w.unlocked && w.shot === null
}
function isSceneWeaponSwap(value: unknown): value is SceneWeaponSwap {
  if (!isRecord(value)) return false
  const { weapon, unlocked, shot, fired, last } = value
  const arma = (v: unknown): v is WeaponSwapWeapon => WEAPON_SWAP_WEAPONS.some((w) => w === v)
  if (!arma(weapon) || typeof unlocked !== 'boolean') return false
  // O plasma só é a arma com o plasma liberado.
  if (weapon === 'plasma' && !unlocked) return false
  if (
    !Array.isArray(fired) ||
    fired.length > WEAPON_SWAP_WEAPONS.length ||
    !fired.every(arma) ||
    new Set(fired).size !== fired.length
  )
    return false
  if (shot !== null) {
    if (!isRecord(shot) || !arma(shot.weapon) || shot.frames !== weaponSwapFrames(shot.weapon))
      return false
    if (!fired.includes(shot.weapon)) return false
  }
  const fresh = weapon === 'laser' && !unlocked && shot === null
  switch (last) {
    case null:
      return fresh && fired.length === 0
    case 'new-match':
    case 'back-to-laser':
      return fresh
    case 'locked':
      return weapon === 'laser' && !unlocked
    case 'pickup':
    case 'swap':
      return unlocked
    case 'fire':
      return shot !== null && shot.weapon === weapon
    default:
      return false
  }
}

export interface SceneTwoClockRock {
  id: number
  bornAt: number
}

export interface SceneTwoClocks {
  birthEvery: 20 | 40 | 80
  animationRate: 2 | 8 | 16
  birthAtStart: 20 | 40 | 80
  rateAtStart: 2 | 8 | 16
  frames: number
  born: number
  rocks: SceneTwoClockRock[]
  lastBornAt: number
}

const TWO_CLOCKS_PADRAO: SceneTwoClocks = {
  birthEvery: 40,
  animationRate: 8,
  birthAtStart: 40,
  rateAtStart: 8,
  frames: 0,
  born: 0,
  rocks: [],
  lastBornAt: 0,
}

export function twoClockFrame(rock: SceneTwoClockRock, frames: number, rate: number): 0 | 1 {
  return Math.floor(((frames - rock.bornAt) * rate) / 30) % 2 === 0 ? 0 : 1
}

function isSceneTwoClocks(value: unknown): value is SceneTwoClocks {
  if (!isRecord(value)) return false
  if (
    ![20, 40, 80].includes(value.birthEvery as number) ||
    ![20, 40, 80].includes(value.birthAtStart as number)
  )
    return false
  if (
    ![2, 8, 16].includes(value.animationRate as number) ||
    ![2, 8, 16].includes(value.rateAtStart as number)
  )
    return false
  if (
    !Number.isInteger(value.frames) ||
    (value.frames as number) < 0 ||
    (value.frames as number) > 1e7
  )
    return false
  if (!Number.isInteger(value.born) || (value.born as number) < 0 || (value.born as number) > 1e7)
    return false
  if (
    !Number.isInteger(value.lastBornAt) ||
    (value.lastBornAt as number) < 0 ||
    (value.lastBornAt as number) > (value.frames as number)
  )
    return false
  if (!Array.isArray(value.rocks) || value.rocks.length > 12) return false
  let previousId = 0
  for (const rock of value.rocks) {
    if (!isRecord(rock)) return false
    if (
      !Number.isInteger(rock.id) ||
      (rock.id as number) <= previousId ||
      (rock.id as number) > (value.born as number)
    )
      return false
    if (
      !Number.isInteger(rock.bornAt) ||
      (rock.bornAt as number) < 0 ||
      (rock.bornAt as number) > (value.frames as number)
    )
      return false
    previousId = rock.id as number
  }
  return true
}

export type SceneCopyColor = 'azul' | 'rosa' | 'verde' | 'laranja'

export interface ScenePublishedPost {
  id: number
  color: SceneCopyColor
}

export interface SceneCopies {
  lessonColor: SceneCopyColor
  fileColor: SceneCopyColor | null
  studioColor: SceneCopyColor | null
  projectColor: SceneCopyColor
  posts: ScenePublishedPost[]
  muralOpenedId: number | null
}

const COPIES_PADRAO: SceneCopies = {
  lessonColor: 'azul',
  fileColor: null,
  studioColor: null,
  projectColor: 'azul',
  posts: [],
  muralOpenedId: null,
}

function isSceneCopyColor(value: unknown): value is SceneCopyColor {
  return value === 'azul' || value === 'rosa' || value === 'verde' || value === 'laranja'
}

function isSceneCopies(value: unknown): value is SceneCopies {
  if (!isRecord(value)) return false
  if (!isSceneCopyColor(value.lessonColor) || !isSceneCopyColor(value.projectColor)) return false
  if (value.fileColor !== null && !isSceneCopyColor(value.fileColor)) return false
  if (value.studioColor !== null && !isSceneCopyColor(value.studioColor)) return false
  if (!Array.isArray(value.posts) || value.posts.length > 12) return false
  for (let i = 0; i < value.posts.length; i++) {
    const post = value.posts[i]
    if (!isRecord(post) || post.id !== i + 1 || !isSceneCopyColor(post.color)) return false
  }
  return (
    value.muralOpenedId === null ||
    (Number.isInteger(value.muralOpenedId) &&
      (value.muralOpenedId as number) >= 1 &&
      (value.muralOpenedId as number) <= value.posts.length)
  )
}

export type SceneSkin = 'space' | 'road' | 'sea'
export interface SceneSkinGame {
  theme: SceneSkin
  visited: SceneSkin[]
  shootEnabled: boolean
  x: number
  obstacleX: number
  obstacleY: number
  shots: { id: number; x: number; y: number }[]
  nextShotId: number
  lives: number
  points: number
  frames: number
  disabledTried: boolean
  disabledFrames: number
}
const SKIN_GAME_PADRAO: SceneSkinGame = {
  theme: 'space',
  visited: ['space'],
  shootEnabled: true,
  x: 280,
  obstacleX: 280,
  obstacleY: 40,
  shots: [],
  nextShotId: 1,
  lives: 3,
  points: 0,
  frames: 0,
  disabledTried: false,
  disabledFrames: 0,
}
function isSceneSkinGame(value: unknown): value is SceneSkinGame {
  if (!isRecord(value)) return false
  const skins = ['space', 'road', 'sea']
  if (
    !skins.includes(value.theme as string) ||
    !Array.isArray(value.visited) ||
    value.visited.length < 1 ||
    value.visited.length > 3
  )
    return false
  if (!value.visited.every((skin: unknown) => skins.includes(skin as string))) return false
  if (!Number.isInteger(value.x) || (value.x as number) < 40 || (value.x as number) > 520)
    return false
  if (
    !Number.isInteger(value.obstacleX) ||
    (value.obstacleX as number) < 40 ||
    (value.obstacleX as number) > 520
  )
    return false
  if (
    !Number.isInteger(value.obstacleY) ||
    (value.obstacleY as number) < 0 ||
    (value.obstacleY as number) > 300
  )
    return false
  if (
    !Array.isArray(value.shots) ||
    value.shots.length > 8 ||
    !value.shots.every(
      (shot: unknown) =>
        isRecord(shot) &&
        Number.isInteger(shot.id) &&
        (shot.id as number) >= 1 &&
        (shot.id as number) < (value.nextShotId as number) &&
        typeof shot.x === 'number' &&
        shot.x >= 0 &&
        shot.x <= 560 &&
        typeof shot.y === 'number' &&
        shot.y >= 0 &&
        shot.y <= 300,
    )
  )
    return false
  if (
    !Number.isInteger(value.nextShotId) ||
    (value.nextShotId as number) < 1 ||
    (value.nextShotId as number) > 1e7
  )
    return false
  if (!Number.isInteger(value.lives) || (value.lives as number) < 0 || (value.lives as number) > 3)
    return false
  if (
    !Number.isInteger(value.points) ||
    (value.points as number) < 0 ||
    (value.points as number) > 1e7
  )
    return false
  if (
    !Number.isInteger(value.frames) ||
    (value.frames as number) < 0 ||
    (value.frames as number) > 1e7
  )
    return false
  if (
    !Number.isInteger(value.disabledFrames) ||
    (value.disabledFrames as number) < 0 ||
    (value.disabledFrames as number) > 1e7
  )
    return false
  return typeof value.shootEnabled === 'boolean' && typeof value.disabledTried === 'boolean'
}

/**
 * ⭐ O estado das cenas `jeito-*` (O Jogo do Meu Jeito, 29/11/2026) vem de `JeitoStates`: um grupo
 * por cena, declarado no arquivo dela (`jeito/`). O padrão, a cópia e a régua de cada grupo também
 * moram lá; `gruposComPadrao`, `initialScene`, `cloneScene` e `isSceneState` só chamam o registro.
 */
export interface SceneState extends JeitoStates {
  island3d?: IslandState
  evidence: SceneEvidence
  lighthouse: SceneLighthouseKey
  collection: SceneCollectionMemory
  coins: SceneCoinCounter
  pieces: SceneTwoPieces
  bridge: SceneTimedBridge
  sequence: SceneSymbolSequence
  walk: SceneLighthouseWalk
  keyPosition: SceneLighthousePosition
  once: SceneOnce
  fixedRead: SceneFixedRead
  collisionPair: SceneCollisionPair
  invincibility: SceneInvincibility
  numberLine: SceneNumberLine
  uniqueNames: SceneUniqueNames
  motionAmount: SceneMotionAmount
  twoClocks: SceneTwoClocks
  copies: SceneCopies
  skinGame: SceneSkinGame
  scoreGoal: SceneScoreGoal
  timedShield: SceneTimedShield
  spreadShot: SceneSpreadShot
  enemyFire: SceneEnemyFire
  bossHealth: SceneBossHealth
  weaponSwap: SceneWeaponSwap
  world: SceneWorld
  flight: SceneFlight
  sound: SceneSound
  crowd: SceneCrowd
  match: SceneMatch
  contact: SceneContact
  speed: SceneSpeed
  place: ScenePlace
  description: SceneDescription
  stage: SceneStageSize
  render: SceneRender
  animation: SceneAnimation
  mirror: SceneMirror
  pixels: ScenePixels
  sheet: SceneSheet
  lifeline: SceneLifeline
  drive: SceneDrive
  input: SceneInput
  box: SceneBox
  hunt: SceneHunt
  blueprint: SceneBlueprint
  view: SceneView
  hit: SceneHit
  weapon: SceneWeapon
  sight: SceneSight
  walkPad: SceneWalkPad
  grid: SceneGrid
  nursery: SceneNursery
  brains: SceneBrains
  machines: SceneMachines
  circles: SceneCircles
  space: SceneSpace
  orbit: SceneOrbit
  model: SceneModelView
  ray: SceneRay
  ink: SceneInk
  light: SceneLight
  clock: SceneClock
  caption: string
}

export interface SceneStart {
  scene: SceneId
  /** Só `gravity` e `impulse` aceitam; o professor escolhe a altura de partida do salto. */
  initialImpulse?: number
  /**
   * O caso desta atividade. ⚠️ `initialScene` NÃO o aplica: quem abre a cena de verdade é o
   * `openScene` do motor, porque aplicar o caso é rodar ações, e o motor mora em `engine.ts`.
   * Toda abertura de sessão passa por lá; aqui fica o mundo de fábrica.
   */
  setup?: SceneSetup
  /**
   * O cenário declarado na atividade (`activity.cenario`). Só a `lighthouse-walk` o lê hoje: no Farol o
   * personagem parte de onde parte no jogo (`lighthouseWalkOrigin`). ⚠️ Não é o caso: o caso continua
   * sem escolher onde o personagem está (`isSceneSetupAction`).
   */
  cenario?: SceneCenarioId
}

/** O padrão dos grupos que a cena ganhou depois que já havia retrato guardado por aí. */
const PLACE_PADRAO: ScenePlace = {
  x: 110,
  y: 150,
  fromX: 110,
  fromY: 150,
  width: 480,
  height: 270,
}
const DESCRIPTION_PADRAO: SceneDescription = {
  text: '',
  heard: '',
  heardEmpty: false,
  said: '',
  listens: 0,
}
// ⚠️ A tela nasce em 800 × 480, que é o que o bloco "Preparar o jogo" traz de fábrica — a
// Aula 1 pede para trocar por 480 × 270, e é essa troca que a cena existe para ensinar.
const STAGE_PADRAO: SceneStageSize = { width: 800, height: 480, border: false, tried: 0 }
// ⚠️ A cena abre com o Dino DESENHADO UMA VEZ, no começo (lote 5): é o "Desenhar o Dino: só no
// começo" da bancada, e é por isso que ele está na tela sem ninguém desenhar de novo.
const RENDER_PADRAO: SceneRender = {
  loop: false,
  erase: false,
  frames: 0,
  trail: 1,
  empty: false,
  x: DRAW_LOOP_LANE.start,
  drawn: [DRAW_LOOP_LANE.start],
}
// ⚠️ A troca nasce PARADA e o fantasma DESLIGADO: as duas cenas de animação começam no
// desenho parado, que é a coisa que elas querem que a criança veja primeiro.
const ANIMATION_PADRAO: SceneAnimation = {
  frame: 1,
  playing: false,
  rate: 4,
  swaps: 0,
  elapsed: 0,
  onion: false,
  // 40 é um fogo GRANDE de propósito (lote 5: passa da borda do quadro): sem o fantasma ela chuta,
  // e com ele vê que chutou.
  shift: 40,
}
const MIRROR_PADRAO: SceneMirror = {
  on: false,
  axis: 'x',
  marks: [],
  strokes: 0,
  copies: 0,
}
const PIXELS_PADRAO: ScenePixels = { kind: 'pixel', zoom: 1 }
// ⚠️ Lote 5 do Raio-X: a nave do Meu Jeito entra no jogo em 54 × 54, e a folha abre inteira (64).
// ⚠️ O jogo abre VAZIO (`loaded: false`): é o recorte da criança que o carrega.
const SHEET_PADRAO: SceneSheet = { cell: 1, size: 54, cuts: [], width: 64, loaded: false }
const LIFELINE_PADRAO: SceneLifeline = {
  lives: 3,
  points: 0,
  onHit: false,
  scoring: false,
  hits: 0,
  remainder: 0,
  shots: 0,
  last: 'nada',
}

/* Os padrões do núcleo do Iniciante 2D. */
const DRIVE_PADRAO: SceneDrive = {
  vx: 0,
  vy: 0,
  x: 60,
  y: 135,
  fromX: 60,
  fromY: 135,
  anchorX: 60,
  anchorY: 135,
  ticks: 0,
  trailX: [60],
  trailY: [135],
  prevX: [],
  prevY: [],
  steps: 0,
}
const INPUT_PADRAO: SceneInput = {
  holding: false,
  presses: 0,
  pressX: 40,
  holdX: 40,
  ticks: 0,
  pressFrom: 40,
  holdFrom: 40,
  pressSteps: 0,
  holdSteps: 0,
}
// ⚠️ Sem `displayed`: ele era escrito, validado e NUNCA lido. A tela mostra o valor VIVO (é o
// que a cena ensina), então um retrato do que ela mostrou não tinha leitor.
const BOX_PADRAO: SceneBox = { value: 0, shown: false, changes: 0, created: false }
// ⚠️ O do meio é o mais perto de propósito: escolher "o primeiro do grupo" dá errado, e é
// exatamente essa a dor que o laço existe para resolver.
// ⚠️⚠️ Lote 5 do Raio-X: distâncias PARECIDAS (eram 180, 90 e 140, e o olho resolvia sem medir).
const HUNT_PADRAO: SceneHunt = {
  distances: [...HUNT_BASE],
  looked: [],
  chosen: 0,
  auto: false,
  ticks: 0,
  blind: false,
  loopTicks: 0,
  measured: [0, 0, 0],
}
const BLUEPRINT_PADRAO: SceneBlueprint = {
  speed: 3,
  life: 2,
  born: 0,
  edits: 0,
  cacti: [],
  copy: false,
  ticks: 0,
  seq: 0,
  editSeq: 0,
  pending: false,
}
const VIEW_PADRAO: SceneView = { heroX: 200, follow: false, wasLost: false }
const HIT_PADRAO: SceneHit = {
  distance: 120,
  damage: 0,
  touching: false,
  away: false,
  top: CONTACT_HEARTS,
  bottom: CONTACT_HEARTS,
  frames: 0,
  topTouch: 0,
  bottomTouch: 0,
  touches: 0,
}
const WEAPON_PADRAO: SceneWeapon = {
  seconds: 0,
  ready: 0,
  shots: 0,
  refused: 0,
  time: 0,
  bullets: [],
  shotTimes: [],
  refusedAt: -1,
}
// ⚠️ O alvo abre EMBAIXO e à direita (lote 5 do Raio-X): a previsão pergunta para onde vai o tiro
// com o alvo lá embaixo e a mira desligada, e o tiro reto passa longe dele.
const SIGHT_PADRAO: SceneSight = {
  targetX: 380,
  targetY: 220,
  chasing: false,
  shotX: 0,
  shotY: 0,
  flying: false,
  bulletX: AIM_ORIGIN.x,
  bulletY: AIM_ORIGIN.y,
  bulletVX: 0,
  bulletVY: 0,
  aimed: false,
  result: 'nada',
}
const WALKPAD_PADRAO: SceneWalkPad = {
  dx: 0,
  dy: 0,
  even: false,
  distance: 0,
  best: 0,
  x: 0,
  y: 0,
  last: 'nada',
  ghosts: [],
  strides: 0,
}
// O mapa que a criança edita: chão embaixo, o resto vazio. `#` é bloco, `o` é moeda.
const GRID_PADRAO: SceneGrid = {
  rows: ['..........', '..........', '..........', '..........', '..........', '##########'],
  edits: 0,
  marks: [],
  lastRow: -1,
  lastCol: -1,
}

/* Os padrões do motor, do 3D e do ateliê. */
const NURSERY_PADRAO: SceneNursery = {
  alive: 0,
  created: 0,
  recycling: false,
  ticks: 0,
  onScreen: 0,
  progress: 0,
  last: 'nada',
}
const BRAINS_PADRAO: SceneBrains = {
  states: ['parado', 'parado', 'parado'],
  ticks: 0,
  shared: false,
}
// ⚠️ Os dois na LARGADA, em 0 (lote 5 do Raio-X): em 40 a faixa dizia "andou 40" sem ninguém ter andado.
const MACHINES_PADRAO: SceneMachines = {
  mode: 'frames',
  fastX: 0,
  slowX: 0,
  elapsed: 0,
  fastFrames: 0,
  slowFrames: 0,
}
const CIRCLES_PADRAO: SceneCircles = { distance: 140, a: 30, b: 30, touched: false }
// ⚠️ Nasce no chão e no meio: o y de partida é ZERO porque a cena existe para mostrar que
// subir é +y — e ela precisa começar de onde dá para subir.
const SPACE_PADRAO: SceneSpace = { x: 0, y: 0, z: 0, moved: [] }
const ORBIT_PADRAO: SceneOrbit = { yaw: 1, pitch: 1, fewest: 3, returned: false }
const MODEL_PADRAO: SceneModelView = { yaw: 1, see: 'nada', sawHalf: false }
// ⚠️⚠️ A mira ABRE num lugar vazio, embaixo das caixas (lote 5 do Raio-X): em 240, 135 ela nascia
// DENTRO de uma caixa, e a faixa e a frase diziam "nada" até o primeiro toque acender a mesma caixa.
const RAY_PADRAO: SceneRay = { x: 240, y: 235, hit: 0, hits: [] }
const INK_PADRAO: SceneInk = { fill: true, stroke: true, seen: [] }
const LIGHT_PADRAO: SceneLight = { side: 'left', shade: false, sides: [] }
const LIGHTHOUSE_PADRAO: SceneLighthouseKey = { hasKey: false, door: 'closed', checkedKey: null }
const COLLECTION_PADRAO: SceneCollectionMemory = {
  remember: false,
  keyPresent: true,
  hasKey: false,
  position: 'near',
  collectedThisRound: false,
}
const COINS_PADRAO: SceneCoinCounter = {
  moedas: 0,
  present: Array(COIN_COUNTER.coins).fill(true),
  disappear: true,
  rule: 'at-least',
  at: null,
  chest: 'closed',
  last: null,
  adds: 0,
  counted: Array(COIN_COUNTER.coins).fill(false),
  compared: { equals: false, atLeast: false },
}
export function cloneCoins(c: SceneCoinCounter): SceneCoinCounter {
  return {
    ...c,
    present: [...c.present],
    counted: [...c.counted],
    last: c.last ? { ...c.last } : null,
    compared: { ...c.compared },
  }
}
const PIECES_PADRAO: SceneTwoPieces = {
  temChave: false,
  temEmblema: false,
  rule: 'and',
  at: null,
  door: 'closed',
  order: [],
  opened: { keyFirst: false, emblemFirst: false },
}
export function clonePieces(p: SceneTwoPieces): SceneTwoPieces {
  return { ...p, order: [...p.order], opened: { ...p.opened } }
}
const BRIDGE_PADRAO: SceneTimedBridge = {
  ponteAberta: false,
  place: 'lever',
  timers: [],
  sincePull: null,
  clock: 0,
  at: 'start',
  pulls: 0,
  rises: 0,
}
/** Uma partida nova da ponte: levantada; com o "depois de" no começo, o relógio dele já conta. */
export function newBridgeMatch(place: BridgeTimerPlace): SceneTimedBridge {
  return { ...BRIDGE_PADRAO, place, timers: place === 'start' ? [TIMED_BRIDGE.seconds] : [] }
}
export function cloneBridge(b: SceneTimedBridge): SceneTimedBridge {
  return { ...b, timers: [...b.timers] }
}
const SEQUENCE_PADRAO: SceneSymbolSequence = {
  mode: 'order',
  passo: 0,
  lit: [],
  chest: 'closed',
  at: null,
  missed: false,
}
/** Uma partida nova dos símbolos: tudo apagado, o baú fechado e o passo em 0, no mesmo modo. */
export function newSequenceMatch(mode: SequenceMode): SceneSymbolSequence {
  return { ...SEQUENCE_PADRAO, mode, lit: [] }
}
export function cloneSequence(q: SceneSymbolSequence): SceneSymbolSequence {
  return { ...q, lit: [...q.lit] }
}
const WALK_PADRAO: SceneLighthouseWalk = {
  frame: 0,
  x: LIGHTHOUSE_WALK.start,
  arrow: false,
  speed: 3,
  keepInside: false,
  trail: [LIGHTHOUSE_WALK.start],
  idle: 0,
  run: 0,
}
const CLOCK_PADRAO: SceneClock = { carry: 0 }
const KEY_POSITION_PADRAO: SceneLighthousePosition = {
  ...LIGHTHOUSE_POSITION.start,
  before: null,
}

/**
 * Os grupos de estado que a leitura completa quando o retrato não os traz, cada um com o seu padrão
 * de fábrica. Uma lista só para os dois lados: `hydrateSceneState` devolve o grupo ausente e
 * `semGruposNoPadrao` deixa de gravar o grupo que está igual ao padrão.
 *
 * ⚠️⚠️ Desde 10/10/2026 a lista e os padrões fazem parte do FORMATO GRAVADO (full review do retrato
 * enxuto):
 * - um grupo NUNCA sai da lista: o retrato que o omitiu deixaria de ser lido, e o members trata isso
 *   como sessão inexistente (toda criança recomeçaria a cena em silêncio);
 * - mudar o VALOR de um padrão muda o que as sessões guardadas leem naquele grupo, no estado e nos
 *   retratos do Desfazer (antes o valor gravado ficava como estava). Mude sabendo disso;
 * - acrescentar um CAMPO a um padrão segue a régua do grupo: o retrato que omitiu o grupo ganha o
 *   padrão novo inteiro, e o que trouxe o grupo sem o campo continua inválido.
 */
function gruposComPadrao() {
  return [
    ['lighthouse', LIGHTHOUSE_PADRAO],
    ['collection', COLLECTION_PADRAO],
    ['coins', COINS_PADRAO],
    ['pieces', PIECES_PADRAO],
    ['bridge', BRIDGE_PADRAO],
    ['sequence', SEQUENCE_PADRAO],
    ['walk', WALK_PADRAO],
    ['keyPosition', KEY_POSITION_PADRAO],
    ['once', initialOnce(undefined)],
    ['fixedRead', FIXED_READ_PADRAO],
    ['collisionPair', COLLISION_PAIR_PADRAO],
    ['invincibility', INVINCIBILITY_PADRAO],
    ['numberLine', NUMBER_LINE_PADRAO],
    ['uniqueNames', UNIQUE_NAMES_PADRAO],
    ['motionAmount', MOTION_AMOUNT_PADRAO],
    ['twoClocks', TWO_CLOCKS_PADRAO],
    ['copies', COPIES_PADRAO],
    ['skinGame', SKIN_GAME_PADRAO],
    ['scoreGoal', SCORE_GOAL_PADRAO],
    ['timedShield', TIMED_SHIELD_PADRAO],
    ['spreadShot', SPREAD_SHOT_PADRAO],
    ['enemyFire', ENEMY_FIRE_PADRAO],
    ['bossHealth', BOSS_HEALTH_PADRAO],
    ['weaponSwap', WEAPON_SWAP_PADRAO],
    ['place', PLACE_PADRAO],
    ['description', DESCRIPTION_PADRAO],
    ['stage', STAGE_PADRAO],
    ['render', RENDER_PADRAO],
    ['animation', ANIMATION_PADRAO],
    ['mirror', MIRROR_PADRAO],
    ['pixels', PIXELS_PADRAO],
    ['sheet', SHEET_PADRAO],
    ['lifeline', LIFELINE_PADRAO],
    ['drive', DRIVE_PADRAO],
    ['input', INPUT_PADRAO],
    ['box', BOX_PADRAO],
    ['hunt', HUNT_PADRAO],
    ['blueprint', BLUEPRINT_PADRAO],
    ['view', VIEW_PADRAO],
    ['hit', HIT_PADRAO],
    ['weapon', WEAPON_PADRAO],
    ['sight', SIGHT_PADRAO],
    ['walkPad', WALKPAD_PADRAO],
    ['grid', GRID_PADRAO],
    ['nursery', NURSERY_PADRAO],
    ['brains', BRAINS_PADRAO],
    ['machines', MACHINES_PADRAO],
    ['circles', CIRCLES_PADRAO],
    ['space', SPACE_PADRAO],
    ['orbit', ORBIT_PADRAO],
    ['model', MODEL_PADRAO],
    ['ray', RAY_PADRAO],
    ['ink', INK_PADRAO],
    ['light', LIGHT_PADRAO],
    ['clock', CLOCK_PADRAO],
    // ⭐ Os grupos das cenas `jeito-*` (29/11/2026), um por cena, com o padrão de cada arquivo.
    ...jeitoGruposComPadrao(),
  ] as const
}

/** O valor como o JSON o grava, com as chaves em ordem: dois grupos iguais dão o mesmo texto. */
function jsonEstavel(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map((v) => jsonEstavel(v ?? null)).join(',')}]`
  if (isRecord(valor))
    return `{${Object.keys(valor)
      .filter((k) => valor[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${jsonEstavel(valor[k])}`)
      .join(',')}}`
  return JSON.stringify(valor) ?? 'null'
}

/**
 * ⚠️⚠️ O retrato SEM os grupos que estão no padrão de fábrica (bug de 10/10/2026).
 *
 * O estado de todas as cenas tem a mesma forma, com um grupo por assunto, e cada cena só mexe em um
 * ou dois deles. Gravado inteiro, cada retrato pesava ~6,4 KB, e o estado com os quatro retratos do
 * Desfazer abria a 30.787 bytes, a 1,2 KB do teto de `MAX_LEARNING_STATE_BYTES` (32.000). No quarto
 * gesto da `found-counter` (Cadê Todo Mundo, aula 2) a gravação passou do teto, o servidor voltou 400
 * e a criança via "Esta experiência mudou." sem nunca concluir a parte. O conserto anterior (só a
 * `keyPosition`, 06/10) tirava 53 bytes de cada retrato; este tira todo grupo que a leitura devolve
 * igual, e vale para todas as cenas e para todo assunto novo que entrar na lista.
 *
 * ⚠️ Compatível nos dois sentidos: o leitor ANTERIOR também completa os grupos ausentes, então um
 * serviço que ainda não recebeu esta versão lê o retrato enxuto; e o retrato inteiro, gravado antes,
 * continua sendo lido como sempre.
 */
export function semGruposNoPadrao(state: SceneState): Partial<SceneState> {
  const saida: Record<string, unknown> = { ...state }
  for (const [nome, texto] of textosDosPadroes())
    if (jsonEstavel(saida[nome]) === texto) delete saida[nome]
  return saida as Partial<SceneState>
}

/** O texto de cada padrão, montado uma vez: cada gravação compara cinco retratos com os 45. */
let textosGuardados: ReadonlyArray<readonly [string, string]> | null = null
function textosDosPadroes(): ReadonlyArray<readonly [string, string]> {
  textosGuardados ??= gruposComPadrao().map(
    ([nome, padrao]) => [nome, jsonEstavel(padrao)] as const,
  )
  return textosGuardados
}

/**
 * ⚠️⚠️ O retrato guardado vira um estado COMPLETO antes de o validador olhar para ele.
 *
 * O checkpoint leva só os grupos fora do padrão (`semGruposNoPadrao`) e a leitura confere campo a
 * campo (`isSceneState`). Aqui o GRUPO que não veio recebe o padrão de fábrica: é o que devolve os
 * grupos omitidos na gravação, e o que faz um retrato gravado por uma cena que ainda não tinha
 * aquele assunto abrir como a cena de fábrica abre, em vez de ser recusado inteiro.
 *
 * ⚠️⚠️ UMA regra, e ela para no grupo: o que o retrato TRAZ vale como veio, inteiro. Campo faltando
 * DENTRO de um grupo presente não é completado com o valor de fábrica — o retrato é inválido, e
 * quem chama o trata como ausente (a cena recomeça limpa). Preencher campo a campo fabricava estado
 * incoerente e meta FALSA: um `drive` sem âncora voltava com `anchorX: 60` ao lado de `x: 120`, e o
 * primeiro passo do relógio fechava "a posição mudou sozinha" com a velocidade em ZERO, escrevendo
 * "o x foi de 60 para 120" numa conclusão que ninguém andou. E a régua era incoerente: cinco grupos
 * (`match`, `speed`, `flight`, `sound`, `crowd`) nunca estiveram nesta lista, então neles o campo
 * faltando já recusava o retrato. Agora recusa em todos.
 */
export function hydrateSceneState(value: unknown): unknown {
  if (!isRecord(value)) return value
  const saida: Record<string, unknown> = { ...value }
  for (const [nome, padrao] of gruposComPadrao()) {
    const guardado = saida[nome]
    if (isRecord(guardado)) continue
    // ⚠️ Cópia PROFUNDA dos arrays: a rasa deixava `BRAINS_PADRAO.states`, `GRID_PADRAO.rows` e
    // irmãos sendo a MESMA instância em todo retrato hidratado no processo do servidor.
    saida[nome] = copiaProfunda(padrao as unknown as Record<string, unknown>)
  }
  // ⚠️ A marca da tentativa que não bate com a porta (uma aba aberta com o motor anterior, que
  // trocava a chave sem limpar a marca) não alimenta meta nenhuma: ela volta a `null`, em vez de o
  // `isSceneState` recusar o retrato inteiro e a criança perder as descobertas da sessão.
  const farol = saida.lighthouse
  if (
    isRecord(farol) &&
    typeof farol.checkedKey === 'boolean' &&
    (farol.checkedKey !== farol.hasKey ||
      (farol.door === 'open') !==
        // No caso do não (Ilha do Farol, 02/11/2026) quem abre é a resposta à pergunta testada.
        (typeof farol.checkedNot === 'boolean'
          ? lighthouseDoorAnswer(farol.checkedKey, farol.checkedNot)
          : farol.checkedKey))
  )
    saida.lighthouse = { ...farol, checkedKey: null, checkedNot: null }
  return saida
}

/** O que o leitor de tela diz de uma tela SEM descrição. Motor, faixa e painel leem o mesmo texto. */
export const SCREEN_READER_EMPTY = 'Tela do jogo. Imagem.'

/** Um grupo de estado com os arrays dele copiados — o padrão nunca sai daqui por referência. */
function copiaProfunda(grupo: Record<string, unknown>): Record<string, unknown> {
  const saida: Record<string, unknown> = { ...grupo }
  for (const [chave, valor] of Object.entries(saida)) {
    if (Array.isArray(valor)) saida[chave] = [...valor]
    // ⚠️ Recursivo: `speed.samples` é um objeto COM arrays dentro, e uma cópia de um nível só
    // devolveria o padrão compartilhado no dia em que ele entrasse na lista.
    else if (valor && typeof valor === 'object')
      saida[chave] = copiaProfunda(valor as Record<string, unknown>)
  }
  return saida
}

/** Onde estão os três cactos com que a `cleanup` abre (lote 5 do Raio-X). */
export const CACTOS_DA_LIMPEZA = [30, 130, 260] as const
export const TIROS_DA_LIMPEZA = [25, 125, 225] as const

export function initialScene({ scene, initialImpulse, setup }: SceneStart): SceneState {
  // ⚠️ A `jump-sound` salta com impulso 14 (lote 5 do Raio-X): o salto de 9 dura 1 s, e apertar
  // Espaço DUAS vezes no mesmo pulo, que é a primeira descoberta, pedia pressa de adulto.
  const impulso = initialImpulse ?? (scene === 'jump-sound' ? SCENE_LIMITS.impulse.max : 9)
  return {
    evidence: { actions: 0, discoveries: [], observations: [], hints: 0 },
    ...(scene === 'island-3d' ? { island3d: initialIsland(setup?.goals) } : {}),
    lighthouse: { ...LIGHTHOUSE_PADRAO },
    collection: { ...COLLECTION_PADRAO },
    coins: cloneCoins(COINS_PADRAO),
    pieces: clonePieces(PIECES_PADRAO),
    bridge: cloneBridge(BRIDGE_PADRAO),
    sequence: cloneSequence(SEQUENCE_PADRAO),
    walk: { ...WALK_PADRAO, trail: [...WALK_PADRAO.trail] },
    keyPosition: { ...KEY_POSITION_PADRAO },
    once: initialOnce(scene === 'once-vs-always' ? oncePreset(setup?.preset) : undefined),
    fixedRead: { ...FIXED_READ_PADRAO, shots: [], marks: [] },
    collisionPair: { ...COLLISION_PAIR_PADRAO, shots: [0, 1, 2], rocks: [0, 1, 2] },
    invincibility: { ...INVINCIBILITY_PADRAO, struck: [], damaged: [] },
    numberLine: { ...NUMBER_LINE_PADRAO },
    uniqueNames: { ...UNIQUE_NAMES_PADRAO },
    motionAmount: { ...MOTION_AMOUNT_PADRAO },
    twoClocks: { ...TWO_CLOCKS_PADRAO, rocks: [] },
    copies: { ...COPIES_PADRAO, posts: [] },
    skinGame: { ...SKIN_GAME_PADRAO, visited: ['space'], shots: [] },
    scoreGoal: {
      ...SCORE_GOAL_PADRAO,
      ...(scene === 'score-goal' && isScoreGoalPreset(setup?.preset)
        ? { goal: setup.preset.goal, points: setup.preset.start }
        : {}),
    },
    timedShield: { ...TIMED_SHIELD_PADRAO, damaged: [] },
    spreadShot: { ...SPREAD_SHOT_PADRAO, rocks: [...SPREAD_SHOT_PADRAO.rocks], lasers: [] },
    enemyFire: enemyFireStart(ENEMY_FIRE_PADRAO.origin, ENEMY_FIRE_PADRAO.shipX),
    bossHealth: { ...BOSS_HEALTH_PADRAO },
    weaponSwap: { ...WEAPON_SWAP_PADRAO, fired: [] },
    // ⚠️ Duas cenas começam DESMONTADAS de propósito: em `world` a criança cria o Dino, e em
    // `gravity` ela liga a gravidade. Nas outras, isso já vem pronto para não roubar o foco.
    world: { created: scene !== 'world', drawn: scene !== 'world', front: false },
    flight: {
      gravity: scene !== 'gravity',
      force: impulso,
      y: 0,
      time: null,
      // ⚠️ O MESMO valor do `force`, e não um 9 cravado: antes do primeiro salto é o `atForce`
      // que o retrato de `observe` guarda, e com o impulso inicial em 14 a cena nascia dizendo
      // que o salto tinha sido de 9. Hoje nenhum teste morde esta linha — nas duas cenas de
      // salto toda observação acontece DEPOIS do salto, que carimba o `atForce` —, então é o
      // `impulso` compartilhado que impede os dois campos de divergirem de novo.
      atForce: impulso,
      atGravity: true,
      peak: 0,
      base: 0,
      before: 0,
      beforeForce: 0,
    },
    sound: { onJump: false, count: 0, jumps: 0, beats: [] },
    crowd: {
      timer: false,
      interval:
        scene === 'game-state'
          ? gameStatePreset(setup?.preset).clockFrames / 30
          : scene === 'spawn' && setup?.preset?.id === 'pedra-quadros'
            ? 40 / 30
            : scene === 'spawn' && setup?.preset?.id === 'pedra-segundos'
              ? 1.5
              : 1,
      cleanup: false,
      remainder: 0,
      // ⚠️⚠️ A `cleanup` abre com três cactos já na pista (lote 5 do Raio-X): a pista vazia pedia ~5 s
      // de ▶ parado até o primeiro cacto sair, e é a saída que a cena existe para mostrar. O primeiro
      // sai em ~0,3 s, o segundo em ~1,3 s.
      born: scene === 'cleanup' ? CACTOS_DA_LIMPEZA.length : 0,
      removed: 0,
      cacti:
        scene === 'cleanup'
          ? cleanupPreset(setup?.preset).exit === 'top'
            ? TIROS_DA_LIMPEZA.map((y, i) => ({
                id: i + 1,
                x: 120 + i * 80,
                y,
                velocity: -5,
              }))
            : CACTOS_DA_LIMPEZA.map((x, i) => ({ id: i + 1, x, velocity: -5 }))
          : [],
      elapsed: 0,
      untimedBorn: 0,
      untimedSeconds: 0,
      ...(scene === 'spawn' && setup?.preset?.id === 'pedra-quadros' ? { fallFrames: 0 } : {}),
    },
    match: {
      guarded: false,
      touch: false,
      restartConnected: false,
      screen: 'start',
      points: 0,
      foundIds: [],
      clockRemainder: 0,
      scoreIdle: 0,
      tries: [],
      seen: [...PLACAR_NAO_VISTO],
      cleared: 0,
    },
    // A aula compara a área inteira com 80% e 40% do mesmo desenho.
    // ⚠️⚠️ E a DISTÂNCIA abre em 149 (consertos do review da onda A do lote 5): de 140, o botão − de 10 em
    // 10 fazia o BATEU aparecer em 50, com um vão de 10 (~8 px na tela) que parecia desenho encostado.
    // De 149 ele aparece em 49, com vão de 9. As outras cenas que leem `contact` seguem em 140.
    contact: {
      distance: scene === 'hitbox' ? 149 : 140,
      width: scene === 'hitbox' ? sceneAreaWidth(100) : 48,
    },
    speed: {
      // ⚠️ A `acceleration` abre com a condição LIGADA (lote 5): a base para em −9 primeiro, e
      // desligar a condição é a comparação que vem depois (sem ela a base passa de −9).
      limited: scene === 'acceleration',
      base: -5,
      ticks: 0,
      samples: {
        x:
          scene === 'random' && isRandomPreset(setup?.preset) && setup.preset.axis === 'above'
            ? 240
            : 500,
        velocity: -5,
        positions: [],
        velocities: [],
      },
      spots:
        scene === 'random' && isRandomPreset(setup?.preset)
          ? [...LUGARES_NAO_SORTEADOS_61]
          : [...LUGARES_NAO_SORTEADOS],
      ...(scene === 'random' && isRandomPreset(setup?.preset) && setup.preset.axis === 'above'
        ? { fallingY: -30 }
        : {}),
    },
    // ⚠️ x 110 e y 150 são os MESMOS números que a Aula 1 pede no bloco "Criar dinossauro".
    // A cena abre onde o projeto dela vai ficar, para o número ter a mesma cara nos dois lugares.
    place: { ...PLACE_PADRAO },
    description: { ...DESCRIPTION_PADRAO },
    stage: { ...STAGE_PADRAO },
    render: { ...RENDER_PADRAO, drawn: [...RENDER_PADRAO.drawn] },
    animation: { ...ANIMATION_PADRAO },
    mirror: { ...MIRROR_PADRAO, marks: [] },
    pixels: { ...PIXELS_PADRAO },
    sheet: { ...SHEET_PADRAO, cuts: [] },
    lifeline: { ...LIFELINE_PADRAO },
    drive: {
      ...DRIVE_PADRAO,
      trailX: [...DRIVE_PADRAO.trailX],
      trailY: [...DRIVE_PADRAO.trailY],
      prevX: [],
      prevY: [],
    },
    input: { ...INPUT_PADRAO },
    box: { ...BOX_PADRAO },
    hunt: {
      ...HUNT_PADRAO,
      distances: [...HUNT_PADRAO.distances],
      looked: [],
      measured: [...HUNT_PADRAO.measured],
    },
    blueprint: { ...BLUEPRINT_PADRAO, cacti: [] },
    view: { ...VIEW_PADRAO },
    hit: { ...HIT_PADRAO },
    weapon: { ...WEAPON_PADRAO, bullets: [], shotTimes: [] },
    sight: { ...SIGHT_PADRAO },
    walkPad: { ...WALKPAD_PADRAO, ghosts: [] },
    grid: { ...GRID_PADRAO, rows: [...GRID_PADRAO.rows], marks: [] },
    nursery: { ...NURSERY_PADRAO },
    brains: { ...BRAINS_PADRAO, states: [...BRAINS_PADRAO.states] },
    machines: { ...MACHINES_PADRAO },
    circles: { ...CIRCLES_PADRAO },
    space: { ...SPACE_PADRAO, moved: [] },
    orbit: { ...ORBIT_PADRAO },
    model: { ...MODEL_PADRAO },
    ray: { ...RAY_PADRAO, hits: [] },
    ink: { ...INK_PADRAO, seen: [] },
    light: { ...LIGHT_PADRAO, sides: [] },
    clock: { ...CLOCK_PADRAO },
    // ⭐ As cenas `jeito-*` (29/11/2026): o padrão de cada grupo, copiado.
    ...jeitoEstadosIniciais(),
    caption: '',
  }
}

/**
 * Cópia de cada grupo e de cada lista: o motor é imutável e devolve um estado novo a cada ação.
 * ⚠️⚠️ Nada pode ficar COMPARTILHADO com o original: `stepScene` muta a cópia, e o Desfazer guarda o
 * original. Grupo ou lista novos entram aqui no mesmo commit (`copia-do-estado.test.ts` reprova).
 */
export function cloneScene(state: SceneState): SceneState {
  return {
    ...(state.island3d ? { island3d: structuredClone(state.island3d) } : {}),
    evidence: {
      ...state.evidence,
      discoveries: [...state.evidence.discoveries],
      // ⚠️ Cada observação também: a cópia não compartilha objeto nenhum com o estado que o Desfazer
      // guarda (`copia-do-estado.test.ts`, full review de 16/09/2026).
      observations: state.evidence.observations.map((o) => ({ ...o })),
    },
    lighthouse: { ...state.lighthouse },
    collection: { ...state.collection },
    coins: cloneCoins(state.coins),
    pieces: clonePieces(state.pieces),
    bridge: cloneBridge(state.bridge),
    sequence: cloneSequence(state.sequence),
    walk: {
      ...state.walk,
      trail: [...state.walk.trail],
      ...(state.walk.reach ? { reach: [...state.walk.reach] } : {}),
      ...(state.walk.testedOrders ? { testedOrders: [...state.walk.testedOrders] } : {}),
    },
    keyPosition: {
      ...state.keyPosition,
      before: state.keyPosition.before ? { ...state.keyPosition.before } : null,
    },
    once: cloneOnce(state.once),
    fixedRead: {
      ...state.fixedRead,
      shots: state.fixedRead.shots.map((shot) => ({ ...shot })),
      marks: state.fixedRead.marks.map((mark) => ({ ...mark })),
    },
    collisionPair: {
      ...state.collisionPair,
      shots: [...state.collisionPair.shots],
      rocks: [...state.collisionPair.rocks],
    },
    invincibility: {
      ...state.invincibility,
      struck: [...state.invincibility.struck],
      damaged: [...state.invincibility.damaged],
    },
    numberLine: { ...state.numberLine },
    uniqueNames: { ...state.uniqueNames },
    motionAmount: { ...state.motionAmount },
    twoClocks: { ...state.twoClocks, rocks: state.twoClocks.rocks.map((rock) => ({ ...rock })) },
    copies: { ...state.copies, posts: state.copies.posts.map((post) => ({ ...post })) },
    skinGame: {
      ...state.skinGame,
      visited: [...state.skinGame.visited],
      shots: state.skinGame.shots.map((shot) => ({ ...shot })),
    },
    scoreGoal: { ...state.scoreGoal },
    timedShield: { ...state.timedShield, damaged: [...state.timedShield.damaged] },
    spreadShot: {
      ...state.spreadShot,
      rocks: [...state.spreadShot.rocks],
      lasers: state.spreadShot.lasers.map((laser) => ({ ...laser })),
      volley: state.spreadShot.volley && {
        ...state.spreadShot.volley,
        vx: [...state.spreadShot.volley.vx],
        ends: state.spreadShot.volley.ends.map((end) => ({ ...end })),
      },
    },
    enemyFire: {
      ...state.enemyFire,
      shots: state.enemyFire.shots.map((shot) => ({ ...shot })),
      middleFrom: [...state.enemyFire.middleFrom],
      enemyFrom: [...state.enemyFire.enemyFrom],
    },
    bossHealth: { ...state.bossHealth },
    weaponSwap: {
      ...state.weaponSwap,
      shot: state.weaponSwap.shot && { ...state.weaponSwap.shot },
      fired: [...state.weaponSwap.fired],
    },
    world: { ...state.world },
    flight: { ...state.flight },
    sound: { ...state.sound, beats: state.sound.beats.map((b) => ({ ...b })) },
    crowd: { ...state.crowd, cacti: state.crowd.cacti.map((c) => ({ ...c })) },
    match: {
      ...state.match,
      tries: state.match.tries.map((t) => ({ ...t })),
      seen: [...state.match.seen],
      foundIds: state.match.foundIds ? [...state.match.foundIds] : undefined,
      ...(state.match.gardenFound ? { gardenFound: [...state.match.gardenFound] } : {}),
      ...(state.match.counterUpdate ? { counterUpdate: { ...state.match.counterUpdate } } : {}),
    },
    contact: { ...state.contact },
    speed: {
      ...state.speed,
      samples: {
        ...state.speed.samples,
        positions: [...state.speed.samples.positions],
        velocities: [...state.speed.samples.velocities],
      },
      spots: [...state.speed.spots],
    },
    place: { ...state.place },
    description: { ...state.description },
    stage: { ...state.stage },
    render: { ...state.render, drawn: [...state.render.drawn] },
    animation: { ...state.animation },
    mirror: { ...state.mirror, marks: [...state.mirror.marks] },
    pixels: { ...state.pixels },
    sheet: { ...state.sheet, cuts: [...state.sheet.cuts] },
    lifeline: { ...state.lifeline },
    drive: {
      ...state.drive,
      trailX: [...state.drive.trailX],
      trailY: [...state.drive.trailY],
      prevX: [...state.drive.prevX],
      prevY: [...state.drive.prevY],
    },
    input: { ...state.input },
    box: { ...state.box },
    hunt: {
      ...state.hunt,
      distances: [...state.hunt.distances],
      looked: [...state.hunt.looked],
      measured: [...state.hunt.measured],
    },
    blueprint: { ...state.blueprint, cacti: state.blueprint.cacti.map((c) => ({ ...c })) },
    view: { ...state.view },
    hit: { ...state.hit },
    weapon: {
      ...state.weapon,
      bullets: [...state.weapon.bullets],
      shotTimes: [...state.weapon.shotTimes],
    },
    sight: { ...state.sight },
    walkPad: { ...state.walkPad, ghosts: state.walkPad.ghosts.map((g) => ({ ...g })) },
    grid: {
      ...state.grid,
      rows: [...state.grid.rows],
      marks: [...state.grid.marks],
    },
    nursery: { ...state.nursery },
    brains: { ...state.brains, states: [...state.brains.states] },
    machines: { ...state.machines },
    circles: { ...state.circles },
    space: { ...state.space, moved: [...state.space.moved] },
    orbit: { ...state.orbit },
    model: { ...state.model },
    ray: { ...state.ray, hits: [...state.ray.hits] },
    ink: { ...state.ink, seen: [...state.ink.seen] },
    light: { ...state.light, sides: [...state.light.sides] },
    clock: { ...state.clock },
    // ⭐ As cenas `jeito-*` (29/11/2026): a cópia à mão de cada grupo mora no arquivo da cena.
    ...jeitoClonarEstados(state),
    caption: state.caption,
  }
}

/**
 * Os cactos que estão NA TELA (de 0 a 480), e não os que já saíram e continuam no grupo.
 *
 * ⚠️ Um lugar só para a faixa, o retrato das descobertas e o palco: a faixa da `cleanup` contava
 * todos os vivos ("cactos na tela 17" com 8 desenhados), justo na cena que existe para separar o
 * que está na tela do que está guardado nos bastidores.
 */
export function sceneCactiOnScreen(crowd: SceneCrowd): number {
  return crowd.cacti.filter((c) =>
    c.y === undefined ? c.x >= 0 && c.x <= 480 : c.y >= 0 && c.y <= 270,
  ).length
}

/** A regra de contato, num lugar só. A v1 tinha esta conta escrita três vezes, em duas
 *  parametrizações diferentes (por escala e por largura), e elas já não batiam. */
export function sceneContact(contact: SceneContact): boolean {
  return contact.distance <= contact.width / 2 + 18
}

/**
 * A `hitbox` em PORCENTAGEM, como no Estúdio (lote 5 do Raio-X, 16/09/2026).
 *
 * ⚠️⚠️ A Aula 10 manda "área de colisão 80%, mantenha o tamanho do Dino em 64", e a cena falava em
 * largura absoluta (24 a 120): a criança nunca via o número que ia digitar. O motor continua
 * guardando a LARGURA (é o que a regra de contato mede e o que o `resize` do roteiro manda); a
 * porcentagem é a mesma largura dita como o Estúdio diz, sobre o desenho de 64.
 */
export const HITBOX_DINO_SIZE = 64
/** A distância em que os DESENHOS se encostam (a cabeça do Dino e o tronco do cacto). */
export const HITBOX_DRAWINGS_TOUCH = 40
/** O menor vão entre os desenhos que se VÊ no palco quando as áreas encostam. */
export const HITBOX_VISIBLE_GAP = 6
export const sceneAreaPercent = (width: number) => Math.round((width / HITBOX_DINO_SIZE) * 100)
export const sceneAreaWidth = (percent: number) => (percent * HITBOX_DINO_SIZE) / 100
/** O vão entre os dois DESENHOS (negativo quando eles já se misturam). */
export const sceneDrawingsGap = (contact: SceneContact) => contact.distance - HITBOX_DRAWINGS_TOUCH

/** A fileira do placar da `score` antes de a criança passar por alguma tela (lote 5). */
export const PLACAR_NAO_VISTO: readonly number[] = [-1, -1, -1]
/** Os sete lugares do sorteio da `random` (500 a 560, de 10 em 10), nenhum sorteado ainda. */
export const LUGARES_NAO_SORTEADOS: readonly number[] = [0, 0, 0, 0, 0, 0, 0]
export const LUGARES_NAO_SORTEADOS_61: readonly number[] = Array(61).fill(0)
/** O primeiro lugar do sorteio e o passo entre dois lugares. */
export const RANDOM_SPOTS = { first: 500, step: 10, count: 7 } as const
/** O rastro da `velocity` guarda até tantos pontinhos (a âncora e os quadros seguintes). */
export const VELOCITY_TRAIL_MAX = 6

/**
 * Registra uma descoberta e guarda o retrato do mundo naquele instante. Um id só entra uma vez em
 * cada lista.
 *
 * ⚠️⚠️ NÃO escreve a legenda (review do lote 2 do Raio-X, 16/09/2026). Escrevia, e o rótulo da meta
 * é a CONCLUSÃO ("Sem aplicar gravidade, o Dino continua subindo", "Saiu da tela, mas continua no
 * grupo dos bastidores"): a cada passo do relógio que chamava o `observe` de novo, a regra da cena
 * voltava para baixo do palco e ficava lá. O rótulo serve ao relatório do professor; quem narra o
 * gesto é o motor, com `state.caption`, e a descoberta é anunciada pela moldura do player.
 */
export function observe(state: SceneState, id: string, label: string, discovered = true): void {
  if (discovered && !state.evidence.discoveries.includes(id)) state.evidence.discoveries.push(id)
  if (!state.evidence.observations.some((o) => o.id === id))
    state.evidence.observations.push({
      id,
      label,
      height: state.flight.peak,
      force: state.flight.atForce,
      gravity: state.flight.atGravity,
      front: state.world.front,
      distance: state.contact.distance,
      width: state.contact.width,
      collision: sceneContact(state.contact),
      points: state.match.points,
      screen: state.match.screen,
      stored: state.crowd.born - state.crowd.removed,
      visible: sceneCactiOnScreen(state.crowd),
      base: state.speed.base,
      x: state.speed.samples.x,
      velocity: state.speed.samples.velocity,
    })
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/**
 * O andar do Farol, campo a campo: inteiros dentro do teto, e o rastro com o x de agora no fim.
 * ⚠️ Os contadores não passam do quadro: `idle` e `run` contam quadros que passaram, e o rastro
 * guarda no máximo um x por quadro mais o de partida. Retrato fora disso não é alcançável.
 */
function isSceneLighthouseWalk(value: unknown): value is SceneLighthouseWalk {
  if (!isRecord(value)) return false
  const { frame, x, arrow, speed, keepInside, trail, idle, run } = value
  const inteiro = (v: unknown, max: number) =>
    Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max
  return (
    inteiro(frame, LIGHTHOUSE_WALK.max) &&
    inteiro(x, LIGHTHOUSE_WALK.max) &&
    inteiro(idle, frame as number) &&
    inteiro(run, frame as number) &&
    typeof arrow === 'boolean' &&
    typeof keepInside === 'boolean' &&
    (value.movement === undefined || typeof value.movement === 'boolean') &&
    (value.order === undefined || value.order === 'correct' || value.order === 'reverse') &&
    (value.orderResult === undefined || typeof value.orderResult === 'boolean') &&
    (value.pace === undefined || LIGHTHOUSE_WALK_PACES.some((v) => v === value.pace)) &&
    (value.testedOrders === undefined ||
      (Array.isArray(value.testedOrders) &&
        value.testedOrders.length <= 2 &&
        new Set(value.testedOrders).size === value.testedOrders.length &&
        value.testedOrders.every((v) => v === 'correct' || v === 'reverse'))) &&
    LIGHTHOUSE_WALK_SPEEDS.some((v) => v === speed) &&
    Array.isArray(trail) &&
    trail.length >= 1 &&
    trail.length <= LIGHTHOUSE_WALK.trail &&
    trail.length <= (frame as number) + 1 &&
    trail.every((t) => inteiro(t, LIGHTHOUSE_WALK.max)) &&
    trail[trail.length - 1] === x &&
    (value.reach === undefined ||
      (Array.isArray(value.reach) &&
        value.reach.length === trail.length &&
        value.reach.every((t) => inteiro(t, LIGHTHOUSE_WALK.max))))
  )
}
const between = (v: unknown, min: number, max: number): v is number =>
  num(v) && v >= min && v <= max
const bool = (v: unknown): v is boolean => typeof v === 'boolean'
function isSceneCoinCounter(v: unknown): v is SceneCoinCounter {
  const n = COIN_COUNTER.coins
  const count = (x: unknown) =>
    typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= COIN_COUNTER.max
  const flags = (x: unknown) => Array.isArray(x) && x.length === n && x.every(bool)
  return (
    isRecord(v) &&
    count(v.moedas) &&
    flags(v.present) &&
    bool(v.disappear) &&
    CHEST_RULES.some((r) => r === v.rule) &&
    (v.at === null || v.at === 'chest' || (count(v.at) && (v.at as number) < n)) &&
    (v.chest === 'closed' || v.chest === 'open') &&
    (v.last === null ||
      (isRecord(v.last) &&
        count(v.last.before) &&
        count(v.last.after) &&
        v.last.after === Math.min(COIN_COUNTER.max, (v.last.before as number) + 1))) &&
    count(v.adds) &&
    flags(v.counted) &&
    isRecord(v.compared) &&
    bool(v.compared.equals) &&
    bool(v.compared.atLeast)
  )
}
function isSceneTwoPieces(v: unknown): v is SceneTwoPieces {
  const piece = (x: unknown) => CABIN_PIECES.some((p) => p === x)
  return (
    isRecord(v) &&
    bool(v.temChave) &&
    bool(v.temEmblema) &&
    CABIN_RULES.some((r) => r === v.rule) &&
    (v.at === null || v.at === 'door' || piece(v.at)) &&
    (v.door === 'closed' || v.door === 'open') &&
    Array.isArray(v.order) &&
    v.order.length <= CABIN_PIECES.length &&
    v.order.every(piece) &&
    new Set(v.order).size === v.order.length &&
    // Uma peça na ordem é uma peça guardada (e só as guardadas entram).
    v.order.includes('key') === v.temChave &&
    v.order.includes('emblem') === v.temEmblema &&
    isRecord(v.opened) &&
    bool(v.opened.keyFirst) &&
    bool(v.opened.emblemFirst)
  )
}
function isSceneTimedBridge(v: unknown): v is SceneTimedBridge {
  const inteiro = (x: unknown, max: number) =>
    typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max
  return (
    isRecord(v) &&
    bool(v.ponteAberta) &&
    BRIDGE_TIMER_PLACES.some((p) => p === v.place) &&
    Array.isArray(v.timers) &&
    v.timers.length <= TIMED_BRIDGE.timers &&
    v.timers.every((t) => inteiro(t, TIMED_BRIDGE.seconds) && t > 0) &&
    (v.sincePull === null || inteiro(v.sincePull, TIMED_BRIDGE.sinceMax)) &&
    inteiro(v.clock, TIMED_BRIDGE.clockMax) &&
    ['start', 'lever', 'bridge', 'stone'].includes(v.at as string) &&
    inteiro(v.pulls, TIMED_BRIDGE.countMax) &&
    inteiro(v.rises, TIMED_BRIDGE.countMax)
  )
}
function isSceneSymbolSequence(v: unknown): v is SceneSymbolSequence {
  return (
    isRecord(v) &&
    SEQUENCE_MODES.some((m) => m === v.mode) &&
    typeof v.passo === 'number' &&
    Number.isInteger(v.passo) &&
    v.passo >= 0 &&
    v.passo <= 2 &&
    Array.isArray(v.lit) &&
    v.lit.length <= SEQUENCE_SYMBOLS.length &&
    new Set(v.lit).size === v.lit.length &&
    v.lit.every((x) => SEQUENCE_SYMBOLS.some((y) => y === x)) &&
    (v.chest === 'closed' || v.chest === 'open') &&
    (v.at === null || SEQUENCE_SYMBOLS.some((y) => y === v.at)) &&
    bool(v.missed)
  )
}
const strings = (v: unknown, max: number): v is string[] =>
  Array.isArray(v) && v.length <= max && v.every((s) => typeof s === 'string' && s.length <= 80)
const numbers = (v: unknown, max: number): v is number[] =>
  Array.isArray(v) && v.length <= max && v.every(num)

/**
 * Valida um estado que voltou do servidor, grupo a grupo e campo a campo.
 *
 * ⚠️ Explícito de propósito. A versão anterior descobria os campos por reflexão sobre o
 * exemplar inicial, o que fazia qualquer array novo herdar em silêncio um limite genérico.
 * Aqui, campo que ninguém declarou não passa.
 */
export function isSceneState(value: unknown): value is SceneState {
  if (!isRecord(value)) return false
  if (value.island3d !== undefined && !isIslandState(value.island3d)) return false
  if (
    !isRecord(value.lighthouse) ||
    typeof value.lighthouse.hasKey !== 'boolean' ||
    (value.lighthouse.door !== 'closed' && value.lighthouse.door !== 'open') ||
    (value.lighthouse.not !== undefined && typeof value.lighthouse.not !== 'boolean') ||
    (value.lighthouse.checkedNot !== undefined &&
      value.lighthouse.checkedNot !== null &&
      (typeof value.lighthouse.checkedNot !== 'boolean' ||
        typeof value.lighthouse.checkedKey !== 'boolean' ||
        value.lighthouse.checkedNot !== (value.lighthouse.not === true))) ||
    (value.lighthouse.checkedKey !== undefined &&
      value.lighthouse.checkedKey !== null &&
      (typeof value.lighthouse.checkedKey !== 'boolean' ||
        value.lighthouse.checkedKey !== value.lighthouse.hasKey ||
        (value.lighthouse.door === 'open') !==
          // No caso do não, quem abre é a resposta à pergunta testada; no Farol, a chave.
          (typeof value.lighthouse.checkedNot === 'boolean'
            ? lighthouseDoorAnswer(value.lighthouse.checkedKey, value.lighthouse.checkedNot)
            : value.lighthouse.checkedKey)))
  )
    return false
  if (
    !isRecord(value.collection) ||
    !bool(value.collection.remember) ||
    !bool(value.collection.keyPresent) ||
    !bool(value.collection.hasKey) ||
    !bool(value.collection.collectedThisRound) ||
    !['near', 'touching', 'away'].includes(value.collection.position as string) ||
    (value.collection.keyPresent &&
      (value.collection.hasKey || value.collection.collectedThisRound))
  )
    return false
  if (!isSceneCoinCounter(value.coins)) return false
  if (!isSceneTwoPieces(value.pieces)) return false
  if (!isSceneTimedBridge(value.bridge)) return false
  if (!isSceneSymbolSequence(value.sequence)) return false
  if (!isSceneLighthouseWalk(value.walk)) return false
  const position = value.keyPosition
  const validPosition = (point: unknown) =>
    isRecord(point) &&
    (['x', 'y'] as const).every(
      (axis) =>
        typeof point[axis] === 'number' &&
        Number.isInteger(point[axis]) &&
        point[axis] >= LIGHTHOUSE_POSITION[axis].min &&
        point[axis] <= LIGHTHOUSE_POSITION[axis].max,
    )
  if (!validPosition(position) || !isRecord(position)) return false
  if (position.before !== null) {
    if (!validPosition(position.before) || !isRecord(position.before)) return false
    // Um gesto muda exatamente um eixo. O outro permanece igual.
    if ((position.x === position.before.x) === (position.y === position.before.y)) return false
  }
  if (!isSceneOnce(value.once)) return false
  if (!isSceneFixedRead(value.fixedRead)) return false
  if (!isSceneCollisionPair(value.collisionPair)) return false
  if (!isSceneInvincibility(value.invincibility)) return false
  if (!isSceneNumberLine(value.numberLine)) return false
  if (!isSceneUniqueNames(value.uniqueNames)) return false
  if (!isSceneMotionAmount(value.motionAmount)) return false
  if (!isSceneTwoClocks(value.twoClocks)) return false
  if (!isSceneCopies(value.copies)) return false
  if (!isSceneSkinGame(value.skinGame)) return false
  if (!isSceneScoreGoal(value.scoreGoal)) return false
  if (!isSceneTimedShield(value.timedShield)) return false
  if (!isSceneSpreadShot(value.spreadShot)) return false
  if (!isSceneEnemyFire(value.enemyFire)) return false
  if (!isSceneBossHealth(value.bossHealth)) return false
  if (!isSceneWeaponSwap(value.weaponSwap)) return false
  // ⭐ As cenas `jeito-*` (29/11/2026): a régua de cada grupo mora no arquivo da cena.
  if (!jeitoEstadosValidos(value)) return false
  const { evidence, world, flight, sound, crowd, match, contact, speed, place, description } = value
  const { stage, render, animation, mirror, pixels, sheet, lifeline } = value
  const { drive, input, box, hunt, blueprint, view, hit, weapon, sight, walkPad, grid } = value
  const { nursery, brains, machines, circles, space, orbit, model, ray, ink, light, clock } = value
  if (!isRecord(evidence) || !isRecord(world) || !isRecord(flight) || !isRecord(sound)) return false
  if (!isRecord(crowd) || !isRecord(match) || !isRecord(contact) || !isRecord(speed)) return false
  if (!isRecord(place) || !isRecord(description)) return false
  if (!isRecord(stage) || !isRecord(render)) return false
  if (!isRecord(animation) || !isRecord(mirror) || !isRecord(pixels)) return false
  if (!isRecord(sheet) || !isRecord(lifeline)) return false
  if (!isRecord(drive) || !isRecord(input) || !isRecord(box) || !isRecord(hunt)) return false
  if (!isRecord(blueprint) || !isRecord(view) || !isRecord(hit) || !isRecord(weapon)) return false
  if (!isRecord(sight) || !isRecord(walkPad) || !isRecord(grid)) return false
  if (!isRecord(nursery) || !isRecord(brains) || !isRecord(machines) || !isRecord(circles))
    return false
  if (!isRecord(space) || !isRecord(orbit) || !isRecord(model) || !isRecord(ray)) return false
  if (!isRecord(ink) || !isRecord(light)) return false
  if (typeof value.caption !== 'string' || value.caption.length > 500) return false
  if (!num(evidence.actions) || !num(evidence.hints)) return false
  if (!strings(evidence.discoveries, 40)) return false
  if (!Array.isArray(evidence.observations) || evidence.observations.length > 30) return false
  if (!evidence.observations.every(isSceneObservation)) return false
  if (!bool(world.created) || !bool(world.drawn) || !bool(world.front)) return false
  if (!bool(flight.gravity) || !bool(flight.atGravity)) return false
  if (!num(flight.force) || !num(flight.y) || !num(flight.atForce) || !num(flight.peak))
    return false
  if (flight.time !== null && !num(flight.time)) return false
  if (!bool(sound.onJump) || !num(sound.count) || !num(sound.jumps)) return false
  if (!isCorreDinoExtra(flight, sound, crowd, match)) return false
  if (!isCorreDinoSegundaMetade(value)) return false
  if (!isNucleoLote5(value)) return false
  if (!bool(crowd.timer) || !bool(crowd.cleanup)) return false
  // ⚠️ `interval` PRECISA de faixa, não só de ser finito: com 0 o motor faz
  // `Math.floor(x / 0) = Infinity` e o laço de nascimento trava a aba da criança até
  // estourar a memória. Pelo jogo o campo só chega pela ação `interval` (0,5 a 2), então
  // este validador é a única barreira para um checkpoint corrompido.
  if (!between(crowd.interval, SCENE_LIMITS.interval.min, SCENE_LIMITS.interval.max)) return false
  if (!between(crowd.remainder, 0, SCENE_LIMITS.interval.max)) return false
  if (!num(crowd.born) || !num(crowd.removed) || !num(crowd.elapsed)) return false
  // ⚠️ O teto precisa caber no que o motor PRODUZ. Na cena `spawn` sem o relógio ligado —
  // que é o estado inicial dela, e a lição "em cada quadro nasce outro cacto" — nasce um
  // cacto a cada 1/30 s: dois segundos de brincadeira já dão 60. O motor limpa em
  // `x >= -480`, o que limita o vivo a 288.
  if (!Array.isArray(crowd.cacti) || crowd.cacti.length > 320) return false
  if (
    !crowd.cacti.every(
      (c) =>
        isRecord(c) && num(c.id) && num(c.x) && num(c.velocity) && (c.y === undefined || num(c.y)),
    )
  )
    return false
  if (crowd.fallFrames !== undefined && !between(crowd.fallFrames, 0, 10000)) return false
  if (crowd.fallBaseline !== undefined && !between(crowd.fallBaseline, 0, 300)) return false
  if (crowd.fallComparison !== undefined && !between(crowd.fallComparison, 0, 300)) return false
  if (!bool(match.guarded) || !bool(match.touch) || !bool(match.restartConnected)) return false
  // Campos ausentes só são legados antes de estas descobertas existirem.
  if (evidence.discoveries.includes('fill-ignores-mirror') && mirror.filled === undefined)
    return false
  if (evidence.discoveries.includes('same-frames') && animation.sameFrames === undefined)
    return false
  if (match.scoreClock === 'frame' && match.scoreFrameTicks === undefined) return false
  if (
    match.scoreClock !== undefined &&
    match.scoreClock !== 'loose' &&
    match.scoreClock !== 'frame' &&
    match.scoreClock !== 'second'
  )
    return false
  if (
    match.scoreFrameTicks !== undefined &&
    (!num(match.scoreFrameTicks) || match.scoreFrameTicks < 0)
  )
    return false
  if (match.screen !== 'start' && match.screen !== 'playing' && match.screen !== 'end') return false
  if (!num(match.points) || !num(match.clockRemainder) || !num(match.scoreIdle)) return false
  if (!num(contact.distance) || !num(contact.width)) return false
  if (!bool(speed.limited) || !num(speed.base) || !num(speed.ticks)) return false
  if (!isRecord(speed.samples)) return false
  if (!num(speed.samples.x) || !num(speed.samples.velocity)) return false
  if (!numbers(speed.samples.positions, 12) || !numbers(speed.samples.velocities, 12)) return false
  // ⚠️ O endereço vem com FAIXA, não só finito: ele é desenhado direto no palco, e um x de um
  // milhão num checkpoint corrompido tiraria o sprite da tela sem erro nenhum.
  // ⚠️ Desde o lote 5 a faixa é a da TELA DO CASO (`place.width`/`height`), que vai até 800 × 480.
  const { stageWidth, stageHeight } = SCENE_LIMITS
  if (!between(place.width, stageWidth.min, stageWidth.max)) return false
  if (!between(place.height, stageHeight.min, stageHeight.max)) return false
  if (!between(place.x, 0, place.width) || !between(place.y, 0, place.height)) return false
  if (!between(place.fromX, 0, place.width)) return false
  if (!between(place.fromY, 0, place.height)) return false
  if (typeof description.text !== 'string' || description.text.length > SCENE_LIMITS.describe.max)
    return false
  if (typeof description.heard !== 'string' || description.heard.length > 260) return false
  if (typeof description.said !== 'string' || description.said.length > 260) return false
  if (!bool(description.heardEmpty) || !num(description.listens)) return false
  if (!between(stage.width, stageWidth.min, stageWidth.max)) return false
  if (!between(stage.height, stageHeight.min, stageHeight.max)) return false
  if (!bool(stage.border) || !num(stage.tried)) return false
  if (!bool(render.loop) || !bool(render.erase) || !bool(render.empty)) return false
  if (!num(render.frames) || !num(render.trail)) return false
  if (!between(render.x, 0, SCENE_LIMITS.placeX.max)) return false
  if (!numbers(render.drawn, DRAW_LOOP_LANE.places)) return false
  if (!isArtState(animation, mirror, pixels, sheet, lifeline)) return false
  if (!isCoreState({ drive, input, box, hunt, blueprint, view, hit, weapon, sight, walkPad, grid }))
    return false
  return isEngineState({
    nursery,
    brains,
    machines,
    circles,
    space,
    orbit,
    model,
    ray,
    ink,
    light,
    clock,
  })
}

/**
 * Os dez grupos do motor, do 3D e do ateliê, e o relógio. Mesma régua: campo a campo, com faixa.
 *
 * ⚠️ A sobra do relógio é uma FRAÇÃO de quadro: fora de [0, 1] é retrato adulterado, e uma sobra
 * enorme despejaria centenas de quadros no próximo passo. ⚠️ Um retrato gravado com a sobra em
 * SEGUNDOS (a primeira versão do lote 4, nunca publicada) continua valendo sem conversão: a sobra
 * dele é menor que `1 / fps`, então lida como fração ela só atrasa o próximo quadro, e uma vez.
 */
function isEngineState(g: Record<string, unknown>): boolean {
  const L = SCENE_LIMITS
  if (!isRecord(g.clock) || !between(g.clock.carry, 0, 1)) return false
  if (!isMotorE3DExtra(g)) return false
  const nursery = g.nursery as Record<string, unknown>
  if (!num(nursery.alive) || !num(nursery.created) || !num(nursery.ticks)) return false
  if (!bool(nursery.recycling)) return false
  const brains = g.brains as Record<string, unknown>
  const ESTADOS = ['parado', 'mirar', 'atirar', 'recarregar']
  if (!Array.isArray(brains.states) || brains.states.length !== 3) return false
  if (!brains.states.every((e) => typeof e === 'string' && ESTADOS.includes(e))) return false
  if (!num(brains.ticks)) return false
  const machines = g.machines as Record<string, unknown>
  if (machines.mode !== 'frames' && machines.mode !== 'seconds') return false
  if (!between(machines.fastX, L.machineX.min, L.machineX.max)) return false
  if (!between(machines.slowX, L.machineX.min, L.machineX.max)) return false
  if (!num(machines.elapsed)) return false
  const circles = g.circles as Record<string, unknown>
  if (!between(circles.distance, L.centers.min, L.centers.max)) return false
  if (!between(circles.a, L.radius.min, L.radius.max)) return false
  if (!between(circles.b, L.radius.min, L.radius.max)) return false
  if (!bool(circles.touched)) return false
  const space = g.space as Record<string, unknown>
  if (!between(space.x, L.spaceX.min, L.spaceX.max)) return false
  if (!between(space.y, L.spaceY.min, L.spaceY.max)) return false
  if (!between(space.z, L.spaceZ.min, L.spaceZ.max)) return false
  if (!strings(space.moved, 3)) return false
  const orbit = g.orbit as Record<string, unknown>
  if (!between(orbit.yaw, L.yaw.min, L.yaw.max)) return false
  if (!between(orbit.pitch, L.pitch.min, L.pitch.max)) return false
  if (!num(orbit.fewest) || !bool(orbit.returned)) return false
  const model = g.model as Record<string, unknown>
  if (!between(model.yaw, L.yaw.min, L.yaw.max)) return false
  const ray = g.ray as Record<string, unknown>
  if (!between(ray.x, L.pointX.min, L.pointX.max)) return false
  if (!between(ray.y, L.pointY.min, L.pointY.max)) return false
  if (!num(ray.hit) || !numbers(ray.hits, 6)) return false
  const ink = g.ink as Record<string, unknown>
  if (!bool(ink.fill) || !bool(ink.stroke) || !strings(ink.seen, 4)) return false
  const light = g.light as Record<string, unknown>
  if (light.side !== 'left' && light.side !== 'right') return false
  return bool(light.shade) && strings(light.sides, 2)
}

/**
 * Os onze grupos do núcleo do Iniciante 2D.
 *
 * ⚠️ Mesma régua dos outros: campo a campo, com FAIXA onde o número é desenhado no palco. Um
 * checkpoint corrompido com `heroX` de um milhão tiraria o herói do mapa sem erro nenhum.
 */
function isCoreState(g: Record<string, unknown>): boolean {
  const L = SCENE_LIMITS
  const drive = g.drive as Record<string, unknown>
  if (!between(drive.vx, L.velocity.min, L.velocity.max)) return false
  if (!between(drive.vy, L.velocity.min, L.velocity.max)) return false
  // ⚠️ Com FAIXA, e não só "é número": estes quatro são desenhados direto no palco, e é a
  // mesma justificativa que o arquivo já escreve para o `place` e para o `view.heroX`.
  // ⚠️ `driveX`/`driveY` (lote 5): a cena desenha a faixa FORA da tela, à direita e acima.
  if (!between(drive.x, L.driveX.min, L.driveX.max)) return false
  if (!between(drive.y, L.driveY.min, L.driveY.max)) return false
  if (!between(drive.fromX, L.driveX.min, L.driveX.max)) return false
  if (!between(drive.fromY, L.driveY.min, L.driveY.max)) return false
  if (!between(drive.anchorX, L.driveX.min, L.driveX.max)) return false
  if (!between(drive.anchorY, L.driveY.min, L.driveY.max)) return false
  if (!num(drive.ticks)) return false
  const input = g.input as Record<string, unknown>
  if (!bool(input.holding) || !num(input.presses)) return false
  if (!between(input.pressX, L.placeX.min, L.placeX.max)) return false
  if (!between(input.holdX, L.placeX.min, L.placeX.max)) return false
  if (!num(input.ticks)) return false
  const box = g.box as Record<string, unknown>
  if (!between(box.value, L.boxValue.min, L.boxValue.max) || !bool(box.shown)) return false
  if (!num(box.changes)) return false
  const hunt = g.hunt as Record<string, unknown>
  if (!numbers(hunt.distances, 3) || (hunt.distances as number[]).length !== 3) return false
  if (!numbers(hunt.looked, 3) || !num(hunt.chosen) || !bool(hunt.auto) || !num(hunt.ticks))
    return false
  const blueprint = g.blueprint as Record<string, unknown>
  if (!between(blueprint.speed, L.typeSpeed.min, L.typeSpeed.max)) return false
  if (!between(blueprint.life, L.typeLife.min, L.typeLife.max)) return false
  if (!num(blueprint.born) || !num(blueprint.edits)) return false
  const view = g.view as Record<string, unknown>
  if (!between(view.heroX, L.worldX.min, L.worldX.max)) return false
  if (!bool(view.follow) || !bool(view.wasLost)) return false
  const hit = g.hit as Record<string, unknown>
  if (!between(hit.distance, L.approach.min, L.approach.max)) return false
  if (!num(hit.damage) || !bool(hit.touching) || !bool(hit.away)) return false
  const weapon = g.weapon as Record<string, unknown>
  if (!between(weapon.seconds, L.recharge.min, L.recharge.max)) return false
  if (!num(weapon.ready) || !num(weapon.shots) || !num(weapon.refused)) return false
  const sight = g.sight as Record<string, unknown>
  if (!between(sight.targetX, L.aimX.min, L.aimX.max)) return false
  if (!between(sight.targetY, L.aimY.min, L.aimY.max)) return false
  if (!bool(sight.chasing) || !num(sight.shotX) || !num(sight.shotY)) return false
  const walkPad = g.walkPad as Record<string, unknown>
  if (![-1, 0, 1].includes(walkPad.dx as number)) return false
  if (![-1, 0, 1].includes(walkPad.dy as number)) return false
  if (!bool(walkPad.even) || !num(walkPad.distance) || !num(walkPad.best)) return false
  const grid = g.grid as Record<string, unknown>
  if (!Array.isArray(grid.rows) || grid.rows.length !== 6) return false
  if (!grid.rows.every((r) => typeof r === 'string' && /^[.#o]{10}$/.test(r))) return false
  return num(grid.edits)
}

/**
 * Os campos do lote 5 do Raio-X no motor e no 3D (`pool`, `entity-state`, `delta-time`, `mesh`). Em
 * função própria pela mesma razão do `isArtState`. ⚠️ A travessia com FAIXA: o palco desenha o cacto
 * pela fração dela, e um número fora punha o cacto fora da tela sem erro nenhum.
 */
function isMotorE3DExtra(g: Record<string, unknown>): boolean {
  const nursery = g.nursery as Record<string, unknown>
  if (!num(nursery.onScreen) || nursery.onScreen < 0) return false
  if (!between(nursery.progress, 0, POOL_CROSSING - 1)) return false
  if (!['nada', 'novo', 'voltou'].includes(nursery.last as string)) return false
  const brains = g.brains as Record<string, unknown>
  if (!bool(brains.shared)) return false
  const machines = g.machines as Record<string, unknown>
  if (!num(machines.fastFrames) || machines.fastFrames < 0) return false
  if (!num(machines.slowFrames) || machines.slowFrames < 0) return false
  const model = g.model as Record<string, unknown>
  return MESH_LEVELS.some((n) => n === model.see) && bool(model.sawHalf)
}

/**
 * Os campos do lote 5 do Raio-X na segunda metade do Corre Dino e nos números. Em função própria pela
 * mesma razão do `isArtState`. ⚠️ Listas com o MESMO tamanho que o motor produz: a fileira do placar
 * tem 3 telas, o sorteio 7 lugares e o rastro até `VELOCITY_TRAIL_MAX` pontinhos.
 */
function isCorreDinoSegundaMetade(g: Record<string, unknown>): boolean {
  const L = SCENE_LIMITS
  const match = g.match as Record<string, unknown>
  if (match.gardenRound !== undefined && match.gardenRound !== 1 && match.gardenRound !== 2)
    return false
  if (match.gardenChosen !== undefined && match.gardenChosen !== 0 && match.gardenChosen !== 1)
    return false
  if (
    match.gardenFound !== undefined &&
    (!Array.isArray(match.gardenFound) ||
      match.gardenFound.length > 2 ||
      !match.gardenFound.every((id) => id === 0 || id === 1) ||
      new Set(match.gardenFound).size !== match.gardenFound.length)
  )
    return false
  if (match.counterUpdate !== undefined) {
    const u = match.counterUpdate
    if (
      !isRecord(u) ||
      !['initial', 'add', 'empty', 'repeat', 'reset'].includes(u.kind as string) ||
      !Number.isInteger(u.before) ||
      !Number.isInteger(u.after) ||
      (u.before as number) < 0 ||
      (u.before as number) > 3 ||
      (u.after as number) < 0 ||
      (u.after as number) > 3
    )
      return false
  }
  if (!numbers(match.seen, 3) || match.seen.length !== 3 || !num(match.cleared)) return false
  if (
    match.foundIds !== undefined &&
    (!Array.isArray(match.foundIds) ||
      match.foundIds.length > 3 ||
      !match.foundIds.every((id) => id === 0 || id === 1 || id === 2) ||
      new Set(match.foundIds).size !== match.foundIds.length)
  )
    return false
  const speed = g.speed as Record<string, unknown>
  if (
    !numbers(speed.spots, 61) ||
    (speed.spots.length !== RANDOM_SPOTS.count && speed.spots.length !== 61)
  )
    return false
  if (
    speed.fallingY !== undefined &&
    (typeof speed.fallingY !== 'number' ||
      !Number.isFinite(speed.fallingY) ||
      speed.fallingY < -30 ||
      speed.fallingY > 300)
  )
    return false
  const crowd = g.crowd as Record<string, unknown>
  if (!Array.isArray(crowd.cacti)) return false
  if (!crowd.cacti.every((c) => !isRecord(c) || c.base === undefined || num(c.base))) return false
  const lifeline = g.lifeline as Record<string, unknown>
  if (!num(lifeline.shots) || !['nada', 'tiro', 'batida'].includes(lifeline.last as string))
    return false
  const box = g.box as Record<string, unknown>
  if (!bool(box.created)) return false
  const drive = g.drive as Record<string, unknown>
  if (!num(drive.steps)) return false
  const naFaixa = (lista: unknown, min: number, max: number) =>
    numbers(lista, VELOCITY_TRAIL_MAX) && lista.every((v) => v >= min && v <= max)
  return (
    naFaixa(drive.trailX, L.driveX.min, L.driveX.max) &&
    naFaixa(drive.trailY, L.driveY.min, L.driveY.max) &&
    naFaixa(drive.prevX, L.driveX.min, L.driveX.max) &&
    naFaixa(drive.prevY, L.driveY.min, L.driveY.max)
  )
}

/**
 * Os campos do lote 5 do Raio-X no núcleo do Iniciante 2D (`hold-vs-press`, `group-loop`,
 * `enemy-type`, `contact`, `cooldown`, `aim`, `diagonal`, `tilemap`). Em função própria pela mesma
 * razão do `isArtState`. ⚠️ Com FAIXA onde o número é desenhado, e listas com o MESMO teto que o
 * motor corta (`ENEMY_MAX_CACTI`, `COOLDOWN_SHOT.max`, três fantasmas, uma marca por casa do mapa).
 */
function isNucleoLote5(g: Record<string, unknown>): boolean {
  const L = SCENE_LIMITS
  const input = g.input as Record<string, unknown>
  const pista = HOLD_LANE.start + (HOLD_LANE.places - 1) * HOLD_LANE.step
  if (!between(input.pressFrom, 0, pista) || !between(input.holdFrom, 0, pista)) return false
  if (!num(input.pressSteps) || !num(input.holdSteps)) return false
  const hunt = g.hunt as Record<string, unknown>
  if (!bool(hunt.blind)) return false
  // Consertos do review da onda B do lote 5: o laço conta quadros, e cada régua guarda a foto medida.
  if (!num(hunt.loopTicks) || !numbers(hunt.measured, 3) || hunt.measured.length !== 3) return false
  const blueprint = g.blueprint as Record<string, unknown>
  if (!bool(blueprint.copy) || !bool(blueprint.pending)) return false
  if (!num(blueprint.ticks) || !num(blueprint.seq) || !num(blueprint.editSeq)) return false
  if (!Array.isArray(blueprint.cacti) || blueprint.cacti.length > ENEMY_MAX_CACTI) return false
  const cactoValido = (c: unknown) =>
    isRecord(c) &&
    num(c.id) &&
    num(c.seq) &&
    between(c.x, -60, 540) &&
    between(c.speed, L.typeSpeed.min, L.typeSpeed.max) &&
    between(c.life, L.typeLife.min, L.typeLife.max)
  if (!blueprint.cacti.every(cactoValido)) return false
  const hit = g.hit as Record<string, unknown>
  for (const campo of ['top', 'bottom', 'topTouch', 'bottomTouch'])
    if (!between(hit[campo], 0, CONTACT_HEARTS)) return false
  if (!num(hit.frames) || !num(hit.touches)) return false
  const weapon = g.weapon as Record<string, unknown>
  if (!num(weapon.time) || !num(weapon.refusedAt)) return false
  if (!numbers(weapon.bullets, COOLDOWN_SHOT.max)) return false
  if (!weapon.bullets.every((b) => b >= 0 && b <= COOLDOWN_SHOT.end)) return false
  if (!numbers(weapon.shotTimes, 3)) return false
  const sight = g.sight as Record<string, unknown>
  if (!bool(sight.flying) || !bool(sight.aimed)) return false
  if (!between(sight.bulletX, -40, L.aimX.max + 40)) return false
  if (!between(sight.bulletY, -40, L.aimY.max + 40)) return false
  if (!num(sight.bulletVX) || !num(sight.bulletVY)) return false
  if (!['nada', 'acertou', 'errou'].includes(sight.result as string)) return false
  const walkPad = g.walkPad as Record<string, unknown>
  if (!between(walkPad.x, -60, 60) || !between(walkPad.y, -60, 60)) return false
  if (!['nada', 'reto', 'diagonal', 'corrigida'].includes(walkPad.last as string)) return false
  if (!num(walkPad.strides) || !Array.isArray(walkPad.ghosts) || walkPad.ghosts.length > 3)
    return false
  const fantasmaValido = (f: unknown) =>
    isRecord(f) &&
    ['reto', 'diagonal', 'corrigida'].includes(f.kind as string) &&
    between(f.x, -60, 60) &&
    between(f.y, -60, 60)
  if (!walkPad.ghosts.every(fantasmaValido)) return false
  const grid = g.grid as Record<string, unknown>
  // ⚠️ A marca é da CASA desde os consertos do review da onda B do lote 5 (`#3:4`, uma por casa); a
  // de antes (`#3`) continua aceita, senão uma sessão guardada deixaria de abrir.
  if (!strings(grid.marks, TILEMAP_MARKS_MAX) || !grid.marks.every((m) => TILEMAP_MARK.test(m)))
    return false
  return between(grid.lastRow, -1, L.mapRow.max) && between(grid.lastCol, -1, L.mapCol.max)
}

/**
 * Os campos do lote 5 do Raio-X nos grupos de nascença (Corre Dino, primeira metade). Em função
 * própria pela mesma razão do `isArtState`. ⚠️ As listas com o MESMO teto que o motor corta
 * (`SOUND_BEATS_MAX`, `START_TRIES_MAX`): teto maior aqui deixaria um retrato adulterado crescer, e
 * menor recusaria o que o próprio motor produz.
 */
function isCorreDinoExtra(
  flight: Record<string, unknown>,
  sound: Record<string, unknown>,
  crowd: Record<string, unknown>,
  match: Record<string, unknown>,
): boolean {
  if (!num(flight.base) || !num(flight.before) || !num(flight.beforeForce)) return false
  if (!Array.isArray(sound.beats) || sound.beats.length > SOUND_BEATS_MAX) return false
  if (!sound.beats.every((b) => isRecord(b) && bool(b.pulo) && bool(b.som))) return false
  if (!num(crowd.untimedBorn) || !num(crowd.untimedSeconds)) return false
  if (!Array.isArray(match.tries) || match.tries.length > START_TRIES_MAX) return false
  return match.tries.every(
    (t) => isRecord(t) && (t.input === 'key' || t.input === 'tap') && bool(t.began),
  )
}

/**
 * Os cinco grupos de desenho e de vidas. Em função própria porque `isSceneState` já estava no
 * limite de tamanho que o Biome aceita, e porque eles entram e saem juntos.
 */
function isArtState(
  animation: Record<string, unknown>,
  mirror: Record<string, unknown>,
  pixels: Record<string, unknown>,
  sheet: Record<string, unknown>,
  lifeline: Record<string, unknown>,
): boolean {
  const L = SCENE_LIMITS
  // ⚠️ O quadro é 1 ou 2, e não "um número qualquer": o palco desenha o que estiver aqui, e
  // um 7 vindo de um retrato adulterado deixaria a cena sem desenho nenhum.
  if (animation.frame !== 1 && animation.frame !== 2) return false
  if (!bool(animation.playing) || !bool(animation.onion)) return false
  if (animation.sameFrames !== undefined && !bool(animation.sameFrames)) return false
  if (!between(animation.rate, L.rate.min, L.rate.max)) return false
  if (!between(animation.shift, L.shift.min, L.shift.max)) return false
  if (!num(animation.swaps) || !num(animation.elapsed)) return false
  if (!bool(mirror.on)) return false
  if (pixels.kind !== 'pixel' && pixels.kind !== 'vector') return false
  if (!between(pixels.zoom, L.zoom.min, L.zoom.max)) return false
  if (!between(sheet.cell, L.cell.min, L.cell.max)) return false
  if (!between(sheet.size, L.sprite.min, L.sprite.max)) return false
  // ⚠️ Os VALORES dos recortes, e não só a quantidade: um recorte 99 vindo de retrato adulterado
  // não desenha nada na folha de quatro pedaços.
  if (!numbers(sheet.cuts, 4)) return false
  if (!sheet.cuts.every((c) => c >= L.cell.min && c <= L.cell.max)) return false
  if (!isAtelieExtra(mirror, sheet)) return false
  if (!bool(lifeline.onHit) || !bool(lifeline.scoring)) return false
  if (!between(lifeline.lives, 0, 3)) return false
  if (!num(lifeline.points) || !num(lifeline.hits)) return false
  return between(lifeline.remainder, 0, 1)
}

/**
 * Os campos do ateliê do lote 5 do Raio-X (`mirror.axis`, `mirror.marks`, `sheet.width`). ⚠️ As
 * marcas pela MESMA régua que o palco desenha (`MARCA_DO_PAPEL`) e com o MESMO teto que o motor corta
 * (`MARCAS_NO_PAPEL`): uma marca que ninguém sabe desenhar não entra no retrato.
 */
function isAtelieExtra(mirror: Record<string, unknown>, sheet: Record<string, unknown>): boolean {
  if (mirror.axis !== 'x' && mirror.axis !== 'y' && mirror.axis !== 'xy') return false
  if (mirror.filled !== undefined && !bool(mirror.filled)) return false
  if (!strings(mirror.marks, MARCAS_NO_PAPEL)) return false
  if (!mirror.marks.every((m) => MARCA_DO_PAPEL.test(m))) return false
  for (const contador of [mirror.strokes, mirror.copies])
    if (!between(contador, 0, GESTOS_NO_PAPEL) || !Number.isInteger(contador)) return false
  if (typeof sheet.loaded !== 'boolean') return false
  return SHEET_CROP_WIDTHS.some((w) => w === sheet.width)
}

function isSceneObservation(value: unknown): value is SceneObservation {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length > 80) return false
  if (typeof value.label !== 'string' || value.label.length > 500) return false
  if (value.screen !== 'start' && value.screen !== 'playing' && value.screen !== 'end') return false
  if (!bool(value.gravity) || !bool(value.front) || !bool(value.collision)) return false
  return (
    num(value.height) &&
    num(value.force) &&
    num(value.distance) &&
    num(value.width) &&
    num(value.points) &&
    num(value.stored) &&
    num(value.visible) &&
    num(value.base) &&
    num(value.x) &&
    num(value.velocity)
  )
}
