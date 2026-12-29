/**
 * A parte individual da arena 3D da MP-37, sem o compilador (que usa `node:crypto`): a mesma fonte
 * serve aos testes no Bun e à página do e2e no navegador.
 *
 * É um projeto do Jogo 3D Avançado como a criança o escreve: moldes (o herói com um modelo .glb e
 * a animação amarrada ao estado "atingido", a bala, a moeda com modelo, o carrinho), um gancho de
 * estado que muda o JOGO (soma 100 pontos) e um jogo local (uma estrela que gira e cai). Quem
 * hospeda o jogo usa os moldes para desenhar as réplicas; o gancho e a estrela são da criança.
 */
export const GAME_3D_ADVANCED_SOLO_FACTORY = `function () {
  var k = window.SZGameKit3D;
  k.setup({ width: 480, height: 270, world: 30, sky: '#bae6fd', ground: '#86efac' });
  k.defineMold('heroi', { health: 3, speed: 4 }, function () {
    k.part({ shape: 'modelo', model: 'heroi', color: '#f97316', w: 0.8, h: 1.4, d: 0.8, x: 0, y: 0.7, z: 0 });
    k.part({ shape: 'sphere', color: '#fde68a', w: 0.5, h: 0.5, d: 0.5, x: 0, y: 1.6, z: 0 });
  });
  k.setStateAnim('heroi', 'atingido', 'Acenar', false);
  k.onEnterEntityState('heroi', 'atingido', function () { k.addScore(100); });
  k.defineMold('bala', { health: 1, speed: 0 }, function () {
    k.part({ shape: 'sphere', color: '#fb7185', w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 });
  });
  k.defineMold('moeda', { health: 1, speed: 0 }, function () {
    k.part({ shape: 'modelo', model: 'moeda', color: '#e879f9', w: 0.8, h: 0.8, d: 0.8, x: 0, y: 0.4, z: 0 });
  });
  k.defineMold('carrinho', { health: 1, speed: 0 }, function () {
    k.part({ shape: 'box', color: '#a78bfa', w: 1.8, h: 0.4, d: 1.2, x: 0, y: 0.2, z: 0 });
    k.part({ shape: 'box', color: '#c4b5fd', w: 0.8, h: 0.3, d: 1, x: -0.3, y: 0.55, z: 0 });
  });
  k.defineMold('estrela', { health: 1, speed: 0 }, function () {
    k.part({ shape: 'cone', color: '#fde047', w: 0.6, h: 0.9, d: 0.6, x: 0, y: 0.45, z: 0 });
  });
  k.setPhysics('estrela', 'bola');
  k.onEnterState('jogando', function () {
    var estrela = k.spawn('estrela', -9, 6, -9);
    k.setEntityValue(estrela, 'giro', 0);
  });
  k.onUpdate(function (dt) {
    k.forEachAlive('estrela', function (e) {
      var giro = (k.entityValue(e, 'giro') || 0) + 90 * dt;
      k.setEntityValue(e, 'giro', giro);
      k.setYaw(e, giro);
    });
  });
}`

/** O projeto individual como sai do gerador: a receita e o começo do jogo. */
export const GAME_3D_ADVANCED_SOLO_SCRIPT = `SZGameKit3D.runProject(${GAME_3D_ADVANCED_SOLO_FACTORY});
SZGameKit3D.start();`
