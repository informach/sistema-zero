/**
 * A MONTAGEM da foto do mundo do Mundo 3D (Etapa 3.4; servidor online em 23/12/2026): o script
 * confiável que vai depois do motor e antes do código da criança, e o `mp` local sem partida do
 * script.js da criança. É a mesma no laboratório do editor (`editorHost/labWorldCapture.ts`, o
 * quadro escondido) e no servidor (`server/world3dCaptureDocument.ts`, o documento que o
 * studio-runtime roda no Chromium sem internet, `runtime/world3d-map.mjs`).
 *
 * - O script prende `exportCollisionMap` do motor antes do código da criança (as funções de quem
 *   hospeda não podem ser trocadas) e abre um canal próprio com a página de cima: a primeira
 *   mensagem do quadro entrega a porta, e só ela vale (o código da criança roda depois e não
 *   alcança o canal).
 * - O código da criança roda para montar o mundo, mas sem partida: na prévia individual todo
 *   `mp.*` encerra a execução, e o mundo nunca ficaria pronto. Por isso o script.js da criança
 *   enxerga um `mp` local (`worldCaptureTransform`) que aceita as chamadas e não faz nada. O `mp` de
 *   verdade não pode ser trocado, então o nome é sombreado: num módulo, por uma constante no topo;
 *   num script clássico, por um escopo `with` que só responde `mp`.
 * - Sem WebGL o mundo não abre: o script avisa na hora, em vez de esperar o prazo.
 * - A foto leva também a MEDIDA do lote D (`world-3d/multiplayerField.ts`): a grade em que o
 *   personagem anda (pelo `groundHeight` do motor), as fogueiras e as pontes, embrulhadas aqui
 *   antes do código da criança. O motor individual não muda.
 */

import { WORLD_3D_MEASURE_SOURCE } from '../world-3d/multiplayerField'

export const LAB_WORLD_CAPTURE_MESSAGE = 'sz-multiplayer-lab-world-photo'
/** O `mp` do quadro da foto: definido pelo script confiável, lido pelo código sombreado. */
const CAPTURE_MP = '__szLabWorldMp'
/** O escopo do `with` dos scripts clássicos: só o nome `mp` existe nele. */
const CAPTURE_SCOPE = '__szLabWorldScope'
/** A mesma regra da prévia (`preview/bootstrap.ts`): com `import`/`export`, o script é módulo. */
const MODULE_SCRIPT = /^\s*(?:import|export)\b/m

/** O script.js da criança no quadro da foto, com o `mp` local sem partida. */
export function worldCaptureTransform(source: string): string {
  // Num módulo, a constante do topo sombreia o global e as importações continuam no topo.
  if (MODULE_SCRIPT.test(source)) return `const mp = window.${CAPTURE_MP};\n${source}`
  return `with (window.${CAPTURE_SCOPE}) {\n${source}\n}`
}

/** O script confiável do quadro da foto (vai depois do motor e antes do código da criança). */
export function worldCaptureScript(token: string): string {
  return `(function () {
  var token = ${JSON.stringify(token)};
  var parentWindow = window.parent;
  var post = parentWindow.postMessage.bind(parentWindow);
  var channel = new MessageChannel();
  var port = channel.port1;
  var send = port.postMessage.bind(port);
  post({ type: ${JSON.stringify(LAB_WORLD_CAPTURE_MESSAGE)}, token: token }, '*', [channel.port2]);
  // Sem partida: toda chamada é aceita e não faz nada; o jogador desta foto é o 1.
  var quiet = function () { return undefined; };
  var rules = new Proxy({}, { get: function () { return quiet; } });
  var silent = new Proxy({}, {
    get: function (_target, key) {
      if (key === 'rules') return rules;
      if (key === 'myPlayer') return function () { return 1; };
      return quiet;
    }
  });
  Object.defineProperty(window, ${JSON.stringify(CAPTURE_MP)}, { value: silent, writable: false, configurable: false });
  var scope = new Proxy({}, {
    has: function (_target, key) { return key === 'mp'; },
    get: function (_target, key) { return key === 'mp' ? silent : undefined; }
  });
  Object.defineProperty(window, ${JSON.stringify(CAPTURE_SCOPE)}, { value: scope, writable: false, configurable: false });
  var probe = document.createElement('canvas');
  var gl = null;
  try { gl = probe.getContext('webgl2') || probe.getContext('webgl'); } catch (error) { gl = null; }
  if (!gl) { send({ ok: false, code: 'webgl' }); return; }
  try {
    var lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
  } catch (error) {}
  var api = window.SZWorld3D;
  var own = Object.getOwnPropertyDescriptor;
  var exportDescriptor = api ? own(api, 'exportCollisionMap') : undefined;
  if (!exportDescriptor || typeof exportDescriptor.value !== 'function') { send({ ok: false, code: 'engine' }); return; }
  var photograph = exportDescriptor.value.bind(api);
  var measure = (${WORLD_3D_MEASURE_SOURCE})(api);
  var every = window.setInterval.bind(window);
  var stopEvery = window.clearInterval.bind(window);
  var stringify = JSON.stringify;
  var parse = JSON.parse;
  var timer = every(function () {
    var result;
    try { result = photograph(); } catch (error) { stopEvery(timer); send({ ok: false, code: 'engine' }); return; }
    if (!result || result.ok !== true) return;
    stopEvery(timer);
    var measured;
    try { measured = measure.finish(result.map); } catch (error) { send({ ok: false, code: 'engine' }); return; }
    send({ ok: true, map: parse(stringify(measured)) });
  }, 100);
})();`
}
