/**
 * A parte individual do parque 3D da MP-36, sem o compilador (que usa `node:crypto`): a mesma
 * fonte serve aos testes no Bun e à página do e2e no navegador.
 *
 * O jogo da criança tem cena, câmera, cenário e um laço próprios, como qualquer projeto do
 * Jogo 3D. A última linha é da FIXTURE, não do projeto: o runtime não tem acessor público da cena
 * atual, então a fábrica a entrega ao anfitrião por `window.__mpScene` (necessidade de
 * integração registrada no relatório da MP-36).
 */
export const GAME_3D_SOLO_FACTORY = `function () {
  var SZ = window.SZGame3D;
  var cena = SZ.createScene('palco');
  SZ.setCameraPosition(cena, 0, 9, 16);
  var tronco = SZ.createCylinder(cena, { radius: 0.3, height: 2, color: '#15803d' });
  SZ.setPosition(tronco, 9, 1, -9);
  var copa = SZ.createSphere(cena, { radius: 1, color: '#22c55e' });
  SZ.setPosition(copa, 9, 2.5, -9);
  var cata = SZ.createBox(cena, { size: 1, color: '#f472b6' });
  SZ.setPosition(cata, -9, 0.5, 9);
  SZ.animate(cena, function (dt) { SZ.rotateBy(cata, 'y', 90 * dt); });
  window.__mpScene = cena;
}`

/** O projeto individual como a criança o escreve: roda igual com e sem a ponte. */
export const GAME_3D_SOLO_SCRIPT = `SZGame3D.runProject(${GAME_3D_SOLO_FACTORY});`
