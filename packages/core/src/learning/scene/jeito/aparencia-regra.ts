import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import {
  JEITO_PARTIDA_NAVE,
  type JeitoPartidaNave,
  type JeitoTelaDaPartida,
  jeitoPartidaNaveAcerto,
  jeitoPartidaNaveBatida,
  jeitoPartidaNaveCaixa,
  jeitoPartidaNaveEnter,
  jeitoPartidaNaveInicial,
  jeitoPartidaNaveValida,
} from './partida-nave'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ A aparência e a regra (`jeito-aparencia-regra`, Aula 1 de O Jogo do Meu Jeito, "Um jogo do seu
 * jeito", 29/11/2026).
 *
 * A Nave Contra Asteroides pronta, com as escolhas da Aula 1: a nave (as quatro variações da
 * biblioteca do jogo, todas na mesma caixa de 56 × 64), o cenário (os quatro fundos), o título da
 * tela de início e uma regra, a meta de acertos. A partida anda por gestos (`partida-nave.ts`):
 * Enter, "Acertar uma pedra" e "Pedra bate na nave". A cena mostra os quatro fatos da aula:
 * - trocar a NAVE muda só a aparência: a velocidade, as vidas e os acertos continuam os mesmos;
 * - a CAIXA DE COLISÃO é a mesma em todas as naves (42 × 48, 75% de 56 × 64);
 * - o TÍTULO aparece só na tela de início: na partida ele não é escrito;
 * - mudar a META muda o jogo: a vitória chega com outro número de acertos.
 *
 * Trocar a nave, o cenário ou o título no meio da partida não mexe nos números (é só aparência).
 * Mudar a meta vale na hora, como no jogo, que confere os acertos a cada quadro: com os acertos já
 * na meta nova, a vitória aparece. "Recomeçar o jogo" é rodar o jogo de novo (a abertura, zerada).
 */

/** As quatro naves da biblioteca do jogo base (`nave-falcao-azul`…), na ordem do Estúdio. */
export const JEITO_APARENCIA_NAVES = ['falcao', 'exploradora', 'arraia', 'cometa'] as const
export type JeitoAparenciaNave = (typeof JEITO_APARENCIA_NAVES)[number]
export const JEITO_APARENCIA_NOME_DA_NAVE: Record<JeitoAparenciaNave, string> = {
  falcao: 'Falcão Azul',
  exploradora: 'Exploradora Coral',
  arraia: 'Arraia Lilás',
  cometa: 'Cometa Verde',
}
/** Os quatro cenários da biblioteca (`cenario-aurora`…). A Aurora é o do jogo base. */
export const JEITO_APARENCIA_CENARIOS = ['aurora', 'orbita', 'nebulosa', 'estacao'] as const
export type JeitoAparenciaCenario = (typeof JEITO_APARENCIA_CENARIOS)[number]
export const JEITO_APARENCIA_NOME_DO_CENARIO: Record<JeitoAparenciaCenario, string> = {
  aurora: 'Aurora',
  orbita: 'Órbita',
  nebulosa: 'Nebulosa',
  estacao: 'Estação',
}
/** Os títulos da tela de início. O primeiro é o do jogo base; o segundo, o do gabarito do curso. */
export const JEITO_APARENCIA_TITULOS = [
  'NAVE CONTRA ASTEROIDES',
  'ROTA DO MEU JEITO',
  'PEDRAS DO ESPAÇO',
] as const
export type JeitoAparenciaTitulo = (typeof JEITO_APARENCIA_TITULOS)[number]
export const JEITO_APARENCIA_TITULO_ORIGINAL = JEITO_APARENCIA_TITULOS[0]
/** As metas de acertos. 20 é a do jogo base. */
export const JEITO_APARENCIA_METAS = [20, 10, 5] as const
export type JeitoAparenciaMeta = (typeof JEITO_APARENCIA_METAS)[number]
export const JEITO_APARENCIA_META_ORIGINAL = JEITO_PARTIDA_NAVE.meta satisfies JeitoAparenciaMeta

export interface SceneJeitoAparenciaRegra extends JeitoPartidaNave {
  nave: JeitoAparenciaNave
  cenario: JeitoAparenciaCenario
  titulo: JeitoAparenciaTitulo
  meta: JeitoAparenciaMeta
  /** "Mostrar caixa": a caixa de colisão desenhada por cima da nave. */
  caixa: boolean
  /** As naves em que a criança já VIU a caixa ligada, na ordem (a meta `same-box`). */
  caixaVista: JeitoAparenciaNave[]
  /** As naves com que a criança já JOGOU (acertou uma pedra ou levou uma batida), na ordem. */
  jogouCom: JeitoAparenciaNave[]
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last:
    | 'nave'
    | 'cenario'
    | 'titulo'
    | 'meta'
    | 'enter'
    | 'acerto'
    | 'batida'
    | 'recomecar'
    | 'mostrar-caixa'
    | 'esconder-caixa'
    | null
}

export type JeitoAparenciaRegraAction =
  /** "Falcão Azul", "Exploradora Coral", "Arraia Lilás", "Cometa Verde". */
  | { type: 'jeito-aparencia-nave'; nave: JeitoAparenciaNave }
  /** "Cenário Aurora"… */
  | { type: 'jeito-aparencia-cenario'; cenario: JeitoAparenciaCenario }
  /** "Título NAVE CONTRA ASTEROIDES"… */
  | { type: 'jeito-aparencia-titulo'; titulo: JeitoAparenciaTitulo }
  /** "Meta 20", "Meta 10", "Meta 5". */
  | { type: 'jeito-aparencia-meta'; meta: JeitoAparenciaMeta }
  /** "Enter": começa a partida ou, depois do resultado, volta ao início. */
  | { type: 'jeito-aparencia-enter' }
  /** "Acertar uma pedra": um tiro acerta uma pedra. */
  | { type: 'jeito-aparencia-acertar' }
  /** "Pedra bate na nave". */
  | { type: 'jeito-aparencia-batida' }
  /** "Recomeçar o jogo": rodar o jogo de novo (a abertura, com zero acertos e três vidas). */
  | { type: 'jeito-aparencia-recomecar' }
  /** "Mostrar caixa" e "Esconder caixa". */
  | { type: 'jeito-aparencia-caixa'; on: boolean }

const PADRAO: SceneJeitoAparenciaRegra = {
  ...jeitoPartidaNaveInicial(),
  nave: 'falcao',
  cenario: 'aurora',
  titulo: JEITO_APARENCIA_TITULO_ORIGINAL,
  meta: JEITO_APARENCIA_META_ORIGINAL,
  caixa: false,
  caixaVista: [],
  jogouCom: [],
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)
const listaDeNaves = (v: unknown): v is JeitoAparenciaNave[] =>
  Array.isArray(v) &&
  v.length <= JEITO_APARENCIA_NAVES.length &&
  v.every((n) => um(JEITO_APARENCIA_NAVES, n)) &&
  new Set(v).size === v.length

function valida(valor: unknown): valor is SceneJeitoAparenciaRegra {
  if (!registro(valor)) return false
  const { nave, cenario, titulo, meta, caixa, caixaVista, jogouCom, last, tela, acertos, vidas } =
    valor
  if (!um(JEITO_APARENCIA_NAVES, nave) || !um(JEITO_APARENCIA_CENARIOS, cenario)) return false
  if (!um(JEITO_APARENCIA_TITULOS, titulo) || !um(JEITO_APARENCIA_METAS, meta)) return false
  if (typeof caixa !== 'boolean' || !listaDeNaves(caixaVista) || !listaDeNaves(jogouCom))
    return false
  if (!jeitoPartidaNaveValida({ tela, acertos, vidas }, meta)) return false
  // Com a caixa à vista, a nave de agora já está na memória: ligar e trocar de nave guardam.
  if (caixa && !caixaVista.includes(nave)) return false
  switch (last) {
    case null:
      return tela === 'inicio'
    case 'acerto':
      return (tela === 'jogando' || tela === 'vitoria') && (acertos as number) > 0
    case 'batida':
      return (tela === 'jogando' || tela === 'derrota') && vidas !== JEITO_PARTIDA_NAVE.vidas
    case 'recomecar':
      return tela === 'inicio'
    case 'enter':
      return tela === 'inicio' || tela === 'jogando'
    case 'mostrar-caixa':
      return caixa
    case 'esconder-caixa':
      return !caixa
    case 'nave':
    case 'cenario':
    case 'titulo':
    case 'meta':
      return true
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-aparencia-nave':
      return um(JEITO_APARENCIA_NAVES, valor.nave)
    case 'jeito-aparencia-cenario':
      return um(JEITO_APARENCIA_CENARIOS, valor.cenario)
    case 'jeito-aparencia-titulo':
      return um(JEITO_APARENCIA_TITULOS, valor.titulo)
    case 'jeito-aparencia-meta':
      return um(JEITO_APARENCIA_METAS, valor.meta)
    case 'jeito-aparencia-enter':
    case 'jeito-aparencia-acertar':
    case 'jeito-aparencia-batida':
    case 'jeito-aparencia-recomecar':
      return true
    case 'jeito-aparencia-caixa':
      return typeof valor.on === 'boolean'
    default:
      return false
  }
}

const nome = (n: JeitoAparenciaNave) => JEITO_APARENCIA_NOME_DA_NAVE[n]
const vidasTexto = (n: number) => `${n} ${n === 1 ? 'vida' : 'vidas'}`
const acertosTexto = (n: number) => `${n} ${n === 1 ? 'acerto' : 'acertos'}`

/** A caixa vista com a nave de agora entra na memória; com duas naves, a meta cai. */
function olharACaixa(s: SceneState, observe: JeitoObserva) {
  const a = s.jeitoAparenciaRegra
  if (!a.caixa) return
  if (!a.caixaVista.includes(a.nave)) a.caixaVista.push(a.nave)
  if (a.caixaVista.length >= 2)
    observe(s, 'same-box', 'A caixa de colisão é a mesma em todas as naves')
}

/** Jogar com a nave de agora entra na memória; com duas naves jogadas, a meta cai. */
function jogarCom(s: SceneState, observe: JeitoObserva) {
  const a = s.jeitoAparenciaRegra
  if (!a.jogouCom.includes(a.nave)) a.jogouCom.push(a.nave)
  if (a.jogouCom.length >= 2) observe(s, 'skin-keeps-rules', 'Trocar a nave muda só a aparência')
}

/** A vitória com uma meta que não é a do jogo base: a regra nova decidiu o fim da partida. */
function olharAVitoria(s: SceneState, observe: JeitoObserva) {
  const a = s.jeitoAparenciaRegra
  if (a.tela === 'vitoria' && a.meta !== JEITO_APARENCIA_META_ORIGINAL)
    observe(s, 'rule-changes-game', 'Mudar a meta muda o jogo')
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `skin-keeps-rules`: jogar (acertar uma pedra ou levar uma batida) com DUAS naves diferentes; a
 *   memória começa vazia, então a nave da abertura só conta depois de jogada;
 * - `same-box`: a caixa vista em DUAS naves diferentes (só "Mostrar caixa" e a troca de nave com a
 *   caixa à vista guardam);
 * - `title-only-screen`: o Enter que COMEÇA a partida com um título trocado (o título novo estava
 *   à vista na tela de início e some na partida);
 * - `rule-changes-game`: a vitória com uma meta que não é a de 20 (no acerto que a alcança ou na
 *   meta nova que os acertos já alcançaram).
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const a = s.jeitoAparenciaRegra
  const g = action as JeitoAparenciaRegraAction
  switch (g.type) {
    case 'jeito-aparencia-nave': {
      if (a.nave === g.nave) return false
      a.nave = g.nave
      a.last = 'nave'
      s.caption = `A nave agora é a ${nome(g.nave)}, do mesmo tamanho: 56 por 64.`
      olharACaixa(s, observe)
      return true
    }
    case 'jeito-aparencia-cenario': {
      if (a.cenario === g.cenario) return false
      a.cenario = g.cenario
      a.last = 'cenario'
      s.caption = `O fundo do jogo agora é o cenário ${JEITO_APARENCIA_NOME_DO_CENARIO[g.cenario]}.`
      return true
    }
    case 'jeito-aparencia-titulo': {
      if (a.titulo === g.titulo) return false
      a.titulo = g.titulo
      a.last = 'titulo'
      s.caption =
        a.tela === 'inicio'
          ? `O título da tela de início agora é ${g.titulo}.`
          : `O título agora é ${g.titulo}, mas a tela de agora não mostra título.`
      return true
    }
    case 'jeito-aparencia-meta': {
      if (a.meta === g.meta) return false
      a.meta = g.meta
      a.last = 'meta'
      if (a.tela === 'jogando' && a.acertos >= g.meta) {
        a.tela = 'vitoria'
        s.caption = `A meta virou ${g.meta}, e os acertos já chegaram nela: a vitória apareceu.`
        olharAVitoria(s, observe)
      } else s.caption = `A meta agora é de ${acertosTexto(g.meta)}.`
      return true
    }
    case 'jeito-aparencia-enter': {
      const tinhaTitulo = a.titulo !== JEITO_APARENCIA_TITULO_ORIGINAL
      const r = jeitoPartidaNaveEnter(a)
      if (!r) return false
      a.last = 'enter'
      if (r === 'comecou') {
        s.caption = 'A partida começou. A tela de início saiu, com o título.'
        if (tinhaTitulo) observe(s, 'title-only-screen', 'O título aparece só na tela de início')
      } else
        s.caption = `O jogo voltou à tela de início, com zero acertos e ${vidasTexto(a.vidas)}.`
      return true
    }
    case 'jeito-aparencia-acertar': {
      const r = jeitoPartidaNaveAcerto(a, a.meta)
      if (!r) return false
      a.last = 'acerto'
      s.caption =
        r === 'venceu'
          ? `O tiro da ${nome(a.nave)} acertou a pedra: ${acertosTexto(a.acertos)} de ${a.meta}. Vitória!`
          : `O tiro da ${nome(a.nave)} acertou a pedra: ${acertosTexto(a.acertos)} de ${a.meta}.`
      jogarCom(s, observe)
      olharAVitoria(s, observe)
      return true
    }
    case 'jeito-aparencia-batida': {
      const r = jeitoPartidaNaveBatida(a)
      if (!r) return false
      a.last = 'batida'
      s.caption =
        r === 'perdeu'
          ? `A pedra bateu na ${nome(a.nave)}, e as vidas acabaram: fim de jogo.`
          : `A pedra bateu na ${nome(a.nave)}: ${vidasTexto(a.vidas)}.`
      jogarCom(s, observe)
      return true
    }
    case 'jeito-aparencia-recomecar': {
      if (a.tela === 'inicio') return false
      Object.assign(a, jeitoPartidaNaveInicial())
      a.last = 'recomecar'
      s.caption = `O jogo recomeçou na tela de início, com zero acertos e ${vidasTexto(a.vidas)}.`
      return true
    }
    case 'jeito-aparencia-caixa': {
      if (a.caixa === g.on) return false
      a.caixa = g.on
      a.last = g.on ? 'mostrar-caixa' : 'esconder-caixa'
      const { largura, altura } = jeitoPartidaNaveCaixa()
      s.caption = g.on
        ? `A caixa de colisão apareceu por cima da ${nome(a.nave)}: ${largura} por ${altura}.`
        : 'A caixa de colisão saiu da tela, mas continua no jogo.'
      olharACaixa(s, observe)
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só os números: que eles não mudam com a nave é a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const a = state.jeitoAparenciaRegra
  return [
    { label: 'acertos', value: `${a.acertos} de ${a.meta}`, tone: 'a' },
    { label: 'vidas', value: String(a.vidas), tone: 'b' },
    { label: 'velocidade da nave', value: String(JEITO_PARTIDA_NAVE.velocidade), tone: 'plain' },
  ]
}

const FRASE_DA_TELA: Record<JeitoTelaDaPartida, string> = {
  inicio: 'O jogo está na tela de início',
  jogando: 'A partida está em andamento',
  vitoria: 'A partida acabou com a vitória',
  derrota: 'A partida acabou: fim de jogo',
}

function situacao(state: SceneState): string {
  const a = state.jeitoAparenciaRegra
  const titulo = a.tela === 'inicio' ? `, com o título ${a.titulo}` : ''
  const numeros =
    a.tela === 'inicio' ? '' : ` ${acertosTexto(a.acertos)} de ${a.meta}, ${vidasTexto(a.vidas)}.`
  const { largura, altura } = jeitoPartidaNaveCaixa()
  const caixa = a.caixa ? ` A caixa de colisão aparece: ${largura} por ${altura}.` : ''
  return `${FRASE_DA_TELA[a.tela]}${titulo}. A nave é a ${nome(a.nave)}, no cenário ${JEITO_APARENCIA_NOME_DO_CENARIO[a.cenario]}.${numeros}${caixa}`
}

/** Tudo da cena menos as falas do Zappy (`aparencia-regra-guia.ts`), que o registro junta. */
export const CENA_JEITO_APARENCIA_REGRA = {
  id: 'jeito-aparencia-regra',
  grupo: 'jeitoAparenciaRegra',
  padrao: PADRAO,
  valida,
  clona: (a: SceneJeitoAparenciaRegra) => ({
    ...a,
    caixaVista: [...a.caixaVista],
    jogouCom: [...a.jogouCom],
  }),
  acao,
  passo,
  modelo: {
    id: 'jeito-aparencia-regra',
    group: 'world',
    title: 'A aparência e a regra',
    instruction:
      'Troque a nave, o cenário e o título e jogue um pouco. Mostre a caixa de colisão de naves diferentes. Depois mude a meta e jogue até a vitória.',
    manipulates: 'A nave, o cenário, o título da tela de início, a caixa de colisão e a meta',
    success:
      'Trocar a nave, o cenário ou o título muda só a aparência do jogo: a velocidade, as vidas, os acertos e a caixa de colisão de 42 por 48 continuam os mesmos, e o título aparece só na tela de início. Mudar a meta muda uma regra, e o jogo fica diferente: a vitória chega com outro número de acertos.',
    extra: 'E se as vidas mudassem de 3 para 5? Isso seria aparência ou regra?',
    goals: [
      {
        id: 'skin-keeps-rules',
        label: 'Trocar a nave muda só a aparência',
        pedido:
          'Na partida, clique em Acertar uma pedra, troque a nave e acerte outra pedra. Compare a velocidade, as vidas e os acertos.',
      },
      {
        id: 'same-box',
        label: 'A caixa de colisão é a mesma em todas as naves',
        pedido: 'Clique em Mostrar caixa e troque a nave. Compare o tamanho da caixa.',
      },
      {
        id: 'title-only-screen',
        label: 'O título aparece só na tela de início',
        pedido:
          'Na tela de início, troque o título e clique em Enter. Compare a tela de início com a partida.',
      },
      {
        id: 'rule-changes-game',
        label: 'Mudar a meta muda o jogo',
        pedido:
          'Clique em Meta 5 ou em Meta 10 e jogue até a vitória com Acertar uma pedra. Conte os acertos.',
      },
    ],
    hints: [
      'Jogue um pouco com uma nave e depois com outra. A velocidade, as vidas e os acertos mudaram?',
      'Mostre a caixa de colisão e troque a nave. Depois troque o título e comece a partida com Enter.',
      'Clique em Mostrar caixa e troque a nave. Troque o título e clique em Enter. Na partida, acerte uma pedra, troque a nave e acerte outra. Por fim, clique em Meta 5 e acerte pedras até a vitória.',
    ],
  },
  // O erro típico é achar que a nave nova muda o jogo (fica mais fácil, a pedra passa por dentro);
  // na pergunta final, que a meta é só um número na tela, como o título.
  perguntas: {
    prediction: {
      prompt:
        'Você joga com a Falcão Azul e depois troca para a Arraia Lilás, do mesmo tamanho. O que acontece com a velocidade, as vidas e os acertos?',
      choices: [
        { id: 'iguais', label: 'Continuam os mesmos: só o desenho mudou' },
        {
          id: 'mudam',
          label: 'Mudam: a nave nova deixa o jogo mais fácil',
          shows: 'A velocidade, as vidas e os acertos continuaram os mesmos com a nave nova.',
        },
      ],
      correctChoiceId: 'iguais',
      revealOn: 'skin-keeps-rules',
    },
    explain: {
      prompt: 'Com a meta 5, por que a vitória chegou no quinto acerto?',
      choices: [
        { id: 'regra', label: 'A meta é uma regra: ela decide quantos acertos a vitória pede.' },
        { id: 'tela', label: 'A meta é só um número escrito na tela, como o título.' },
      ],
      correctChoiceId: 'regra',
      explanation:
        'Um jogo tem a aparência, que é o que você vê, e as regras, que dizem o que acontece. A nave, o cenário e o título são aparência: trocados, a velocidade, as vidas, os acertos e a caixa de colisão continuam os mesmos. A meta é uma regra: com a meta 5, o quinto acerto já leva à vitória.',
    },
  },
  contexto: {
    label: 'O jogo com outra aparência',
    explanation:
      'Nesta experiência, você troca a nave, o cenário e o título do jogo da nave, joga um pouco e muda a meta de acertos.',
  },
  pistas: [
    ['skin-keeps-rules'],
    ['same-box', 'title-only-screen'],
    ['skin-keeps-rules', 'same-box', 'title-only-screen', 'rule-changes-game'],
  ],
  // A nave (em quatro cores) e a pedra da partida são figuras do elenco.
  papeis: ['hero', 'obstacle'],
  leituras,
  situacao,
  botoes: [
    ...JEITO_APARENCIA_NAVES.map((nave) => ({
      label: nome(nave),
      value: { type: 'jeito-aparencia-nave' as const, nave },
    })),
    ...JEITO_APARENCIA_CENARIOS.map((cenario) => ({
      label: `Cenário ${JEITO_APARENCIA_NOME_DO_CENARIO[cenario]}`,
      value: { type: 'jeito-aparencia-cenario' as const, cenario },
    })),
    ...JEITO_APARENCIA_TITULOS.map((titulo) => ({
      label: `Título ${titulo}`,
      value: { type: 'jeito-aparencia-titulo' as const, titulo },
    })),
    ...JEITO_APARENCIA_METAS.map((meta) => ({
      label: `Meta ${meta}`,
      value: { type: 'jeito-aparencia-meta' as const, meta },
    })),
    { label: 'Enter', value: { type: 'jeito-aparencia-enter' } },
    { label: 'Acertar uma pedra', value: { type: 'jeito-aparencia-acertar' } },
    { label: 'Pedra bate na nave', value: { type: 'jeito-aparencia-batida' } },
    { label: 'Recomeçar o jogo', value: { type: 'jeito-aparencia-recomecar' } },
    { label: 'Mostrar caixa', value: { type: 'jeito-aparencia-caixa', on: true } },
    { label: 'Esconder caixa', value: { type: 'jeito-aparencia-caixa', on: false } },
  ],
  distingue: {
    'jeito-aparencia-nave': ['nave'],
    'jeito-aparencia-cenario': ['cenario'],
    'jeito-aparencia-titulo': ['titulo'],
    'jeito-aparencia-meta': ['meta'],
    'jeito-aparencia-caixa': ['on'],
  },
} satisfies Omit<JeitoCena<'jeitoAparenciaRegra'>, 'guia'>
