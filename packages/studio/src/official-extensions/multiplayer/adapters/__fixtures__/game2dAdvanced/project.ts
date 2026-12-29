/**
 * A parte individual do projeto de plataforma da MP-35, sem o compilador (que usa `node:crypto`):
 * a mesma fonte serve aos testes no Bun e à página do e2e no navegador.
 */
/**
 * A fábrica da parte individual do projeto: um cenário próprio desenhado pelo jogo (não é do
 * Multiplayer), num palco de 480×270 (a fase tem 30 tiles de 16 px). No Estúdio o anfitrião a
 * entrega a `runProject` (`GAME_2D_ADVANCED_LIFECYCLE`).
 */
export const ADVANCED_SOLO_FACTORY = `function () {
  SZGameKit.setup({ width: 480, height: 270, background: '#11172a' });
  var cenario = SZGameKit.createCharacter({ w: 48, h: 16, color: '#7c3aed' });
  SZGameKit.placeCharacter(cenario, 16, SZGameKit.height() - 32);
  window.cenario = cenario;
  SZGameKit.onDraw(function () { SZGameKit.drawCharacter(cenario); });
}`

/** O projeto individual como a criança o escreve: roda igual com e sem a ponte. */
export const ADVANCED_SOLO_SCRIPT = `SZGameKit.runProject(${ADVANCED_SOLO_FACTORY});
SZGameKit.start();`
