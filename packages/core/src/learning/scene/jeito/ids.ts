/**
 * ⭐ As cenas de experiência de O Jogo do Meu Jeito reescrito (29/11/2026): uma por aula, todas com
 * o prefixo `jeito-`, o cenário da Nave e o elenco nave + asteroide.
 *
 * ⚠️ Módulo FOLHA (não importa nada): o `actions.ts` espalha esta lista no `SCENE_IDS`, e qualquer
 * importação daqui fecharia um ciclo com ele.
 *
 * Cena nova: o id aqui (só no fim), o arquivo dela em `jeito/` e uma linha em cada registro do
 * `jeito/index.ts`. A receita inteira está no `jeito/index.ts`.
 */
export const JEITO_SCENE_IDS = [
  // Aula 6, "A sua nave no jogo": imagem simples ou folha de quadros, o tamanho do quadro, a
  // animação e a caixa de colisão que fica em 75%.
  'jeito-folha-quadros',
  // Aula 1, "Um jogo do seu jeito": a aparência (nave, cenário, título) e a regra (a meta).
  'jeito-aparencia-regra',
  // Aula 8, "Teste e compartilhe": a cópia do Mural, a mudança que não chega e a partida inteira.
  'jeito-versao-publicada',
  // Aula 2, "A sua nave em pixel art": o Espelho lado a lado, o Balde de tinta numa forma fechada e
  // numa com buraco, e a nave de 32 × 32 no tamanho do jogo.
  'jeito-pixel-grade',
  // Aula 3, "O motor que pulsa": os dois quadros da animação (iguais, só o fogo, a nave inteira) e a
  // velocidade da Prévia.
  'jeito-quadros',
  // Aula 7, "As suas pedras nascem animadas": o relógio de nascer, a velocidade da animação, a
  // animação de cada pedra nova e a caixa de 100%.
  'jeito-pedras-animadas',
  // Aula 4, "Um asteroide com formas": a pedra de vetor, com pontos, curvas, o caminho aberto, o
  // preenchimento e o contorno e a pedra ampliada.
  'jeito-vetor-formas',
  // Aula 5, "Chamas atrás, crateras que mudam": a lista Camadas (o alto na frente, a chama no fundo)
  // e o quadro 2 que muda só os detalhes ou a pedra inteira.
  'jeito-camadas',
  // ⭐ Acrescente a próxima cena `jeito-*` AQUI, no fim da lista.
] as const
export type JeitoSceneId = (typeof JEITO_SCENE_IDS)[number]

/** A cena é uma das de O Jogo do Meu Jeito (`jeito/`)? */
export function isJeitoSceneId(scene: string): scene is JeitoSceneId {
  return (JEITO_SCENE_IDS as readonly string[]).includes(scene)
}
