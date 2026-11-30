import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import type { SceneJeitoQuadros } from './quadros'

/**
 * Os quadros da animação (`jeito-quadros`, Aula 3 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros (`folha-quadros-guia.ts`). Antes de cada teste a
 * fala pergunta e diz o que olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves
 * começam com `jeito-quadros-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-quadros.tsx`): "Quadros iguais",
 * "Mudar só o fogo", "Mudar a nave inteira", "Tocar a Prévia" e a velocidade.
 * ⚠️ Cada convite cabe em qualquer estado, então não há variante de convite. São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DOS_QUADROS = [
  'same-frames-still',
  'small-change-pulses',
  'body-moved-shakes',
  'fps-speed',
] as const
type MetaDosQuadros = (typeof METAS_DOS_QUADROS)[number]

const CURTO: Record<MetaDosQuadros, string> = {
  'same-frames-still': 'iguais',
  'small-change-pulses': 'fogo',
  'body-moved-shakes': 'corpo',
  'fps-speed': 'ritmo',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDosQuadros, string> = {
  'same-frames-still':
    'Com os quadros iguais, a Prévia trocou um quadro pelo outro, mas nada se mexeu: a nave ficou parada.',
  'small-change-pulses':
    'Com só o fogo diferente no quadro 2, o motor pulsou, e a nave ficou no lugar.',
  'body-moved-shakes':
    'Com a nave inteira mais para o lado no quadro 2, a nave pulou de um lado para o outro e pareceu tremer.',
  'fps-speed':
    'Com mais quadros por segundo, os mesmos dois quadros passaram mais rápido, e a animação ficou mais rápida.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDosQuadros, string> = {
  'same-frames-still':
    'E com os dois quadros iguais? Clique em Quadros iguais e em Tocar a Prévia. Olhe a nave.',
  'small-change-pulses':
    'E com uma mudança pequena? Clique em Mudar só o fogo e em Tocar a Prévia. Olhe a nave.',
  'body-moved-shakes':
    'E com a nave inteira mudando de lugar? Clique em Mudar a nave inteira e em Tocar a Prévia. Olhe a nave.',
  'fps-speed':
    'E a velocidade? Com o fogo mudando e a Prévia tocando, troque os quadros por segundo e compare o pulsar do motor.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DOS_QUADROS.flatMap((visto) =>
    METAS_DOS_QUADROS.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-quadros-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DOS_QUADROS.map((meta) => [`jeito-quadros-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_QUADROS_SPEECH: Readonly<Record<string, string>> = {
  'jeito-quadros-start':
    'A animação da nave tem dois quadros, e agora os dois estão iguaizinhos. O que você acha que aparece quando a Prévia toca? Clique em Tocar a Prévia e olhe a nave.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-quadros-complete':
    'Você testou tudo. Quadros iguais não mostram movimento. Uma mudança pequena, como o fogo, faz o motor pulsar. A nave inteira mudando de lugar faz a nave tremer. E com mais quadros por segundo, a animação fica mais rápida. Pode continuar testando quando quiser.',
}

type Quadros = Pick<SceneJeitoQuadros, 'quadro2' | 'tocando' | 'fps' | 'ritmosVistos' | 'last'>

/**
 * Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor: a Prévia
 * tocando com o quadro 2 de agora e, com o quadro 2 diferente, as duas velocidades.
 */
export function testesDosQuadrosAgora(q: Quadros): MetaDosQuadros[] {
  if (!q.tocando || (q.last !== 'tocar' && q.last !== 'quadro2' && q.last !== 'fps')) return []
  if (q.quadro2 === 'igual') return q.last === 'fps' ? [] : ['same-frames-still']
  const testes: MetaDosQuadros[] = []
  if (q.last !== 'fps')
    testes.push(q.quadro2 === 'fogo' ? 'small-change-pulses' : 'body-moved-shakes')
  if (q.ritmosVistos.length >= 2 && q.ritmosVistos.includes(q.fps)) testes.push('fps-speed')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Um gesto pode mostrar dois testes (tocar com o fogo mudando e a segunda
 * velocidade já escolhida): vale o descoberto por ÚLTIMO, que é o que acabou de cair.
 */
export function jeitoQuadrosGuidance(
  state: Pick<SceneState, 'jeitoQuadros' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const q = state.jeitoQuadros
  const falta = METAS_DOS_QUADROS.find((meta) => !feita(meta))
  if (!falta) return 'jeito-quadros-complete'
  const ordem = state.evidence.discoveries
  const agora = testesDosQuadrosAgora(q)
    .filter(viu)
    .sort((a, b) => ordem.indexOf(b) - ordem.indexOf(a))[0]
  if (agora && agora !== falta) return `jeito-quadros-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'same-frames-still' && q.last === null && !METAS_DOS_QUADROS.some(viu))
    return 'jeito-quadros-start'
  return `jeito-quadros-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_QUADROS: GuiaLivre = {
  speech: JEITO_QUADROS_SPEECH,
  guidance: (state, has, activity) =>
    jeitoQuadrosGuidance(state, metaFeita(activity, [...METAS_DOS_QUADROS], has), has),
}
