/**
 * A arte de referência de "O Jogo do Meu Jeito": a nave e a pedra que um aluno poderia desenhar
 * nas Aulas 3 e 5, no formato EXATO em que a vaga de arte as põe nos materiais do jogo
 * (`applyLessonArt` em `packages/member-shell/src/lib/lesson-art-slots.ts`: id `lesson-art-<vaga>`,
 * nome da vaga, `source: 'lesson-art'` e o `sprite` que o Pinta exporta com a folha).
 *
 * Os desenhos são os exemplos que o curso antigo mostrava, com o nome e a origem das vagas novas.
 * Cada um leva a caixa de colisão que o Pinta mede no desenho (`pixelSpriteHitbox`/
 * `vectorSpriteHitbox`: a união do que tem tinta em todos os quadros, em fração do quadro, três
 * casas). Ela é MENOR que o quadro de propósito: o jogo usa a
 * caixa medida quando ninguém escolheu outra, e os testes provam que a caixa de 75% da nave e a de
 * 100% da pedra (o bloco "usar área de colisão", que marca a escolha da criança) vencem a medida.
 *
 * Os gabaritos carregam esta arte; os projetos iniciais das Aulas 6 a 8 não (quem a traz é a vaga).
 */
import type { ProjectAsset } from '../../../packages/studio/src/core/project'

/** As vagas de arte do curso: o nome do desenho vira o nome da imagem nos materiais do jogo. */
export const VAGA_NAVE = 'minha-nave'
export const VAGA_PEDRA = 'minha-pedra'

/**
 * O quadro de cada desenho no Pinta e a animação nomeada do desenho inicial (8 quadros por
 * segundo). A pedra NÃO gira: o que mexe nos dois quadros são as crateras e as chamas, por isso a
 * animação dela se chama `chamas` (o conteúdo, o caderno e os testes leem estas constantes).
 */
export const QUADRO_NAVE = 32
export const QUADRO_PEDRA = 64
export const ANIMACAO_NAVE = 'voando'
export const ANIMACAO_PEDRA = 'chamas'
export const QUADROS_POR_SEGUNDO = 8

/** A nave em pixel art (quadro 32 × 32): o quadro 1 tem a chama do motor mais comprida. */
export function quadroDaNave(quadro: 0 | 1): string {
  return `<g shape-rendering="crispEdges"><path d="M14 2h4v4h3v9h5v4h3v7h-9v2h-8v-2H3v-7h3v-4h5V6h3z" fill="#242b55"/><path d="M14 6h4v3h1v15h-6V9h1z" fill="#a5dbff"/><path d="M7 17h4v7H5v-4h2z" fill="#508cda"/><path d="M21 17h4v3h2v4h-6z" fill="#4776b1"/><path d="M14 11h4v7h-4z" fill="#19b7bf"/><path d="M14 11h2v5h-2z" fill="#b9fff0"/><path d="M13 28h6v${quadro ? 4 : 2}h-6z" fill="#ff9844"/><path d="M15 28h2v${quadro ? 3 : 1}h-2z" fill="#ffe79b"/></g>`
}

/** A pedra vetorial (quadro 64 × 64): chamas atrás, que sobem no quadro 1, e crateras que mudam de lugar. */
export function quadroDaPedra(quadro: 0 | 1): string {
  return `<path d="M15 39 Q10 18 20 ${quadro ? 3 : 7} L30 16 L36 2 L43 17 L50 7 Q58 25 50 43Z" fill="#f47b36"/><path d="M22 36 Q19 25 24 15 L32 24 L37 11 L42 25 L47 19 L44 40Z" fill="#ffd262"/><path d="M9 39 Q6 28 20 27 Q30 20 42 28 Q57 30 56 44 Q54 59 39 61 Q25 66 14 57 Q6 52 9 39Z" fill="#7f7198" stroke="#403951" stroke-width="2"/><path d="M11 38 Q11 29 23 30 L32 27 Q22 31 21 40 Q16 49 15 52 Q10 48 11 38Z" fill="#b2a3bf"/><ellipse cx="${quadro ? 31 : 28}" cy="39" rx="7" ry="5" fill="#574967"/><ellipse cx="${quadro ? 42 : 40}" cy="52" rx="5" ry="4" fill="#574967"/><ellipse cx="21" cy="53" rx="3" ry="2" fill="#574967"/>`
}

