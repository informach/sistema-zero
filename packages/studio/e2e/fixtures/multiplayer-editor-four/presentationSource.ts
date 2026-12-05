/** The same native author program is compiled, edited and executed in the browser. */
export const presentationSource = `
window.addEventListener('pointerdown', function (event) {
  if (event.pointerType === 'touch') document.body.dataset.toqueReal = String(event.isTrusted);
}, {capture:true});
SZGame2D.onStart(function () {
  window.heroi = SZGame2D.createSprite({w: 16, h: 16, color: '#fbbf24'});
  mp.bindPlayer(window.heroi, mp.myPlayer());
  mp.usePlayerControls(window.heroi);
  mp.followPlayer(window.heroi);
  SZGame2D.gameLoop(function () {
    SZGame2D.clear();
    SZGame2D.drawSprite(window.ctx, window.heroi);
  }, 'personagem');
}, 'personagem');
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
function fatosDoAutor() {
  return { slot: mp.myPlayer(), players: mp.playerCount(), x: window.heroi.x, y: window.heroi.y,
    cameraX: SZGame2D.cameraX(), cameraY: SZGame2D.cameraY(), canvas: ctx.canvas.isConnected,
    width: SZGame2D.stageWidth(), height: SZGame2D.stageHeight() };
}
`
