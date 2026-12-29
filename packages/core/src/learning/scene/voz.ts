import type { SceneId, SceneSetup } from './actions'
import { discoverySpeechSteps, lighthouseWalkStrideCase } from './discovery-guidance'
import { gardenSpeechSteps } from './garden'
import { GUIAS_LIVRES } from './guia-livre'
import { lighthouseKeyNotCase } from './state'
import {
  chaveDeVoz,
  isZappySpeechOverride,
  roteiroDoZappy,
  textoFalado,
  type ZappySpeechOverride,
} from './voice-playback'

/**
 * A voz do Zappy nas cenas: o dicionário `roteiro efetivo → arquivo`.
 *
 * ⭐⭐ Decisão da dona (17/09/2026): a instrução deixa de sair na voz do NAVEGADOR (a do sistema
 * operacional, que muda de máquina para máquina) e passa a sair na voz do Zappy, gravada no
 * ElevenLabs. O caminho é pré-gerar na AUTORIA e servir MP3: o texto da aula é fixo, quem muda é a
 * criança que ouve. Assim o ElevenLabs roda uma vez por frase, na nossa máquina, e o navegador da
 * criança nunca fala com ele — sem chave no cliente, sem latência de síntese, e a aula não cai
 * junto se o serviço cair.
 *
 * ⚠️⚠️ A criança lê o texto editorial correto; o ElevenLabs recebe um ROTEIRO efetivo, que pode
 * ajustar a pronúncia de uma letra isolada ou inserir uma pausa. A chave carrega a versão desse
 * perfil e o roteiro efetivo: mudar qualquer um dos dois não deixa um MP3 antigo fingir que está
 * em dia.
 *
 * ⚠️ Por isso `chaveDeVoz` tem de ser a MESMA função dos dois lados (gerador e player). Ela mora
 * aqui, no core, e não no hook nem no script: duas cópias que divergem num espaço a mais dão um
 * dicionário que nunca acerta, e o sintoma é "o Zappy não fala" sem erro nenhum.
 */

export * from './voice-playback'
// O pedido de síntese e a key do MP3, iguais na autoria (admin) e na plataforma (Kids).
export * from './voz-sintese'

const semPontoFinal = (texto: string) => texto.trim().replace(/[.!?…]+$/, '')

/**
 * A pergunta do palpite como a VOZ lê: o enunciado e as opções, na ordem da tela.
 *
 * ⚠️⚠️ Mora no core porque o gerador do admin e o player precisam produzir a MESMA string. A chave
 * do dicionário é o texto falado: um "Pode ser:" que só exista de um lado gera um áudio que o
 * player nunca encontra, e o sintoma é o Zappy calado sem erro nenhum.
 */
export function falaDaPergunta(
  rotulo: string,
  pergunta: { prompt: string; choices: readonly { label: string }[] },
): string {
  const opcoes = pergunta.choices.map((c, i) =>
    i === 0 ? `Pode ser: ${semPontoFinal(c.label)}.` : `Ou: ${semPontoFinal(c.label)}.`,
  )
  return [`${rotulo}.`, pergunta.prompt, ...opcoes].join(' ')
}

/** O assunto que prepara a observação da cena antes de a criança formular a hipótese. */
export function falaDoContextoDoPalpite(rotulo: string, contexto: { explanation: string }): string {
  return [`${rotulo}.`, contexto.explanation].join(' ')
}

/** A pergunta do palpite e as possibilidades, na mesma ordem das escolhas da tela. */
export function falaDaEscolhaDoPalpite(palpite: {
  prompt: string
  choices: readonly { label: string }[]
}): string {
  const opcoes = palpite.choices.map((c, i) =>
    i === 0 ? `Pode ser: ${semPontoFinal(c.label)}.` : `Ou: ${semPontoFinal(c.label)}.`,
  )
  return [palpite.prompt, ...opcoes].join(' ')
}

/** A instrução prática é uma fala própria, separada da hipótese e de suas alternativas. */
export function falaDaInstrucao(instruction: string): string {
  return instruction
}

export const SCENE_SPEECH_SLOTS = [
  ...discoverySpeechSteps().map((step) => `discovery:${step.id}` as const),
  // As falas das telas livres do Construtor (02/11/2026) moram no registro, fora da tabela base:
  // sem elas aqui, a pronúncia ajustada no Admin sumia em silêncio.
  ...Object.values(GUIAS_LIVRES).flatMap((guia) =>
    Object.keys(guia?.speech ?? {}).map((id) => `discovery:${id}` as const),
  ),
  'instruction',
  'prediction-context',
  'prediction-question',
  'checkpoint',
  ...gardenSpeechSteps('touch-response').map((step) => `garden:${step.id}` as const),
  ...gardenSpeechSteps('found-counter').map((step) => `garden:${step.id}` as const),
] as const
export type SceneSpeechSlot = (typeof SCENE_SPEECH_SLOTS)[number]
export type SceneSpeechOverrides = Readonly<Partial<Record<SceneSpeechSlot, ZappySpeechOverride>>>

