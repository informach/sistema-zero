import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { blockPrediction, type InteractiveBlock } from '../index'
import {
  SCENE_IDS,
  SCENE_LIMITS,
  type SceneAction,
  type SceneId,
  sceneFrameRate,
  TIMED_SHIELD,
} from './actions'
import { sceneDefaultGoalIds, sceneModel } from './catalog'
import { facesAVista, maisPerto, openScene, stepScene } from './engine'
import { type SceneActivity, sceneStart, sceneTargets } from './index'
import { AIM_ORIGIN, enemyOnScreen, tilemapCoinRow } from './nucleo'
import { ONCE_VS_ALWAYS_PRESETS } from './presets'
import { SCENE_QUESTIONS } from './questions'
import { drawLoopOnScreen, sceneSituation } from './readout'
import {
  bossHealthCanAdvance,
  bossHealthDown,
  DELTA_RACE,
  enemyFireOver,
  LIGHTHOUSE_NOT_GOALS,
  type SceneStart,
  type SceneState,
  sceneAreaPercent,
  sceneAreaWidth,
  sceneCactiOnScreen,
  sceneContact,
  sceneDrawingsGap,
  spreadShotArrived,
  spreadShotHits,
  timedShieldNextRock,
  timedShieldOver,
  timedShieldRock,
  uniqueNamesWarning,
} from './state'

/**
 * O PEDIDO de cada meta, seguido ao pé da letra no MOTOR, e a meta que RESPONDE a previsão,
 * olhada no instante em que cai (review do lote 2 do Raio-X, 16/09/2026).
 *
 * ⚠️⚠️ Por que existe: o lote 2 escreveu um pedido para cada uma das 122 metas e um `revealOn` para
 * cada uma das 45 previsões, e o review rodou os dois no motor. Dezesseis não se sustentavam: o
 * pedido da `hitbox` deixava a terceira meta impossível, o da `pool` prendia a criança com "algumas
 * vezes", o da `cooldown` terminava num tiro recusado, a `impulse` dizia "E foi isso mesmo!" com
 * 83 de altura na tela para a aposta "mais de 150". Texto que o "Conferir" mostra como gesto
 * precisa ser um gesto que FUNCIONA, e a única prova disso é o motor.
 *
 * ⚠️ Cada pedido aqui é o texto do catálogo (conferido letra por letra) e a tradução literal dele
 * em ações. Mudou o texto? O teste reprova até alguém reescrever as ações, que é o ponto: quem
 * muda a frase precisa conferir que ela continua sendo um gesto que derruba a meta.
 *
 * O tempo é o do ▶: fatias de 0,05 s. "Deixe o tempo passar" sem medida é um segundo.
 * ⚠️ Desde o lote 4 o motor conta QUADROS no ritmo de cada cena (`SCENE_FRAME_RATE`): um tempo menor
 * que um quadro não muda nada, e "um quadro" aqui é `quadro()`, nunca um número de segundos cravado.
 */

const FATIA = 0.05

/** O que a criança faz com as mãos: ações, o tempo passando, e esperar até ver alguma coisa. */
class Maos {
  estado: SceneState
  constructor(
    readonly start: SceneStart,
    estado: SceneState,
    /** Cada estado depois de cada ação, para achar o instante em que uma meta caiu. */
    readonly historico: SceneState[] = [],
  ) {
    this.estado = estado
  }
  faz(acao: SceneAction) {
    this.estado = stepScene(this.start, this.estado, acao)
    this.historico.push(this.estado)
  }
  tempo(segundos = 1) {
    for (let t = 0; t < Math.round(segundos / FATIA); t++)
      this.faz({ type: 'advance', seconds: FATIA })
  }
  /** O tempo de UM quadro desta cena, pelo ▶. */
  quadro() {
    this.tempo(1 / (sceneFrameRate(this.start.scene) ?? 1))
  }
  /** Deixa o tempo passar até ver `cond`, como quem espera com o ▶ ligado. */
  ate(cond: (s: SceneState) => boolean, maxSegundos = 15) {
    for (let t = 0; t < maxSegundos / FATIA && !cond(this.estado); t++)
      this.faz({ type: 'advance', seconds: FATIA })
    expect(cond(this.estado)).toBe(true)
  }
  viu = (meta: string) => this.estado.evidence.discoveries.includes(meta)
}

interface Pedido {
  /** O texto do catálogo, letra por letra. */
  texto: string
  /** O gesto que o texto pede, a partir de QUALQUER estado. */
  faz: (m: Maos) => void
  /**
   * O controle desta meta só ABRE depois de outra meta (a bancada o deixa fechado com o motivo
   * escrito). Seguido da abertura da cena, o pedido esbarraria num controle que a criança não
   * alcança; ele só é conferido no caminho do "Conferir".
   */
  abreDepois?: string
}

interface Cena {
  pedidos: Record<string, Pedido>
  /** A resposta da previsão está NA TELA no instante em que a meta `revealOn` cai. */
  mostra: (s: SceneState) => boolean
  /**
   * ⚠️ A revelação cai junto com a conclusão, e só o redesenho resolve (lote 5). Com o motivo.
   * Sem isto, o teste exige que o palpite volte ANTES de a cena concluir.
   */
  revelaNaConclusao?: string
}

const ligado = (m: Maos, port: string, enabled: boolean) =>
  m.faz({ type: 'connect', port, enabled } as SceneAction)

/* ── Os gestos da segunda metade do Corre Dino (lote 5 do Raio-X) ─────────────────────────────── */
/** `restart`: toca na tela e deixa o tempo passar até a partida estar no FIM. */
const noFimDaPartida = (m: Maos) => {
  for (let t = 0; t < 3 && m.estado.match.screen !== 'end'; t++) {
    if (m.estado.match.screen !== 'playing') m.faz({ type: 'start', input: 'tap' })
    m.tempo(3)
  }
  expect(m.estado.match.screen).toBe('end')
}
/** `score`: aperta "Próxima tela" (Início → Jogando → Fim → Início) até a tela pedida. */
const ateATela = (m: Maos, tela: 'start' | 'playing' | 'end') => {
  for (let t = 0; t < 3 && m.estado.match.screen !== tela; t++) {
    const agora = m.estado.match.screen
    m.faz(
      agora === 'start'
        ? { type: 'start', input: 'key' }
        : agora === 'playing'
          ? { type: 'collide' }
          : { type: 'home' },
    )
  }
}
/** `acceleration`: "Passar 5 segundos", com o número do sorteio escolhido. */
const passarCinco = (m: Maos, unit: number) =>
  m.faz({ type: 'sample', kind: 'velocity', unit, guided: false })

/* ── Os gestos das cenas `jeito-*` das Aulas 1 e 8 (29/11/2026) ───────────────────────────────── */
/** `jeito-aparencia-regra`: o Enter até a partida (do resultado, volta ao início e começa). */
const naPartidaDaAparencia = (m: Maos) => {
  for (let t = 0; t < 2 && m.estado.jeitoAparenciaRegra.tela !== 'jogando'; t++)
    m.faz({ type: 'jeito-aparencia-enter' })
  expect(m.estado.jeitoAparenciaRegra.tela).toBe('jogando')
}
/** A próxima nave da lista, diferente da de agora. */
const outraNave = (m: Maos) => {
  const naves = ['falcao', 'exploradora', 'arraia', 'cometa'] as const
  return naves[(naves.indexOf(m.estado.jeitoAparenciaRegra.nave) + 1) % naves.length] ?? 'arraia'
}
/** `jeito-versao-publicada`: uma frase diferente da do projeto e da do Mural. */
const outraFrase = (m: Maos) => {
  const v = m.estado.jeitoVersaoPublicada
  const frases = [
    'Boa viagem, comandante!',
    'Voei com a minha nave do meu jeito!',
    'Rota livre, até a próxima!',
  ] as const
  return frases.find((f) => f !== v.frase && f !== v.mural) ?? frases[1]
}

