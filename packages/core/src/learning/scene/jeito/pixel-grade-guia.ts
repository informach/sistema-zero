import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import type { SceneJeitoPixelGrade } from './pixel-grade'

/**
 * A grade de pixels (`jeito-pixel-grade`, Aula 2 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros (`folha-quadros-guia.ts`). Antes de cada teste a
 * fala pergunta e diz o que olhar; o que aconteceu só aparece na fala de DEPOIS dele. As chaves
 * começam com `jeito-pixel-grade-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-pixel-grade.tsx`): "Espelho lado a
 * lado", "Pintar a asa", "Balde de tinta", "Abrir um buraco na borda" e "Tamanho do jogo".
 * ⚠️ Cada convite cabe em qualquer estado (o do balde fechado manda fechar o buraco antes), então não
 * há variante de convite. São 18 falas.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DA_GRADE = [
  'mirror-repeats',
  'fill-closed',
  'fill-leaks',
  'bigger-not-sharper',
] as const
type MetaDaGrade = (typeof METAS_DA_GRADE)[number]

const CURTO: Record<MetaDaGrade, string> = {
  'mirror-repeats': 'espelho',
  'fill-closed': 'fechada',
  'fill-leaks': 'vaza',
  'bigger-not-sharper': 'ampliada',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDaGrade, string> = {
  'mirror-repeats':
    'Com o espelho ligado, o traço da asa esquerda apareceu também na asa direita, do outro lado do meio.',
  'fill-closed':
    'Com a borda toda fechada, o balde pintou de uma vez o lado de dentro da forma, e a tinta ficou lá dentro.',
  'fill-leaks': 'Com o buraco na borda, a tinta escapou e pintou também o lado de fora da forma.',
  'bigger-not-sharper':
    'No tamanho do jogo, a nave ficou maior, e cada quadradinho virou um bloquinho maior. A borda continuou em degraus.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDaGrade, string> = {
  'mirror-repeats':
    'E com o espelho? Ligue o Espelho lado a lado e clique em Pintar a asa. Olhe o outro lado da grade.',
  'fill-closed':
    'E o balde de tinta? Com a borda da forma fechada, clique em Balde de tinta e olhe a forma.',
  'fill-leaks':
    'E com um buraquinho na borda? Clique em Abrir um buraco na borda e em Balde de tinta. Olhe a forma.',
  'bigger-not-sharper':
    'E a nave no tamanho do jogo, como fica a borda? Clique em Tamanho do jogo e olhe a borda da nave.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DA_GRADE.flatMap((visto) =>
    METAS_DA_GRADE.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-pixel-grade-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DA_GRADE.map((meta) => [`jeito-pixel-grade-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_PIXEL_GRADE_SPEECH: Readonly<Record<string, string>> = {
  'jeito-pixel-grade-start':
    'Cada quadradinho da grade é um pixel. O que você acha que acontece do outro lado do meio quando você pinta uma asa com o espelho ligado? Ligue o Espelho lado a lado e clique em Pintar a asa.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-pixel-grade-complete':
    'Você testou tudo. O espelho repete do outro lado do meio o que você pinta. O balde pinta de uma vez a área fechada, e a tinta escapa por qualquer buraco da borda. E a nave ampliada fica maior, com os quadradinhos maiores, sem ficar mais lisa. Pode continuar testando quando quiser.',
}

type Grade = Pick<SceneJeitoPixelGrade, 'espelho' | 'asa' | 'buraco' | 'tinta' | 'tamanho' | 'last'>

/** Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor. */
export function testesDaGradeAgora(p: Grade): MetaDaGrade[] {
  if (p.last === 'pintar' && p.espelho && p.asa.direita) return ['mirror-repeats']
  if (p.last === 'balde') return [p.tinta === 'vazou' ? 'fill-leaks' : 'fill-closed']
  if (p.last === 'tamanho' && p.tamanho === 'jogo') return ['bigger-not-sharper']
  return []
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Fora disso, a fala pede o próximo teste (a tela destaca o botão).
 */
export function jeitoPixelGradeGuidance(
  state: Pick<SceneState, 'jeitoPixelGrade'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const p = state.jeitoPixelGrade
  const falta = METAS_DA_GRADE.find((meta) => !feita(meta))
  if (!falta) return 'jeito-pixel-grade-complete'
  const agora = testesDaGradeAgora(p).filter(viu)[0]
  if (agora && agora !== falta) return `jeito-pixel-grade-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'mirror-repeats' && p.last === null && !METAS_DA_GRADE.some(viu))
    return 'jeito-pixel-grade-start'
  return `jeito-pixel-grade-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_PIXEL_GRADE: GuiaLivre = {
  speech: JEITO_PIXEL_GRADE_SPEECH,
  guidance: (state, has, activity) =>
    jeitoPixelGradeGuidance(state, metaFeita(activity, [...METAS_DA_GRADE], has), has),
}
