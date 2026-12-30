/**
 * O trace do WebKit com janela (sob o xvfb, `PLAYWRIGHT_WEBGL_WINDOW=1`) sem as imagens da tela.
 *
 * Gravar as imagens de cada quadro ocupa a linha principal do processo da interface do WebKit
 * (`MiniBrowser`, a ~100% de CPU com as telas do jogo animadas), e o teclado e o mouse do
 * Playwright passam por esse processo: com as quatro telas Python abertas, cada `keyboard.down` ou
 * `keyboard.up` levava 0,6 a 1,2 s e a tecla chegava à página 0,3 a 0,8 s depois do pedido (a
 * "soltura da seta atrasada"). Sem as imagens, 10 a 120 ms. As fotos do DOM, a rede e o console do
 * trace continuam (`docs/qa/multiplayer/MP-35-FIM-20261230.md`).
 */
export const WEBKIT_WINDOW_TRACE = {
  mode: 'retain-on-failure',
  screenshots: false,
} as const