const CENAS: Record<SceneId, Cena> = {
  'island-3d': {
    pedidos: {
      'other-view': {
        texto: 'Compare a vista de frente com outra vista.',
        faz: (m) => m.faz({ type: 'island-view', view: 'side' }),
      },
      'same-place': {
        texto: 'Depois de comparar, responda o que mudou.',
        faz: (m) => {
          m.faz({ type: 'island-view', view: 'side' })
          m.faz({ type: 'island-answer', answer: 'camera' })
        },
      },
      ...Object.fromEntries(
        (['x', 'y', 'z'] as const).map((axis) => [
          `axis-${axis}`,
          {
            texto: `Aumente e diminua ${axis}, observando a chave.`,
            faz: (m: Maos) => {
              m.faz({ type: 'island-axis', axis, value: 4 })
              m.faz({ type: 'island-axis', axis, value: 0 })
            },
          },
        ]),
      ),
      'contact-apart': {
        texto: 'Prepare uma separação e teste o encontro.',
        faz: (m) => {
          m.faz({ type: 'island-axis', axis: 'y', value: 4 })
          m.faz({ type: 'island-test' })
        },
      },
      'contact-touch': {
        texto: 'Aproxime os objetos e teste o encontro.',
        faz: (m) => {
          m.faz({ type: 'island-axis', axis: 'y', value: 1 })
          m.faz({ type: 'island-test' })
        },
      },
    },
    mostra: (s) => s.island3d?.view === 'side',
  },
  'copy-vs-original': {
    pedidos: {
      exported: {
        texto: 'Aperte Exportar e olhe o lado da aula.',
        faz: (m) => m.faz({ type: 'export-file' }),
      },
      imported: {
        texto: 'Com o arquivo pronto, aperte Importar.',
        faz: (m) => {
          if (!m.estado.copies.fileColor) m.faz({ type: 'export-file' })
          m.faz({ type: 'import-file' })
        },
      },
      independent: {
        texto: 'Com jogo nos dois lados, pinte a nave de um lado só.',
        faz: (m) => {
          if (!m.estado.copies.fileColor) m.faz({ type: 'export-file' })
          if (!m.estado.copies.studioColor) m.faz({ type: 'import-file' })
          m.faz({ type: 'recolor', side: 'studio', color: 'rosa' })
        },
      },
    },
    mostra: (s) => s.copies.fileColor !== null && s.copies.lessonColor !== null,
  },
  'published-copy': {
    pedidos: {
      'first-publish': {
        texto: 'Aperte Publicar e olhe as duas telas.',
        faz: (m) => m.faz({ type: 'publish' }),
      },
      'only-project': {
        texto: 'Depois de publicar, troque a cor da nave e olhe as duas telas.',
        faz: (m) => {
          if (!m.estado.copies.posts.length) m.faz({ type: 'publish' })
          m.faz({ type: 'recolor', side: 'project', color: 'rosa' })
        },
      },
      republish: {
        texto: 'Com a cor trocada, aperte Publicar de novo.',
        faz: (m) => {
          if (!m.estado.copies.posts.length) m.faz({ type: 'publish' })
          if (m.estado.copies.projectColor === m.estado.copies.posts.at(-1)?.color)
            m.faz({ type: 'recolor', side: 'project', color: 'rosa' })
          m.faz({ type: 'publish' })
        },
      },
    },
    mostra: (s) =>
      s.copies.posts.length > 0 && s.copies.posts.at(-1)?.color !== s.copies.projectColor,
  },
  'same-rules-new-skin': {
    pedidos: {
      'skin-only': {
        texto: 'Troque o tema para carrinho e olhe a lista de regras.',
        faz: (m) => m.faz({ type: 'skin', theme: 'road' }),
      },
      'three-skins': {
        texto: 'Passe pelos três temas.',
        faz: (m) => {
          m.faz({ type: 'skin', theme: 'road' })
          m.faz({ type: 'skin', theme: 'sea' })
        },
      },
      'rule-off': {
        texto: 'Desligue a regra de atirar e jogue um pouco.',
        faz: (m) => {
          m.faz({ type: 'rule-toggle', enabled: false })
          m.faz({ type: 'play-shoot' })
          m.tempo(1)
        },
      },
    },
    mostra: (s) => s.skinGame.theme === 'road' && s.skinGame.shootEnabled,
  },
  'fixed-vs-read': {
    pedidos: {
      'same-spot': {
        texto: 'Com o x em o número 400, atire, leve a nave para outro lugar e atire de novo.',
        faz: (m) => {
          m.faz({ type: 'value-source', source: 'fixed' })
          m.faz({ type: 'shoot' })
          m.faz({ type: 'place', x: m.estado.fixedRead.heroX === 640 ? 200 : 640, y: 0 })
          m.faz({ type: 'shoot' })
        },
      },
      follows: {
        texto: 'Troque para o centro x da nave, leve a nave para outro lugar e atire.',
        faz: (m) => {
          m.faz({ type: 'value-source', source: 'read' })
          m.faz({ type: 'place', x: m.estado.fixedRead.heroX === 640 ? 200 : 640, y: 0 })
          m.faz({ type: 'shoot' })
        },
      },
      'box-marks': {
        texto: 'Ligue as marcas da caixa da nave e atire com o centro x da nave.',
        faz: (m) => {
          m.faz({ type: 'value-source', source: 'read' })
          m.faz({ type: 'box-marks', on: true })
          m.faz({ type: 'shoot' })
        },
      },
    },
    mostra: (s) => s.fixedRead.marks.filter((mark) => mark.source === 'fixed').length >= 2,
  },
  'collision-pair': {
    pedidos: {
      'whole-group': {
        texto: 'Deixe os dois seletores no grupo inteiro e deixe a trombada acontecer.',
        faz: (m) => {
          m.faz({ type: 'command-target', subject: 'shot', target: 'group' })
          m.faz({ type: 'command-target', subject: 'rock', target: 'group' })
          m.faz({ type: 'reset' })
          m.tempo(1)
        },
      },
      'just-the-pair': {
        texto:
          'Troque os dois seletores para os apelidos, volte ao começo e deixe a trombada acontecer.',
        faz: (m) => {
          m.faz({ type: 'command-target', subject: 'shot', target: 'alias' })
          m.faz({ type: 'command-target', subject: 'rock', target: 'alias' })
          m.faz({ type: 'reset' })
          m.tempo(1)
        },
      },
      'others-stay': {
        texto:
          'Com os apelidos escolhidos, deixe o tempo passar até as outras duas pedras saírem pela borda de baixo.',
        faz: (m) => {
          if (!m.estado.collisionPair.pairedAliases) {
            m.faz({ type: 'command-target', subject: 'shot', target: 'alias' })
            m.faz({ type: 'command-target', subject: 'rock', target: 'alias' })
            m.faz({ type: 'reset' })
            m.tempo(1)
          }
          m.tempo(2)
        },
      },
    },
    mostra: (s) => s.collisionPair.collided && s.collisionPair.rocks.length === 0,
  },
  invincibility: {
    pedidos: {
      'no-shield': {
        texto: 'Deixe a proteção em 0 e avance até passar a terceira pedra.',
        faz: (m) => {
          m.faz({ type: 'shield', frames: 0 })
          m.faz({ type: 'reset' })
          m.tempo(1)
        },
      },
      window: {
        texto: 'Ponha a proteção em 45, volte ao começo e avance até passar a terceira pedra.',
        faz: (m) => {
          m.faz({ type: 'shield', frames: 45 })
          m.faz({ type: 'reset' })
          m.tempo(1)
        },
      },
      expires: {
        texto: 'Ponha a proteção em 15, volte ao começo e avance até passar a terceira pedra.',
        faz: (m) => {
          m.faz({ type: 'shield', frames: 15 })
          m.faz({ type: 'reset' })
          m.tempo(1)
        },
      },
    },
    mostra: (s) => s.invincibility.struck.length === 3 && s.invincibility.hearts === 2,
  },
  'number-line': {
    pedidos: {
      colder: {
        texto: 'Aperte Somar -1 três vezes e olhe onde o marcador para.',
        faz: (m) => {
          m.faz({ type: 'reset' })
          for (let i = 0; i < 3; i++) m.faz({ type: 'sum-minus-one' })
        },
      },
      greater: {
        texto: 'Volte ao começo e troque o sinal para o biquinho que aponta para a direita.',
        faz: (m) => {
          m.faz({ type: 'reset' })
          m.faz({ type: 'compare-op', operator: '>' })
        },
      },
      stops: {
        texto: 'Com o biquinho escolhido, leve o marcador até o -9.',
        faz: (m) => {
          m.faz({ type: 'compare-op', operator: '>' })
          m.faz({ type: 'step-value', value: -9 })
        },
      },
      silent: {
        texto: 'Volte ao começo, ponha o sinal no igual e aperte Somar -1 quatro vezes.',
        faz: (m) => {
          m.faz({ type: 'reset' })
          m.faz({ type: 'compare-op', operator: '=' })
          for (let i = 0; i < 4; i++) m.faz({ type: 'sum-minus-one' })
        },
      },
    },
    mostra: (s) => s.numberLine.value === -5 && s.numberLine.operator === '>',
  },
  'unique-names': {
    pedidos: {
      missing: {
        texto: 'Tire o bloco de cima e olhe os três blocos e a tela.',
        faz: (m) => m.faz({ type: 'toggle-block', present: false }),
      },
      clash: {
        texto: 'Ponha o bloco de cima de volta e escolha nave também no bloco de baixo.',
        faz: (m) => {
          m.faz({ type: 'toggle-block', present: true })
          m.faz({ type: 'name-field', name: 'nave' })
        },
      },
      'own-name': {
        texto: 'No bloco de baixo, troque nave por folha-nave.',
        faz: (m) => {
          if (!m.viu('clash')) m.faz({ type: 'name-field', name: 'nave' })
          m.faz({ type: 'name-field', name: 'folha-nave' })
        },
      },
    },
    mostra: (s) => uniqueNamesWarning(s.uniqueNames) === 'clash',
  },
  'motion-amount': {
    pedidos: {
      'no-change': {
        texto: 'Deixe os dois controles em 0 e olhe a Prévia.',
        faz: (m) => {
          m.faz({ type: 'nudge', piece: 'crater', amount: 0 })
          m.faz({ type: 'nudge', piece: 'body', amount: 0 })
          m.faz({ type: 'play', on: true })
          m.tempo(0.25)
        },
      },
      'local-move': {
        texto: 'Deixe o tanto da pedra inteira em 0 e ponha o da cratera entre 3 e 6.',
        faz: (m) => {
          m.faz({ type: 'nudge', piece: 'body', amount: 0 })
          m.faz({ type: 'nudge', piece: 'crater', amount: 4 })
          m.faz({ type: 'play', on: true })
          m.tempo(0.25)
        },
      },
      'too-much': {
        texto: 'Ponha o tanto que a pedra inteira anda em 10 ou mais.',
        faz: (m) => {
          m.faz({ type: 'nudge', piece: 'body', amount: 10 })
          m.faz({ type: 'play', on: true })
          m.tempo(0.25)
        },
      },
    },
    mostra: (s) =>
      s.motionAmount.previewFrame === 0 && s.motionAmount.crater === 0 && s.motionAmount.body === 0,
  },
  'two-clocks': {
    pedidos: {
      'more-rocks': {
        texto: 'Deixe a animação em 8, ponha o relógio em 20 e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'rate', perSecond: 8 })
          m.faz({ type: 'birth-every', frames: 20 })
          m.faz({ type: 'reset' })
          m.tempo(2)
        },
      },
      'faster-spin': {
        texto: 'Deixe o relógio em 40, ponha a animação em 16 e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'birth-every', frames: 40 })
          m.faz({ type: 'rate', perSecond: 16 })
          m.faz({ type: 'reset' })
          m.tempo(3)
        },
      },
      'each-one': {
        texto:
          'Deixe o tempo passar até nascerem três pedras e olhe o número em cima de cada uma na hora em que ela entra.',
        faz: (m) => m.ate((state) => state.twoClocks.born >= 3, 5),
      },
    },
    mostra: (s) =>
      s.twoClocks.born >= 3 && s.twoClocks.birthEvery === 20 && s.twoClocks.animationRate === 8,
  },
  'once-vs-always': {
    pedidos: {
      once: {
        texto: 'Ponha a ação de preparação em Ao iniciar e comece o jogo.',
        faz: (m) => {
          if (m.estado.once.frames) m.faz({ type: 'reset' })
          m.faz({ type: 'place-in-area', card: 'paint', area: 'start' })
          m.tempo(1)
        },
      },
      always: {
        texto: 'Ponha a ação de movimento em Enquanto estiver rodando e comece o jogo.',
        faz: (m) => {
          if (m.estado.once.frames) m.faz({ type: 'reset' })
          m.faz({ type: 'place-in-area', card: 'move', area: 'loop' })
          m.tempo(1)
        },
      },
      'lives-loop': {
        texto:
          'Depois de testar Ao iniciar, ponha Dar três vidas à nave em Enquanto estiver rodando e comece o jogo.',
        faz: (m) => {
          m.faz({ type: 'place-in-area', card: 'lives', area: 'start' })
          m.tempo(1.5)
          m.faz({ type: 'reset' })
          m.faz({ type: 'place-in-area', card: 'lives', area: 'loop' })
          m.tempo(2.25)
        },
      },
      both: {
        texto:
          'Deixe a preparação em Ao iniciar e o movimento em Enquanto estiver rodando; comece o jogo.',
        faz: (m) => {
          if (m.estado.once.frames) m.faz({ type: 'reset' })
          m.faz({ type: 'place-in-area', card: 'create', area: 'start' })
          m.faz({ type: 'place-in-area', card: 'move', area: 'loop' })
          m.tempo(1.5)
        },
      },
      'on-event': {
        texto: 'Ponha a ação do evento em Quando acontecer e comece o jogo sem apertar a tecla.',
        faz: (m) => {
          m.faz({ type: 'place-in-area', card: 'event', area: 'event' })
          m.tempo(1)
        },
      },
      'key-fires': {
        texto: 'Com a ação do evento em Quando acontecer, aperte a tecla.',
        faz: (m) => {
          m.faz({ type: 'place-in-area', card: 'event', area: 'event' })
          m.faz({ type: 'trigger' })
        },
      },
      flood: {
        texto: 'Ponha Criar um tiro em Enquanto estiver rodando e comece o jogo.',
        faz: (m) => {
          m.faz({ type: 'place-in-area', card: 'event', area: 'loop' })
          m.tempo(1.5)
        },
      },
    },
    mostra: (s) => s.once.frames > 0 && s.once.fires.paint === 1,
  },
  coordinates: {
    pedidos: {
      right: {
        texto: 'Aumente só o x.',
        faz: (m) => m.faz({ type: 'place', x: m.estado.place.x + 20, y: m.estado.place.y }),
      },
      down: {
        texto: 'Aumente só o y.',
        faz: (m) => m.faz({ type: 'place', x: m.estado.place.x, y: m.estado.place.y + 20 }),
      },
      // ⚠️ Lote 5: `origin` entrou no lugar de `same-x`, que caía junto com `down`. Com ela a
      // revelação deixou de coincidir com a conclusão, e a exceção desta cena saiu da lista.
      origin: {
        texto: 'Leve o Dino para x 0 e y 0.',
        faz: (m) => {
          const { x, y } = m.estado.place
          // Já no canto: chegar pede sair dele primeiro.
          if (x === 0 && y === 0) m.faz({ type: 'place', x: 20, y: 0 })
          if (m.estado.place.x !== 0) m.faz({ type: 'place', x: 0, y: m.estado.place.y })
          m.faz({ type: 'place', x: 0, y: 0 })
        },
      },
    },
    mostra: (s) => s.place.y > s.place.fromY && s.place.x === s.place.fromX,
  },
  'screen-reader': {
    pedidos: {
      'heard-empty': {
        texto: 'Aperte Ouvir a tela com o campo vazio.',
        faz: (m) => {
          m.faz({ type: 'describe', text: '' })
          m.faz({ type: 'listen' })
        },
      },
      'says-goal': {
        texto: 'Escreva o que se faz no jogo e aperte Ouvir a tela de novo.',
        faz: (m) => {
          m.faz({ type: 'describe', text: 'Pule os cactos' })
          m.faz({ type: 'listen' })
        },
      },
      'says-control': {
        texto: 'Escreva também qual tecla usar e aperte Ouvir a tela de novo.',
        faz: (m) => {
          m.faz({ type: 'describe', text: 'Pule os cactos apertando espaço' })
          m.faz({ type: 'listen' })
        },
      },
      'says-all-controls': {
        texto: 'Escreva também a seta para cima e o toque na tela, e aperte Ouvir a tela de novo.',
        faz: (m) => {
          m.faz({
            type: 'describe',
            text: 'Corra com o dino e pule os cactos apertando espaço, com a seta para cima ou com toque na tela.',
          })
          m.faz({ type: 'listen' })
        },
      },
    },
    mostra: (s) => s.description.heard === 'Tela do jogo. Imagem.',
  },
  'stage-size': {
    pedidos: {
      'border-on': {
        texto: 'Ligue a borda da tela.',
        faz: (m) => m.faz({ type: 'border', visible: true }),
      },
      resized: {
        texto: 'Com a borda à vista, mude a largura ou a altura.',
        faz: (m) => {
          m.faz({ type: 'border', visible: true })
          m.faz({ type: 'stage', width: m.estado.stage.width - 20, height: m.estado.stage.height })
        },
      },
      target: {
        texto: 'Deixe a tela em 480 por 270.',
        faz: (m) => m.faz({ type: 'stage', width: 480, height: 270 }),
        // ⚠️ Lote 5: os números nascem FECHADOS até a borda aparecer, e o motor só conta a chegada
        // com a borda à vista.
        abreDepois: 'border-on',
      },
    },
    mostra: (s) => s.stage.border,
  },
  'draw-loop': {
    pedidos: {
      frozen: {
        // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5): "aperte Avançar 1 quadro", o
        // botão que a instrução nomeia. Um quadro basta.
        texto:
          'Com o Dino na tela, desenhe só no começo, sem limpar a tela, e aperte Avançar 1 quadro.',
        faz: (m) => {
          // "Com o Dino na tela": se a limpeza deixou a tela vazia, é preciso desenhar antes.
          if (drawLoopOnScreen(m.estado) === 0) {
            m.faz({ type: 'loop', on: true })
            m.quadro()
          }
          m.faz({ type: 'loop', on: false })
          m.faz({ type: 'erase', on: false })
          m.quadro()
        },
      },
      trail: {
        texto: 'Desenhe o Dino a cada quadro, sem limpar a tela, e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'loop', on: true })
          m.faz({ type: 'erase', on: false })
          m.tempo()
        },
      },
      moving: {
        texto: 'Desenhe o Dino a cada quadro, ligue Limpar a tela antes e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'loop', on: true })
          m.faz({ type: 'erase', on: true })
          m.tempo()
        },
      },
    },
    mostra: (s) => drawLoopOnScreen(s) >= 2,
  },
  // ⚠️ O ateliê foi redesenhado no lote 5 do Raio-X (G4): a prévia e a velocidade do Pinta, o fogo que
  // cresce, os dois espelhos no meio da grade, uma lupa para as duas pedras e a largura do recorte.
  frames: {
    pedidos: {
      'two-drawings': {
        texto: 'Com a prévia parada, passe do quadro 1 para o quadro 2.',
        faz: (m) => {
          m.faz({ type: 'play', on: false })
          m.faz({ type: 'frame', index: 1 })
          m.faz({ type: 'frame', index: 2 })
        },
      },
      'slow-shows-two': {
        texto: 'Ponha a velocidade em 2, ligue a prévia e espere.',
        faz: (m) => {
          m.faz({ type: 'rate', perSecond: 2 })
          m.faz({ type: 'play', on: true })
          m.tempo(3)
        },
      },
      movement: {
        texto: 'Ponha a velocidade em 8 e deixe a prévia tocar.',
        faz: (m) => {
          m.faz({ type: 'rate', perSecond: 8 })
          m.faz({ type: 'play', on: true })
          m.tempo()
        },
      },
      'paused-one': {
        texto: 'Com a prévia rápida tocando, pare a prévia.',
        faz: (m) => {
          // "Com a prévia rápida tocando" é o ponto de partida: quem não está nele, chega nele.
          const { playing, rate } = m.estado.animation
          if (!playing || rate < 8) {
            m.faz({ type: 'rate', perSecond: 8 })
            m.faz({ type: 'play', on: true })
            m.tempo()
          }
          m.faz({ type: 'play', on: false })
        },
      },
      'same-frames': {
        texto: 'Deixe o quadro 2 igual ao quadro 1 e ligue a prévia rápida.',
        faz: (m) => {
          m.faz({ type: 'same-frames', on: true })
          m.faz({ type: 'rate', perSecond: 8 })
          m.faz({ type: 'play', on: true })
          m.tempo()
        },
      },
    },
    // A resposta ("um quadro de cada vez") é a prévia PARADA com um quadro só na tela.
    mostra: (s) => !s.animation.playing,
  },
  'onion-skin': {
    pedidos: {
      'blind-move': {
        texto: 'No quadro 2, com o fantasma desligado, mude o tamanho do fogo 2.',
        faz: (m) => {
          m.faz({ type: 'frame', index: 2 })
          m.faz({ type: 'onion', on: false })
          m.faz({ type: 'shift', offset: m.estado.animation.shift === 48 ? 40 : 48 })
        },
      },
      'ghost-on': {
        texto: 'Vá para o quadro 2 e ligue o fantasma.',
        faz: (m) => {
          m.faz({ type: 'frame', index: 2 })
          m.faz({ type: 'onion', on: true })
        },
      },
      'even-step': {
        texto:
          'No quadro 2, com o fantasma ligado, deixe o fogo 2 um pouco maior que o fogo 1, sem passar da borda.',
        faz: (m) => {
          m.faz({ type: 'frame', index: 2 })
          m.faz({ type: 'onion', on: true })
          m.faz({ type: 'shift', offset: 20 })
        },
      },
    },
    mostra: (s) => s.animation.onion && s.animation.frame === 2,
  },
  symmetry: {
    pedidos: {
      // ⚠️ Mudou de propósito (consertos do review da onda B do lote 5): os dois espelhos são duas chaves,
      // e cada pedido diz QUAIS ficam ligados ("os dois desligados", "só o lado a lado").
      'one-side': {
        texto: 'Com os dois espelhos desligados, pinte a asa.',
        faz: (m) => {
          m.faz({ type: 'mirror-mode', mode: 'off' })
          m.faz({ type: 'trace', piece: 'asa' })
        },
      },
      'two-sides': {
        texto: 'Deixe ligado só o Espelho lado a lado e pinte a asa.',
        faz: (m) => {
          m.faz({ type: 'mirror-mode', mode: 'x' })
          m.faz({ type: 'trace', piece: 'asa' })
        },
      },
      'axis-decides': {
        texto: 'Deixe ligado só o espelho de cima e de baixo e pinte a asa.',
        faz: (m) => {
          m.faz({ type: 'mirror-mode', mode: 'y' })
          m.faz({ type: 'trace', piece: 'asa' })
        },
        // A opção "cima e baixo" da bancada abre depois do lado a lado.
        abreDepois: 'two-sides',
      },
      'fill-ignores-mirror': {
        texto: 'Deixe ligado o Espelho lado a lado e encha a asa com o Balde de tinta.',
        faz: (m) => {
          m.faz({ type: 'mirror-mode', mode: 'x' })
          m.faz({ type: 'fill' })
        },
      },
    },
    mostra: (s) => s.mirror.on && s.mirror.axis === 'x' && s.mirror.marks.includes('asa|x'),
  },
  'pixel-vector': {
    pedidos: {
      // ⚠️ Mudou de propósito (consertos do review da onda B do lote 5, M5): "perto" é 4.
      stairs: {
        texto: 'Deixe Aproximar em 4 vezes ou mais.',
        faz: (m) => m.faz({ type: 'inspect', kind: m.estado.pixels.kind, zoom: 4 }),
      },
      smooth: {
        texto: 'Deixe Aproximar em 6 vezes ou mais.',
        faz: (m) => m.faz({ type: 'inspect', kind: m.estado.pixels.kind, zoom: 6 }),
      },
      alike: {
        texto: 'Depois de aproximar, volte Aproximar para 1 ou 2 vezes.',
        faz: (m) => {
          m.faz({ type: 'inspect', kind: m.estado.pixels.kind, zoom: 4 })
          m.faz({ type: 'inspect', kind: m.estado.pixels.kind, zoom: 1 })
        },
      },
    },
    // "Só a de pixel vira degraus": com a lupa em 4 as duas pedras estão de perto, lado a lado.
    mostra: (s) => s.pixels.zoom >= 4,
  },
  'sheet-vs-sprite': {
    pedidos: {
      squeezed: {
        texto: 'Escolha a largura 64 e olhe o jogo.',
        faz: (m) => m.faz({ type: 'crop', width: 64 }),
      },
      'crop-half': {
        texto: 'Escolha a largura 16 e olhe o jogo.',
        faz: (m) => m.faz({ type: 'crop', width: 16 }),
      },
      'crop-whole': {
        texto: 'Escolha a largura 32 e olhe o jogo.',
        faz: (m) => m.faz({ type: 'crop', width: 32 }),
      },
      // ⚠️ Mudou de propósito (consertos do review da onda B do lote 5, B8): a nave do jogo BEM maior ou
      // bem menor (fora de 40 a 70); 64 e 72 eram um toque no + da bancada.
      'size-apart': {
        texto: 'Com o recorte de 32, deixe a nave do jogo bem maior ou bem menor e olhe a folha.',
        faz: (m) => {
          m.faz({ type: 'crop', width: 32 })
          m.faz({ type: 'sprite', size: m.estado.sheet.size === 80 ? 30 : 80 })
        },
      },
    },
    // A resposta da previsão do modelo ("metade da nave") é o recorte de 16 no jogo.
    mostra: (s) => s.sheet.width === 16,
  },
  world: {
    pedidos: {
      hidden: {
        texto: 'Crie o Dino nos bastidores.',
        faz: (m) => {
          if (!m.estado.world.created) m.faz({ type: 'create' })
        },
      },
      visible: {
        texto: 'Mostre o Dino na tela do jogo.',
        faz: (m) => {
          if (!m.estado.world.created) m.faz({ type: 'create' })
          ligado(m, 'draw', true)
        },
      },
    },
    mostra: (s) => s.world.created && !s.world.drawn,
  },
  layers: {
    pedidos: {
      front: {
        texto: 'Leve o Dino para o fim da ordem de desenhar.',
        faz: (m) => m.faz({ type: 'layer', front: true }),
      },
      covered: {
        texto: 'Com o Dino no fim da ordem de desenhar, leve a floresta para o fim.',
        faz: (m) => {
          m.faz({ type: 'layer', front: true })
          m.faz({ type: 'layer', front: false })
        },
      },
      // ⚠️ A terceira missão (full review de experiência, M4): "de novo" é o Dino ter ido, a floresta ter
      // voltado e o Dino ir outra vez.
      'back-in-front': {
        texto: 'Leve o Dino de novo para o fim da ordem de desenhar.',
        faz: (m) => {
          m.faz({ type: 'layer', front: true })
          m.faz({ type: 'layer', front: false })
          m.faz({ type: 'layer', front: true })
        },
      },
    },
    mostra: (s) => s.world.front,
  },
  gravity: {
    pedidos: {
      floating: {
        texto: 'Com a gravidade desligada, faça o Dino pular e espere.',
        faz: (m) => {
          ligado(m, 'gravity', false)
          if (m.estado.flight.time !== null) m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'tap' })
          m.tempo(2)
        },
      },
      landed: {
        texto: 'Com o Dino no ar, ligue a gravidade e espere.',
        faz: (m) => {
          if (m.estado.flight.time === null) m.faz({ type: 'jump', input: 'tap' })
          ligado(m, 'gravity', true)
          m.ate((s) => s.flight.time === null)
        },
        abreDepois: 'floating',
      },
    },
    mostra: (s) => !s.flight.atGravity && s.flight.y > 0,
  },
  impulse: {
    pedidos: {
      'first-height': {
        texto: 'Faça o Dino pular e espere o salto terminar.',
        faz: (m) => {
          m.faz({ type: 'jump', input: 'tap' })
          m.ate((s) => s.flight.time === null)
        },
      },
      'other-height': {
        texto: 'Pule com impulso 9 e depois com impulso 14.',
        faz: (m) => {
          m.faz({ type: 'impulse', force: 9 })
          m.faz({ type: 'jump', input: 'tap' })
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'impulse', force: 14 })
          m.faz({ type: 'jump', input: 'tap' })
          m.ate((s) => s.flight.time === null)
        },
      },
    },
    mostra: (s) => s.flight.peak >= 150 && s.flight.before > 0,
    revelaNaConclusao: 'são duas metas, e a resposta precisa dos dois saltos.',
  },
  'jump-sound': {
    pedidos: {
      'false-sound': {
        texto: 'Com Tocar efeito em Quando apertar Espaço, aperte Espaço duas vezes no mesmo pulo.',
        faz: (m) => {
          ligado(m, 'sound', false)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'key' })
          m.tempo(0.2)
          m.faz({ type: 'jump', input: 'key' })
        },
      },
      'silent-jump': {
        texto: 'Com Tocar efeito em Quando apertar Espaço, pule tocando no Dino.',
        faz: (m) => {
          ligado(m, 'sound', false)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'tap' })
        },
      },
      'quiet-air': {
        texto: 'Com Tocar efeito em Quando o Dino pular, aperte Espaço duas vezes no mesmo pulo.',
        faz: (m) => {
          ligado(m, 'sound', true)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'key' })
          m.tempo(0.2)
          m.faz({ type: 'jump', input: 'key' })
        },
      },
      'key-sound': {
        texto: 'Com Tocar efeito em Quando o Dino pular, pule pela tecla Espaço.',
        faz: (m) => {
          ligado(m, 'sound', true)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'key' })
        },
      },
      'tap-sound': {
        texto: 'Com Tocar efeito em Quando o Dino pular, pule tocando no Dino.',
        faz: (m) => {
          ligado(m, 'sound', true)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'tap' })
        },
      },
      'every-jump': {
        texto:
          'Leve Tocar efeito para Quando o Dino pular. Depois pule pela tecla Espaço e tocando no Dino.',
        faz: (m) => {
          ligado(m, 'sound', true)
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'key' })
          m.ate((s) => s.flight.time === null)
          m.faz({ type: 'jump', input: 'tap' })
        },
      },
    },
    mostra: (s) => s.sound.count > s.sound.jumps,
  },
  spawn: {
    pedidos: {
      'every-frame': {
        texto: 'Com Criar cacto em A cada quadro, deixe o tempo passar um segundo inteiro.',
        faz: (m) => {
          if (m.estado.crowd.timer) ligado(m, 'timer', false)
          m.tempo(1.2)
        },
      },
      'with-timer': {
        texto:
          'Leve Criar cacto para dentro do relógio e deixe o tempo passar até nascerem dois cactos.',
        faz: (m) => {
          ligado(m, 'timer', true)
          m.ate((s) => s.crowd.born >= 2)
        },
      },
    },
    mostra: (s) => !s.crowd.timer && s.crowd.born >= 20,
  },
  cleanup: {
    pedidos: {
      'invisible-stored': {
        texto: 'Deixe o tempo passar até dois cactos saírem da tela.',
        faz: (m) => {
          if (m.estado.crowd.cleanup) ligado(m, 'cleanup', false)
          m.ate(
            (s) =>
              s.crowd.born - s.crowd.removed - sceneCactiOnScreen(s.crowd) >= 2 && !s.crowd.cleanup,
          )
        },
      },
      'rule-removes': {
        texto: 'Ligue Tirar do grupo quem sair da tela e deixe o tempo passar até dois saírem.',
        faz: (m) => {
          ligado(m, 'cleanup', true)
          m.tempo(2)
        },
        abreDepois: 'invisible-stored',
      },
    },
    mostra: (s) => s.crowd.born - s.crowd.removed - sceneCactiOnScreen(s.crowd) >= 2,
  },
  'game-state': {
    pedidos: {
      outside: {
        texto: 'No início, com Criar cacto fora do Se, deixe o tempo passar.',
        faz: (m) => {
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          ligado(m, 'condition', false)
          m.tempo()
        },
      },
      waiting: {
        texto:
          'Leve Criar cacto para dentro de Se o estado do jogo é jogando e deixe o tempo passar 2 segundos no início.',
        faz: (m) => {
          ligado(m, 'condition', true)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.tempo(2)
        },
      },
      playing: {
        texto: 'Com Criar cacto dentro do Se, comece a partida e deixe o tempo passar.',
        faz: (m) => {
          ligado(m, 'condition', true)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'tap' })
          m.tempo()
        },
      },
    },
    mostra: (s) => s.match.screen === 'start' && s.crowd.born > 0,
  },
  controls: {
    pedidos: {
      'missing-touch': {
        texto: 'Com Começar em Quando apertar a tecla, toque na tela de início.',
        faz: (m) => {
          ligado(m, 'touch', false)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      'start-tap': {
        texto:
          'Leve Começar para Quando apertar qualquer tecla ou tocar na tela, e toque na tela de início.',
        faz: (m) => {
          ligado(m, 'touch', true)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      'start-key': {
        texto: 'Na tela de início, aperte Enter.',
        faz: (m) => {
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'key' })
        },
      },
    },
    mostra: (s) => s.match.screen === 'start',
  },
  'touch-response': {
    pedidos: {
      'touched-bush': {
        texto: 'Teste a reação no arbusto.',
        faz: (m) => {
          ligado(m, 'touch', true)
          m.faz({ type: 'touch-hiding-place', id: 0 })
        },
      },
      'touched-rocks': {
        texto: 'Teste a reação nas pedras.',
        faz: (m) => {
          ligado(m, 'touch', true)
          m.faz({ type: 'touch-hiding-place', id: 1 })
        },
      },
      'no-response': {
        texto: 'Toque no esconderijo antes de ligar a reação.',
        faz: (m) => {
          ligado(m, 'touch', false)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      responds: {
        texto: 'Ligue a reação ao toque e toque no esconderijo de novo.',
        faz: (m) => {
          ligado(m, 'touch', true)
          if (m.estado.match.screen !== 'start') m.faz({ type: 'home' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      'second-target': {
        texto: 'Clique em Testar com outro esconderijo e toque nas pedras.',
        faz: (m) => {
          ligado(m, 'touch', true)
          if (!m.estado.evidence.discoveries.includes('responds'))
            m.faz({ type: 'start', input: 'tap' })
          if (m.estado.match.gardenRound !== 2) m.faz({ type: 'other-hiding-place' })
          m.faz({ type: 'touch-hiding-place', id: 1 })
        },
      },
    },
    mostra: (s) => s.match.screen === 'playing',
    revelaNaConclusao:
      'A resposta sobre a reação ao toque só aparece quando a criança liga a ação e toca novamente.',
  },
  'found-counter': {
    pedidos: {
      'first-find': {
        texto: 'Toque em um esconderijo.',
        faz: (m) => m.faz({ type: 'find-character', id: 0 }),
      },
      'second-find': {
        texto: 'Toque em outro esconderijo.',
        faz: (m) => {
          m.faz({ type: 'find-character', id: 0 })
          m.faz({ type: 'find-character', id: 1 })
        },
      },
      'no-find': {
        texto: 'Toque fora dos esconderijos depois de encontrar alguém.',
        faz: (m) => {
          m.faz({ type: 'find-character', id: 0 })
          m.faz({ type: 'look-around' })
        },
      },
      repeat: {
        texto: 'Toque de novo onde um personagem apareceu.',
        faz: (m) => {
          if (!m.estado.match.foundIds?.includes(0)) m.faz({ type: 'find-character', id: 0 })
          m.faz({ type: 'find-character', id: 0 })
        },
      },
      'back-to-zero': {
        texto: 'Use Recomeçar a busca depois de encontrar alguém.',
        faz: (m) => {
          m.faz({ type: 'find-character', id: 0 })
          m.faz({ type: 'restart-search' })
        },
      },
    },
    mostra: (s) => s.match.points > 0 && s.caption.includes('continua igual'),
  },
  'collect-and-remember': {
    pedidos: {
      'collected-without-memory': {
        texto: 'Com Guardar a coleta desligado, encoste na chave e acompanhe temChave.',
        faz: (m) => {
          m.faz({ type: 'remember-collection', enabled: false })
          m.faz({ type: 'collect-key' })
        },
      },
      'collected-with-memory': {
        texto: 'Recomece, ligue Guardar a coleta e encoste na chave.',
        faz: (m) => {
          m.faz({ type: 'restart-collection' })
          m.faz({ type: 'remember-collection', enabled: true })
          m.faz({ type: 'collect-key' })
        },
      },
      'remembered-after-leaving': {
        texto: 'Depois de guardar a coleta, clique em Afastar e confira temChave.',
        faz: (m) => {
          m.faz({ type: 'remember-collection', enabled: true })
          m.faz({ type: 'collect-key' })
          m.faz({ type: 'leave-key' })
        },
      },
      'reset-after-remembering': {
        texto: 'Depois de guardar a coleta, recomece a partida e confira o valor.',
        faz: (m) => {
          m.faz({ type: 'remember-collection', enabled: true })
          m.faz({ type: 'collect-key' })
          m.faz({ type: 'restart-collection' })
        },
      },
    },
    mostra: (s) => !s.collection.keyPresent && !s.collection.hasKey,
  },
  'lighthouse-key': {
    pedidos: {
      'locked-without-key': {
        texto: 'Teste a porta sem levar a chave.',
        faz: (m) => {
          m.faz({ type: 'key-state', hasKey: false })
          m.faz({ type: 'try-lighthouse-door' })
        },
      },
      'opened-with-key': {
        texto: 'Leve a chave e teste a porta outra vez.',
        faz: (m) => {
          m.faz({ type: 'key-state', hasKey: true })
          m.faz({ type: 'try-lighthouse-door' })
        },
      },
      // O caso do não (Ilha do Farol, aula 3, 02/11/2026): as duas perguntas com a mesma chave.
      ...Object.fromEntries(
        ([true, false] as const).map((comChave) => [
          comChave ? 'not-flips-with-key' : 'not-flips-without-key',
          {
            texto: `${comChave ? 'Com' : 'Sem'} a chave, teste a porta com a pergunta sem o não e com o não: clique em Testar a porta em cada uma.`,
            faz: (m: Maos) => {
              m.faz({ type: 'key-state', hasKey: comChave })
              m.faz({ type: 'door-question', not: false })
              m.faz({ type: 'try-lighthouse-door' })
              m.faz({ type: 'door-question', not: true })
              m.faz({ type: 'try-lighthouse-door' })
            },
          },
        ]),
      ),
    },
    mostra: (s) =>
      s.lighthouse.door === 'closed' && s.evidence.discoveries.includes('locked-without-key'),
  },
  'coin-counter': {
    pedidos: {
      'each-adds': {
        texto: 'Use Encostar na moeda em duas moedas diferentes.',
        faz: (m) => {
          m.faz({ type: 'touch-coin', coin: 0 })
          m.faz({ type: 'touch-coin', coin: 1 })
        },
      },
      'no-double': {
        texto:
          'Com A moeda some ligado, pegue uma moeda, clique em Afastar e use Encostar na moeda nela de novo.',
        faz: (m) => {
          m.faz({ type: 'coin-disappears', enabled: true })
          m.faz({ type: 'touch-coin', coin: 2 })
          m.faz({ type: 'leave-coin' })
          m.faz({ type: 'touch-coin', coin: 2 })
        },
      },
      'counts-again': {
        texto:
          'Desligue A moeda some, pegue uma moeda, clique em Afastar e use Encostar na moeda nela outra vez.',
        faz: (m) => {
          m.faz({ type: 'coin-disappears', enabled: false })
          m.faz({ type: 'touch-coin', coin: 3 })
          m.faz({ type: 'leave-coin' })
          m.faz({ type: 'touch-coin', coin: 3 })
        },
      },
      kept: {
        texto: 'Depois de pegar uma moeda, clique em Afastar e olhe moedas.',
        faz: (m) => {
          m.faz({ type: 'touch-coin', coin: 4 })
          m.faz({ type: 'leave-coin' })
        },
      },
      'below-goal': {
        texto: 'Pegue de uma a quatro moedas e clique em Encostar no baú.',
        faz: (m) => {
          m.faz({ type: 'restart-coins' })
          m.faz({ type: 'touch-coin', coin: 0 })
          m.faz({ type: 'try-chest' })
        },
      },
      'compare-rules': {
        texto:
          'Pegue as seis moedas e clique em Encostar no baú com Pelo menos 5 e depois com Igual a 5.',
        faz: (m) => {
          m.faz({ type: 'restart-coins' })
          m.faz({ type: 'coin-disappears', enabled: true })
          for (const coin of [0, 1, 2, 3, 4, 5] as const) m.faz({ type: 'touch-coin', coin })
          m.faz({ type: 'chest-rule', rule: 'at-least' })
          m.faz({ type: 'try-chest' })
          m.faz({ type: 'chest-rule', rule: 'equals' })
          m.faz({ type: 'try-chest' })
        },
      },
    },
    mostra: (s) => s.caption.startsWith('Esta moeda já saiu do caminho'),
  },
  'two-pieces': {
    pedidos: {
      'none-closed': {
        texto: 'Com e escolhido, clique em Encostar na cabana antes de pegar qualquer peça.',
        faz: (m) => {
          m.faz({ type: 'cabin-rule', rule: 'and' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'try-cabin' })
        },
      },
      'one-closed': {
        texto:
          'Com e escolhido, use Pegar a chave ou Pegar o emblema e clique em Encostar na cabana.',
        faz: (m) => {
          m.faz({ type: 'cabin-rule', rule: 'and' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'take-piece', piece: 'emblem' })
          m.faz({ type: 'try-cabin' })
        },
      },
      'both-open': {
        texto: 'Com e escolhido, pegue as duas peças e clique em Encostar na cabana.',
        faz: (m) => {
          m.faz({ type: 'cabin-rule', rule: 'and' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'take-piece', piece: 'key' })
          m.faz({ type: 'take-piece', piece: 'emblem' })
          m.faz({ type: 'try-cabin' })
        },
      },
      'any-order': {
        texto:
          'Abra a cabana começando pela chave, clique em Recomeçar a partida e abra de novo começando pelo emblema.',
        faz: (m) => {
          m.faz({ type: 'cabin-rule', rule: 'and' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'take-piece', piece: 'key' })
          m.faz({ type: 'take-piece', piece: 'emblem' })
          m.faz({ type: 'try-cabin' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'take-piece', piece: 'emblem' })
          m.faz({ type: 'take-piece', piece: 'key' })
          m.faz({ type: 'try-cabin' })
        },
      },
      'and-vs-or': {
        texto: 'Escolha ou, pegue uma peça só e clique em Encostar na cabana.',
        faz: (m) => {
          m.faz({ type: 'cabin-rule', rule: 'or' })
          m.faz({ type: 'restart-cabin' })
          m.faz({ type: 'take-piece', piece: 'key' })
          m.faz({ type: 'try-cabin' })
        },
      },
    },
    mostra: (s) => s.caption.startsWith('A cabana continua fechada'),
  },
  'timed-bridge': {
    pedidos: {
      'closed-start': {
        texto: 'Clique em Encostar na ponte antes de puxar a alavanca.',
        faz: (m) => {
          m.faz({ type: 'restart-bridge' })
          m.faz({ type: 'touch-bridge' })
        },
      },
      'lever-opens': {
        texto: 'Clique em Puxar a alavanca.',
        faz: (m) => {
          m.faz({ type: 'restart-bridge' })
          m.faz({ type: 'pull-lever' })
        },
      },
      'in-time': {
        texto:
          'Puxe a alavanca, clique em Esperar 1 segundo e encoste na ponte antes de passarem 4 segundos.',
        faz: (m) => {
          m.faz({ type: 'restart-bridge' })
          m.faz({ type: 'pull-lever' })
          m.faz({ type: 'wait-second' })
          m.faz({ type: 'touch-bridge' })
        },
      },
      'rises-alone': {
        texto: 'Puxe a alavanca e clique em Esperar 1 segundo até passarem 4 segundos.',
        faz: (m) => {
          m.faz({ type: 'timer-place', place: 'lever' })
          m.faz({ type: 'pull-lever' })
          for (let i = 0; i < 4; i++) m.faz({ type: 'wait-second' })
        },
      },
      'pull-again': {
        texto: 'Deixe a ponte subir sozinha e clique em Puxar a alavanca de novo.',
        faz: (m) => {
          m.faz({ type: 'timer-place', place: 'lever' })
          m.faz({ type: 'pull-lever' })
          for (let i = 0; i < 4; i++) m.faz({ type: 'wait-second' })
          m.faz({ type: 'pull-lever' })
        },
      },
      'timer-place': {
        texto:
          'Escolha No começo do jogo, clique em Esperar 1 segundo quatro vezes, puxe a alavanca e espere mais quatro segundos.',
        faz: (m) => {
          m.faz({ type: 'timer-place', place: 'start' })
          for (let i = 0; i < 4; i++) m.faz({ type: 'wait-second' })
          m.faz({ type: 'pull-lever' })
          for (let i = 0; i < 4; i++) m.faz({ type: 'wait-second' })
        },
      },
    },
    mostra: (s) => s.bridge.at === 'stone',
  },
  'symbol-sequence': {
    pedidos: {
      'step-moves': {
        texto: 'Com Na ordem escolhido, clique em Tocar o sol e depois em Tocar a lua.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
        },
      },
      'right-order': {
        texto:
          'Com Na ordem escolhido, clique em Tocar o sol, Tocar a lua e Tocar a estrela, nessa ordem.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
        },
      },
      'out-of-turn': {
        texto: 'Com Na ordem escolhido, clique em Tocar o sol e depois em Tocar a estrela.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
        },
      },
      'middle-start': {
        texto: 'Com Na ordem escolhido, recomece a partida e clique em Tocar a lua antes do sol.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'restart-symbols' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
        },
      },
      'restart-works': {
        texto:
          'Com Na ordem escolhido, erre a ordem e, sem recomeçar a partida, toque o sol, a lua e a estrela.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
        },
      },
      'count-vs-order': {
        texto:
          'Depois de abrir o baú na ordem certa, escolha Só contando e toque a estrela, a lua e o sol.',
        faz: (m) => {
          m.faz({ type: 'sequence-mode', mode: 'order' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
          m.faz({ type: 'sequence-mode', mode: 'count' })
          m.faz({ type: 'touch-symbol', symbol: 'estrela' })
          m.faz({ type: 'touch-symbol', symbol: 'lua' })
          m.faz({ type: 'touch-symbol', symbol: 'sol' })
        },
      },
    },
    mostra: (s) =>
      s.sequence.passo === 0 && s.sequence.chest === 'closed' && s.sequence.lit.length === 0,
  },
  'lighthouse-position': {
    pedidos: {
      'x-minus': {
        texto: 'Mude o x para menos e compare o lugar da chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'x', value: m.estado.keyPosition.x - 20 }),
      },
      'x-plus': {
        texto: 'Mude o x para mais e compare o lugar da chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'x', value: m.estado.keyPosition.x + 20 }),
      },
      'y-minus': {
        texto: 'Mude o y para menos e compare o lugar da chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'y', value: m.estado.keyPosition.y - 20 }),
      },
      'y-plus': {
        texto: 'Mude o y para mais e compare o lugar da chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'y', value: m.estado.keyPosition.y + 20 }),
      },
      'mover-horizontal': {
        texto: 'Troque a Posição horizontal x para 160 e olhe a chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'x', value: 160 }),
      },
      'mover-vertical': {
        texto: 'Troque a Posição vertical y para 250 e olhe a chave.',
        faz: (m) => m.faz({ type: 'key-position', axis: 'y', value: 250 }),
      },
    },
    mostra: (s) => s.keyPosition.x === 160 && s.keyPosition.y === 53,
  },
  // O andar do Farol (05/10/2026). "Avançar 1 quadro" anda UM quadro (1/30 s); "Rodar" é o ▶ até a
  // tela mostrar o que o pedido manda olhar.
  'lighthouse-walk': {
    pedidos: {
      'no-movement-command': {
        texto: 'Compare um quadro com a tecla apertada e sem o bloco de mover.',
        faz: (m) => {
          m.faz({ type: 'movement-command', enabled: false })
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'walk-frames', count: 1 })
        },
      },
      'stopped-after-release': {
        texto: 'Depois de andar, solte a tecla e avance outro quadro.',
        faz: (m) => {
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'walk-frames', count: 10 })
          m.faz({ type: 'hold-arrow', held: false })
          m.faz({ type: 'walk-frames', count: 1 })
        },
      },
      'compared-command-order': {
        texto: 'Compare o próximo quadro nas duas ordens dos blocos.',
        faz: (m) => {
          m.faz({ type: 'test-walk-order' })
          m.faz({ type: 'walk-order', order: 'reverse' })
          m.faz({ type: 'test-walk-order' })
        },
      },
      'still-without-arrow': {
        texto:
          'Com Segurar a seta para a direita desligado, clique em Avançar 1 quadro e olhe o x.',
        faz: (m) => {
          m.faz({ type: 'hold-arrow', held: false })
          m.faz({ type: 'advance', seconds: 1 / 30 })
        },
      },
      'moves-each-frame': {
        texto:
          'Ligue Segurar a seta para a direita e clique em Avançar 1 quadro duas vezes. Olhe o x.',
        faz: (m) => {
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'advance', seconds: 1 / 30 })
          m.faz({ type: 'advance', seconds: 1 / 30 })
        },
      },
      'step-speed-3': {
        texto:
          'Escolha Velocidade 3, ligue Segurar a seta para a direita e clique em Avançar 1 quadro. Olhe o x.',
        faz: (m) => {
          m.faz({ type: 'walk-speed', speed: 3 })
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'advance', seconds: 1 / 30 })
        },
      },
      'step-speed-1': {
        texto:
          'Escolha Velocidade 1, ligue Segurar a seta para a direita e clique em Avançar 1 quadro. Olhe o x.',
        faz: (m) => {
          m.faz({ type: 'walk-speed', speed: 1 })
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'advance', seconds: 1 / 30 })
        },
      },
      'left-the-screen': {
        texto:
          'Com Manter dentro da tela desligado, ligue Segurar a seta para a direita e clique em Rodar. Olhe a borda da tela.',
        faz: (m) => {
          m.faz({ type: 'keep-on-screen', enabled: false })
          m.faz({ type: 'hold-arrow', held: true })
          // O Rodar para sozinho quando o personagem sai inteiro (`lighthouseWalkOut`).
          m.ate((s) => s.walk.x >= 480)
        },
      },
      'stayed-inside': {
        texto:
          'Ligue Manter dentro da tela e Segurar a seta para a direita, clique em Recomeçar e depois em Rodar. Olhe a borda da tela.',
        faz: (m) => {
          m.faz({ type: 'keep-on-screen', enabled: true })
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'restart-walk' })
          // Até a borda (70 quadros) e mais um pedaço, o que o Rodar mostra em 3 s.
          m.tempo(3)
        },
      },
      // A beirada (01/11/2026): sai sem o limite, liga o limite e deixa passar um quadro.
      'came-back-inside': {
        texto:
          'Com o limite desligado, segure a seta até ele sair da tela. Depois clique em Ligar o limite da tela e deixe passar um quadro.',
        faz: (m) => {
          m.faz({ type: 'keep-on-screen', enabled: false })
          m.faz({ type: 'hold-arrow', held: true })
          m.ate((s) => s.walk.x >= 448)
          m.faz({ type: 'keep-on-screen', enabled: true })
          m.faz({ type: 'advance', seconds: 1 / 30 })
        },
      },
      // A câmera lenta (01/11/2026): "Velocidade de verdade" é o relógio no tempo real.
      'walked-real-speed': {
        texto:
          'Clique em Câmera lenta e segure a seta por alguns quadros. Depois clique em Velocidade de verdade e segure a seta por alguns segundos.',
        faz: (m) => {
          m.faz({ type: 'walk-pace', pace: 'lenta' })
          m.faz({ type: 'hold-arrow', held: true })
          m.faz({ type: 'advance', seconds: 1 / 30 })
          m.faz({ type: 'advance', seconds: 1 / 30 })
          m.faz({ type: 'walk-pace', pace: 'real' })
          m.faz({ type: 'hold-arrow', held: true })
          m.tempo(1.1)
        },
      },
    },
    mostra: (s) => {
      const [antes, agora] = s.walk.trail.slice(-2)
      return !s.walk.arrow && s.walk.frame > 0 && antes === agora
    },
  },
  // ⚠️ Mudou de propósito (lote 5 do Raio-X): o toque na tela é o gesto em todas as telas, e o
  // "Reiniciar" só vale depois de a criança ver a partida começar com os cactos da anterior.
  restart: {
    pedidos: {
      ended: {
        texto: 'Toque na tela e deixe o tempo passar.',
        faz: (m) => {
          for (let t = 0; t < 3 && m.estado.match.screen !== 'playing'; t++)
            m.faz({ type: 'start', input: 'tap' })
          m.tempo(3)
        },
      },
      'screen-only': {
        texto:
          'No fim, com Mudar o estado do jogo para inicio escolhido, toque na tela duas vezes.',
        faz: (m) => {
          noFimDaPartida(m)
          ligado(m, 'restart', false)
          m.faz({ type: 'start', input: 'tap' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      'clean-track': {
        texto:
          'Depois de jogar de novo com Mudar o estado do jogo para inicio, escolha Reiniciar o jogo e, no fim, toque na tela duas vezes.',
        faz: (m) => {
          if (!m.viu('screen-only')) CENAS.restart.pedidos['screen-only']?.faz(m)
          noFimDaPartida(m)
          ligado(m, 'restart', true)
          m.faz({ type: 'start', input: 'tap' })
          m.faz({ type: 'start', input: 'tap' })
        },
      },
      'back-to-menu': {
        texto:
          'Escolha Reiniciar o jogo, aperte Enter no fim e depois aperte Enter de novo para jogar.',
        faz: (m) => {
          noFimDaPartida(m)
          ligado(m, 'restart', true)
          m.faz({ type: 'start', input: 'key' })
          m.faz({ type: 'start', input: 'key' })
        },
      },
    },
    // A resposta: a partida começou com os cactos da anterior na pista.
    // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5): a partida herdada acaba no toque,
    // com a frase dela, e a tela da resposta é o FIM com os cactos ainda lá.
    mostra: (s) => s.match.screen !== 'start' && s.crowd.cacti.length > 0,
  },
  // ⚠️ Mudou de propósito (lote 5): a área abre GRANDE e o gesto é diminuir; `separate` saiu.
  hitbox: {
    pedidos: {
      contact: {
        texto: 'Aproxime o cacto do Dino com a Distância do cacto, um toque de cada vez.',
        faz: (m) => {
          for (let t = 0; t < 30 && !sceneContact(m.estado.contact); t++)
            m.faz({ type: 'move', distance: Math.max(20, m.estado.contact.distance - 10) })
          expect(sceneContact(m.estado.contact)).toBe(true)
        },
      },
      'area-contrast': {
        texto: 'Sem mexer na Distância do cacto, diminua o Tamanho da área do Dino.',
        faz: (m) => {
          // De 10 em 10 por cento, como o botão da bancada.
          for (let t = 0; t < 12 && sceneContact(m.estado.contact); t++)
            m.faz({
              type: 'resize',
              width: sceneAreaWidth(Math.max(50, sceneAreaPercent(m.estado.contact.width) - 10)),
            })
        },
        // O Tamanho da área só abre depois do BATEU.
        abreDepois: 'contact',
      },
      'too-small': {
        texto: 'Encoste o cacto no desenho do Dino e deixe o Tamanho da área do Dino em 40%.',
        faz: (m) => {
          m.faz({ type: 'move', distance: 40 })
          m.faz({ type: 'resize', width: sceneAreaWidth(40) })
        },
      },
    },
    // A resposta: BATEU com um vão entre os desenhos.
    mostra: (s) => sceneContact(s.contact) && sceneDrawingsGap(s.contact) > 0,
  },
  // ⚠️ Mudou de propósito (lote 5): o placar solto crescendo no início vem primeiro, e as telas trocam
  // pela "Próxima tela".
  score: {
    pedidos: {
      'score-runaway': {
        texto:
          'Ponha Somar ponto dentro do A cada quadro do jogo e deixe passar um segundo inteiro.',
        faz: (m) => {
          m.faz({ type: 'score-place', clock: 'frame', guarded: false })
          m.tempo(1)
        },
      },
      'score-idle-wrong': {
        texto: 'Com Somar ponto solto, deixe o tempo passar na tela de início.',
        faz: (m) => {
          m.faz({ type: 'score-place', clock: 'loose', guarded: false })
          ateATela(m, 'start')
          m.tempo(1.2)
        },
      },
      'score-start': {
        // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5): mais curto, o mesmo gesto.
        texto:
          'Com a peça solta, deixe o tempo passar no início. Depois leve Somar ponto para o bloco “o estado do jogo é jogando ?” e espere de novo.',
        faz: (m) => {
          m.faz({ type: 'score-place', clock: 'loose', guarded: false })
          ateATela(m, 'start')
          m.tempo(1.2)
          ligado(m, 'condition', true)
          m.tempo(1.2)
        },
      },
      'score-playing': {
        texto:
          'Com Somar ponto dentro do Se, aperte Próxima tela até Jogando e deixe o tempo passar.',
        faz: (m) => {
          ligado(m, 'condition', true)
          ateATela(m, 'playing')
          m.tempo(1.2)
        },
      },
      'score-end': {
        // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5, A6): é comparação com os pontos
        // crescendo jogando.
        texto:
          'Depois de ver os pontos crescerem jogando, aperte Próxima tela até Fim e deixe o tempo passar.',
        faz: (m) => {
          if (!m.viu('score-playing')) CENAS.score.pedidos['score-playing']?.faz(m)
          ateATela(m, 'end')
          m.tempo(1.2)
        },
      },
      'score-waiting': {
        texto: 'Leve Somar ponto para dentro do Se e deixe o tempo passar na tela de início.',
        faz: (m) => {
          m.faz({ type: 'score-place', clock: 'second', guarded: true })
          ateATela(m, 'start')
          m.tempo(1)
        },
      },
      'score-kept': {
        texto:
          'Depois de ver os pontos crescerem jogando, aperte Próxima tela até Fim e deixe o tempo passar.',
        faz: (m) => CENAS.score.pedidos['score-end']?.faz(m),
      },
    },
    mostra: (s) => s.match.screen === 'start' && !s.match.guarded && s.match.points > 0,
  },
  lives: {
    pedidos: {
      'life-lost': {
        // ⚠️ Mudou de propósito (full review de experiência, M8): a peça que muda de caixa, e não o fio.
        texto: 'Leve Perder uma vida para Quando bater e bata no cacto.',
        faz: (m) => {
          ligado(m, 'life', true)
          m.faz({ type: 'collide' })
        },
      },
      'points-stay': {
        texto:
          'Leve Somar ponto para Enquanto tem vida e deixe o tempo passar. Depois bata no cacto com Perder uma vida em Quando bater.',
        faz: (m) => {
          ligado(m, 'condition', true)
          m.tempo(1.2)
          ligado(m, 'life', true)
          m.faz({ type: 'collide' })
        },
      },
      over: {
        texto: 'Com Perder uma vida em Quando bater, bata até não sobrar nenhuma vida.',
        faz: (m) => {
          ligado(m, 'life', true)
          for (let t = 0; t < 5 && m.estado.lifeline.lives > 0; t++) m.faz({ type: 'collide' })
        },
      },
    },
    mostra: (s) => s.lifeline.points > 0 && s.lifeline.lives < 3,
  },
  // ⚠️ Mudou de propósito (lote 5): sorteio de verdade. O número do gesto vem escolhido aqui para o
  // teste ser o mesmo sempre; a criança aperta e o navegador sorteia.
  random: {
    pedidos: {
      positions: {
        // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5, B2): "até sair um lugar
        // diferente". O pior caso cabe aqui: o mesmo lugar duas vezes antes de outro.
        texto: 'Aperte Sortear lugar até sair um lugar diferente.',
        faz: (m) => {
          for (const unit of [0.05, 0.05, 0.95]) {
            if (m.estado.speed.samples.positions.length >= 2) break
            m.faz({ type: 'sample', kind: 'position', unit, guided: false })
          }
        },
      },
      repeat: {
        texto: 'Aperte Sortear lugar mais oito vezes.',
        faz: (m) => {
          // Oito sorteios em sete lugares: algum repete, qualquer que seja a ordem.
          for (let t = 0; t < 8; t++)
            m.faz({ type: 'sample', kind: 'position', unit: ((t % 7) + 0.5) / 7, guided: false })
        },
      },
      velocities: {
        texto: 'Aperte Sortear velocidade até sair um cacto −5 e um −6.',
        faz: (m) => {
          for (const unit of [0.2, 0.8])
            m.faz({ type: 'sample', kind: 'velocity', unit, guided: false })
        },
        // O Sortear velocidade só abre depois de um lugar repetir.
        abreDepois: 'repeat',
      },
    },
    // A resposta: uma marquinha com 2×.
    mostra: (s) => s.speed.spots.some((n) => n >= 2),
  },
  // ⚠️ Mudou de propósito (lote 5): um relógio só ("Passar 5 segundos") e a condição do Estúdio.
  acceleration: {
    pedidos: {
      'base-limit': {
        texto: 'Com a condição ligada, aperte Passar 5 segundos cinco vezes.',
        faz: (m) => {
          ligado(m, 'limit', true)
          for (let t = 0; t < 5; t++) passarCinco(m, 0.3)
        },
      },
      'variation-limit': {
        texto:
          'Com a base em −9 e a condição ligada, aperte Passar 5 segundos até nascer um cacto −10.',
        faz: (m) => {
          ligado(m, 'limit', true)
          for (let t = 0; t < 10 && m.estado.speed.base > -9; t++) passarCinco(m, 0.3)
          passarCinco(m, 0.8)
        },
      },
      'old-speed': {
        texto: 'Aperte Passar 5 segundos três vezes e olhe o número embaixo de cada cacto.',
        faz: (m) => {
          for (let t = 0; t < 3; t++) passarCinco(m, 0.3)
        },
      },
      'past-limit': {
        texto: 'Desligue a condição e aperte Passar 5 segundos cinco vezes.',
        faz: (m) => {
          ligado(m, 'limit', false)
          for (let t = 0; t < 5; t++) passarCinco(m, 0.3)
        },
        // ⚠️ Mudou de propósito (consertos do review da onda A do lote 5, A1): a chave da condição fica
        // FECHADA até o −10 sair com a base parada, porque desligar antes tranca as duas outras metas.
        abreDepois: 'variation-limit',
      },
    },
    mostra: (s) => s.speed.base === -9 && s.crowd.cacti.some((c) => c.velocity === -10),
  },
  velocity: {
    pedidos: {
      moves: {
        texto: 'Escolha uma velocidade diferente de zero e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'velocity', vx: 5, vy: 0 })
          m.tempo()
        },
      },
      left: {
        texto: 'Ponha um número negativo na velocidade para o lado e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'velocity', vx: -5, vy: 0 })
          m.tempo()
        },
      },
      stopped: {
        texto:
          'Depois de ver o Dino andar, ponha as duas velocidades em zero e deixe o tempo passar.',
        faz: (m) => {
          if (!m.viu('moves')) {
            m.faz({ type: 'velocity', vx: 5, vy: 0 })
            m.tempo()
          }
          m.faz({ type: 'velocity', vx: 0, vy: 0 })
          m.tempo()
        },
      },
      up: {
        texto: 'Ponha a velocidade para baixo num número negativo e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'velocity', vx: 0, vy: -5 })
          m.tempo()
        },
      },
      down: {
        texto: 'Ponha a velocidade para baixo num número positivo e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'velocity', vx: 0, vy: 5 })
          m.tempo()
        },
      },
    },
    mostra: (s) => s.drive.x < s.drive.anchorX,
  },
  // ⚠️ Mudou de propósito (lote 5 do Raio-X, G5): UMA tecla. Afundar é o aperto da de cima; segurar
  // é a pergunta da de baixo em cada quadro; soltar fecha as duas metas do gesto inteiro.
  'hold-vs-press': {
    pedidos: {
      'one-step': {
        texto: 'Toque a tecla bem rápido e solte.',
        faz: (m) => {
          m.faz({ type: 'hold', on: false })
          m.faz({ type: 'hold', on: true })
          m.faz({ type: 'hold', on: false })
        },
      },
      'while-held': {
        texto: 'Segure a tecla e conte até três.',
        faz: (m) => {
          m.faz({ type: 'hold', on: false })
          m.faz({ type: 'hold', on: true })
          // Contar até três devagar leva uns dois segundos (e a bancada solta o ▶ ao afundar a tecla).
          m.tempo(2)
          m.faz({ type: 'hold', on: false })
        },
      },
      apart: {
        texto: 'Segure a tecla, conte até três e solte.',
        faz: (m) => {
          m.faz({ type: 'hold', on: false })
          m.faz({ type: 'hold', on: true })
          m.tempo(2)
          m.faz({ type: 'hold', on: false })
        },
      },
    },
    // A resposta da previsão ("dá um passo só") à vista: segurando, a de baixo já andou e a de cima não.
    mostra: (s) => s.input.holding && s.input.holdSteps >= 3 && s.input.pressSteps === 1,
  },
  variable: {
    pedidos: {
      stored: {
        texto: 'Guarde um número na caixa.',
        faz: (m) => m.faz({ type: 'store', value: 10 }),
      },
      'changed-hidden': {
        // ⚠️ Mudou de propósito (lote 5): "Somar 1 ponto", o acerto do jogo do Desafio. E de novo
        // (consertos do review da onda A do lote 5): os nomes dos blocos do desenho.
        texto: 'Depois de guardar, aperte Somar 1 em pontos com Mostrar placar desligado.',
        faz: (m) => {
          if (!m.viu('stored')) m.faz({ type: 'store', value: 10 })
          if (m.estado.box.shown) m.faz({ type: 'show', on: false })
          m.faz({ type: 'change', by: 1 })
        },
      },
      shown: {
        texto: 'Depois de guardar, ligue Mostrar placar.',
        faz: (m) => {
          if (!m.viu('stored')) m.faz({ type: 'store', value: 10 })
          m.faz({ type: 'show', on: true })
        },
      },
    },
    // A resposta: a caixa mudou e a tela não mostra.
    mostra: (s) => !s.box.shown && s.box.changes > 0,
  },
  'group-loop': {
    pedidos: {
      'looked-all': {
        texto: 'Aperte Medir em cada cacto do grupo.',
        faz: (m) => {
          for (const id of [1, 2, 3]) m.faz({ type: 'look', id })
        },
      },
      nearest: {
        texto: 'Depois de medir cada cacto do grupo, escolha o cacto de menor distância.',
        faz: (m) => {
          for (const id of [1, 2, 3]) m.faz({ type: 'look', id })
          m.faz({ type: 'choose', id: maisPerto(m.estado.hunt.distances) })
        },
      },
      auto: {
        texto: 'Ligue o laço e deixe o tempo passar por 3 segundos.',
        faz: (m) => {
          ligado(m, 'loop', true)
          m.tempo(3)
        },
        abreDepois: 'nearest',
      },
    },
    mostra: (s) =>
      s.hunt.looked.length === 3 && s.hunt.chosen === maisPerto(s.hunt.distances) && !s.hunt.auto,
  },
  'enemy-type': {
    pedidos: {
      many: {
        texto: 'Aperte Fazer nascer mais um três vezes.',
        faz: (m) => {
          for (let t = 0; t < 3; t++) m.faz({ type: 'spawnOne' })
        },
      },
      'all-change': {
        texto: 'Faça nascer mais de um cacto, mude a velocidade na ficha e deixe o tempo passar.',
        faz: (m) => {
          while (m.estado.blueprint.cacti.length < 2) m.faz({ type: 'spawnOne' })
          m.faz({ type: 'define', field: 'speed', value: m.estado.blueprint.speed === 7 ? 5 : 7 })
          m.tempo()
        },
      },
      copied: {
        texto:
          'Ligue Copiar a ficha ao nascer, mude a velocidade na ficha, faça nascer mais um cacto e deixe o tempo passar.',
        faz: (m) => {
          ligado(m, 'copy', true)
          m.faz({ type: 'define', field: 'speed', value: m.estado.blueprint.speed === 2 ? 4 : 2 })
          m.faz({ type: 'spawnOne' })
          m.tempo()
        },
        // ⚠️ Lote 5 (G5): a chave da cópia abre depois da primeira descoberta da ficha lida.
        abreDepois: 'all-change',
      },
    },
    // ⚠️ Lote 5 (G5): a revelação deixou de coincidir com a conclusão (a cópia vem depois).
    mostra: (s) =>
      s.blueprint.cacti.filter((c) => enemyOnScreen(c.x)).length >= 2 && s.blueprint.speed !== 3,
  },
  camera: {
    pedidos: {
      lost: {
        texto: 'Com a câmera parada, leve o Dino para depois de 480.',
        faz: (m) => {
          ligado(m, 'camera', false)
          m.faz({ type: 'walk', x: 600 })
        },
      },
      follows: {
        texto:
          'Leve o Dino para depois de 480 com a câmera parada e então faça a câmera seguir o Dino.',
        faz: (m) => {
          ligado(m, 'camera', false)
          m.faz({ type: 'walk', x: 600 })
          ligado(m, 'camera', true)
        },
      },
      window: {
        texto:
          'Com a câmera parada, leve o Dino para depois de 480. Depois faça a câmera seguir o Dino e ande mais um pouco.',
        faz: (m) => {
          ligado(m, 'camera', false)
          m.faz({ type: 'walk', x: 600 })
          ligado(m, 'camera', true)
          m.faz({ type: 'walk', x: 640 })
        },
      },
    },
    mostra: (s) => !s.view.follow && s.view.heroX > SCENE_LIMITS.placeX.max,
  },
  contact: {
    pedidos: {
      drain: {
        texto: 'Encoste o cacto no Dino e deixe o tempo passar.',
        faz: (m) => {
          m.faz({ type: 'approach', distance: 0 })
          m.tempo()
        },
      },
      once: {
        texto: 'Encoste o cacto no Dino, deixe o tempo passar e olhe a pista de baixo.',
        faz: (m) => {
          m.faz({ type: 'approach', distance: 0 })
          m.tempo()
        },
      },
      apart: {
        texto:
          'Depois de encostar, afaste o cacto e deixe o tempo passar. Depois encoste de novo e deixe o tempo passar.',
        faz: (m) => {
          // "Depois de encostar": com o ▶ ligado até a pista de baixo perder o primeiro coração.
          if (!m.viu('once')) {
            m.faz({ type: 'approach', distance: 0 })
            m.ate((s) => s.evidence.discoveries.includes('once'))
          }
          // ⚠️ Mudou de propósito (consertos do review da onda B do lote 5): "deixe o tempo passar" é um
          // segundo, e `apart` cai no terceiro quadro da encostada nova (0,5 s eram dois quadros).
          m.faz({ type: 'approach', distance: 100 })
          m.tempo()
          m.faz({ type: 'approach', distance: 0 })
          m.tempo()
        },
      },
    },
    // ⚠️ Mudou de propósito (lote 5, G5): a pista de cima perdeu um coração em cada um de três quadros.
    mostra: (s) => s.hit.topTouch >= 3,
  },
  cooldown: {
    pedidos: {
      burst: {
        texto: 'Tire a recarga e aperte Atirar três vezes bem rápido.',
        faz: (m) => {
          m.faz({ type: 'recharge', seconds: 0 })
          for (let t = 0; t < 3; t++) m.faz({ type: 'shoot' })
        },
      },
      waiting: {
        texto: 'Ponha uma recarga e aperte Atirar duas vezes bem rápido.',
        faz: (m) => {
          m.faz({ type: 'recharge', seconds: 1 })
          m.faz({ type: 'shoot' })
          m.faz({ type: 'shoot' })
        },
      },
      spaced: {
        texto:
          'Ponha uma recarga e aperte Atirar. Deixe o tempo passar até aparecer Pronto para atirar e aperte Atirar de novo.',
        faz: (m) => {
          m.faz({ type: 'recharge', seconds: 1 })
          m.faz({ type: 'shoot' })
          // ⚠️ Mudou de propósito (lote 5, G5): "Pronto para atirar" é a frase da SITUAÇÃO.
          m.ate((s) => sceneSituation('cooldown', s).startsWith('Pronto para atirar.'))
          m.faz({ type: 'shoot' })
        },
      },
    },
    mostra: (s) => s.weapon.shots === 1 && s.weapon.refused >= 1,
  },
  aim: {
    pedidos: {
      arrow: {
        texto: 'Mude o alvo de lugar e olhe a seta.',
        faz: (m) =>
          m.faz({
            type: 'target',
            x: m.estado.sight.targetX === 120 ? 200 : 120,
            y: m.estado.sight.targetY,
          }),
      },
      'straight-miss': {
        texto:
          'Com a mira desligada e o alvo acima ou abaixo do Dino, aperte Atirar e olhe o tiro voar.',
        faz: (m) => {
          ligado(m, 'aim', false)
          if (Math.abs(m.estado.sight.targetY - AIM_ORIGIN.y) < 40)
            m.faz({ type: 'target', x: m.estado.sight.targetX, y: 230 })
          m.faz({ type: 'shoot' })
          m.tempo()
        },
      },
      follows: {
        texto: 'Ligue a mira, aperte Atirar e olhe o tiro voar.',
        faz: (m) => {
          ligado(m, 'aim', true)
          m.faz({ type: 'shoot' })
          m.tempo()
        },
      },
    },
    // ⚠️ Mudou de propósito (lote 5, G5): a previsão pergunta o caminho do tiro sem a mira. A revelação
    // deixou de coincidir com a conclusão (o tiro com a mira vem depois).
    mostra: (s) => !s.sight.aimed && s.sight.result === 'errou',
  },
  diagonal: {
    pedidos: {
      straight: {
        texto: 'Aperte uma seta só e aperte Andar 1 segundo.',
        faz: (m) => {
          m.faz({ type: 'direction', x: 1, y: 0 })
          m.faz({ type: 'stride' })
        },
      },
      faster: {
        texto:
          'Ande 1 segundo com uma seta só. Depois aperte duas setas juntas e ande 1 segundo de novo.',
        faz: (m) => {
          m.faz({ type: 'direction', x: 1, y: 0 })
          m.faz({ type: 'stride' })
          m.faz({ type: 'direction', x: 1, y: 1 })
          m.faz({ type: 'stride' })
        },
      },
      same: {
        texto: 'Ligue a correção da diagonal, aperte duas setas juntas e ande 1 segundo.',
        faz: (m) => {
          ligado(m, 'even', true)
          m.faz({ type: 'direction', x: 1, y: 1 })
          m.faz({ type: 'stride' })
        },
        abreDepois: 'faster',
      },
    },
    // ⚠️ Mudou de propósito (lote 5, G5): o Dino passou do círculo de 60 do reto.
    mostra: (s) => s.walkPad.last === 'diagonal' && s.walkPad.distance > 60,
  },
  tilemap: {
    pedidos: {
      'text-is-map': {
        texto: 'Escolha uma letra e toque numa casa do texto que tem outra letra.',
        faz: (m) => m.faz({ type: 'paint-tile', row: 0, col: 0, tile: '#' }),
      },
      'coin-row': {
        texto: 'Escolha a letra o e escreva três o seguidos numa linha do meio.',
        faz: (m) => {
          for (const col of [3, 4, 5]) m.faz({ type: 'paint-tile', row: 2, col, tile: 'o' })
        },
      },
      'same-letter': {
        texto: 'Escreva numa outra linha uma peça que você já escreveu.',
        faz: (m) => {
          if (m.estado.grid.marks.length === 0)
            m.faz({ type: 'paint-tile', row: 0, col: 0, tile: '#' })
          const marca = m.estado.grid.marks[0] ?? '#0'
          const linha = Number(marca[1]) === 1 ? 2 : 1
          m.faz({ type: 'paint-tile', row: linha, col: 7, tile: marca[0] ?? '#' })
        },
      },
    },
    // ⚠️ Mudou de propósito (lote 5, G5): a previsão pergunta por "...ooo....", e a meta que a revela
    // é a das moedas, que ficaram na linha do meio.
    mostra: (s) => tilemapCoinRow(s.grid.rows) !== null,
  },
  pool: {
    pedidos: {
      grows: {
        texto: 'Com Reciclar quem saiu desligado, deixe o tempo passar até fabricados chegar a 3.',
        faz: (m) => {
          ligado(m, 'recycle', false)
          m.ate((s) => s.nursery.created >= 3)
        },
      },
      recycled: {
        // Mudou de propósito (lote 5 do Raio-X): o cacto ATRAVESSA a tela, e é na saída que ele volta.
        texto:
          'Ligue Reciclar quem saiu e deixe o tempo passar até o cacto da tela chegar na saída.',
        faz: (m) => {
          ligado(m, 'recycle', true)
          const numero = m.estado.nursery.onScreen
          m.ate(
            (s) =>
              s.nursery.onScreen > 0 &&
              s.nursery.progress === 0 &&
              s.nursery.last === 'voltou' &&
              (numero === 0 || s.nursery.onScreen === numero),
          )
        },
      },
      steady: {
        texto:
          'Com Reciclar quem saiu desligado, deixe o tempo passar até fabricados chegar a 3. Depois ligue Reciclar quem saiu e deixe o tempo passar por 4 segundos.',
        faz: (m) => {
          ligado(m, 'recycle', false)
          m.ate((s) => s.nursery.created >= 3)
          ligado(m, 'recycle', true)
          // Mudou de propósito (review do lote 4): o pedido diz o número. ⚠️ A 10 quadros por
          // segundo (lote 5) o gesto não recomeça o quadro: 4 s são 40 quadros, uma fatia a mais no
          // máximo.
          m.tempo(4.05)
        },
      },
    },
    mostra: (s) => s.nursery.created >= 3 && s.nursery.alive === 1,
  },
  'entity-state': {
    pedidos: {
      own: {
        texto: 'Com o estado morando em cada uma, ponha as três torres em estados diferentes.',
        faz: (m) => {
          if (m.estado.brains.shared) m.faz({ type: 'brain-scope', shared: false })
          m.faz({ type: 'brain', id: 1, state: 'mirar' })
          m.faz({ type: 'brain', id: 2, state: 'atirar' })
          m.faz({ type: 'brain', id: 3, state: 'recarregar' })
        },
      },
      acts: {
        texto: 'Com pelo menos duas torres em estados diferentes, deixe o tempo passar.',
        faz: (m) => {
          if (m.estado.brains.shared) m.faz({ type: 'brain-scope', shared: false })
          if (new Set(m.estado.brains.states).size < 2)
            m.faz({
              type: 'brain',
              id: 1,
              state: m.estado.brains.states[1] === 'mirar' ? 'atirar' : 'mirar',
            })
          m.quadro()
        },
      },
      independent: {
        texto:
          'Com o estado morando em cada uma e duas torres em estados diferentes, deixe o tempo passar. Depois mude o estado de uma só.',
        faz: (m) => {
          if (m.estado.brains.shared) m.faz({ type: 'brain-scope', shared: false })
          if (new Set(m.estado.brains.states).size < 2)
            m.faz({
              type: 'brain',
              id: 1,
              state: m.estado.brains.states[1] === 'mirar' ? 'atirar' : 'mirar',
            })
          m.quadro()
          const atual = m.estado.brains.states[1]
          m.faz({ type: 'brain', id: 2, state: atual === 'atirar' ? 'recarregar' : 'atirar' })
        },
      },
      shared: {
        texto: 'Mude onde o estado mora para no jogo e troque o estado de uma torre.',
        faz: (m) => {
          m.faz({ type: 'brain-scope', shared: true })
          const atual = m.estado.brains.states[0]
          m.faz({ type: 'brain', id: 1, state: atual === 'atirar' ? 'recarregar' : 'atirar' })
        },
      },
    },
    mostra: (s) => new Set(s.brains.states).size > 1 && s.brains.ticks >= 1,
  },
  'delta-time': {
    pedidos: {
      apart: {
        texto: 'Com o Dino andando a cada quadro, deixe o tempo passar por dois segundos.',
        faz: (m) => {
          if (m.estado.machines.mode !== 'frames') m.faz({ type: 'count', kind: 'frames' })
          m.tempo(2)
        },
      },
      together: {
        texto:
          'Depois de ver os dois se separarem, troque para "a cada segundo" e deixe o tempo passar até a chegada.',
        faz: (m) => {
          if (!m.viu('apart')) {
            if (m.estado.machines.mode !== 'frames') m.faz({ type: 'count', kind: 'frames' })
            m.tempo(2)
          }
          m.faz({ type: 'count', kind: 'seconds' })
          m.ate((s) => s.machines.fastX >= DELTA_RACE.chegada)
        },
      },
    },
    mostra: (s) => s.machines.mode === 'frames' && s.machines.fastX - s.machines.slowX > 30,
  },
  'circle-collision': {
    pedidos: {
      touch: {
        texto:
          'Aproxime os dois círculos: deixe o tempo passar ou diminua a distância entre os centros.',
        faz: (m) => m.ate((s) => s.evidence.discoveries.includes('touch')),
      },
      formula: {
        texto: 'Com os dois só encostando, diminua um dos raios sem mexer na distância.',
        faz: (m) => {
          const { a, b } = m.estado.circles
          // "só encostando": a distância na soma dos raios.
          m.faz({ type: 'approach', distance: a + b })
          m.faz({ type: 'radius', which: 'a', value: a - 5 })
        },
      },
    },
    mostra: (s) => Number(s.circles.distance.toFixed(6)) <= s.circles.a + s.circles.b,
  },
  'axis-z': {
    pedidos: {
      up: {
        texto: 'Aumente só o y.',
        faz: (m) => {
          const { x, y, z } = m.estado.space
          m.faz({ type: 'place3d', x, y: y + 20, z })
        },
      },
      depth: {
        texto: 'Mexa só no z.',
        faz: (m) => {
          const { x, y, z } = m.estado.space
          m.faz({ type: 'place3d', x, y, z: z - 20 })
        },
      },
      shadow: {
        // Mudou de propósito (lote 5 do Raio-X): a sombra ANDA no chão com o cubo no ar.
        texto: 'Levante o cubo com o y. Depois, com o cubo no ar, mexa só no x ou só no z.',
        faz: (m) => {
          const { x, y, z } = m.estado.space
          m.faz({ type: 'place3d', x, y: y + 20, z })
          m.faz({ type: 'place3d', x: x + 20, y: y + 20, z })
        },
      },
    },
    mostra: (s) => s.space.y > 0,
  },
  'camera-3d': {
    pedidos: {
      'one-face': {
        texto: 'Mova a câmera até ver uma cor só.',
        faz: (m) => m.faz({ type: 'orbit', yaw: 0, pitch: 1 }),
      },
      'two-faces': {
        texto: 'Leve a câmera para outro lugar com exatamente duas cores.',
        faz: (m) => {
          const { yaw, pitch } = m.estado.orbit
          const destino = [3, 5, 7].find((y) => y !== yaw || pitch !== 1) ?? 3
          expect(facesAVista(destino, 1)).toBe(2)
          m.faz({ type: 'orbit', yaw: destino, pitch: 1 })
        },
      },
      'three-faces': {
        // Lote 5 do Raio-X: no lugar de "voltou à vista de sempre", que era apertar um atalho.
        texto: 'Leve a câmera para um canto e mude a altura.',
        faz: (m) => {
          const { yaw, pitch } = m.estado.orbit
          const canto = yaw % 2 === 1 ? yaw : (yaw + 1) % 8
          if (canto !== yaw) m.faz({ type: 'orbit', yaw: canto, pitch })
          m.faz({ type: 'orbit', yaw: canto, pitch: m.estado.orbit.pitch === 2 ? 0 : 2 })
        },
      },
      back: {
        // Mudou de propósito (consertos do review da onda B do lote 5): o botão diz onde a câmera começou.
        texto: 'Com a câmera longe de onde começou, aperte Voltar para onde a câmera começou.',
        faz: (m) => {
          if (m.estado.orbit.yaw === 1 && m.estado.orbit.pitch === 1)
            m.faz({ type: 'orbit', yaw: 2, pitch: 2 })
          m.faz({ type: 'recenter' })
        },
      },
    },
    mostra: (s) => facesAVista(s.orbit.yaw, s.orbit.pitch) === 1,
  },
  mesh: {
    pedidos: {
      points: {
        // Mudou de propósito (consertos do review da onda B do lote 5): o controle se chama "A pele".
        texto: 'Deixe a pele transparente.',
        faz: (m) => m.faz({ type: 'see-points', level: 'metade' }),
      },
      skin: {
        // Mudou de propósito (lote 5 do Raio-X): a pele POR CIMA dos pontos pede a metade.
        texto: 'Depois de deixar a pele transparente, volte a pele inteira e olhe o modelo.',
        faz: (m) => {
          m.faz({ type: 'see-points', level: 'metade' })
          m.faz({ type: 'see-points', level: 'nada' })
        },
      },
    },
    mostra: (s) => s.model.see !== 'nada',
  },
  'pick-ray': {
    pedidos: {
      face: {
        texto: 'Aponte a mira para a caixa sozinha.',
        faz: (m) => m.faz({ type: 'point', x: 100, y: 125 }),
      },
      first: {
        texto: 'Aponte a mira onde uma caixa cobre a outra.',
        faz: (m) => m.faz({ type: 'point', x: 330, y: 155 }),
      },
    },
    // ⚠️ Mudou de propósito (lote 5 do Raio-X): a exceção `revelaNaConclusao` saiu. A caixa acesa onde
    // uma cobre a outra não fecha mais `face`, e o palpite volta antes da conclusão.
    mostra: (s) => s.ray.hit === 2,
  },
  'fill-stroke': {
    pedidos: {
      'only-fill': {
        texto: 'Deixe só o contorno em Sem cor.',
        faz: (m) => {
          if (!m.estado.ink.fill) m.faz({ type: 'ink', part: 'fill', on: true })
          m.faz({ type: 'ink', part: 'stroke', on: false })
        },
      },
      'only-stroke': {
        texto: 'Deixe só o preenchimento em Sem cor.',
        faz: (m) => {
          if (!m.estado.ink.stroke) m.faz({ type: 'ink', part: 'stroke', on: true })
          m.faz({ type: 'ink', part: 'fill', on: false })
        },
      },
      both: {
        texto: 'Depois de deixar uma parte em Sem cor, volte as duas com cor.',
        faz: (m) => {
          if (m.estado.ink.seen.length <= 1) m.faz({ type: 'ink', part: 'stroke', on: false })
          m.faz({ type: 'ink', part: 'stroke', on: true })
          m.faz({ type: 'ink', part: 'fill', on: true })
        },
      },
    },
    mostra: (s) => s.ink.fill && !s.ink.stroke,
  },
  shading: {
    pedidos: {
      flat: {
        texto: 'Ligue a sombra e a luz e depois desligue.',
        faz: (m) => {
          m.faz({ type: 'shade', on: true })
          m.faz({ type: 'shade', on: false })
        },
      },
      volume: {
        texto: 'Ligue a sombra e a luz.',
        faz: (m) => m.faz({ type: 'shade', on: true }),
      },
      side: {
        texto: 'Com a sombra e a luz ligadas, mude o sol de lado.',
        faz: (m) => {
          m.faz({ type: 'shade', on: true })
          m.faz({ type: 'light', side: m.estado.light.side === 'left' ? 'right' : 'left' })
        },
      },
    },
    mostra: (s) => s.light.shade,
  },
  // A meta do jogo (Nave, Dia 5, 02/11/2026): acertar até o jogo dar a vitória.
  'score-goal': {
    pedidos: {
      'igual-conta': {
        texto:
          'Clique em Maior ou igual (≥) e clique em Acertar uma pedra até o jogo dar a vitória.',
        faz: (m) => {
          m.faz({ type: 'goal-op', op: '>=' })
          while (!m.estado.scoreGoal.won) m.faz({ type: 'goal-hit' })
        },
      },
      'maior-pula': {
        texto: 'Clique em Maior que (>) e clique em Acertar uma pedra até o jogo dar a vitória.',
        faz: (m) => {
          m.faz({ type: 'goal-op', op: '>' })
          while (!m.estado.scoreGoal.won) m.faz({ type: 'goal-hit' })
        },
      },
      'placa-fixa': {
        texto:
          'Clique em Jogar de novo e em Acertar uma pedra. Depois, no meio da partida, clique em Tentar mudar a placa.',
        faz: (m) => {
          m.faz({ type: 'goal-restart' })
          m.faz({ type: 'goal-hit' })
          m.faz({ type: 'goal-edit' })
        },
      },
    },
    // A resposta da previsão: com maior que, a vitória veio no 27 (o 26 passou sem ela).
    mostra: (s) => s.scoreGoal.op === '>' && s.scoreGoal.won && s.scoreGoal.points === 27,
  },
  // O escudo temporário (28/11/2026): os botões da tela livre, um segundo de cada vez. ⚠️ Fora da
  // exploração livre não há "Voltar ao começo": quem precisa de partida nova usa o `reset`.
  'timed-shield': {
    pedidos: {
      'hit-costs': {
        texto: 'Sem pegar o item, avance até uma pedra bater e olhe as vidas.',
        faz: (m) => {
          const t = m.estado.timedShield
          if (
            t.shieldBefore !== null ||
            timedShieldOver(t) ||
            timedShieldNextRock(t.second) === null
          )
            m.faz({ type: 'reset' })
          m.faz({ type: 'next-rock' })
        },
      },
      'shield-protects': {
        texto: 'Pegue o item do escudo e avance até uma pedra bater com o Escudo maior que 0.',
        faz: (m) => {
          const t = m.estado.timedShield
          if (timedShieldOver(t) || timedShieldNextRock(t.second) === null) m.faz({ type: 'reset' })
          m.faz({ type: 'pick-shield' })
          m.faz({ type: 'next-rock' })
        },
      },
      'shield-ends': {
        texto: 'Pegue o item, deixe o Escudo chegar a 0 e avance até a próxima pedra.',
        faz: (m) => {
          if (timedShieldOver(m.estado.timedShield)) m.faz({ type: 'reset' })
          if (m.estado.timedShield.shieldBefore === null) m.faz({ type: 'pick-shield' })
          // A pedra que chega no segundo em que o Escudo zera já é a próxima pedra.
          while (m.estado.timedShield.shield > 0 && !m.viu('shield-ends'))
            m.faz({ type: 'tick-second' })
          if (!m.viu('shield-ends')) m.faz({ type: 'next-rock' })
        },
      },
      'shield-renews': {
        texto: 'Com o Escudo entre 1 e 4, pegue o item de novo e olhe o número.',
        faz: (m) => {
          if (timedShieldOver(m.estado.timedShield)) m.faz({ type: 'reset' })
          const { shield } = m.estado.timedShield
          if (shield === 0 || shield === TIMED_SHIELD.shield) {
            if (shield === 0) m.faz({ type: 'pick-shield' })
            m.faz({ type: 'tick-second' })
          }
          m.faz({ type: 'pick-shield' })
        },
      },
    },
    // A resposta da previsão: a pedra bateu com o Escudo maior que 0, e as vidas ficaram.
    mostra: (s) =>
      s.timedShield.last === 'tick' &&
      timedShieldRock(s.timedShield.second) &&
      s.timedShield.shield > 0 &&
      !s.timedShield.damaged.includes(s.timedShield.second),
  },
  // O tiro triplo (28/11/2026): escolher, disparar e ver os lasers chegarem ("Ver os lasers chegarem").
  // A rajada no ar chega antes de qualquer gesto novo: o Disparar espera os lasers chegarem.
  'spread-shot': {
    pedidos: {
      'single-one': {
        texto:
          'Com o Tiro triplo desligado, clique em Disparar e em Ver os lasers chegarem. Conte quantos lasers saem.',
        faz: (m) => {
          if (m.estado.spreadShot.lasers.length) m.faz({ type: 'spread-arrive' })
          m.faz({ type: 'spread-triple', on: false })
          m.faz({ type: 'spread-fire' })
          m.faz({ type: 'spread-arrive' })
        },
      },
      'triple-stacked': {
        texto:
          'Com o Tiro triplo ligado e o Desvio 0, clique em Disparar e em Ver os lasers chegarem.',
        faz: (m) => {
          if (m.estado.spreadShot.lasers.length) m.faz({ type: 'spread-arrive' })
          m.faz({ type: 'spread-triple', on: true })
          m.faz({ type: 'spread-deviation', deviation: 0 })
          m.faz({ type: 'spread-fire' })
          m.faz({ type: 'spread-arrive' })
        },
      },
      'triple-spread': {
        texto:
          'Com o Tiro triplo ligado e o Desvio 2, clique em Disparar e em Ver os lasers chegarem. Olhe onde cada laser chega.',
        faz: (m) => {
          if (m.estado.spreadShot.lasers.length) m.faz({ type: 'spread-arrive' })
          m.faz({ type: 'spread-triple', on: true })
          m.faz({ type: 'spread-deviation', deviation: 2 })
          m.faz({ type: 'spread-fire' })
          m.faz({ type: 'spread-arrive' })
        },
      },
      // ⚠️ "Troque" e "de novo": a comparação pede o leque do desvio 2 visto antes.
      'deviation-matters': {
        texto:
          'Com o Tiro triplo ligado, troque para o Desvio 1, clique em Disparar de novo e em Ver os lasers chegarem. Os lasers dos lados chegam às pedras?',
        abreDepois: 'triple-spread',
        faz: (m) => {
          if (m.estado.spreadShot.lasers.length) m.faz({ type: 'spread-arrive' })
          m.faz({ type: 'spread-triple', on: true })
          m.faz({ type: 'spread-deviation', deviation: 1 })
          m.faz({ type: 'spread-fire' })
          m.faz({ type: 'spread-arrive' })
        },
      },
    },
    // A resposta da previsão: com desvio 0, os três lasers chegaram e só a pedra do meio saiu.
    mostra: (s) =>
      spreadShotArrived(s.spreadShot) &&
      s.spreadShot.volley?.triple === true &&
      s.spreadShot.volley.deviation === 0 &&
      spreadShotHits(s.spreadShot).join() === '1',
  },
  // O inimigo que atira (28/11/2026): os botões da tela livre, num tique de meio segundo. A partida que
  // acabou (sem vidas) só volta com "Recomeçar a partida".
  'enemy-fire': {
    pedidos: {
      'fixed-origin': {
        texto:
          'Com a origem No meio, avance até a inimiga atirar duas vezes e veja de onde os tiros saem.',
        faz: (m) => {
          if (enemyFireOver(m.estado.enemyFire)) m.faz({ type: 'enemy-restart' })
          m.faz({ type: 'enemy-origin', origin: 'middle' })
          m.faz({ type: 'enemy-next-shot' })
          m.faz({ type: 'enemy-next-shot' })
        },
      },
      'enemy-origin': {
        texto: 'Troque a origem para Na inimiga e avance até a inimiga atirar duas vezes.',
        faz: (m) => {
          if (enemyFireOver(m.estado.enemyFire)) m.faz({ type: 'enemy-restart' })
          m.faz({ type: 'enemy-origin', origin: 'enemy' })
          m.faz({ type: 'enemy-next-shot' })
          m.faz({ type: 'enemy-next-shot' })
        },
      },
      'shot-hurts': {
        texto: 'Deixe um tiro chegar até a nave e olhe as vidas.',
        faz: (m) => {
          if (enemyFireOver(m.estado.enemyFire)) m.faz({ type: 'enemy-restart' })
          for (let t = 0; t < 30 && !m.viu('shot-hurts'); t++) m.faz({ type: 'enemy-tick' })
        },
      },
      'restart-clears': {
        texto: 'Com tiros no ar, clique em Recomeçar a partida e olhe os tiros e as vidas.',
        faz: (m) => {
          const f = m.estado.enemyFire
          if (f.shots.length === 0 && f.lives === 3) m.faz({ type: 'enemy-next-shot' })
          m.faz({ type: 'enemy-restart' })
        },
      },
    },
    // A resposta da previsão: com a origem no meio, os tiros nasceram todos no meio da tela, com a
    // inimiga em lugares diferentes.
    mostra: (s) => {
      const doMeio = s.enemyFire.shots.filter((shot) => shot.origin === 'middle')
      return (
        doMeio.length >= 2 &&
        doMeio.every((shot) => shot.x === 400) &&
        new Set(doMeio.map((shot) => shot.from)).size >= 2
      )
    },
  },
  // O chefão com resistência (28/11/2026): os botões da tela livre. "Disparar" é um laser que acerta;
  // a vida e o placar só voltam com "Recomeçar a partida" (ou trocando a guarda, que recomeça).
  'boss-health': {
    pedidos: {
      'one-not-enough': {
        texto: 'Com a vida do chefão em 5, clique em Disparar uma vez e olhe a vida e o chefão.',
        faz: (m) => {
          if (m.estado.bossHealth.life !== 5) m.faz({ type: 'boss-restart' })
          m.faz({ type: 'boss-fire' })
        },
      },
      'count-down': {
        texto: 'Na mesma partida, clique em Disparar mais duas vezes e olhe a vida a cada laser.',
        faz: (m) => {
          if (bossHealthDown(m.estado.bossHealth)) m.faz({ type: 'boss-restart' })
          // A partida nova pede o primeiro laser antes dos dois a mais.
          if (m.estado.bossHealth.life === 5) m.faz({ type: 'boss-fire' })
          m.faz({ type: 'boss-fire' })
          m.faz({ type: 'boss-fire' })
        },
      },
      'falls-at-zero': {
        texto: 'Clique em Disparar até a vida chegar a 0 e olhe o chefão e o placar.',
        faz: (m) => {
          if (bossHealthDown(m.estado.bossHealth)) m.faz({ type: 'boss-restart' })
          while (!bossHealthDown(m.estado.bossHealth)) m.faz({ type: 'boss-fire' })
        },
      },
      'falls-once': {
        texto:
          'Derrote o chefão com a Guarda do prêmio Ligada e com a Guarda Desligada e, depois de cada vez, clique em Avançar um quadro.',
        faz: (m) => {
          for (const on of [!m.estado.bossHealth.guard, m.estado.bossHealth.guard]) {
            if (m.viu('falls-once')) return
            m.faz({ type: 'boss-guard', on })
            while (!bossHealthDown(m.estado.bossHealth)) m.faz({ type: 'boss-fire' })
            if (bossHealthCanAdvance(m.estado.bossHealth)) m.faz({ type: 'boss-frame' })
          }
        },
      },
    },
    // A resposta da previsão: depois de um laser, a vida está em 4 e o chefão continua lá.
    mostra: (s) =>
      s.bossHealth.last === 'hit' && s.bossHealth.life === 4 && s.bossHealth.score === 0,
  },
  // A troca de arma (28/11/2026): os botões da tela livre. O E sem o item só cabe com o plasma
  // trancado; quem já pegou o item recomeça com "Nova partida".
  'weapon-swap': {
    pedidos: {
      locked: {
        texto: 'Sem pegar o item de plasma, clique em Apertar E e olhe a Arma.',
        faz: (m) => {
          if (m.estado.weaponSwap.unlocked) m.faz({ type: 'weapon-new-match' })
          m.faz({ type: 'weapon-key-e' })
        },
      },
      'unlocked-swap': {
        texto: 'Clique em Pegar o item de plasma e depois em Apertar E. Olhe a Arma.',
        faz: (m) => {
          if (m.estado.weaponSwap.weapon === 'plasma') m.faz({ type: 'weapon-new-match' })
          m.faz({ type: 'weapon-pickup' })
          m.faz({ type: 'weapon-key-e' })
        },
      },
      'shot-follows': {
        texto: 'Clique em Apertar Espaço com o laser e com o plasma e compare os dois tiros.',
        faz: (m) => {
          m.faz({ type: 'weapon-fire' })
          m.faz({ type: 'weapon-pickup' })
          m.faz({ type: 'weapon-key-e' })
          m.faz({ type: 'weapon-fire' })
        },
      },
      'new-match-laser': {
        texto: 'Com o plasma escolhido, clique em Nova partida e olhe a Arma.',
        faz: (m) => {
          m.faz({ type: 'weapon-pickup' })
          if (m.estado.weaponSwap.weapon !== 'plasma') m.faz({ type: 'weapon-key-e' })
          m.faz({ type: 'weapon-new-match' })
        },
      },
    },
    // A resposta da previsão: sem o item, o E não trocou nada, e a arma continua laser.
    mostra: (s) =>
      s.weaponSwap.last === 'locked' && s.weaponSwap.weapon === 'laser' && !s.weaponSwap.unlocked,
  },
  // ⭐ As cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026). Cena nova: a entrada dela
  // AQUI, no fim.
  // A folha de quadros da nave (Aula 6): os botões da tela livre.
  'jeito-folha-quadros': {
    pedidos: {
      'squashed-sheet': {
        texto: 'Clique em Imagem simples e olhe a nave no jogo.',
        faz: (m) => m.faz({ type: 'jeito-folha-simples' }),
      },
      'right-frame-size': {
        texto: 'Clique em Quadro 32 e olhe os quadros da folha.',
        faz: (m) => m.faz({ type: 'jeito-folha-carregar', quadro: 32 }),
      },
      'wrong-size-cuts': {
        texto: 'Clique em Quadro 16 ou em Quadro 64 e olhe os quadros da folha.',
        faz: (m) => m.faz({ type: 'jeito-folha-carregar', quadro: 16 }),
      },
      'animate-plays': {
        texto: 'Com a folha no Quadro 32, clique em Animar e olhe a nave.',
        faz: (m) => {
          m.faz({ type: 'jeito-folha-carregar', quadro: 32 })
          m.faz({ type: 'jeito-folha-animar', on: true })
        },
      },
      'box-stays': {
        texto:
          'Clique em Mostrar caixa e troque o desenho com Imagem simples ou Quadro 32. Olhe a caixa.',
        faz: (m) => {
          if (!m.estado.jeitoFolhaQuadros.caixa) m.faz({ type: 'jeito-folha-caixa', on: true })
          m.faz(
            m.estado.jeitoFolhaQuadros.imagem === 'simples'
              ? { type: 'jeito-folha-carregar', quadro: 32 }
              : { type: 'jeito-folha-simples' },
          )
        },
      },
    },
    // A resposta da previsão: como imagem simples, a nave mostra a imagem inteira (as duas naves).
    mostra: (s) =>
      s.jeitoFolhaQuadros.imagem === 'simples' && s.jeitoFolhaQuadros.last === 'simples',
  },
  // A aparência e a regra (Aula 1): os botões da tela livre.
  'jeito-aparencia-regra': {
    pedidos: {
      'skin-keeps-rules': {
        texto:
          'Na partida, clique em Acertar uma pedra, troque a nave e acerte outra pedra. Compare a velocidade, as vidas e os acertos.',
        faz: (m) => {
          naPartidaDaAparencia(m)
          m.faz({ type: 'jeito-aparencia-acertar' })
          m.faz({ type: 'jeito-aparencia-nave', nave: outraNave(m) })
          m.faz({ type: 'jeito-aparencia-acertar' })
        },
      },
      'same-box': {
        texto: 'Clique em Mostrar caixa e troque a nave. Compare o tamanho da caixa.',
        faz: (m) => {
          if (!m.estado.jeitoAparenciaRegra.caixa)
            m.faz({ type: 'jeito-aparencia-caixa', on: true })
          m.faz({ type: 'jeito-aparencia-nave', nave: outraNave(m) })
        },
      },
      'title-only-screen': {
        texto:
          'Na tela de início, troque o título e clique em Enter. Compare a tela de início com a partida.',
        faz: (m) => {
          // Fora da tela de início, a tela livre destaca o "Recomeçar o jogo".
          if (m.estado.jeitoAparenciaRegra.tela !== 'inicio')
            m.faz({ type: 'jeito-aparencia-recomecar' })
          const atual = m.estado.jeitoAparenciaRegra.titulo
          m.faz({
            type: 'jeito-aparencia-titulo',
            titulo: atual === 'ROTA DO MEU JEITO' ? 'PEDRAS DO ESPAÇO' : 'ROTA DO MEU JEITO',
          })
          m.faz({ type: 'jeito-aparencia-enter' })
        },
      },
      'rule-changes-game': {
        texto:
          'Clique em Meta 5 ou em Meta 10 e jogue até a vitória com Acertar uma pedra. Conte os acertos.',
        faz: (m) => {
          const a = () => m.estado.jeitoAparenciaRegra
          // Numa tela de resultado, o Enter volta ao início (a tela livre destaca o Enter).
          if (a().tela === 'vitoria' || a().tela === 'derrota')
            m.faz({ type: 'jeito-aparencia-enter' })
          m.faz({ type: 'jeito-aparencia-meta', meta: 5 })
          for (let t = 0; t < 30 && a().tela !== 'vitoria'; t++)
            m.faz(
              a().tela === 'jogando'
                ? { type: 'jeito-aparencia-acertar' }
                : { type: 'jeito-aparencia-enter' },
            )
        },
      },
    },
    // A resposta da previsão: jogando com a segunda nave, os números continuaram os mesmos.
    mostra: (s) =>
      s.jeitoAparenciaRegra.jogouCom.length >= 2 &&
      (s.jeitoAparenciaRegra.last === 'acerto' || s.jeitoAparenciaRegra.last === 'batida'),
  },
  // A versão publicada (Aula 8): os botões da tela livre.
  'jeito-versao-publicada': {
    pedidos: {
      snapshot: {
        texto: 'Clique em Publicar e compare o projeto com o Mural.',
        faz: (m) => m.faz({ type: 'jeito-publicada-publicar' }),
      },
      'change-not-published': {
        texto: 'Com o jogo publicado, troque a frase da vitória do projeto e compare com o Mural.',
        faz: (m) => {
          if (m.estado.jeitoVersaoPublicada.mural === null)
            m.faz({ type: 'jeito-publicada-publicar' })
          m.faz({ type: 'jeito-publicada-frase', frase: outraFrase(m) })
        },
      },
      'republish-updates': {
        texto:
          'Com a frase do projeto diferente da do Mural, clique em Publicar e compare de novo.',
        faz: (m) => {
          const v = () => m.estado.jeitoVersaoPublicada
          if (v().mural === null) m.faz({ type: 'jeito-publicada-publicar' })
          if (v().mural === v().frase)
            m.faz({ type: 'jeito-publicada-frase', frase: outraFrase(m) })
          m.faz({ type: 'jeito-publicada-publicar' })
        },
      },
      'full-test-path': {
        texto: 'Clique em Enter, jogue até a vitória ou o fim de jogo e clique em Enter de novo.',
        faz: (m) => {
          const v = () => m.estado.jeitoVersaoPublicada
          if (v().tela === 'inicio') m.faz({ type: 'jeito-publicada-enter' })
          for (let t = 0; t < 5 && v().tela === 'jogando'; t++)
            m.faz({ type: 'jeito-publicada-batida' })
          m.faz({ type: 'jeito-publicada-enter' })
        },
      },
    },
    // A resposta da previsão: a frase mudou no projeto, e o Mural continuou com a de antes.
    mostra: (s) =>
      s.jeitoVersaoPublicada.mural !== null &&
      s.jeitoVersaoPublicada.mural !== s.jeitoVersaoPublicada.frase,
  },
  // A grade de pixels (Aula 2): os botões da tela livre.
  'jeito-pixel-grade': {
    pedidos: {
      'mirror-repeats': {
        texto: 'Ligue o Espelho lado a lado e clique em Pintar a asa. Olhe o outro lado da grade.',
        faz: (m) => {
          if (!m.estado.jeitoPixelGrade.espelho) m.faz({ type: 'jeito-pixel-espelho', on: true })
          m.faz({ type: 'jeito-pixel-pintar' })
        },
      },
      'fill-closed': {
        texto: 'Com a borda fechada, clique em Balde de tinta e olhe a forma.',
        faz: (m) => {
          if (m.estado.jeitoPixelGrade.buraco) m.faz({ type: 'jeito-pixel-borda', buraco: false })
          m.faz({ type: 'jeito-pixel-balde' })
        },
      },
      'fill-leaks': {
        texto: 'Clique em Abrir um buraco na borda e em Balde de tinta. Olhe a forma.',
        faz: (m) => {
          m.faz({ type: 'jeito-pixel-borda', buraco: true })
          m.faz({ type: 'jeito-pixel-balde' })
        },
      },
      'bigger-not-sharper': {
        texto: 'Clique em Tamanho do jogo e olhe a borda da nave.',
        faz: (m) => m.faz({ type: 'jeito-pixel-tamanho', tamanho: 'jogo' }),
      },
    },
    // A resposta da previsão: com o buraco, a tinta escapa e pinta o lado de fora.
    mostra: (s) => s.jeitoPixelGrade.tinta === 'vazou' && s.jeitoPixelGrade.buraco,
  },
  // Os quadros da animação (Aula 3): os botões da tela livre.
  'jeito-quadros': {
    pedidos: {
      'same-frames-still': {
        texto: 'Com os Quadros iguais, clique em Tocar a Prévia e olhe a nave.',
        faz: (m) => {
          m.faz({ type: 'jeito-quadros-quadro2', quadro2: 'igual' })
          m.faz({ type: 'jeito-quadros-tocar', on: true })
        },
      },
      'small-change-pulses': {
        texto: 'Clique em Mudar só o fogo e em Tocar a Prévia. Olhe a nave.',
        faz: (m) => {
          m.faz({ type: 'jeito-quadros-quadro2', quadro2: 'fogo' })
          m.faz({ type: 'jeito-quadros-tocar', on: true })
        },
      },
      'body-moved-shakes': {
        texto: 'Clique em Mudar a nave inteira e em Tocar a Prévia. Olhe a nave.',
        faz: (m) => {
          m.faz({ type: 'jeito-quadros-quadro2', quadro2: 'corpo' })
          m.faz({ type: 'jeito-quadros-tocar', on: true })
        },
      },
      'fps-speed': {
        texto:
          'Com o fogo mudando e a Prévia tocando, troque a velocidade e compare o pulsar do motor.',
        faz: (m) => {
          m.faz({ type: 'jeito-quadros-quadro2', quadro2: 'fogo' })
          m.faz({ type: 'jeito-quadros-tocar', on: true })
          m.faz({ type: 'jeito-quadros-fps', fps: m.estado.jeitoQuadros.fps === 16 ? 4 : 16 })
        },
      },
    },
    // A resposta da previsão: com os quadros iguais e a Prévia tocando, a nave fica parada.
    mostra: (s) => s.jeitoQuadros.tocando && s.jeitoQuadros.quadro2 === 'igual',
  },
  // As pedras que nascem animadas (Aula 7): os botões da tela livre.
  'jeito-pedras-animadas': {
    pedidos: {
      'spawn-clock-count': {
        texto:
          'Clique em Deixar passar 6 segundos e conte as pedras. Depois clique em Nascer a cada 3 segundos e em Deixar passar 6 segundos. Conte de novo.',
        faz: (m) => {
          m.faz({ type: 'jeito-pedras-tempo' })
          m.faz({ type: 'jeito-pedras-nascer', segundos: 3 })
          m.faz({ type: 'jeito-pedras-tempo' })
        },
      },
      'anim-clock-speed': {
        texto:
          'Clique em Deixar passar 6 segundos. Depois escolha 16 na velocidade da animação e observe o giro das pedras.',
        faz: (m) => {
          m.faz({ type: 'jeito-pedras-tempo' })
          m.faz({ type: 'jeito-pedras-qps', qps: 16 })
        },
      },
      'each-rock-animated': {
        texto:
          'Clique em Deixar passar 6 segundos. Depois clique em Tirar a animação e em Deixar passar 6 segundos. Compare as pedras novas com as animadas.',
        faz: (m) => {
          m.faz({ type: 'jeito-pedras-tempo' })
          m.faz({ type: 'jeito-pedras-animar', on: false })
          m.faz({ type: 'jeito-pedras-tempo' })
        },
      },
      'box-full': {
        texto:
          'Clique em Mostrar caixa e olhe a caixa medida no desenho. Depois clique em Caixa de 100% e compare.',
        faz: (m) => {
          m.faz({ type: 'jeito-pedras-mostrar-caixa', on: true })
          m.faz({ type: 'jeito-pedras-caixa', caixa: 'cheia' })
        },
      },
    },
    // A resposta da previsão: com o relógio de 3 s, os 6 segundos deram 2 pedras, todas girando.
    mostra: (s) =>
      s.jeitoPedrasAnimadas.last === 'tempo' &&
      s.jeitoPedrasAnimadas.nascer === 3 &&
      s.jeitoPedrasAnimadas.pedras.length === 2 &&
      s.jeitoPedrasAnimadas.pedras.every((p) => p.animada),
  },
  // A pedra de vetor (Aula 4): os botões e os grupos de escolha da tela livre.
  'jeito-vetor-formas': {
    pedidos: {
      'curve-rounds': {
        texto: 'Escolha um ponto e clique em Transformar em curva. Compare com o canto de antes.',
        faz: (m) => {
          const f = m.estado.jeitoVetorFormas
          const ponto = ([2, 3, 4, 5] as const).find((p) => !f.curvas.includes(p)) ?? 2
          if (f.curvas.includes(ponto)) {
            m.faz({ type: 'jeito-vetor-ponto', ponto })
            m.faz({ type: 'jeito-vetor-curva', on: false })
          }
          m.faz({ type: 'jeito-vetor-ponto', ponto })
          m.faz({ type: 'jeito-vetor-curva', on: true })
        },
      },
      'open-no-fill': {
        texto: 'Com uma cor no Preenchimento, clique em Abrir o caminho e olhe a cor de dentro.',
        faz: (m) => {
          if (m.estado.jeitoVetorFormas.aberto)
            m.faz({ type: 'jeito-vetor-caminho', aberto: false })
          if (m.estado.jeitoVetorFormas.preenchimento === 'sem-cor')
            m.faz({ type: 'jeito-vetor-preenchimento', cor: 'cinza' })
          m.faz({ type: 'jeito-vetor-caminho', aberto: true })
        },
      },
      'fill-vs-stroke': {
        texto:
          'Com o caminho fechado, troque a cor do Preenchimento e a do Contorno. Compare onde cada cor aparece.',
        faz: (m) => {
          if (m.estado.jeitoVetorFormas.aberto)
            m.faz({ type: 'jeito-vetor-caminho', aberto: false })
          const f = m.estado.jeitoVetorFormas
          m.faz({
            type: 'jeito-vetor-preenchimento',
            cor: f.preenchimento === 'marrom' ? 'cinza' : 'marrom',
          })
          m.faz({
            type: 'jeito-vetor-contorno',
            cor: f.contorno === 'sem-cor' ? 'escuro' : 'sem-cor',
          })
        },
      },
      'vector-scales-smooth': {
        texto: 'Escolha um tamanho maior que 64 e olhe a borda de perto.',
        faz: (m) => {
          if (m.estado.jeitoVetorFormas.contorno === 'sem-cor')
            m.faz({ type: 'jeito-vetor-contorno', cor: 'escuro' })
          if (m.estado.jeitoVetorFormas.tamanho > 64)
            m.faz({ type: 'jeito-vetor-tamanho', tamanho: 64 })
          m.faz({ type: 'jeito-vetor-tamanho', tamanho: 192 })
        },
      },
    },
    // A resposta da previsão: com o caminho aberto, a cor de dentro some.
    mostra: (s) =>
      s.jeitoVetorFormas.aberto &&
      s.jeitoVetorFormas.last === 'abrir' &&
      s.jeitoVetorFormas.preenchimento !== 'sem-cor',
  },
  // As camadas e o quadro 2 da pedra (Aula 5): os botões e os grupos de escolha da tela livre.
  'jeito-camadas': {
    pedidos: {
      'top-in-front': {
        texto:
          'Escolha uma forma que não está no alto da lista Camadas e clique em Trazer bem para a frente. Olhe o desenho.',
        faz: (m) => {
          const forma = m.estado.jeitoCamadas.ordem[1] ?? 'pedra'
          m.faz({ type: 'jeito-camadas-escolher', forma })
          m.faz({ type: 'jeito-camadas-frente' })
        },
      },
      'flame-behind': {
        texto: 'Escolha a Chama e clique em Levar bem para o fundo. Olhe a pedra.',
        faz: (m) => {
          m.faz({ type: 'jeito-camadas-escolher', forma: 'chama' })
          const ordem = m.estado.jeitoCamadas.ordem
          if (ordem[ordem.length - 1] === 'chama') m.faz({ type: 'jeito-camadas-frente' })
          m.faz({ type: 'jeito-camadas-fundo' })
        },
      },
      'details-flicker': {
        texto:
          'No quadro 2, escolha Só as crateras e as pontas e clique em Reproduzir. Olhe a Prévia.',
        faz: (m) => {
          if (m.estado.jeitoCamadas.previa) m.faz({ type: 'jeito-camadas-previa', on: false })
          m.faz({ type: 'jeito-camadas-quadro2', mudanca: 'detalhes' })
          m.faz({ type: 'jeito-camadas-previa', on: true })
        },
      },
      'whole-jumps': {
        texto: 'No quadro 2, escolha A pedra inteira e clique em Reproduzir. Olhe a Prévia.',
        faz: (m) => {
          if (m.estado.jeitoCamadas.previa) m.faz({ type: 'jeito-camadas-previa', on: false })
          m.faz({ type: 'jeito-camadas-quadro2', mudanca: 'inteira' })
          m.faz({ type: 'jeito-camadas-previa', on: true })
        },
      },
    },
    // A resposta da previsão: no fim da lista, a chama fica atrás da pedra.
    mostra: (s) => s.jeitoCamadas.ordem[s.jeitoCamadas.ordem.length - 1] === 'chama',
  },
}

