import { type SceneId, STAGE_TARGET, TIMED_BRIDGE, TIMED_SHIELD } from './actions'

import { castText, decimal, numero, quantos, type SceneCast, sceneCenario } from './cast'
import type { SceneCenarioId } from './cenario'
import { PARADA_DO_SALTO, sceneDescriptionSays, TOPO_DO_SALTO } from './engine'
import { JEITO_CENAS } from './jeito'
import { isJeitoSceneId } from './jeito/ids'

import { emCamadas, type ScenePilha } from './pilha'
import {
  bossHealthCanAdvance,
  bossHealthDown,
  enemyFireOver,
  enemyFirePlace,
  enemyFireX,
  HITBOX_DINO_SIZE,
  lighthouseWalkGone,
  numberLineAnswer,
  SCREEN_READER_EMPTY,
  type SceneState,
  sceneAreaPercent,
  sceneCactiOnScreen,
  sceneContact,
  sceneDrawingsGap,
  spreadShotHits,
  timedShieldOver,
} from './state'

/** "2, 5, 8 e 11": os segundos das pedras do escudo temporário, como a criança lê. */
const ROCHAS_DO_ESCUDO = `${TIMED_SHIELD.rocks.slice(0, -1).join(', ')} e ${TIMED_SHIELD.rocks.at(-1)}`

/**
 * O que a cena DIZ de si mesma: a faixa de estado e a frase da situação.
 *
 * Dois buracos de ensino, um arquivo só.
 *
 * ⚠️ O primeiro é a faixa. Os números que a criança vai digitar no bloco do Estúdio — o x, o
 * impulso, o limite, o placar — não apareciam em lugar nenhum do palco: ela mexia num controle e
 * via o desenho mudar, mas nada ligava o VALOR ao que aconteceu. O Brilliant põe esse par acima
 * da cena (`truckX = 7 · deliveryY = ?`) e é o elo que faltava aqui.
 *
 * ⚠️ O segundo é a frase. O player caía em "Siga a missão e observe o resultado" sempre que o
 * motor não tinha escrito um `state.caption` para AQUELA ação — o que acontece na maioria das
 * cenas, porque o `caption` nasce de ações pontuais (saltar, avançar o relógio, sortear) e não
 * do estado. A frase genérica é a mesma nas catorze cenas e não diz nada sobre o que está na
 * tela agora. Aqui ela descreve a SITUAÇÃO, sempre derivada do estado.
 *
 * Fica no core, e não no player, porque é conteúdo pedagógico: a mesma frase precisa valer para
 * o aluno, para o ensaio do admin e para qualquer superfície que venha depois — e porque assim
 * ela é testável sem navegador.
 */

/** Um par nome/valor da faixa. O `tone` diz qual papel a medida tem na descoberta. */
export interface SceneReading {
  /** Como a criança chama a coisa. Nunca o nome do campo. */
  label: string
  /** Já formatado para leitura: a faixa não faz conta nem arredonda depois. */
  value: string
  /**
   * `a` e `b` são o PAR de comparação da cena (as mesmas cores do desenho: A azul, B laranja);
   * `plain` é medida de apoio; `alert` é o estado que a cena quer que salte aos olhos.
   * ⚠️ `leaf` (consertos do review da onda B do lote 5) é o verde do eixo y: na `axis-z` cada número
   * veste a cor do SEU eixo (x vermelho `alert`, y verde `leaf`, z azul `a`, as do Estúdio), e a faixa
   * pintava o x de azul e o y de laranja, brigando com o desenho.
   */
  tone: 'a' | 'b' | 'plain' | 'alert' | 'leaf'
}

/**
 * Ligado ou desligado, concordando com o RÓTULO.
 *
 * ⚠️ O gênero é obrigatório no call site de propósito: a versão sem ele só sabia o feminino, e a
 * faixa dizia "som no salto desligada", "começar por toque desligada", "laço desligada" e
 * "raio-X desligada". Quem sabe o gênero do rótulo é quem escreve o rótulo, ao lado dele.
 */
const liga = (on: boolean, genero: 'm' | 'f') =>
  genero === 'm' ? (on ? 'ligado' : 'desligado') : on ? 'ligada' : 'desligada'

/**
 * Quantos Dinos a tela do `draw-loop` mostra AGORA. Zero quando a limpeza apagou e ninguém
 * desenhou (`render.empty`).
 *
 * ⚠️ EXPORTADA porque o palco precisa do MESMO número que a faixa escreve: foi a divergência
 * entre os dois (o palco desenhava o Dino, a tela estava vazia) que motivou o campo. O número é o
 * tamanho de `render.drawn` (onde cada desenho está), a mesma lista que o palco desenha.
 */
export function drawLoopOnScreen(state: SceneState): number {
  // ⚠️ Desde o lote 5 a tela guarda ONDE cada desenho está (`render.drawn`), e o número é o tamanho
  // dessa lista: a faixa e o palco contam a mesma coisa que o palco desenha.
  return state.render.drawn.length
}

/**
 * O que a ÚLTIMA escuta com frase diz (lote 5 do Raio-X): os dois selos do painel do leitor e da
 * faixa ("diz o que fazer", "diz como jogar"). `null` antes de ela ouvir uma frase.
 *
 * ⚠️ Mede o que foi OUVIDO (`said`), e não o que está escrito agora: é "Ouvir a tela" que conta a
 * frase, como no motor. Escrever sem ouvir não acende selo nenhum.
 */
export function screenReaderSays(state: SceneState): { goal: boolean; control: boolean } | null {
  const { said } = state.description
  if (!said || said === SCREEN_READER_EMPTY) return null
  return sceneDescriptionSays(said.replace(/^Tela do jogo\.\s*/, ''))
}
/**
 * ⚠️ A segunda cópia da régua das faces do cubo (`faces`) SAIU daqui no lote 2 do Raio-X
 * (16/09/2026): a faixa e a frase deixaram de dizer quantas cores a câmera vê, porque contar é a
 * tarefa da criança. A régua única é a do motor (`facesAVista`), que o palco também usa.
 */
const TELA: Record<string, string> = { start: 'Início', playing: 'Jogando', end: 'Fim' }
/** Onde a partida está, como começo de frase. */
const ONDE: Record<string, string> = {
  start: 'Na tela de início',
  playing: 'Durante a partida',
  end: 'No fim da partida',
}

/**
 * Os valores vivos da cena, na ordem em que ajudam a entender o que está acontecendo.
 *
 * ⚠️ Máximo de três leituras por cena, de propósito: a faixa é uma linha que a criança varre
 * com os olhos antes de voltar ao palco, não um painel de instrumentos. Quando havia um quarto
 * candidato, ele já estava dito no próprio desenho (a altura tem régua, os cactos se contam).
 */
