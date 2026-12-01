import { metaFeita } from '../guia-livre/atelie-metas'
import type { GuiaLivre } from '../guia-livre/tipos'
import type { SceneState } from '../state'
import {
  JEITO_FOLHA_QUADRO_CERTO,
  jeitoFolhaDesenho,
  type SceneJeitoFolhaQuadros,
} from './folha-quadros'

/**
 * A folha de quadros da nave (`jeito-folha-quadros`, Aula 6 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `weapon-swap`. Nada de bloco nem de código: a montagem
 * fica para o Estúdio. Antes de cada teste a fala pergunta e diz o que olhar; o que aconteceu só
 * aparece na fala de DEPOIS dele. As chaves começam com `jeito-folha-quadros-`.
 *
 * ⚠️ Os rótulos citados são os da tela livre (`scene-livre/jeito-folha-quadros.tsx`): "Imagem
 * simples", "Quadro 16", "Quadro 32", "Quadro 64", "Animar" e "Mostrar caixa".
 * ⚠️ Cada convite cabe em qualquer estado (o de animar manda carregar o 32 antes; o da caixa troca
 * entre dois desenhos), então não há variante de convite. São 27 falas: o teto da voz do bloco
 * (`VOZ_LIMITS.entradas`, 32) ainda cabe a instrução, o palpite e a pergunta final.
 */

/** As metas na ordem da aula (a do catálogo): o próximo teste é a primeira que falta. */
export const METAS_DA_FOLHA = [
  'squashed-sheet',
  'right-frame-size',
  'wrong-size-cuts',
  'animate-plays',
  'box-stays',
] as const
type MetaDaFolha = (typeof METAS_DA_FOLHA)[number]

const CURTO: Record<MetaDaFolha, string> = {
  'squashed-sheet': 'simples',
  'right-frame-size': 'certo',
  'wrong-size-cuts': 'errado',
  'animate-plays': 'anima',
  'box-stays': 'caixa',
}

/** O que a criança acabou de ver, dito DEPOIS do teste. */
const EXPLICA: Record<MetaDaFolha, string> = {
  'squashed-sheet':
    'Como imagem simples, a nave mostrou a imagem inteira: as duas naves juntas, espremidas no lugar de uma.',
  'right-frame-size':
    'Com o Quadro 32, a folha virou dois quadros, e cada quadro guardou uma nave inteira.',
  'wrong-size-cuts':
    'Com o tamanho errado, os cortes não bateram com o desenho, e a nave do jogo não apareceu inteira e sozinha.',
  'animate-plays':
    'Com a folha certa animada, a nave trocou de um quadro para o outro, e o fogo pulsou.',
  'box-stays': 'A caixa de colisão ficou do mesmo tamanho nos dois desenhos: 75% da nave no jogo.',
}

/** O convite ao próximo teste: a pergunta e o que olhar, sem o resultado. */
const CONVIDA: Record<MetaDaFolha, string> = {
  'squashed-sheet':
    'E se a imagem nova entrar do jeito mais simples? Clique em Imagem simples e olhe a nave no jogo.',
  'right-frame-size': 'E como folha de quadros? Clique em Quadro 32 e olhe os quadros da folha.',
  'wrong-size-cuts':
    'E com outro tamanho de quadro? Clique em Quadro 16 ou em Quadro 64 e olhe os quadros da folha.',
  'animate-plays': 'E se a folha for animada? Clique em Quadro 32 e em Animar, e olhe a nave.',
  'box-stays':
    'E a caixa de colisão? Clique em Mostrar caixa e troque o desenho com Imagem simples ou Quadro 32. Olhe a caixa.',
}

/** Explicação + convite: o que foi visto e o que testar depois (a primeira meta que falta). */
const DEPOIS_DO_TESTE = Object.fromEntries(
  METAS_DA_FOLHA.flatMap((visto) =>
    METAS_DA_FOLHA.filter((proximo) => proximo !== visto).map((proximo) => [
      `jeito-folha-quadros-${CURTO[visto]}-then-${CURTO[proximo]}`,
      `${EXPLICA[visto]} ${CONVIDA[proximo]}`,
    ]),
  ),
)

