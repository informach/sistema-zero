import {
  exportLauncherSource,
  type OfficialPlayTarget,
} from '@sistemazero/multiplayer-client/export-launcher'

/**
 * O runtime do Multiplayer nas CÓPIAS exportadas (MP-50): "Baixar para publicar", "Baixar o código"
 * e o pacote do Pro. Ele substitui, só na cópia, o runtime da plataforma (`runtime.ts`) e cumpre o
 * mesmo contrato (`SZMultiplayer.attachRun` e um `mp` que o código do aluno não troca).
 *
 * Fora da plataforma a partida online não abre: qualquer `mp.*` encerra com um aviso, sem fingir
 * partida, sem rede e sem mudar o projeto. A página mostra, fora do código editável do jogo, o
 * aviso da dependência online, o botão que abre o player oficial da publicação (o lançador da
 * `export-launcher`) e o caminho do teste local, que é o laboratório do Estúdio.
 *
 * Nada de rede: o texto não chama `fetch`, `WebSocket`, `XMLHttpRequest`, `EventSource` nem
 * `sendBeacon`, não escuta `message` e não guarda bilhete, sala ou convite.
 */

/** As frases da cópia. Vão no arquivo exportado, em português, como o runtime da plataforma. */
export const MULTIPLAYER_EXPORT_TEXT = Object.freeze({
  title: 'Jogo para jogar junto',
  online:
    'Esta cópia do jogo abre sem a partida online. Para jogar junto com outras pessoas, abra o jogo no Sistema Zero.',
  unpublished:
    'Esta cópia do jogo abre sem a partida online. Para jogar junto, publique o jogo no Mural do Sistema Zero e jogue por lá.',
  open: 'Abrir no Sistema Zero',
  blocked: 'O navegador não abriu a janela. Abra este endereço:',
  local:
    'Para testar com quatro telas no mesmo computador, use o laboratório do Multiplayer no Estúdio.',
  close: 'Fechar aviso',
  error:
    'Esta cópia do jogo não abre a partida online. Seus blocos e o seu código continuam guardados.',
})

/** O texto do runtime da cópia, com o player oficial gravado (ou nenhum). */
export function multiplayerExportRuntime(target: OfficialPlayTarget | null): string {
  const gravado = target ? { origin: target.origin, playId: target.playId, url: target.url } : null
  return `(function (window) {
  'use strict';
  var TARGET = ${JSON.stringify(gravado)};
  var TEXT = ${JSON.stringify(MULTIPLAYER_EXPORT_TEXT)};
  ${exportLauncherSource().replaceAll('\n', '\n  ')}
  var document = window.document;
  var notice = null;
  function element(tag, text) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function paint(node, rules) {
    for (var key in rules) if (Object.prototype.hasOwnProperty.call(rules, key)) node.style[key] = rules[key];
  }
  function button(text) {
    var node = element('button', text);
    node.type = 'button';
    paint(node, { minHeight: '44px', padding: '8px 16px', marginTop: '8px', marginRight: '8px', border: '0', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer' });
    return node;
  }
  function build() {
    if (notice) { notice.hidden = false; return; }
    if (!document.body) return;
    var box = element('aside');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', TEXT.title);
    box.setAttribute('data-sz-multiplayer-copia', '');
    paint(box, { position: 'fixed', left: '16px', right: '16px', bottom: '16px', zIndex: '2147483647', maxWidth: '560px', margin: '0 auto', padding: '16px', borderRadius: '16px', background: '#1e1b4b', color: '#ffffff', fontFamily: 'system-ui, sans-serif', fontSize: '16px', lineHeight: '1.4', boxShadow: '0 8px 24px rgba(0,0,0,.35)' });
    box.appendChild(element('strong', TEXT.title));
    box.appendChild(element('p', TARGET ? TEXT.online : TEXT.unpublished));
    if (TARGET) {
      var open = button(TEXT.open);
      paint(open, { background: '#facc15', color: '#1e1b4b' });
      var blocked = element('p', TEXT.blocked);
      blocked.hidden = true;
      var link = element('a', TARGET.url);
      link.href = TARGET.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      paint(link, { color: '#facc15', wordBreak: 'break-all' });
      blocked.appendChild(document.createTextNode(' '));
      blocked.appendChild(link);
      open.addEventListener('click', function () {
        blocked.hidden = openAuthorizedSession(TARGET, window) !== 'popup-blocked';
      });
      box.appendChild(open);
      box.appendChild(blocked);
    }
    box.appendChild(element('p', TEXT.local));
    var close = button(TEXT.close);
    paint(close, { background: '#ffffff', color: '#1e1b4b' });
    close.addEventListener('click', function () { box.hidden = true; });
    box.appendChild(close);
    document.body.appendChild(box);
    notice = box;
  }
  function show() {
    if (document.body) build();
    else document.addEventListener('DOMContentLoaded', build, { once: true });
  }
  function unavailable() {
    show();
    var error = new Error(TEXT.error);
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
    attachRun: function (context) {
      show();
      return context;
    },
  });
  Object.defineProperty(window, 'SZMultiplayer', { value: companion, writable: false, configurable: false });
  Object.defineProperty(window, 'mp', { value: api, writable: false, configurable: false });
  show();
})(window);
`
}