export function sceneReadout(
  scene: SceneId,
  state: SceneState,
  cast?: SceneCast,
  /** Como a pilha da `layers` se apresenta (`pilha.ts`). Sem ela, a lista de blocos do Estúdio. */
  pilha?: ScenePilha,
  /** O `cenario` declarado na atividade: o reinício da Nave é por Enter, o do Dino por toque. */
  cenario?: SceneCenarioId,
): SceneReading[] {
  // ⚠️ O VALOR também passa pelo elenco, não só o rótulo: em `layers` o valor É o nome do
  // personagem ("o Dino", "a floresta"), e vesti-lo pela metade deixava a faixa falando de
  // dois elencos ao mesmo tempo. Achado do full review de 14/09/2026.
  return leituras(scene, state, pilha, sceneCenario(cast, scene, cenario)).map((l) => ({
    ...l,
    label: castText(l.label, cast),
    value: castText(l.value, cast),
  }))
}

function leituras(
  scene: SceneId,
  state: SceneState,
  pilha: ScenePilha | undefined,
  cenario: SceneCenarioId,
): SceneReading[] {
  // ⭐ As cenas `jeito-*` (O Jogo do Meu Jeito, 29/11/2026): a faixa mora no arquivo da cena.
  if (isJeitoSceneId(scene)) return JEITO_CENAS[scene].leituras(state)
  switch (scene) {
    case 'island-3d':
      return [
        {
          label: 'Ponto de vista',
          value:
            state.island3d?.view === 'top'
              ? 'Cima'
              : state.island3d?.view === 'side'
                ? 'Lado'
                : 'Frente',
          tone: 'a',
        },
        {
          label: 'Posição da chave',
          value: state.island3d
            ? `x ${state.island3d.key.x} · y ${state.island3d.key.y} · z ${state.island3d.key.z}`
            : 'Inicial',
          tone: 'b',
        },
      ]
    case 'fixed-vs-read':
      return [
        { label: 'centro x da nave', value: String(state.fixedRead.heroX), tone: 'a' },
        {
          label: 'x do tiro',
          value: state.fixedRead.source === 'fixed' ? 'número 400' : 'ler centro x',
          tone: 'b',
        },
        { label: 'marcas', value: String(state.fixedRead.marks.length), tone: 'plain' },
      ]
    case 'collision-pair':
      return [
        { label: 'pedras no grupo', value: String(state.collisionPair.rocks.length), tone: 'a' },
        { label: 'tiros no grupo', value: String(state.collisionPair.shots.length), tone: 'b' },
        { label: 'quadro', value: String(state.collisionPair.frames), tone: 'plain' },
      ]
    case 'invincibility':
      return [
        { label: 'vidas', value: String(state.invincibility.hearts), tone: 'a' },
        {
          label: 'proteção',
          value: `${state.invincibility.remaining} quadros restando`,
          tone: 'b',
        },
        { label: 'quadro', value: String(state.invincibility.frames), tone: 'plain' },
      ]
    case 'number-line':
      return [
        { label: 'velocidade', value: String(state.numberLine.value), tone: 'a' },
        {
          label: 'pergunta',
          value: `${state.numberLine.value} ${state.numberLine.operator} -9`,
          tone: 'b',
        },
        {
          label: 'resposta',
          value: numberLineAnswer(state.numberLine) ? 'sim ✓' : 'não ✕',
          tone: numberLineAnswer(state.numberLine) ? 'a' : 'alert',
        },
      ]

    case 'copy-vs-original':
      return [
        { label: 'jogo da aula', value: state.copies.lessonColor, tone: 'a' },
        { label: 'arquivo', value: state.copies.fileColor ?? 'ainda não existe', tone: 'plain' },
        { label: 'projeto no Estúdio', value: state.copies.studioColor ?? 'vazio', tone: 'b' },
      ]
    case 'score-goal':
      // ⚠️ Sem "vitória" nem "ainda não": em que acerto ela vem é a descoberta.
      return [
        { label: 'placar', value: String(state.scoreGoal.points), tone: 'a' },
        { label: 'meta', value: String(state.scoreGoal.goal), tone: 'b' },
        {
          label: 'sinal',
          value: state.scoreGoal.op === '>' ? 'maior que' : 'maior ou igual',
          tone: 'plain',
        },
      ]
    case 'timed-shield':
      // ⚠️ Só os números: se a pedra tira vida ou só sai é a descoberta.
      return [
        { label: 'segundo', value: String(state.timedShield.second), tone: 'plain' },
        { label: 'vidas', value: String(state.timedShield.lives), tone: 'a' },
        { label: 'escudo', value: String(state.timedShield.shield), tone: 'b' },
      ]
    case 'spread-shot': {
      // ⚠️ Só os números: onde cada laser chega é a descoberta. O Tiro triplo ligado ou desligado
      // é dito pela frase da situação (e pela faixa da tela livre); a faixa tem três números.
      const sp = state.spreadShot
      return [
        { label: 'lasers no ar', value: String(sp.lasers.length), tone: 'a' },
        { label: 'pedras acertadas', value: String(spreadShotHits(sp).length), tone: 'b' },
        { label: 'desvio', value: String(sp.deviation), tone: 'plain' },
      ]
    }
    case 'enemy-fire': {
      // ⚠️ Só os números e a escolha: de onde o tiro sai e o que o encosto faz são a descoberta.
      const f = state.enemyFire
      return [
        { label: 'tiros no ar', value: String(f.shots.length), tone: 'a' },
        { label: 'vidas', value: String(f.lives), tone: 'b' },
        { label: 'origem', value: f.origin === 'middle' ? 'no meio' : 'na inimiga', tone: 'plain' },
      ]
    }
    case 'boss-health': {
      // ⚠️ Só os números e a escolha: o que o zero faz e quantas vezes o prêmio soma são a descoberta.
      const b = state.bossHealth
      return [
        { label: 'vida do chefão', value: String(b.life), tone: 'a' },
        { label: 'placar', value: String(b.score), tone: 'b' },
        // A escolha com o nome do botão da tela ("Ligada", "Desligada"), como na bancada.
        { label: 'guarda do prêmio', value: b.guard ? 'Ligada' : 'Desligada', tone: 'plain' },
      ]
    }
    case 'weapon-swap': {
      // ⚠️ Só a arma, o plasma e o último tiro: o que o E faz e como cada tiro anda são a descoberta.
      const w = state.weaponSwap
      return [
        { label: 'arma', value: w.weapon, tone: 'a' },
        { label: 'plasma', value: w.unlocked ? 'liberado' : 'trancado', tone: 'b' },
        {
          label: 'quadros até a pedra',
          value: w.shot ? String(w.shot.frames) : '—',
          tone: 'plain',
        },
      ]
    }

    case 'once-vs-always':
      return [
        {
          label: 'ações feitas',
          value: String(Object.values(state.once.fires).reduce((a, b) => a + b, 0)),
          tone: 'b',
        },
      ]
    case 'coordinates':
      // A faixa que a cena inteira existe para criar: o par que ela vai digitar no bloco.
      // ⚠️ Sem "tela 480 por 270": o par nunca mudava e só repetia o que a régua já desenha.
      // ⚠️ A tela só aparece quando o CASO a trocou (lote 5): no Desafio ela é 800 × 480, e é a mesma
      // medida que a criança deixa no bloco "Preparar o jogo".
      return [
        { label: 'x', value: String(state.place.x), tone: 'a' },
        { label: 'y', value: String(state.place.y), tone: 'b' },
        ...(state.place.width !== 480 || state.place.height !== 270
          ? [
              {
                label: 'tela',
                value: `${state.place.width} por ${state.place.height}`,
                tone: 'plain' as const,
              },
            ]
          : []),
      ]
    case 'stage-size':
      return [
        { label: 'largura', value: String(state.stage.width), tone: 'a' },
        { label: 'altura', value: String(state.stage.height), tone: 'b' },
        {
          label: 'borda',
          // "à vista", como o botão da bancada: eram duas palavras para o mesmo estado.
          value: state.stage.border ? 'à vista' : 'escondida',
          tone: state.stage.border ? 'plain' : 'alert',
        },
      ]
    case 'draw-loop':
      // ⚠️⚠️ Os VALORES, e não as chaves (lote 5 do Raio-X): os botões já dizem o próprio estado, e a
      // faixa repetia os dois. O x do Dino é o que faz o "a tela não muda" se ver: o número anda a
      // cada quadro e o desenho, não.
      return [
        { label: 'quadro', value: String(state.render.frames), tone: 'plain' },
        { label: 'x do Dino', value: String(state.render.x), tone: 'a' },
        { label: 'Dinos na tela', value: String(drawLoopOnScreen(state)), tone: 'b' },
      ]
    case 'screen-reader': {
      // ⚠️ Os dois selos só mudam numa ESCUTA (lote 5): o que conta é a frase que a pessoa ouviu.
      const diz = screenReaderSays(state)
      return [
        {
          label: 'descrição',
          value: state.description.text ? 'escrita' : 'vazia',
          tone: state.description.text ? 'a' : 'alert',
        },
        { label: 'diz o que fazer', value: diz?.goal ? 'sim' : 'ainda não', tone: 'b' },
        { label: 'diz como jogar', value: diz?.control ? 'sim' : 'ainda não', tone: 'b' },
      ]
    }
    // ⚠️⚠️ O ateliê com as palavras do Pinta (lote 5 do Raio-X): Prévia, Velocidade em quadros por
    // segundo, Espelho lado a lado, Preenchimento, Contorno e Sem cor. A faixa diz o ESTADO dos
    // controles e nunca o que o desenho virou.

    case 'lives':
      return [
        { label: 'vidas', value: String(state.lifeline.lives), tone: 'a' },
        { label: 'pontos', value: String(state.lifeline.points), tone: 'b' },
        {
          label: 'batidas',
          value: String(state.lifeline.hits),
          tone: state.lifeline.lives === 0 ? 'alert' : 'plain',
        },
      ]
    case 'world':
      return [
        { label: 'bastidores', value: state.world.created ? 'com o Dino' : 'vazio', tone: 'a' },
        {
          label: 'na tela do jogo',
          value: state.world.created && state.world.drawn ? 'Dino apareceu' : 'ainda não apareceu',
          tone: 'b',
        },
      ]
    case 'layers':
      // ⚠️⚠️ A ORDEM, e não o efeito dela (lote 2 do Raio-X). A faixa punha lado a lado "quem é
      // desenhado por último" e "quem aparece na frente", dois valores SEMPRE iguais: a faixa era
      // a própria regra que a cena existe para a criança descobrir. O efeito fica no desenho.
      // ⚠️⚠️ Com `pilha: 'camadas'` (full review de experiência, A1) a faixa fala como o painel Camadas
      // do Pinta, que lista a da FRENTE em cima: "na frente: a chama · atrás: a pedra". No Pinta a
      // camada É a posição no desenho; a ordem de desenhar é vocabulário do Estúdio.
      if (emCamadas(scene, pilha))
        return [
          { label: 'na frente', value: state.world.front ? 'o Dino' : 'a floresta', tone: 'a' },
          { label: 'atrás', value: state.world.front ? 'a floresta' : 'o Dino', tone: 'b' },
        ]
      return [
        {
          label: '1º a desenhar',
          value: state.world.front ? 'a floresta' : 'o Dino',
          tone: 'a',
        },
        {
          label: '2º a desenhar',
          value: state.world.front ? 'o Dino' : 'a floresta',
          tone: 'b',
        },
      ]
    case 'gravity':
      // ⚠️ A altura de AGORA, e sem o impulso (lote 5 do Raio-X): "altura do salto 1350" num salto que
      // nunca termina não era altura de salto nenhum, e o impulso (que não muda nesta cena) era o
      // mesmo estado dito quatro vezes na tela.
      return [
        { label: 'gravidade', value: liga(state.flight.gravity, 'f'), tone: 'a' },
        { label: 'altura agora', value: String(Math.round(state.flight.y)), tone: 'b' },
      ]
    case 'impulse':
      // ⚠️⚠️ As DUAS marcas, com as cores do palco (lote 5 do Raio-X): azul o salto de antes, laranja
      // este. A faixa mostrava só a altura do último salto, e a instrução pedia para comparar.
      return [
        { label: 'impulso', value: String(state.flight.force), tone: 'plain' },
        {
          label: 'salto de antes',
          value: state.flight.before > 0 ? String(Math.round(state.flight.before)) : 'ainda não',
          tone: 'a',
        },
        { label: 'este salto', value: String(Math.round(state.flight.peak)), tone: 'b' },
      ]
    case 'jump-sound':
      return [
        // ⚠️ Onde a PEÇA está (lote 5 do Raio-X), com as palavras das caixas da bancada. "o som
        // escuta: Pulou" era a terceira metáfora da mesma cena (faixa, fio e palco).
        {
          label: 'o som toca quando',
          value: state.sound.onJump ? 'o Dino pular' : 'apertar Espaço',
          tone: 'a',
        },
        { label: 'pulos', value: String(state.sound.jumps), tone: 'plain' },
        { label: 'sons', value: String(state.sound.count), tone: 'b' },
      ]
    case 'spawn':
      return [
        // ⚠️⚠️ Sem o relógio NÃO existe intervalo: nasce um a cada quadro. A faixa dizia
        // "intervalo 1s" com o relógio desligado, e no Desafio a pergunta anexa tem justamente o
        // distrator "um por segundo", que a faixa confirmava.
        // ⚠️⚠️ E "a cada quadro" só aparece DEPOIS de nascer alguém: escrito na abertura, é a
        // resposta da pergunta anexa do Dia 3 antes do primeiro gesto. Com o relógio ligado o
        // intervalo foi escolhido pela criança, e aí ele fica à vista desde o começo.
        ...(state.crowd.timer || state.crowd.born > 0
          ? [
              {
                label: 'nasce',
                value: state.crowd.timer
                  ? `a cada ${decimal(state.crowd.interval)} s`
                  : 'a cada quadro',
                // ⚠️ O par da faixa (lote 5): sem a comparação, "nasce" e "nasceram"; com ela, o
                // azul passa para o "sem relógio", que é o número guardado para comparar.
                tone:
                  state.crowd.timer && state.crowd.untimedBorn > 0
                    ? ('plain' as const)
                    : ('a' as const),
              },
            ]
          : []),
        // ⚠️⚠️ A comparação que FICA (lote 5 do Raio-X): ligar o relógio recomeça a pista, e o "60 em
        // 2 s" do trecho sem relógio sumia na hora exata de comparar.
        // ⚠️⚠️ E os dois lados no MESMO molde, com o tempo de cada um (consertos do review da onda A do
        // lote 5): "sem relógio: 128 em 4,3 s" ao lado de "nasceram: 2" não dizia em quanto tempo os 2
        // nasceram, e a pista manda comparar o mesmo tempo.
        ...(state.crowd.timer && state.crowd.untimedBorn > 0
          ? [
              {
                label: 'sem relógio',
                value: `${state.crowd.untimedBorn} em ${decimal(Math.round(state.crowd.untimedSeconds * 10) / 10)} s`,
                tone: 'a' as const,
              },
              {
                label: 'com relógio',
                value: `${state.crowd.born} em ${decimal(Math.round(state.crowd.elapsed * 10) / 10)} s`,
                tone: 'b' as const,
              },
            ]
          : [{ label: 'nasceram', value: String(state.crowd.born), tone: 'b' as const }]),
      ]
    case 'cleanup':
      return [
        // ⚠️⚠️ Só os que estão NA TELA. Contando todos os vivos, a faixa dizia "na tela 17" com 8
        // desenhados, e "na tela 10 · guardados 10" no momento exato em que a cena existe para
        // mostrar que os dois números são diferentes. Os que saíram estão no grupo.
        { label: 'na tela', value: String(sceneCactiOnScreen(state.crowd)), tone: 'plain' },
        // ⚠️ "no grupo", e não "guardados nos bastidores" (review do lote 2): a resposta certa da
        // previsão é "continua guardado", e a faixa a escrevia embaixo da pergunta.
        { label: 'no grupo', value: String(state.crowd.born - state.crowd.removed), tone: 'b' },
        // O nome curto da CHAVE da bancada (lote 5), e não "remoção na saída: desligada".
        // ⚠️ "desligado", e não "não" (full review de experiência, B9): a chave logo abaixo diz
        // "desligado", e o mesmo estado com duas palavras na mesma tela lia como duas coisas.
        { label: 'remover quem sai', value: liga(state.crowd.cleanup, 'm'), tone: 'a' },
      ]
    case 'game-state':
      return [
        {
          label: 'toques do relógio',
          value: String(Math.floor((state.crowd.elapsed + 1e-9) / state.crowd.interval)),
          tone: 'a',
        },
        { label: 'nascimentos', value: String(state.crowd.born), tone: 'b' },
        {
          label: 'condição',
          value: state.match.guarded
            ? state.match.screen === 'playing'
              ? 'verdadeira'
              : 'falsa'
            : 'sem pergunta',
          tone: 'plain',
        },
      ]
    case 'controls':
      return [
        { label: 'tela', value: TELA[state.match.screen] ?? state.match.screen, tone: 'a' },
        // ⚠️⚠️ O toque só entra na faixa DEPOIS de a criança tocar, ou com ele já ligado (review do
        // lote 2): "começar por toque: desligado" embaixo de "você aperta Toque para começar. O que
        // acontece?" respondia a previsão. O mesmo molde do "nasce" da `spawn`.
        // ⚠️ E com o que COMEÇA a partida (lote 5): "começar por toque: desligada".
        ...(state.match.touch || state.evidence.discoveries.includes('missing-touch')
          ? [
              {
                label: 'começa com',
                value: state.match.touch ? 'Enter e toque' : 'Enter',
                tone: 'b' as const,
              },
            ]
          : []),
      ]
    case 'touch-response':
      return [
        {
          label: 'arbusto',
          value: state.match.screen === 'start' ? 'visível' : 'invisível',
          tone: 'a',
        },
        { label: 'reação ao toque', value: state.match.touch ? 'ligada' : 'desligada', tone: 'b' },
      ]
    case 'found-counter':
      return [{ label: 'Achados', value: String(state.match.points), tone: 'a' }]
    case 'collect-and-remember':
      return [
        { label: 'temChave', value: state.collection.hasKey ? 'verdadeiro' : 'falso', tone: 'a' },
        {
          label: 'chave',
          value: state.collection.keyPresent ? 'no chão' : 'fora da tela',
          tone: 'b',
        },
      ]
    case 'lighthouse-key':
      return [
        {
          label: 'temChave',
          value: state.lighthouse.hasKey ? 'verdadeiro' : 'falso',
          tone: 'a',
        },
        {
          label: 'porta',
          value: state.lighthouse.door === 'open' ? 'aberta' : 'fechada',
          tone: 'b',
        },
      ]
    case 'coin-counter':
      return [
        { label: 'moedas', value: String(state.coins.moedas), tone: 'a' },
        {
          label: 'baú',
          value: state.coins.chest === 'open' ? 'aberto' : 'fechado',
          tone: 'b',
        },
      ]
    case 'two-pieces':
      return [
        { label: 'temChave', value: state.pieces.temChave ? 'verdadeiro' : 'falso', tone: 'a' },
        {
          label: 'temEmblema',
          value: state.pieces.temEmblema ? 'verdadeiro' : 'falso',
          tone: 'b',
        },
        {
          label: 'cabana',
          value: state.pieces.door === 'open' ? 'aberta' : 'fechada',
          tone: 'plain',
        },
      ]
    case 'timed-bridge': {
      const b = state.bridge
      const falta = b.timers.length ? Math.min(...b.timers) : null
      return [
        { label: 'ponteAberta', value: b.ponteAberta ? 'verdadeiro' : 'falso', tone: 'a' },
        {
          label: 'relógio',
          value:
            falta === null
              ? 'parado'
              : `${TIMED_BRIDGE.seconds - falta} de ${TIMED_BRIDGE.seconds} s`,
          tone: 'b',
        },
        { label: 'ponte', value: b.ponteAberta ? 'baixada' : 'levantada', tone: 'plain' },
      ]
    }
    case 'symbol-sequence': {
      const q = state.sequence
      const acesos = q.lit.length ? q.lit.join(', ') : 'nenhum'
      return [
        q.mode === 'order'
          ? { label: 'passo', value: String(q.passo), tone: 'a' }
          : { label: 'contados', value: `${q.lit.length} de 3`, tone: 'a' },
        { label: 'acesos', value: acesos, tone: 'b' },
        { label: 'baú', value: q.chest === 'open' ? 'aberto' : 'fechado', tone: 'plain' },
      ]
    }
    case 'lighthouse-position':
      return [
        { label: 'x da chave', value: String(state.keyPosition.x), tone: 'a' },
        { label: 'y da chave', value: String(state.keyPosition.y), tone: 'b' },
      ]
    case 'lighthouse-walk':
      // ⚠️ Os três números que os blocos do Dia 1 mexem: o quadro que passa, o x que muda e a
      // velocidade do bloco de mover. A seta e o limite são chaves da bancada, com o estado escrito.
      return [
        { label: 'quadro', value: String(state.walk.frame), tone: 'plain' },
        { label: 'x', value: String(state.walk.x), tone: 'a' },
        { label: 'velocidade', value: String(state.walk.speed), tone: 'b' },
      ]
    case 'restart':
      // ⚠️ Lote 5 do Raio-X: os cactos da pista são o assunto (quem só troca de tela começa a partida
      // com eles), e o fio virou a escolha do que o toque faz no fim.
      return [
        { label: 'tela', value: TELA[state.match.screen] ?? state.match.screen, tone: 'a' },
        { label: 'cactos na pista', value: String(state.crowd.cacti.length), tone: 'plain' },
        {
          // O mesmo nome da bancada ("No fim, o Enter faz" na Nave, "No fim, o toque faz" no Dino).
          label: cenario === 'nave' ? 'no fim, o Enter' : 'no fim, o toque',
          value: state.match.restartConnected ? 'reinicia o jogo' : 'vai para o início',
          tone: 'b',
        },
      ]
    case 'hitbox':
      // ⚠️⚠️ Em PORCENTAGEM, como o Estúdio (lote 5): "área de colisão 80%" é o número que a Aula 10
      // manda digitar. E o tamanho do Dino fica à vista porque é ele que NÃO muda.
      return [
        { label: 'distância do cacto', value: String(state.contact.distance), tone: 'a' },
        // A área acende em alerta quando BATE: é o número que decide a batida.
        {
          label: 'área do Dino',
          value: `${sceneAreaPercent(state.contact.width)}%`,
          tone: sceneContact(state.contact) ? 'alert' : 'b',
        },
        { label: 'tamanho do Dino', value: String(HITBOX_DINO_SIZE), tone: 'plain' },
      ]
    case 'score':
      return [
        { label: 'tela', value: TELA[state.match.screen] ?? state.match.screen, tone: 'a' },
        // O MESMO jeito de dizer da frase ("Somar ponto está dentro de Se jogando").
        // ⚠️ "solto", e não "fora de Se jogando" (lote 5): a peça fica numa caixa de "qualquer tela".
        {
          // Onde a peça está, como a frase da ação ("A cada quadro do jogo, dentro do Se"): a faixa
          // dizia "solto" com a peça no relógio de quadro, e o vídeo do Corre Dino apontava para ela.
          label: 'Somar ponto',
          value: ondeSomarPonto(state.match.scoreClock, state.match.guarded),
          tone: 'plain',
        },
        { label: 'pontos', value: String(state.match.points), tone: 'b' },
      ]
    case 'random': {
      // ⚠️ Lote 5 do Raio-X: o que saiu, e não quantos "sorteios guardados" (o sorteio era de mentira).
      const diferentes = state.speed.spots.filter((n) => n > 0).length
      return [
        {
          label: 'último lugar',
          value: diferentes > 0 ? String(state.speed.samples.x) : 'nenhum',
          tone: 'a',
        },
        { label: 'lugares diferentes', value: String(diferentes), tone: 'plain' },
        {
          label: 'última velocidade',
          value:
            state.speed.samples.velocities.length > 0
              ? numero(state.speed.samples.velocity)
              : 'nenhuma',
          tone: 'b',
        },
      ]
    }
    case 'acceleration': {
      const ultimo = state.crowd.cacti.at(-1)
      return [
        // ⚠️⚠️ "base" (consertos do review da onda A do lote 5): a instrução, as pistas, a frase e as metas
        // dizem "base", e a faixa e o cartão diziam "velocidade dos novos". Aqui "base" é a palavra da
        // AULA, não o nome do campo (o `readout.test.ts` abre esta exceção com o motivo).
        { label: 'base', value: numero(state.speed.base), tone: 'a' },
        { label: 'a condição', value: liga(state.speed.limited, 'f'), tone: 'b' },
        {
          label: 'último cacto',
          value: ultimo ? numero(ultimo.velocity) : 'nenhum',
          tone: 'plain',
        },
      ]
    }
    /* ── O núcleo do Iniciante 2D ─────────────────────────────────────────────────────────── */
    case 'velocity':
      // ⚠️ Os DOIS eixos, SEMPRE (lote 5 do Raio-X): mostrando o y só com `vy` diferente de zero, a
      // pedra do Desafio nascia em y −40 com a faixa escondendo o y, e "parou onde chegou" não se
      // conferia. E "vx"/"vy" são os nomes que o bloco do Estúdio escreve.
      return [
        {
          label: 'velocidade',
          // ⚠️ O negativo com o sinal de menos do conteúdo: a instrução escreve "−9".
          value: `vx ${numero(state.drive.vx)} · vy ${numero(state.drive.vy)}`,
          tone: 'a',
        },
        {
          // Sem pronome: "ele" não concorda com a nave nem com a pedra.
          label: 'posição',
          value: `x ${numero(Math.round(state.drive.x))} · y ${numero(Math.round(state.drive.y))}`,
          tone: 'b',
        },
        { label: 'quadros', value: String(state.drive.ticks), tone: 'plain' },
      ]

    case 'variable':
      return [
        {
          label: 'guardado na caixa',
          value: state.box.created ? String(state.box.value) : 'sem caixa',
          tone: 'a',
        },
        {
          label: 'na tela',
          value: state.box.shown ? String(state.box.value) : 'nada',
          tone: state.box.shown ? 'b' : 'alert',
        },
        { label: 'mudanças', value: String(state.box.changes), tone: 'plain' },
      ]

    /* ── O motor, o 3D e o ateliê ──────────────────────────────────────────────────────── */

    // ⚠️ Lote 5: o SOL e os tons da família do azul (a "segunda cor" era verde-oliva).
  }
}

