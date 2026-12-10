/**
 * O mundo da criança no Mundo 3D (MP-38): o mesmo código em todas as telas, como o projeto
 * publicado. É ele que o motor fotografa para o mapa da partida (`exportCollisionMap`).
 *
 * - chão de floresta com morros, achatado no meio (a arena);
 * - uma árvore e uma pedra do próprio mundo em lugares conhecidos (os obstáculos que o kernel
 *   recebe como caixas) e um bosque espalhado fora da arena;
 * - a pessoa da criança com o modelo do Molda "heroi" (o avatar das réplicas usa esse visual; o
 *   .glb passa pelo portão de cada tela para chegar em tempos diferentes);
 * - um texto no canto e um "A cada quadro" da criança (o jogo individual continua o dela).
 */

/** Onde ficam os obstáculos conhecidos do mundo (o kernel os recebe como caixas). */
export const WORLD_3D_LANDMARKS = Object.freeze({
  tree: [-4, 6] as const,
  stone: [7, -7] as const,
  arenaRadius: 18,
  worldSize: 120,
})

/** O código do mundo, como a criança escreveu (sem o envelope gerado). */
export const WORLD_3D_SOLO_SOURCE = `SZWorld3D.setup({ style: "floresta", world: ${WORLD_3D_LANDMARKS.worldSize} });
SZWorld3D.terrain(3, 6);
SZWorld3D.flatten(0, 0, ${WORLD_3D_LANDMARKS.arenaRadius});
SZWorld3D.clearArea(0, 0, 26);
SZWorld3D.scatter(30, "arvores");
SZWorld3D.placeThing("arvores", ${WORLD_3D_LANDMARKS.tree[0]}, ${WORLD_3D_LANDMARKS.tree[1]});
SZWorld3D.placeThing("pedras", ${WORLD_3D_LANDMARKS.stone[0]}, ${WORLD_3D_LANDMARKS.stone[1]});
SZWorld3D.person("#f97316", "bone");
SZWorld3D.personModel("heroi", 1.8);
SZWorld3D.hudText("top-left", "Floresta da família");
SZWorld3D.onUpdate(function () {
  window.__szSoloFrames = (window.__szSoloFrames || 0) + 1;
});`

/** O código gerado: a execução gerenciada abre a partida e o motor começa depois. */
export function world3dGeneratedScript(source = WORLD_3D_SOLO_SOURCE): string {
  return `SZWorld3D.runProject(function __szProjectRun() {
  const __szProjectRunContext = window.__SZProjectLifecycle.begin(() => SZWorld3D.restart());
${source}
});
SZWorld3D.start();`
}