function startForGoal(scene: SceneId, goal: string): SceneStart {
  if (scene === 'island-3d')
    return {
      scene,
      setup: {
        goals: goal.startsWith('axis-')
          ? ['axis-x', 'axis-y', 'axis-z']
          : goal.startsWith('contact-')
            ? ['contact-apart', 'contact-touch']
            : ['other-view', 'same-place'],
        freeExploration: true,
      },
    }
  if (scene === 'lighthouse-key' && goal.startsWith('not-flips-'))
    return { scene, setup: { goals: [...LIGHTHOUSE_NOT_GOALS], freeExploration: true } }
  if (['touched-bush', 'touched-rocks', 'x-minus', 'x-plus', 'y-minus', 'y-plus'].includes(goal))
    return { scene, setup: { freeExploration: true } }
  if (scene === 'once-vs-always' && goal === 'lives-loop')
    return { scene, setup: { preset: ONCE_VS_ALWAYS_PRESETS['uma-ficha-vidas'] } }
  if (scene === 'once-vs-always' && ['on-event', 'key-fires', 'flood'].includes(goal))
    return { scene, setup: { preset: ONCE_VS_ALWAYS_PRESETS['tres-caixas-tiro'] } }
  return { scene }
}

/**
 * Da abertura, segue os pedidos na ordem do "Conferir": a primeira meta que falta, e só ela.
 *
 * ⚠️ A ordem é a do CATÁLOGO, e não a da lista do caso: o "Conferir" percorre as metas do modelo
 * filtradas pelo caso (`sceneGoals`). É por isso que `up` vem antes de `down` na `velocity`.
 */
