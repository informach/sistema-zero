import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import {
  JEITO_APARENCIA_META_ORIGINAL,
  JEITO_APARENCIA_TITULO_ORIGINAL,
  type SceneJeitoAparenciaRegra,
} from './aparencia-regra'

/**
 * A aparência e a regra (`jeito-aparencia-regra`, Aula 1 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `jeito-folha-quadros`. Nada de bloco nem de código: a
 * montagem fica para o Estúdio. Antes de cada teste a fala pergunta e diz o que olhar; o que
 * aconteceu só aparece na fala de DEPOIS dele. As chaves começam com `jeito-aparencia-regra-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-aparencia-regra.tsx`): "Acertar
 * uma pedra", "Mostrar caixa", "Enter", "Meta 5" e "Meta 10".
 * ⚠️ Cada convite cabe em qualquer estado (fora da partida, a tela destaca o Enter ou o "Recomeçar
 * o jogo"). São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DA_APARENCIA = [
  'skin-keeps-rules',
  'same-box',
  'title-only-screen',
  'rule-changes-game',
] as const
type MetaDaAparencia = (typeof METAS_DA_APARENCIA)[number]

const CURTO: Record<MetaDaAparencia, string> = {
  'skin-keeps-rules': 'nave',
  'same-box': 'caixa',
  'title-only-screen': 'titulo',
  'rule-changes-game': 'meta',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDaAparencia, string> = {
  'skin-keeps-rules':
    'Com a nave nova, a velocidade, as vidas e os acertos continuaram os mesmos: trocar a nave mudou só a aparência.',
  'same-box':
    'A caixa de colisão ficou com 42 por 48 nas duas naves: todas as naves têm a mesma caixa.',
  'title-only-screen':
    'O título novo apareceu na tela de início e sumiu quando a partida começou: o título fica só na abertura.',
  'rule-changes-game':
    'Com a meta nova, a vitória chegou com outro número de acertos: mudar a meta mudou o jogo.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDaAparencia, string> = {
  'skin-keeps-rules':
    'E se a nave for outra, o jogo muda? Na partida, clique em Acertar uma pedra, troque a nave e acerte outra pedra. Compare a velocidade, as vidas e os acertos.',
  'same-box':
    'E a caixa de colisão de cada nave? Clique em Mostrar caixa e troque a nave. Compare o tamanho da caixa.',
  'title-only-screen':
    'E o título, onde aparece? Na tela de início, troque o título e clique em Enter. Compare a tela de início com a partida.',
  'rule-changes-game':
    'E se a meta mudar? Clique em Meta 5 ou em Meta 10 e jogue até a vitória. Conte os acertos.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DA_APARENCIA.flatMap((visto) =>
    METAS_DA_APARENCIA.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-aparencia-regra-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DA_APARENCIA.map((meta) => [`jeito-aparencia-regra-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_APARENCIA_REGRA_SPEECH: Readonly<Record<string, string>> = {
  'jeito-aparencia-regra-start':
    'Este é o jogo da nave, pronto para ficar do seu jeito. E com outra nave, o jogo muda? Clique em Enter para começar a partida e jogue um pouco com a Falcão Azul. Depois troque a nave e jogue de novo.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-aparencia-regra-complete':
    'Você testou tudo. A nave, o cenário e o título são a aparência: trocados, a velocidade, as vidas, os acertos e a caixa de colisão continuam os mesmos, e o título fica só na tela de início. A meta é uma regra: mudar a meta muda o jogo. Pode continuar testando quando quiser.',
}

type Aparencia = Pick<
  SceneJeitoAparenciaRegra,
  'nave' | 'titulo' | 'meta' | 'tela' | 'caixa' | 'caixaVista' | 'jogouCom' | 'last'
>

/** Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor. */
export function testesDaAparenciaAgora(a: Aparencia): MetaDaAparencia[] {
  const testes: MetaDaAparencia[] = []
  if (
    (a.last === 'acerto' || a.last === 'batida') &&
    a.jogouCom.length >= 2 &&
    a.jogouCom.includes(a.nave)
  )
    testes.push('skin-keeps-rules')
  if (
    a.caixa &&
    (a.last === 'nave' || a.last === 'mostrar-caixa') &&
    a.caixaVista.length >= 2 &&
    a.caixaVista.includes(a.nave)
  )
    testes.push('same-box')
  if (a.last === 'enter' && a.tela === 'jogando' && a.titulo !== JEITO_APARENCIA_TITULO_ORIGINAL)
    testes.push('title-only-screen')
  if (
    a.tela === 'vitoria' &&
    a.meta !== JEITO_APARENCIA_META_ORIGINAL &&
    (a.last === 'acerto' || a.last === 'meta')
  )
    testes.push('rule-changes-game')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta (vale o descoberto por ÚLTIMO). Fora disso, a fala pede o próximo teste.
 */
export function jeitoAparenciaRegraGuidance(
  state: Pick<SceneState, 'jeitoAparenciaRegra' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const a = state.jeitoAparenciaRegra
  const falta = METAS_DA_APARENCIA.find((meta) => !feita(meta))
  if (!falta) return 'jeito-aparencia-regra-complete'
  const ordem = state.evidence.discoveries
  const agora = testesDaAparenciaAgora(a)
    .filter(viu)
    .sort((x, y) => ordem.indexOf(y) - ordem.indexOf(x))[0]
  if (agora && agora !== falta) return `jeito-aparencia-regra-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'skin-keeps-rules' && a.jogouCom.length === 0 && !METAS_DA_APARENCIA.some(viu))
    return 'jeito-aparencia-regra-start'
  return `jeito-aparencia-regra-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_APARENCIA_REGRA: GuiaLivre = {
  speech: JEITO_APARENCIA_REGRA_SPEECH,
  guidance: (state, has, activity) =>
    jeitoAparenciaRegraGuidance(state, metaFeita(activity, [...METAS_DA_APARENCIA], has), has),
}
