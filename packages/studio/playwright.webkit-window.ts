/**
 * O trace do WebKit com janela (sob o xvfb, `PLAYWRIGHT_WEBGL_WINDOW=1`) só com a linha do tempo
 * das ações, a rede e o console: sem as imagens da tela e sem as fotos do DOM.
 *
 * O teclado e o mouse do Playwright passam pelo processo da interface do WebKit (`MiniBrowser`).
 * Com as quatro telas do jogo animadas, gravar as imagens de cada quadro deixava esse processo a
 * ~100% de CPU, e as fotos do DOM de cada ação (a página com as quatro telas) somavam mais espera:
 * cada `keyboard.down` ou `keyboard.up` levava 0,6 a 1,5 s e a tecla chegava à página 0,3 a 0,8 s
 * depois do pedido (a "soltura da seta atrasada"). Medida em `docs/qa/multiplayer/MP-35-FIM-20261230.md`.
 */
export const WEBKIT_WINDOW_TRACE = {
  mode: 'retain-on-failure',
  screenshots: false,
  snapshots: false,
} as const