function caminhoDoConferir(start: SceneStart, alvos: readonly string[], cena: Cena) {
  const m = new Maos(start, openScene(start))
  const ordem = sceneModel(start.scene)
    .goals.map((g) => g.id)
    .filter((id) => alvos.includes(id))
  for (const meta of ordem) {
    if (m.viu(meta)) continue
    const pedido = cena.pedidos[meta]
    expect(pedido, `${start.scene}: pedido de ${meta} na tabela`).toBeDefined()
    pedido?.faz(m)
    expect(m.viu(meta), `${start.scene}: seguir "${pedido?.texto}" derruba ${meta}`).toBe(true)
  }
  return m
}

describe('o pedido de cada meta, seguido ao pé da letra no motor', () => {
  test('⚠️ a tabela cobre as 45 cenas e TODA meta, com o texto do catálogo letra por letra', () => {
    const equivalentes = new Set([
      'stage-size · follows',
      'impulse · compare',
      'spawn · same-fall',
      'hitbox · early-hit',
      'hitbox · fair-hit',
      'random · above',
      'acceleration · spawned-ten',
      'velocity · still',
    ])
    for (const scene of SCENE_IDS) {
      const cena = CENAS[scene]
      const metas = sceneModel(scene).goals.filter(
        (meta) => !equivalentes.has(`${scene} · ${meta.id}`),
      )
      for (const meta of metas) {
        expect(cena.pedidos[meta.id]?.texto, `${scene} · ${meta.id}`).toBe(meta.pedido)
      }
      expect(Object.keys(cena.pedidos).sort(), scene).toEqual(metas.map((g) => g.id).sort())
    }
  })

  test('⚠️⚠️ da abertura, cada pedido derruba a sua meta (menos os de controle que abre depois)', () => {
    let conferidos = 0
    for (const scene of SCENE_IDS)
      for (const [meta, pedido] of Object.entries(CENAS[scene].pedidos)) {
        if (pedido.abreDepois) continue
        const start = startForGoal(scene, meta)
        const m = new Maos(start, openScene(start))
        pedido.faz(m)
        expect(m.viu(meta), `${scene}: da abertura, "${pedido.texto}" derruba ${meta}`).toBe(true)
        conferidos++
      }
    // A guarda de que a varredura LEU os pedidos: laço vazio aprova tudo.
    expect(conferidos).toBeGreaterThan(90)
  })

  test('⚠️⚠️ na ordem do "Conferir", todo pedido derruba a meta que falta, nas 45 cenas', () => {
    for (const scene of SCENE_IDS)
      caminhoDoConferir({ scene }, sceneDefaultGoalIds(scene), CENAS[scene])
  })

  test('⚠️⚠️ e a meta que o motor confere NÃO cai por quem só mexeu', () => {
    const start = (scene: SceneId) => ({ scene })
    // draw-loop: limpar SEM desenhar deixava a tela vazia, e o pedido antigo repetia um gesto que
    // não derrubava a meta. Seguindo o pedido de hoje a partir desse estado, ela cai.
    const vazia = new Maos(start('draw-loop'), openScene(start('draw-loop')))
    vazia.faz({ type: 'erase', on: true })
    vazia.quadro()
    vazia.faz({ type: 'erase', on: false })
    expect(drawLoopOnScreen(vazia.estado)).toBe(0)
    CENAS['draw-loop'].pedidos.frozen?.faz(vazia)
    expect(vazia.viu('frozen')).toBe(true)

    // impulse: outro impulso qualquer NÃO responde "com impulso 14".
    const dez = new Maos(start('impulse'), openScene(start('impulse')))
    CENAS.impulse.pedidos['first-height']?.faz(dez)
    dez.faz({ type: 'impulse', force: 10 })
    dez.faz({ type: 'jump', input: 'tap' })
    dez.ate((s) => s.flight.time === null)
    expect(dez.viu('other-height')).toBe(false)

    // enemy-type: mudar a ficha SEM deixar o tempo passar não é "todos mudaram".
    // ⚠️ Mudou de propósito (lote 5 do Raio-X, G5): a vida passou a valer (os corações estão em cima de
    // cada cacto), e a meta espera o quadro seguinte, em que a criança vê os cactos mudarem.
    const vida = new Maos(start('enemy-type'), openScene(start('enemy-type')))
    vida.faz({ type: 'spawnOne' })
    vida.faz({ type: 'spawnOne' })
    vida.faz({ type: 'define', field: 'life', value: 5 })
    expect(vida.viu('all-change')).toBe(false)
    vida.quadro()
    expect(vida.viu('all-change')).toBe(true)

    // cooldown: esperar a recarga inteira de "Um passo" em "Um passo" (0,2 s) deixava um resto
    // de 1,1e−16 s, "falta 0 s", e o segundo tiro era recusado.
    const passos = new Maos(start('cooldown'), openScene(start('cooldown')))
    passos.faz({ type: 'recharge', seconds: 1 })
    passos.faz({ type: 'shoot' })
    for (let t = 0; t < 5; t++) passos.faz({ type: 'advance', seconds: 0.2 })
    passos.faz({ type: 'shoot' })
    expect(passos.viu('spaced')).toBe(true)
    expect(passos.estado.weapon.refused).toBe(0)

    // symmetry: ⚠️ Mudou de propósito (lote 5 do Raio-X, G4). O eixo móvel saiu (o Pinta não tem), e
    // a terceira meta é o espelho de cima e de baixo, só depois do lado a lado. ⚠️⚠️ E só com a cópia
    // SEPARADA do traço (consertos do review da onda B do lote 5, A3): a cabine mora nas linhas 5 a 7, e
    // a cópia de cima e de baixo cai na 8, encostada; a ponta (linhas 1 a 4) e o quadradinho da linha 4
    // ficam longe do meio.
    for (const [traco, separada] of [
      [{ type: 'trace', piece: 'asa' }, true],
      [{ type: 'trace', piece: 'ponta' }, true],
      [{ type: 'trace', piece: 'cabine' }, false],
      [{ type: 'dot', x: 12, y: 4 }, true],
    ] as const) {
      const antes = new Maos(start('symmetry'), openScene(start('symmetry')))
      antes.faz({ type: 'mirror-mode', mode: 'y' })
      antes.faz(traco)
      expect(antes.viu('axis-decides'), `${traco.type} antes do lado a lado`).toBe(false)
      const s = new Maos(start('symmetry'), openScene(start('symmetry')))
      CENAS.symmetry.pedidos['two-sides']?.faz(s)
      s.faz({ type: 'mirror-mode', mode: 'y' })
      s.faz(traco)
      expect(s.viu('axis-decides'), `${JSON.stringify(traco)} depois do lado a lado`).toBe(separada)
    }

    // onion-skin: chegar ao quadro 2 com o fantasma JÁ ligado também é ver o fantasma.
    const antes = new Maos(start('onion-skin'), openScene(start('onion-skin')))
    antes.faz({ type: 'onion', on: true })
    antes.faz({ type: 'frame', index: 2 })
    expect(antes.viu('ghost-on')).toBe(true)

    // pool: sem nenhum cacto na tela, não há o que reaproveitar. ⚠️ Mudou de propósito (lote 5 do
    // Raio-X): o primeiro cacto entra e ATRAVESSA; só na saída dele (1 s depois) o mesmo número volta.
    const pool = new Maos(start('pool'), openScene(start('pool')))
    pool.faz({ type: 'connect', port: 'recycle', enabled: true })
    pool.quadro()
    expect(pool.estado.nursery.onScreen).toBe(1)
    expect(pool.viu('recycled')).toBe(false)
    pool.tempo(0.9)
    expect(pool.viu('recycled')).toBe(false)
    pool.quadro()
    expect(pool.viu('recycled')).toBe(true)
    expect(pool.estado.nursery.created).toBe(1)
  })
})

