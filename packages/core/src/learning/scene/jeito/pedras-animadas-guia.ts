import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import {
  JEITO_PEDRAS_CAIXAS,
  jeitoPedrasComparou,
  jeitoPedrasMexendo,
  type SceneJeitoPedrasAnimadas,
} from './pedras-animadas'

/**
 * As pedras que nascem animadas (`jeito-pedras-animadas`, Aula 7 de O Jogo do Meu Jeito,
 * 29/11/2026) em exploração livre: só a IDEIA, no molde da folha de quadros da Aula 6. Nada de bloco
 * nem de código: a montagem fica para o Estúdio. Antes de cada teste a fala pergunta e diz o que
 * olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves começam com
 * `jeito-pedras-animadas-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-pedras-animadas.tsx`): "Deixar
 * passar 6 segundos", "Tirar a animação", "Mostrar caixa", "Caixa medida no desenho" e "Caixa de
 * 100%".
 * ⚠️ Cada convite cabe em qualquer estado (o do relógio pede mudar só o relógio, seja qual for o de
 * agora), então não há variante de convite. São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DAS_PEDRAS = [
  'spawn-clock-count',
  'anim-clock-speed',
  'each-rock-animated',
  'box-full',
] as const
type MetaDasPedras = (typeof METAS_DAS_PEDRAS)[number]

const CURTO: Record<MetaDasPedras, string> = {
  'spawn-clock-count': 'nascer',
  'anim-clock-speed': 'giro',
  'each-rock-animated': 'cada',
  'box-full': 'caixa',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDasPedras, string> = {
  'spawn-clock-count':
    'Com outro relógio de nascer, nasceu outro número de pedras nos mesmos 6 segundos, e cada pedra continuou igual.',
  'anim-clock-speed':
    'Com outra velocidade da animação, as crateras e as chamas de cada pedra mexeram mais rápido ou mais devagar, e o número de pedras não mudou.',
  'each-rock-animated':
    'Sem a animação logo depois de criar, as pedras novas mostraram a folha inteira, espremida e parada. Cada pedra nova precisa ganhar a animação.',
  'box-full':
    'A caixa medida no desenho ficou menor que a pedra. A caixa de 100% cobriu a pedra inteira, 48 por 48.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDasPedras, string> = {
  'spawn-clock-count':
    'E se o relógio de nascer mudar? Clique em Deixar passar 6 segundos e conte as pedras. Depois mude só o relógio de nascer e clique em Deixar passar 6 segundos de novo.',
  'anim-clock-speed':
    'E a velocidade da animação? Com pedras animadas na tela, escolha outra velocidade da animação e olhe as pedras.',
  'each-rock-animated':
    'E se as pedras novas nascerem sem a animação? Deixe passar 6 segundos com as pedras animadas e outros 6 segundos depois de clicar em Tirar a animação. Compare as pedras.',
  'box-full':
    'E a caixa de colisão de cada pedra? Clique em Mostrar caixa e compare a Caixa medida no desenho com a Caixa de 100%.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DAS_PEDRAS.flatMap((visto) =>
    METAS_DAS_PEDRAS.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-pedras-animadas-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DAS_PEDRAS.map((meta) => [`jeito-pedras-animadas-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_PEDRAS_ANIMADAS_SPEECH: Readonly<Record<string, string>> = {
  'jeito-pedras-animadas-start':
    'O jogo está parado, antes de nascer alguma pedra. As pedras nascem a cada 1,5 segundo e são animadas com 8 quadros por segundo: as crateras e as chamas mexem. O que muda quando o relógio de nascer muda? Clique em Deixar passar 6 segundos e conte as pedras.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-pedras-animadas-complete':
    'Você testou tudo. O relógio de nascer decide quantas pedras aparecem, e a velocidade da animação decide o ritmo das crateras e das chamas de cada pedra. Cada pedra nova precisa ganhar a animação logo depois de nascer, e a caixa de 100% é a pedra inteira, 48 por 48. Pode continuar testando quando quiser.',
}

type Pedras = Pick<
  SceneJeitoPedrasAnimadas,
  'nascer' | 'qps' | 'animar' | 'pedras' | 'trechos' | 'mostrarCaixa' | 'caixaVista' | 'last'
>

/**
 * Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor: o trecho que
 * acabou de passar comparado com outro que difere só numa escolha, a velocidade trocada com pedras
 * animadas e as duas caixas vistas.
 */
export function testesDasPedrasAgora(p: Pedras): MetaDasPedras[] {
  const testes: MetaDasPedras[] = []
  if (p.last === 'tempo') {
    if (jeitoPedrasComparou(p, 'nascer')) testes.push('spawn-clock-count')
    if (jeitoPedrasComparou(p, 'qps')) testes.push('anim-clock-speed')
    if (jeitoPedrasComparou(p, 'animar')) testes.push('each-rock-animated')
  }
  if (p.last === 'qps' && jeitoPedrasMexendo(p)) testes.push('anim-clock-speed')
  if (
    (p.last === 'caixa' || p.last === 'mostrar-caixa') &&
    p.mostrarCaixa &&
    p.caixaVista.length >= JEITO_PEDRAS_CAIXAS.length
  )
    testes.push('box-full')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Um trecho pode mostrar mais de um teste: vale o descoberto por ÚLTIMO.
 * Fora disso, a fala pede o próximo teste (a tela destaca o botão que falta).
 */
export function jeitoPedrasAnimadasGuidance(
  state: Pick<SceneState, 'jeitoPedrasAnimadas' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const p = state.jeitoPedrasAnimadas
  const falta = METAS_DAS_PEDRAS.find((meta) => !feita(meta))
  if (!falta) return 'jeito-pedras-animadas-complete'
  const ordem = state.evidence.discoveries
  const agora = testesDasPedrasAgora(p)
    .filter(viu)
    .sort((a, b) => ordem.indexOf(b) - ordem.indexOf(a))[0]
  if (agora && agora !== falta) return `jeito-pedras-animadas-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'spawn-clock-count' && p.trechos.length === 0 && !METAS_DAS_PEDRAS.some(viu))
    return 'jeito-pedras-animadas-start'
  return `jeito-pedras-animadas-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_PEDRAS_ANIMADAS: GuiaLivre = {
  speech: JEITO_PEDRAS_ANIMADAS_SPEECH,
  guidance: (state, has, activity) =>
    jeitoPedrasAnimadasGuidance(state, metaFeita(activity, [...METAS_DAS_PEDRAS], has), has),
}
