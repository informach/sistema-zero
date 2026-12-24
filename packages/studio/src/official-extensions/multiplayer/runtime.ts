/**
 * Runtime provisório do complemento Multiplayer na prévia, no player e no export.
 *
 * Ele NÃO é o SDK nem um simulador (MP-21/22 e MP-32): só cumpre o contrato de ciclo de vida
 * (`SZMultiplayer.attachRun`, MP-02) e FECHA. Qualquer chamada de `mp.*` encerra a execução
 * com um aviso em português para a criança, sem fingir uma partida, sem rede e sem alterar o
 * projeto. O código do aluno continua guardado como está.
 *
 * `mp` é definido sem escrita nem reconfiguração: o código do aluno não o substitui.
 */
export const multiplayerRuntimeSource = `(function () {
  'use strict';
  var MESSAGE = 'O jogo online ainda não está pronto. Seus blocos e o seu código continuam guardados.';
  var warned = false;
  function warnOnce() {
    if (warned) return;
    warned = true;
    try { console.warn(MESSAGE); } catch (error) {}
  }
  function unavailable() {
    warnOnce();
    var error = new Error(MESSAGE);
    error.name = 'MultiplayerUnavailable';
    throw error;
  }
  var rules = new Proxy(Object.freeze({}), {
    get: function () { return unavailable; },
    set: function () { return false; },
    defineProperty: function () { return false; },
    deleteProperty: function () { return false; },
  });
  var api = new Proxy(Object.freeze({}), {
    get: function (_target, key) { return key === 'rules' ? rules : unavailable; },
    set: function () { return false; },
    defineProperty: function () { return false; },
    deleteProperty: function () { return false; },
  });
  var companion = Object.freeze({
    /** @param {unknown} context */
    attachRun: function (context) {
      warnOnce();
      return context;
    },
  });
  Object.defineProperty(window, 'SZMultiplayer', { value: companion, writable: false, configurable: false });
  Object.defineProperty(window, 'mp', { value: api, writable: false, configurable: false });
})();
`

export function multiplayerRuntime(): string {
  return multiplayerRuntimeSource
}