describe('a meta que responde a previsão, olhada no instante em que cai', () => {
  test('⚠️⚠️ nas 45 cenas, a resposta da previsão está NA TELA quando o palpite volta', () => {
    for (const scene of SCENE_IDS) {
      const cena = CENAS[scene]
      const { revealOn, correctChoiceId } = SCENE_QUESTIONS[scene].prediction
      const alvos = sceneDefaultGoalIds(scene)
      const m = caminhoDoConferir({ scene }, alvos, cena)
      const instante = m.historico.find((s) => s.evidence.discoveries.includes(revealOn ?? ''))
      expect(instante, `${scene}: a meta ${revealOn} cai no caminho do Conferir`).toBeDefined()
      if (!instante) continue
      expect(cena.mostra(instante), `${scene}: a tela mostra "${correctChoiceId}"`).toBe(true)
      const concluiu = alvos.every((g) => instante.evidence.discoveries.includes(g))
      if (cena.revelaNaConclusao) expect(concluiu, `${scene}: ainda conclui junto?`).toBe(true)
      else
        expect(concluiu, `${scene}: o palpite volta ANTES da conclusão, e não junto com ela`).toBe(
          false,
        )
    }
  })

  test('⚠️ as exceções têm motivo e são poucas: o redesenho do lote 5 é que as resolve', () => {
    const excecoes = SCENE_IDS.filter((s) => CENAS[s].revelaNaConclusao)
    expect(excecoes.length).toBeLessThanOrEqual(8)
    for (const s of excecoes) expect(CENAS[s].revelaNaConclusao?.length ?? 0).toBeGreaterThan(20)
  })
})