/** A folha de dois quadros lado a lado, como o Pinta monta uma animação (uma linha, duas colunas). */
export function folhaSvg(desenho: 'nave' | 'pedra'): string {
  const lado = desenho === 'nave' ? QUADRO_NAVE : QUADRO_PEDRA
  const quadro = desenho === 'nave' ? quadroDaNave : quadroDaPedra
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado * 2}" height="${lado}" viewBox="0 0 ${lado * 2} ${lado}">${quadro(0)}<g transform="translate(${lado})">${quadro(1)}</g></svg>`
}

/** A folha de quem esqueceu o segundo quadro: um quadro só (o Pinta exporta uma coluna). */
function folhaDeUmQuadroSvg(desenho: 'nave' | 'pedra'): string {
  const lado = desenho === 'nave' ? QUADRO_NAVE : QUADRO_PEDRA
  const quadro = desenho === 'nave' ? quadroDaNave : quadroDaPedra
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">${quadro(0)}</svg>`
}

const dataUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

/**
 * A caixa medida da nave: tinta de x 3 a 29 e de y 2 a 32 (a chama longa do quadro 1 chega à
 * borda de baixo), no quadro de 32. A altura vai arredondada para BAIXO: o arredondamento do
 * Pinta (`fracao` em `pinta/src/export/spriteHitbox.ts`) daria y 0,063 + h 0,938 = 1,001, e o
 * Estúdio (`sanitizeSpriteHitbox`) e o jogo (`_artHitboxOf`) descartam a caixa que passa do quadro.
 */
export const CAIXA_MEDIDA_NAVE = { x: 0.094, y: 0.063, w: 0.813, h: 0.937 } as const
/**
 * A caixa medida da pedra: a rocha com o contorno vai de x 7,5 a 57 e as chamas sobem até y 2; a
 * rocha desce até y 63,8, no quadro de 64.
 */
export const CAIXA_MEDIDA_PEDRA = { x: 0.117, y: 0.031, w: 0.773, h: 0.966 } as const

/** A nave de exemplo como a vaga `minha-nave` a põe no projeto (o host faz isso na Aula 6). */
export const NAVE_EXEMPLO: ProjectAsset = {
  id: `lesson-art-${VAGA_NAVE}`,
  name: VAGA_NAVE,
  kind: 'image',
  dataUrl: dataUrl(folhaSvg('nave')),
  width: QUADRO_NAVE * 2,
  height: QUADRO_NAVE,
  source: 'lesson-art',
  sprite: {
    frameW: QUADRO_NAVE,
    frameH: QUADRO_NAVE,
    animations: [{ name: ANIMACAO_NAVE, from: 0, to: 1, fps: QUADROS_POR_SEGUNDO, loop: true }],
    hitbox: { ...CAIXA_MEDIDA_NAVE },
  },
}

/** A pedra de exemplo como a vaga `minha-pedra` a põe no projeto (Aulas 7 e 8). */
export const PEDRA_EXEMPLO: ProjectAsset = {
  id: `lesson-art-${VAGA_PEDRA}`,
  name: VAGA_PEDRA,
  kind: 'image',
  dataUrl: dataUrl(folhaSvg('pedra')),
  width: QUADRO_PEDRA * 2,
  height: QUADRO_PEDRA,
  source: 'lesson-art',
  sprite: {
    frameW: QUADRO_PEDRA,
    frameH: QUADRO_PEDRA,
    animations: [{ name: ANIMACAO_PEDRA, from: 0, to: 1, fps: QUADROS_POR_SEGUNDO, loop: true }],
    hitbox: { ...CAIXA_MEDIDA_PEDRA },
  },
}

/**
 * A arte de quem enviou o desenho com UM quadro só (a mutação do navegador: o jogo anima, mas não
 * há o segundo quadro). Mesma vaga, folha da largura de um quadro e animação do quadro 0 ao 0.
 */
export function arteDeUmQuadro(desenho: 'nave' | 'pedra'): ProjectAsset {
  const base = desenho === 'nave' ? NAVE_EXEMPLO : PEDRA_EXEMPLO
  const lado = desenho === 'nave' ? QUADRO_NAVE : QUADRO_PEDRA
  const sprite = structuredClone(base.sprite)
  if (!sprite) throw new Error(`A arte de exemplo ${base.name} perdeu o sprite`)
  return {
    ...structuredClone(base),
    dataUrl: dataUrl(folhaDeUmQuadroSvg(desenho)),
    width: lado,
    height: lado,
    sprite: { ...sprite, animations: sprite.animations.map((a) => ({ ...a, from: 0, to: 0 })) },
  }
}

/** As duas artes, na ordem das vagas. Cópias: quem monta o projeto pode mexer à vontade. */
export function artesDoMeuJeito(): ProjectAsset[] {
  return [structuredClone(NAVE_EXEMPLO), structuredClone(PEDRA_EXEMPLO)]
}