/**
 * A frase embaixo do palco: o que está acontecendo AGORA.
 *
 * O `state.caption` do motor tem prioridade — ele narra o ACONTECIMENTO (o salto que aconteceu,
 * o sorteio que saiu) e é mais específico do que qualquer descrição de estado. Esta função é o
 * que entra quando não houve acontecimento nenhum: na abertura da cena, depois de desfazer,
 * depois de mexer num controle que o motor não legenda.
 *
 * ⚠️⚠️ E a legenda dura UM passo (review do lote 2 do Raio-X, 16/09/2026): o motor a zera no começo
 * de toda ação que não é pista (`stepScene`). Antes ela só saía quando outra ação escrevia uma nova,
 * e ficava velha embaixo do palco, às vezes dizendo a regra que esta frase tinha parado de dizer.
 *
 * ⚠️⚠️ UM NARRADOR POR COISA (lote 2 do Raio-X, 16/09/2026). Esta frase DESCREVE o estado da tela
 * e nunca enuncia a regra que a cena existe para a criança descobrir. Antes ela dizia "quem sobe
 * não tem o que o traga de volta", "quem sai da pista continua guardado", "o relógio corre em
 * qualquer tela", "é assim que o jogo se mexe": a resposta da previsão, embaixo do palco, desde a
 * abertura. A regra mora no sucesso e na explicação, que só aparecem DEPOIS.
 *
 * ⚠️ Ela é também o primeiro degrau da pista (`sceneHint`: situação + degrau 1 do modelo), então
 * precisa dizer ONDE a criança está, com números e estados, e não só "está tudo parado".
 */