/**
 * ⚠️ As previsões dos manifestos atuais, com o caso do professor: as que ele escreveu (o Dia 2 pergunta
 * pelo −9, o Dia 3 pelo y da pedra) e as que o bloco herda do modelo.
 */
describe('as previsões das aulas atuais, no motor', () => {
  // Estas perguntas são sobre a última comparação: Enter após a troca e tiro no laço.
  // Revelá-las antes responderia sem a criança ter feito o gesto perguntado.
  const REVELA_AO_FINAL = new Set([
    'corre-dino-aula-08.manifesto.json · controls',
    'nave-contra-asteroides-dia-2.manifesto.json · once-vs-always',
  ])
  const blocos: { onde: string; bloco: InteractiveBlock & { activity: SceneActivity } }[] = []
  const andar = (valor: unknown, onde: string) => {
    if (Array.isArray(valor)) for (const v of valor) andar(v, onde)
    else if (valor && typeof valor === 'object') {
      const b = valor as { kind?: string; activity?: { type?: string } }
      if (b.kind === 'interactive' && b.activity?.type === 'experimentation')
        blocos.push({ onde, bloco: valor as InteractiveBlock & { activity: SceneActivity } })
      for (const v of Object.values(valor)) andar(v, onde)
    }
  }
  for (const nome of listarArquivosAulas().filter((name) => name.endsWith('.manifesto.json')))
    andar(JSON.parse(readFileSync(caminhoAula(nome), 'utf8')), nome)

  test('a varredura LEU os blocos (laço vazio aprova tudo)', () => {
    expect(blocos.length).toBeGreaterThan(25)
  })

  /**
   * ⚠️⚠️ As previsões ESCRITAS nos manifestos, por manifesto e cena (`onde · cena · revealOn`), e quais
   * delas são de caso autoral (preset ou meta fora da tabela, conferidas só pela meta).
   *
   * É a guarda do laço abaixo: contar o que o próprio laço percorreu (`conferidas + autorais ===
   * previstas`) aprovava qualquer coisa, inclusive uma varredura que deixasse de achar as previsões.
   * Com a lista, uma previsão nova (ou uma que some) reprova até alguém conferi-la aqui. Desde as
   * diretrizes de 21/09/2026 o palpite é OPCIONAL e nenhum manifesto atual escreve um.
   */
  const PREVISOES_DOS_MANIFESTOS: readonly string[] = []
  const PREVISOES_DE_CASO_AUTORAL: readonly string[] = []

  test('⚠️⚠️ experimentação: o palpite volta antes da conclusão, seguindo os pedidos na ordem do caso', () => {
    const conferidas: string[] = []
    const casosAutorais: string[] = []
    const previstas = blocos.filter(({ bloco }) => blockPrediction(bloco)?.revealOn)
    expect(
      previstas.map(
        ({ onde, bloco }) =>
          `${onde} · ${bloco.activity.scene} · ${blockPrediction(bloco)?.revealOn}`,
      ),
    ).toEqual([...PREVISOES_DOS_MANIFESTOS])
    for (const { onde, bloco } of previstas) {
      const { activity } = bloco
      if (activity.type !== 'experimentation') continue
      const previsao = blockPrediction(bloco)
      if (!previsao?.revealOn) continue
      const cena = CENAS[activity.scene]
      const alvos = sceneTargets(activity)
      if (
        (activity.setup && 'preset' in activity.setup) ||
        alvos.some((goal) => !cena.pedidos[goal])
      ) {
        // Presets autorais têm metas próprias que a tabela da cena padrão não encena.
        // A conclusão deles é exercitada em learning.test.ts e nos testes do preset.
        expect(alvos, `${onde} · ${activity.scene}: meta do palpite`).toContain(previsao.revealOn)
        casosAutorais.push(`${onde} · ${activity.scene} · ${previsao.revealOn}`)
        continue
      }
      const m = caminhoDoConferir(sceneStart(activity), alvos, cena)
      const instante = m.historico.find((s) =>
        s.evidence.discoveries.includes(previsao.revealOn as string),
      )
      expect(instante, `${onde} · ${activity.scene}: ${previsao.revealOn} cai`).toBeDefined()
      const concluiu = alvos.every((g) => instante?.evidence.discoveries.includes(g))
      if (
        alvos.length > 1 &&
        !cena.revelaNaConclusao &&
        !REVELA_AO_FINAL.has(`${onde} · ${activity.scene}`)
      )
        expect(concluiu, `${onde} · ${activity.scene}: o palpite volta antes da conclusão`).toBe(
          false,
        )
      conferidas.push(`${onde} · ${activity.scene} · ${previsao.revealOn}`)
    }
    // Palpites são opcionais nas diretrizes atuais: a lista diz quais existem, e cada uma passou
    // pelo motor (as do caso autoral, pela meta).
    expect(casosAutorais).toEqual([...PREVISOES_DE_CASO_AUTORAL])
    expect(conferidas).toEqual(
      PREVISOES_DOS_MANIFESTOS.filter((p) => !PREVISOES_DE_CASO_AUTORAL.includes(p)),
    )
  })
})

