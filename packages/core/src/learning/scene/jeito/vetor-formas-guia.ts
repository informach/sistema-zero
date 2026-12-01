import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import {
  JEITO_VETOR,
  jeitoVetorAparece,
  jeitoVetorCurvasDasPontas,
  jeitoVetorPonta,
  type SceneJeitoVetorFormas,
} from './vetor-formas'

/**
 * A pedra de vetor (`jeito-vetor-formas`, Aula 4 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros. Antes de cada teste a fala pergunta e diz o que
 * olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves começam com
 * `jeito-vetor-formas-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-vetor-formas.tsx`): "Ponto suave"
 * (o botão do Pinta que arredonda o canto num clique), "Abrir o caminho", "Fechar o caminho" e os
 * grupos de escolha "Ponto escolhido", "Preenchimento", "Contorno" e "Tamanho da pedra".
 * ⚠️ Cada convite cabe em qualquer estado (o do caminho aberto pede uma cor no Contorno), então não
 * há variante de convite. São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DO_VETOR = [
  'curve-rounds',
  'open-no-fill',
  'fill-vs-stroke',
  'vector-scales-smooth',
] as const
type MetaDoVetor = (typeof METAS_DO_VETOR)[number]

const CURTO: Record<MetaDoVetor, string> = {
  'curve-rounds': 'curva',
  'open-no-fill': 'aberto',
  'fill-vs-stroke': 'cores',
  'vector-scales-smooth': 'tamanho',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDoVetor, string> = {
  'curve-rounds':
    'O ponto ficou suave, e o canto pontudo ficou arredondado. Uma pedra com alguns pontos suaves fica mais natural.',
  'open-no-fill':
    'Com o caminho aberto, a cor de dentro continuou, mas a linha da borda ficou aberta entre o ponto 6 e o ponto 1. Fechar o caminho é o que fecha o contorno.',
  'fill-vs-stroke':
    'O Preenchimento pintou o lado de dentro da pedra, e o Contorno pintou a borda. Em Sem cor, a linha da borda some.',
  'vector-scales-smooth':
    'A pedra ficou maior, e a borda continuou lisinha, sem degraus. O vetor guarda os pontos e as curvas e desenha tudo de novo no tamanho novo.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDoVetor, string> = {
  'curve-rounds':
    'E se um canto da pedra ficar suave? Escolha um ponto e clique em Ponto suave. Compare com o canto de antes.',
  'open-no-fill':
    'E se o caminho da pedra ficar aberto? Com uma cor no Contorno, clique em Abrir o caminho. Olhe a linha da borda entre o ponto 6 e o ponto 1 e a cor de dentro.',
  'fill-vs-stroke':
    'E as duas cores da pedra? Troque a cor do Preenchimento e a do Contorno. Compare onde cada cor aparece.',
  'vector-scales-smooth': `E com a pedra bem maior? Escolha um tamanho maior que ${JEITO_VETOR.quadro} e olhe a borda de perto.`,
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DO_VETOR.flatMap((visto) =>
    METAS_DO_VETOR.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-vetor-formas-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DO_VETOR.map((meta) => [`jeito-vetor-formas-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_VETOR_FORMAS_SPEECH: Readonly<Record<string, string>> = {
  'jeito-vetor-formas-start':
    'A pedra é uma forma de vetor, com 6 pontos ligados por linhas retas. O que acontece com um canto que fica suave? Escolha um ponto e clique em Ponto suave. Compare com o canto de antes.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-vetor-formas-complete':
    'Você testou tudo. Um ponto suave arredonda o canto. Fechar o caminho é o que fecha o contorno: aberto, a cor de dentro continua, mas a borda fica aberta. O Preenchimento pinta o lado de dentro, e o Contorno pinta a borda. E a pedra de vetor ampliada continua com a borda lisa. Pode continuar testando quando quiser.',
}

type Vetor = Pick<
  SceneJeitoVetorFormas,
  'ponto' | 'curvas' | 'aberto' | 'preenchimento' | 'contorno' | 'tamanho' | 'trocas' | 'last'
>

/**
 * Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor (a lista
 * passa pelo filtro do que a criança já descobriu, então basta o gesto e o estado de agora): o ponto
 * suave só num ponto que aparece como canto, com a pedra à vista; o caminho fechado com um ponto
 * suave numa das pontas; e o tamanho só quando a pedra CRESCEU (`diminuir` é o gesto de encolher).
 */
export function testesDoVetorAgora(f: Vetor): MetaDoVetor[] {
  const testes: MetaDoVetor[] = []
  if (
    f.last === 'curva' &&
    f.ponto !== null &&
    !jeitoVetorPonta(f, f.ponto) &&
    jeitoVetorAparece(f)
  )
    testes.push('curve-rounds')
  if (f.last === 'fechar' && jeitoVetorCurvasDasPontas(f).length > 0 && jeitoVetorAparece(f))
    testes.push('curve-rounds')
  if (f.last === 'abrir' && f.contorno !== 'sem-cor') testes.push('open-no-fill')
  if (
    (f.last === 'preenchimento' || f.last === 'contorno') &&
    f.trocas.includes('preenchimento') &&
    f.trocas.includes('contorno')
  )
    testes.push('fill-vs-stroke')
  if (f.last === 'tamanho' && f.tamanho > JEITO_VETOR.quadro && jeitoVetorAparece(f))
    testes.push('vector-scales-smooth')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Fora disso, a fala pede o próximo teste (a tela destaca o controle que
 * falta).
 */
export function jeitoVetorFormasGuidance(
  state: Pick<SceneState, 'jeitoVetorFormas' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const f = state.jeitoVetorFormas
  const falta = METAS_DO_VETOR.find((meta) => !feita(meta))
  if (!falta) return 'jeito-vetor-formas-complete'
  const agora = testesDoVetorAgora(f).filter(viu)[0]
  if (agora && agora !== falta) return `jeito-vetor-formas-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'curve-rounds' && f.last === null && !METAS_DO_VETOR.some(viu))
    return 'jeito-vetor-formas-start'
  return `jeito-vetor-formas-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_VETOR_FORMAS: GuiaLivre = {
  speech: JEITO_VETOR_FORMAS_SPEECH,
  guidance: (state, has, activity) =>
    jeitoVetorFormasGuidance(state, metaFeita(activity, [...METAS_DO_VETOR], has), has),
}