export function sceneSituation(scene: SceneId, state: SceneState, cast?: SceneCast): string {
  return castText(situacao(scene, state), cast)
}

function situacao(scene: SceneId, state: SceneState): string {
  const c = state.caption.trim()
  if (c) return c
  // ⭐ As cenas `jeito-*` (O Jogo do Meu Jeito, 29/11/2026): a frase mora no arquivo da cena.
  if (isJeitoSceneId(scene)) return JEITO_CENAS[scene].situacao(state)
  const onde = ONDE[state.match.screen] ?? 'Na tela de início'
  switch (scene) {
    case 'island-3d':
      return 'Compare o lugar dos objetos e o ponto de vista. Todos os controles estão livres.'
    case 'fixed-vs-read':
      return `A nave está em x ${state.fixedRead.heroX}. O próximo tiro usa ${state.fixedRead.source === 'fixed' ? 'o número 400' : 'o centro x da nave'}. Há ${state.fixedRead.marks.length} marcas de nascimento.`
    case 'collision-pair':
      return `Há ${state.collisionPair.rocks.length} pedras e ${state.collisionPair.shots.length} tiros nos grupos. Quadro ${state.collisionPair.frames}.`
    case 'invincibility':
      return `Quadro ${state.invincibility.frames}. A nave tem ${state.invincibility.hearts} vidas e ${state.invincibility.remaining} quadros de proteção restando. ${state.invincibility.struck.length} pedras já bateram.`
    case 'number-line':
      return `O marcador está em ${state.numberLine.value}. A frase velocidade ${state.numberLine.operator} -9 responde ${numberLineAnswer(state.numberLine) ? 'sim' : 'não'}. Somar -1 foi apertado ${state.numberLine.presses} vezes.`

    case 'copy-vs-original':
      return `O jogo da aula está ${state.copies.lessonColor}. ${state.copies.fileColor ? 'O arquivo foi exportado.' : 'Ainda não há arquivo.'} ${state.copies.studioColor ? `O projeto do Estúdio está ${state.copies.studioColor}.` : 'O Estúdio ainda não tem projeto.'}`
    case 'score-goal': {
      const g = state.scoreGoal
      return `O placar está em ${g.points} e a placa da meta diz ${g.goal}. A vitória vem com o placar ${g.op === '>' ? 'maior que a' : 'maior ou igual à'} meta.${g.won ? ' A partida acabou.' : ''}`
    }
    case 'timed-shield': {
      const t = state.timedShield
      const fim = timedShieldOver(t) ? ' A partida acabou.' : ''
      return `Segundo ${t.second}. A nave tem ${quantos(t.lives, 'vida', 'vidas')} e o Escudo está em ${t.shield}. As pedras batem nos segundos ${ROCHAS_DO_ESCUDO}.${fim}`
    }
    case 'spread-shot': {
      const sp = state.spreadShot
      const tiro = sp.triple
        ? `O tiro triplo está ligado, com desvio ${sp.deviation}.`
        : 'O tiro triplo está desligado.'
      const acertos = spreadShotHits(sp).length
      const agora =
        sp.lasers.length > 0
          ? `${quantos(sp.lasers.length, 'laser está', 'lasers estão')} no ar.`
          : sp.volley === null
            ? 'Três pedras esperam no alto da tela.'
            : acertos === 0
              ? 'No último disparo, nenhuma pedra foi acertada.'
              : `No último disparo, ${quantos(acertos, 'pedra foi acertada', 'pedras foram acertadas')}.`
      return `${tiro} ${agora}`
    }
    case 'enemy-fire': {
      const f = state.enemyFire
      // A nave só para em 200, 400 e 600, e cada x tem o MESMO nome que o da inimiga: a nave embaixo
      // da inimiga é dita no mesmo lugar ("na ponta esquerda" com as duas em 200).
      const nave = enemyFirePlace(f.shipX)
      const origem = f.origin === 'middle' ? 'no meio' : 'na inimiga'
      const tiros =
        f.shots.length === 0
          ? 'Nenhum tiro está no ar'
          : quantos(f.shots.length, 'tiro está no ar', 'tiros estão no ar')
      const fim = enemyFireOver(f) ? ' A partida acabou.' : ''
      return `A inimiga está ${enemyFirePlace(enemyFireX(f.tick))}, e a nave está ${nave}. A origem do tiro está ${origem}. ${tiros}, e a nave tem ${quantos(f.lives, 'vida', 'vidas')}.${fim}`
    }
    case 'boss-health': {
      const b = state.bossHealth
      const guarda = `A Guarda do prêmio está ${b.guard ? 'ligada' : 'desligada'}.`
      if (!bossHealthDown(b))
        return `O chefão está no alto da tela, com ${b.life} de vida, e o placar está em ${b.score}. ${guarda}`
      const fim = bossHealthCanAdvance(b) ? '' : ' A partida acabou.'
      return `O chefão saiu da tela, e o placar está em ${b.score}. ${guarda}${fim}`
    }
    case 'weapon-swap': {
      const w = state.weaponSwap
      const plasma = w.unlocked ? 'O plasma está liberado.' : 'O plasma está trancado.'
      const tiro = w.shot
        ? ` O último tiro, de ${w.shot.weapon}, chegou à pedra em ${w.shot.frames} quadros.`
        : ' A pedra espera no alto da tela.'
      return `Arma: ${w.weapon}. ${plasma}${tiro}`
    }

    case 'once-vs-always':
      return state.once.frames === 0 ? 'Jogo pronto para começar.' : 'Jogo começou.'
    case 'coordinates':
      return `O Dino está em x ${state.place.x}, y ${state.place.y}.`
    case 'stage-size': {
      const tela = `Tela de ${state.stage.width} por ${state.stage.height}`
      if (!state.stage.border) return `${tela}, com a borda escondida.`
      const noAlvo =
        state.stage.width === STAGE_TARGET.width && state.stage.height === STAGE_TARGET.height
      // ⚠️ Sem "Sem a moldura, a cor do fundo cobre tudo" (a resposta da previsão) e sem a conta
      // de quanto falta: eram três frases e duas subtrações embaixo de um palco com a legenda do
      // alvo e a faixa (relatório g1).
      return noAlvo
        ? `${tela}, com a borda à vista. É a tela que o jogo pede.`
        : `${tela}, com a borda à vista. O jogo pede ${STAGE_TARGET.width} por ${STAGE_TARGET.height}.`
    }
    case 'draw-loop': {
      // ⚠️ O que ESTÁ na tela, e não o que as chaves fazem ("é assim que o jogo se mexe"): as
      // chaves já dizem o próprio estado, e a faixa também.
      const naTela = drawLoopOnScreen(state)
      return naTela === 0
        ? `Quadro ${state.render.frames}: a tela está vazia.`
        : `Quadro ${state.render.frames}: ${quantos(naTela, 'Dino', 'Dinos')} na tela.`
    }
    case 'screen-reader': {
      // ⚠️ A frase NOVA, que ninguém ouviu ainda, é dita (lote 5): o painel mostra a escuta de antes,
      // e sem isto a criança lia a frase velha como se fosse a que acabou de escrever.
      const escrita = state.description.text.trim()
      if (!escrita) return 'A descrição do jogo está vazia.'
      return state.description.said === `Tela do jogo. ${escrita}`
        ? 'A descrição do jogo tem uma frase escrita.'
        : 'A descrição tem uma frase que a pessoa ainda não ouviu.'
    }
    // ⚠️ O ateliê (lote 5 do Raio-X): o que ESTÁ no desenho, sem a regra ("os dois são desenhos
    // inteiros", "o passo de 40 é chute", "cada traço fica só do lado em que você pintar").

    case 'lives':
      // ⚠️ Sem o fio (review do lote 2): na demonstração do Dia 4 não há bancada, e a frase falava de
      // um fio que a criança não vê. Na experimentação o fio está logo abaixo, com o estado dele.
      return state.lifeline.lives === 0
        ? `Sem vidas, a partida acabou com o placar em ${state.lifeline.points}.`
        : `${quantos(state.lifeline.lives, 'vida', 'vidas')} e ${quantos(state.lifeline.points, 'ponto', 'pontos')} no placar.`
    case 'world':
      if (!state.world.created) return 'Os bastidores estão vazios e a tela do jogo também.'
      return state.world.drawn
        ? 'O Dino está nos bastidores e apareceu na tela do jogo.'
        : 'O Dino está nos bastidores e ainda não apareceu na tela do jogo.'
    case 'layers':
      // ⚠️ O que se VÊ, e não "vem por último e cobre": a ordem está na faixa, o efeito no
      // desenho, e juntar os dois numa frase era escrever a regra.
      // ⚠️⚠️ E sem dizer QUEM COBRE QUEM (review do lote 2): "A floresta está na frente do Dino" ao
      // lado de "2º a desenhar: a floresta" na faixa era a regra montada pela criança antes do
      // palpite ("o Dino vem depois da floresta: onde o Dino aparece?").
      // ⚠️ Sem o "Leve o Dino de volta…" colado (full review de experiência, M4): a arrumação final
      // virou a meta `back-in-front`, com pedido e pista próprios, e a frase voltou a só dizer o que se
      // vê. Ela também não sabe para que lado a lista se lê (`pilha`).
      return state.world.front
        ? 'O Dino aparece sem nada na frente.'
        : 'Só um pedacinho do Dino aparece no desenho.'
    case 'gravity':
      // ⚠️⚠️ Sem "com a gravidade desligada" (lote 5 do Raio-X): a faixa já diz a gravidade, e a
      // frase é o que se VÊ. "Voltou ao chão" só depois de um salto que subiu (o `peak` fica).
      if (state.flight.time === null || state.flight.y < 1)
        return state.flight.peak > 0 ? 'O Dino voltou ao chão.' : 'O Dino está parado no chão.'
      // ⚠️ Sem gravidade, "saiu pelo alto e não voltou" (consertos do review da onda A do lote 5): com o ▶
      // parado ali, "passou do alto" sobre um Dino imóvel parecia que ele tinha PARADO de subir. Nesta
      // altura `floating` já caiu, então a previsão já foi respondida.
      if (state.flight.y >= TOPO_DO_SALTO && !state.flight.atGravity)
        return `O Dino saiu pelo alto da tela, a ${Math.round(state.flight.y)} de altura, e não voltou.`
      // ⚠️ O ▶ para em `PARADA_DO_SALTO` (500), ainda dentro do palco: a frase diz que o Dino SEGUE
      // subindo, com a seta no desenho, para o Dino parado ali não parecer um Dino que parou.
      if (state.flight.y >= PARADA_DO_SALTO && !state.flight.atGravity)
        return `O Dino segue subindo, a ${Math.round(state.flight.y)} de altura, sem voltar.`
      return state.flight.y >= TOPO_DO_SALTO
        ? `O Dino passou do alto da tela, a ${Math.round(state.flight.y)} de altura.`
        : `O Dino está a ${Math.round(state.flight.y)} de altura.`
    case 'impulse':
      // ⚠️ "o salto mais alto até agora" era falso: o pico é o do ÚLTIMO salto. ⚠️ As duas marcas
      // (lote 5 do Raio-X), porque as duas ficam no palco.
      if (state.flight.before > 0)
        return `A marca de antes está em ${Math.round(state.flight.before)}, e a deste salto em ${Math.round(state.flight.peak)}.`
      return state.flight.peak > 0
        ? `Impulso ${state.flight.force}: o último salto chegou a ${Math.round(state.flight.peak)} de altura.`
        : `O impulso está em ${state.flight.force}. Faça o Dino saltar para ver a altura.`
    case 'jump-sound':
      // ⚠️ A CONTA, e não onde a peça está (lote 5 do Raio-X): a faixa e as caixas da bancada já dizem
      // onde o som mora, e "1 pulo e 2 sons" é o que a linha do tempo desenha, sem regra nenhuma.
      // ⚠️⚠️ Com as metas feitas e a peça de volta na tecla, a frase diz o que falta (consertos do review
      // da onda A do lote 5), como na `layers`: a cena não concluía e ninguém dizia por quê.
      if (!state.sound.onJump && state.evidence.discoveries.includes('every-jump'))
        return `${quantos(state.sound.jumps, 'pulo', 'pulos')} e ${quantos(state.sound.count, 'som', 'sons')}. O som precisa voltar para o pulo do Dino, como fica no jogo.`
      return state.sound.jumps + state.sound.count === 0
        ? 'Nenhum pulo e nenhum som ainda.'
        : `${quantos(state.sound.jumps, 'pulo', 'pulos')} e ${quantos(state.sound.count, 'som', 'sons')}.`
    case 'spawn': {
      // ⚠️ Sem "pista": o Desafio e o Meu Jeito usam esta cena no espaço.
      if (!state.crowd.timer && state.crowd.born === 0) return 'Ainda não nasceu nenhum cacto.'
      const nasceram = quantos(state.crowd.born, 'cacto nasceu', 'cactos nasceram')
      // ⚠️ Onde a PEÇA está (lote 5 do Raio-X), e não "o relógio ligado ao nascimento".
      return state.crowd.timer
        ? `Criar cacto está no relógio, a cada ${decimal(state.crowd.interval)} s. ${nasceram} até agora.`
        : `${nasceram} até agora.`
    }
    case 'cleanup':
      // ⚠️⚠️ Os dois números, e não "quem sai continua guardado": a resposta da previsão. ⚠️ E sem a
      // regra (lote 5): a chave da bancada e a faixa já dizem se ela está ligada.
      return `${quantos(sceneCactiOnScreen(state.crowd), 'cacto', 'cactos')} na tela e ${state.crowd.born - state.crowd.removed} no grupo.`
    case 'game-state':
      // ⚠️ "O relógio corre em qualquer tela" era a resposta da previsão da Aula 7. ⚠️ E sem onde a
      // peça está (lote 5): a faixa e a bancada dizem, e a frase ficava espremida entre as duas.
      return `${onde}. ${quantos(state.crowd.born, 'cacto criado', 'cactos criados')} até agora.`
    case 'controls':
      // ⚠️ Sem o fio do toque: "o toque não está ligado ao início" era a resposta da previsão, e
      // a faixa e a própria bancada já dizem o estado dele.
      return state.match.screen === 'start'
        ? 'A tela de início mostra o convite para começar.'
        : state.match.screen === 'playing'
          ? 'A partida está acontecendo.'
          : 'A partida terminou.'
    case 'touch-response':
      return state.match.screen === 'start'
        ? 'O arbusto está visível.'
        : 'O arbusto ficou invisível e o coelho apareceu.'
    case 'found-counter':
      return (
        state.caption ||
        `Nesta busca, ${quantos(state.match.points, 'personagem encontrado', 'personagens encontrados')}.`
      )
    case 'collect-and-remember':
      return state.collection.keyPresent
        ? 'A chave está no chão. Encoste nela para testar a coleta.'
        : state.collection.position === 'away'
          ? 'O personagem se afastou do lugar da chave.'
          : 'Você pegou a chave!'
    case 'lighthouse-key':
      return state.lighthouse.door === 'open'
        ? 'A porta abriu e a luz do farol acendeu.'
        : 'A porta do farol está fechada.'
    case 'coin-counter': {
      const c = state.coins
      const noCaminho = c.present.filter(Boolean).length
      return (
        state.caption ||
        `${quantos(noCaminho, 'moeda está no caminho', 'moedas estão no caminho')}. moedas guarda ${c.moedas}.`
      )
    }
    case 'two-pieces': {
      const p = state.pieces
      const pecas = Number(p.temChave) + Number(p.temEmblema)
      return (
        state.caption ||
        `${quantos(2 - pecas, 'peça está no chão', 'peças estão no chão')}. A cabana está ${p.door === 'open' ? 'aberta' : 'fechada'}.`
      )
    }
    case 'timed-bridge': {
      const b = state.bridge
      const onde =
        b.at === 'stone'
          ? 'O personagem está na pedra do sino.'
          : `A ponte está ${b.ponteAberta ? 'baixada' : 'levantada'}.`
      if (state.caption) return state.caption
      return b.clock === 0
        ? onde
        : `${onde} ${quantos(b.clock, 'segundo passou', 'segundos passaram')}.`
    }
    case 'symbol-sequence': {
      if (state.caption) return state.caption
      const q = state.sequence
      const acesos =
        q.lit.length === 0
          ? 'Nenhum símbolo aceso.'
          : `${quantos(q.lit.length, 'símbolo aceso', 'símbolos acesos')}.`
      return `O baú está ${q.chest === 'open' ? 'aberto' : 'fechado'}. ${acesos}`
    }
    case 'lighthouse-position':
      return `A chave está em x ${state.keyPosition.x}, y ${state.keyPosition.y}.`
    case 'lighthouse-walk': {
      // ⚠️ Sem "parado" nem "anda": é a previsão do caso do andar. A frase diz o quadro, o x e a seta,
      // e só fala da borda quando a figura já está fora da tela inteira.
      // ⚠️ Sem nomear a figura: a mesma cena mostra o personagem do Farol e a nave (`cenario`), e o
      // motor não sabe qual é. "O sprite" é a palavra dos blocos nos dois jogos.
      const { frame, x, arrow } = state.walk
      const seta = `A seta para a direita está ${arrow ? 'segurada' : 'solta'}.`
      return lighthouseWalkGone(state.walk)
        ? `No quadro ${frame}, o x é ${x}: o sprite passou inteiro da borda da tela. ${seta}`
        : `No quadro ${frame}, o x é ${x}. ${seta}`
    }
    case 'restart': {
      const n = quantos(state.crowd.cacti.length, 'cacto', 'cactos')
      if (state.match.screen === 'start')
        return state.crowd.cacti.length === 0
          ? 'Na tela de início, com a pista vazia.'
          : `Na tela de início, com ${n} da partida anterior na pista.`
      return `${onde}, com ${n} na pista.`
    }
    case 'hitbox': {
      // ⚠️ Sem "é aí que a batida acontece": a regra da previsão.
      // ⚠️⚠️ Lote 5 do Raio-X: o VÃO entre os desenhos é a informação nova (a batida injusta), e é
      // dito só com as áreas encostadas. O selo do palco diz BATEU; a faixa, as medidas.
      if (!sceneContact(state.contact))
        return `O cacto está a ${state.contact.distance} do Dino. As áreas pontilhadas ainda não se encostam.`
      const vao = Math.round(sceneDrawingsGap(state.contact))
      return vao > 0
        ? `As áreas encostaram. Os desenhos ainda têm um vão de ${vao}.`
        : 'As áreas encostaram, e os desenhos também.'
    }
    case 'score':
      return `${onde}, Somar ponto está ${state.match.guarded ? 'dentro do Se' : 'fora do Se'}, ${state.match.scoreClock === 'frame' ? 'a cada quadro' : state.match.scoreClock === 'second' ? 'a cada segundo' : 'solto'}, e o placar está em ${state.match.points}.`
    case 'random': {
      const { spots, samples } = state.speed
      const diferentes = spots.filter((n) => n > 0).length
      if (samples.velocities.length > 0)
        return `O último cacto saiu com ${numero(samples.velocity)} e andou ${Math.abs(samples.velocity * 30)} em 1 segundo.`
      if (diferentes === 0) return 'Nenhum lugar sorteado ainda.'
      const repetiu = spots.some((n) => n >= 2)
      return `Saiu ${samples.x}. ${diferentes === 1 ? 'Até agora saiu 1 lugar' : `Já saíram ${diferentes} lugares diferentes`}${repetiu ? ', e algum repetiu' : ''}.`
    }
    case 'acceleration':
      return `A base está em ${numero(state.speed.base)}, com a condição ${liga(state.speed.limited, 'f')}. ${quantos(state.crowd.cacti.length, 'cacto', 'cactos')} na fileira.`
    /* ── O núcleo do Iniciante 2D ─────────────────────────────────────────────────────────── */
    case 'velocity':
      // ⚠️ Os DOIS eixos, como na faixa: com a velocidade só para baixo esta frase afirmava
      // "velocidade 0" embaixo de um palco em que o Dino descia.
      // ⚠️ Sem "parado… a velocidade é zero" na abertura (review do lote 2): era a meta `stopped`
      // escrita antes do primeiro gesto, nas quatro aulas que usam a cena.
      return `O Dino está em x ${numero(Math.round(state.drive.x))}, y ${numero(Math.round(state.drive.y))}, com velocidade ${numero(state.drive.vx)} para o lado e ${numero(state.drive.vy)} para baixo.`

    case 'variable':
      return state.box.created
        ? `A caixa guarda ${state.box.value}, e a tela ${state.box.shown ? `mostra ${state.box.value}` : 'não mostra nenhum número'}.`
        : 'A caixa pontos ainda não existe.'

    /* ── O motor, o 3D e o ateliê ──────────────────────────────────────────────────────── */
  }
}

/** "a cada quadro", "a cada segundo" ou "solto", e ", dentro do Se" quando a peça está no Se. */
function ondeSomarPonto(clock: unknown, guarded: boolean): string {
  const relogio = clock === 'frame' ? 'a cada quadro' : clock === 'second' ? 'a cada segundo' : null
  if (relogio) return guarded ? `${relogio}, dentro do Se` : relogio
  return guarded ? 'dentro do Se' : 'solto'
}