describe('⚠️⚠️ meio gesto NÃO derruba a meta (varredura gerada dos pedidos, full review de 16/09/2026)', () => {
  /**
   * A régua "a meta só cai quando a criança VIU o que a meta afirma" era cobrada por listas à mão (sete
   * cenas aqui e casos soltos por arquivo). Esta varredura GRAVA os gestos de cada pedido seguido ao pé
   * da letra desde a abertura e exige que a meta NÃO caia antes do ÚLTIMO gesto do pedido: o tempo
   * passando depois dele pode mostrá-la (é o ▶ da criança), um gesto a menos não. Pedido de um gesto só
   * passa por construção. Exceção nova precisa de motivo aqui.
   */
  const EXCECOES: Record<string, string> = {
    // Todas as cinco são o mesmo caso: o pedido pede FOLGA (um gesto a mais, ou um fim de gesto que a
    // meta não afirma), e a meta cai quando o que ela diz já está na tela.
    'acceleration · old-speed':
      'dois cactos na pista já mostram o velho com o número dele; o terceiro aperto é folga para quem olha devagar',
    'hold-vs-press · while-held':
      'a meta é do tempo COM a tecla segurada ("conte até três"); soltar a tecla é o fim do gesto, não o que a meta afirma',
    'entity-state · own':
      '`parado` também é estado: com duas torres mudadas as três já ficam diferentes na tela, e a terceira ordem é folga',
    'fill-stroke · both':
      'o miolo nunca perdeu a cor: ligar o contorno de volta já deixa as duas partes com cor, e o último gesto não muda nada',
  }

  class Gravador extends Maos {
    readonly gestos: SceneAction[] = []
    override faz(acao: SceneAction) {
      this.gestos.push(acao)
      super.faz(acao)
    }
  }

  test('em toda cena, cada meta cai só depois do último gesto do seu pedido', () => {
    const cedo: string[] = []
    let conferidos = 0
    for (const scene of SCENE_IDS)
      for (const [meta, pedido] of Object.entries(CENAS[scene].pedidos)) {
        if (pedido.abreDepois) continue
        const start = startForGoal(scene, meta)
        const m = new Gravador(start, openScene(start))
        pedido.faz(m)
        if (!m.viu(meta)) continue
        const caiu = m.historico.findIndex((s) => s.evidence.discoveries.includes(meta))
        const ultimoGesto = m.gestos.findLastIndex((a) => a.type !== 'advance')
        conferidos++
        if (caiu < ultimoGesto && !EXCECOES[`${scene} · ${meta}`])
          cedo.push(
            `${scene} · ${meta}: caiu no gesto ${caiu + 1} de ${ultimoGesto + 1} (${JSON.stringify(m.gestos[caiu])})`,
          )
      }
    expect(conferidos).toBeGreaterThan(90)
    expect(cedo).toEqual([])
  })

  test('⚠️ a lista de exceções não guarda meta que já não cai cedo (exceção velha esconde regressão)', () => {
    const velhas: string[] = []
    for (const chave of Object.keys(EXCECOES)) {
      const [scene, meta] = chave.split(' · ') as [SceneId, string]
      const pedido = CENAS[scene]?.pedidos[meta]
      if (!pedido) {
        velhas.push(`${chave}: sem pedido`)
        continue
      }
      const m = new Gravador({ scene }, openScene({ scene }))
      pedido.faz(m)
      const caiu = m.historico.findIndex((s) => s.evidence.discoveries.includes(meta))
      const ultimoGesto = m.gestos.findLastIndex((a) => a.type !== 'advance')
      if (!(caiu >= 0 && caiu < ultimoGesto)) velhas.push(chave)
    }
    expect(velhas).toEqual([])
  })
})
