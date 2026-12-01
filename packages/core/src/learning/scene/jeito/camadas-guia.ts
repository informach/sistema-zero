import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import type { SceneJeitoCamadas } from './camadas'

/**
 * As camadas e o quadro 2 da pedra (`jeito-camadas`, Aula 5 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da folha de quadros. Antes de cada teste a fala pergunta e
 * diz o que olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves começam com
 * `jeito-camadas-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-camadas.tsx`): "Trazer bem para a
 * frente", "Levar bem para o fundo", "Reproduzir", o grupo "Forma escolhida" (Chama, Crateras e
 * Pedra) e o grupo "No quadro 2" (Nada, Só as crateras e as pontas, A pedra inteira).
 * ⚠️ Cada convite cabe em qualquer estado, então não há variante de convite. São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DAS_CAMADAS = [
  'top-in-front',
  'flame-behind',
  'details-flicker',
  'whole-jumps',
] as const
type MetaDasCamadas = (typeof METAS_DAS_CAMADAS)[number]

const CURTO: Record<MetaDasCamadas, string> = {
  'top-in-front': 'frente',
  'flame-behind': 'fundo',
  'details-flicker': 'detalhes',
  'whole-jumps': 'inteira',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDasCamadas, string> = {
  'top-in-front':
    'A forma que foi para o alto da lista Camadas apareceu na frente, cobrindo as formas de baixo.',
  'flame-behind':
    'No fim da lista, a chama foi para trás, e a pedra passou a cobrir a ponta de baixo da chama.',
  'details-flicker':
    'Com só as crateras e as pontas mudando, a pedra ficou no lugar e as chamas mexeram: a pedra parece viva.',
  'whole-jumps':
    'Com a pedra inteira em outro lugar no quadro 2, a pedra pulou para cima e para baixo a cada troca de quadro.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDasCamadas, string> = {
  'top-in-front':
    'Quem aparece na frente? Escolha uma forma que não está no alto da lista e clique em Trazer bem para a frente. Olhe o desenho.',
  'flame-behind':
    'E a chama no fundo da pilha? Escolha a Chama e clique em Levar bem para o fundo. Olhe a pedra.',
  'details-flicker':
    'E na animação? No quadro 2, escolha Só as crateras e as pontas e clique em Reproduzir. Olhe a Prévia.',
  'whole-jumps':
    'E com a pedra inteira em outro lugar? No quadro 2, escolha A pedra inteira e clique em Reproduzir. Olhe a Prévia.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DAS_CAMADAS.flatMap((visto) =>
    METAS_DAS_CAMADAS.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-camadas-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DAS_CAMADAS.map((meta) => [`jeito-camadas-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_CAMADAS_SPEECH: Readonly<Record<string, string>> = {
  'jeito-camadas-start':
    'O desenho da pedra tem três formas: a chama, as crateras e a pedra. A lista Camadas mostra a pilha. Quem aparece na frente? Escolha a Pedra e clique em Trazer bem para a frente. Olhe o desenho.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-camadas-complete':
    'Você testou tudo. A forma do alto da lista Camadas aparece na frente, e a chama no fundo fica atrás da pedra. No quadro 2, mudar só as crateras e as pontas dá vida à pedra; mudar a pedra inteira faz a pedra pular. Pode continuar testando quando quiser.',
}

type Camadas = Pick<SceneJeitoCamadas, 'ordem' | 'quadro2' | 'previa' | 'last'>

/**
 * Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor (a lista
 * passa pelo filtro do que a criança já descobriu).
 */
export function testesDasCamadasAgora(f: Camadas): MetaDasCamadas[] {
  const testes: MetaDasCamadas[] = []
  if (f.last === 'frente') testes.push('top-in-front')
  if ((f.last === 'frente' || f.last === 'fundo') && f.ordem[f.ordem.length - 1] === 'chama')
    testes.push('flame-behind')
  if (f.previa && (f.last === 'reproduzir' || f.last === 'quadro2')) {
    if (f.quadro2 === 'detalhes') testes.push('details-flicker')
    if (f.quadro2 === 'inteira') testes.push('whole-jumps')
  }
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Um gesto pode mostrar dois testes (trazer as outras formas para a
 * frente leva a chama ao fundo): vale o descoberto por ÚLTIMO. Fora disso, a fala pede o próximo
 * teste (a tela destaca o controle que falta).
 */
export function jeitoCamadasGuidance(
  state: Pick<SceneState, 'jeitoCamadas' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const f = state.jeitoCamadas
  const falta = METAS_DAS_CAMADAS.find((meta) => !feita(meta))
  if (!falta) return 'jeito-camadas-complete'
  const ordem = state.evidence.discoveries
  const agora = testesDasCamadasAgora(f)
    .filter(viu)
    .sort((a, b) => ordem.indexOf(b) - ordem.indexOf(a))[0]
  if (agora && agora !== falta) return `jeito-camadas-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'top-in-front' && f.last === null && !METAS_DAS_CAMADAS.some(viu))
    return 'jeito-camadas-start'
  return `jeito-camadas-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_CAMADAS: GuiaLivre = {
  speech: JEITO_CAMADAS_SPEECH,
  guidance: (state, has, activity) =>
    jeitoCamadasGuidance(state, metaFeita(activity, [...METAS_DAS_CAMADAS], has), has),
}