const PEDIDOS = Object.fromEntries(
  METAS_DA_FOLHA.map((meta) => [`jeito-folha-quadros-ask-${CURTO[meta]}`, CONVIDA[meta]]),
)

export const JEITO_FOLHA_QUADROS_SPEECH: Readonly<Record<string, string>> = {
  'jeito-folha-quadros-start':
    'A nave do jogo ainda usa a imagem de antes. A imagem minha-nave tem duas naves lado a lado. O que você acha que aparece se a imagem nova entrar como imagem simples? Clique em Imagem simples e olhe a nave no jogo.',
  ...PEDIDOS,
  ...DEPOIS_DO_TESTE,
  'jeito-folha-quadros-complete':
    'Você testou tudo. A imagem com duas naves, como imagem simples, fica espremida. Como folha de quadros de 32 por 32, cada quadro guarda uma nave inteira, e animar faz o fogo pulsar. Com o tamanho errado, os cortes saem errados. E a caixa de colisão fica com 75% da nave, com qualquer desenho. Pode continuar testando quando quiser.',
}

type Folha = Pick<
  SceneJeitoFolhaQuadros,
  'imagem' | 'quadro' | 'animando' | 'caixa' | 'caixaVista' | 'last'
>

/**
 * Os testes que o ÚLTIMO gesto pode ter mostrado, com a mesma régua das metas no motor: a imagem
 * simples, o corte certo ou errado, a folha certa animada e a caixa em dois desenhos.
 */
export function testesDaFolhaAgora(f: Folha): MetaDaFolha[] {
  const testes: MetaDaFolha[] = []
  if (f.last === 'simples') testes.push('squashed-sheet')
  if (f.last === 'folha')
    testes.push(f.quadro === JEITO_FOLHA_QUADRO_CERTO ? 'right-frame-size' : 'wrong-size-cuts')
  const animaACerta = f.animando && f.imagem === 'folha' && f.quadro === JEITO_FOLHA_QUADRO_CERTO
  if (animaACerta && (f.last === 'animar' || f.last === 'folha')) testes.push('animate-plays')
  const trocouComCaixa = f.last === 'simples' || f.last === 'folha' || f.last === 'mostrar-caixa'
  if (
    f.caixa &&
    trocouComCaixa &&
    f.caixaVista.length >= 2 &&
    f.caixaVista.includes(jeitoFolhaDesenho(f))
  )
    testes.push('box-stays')
  return testes
}

/**
 * Qual fala vale agora. Logo depois de um teste, a fala explica o que a criança VIU e convida ao
 * primeiro teste que falta. Um gesto pode mostrar mais de um teste (o Quadro 32 com a animação e a
 * caixa ligadas): vale o descoberto por ÚLTIMO, que é o que acabou de cair. Fora disso, a fala pede o
 * próximo teste (a tela destaca o botão que falta).
 */
export function jeitoFolhaQuadrosGuidance(
  state: Pick<SceneState, 'jeitoFolhaQuadros' | 'evidence'>,
  feita: (meta: string) => boolean,
  viu: (meta: string) => boolean = feita,
): string {
  const f = state.jeitoFolhaQuadros
  const falta = METAS_DA_FOLHA.find((meta) => !feita(meta))
  if (!falta) return 'jeito-folha-quadros-complete'
  const ordem = state.evidence.discoveries
  const agora = testesDaFolhaAgora(f)
    .filter(viu)
    .sort((a, b) => ordem.indexOf(b) - ordem.indexOf(a))[0]
  if (agora && agora !== falta) return `jeito-folha-quadros-${CURTO[agora]}-then-${CURTO[falta]}`
  if (falta === 'squashed-sheet' && f.imagem === 'antiga' && !METAS_DA_FOLHA.some(viu))
    return 'jeito-folha-quadros-start'
  return `jeito-folha-quadros-ask-${CURTO[falta]}`
}

export const GUIA_JEITO_FOLHA_QUADROS: GuiaLivre = {
  speech: JEITO_FOLHA_QUADROS_SPEECH,
  guidance: (state, has, activity) =>
    jeitoFolhaQuadrosGuidance(state, metaFeita(activity, [...METAS_DA_FOLHA], has), has),
}