export function isSceneSpeechOverrides(value: unknown): value is SceneSpeechOverrides | undefined {
  if (value === undefined) return true
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const entries = Object.entries(value as Record<string, unknown>)
  if (!entries.length) return false
  return entries.every(
    ([slot, ajuste]) =>
      (SCENE_SPEECH_SLOTS as readonly string[]).includes(slot) && isZappySpeechOverride(ajuste),
  )
}

export interface ZappySpeech {
  slot: SceneSpeechSlot
  /** O que a criança lê, sempre em grafia editorial correta. */
  visibleText: string
  /** O que o ElevenLabs recebe, depois do perfil ou de uma exceção autoral. */
  speechText: string
  key: string
}

/**
 * Os textos de um bloco que a voz do Zappy PODE gravar de antemão.
 *
 * ⚠️⚠️ Recebe a PROJEÇÃO PÚBLICA do bloco (`publicInteractiveBlock`), nunca o rascunho cru: é ela
 * que resolve a previsão e a pergunta do MODELO da cena quando o professor não escreveu as suas.
 * Gerando a partir do rascunho, a aula que herda o palpite do modelo sairia sem áudio para
 * justamente a pergunta que tranca o palco.
 *
 * ⚠️ O que o motor monta na hora (pista pedida, frase de situação, o retorno do
 * palpite com a escolha da criança) fica DE FORA por definição: depende do estado. Nessas falas o
 * player cai inteiro na voz do navegador — ver `filaDeVoz`.
 */
/**
 * As falas livres que ESTE bloco pode tocar (full review de 02/11/2026). A cena guarda as falas de
 * todos os cursos que a usam: a porta do Farol e a do "não" da Ilha, a caminhada do Farol, da Nave e o
 * passinho, e as variantes do Dino das cenas da Nave. Sem o filtro, a voz do Zappy seria gerada (e
 * paga) para falas que o bloco nunca toca.
 */
function falasLivresDoBloco(activity: { scene?: SceneId; cenario?: string; setup?: SceneSetup }) {
  const { scene, setup } = activity
  const passos = discoverySpeechSteps(scene, setup)
  const temDino = passos.some((p) => p.id.includes('-dino-'))
  const doDino = activity.cenario === 'corre-dino'
  return passos.filter(({ id }) => {
    if (scene === 'lighthouse-key')
      return id.startsWith('door-not-') === lighthouseKeyNotCase(setup)
    if (scene === 'lighthouse-walk') {
      // A mesma prioridade de discoveryGuidance: cada bloco toca um único caso da caminhada.
      const goals = setup?.goals ?? []
      const prefix = goals.includes('came-back-inside')
        ? 'border'
        : goals.includes('left-the-screen')
          ? 'edge'
          : lighthouseWalkStrideCase({ scene, setup })
            ? 'stride'
            : goals.includes('walked-real-speed')
              ? 'slow'
              : 'walk'
      if (!id.startsWith(`${prefix}-`)) return false
      if (id.endsWith('-nave')) return activity.cenario === 'nave'
      return activity.cenario !== 'nave' || !passos.some((p) => p.id === `${id}-nave`)
    }
    return !temDino || id.includes('-dino-') === doDino
  })
}

export function falasDaCena(bloco: {
  instructions?: string
  checkpoint?: { prompt: string; choices: readonly { label: string }[] }
  prediction?: {
    context: { explanation: string }
    prompt: string
    choices: readonly { label: string }[]
  }
  activity?: {
    type: string
    scene?: SceneId
    zappySpeech?: SceneSpeechOverrides
    cenario?: string
    setup?: SceneSetup
  }
}): readonly ZappySpeech[] {
  const falas: readonly [SceneSpeechSlot, string][] = [
    ['instruction', falaDaInstrucao(bloco.instructions ?? '')],
    ...(bloco.activity?.setup?.freeExploration
      ? falasLivresDoBloco(bloco.activity).map((step): [SceneSpeechSlot, string] => [
          `discovery:${step.id}`,
          step.text,
        ])
      : gardenSpeechSteps(bloco.activity?.scene).map((step): [SceneSpeechSlot, string] => [
          `garden:${step.id}`,
          step.text,
        ])),
    [
      'prediction-context',
      bloco.prediction ? falaDoContextoDoPalpite('Seu palpite', bloco.prediction.context) : '',
    ],
    ['prediction-question', bloco.prediction ? falaDaEscolhaDoPalpite(bloco.prediction) : ''],
    ['checkpoint', bloco.checkpoint ? falaDaPergunta('Agora explique', bloco.checkpoint) : ''],
  ]
  return falas.flatMap(([slot, visibleText]) => {
    const texto = textoFalado(visibleText)
    if (!texto) return []
    const speechText = roteiroDoZappy(texto, bloco.activity?.zappySpeech?.[slot])
    return [{ slot, visibleText: texto, speechText, key: chaveDeVoz(speechText) }]
  })
}

/** Mantido como atalho da autoria: devolve o roteiro efetivo, não a chave do dicionário. */
export function textosFalaveisDaCena(bloco: Parameters<typeof falasDaCena>[0]): readonly string[] {
  return falasDaCena(bloco).map((fala) => fala.speechText)
}
