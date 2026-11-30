import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import {
  JEITO_PARTIDA_NAVE,
  type JeitoPartidaNave,
  type JeitoTelaDaPartida,
  jeitoPartidaNaveAcerto,
  jeitoPartidaNaveBatida,
  jeitoPartidaNaveEnter,
  jeitoPartidaNaveInicial,
  jeitoPartidaNaveValida,
} from './partida-nave'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ A versão publicada (`jeito-versao-publicada`, Aula 8 de O Jogo do Meu Jeito, "Teste e
 * compartilhe", 29/11/2026).
 *
 * O projeto e o Mural lado a lado. O projeto é o jogo que a criança edita e testa (a frase da
 * vitória muda, e a partida anda por gestos: `partida-nave.ts`); o Mural mostra a CÓPIA que o
 * Compartilhar guardou. É o comportamento real da plataforma (`member-shell/CLAUDE.md` e
 * `hub/CLAUDE.md`, "Republicar atualiza o post do projeto", 20/11/2026): o post publicado é um
 * retrato independente do rascunho; compartilhar de novo publica uma versão nova atrás do mesmo
 * link (o mesmo post, com o selo "Atualizado"); compartilhar o jogo igual não muda nada. A cena
 * mostra os quatro fatos da aula:
 * - publicar GUARDA UMA CÓPIA do jogo daquele instante: o Mural passa a mostrar o jogo do projeto;
 * - mudar o projeto depois NÃO MUDA o Mural: a cópia continua a antiga;
 * - enviar a versão nova e compartilhar de novo ATUALIZA o Mural com a versão de agora;
 * - a partida inteira (abertura, jogo, resultado e recomeço) mostra se tudo funciona junto.
 *
 * ⚠️ Simplificação deliberada: na aula, o que vai ao Mural é o ENVIO à equipe
 * (`copy.estudio.compartilharIgual`), então atualizar o Mural é enviar a versão nova à equipe e
 * compartilhar de novo. A cena junta os dois passos num botão só, "Enviar e compartilhar" (a ação
 * continua `jeito-publicada-publicar`). ⚠️ O texto de tela não diz "publicar de novo": a aula
 * ensina os dois passos, e as conferências do conteúdo recusam a expressão.
 */

/** As frases da vitória. A primeira é a do jogo base; a segunda, a do gabarito do curso. */
export const JEITO_PUBLICADA_FRASES = [
  'Boa viagem, comandante!',
  'Voei com a minha nave do meu jeito!',
  'Rota livre, até a próxima!',
] as const
export type JeitoPublicadaFrase = (typeof JEITO_PUBLICADA_FRASES)[number]
/** O teto do número da versão no Mural (a contagem para aí: nenhuma aula publica 99 vezes). */
export const JEITO_PUBLICADA_VERSAO_MAX = 99

export interface SceneJeitoVersaoPublicada extends JeitoPartidaNave {
  /** A frase da vitória no projeto. */
  frase: JeitoPublicadaFrase
  /** A frase da vitória na cópia do Mural (`null`: nada publicado ainda). */
  mural: JeitoPublicadaFrase | null
  /** A versão que o Mural mostra: 0 sem publicação, 1 na primeira, 2 em diante quando atualizou. */
  versao: number
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last: 'frase' | 'publicar' | 'publicar-igual' | 'enter' | 'acerto' | 'batida' | null
}

export type JeitoVersaoPublicadaAction =
  /** A frase da vitória no projeto ("Frase: Boa viagem, comandante!"…). */
  | { type: 'jeito-publicada-frase'; frase: JeitoPublicadaFrase }
  /** "Enviar e compartilhar": guarda no Mural uma cópia do jogo de agora. */
  | { type: 'jeito-publicada-publicar' }
  /** "Enter": começa a partida ou, depois do resultado, volta ao início. */
  | { type: 'jeito-publicada-enter' }
  /** "Acertar uma pedra". */
  | { type: 'jeito-publicada-acertar' }
  /** "Pedra bate na nave". */
  | { type: 'jeito-publicada-batida' }

const PADRAO: SceneJeitoVersaoPublicada = {
  ...jeitoPartidaNaveInicial(),
  frase: JEITO_PUBLICADA_FRASES[0],
  mural: null,
  versao: 0,
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoVersaoPublicada {
  if (!registro(valor)) return false
  const { frase, mural, versao, last, tela, acertos, vidas } = valor
  if (!um(JEITO_PUBLICADA_FRASES, frase)) return false
  if (mural !== null && !um(JEITO_PUBLICADA_FRASES, mural)) return false
  if (typeof versao !== 'number' || !Number.isInteger(versao)) return false
  if (versao < 0 || versao > JEITO_PUBLICADA_VERSAO_MAX) return false
  // O Mural tem cópia exatamente quando já houve publicação.
  if ((mural === null) !== (versao === 0)) return false
  if (!jeitoPartidaNaveValida({ tela, acertos, vidas }, JEITO_PARTIDA_NAVE.meta)) return false
  switch (last) {
    case null:
      return mural === null && tela === 'inicio'
    case 'publicar':
    case 'publicar-igual':
      return mural === frase
    case 'frase':
      return true
    case 'enter':
      return tela === 'inicio' || tela === 'jogando'
    case 'acerto':
      return (tela === 'jogando' || tela === 'vitoria') && (acertos as number) > 0
    case 'batida':
      return (tela === 'jogando' || tela === 'derrota') && vidas !== JEITO_PARTIDA_NAVE.vidas
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-publicada-frase':
      return um(JEITO_PUBLICADA_FRASES, valor.frase)
    case 'jeito-publicada-publicar':
    case 'jeito-publicada-enter':
    case 'jeito-publicada-acertar':
    case 'jeito-publicada-batida':
      return true
    default:
      return false
  }
}

const vidasTexto = (n: number) => `${n} ${n === 1 ? 'vida' : 'vidas'}`
const acertosTexto = (n: number) => `${n} ${n === 1 ? 'acerto' : 'acertos'}`

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `snapshot`: a PRIMEIRA publicação (o Mural, que estava vazio, passa a mostrar o jogo do projeto);
 * - `change-not-published`: mudar a frase do projeto com o jogo publicado, ficando DIFERENTE da
 *   cópia (o Mural continua com a antiga à vista); voltar à frase publicada não conta;
 * - `republish-updates`: publicar com o Mural numa versão antiga (a cópia troca pela de agora);
 *   publicar o jogo igual não muda nada e não conta;
 * - `full-test-path`: o Enter numa tela de resultado (o recomeço). Só se chega ao resultado pela
 *   abertura e pela partida, então o recomeço fecha o caminho inteiro.
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const v = s.jeitoVersaoPublicada
  const g = action as JeitoVersaoPublicadaAction
  switch (g.type) {
    case 'jeito-publicada-frase': {
      if (v.frase === g.frase) return false
      v.frase = g.frase
      v.last = 'frase'
      if (v.mural === null) s.caption = 'A frase da vitória mudou no projeto.'
      else if (v.mural === g.frase)
        s.caption = 'A frase da vitória no projeto voltou a ser a mesma do Mural.'
      else {
        s.caption = 'A frase da vitória mudou no projeto. O Mural continua com a frase de antes.'
        observe(s, 'change-not-published', 'Mudar o projeto não muda o Mural')
      }
      return true
    }
    case 'jeito-publicada-publicar': {
      if (v.mural === v.frase) {
        if (v.last === 'publicar-igual') return false
        v.last = 'publicar-igual'
        s.caption = 'O jogo do projeto é igual ao do Mural: nada mudou.'
        return true
      }
      const primeira = v.mural === null
      v.mural = v.frase
      v.versao = Math.min(JEITO_PUBLICADA_VERSAO_MAX, v.versao + 1)
      v.last = 'publicar'
      if (primeira) {
        s.caption =
          'O jogo foi enviado e compartilhado: o Mural guardou uma cópia do projeto de agora.'
        observe(s, 'snapshot', 'Compartilhar guarda uma cópia do jogo daquele instante')
      } else {
        s.caption =
          'A versão nova foi enviada e compartilhada: a cópia do Mural trocou pela versão de agora.'
        observe(
          s,
          'republish-updates',
          'Enviar a versão nova e compartilhar de novo atualiza o Mural',
        )
      }
      return true
    }
    case 'jeito-publicada-enter': {
      const r = jeitoPartidaNaveEnter(v)
      if (!r) return false
      v.last = 'enter'
      if (r === 'comecou') s.caption = 'A partida começou.'
      else {
        s.caption = `O jogo recomeçou: a abertura de volta, com zero acertos e ${vidasTexto(v.vidas)}.`
        observe(s, 'full-test-path', 'A partida inteira mostra se tudo funciona junto')
      }
      return true
    }
    case 'jeito-publicada-acertar': {
      const r = jeitoPartidaNaveAcerto(v, JEITO_PARTIDA_NAVE.meta)
      if (!r) return false
      v.last = 'acerto'
      s.caption =
        r === 'venceu'
          ? `O tiro acertou a pedra: ${acertosTexto(v.acertos)}. Vitória!`
          : `O tiro acertou a pedra: ${acertosTexto(v.acertos)} de ${JEITO_PARTIDA_NAVE.meta}.`
      return true
    }
    case 'jeito-publicada-batida': {
      const r = jeitoPartidaNaveBatida(v)
      if (!r) return false
      v.last = 'batida'
      s.caption =
        r === 'perdeu'
          ? 'A pedra bateu na nave, e as vidas acabaram: fim de jogo.'
          : `A pedra bateu na nave: ${vidasTexto(v.vidas)}.`
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só os números: que a cópia do Mural não segue o projeto é a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const v = state.jeitoVersaoPublicada
  return [
    { label: 'acertos', value: `${v.acertos} de ${JEITO_PARTIDA_NAVE.meta}`, tone: 'a' },
    { label: 'vidas', value: String(v.vidas), tone: 'b' },
    {
      label: 'versão no Mural',
      value: v.versao === 0 ? 'nenhuma' : String(v.versao),
      tone: 'plain',
    },
  ]
}

const ONDE: Record<JeitoTelaDaPartida, string> = {
  inicio: 'na tela de início',
  jogando: 'na partida',
  vitoria: 'na tela da vitória',
  derrota: 'na tela de fim de jogo',
}

function situacao(state: SceneState): string {
  const v = state.jeitoVersaoPublicada
  const projeto = `A frase da vitória no projeto é "${v.frase}".`
  const mural =
    v.mural === null
      ? 'O Mural ainda não tem o jogo.'
      : `O Mural mostra a versão ${v.versao}, com a frase "${v.mural}".`
  const partida =
    v.tela === 'inicio'
      ? 'O projeto está na tela de início.'
      : `O projeto está ${ONDE[v.tela]}: ${acertosTexto(v.acertos)}, ${vidasTexto(v.vidas)}.`
  return `${projeto} ${mural} ${partida}`
}

/** Tudo da cena menos as falas do Zappy (`versao-publicada-guia.ts`), que o registro junta. */
export const CENA_JEITO_VERSAO_PUBLICADA = {
  id: 'jeito-versao-publicada',
  grupo: 'jeitoVersaoPublicada',
  padrao: PADRAO,
  valida,
  clona: (v: SceneJeitoVersaoPublicada) => ({ ...v }),
  acao,
  passo,
  modelo: {
    id: 'jeito-versao-publicada',
    group: 'world',
    title: 'A versão publicada',
    instruction:
      'Envie e compartilhe o jogo e compare o projeto com o Mural. Mude a frase da vitória, envie a versão nova e compartilhe outra vez. Depois teste a partida inteira: a abertura, o jogo, o resultado e o recomeço.',
    manipulates:
      'A frase da vitória do projeto, o envio e o compartilhamento no Mural e a partida do projeto',
    success:
      'Compartilhar no Mural guarda uma cópia do jogo daquele instante. Mudar o projeto depois não muda o Mural: a cópia continua a antiga, até você enviar a versão nova à equipe e compartilhar de novo, e aí o Mural mostra a versão de agora. Testar a partida inteira, da abertura ao recomeço, mostra se tudo funciona junto antes de compartilhar.',
    extra: 'E se você achar um erro no jogo depois de compartilhar? O que precisa fazer?',
    goals: [
      {
        id: 'snapshot',
        label: 'Compartilhar guarda uma cópia do jogo daquele instante',
        pedido: 'Clique em Enviar e compartilhar e compare o projeto com o Mural.',
      },
      {
        id: 'change-not-published',
        label: 'Mudar o projeto não muda o Mural',
        pedido: 'Com o jogo no Mural, troque a frase da vitória do projeto e compare com o Mural.',
      },
      {
        id: 'republish-updates',
        label: 'Enviar a versão nova e compartilhar de novo atualiza o Mural',
        pedido:
          'Com a frase do projeto diferente da do Mural, clique em Enviar e compartilhar e compare outra vez.',
      },
      {
        id: 'full-test-path',
        label: 'A partida inteira mostra se tudo funciona junto',
        pedido: 'Clique em Enter, jogue até a vitória ou o fim de jogo e clique em Enter de novo.',
      },
    ],
    hints: [
      'Envie, compartilhe e compare o Mural com o projeto. Depois troque a frase da vitória: o Mural mudou junto?',
      'Envie a versão nova, compartilhe outra vez e compare. Depois teste a partida: a abertura, o jogo, o resultado e o recomeço.',
      'Clique em Enviar e compartilhar. Troque a frase da vitória e clique em Enviar e compartilhar outra vez. Por fim, clique em Enter, clique em Pedra bate na nave até o fim de jogo e clique em Enter.',
    ],
  },
  // O erro típico é achar que o Mural é uma janela para o projeto, que muda junto; na pergunta
  // final, que compartilhar de novo cria outro jogo no Mural.
  perguntas: {
    prediction: {
      prompt:
        'O jogo foi compartilhado no Mural. Depois, a frase da vitória muda no projeto. O que o Mural mostra?',
      choices: [
        {
          id: 'nova',
          label: 'A frase nova, porque o Mural mostra o projeto',
          shows:
            'O Mural continuou com a frase de antes, a do instante em que o jogo foi compartilhado.',
        },
        { id: 'antiga', label: 'A frase antiga, a da cópia no Mural' },
      ],
      correctChoiceId: 'antiga',
      revealOn: 'change-not-published',
    },
    explain: {
      prompt:
        'Depois de enviar a versão nova e compartilhar outra vez, por que o Mural mostrou a frase nova?',
      choices: [
        { id: 'outro', label: 'Porque compartilhar outra vez pôs um segundo jogo no Mural.' },
        {
          id: 'copia',
          label: 'Porque compartilhar a versão nova troca a cópia do Mural pela de agora.',
        },
      ],
      correctChoiceId: 'copia',
      explanation:
        'Compartilhar guarda no Mural uma cópia do jogo daquele instante, como uma foto. O projeto pode mudar à vontade, e a cópia continua a antiga. Enviar a versão nova à equipe e compartilhar outra vez troca a cópia pela versão de agora, no mesmo lugar do Mural. Por isso vale testar a partida inteira antes de compartilhar.',
    },
  },
  contexto: {
    label: 'O projeto e o Mural',
    explanation:
      'Nesta experiência, o projeto e o Mural ficam lado a lado. Você envia e compartilha o jogo, muda a frase da vitória e testa a partida do projeto.',
  },
  pistas: [
    ['snapshot', 'change-not-published'],
    ['republish-updates', 'full-test-path'],
    ['snapshot', 'change-not-published', 'republish-updates', 'full-test-path'],
  ],
  // A nave (no projeto e na cópia do Mural) e a pedra da partida são figuras do elenco.
  papeis: ['hero', 'obstacle'],
  leituras,
  situacao,
  botoes: [
    ...JEITO_PUBLICADA_FRASES.map((frase) => ({
      label: `Frase: ${frase}`,
      value: { type: 'jeito-publicada-frase' as const, frase },
    })),
    { label: 'Enviar e compartilhar', value: { type: 'jeito-publicada-publicar' } },
    { label: 'Enter', value: { type: 'jeito-publicada-enter' } },
    { label: 'Acertar uma pedra', value: { type: 'jeito-publicada-acertar' } },
    { label: 'Pedra bate na nave', value: { type: 'jeito-publicada-batida' } },
  ],
  distingue: {
    'jeito-publicada-frase': ['frase'],
  },
} satisfies Omit<JeitoCena<'jeitoVersaoPublicada'>, 'guia'>
