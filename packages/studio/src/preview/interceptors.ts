/**
 * Constrói o script que roda DENTRO do iframe sandboxed.
 *
 * Intercepta console.* / window.onerror / unhandledrejection e envia ao parent
 * via postMessage. Não usa nenhuma referência externa (precisa ser auto-contido,
 * pois é inserido como string no <script>).
 *
 * `targetOrigin` restringe o destino do postMessage à origem da app (defesa em
 * profundidade — o receptor já valida `event.source` e `data.source`). Quando
 * não informado, usa `'*'` (ex.: ambientes onde a origem não é conhecida).
 */
import { compactOfficialRuntimeSource } from '../official-extensions/runtimeSource'
import { PREVIEW_CONSOLE_MESSAGE_BUDGET, PREVIEW_CONSOLE_WINDOW_MS } from './limits'
import {
  PREVIEW_MAX_ERROR_CHARS,
  PREVIEW_MAX_LOG_PART_CHARS,
  PREVIEW_MAX_LOG_PARTS,
  PREVIEW_MESSAGE_SOURCE,
} from './types'

export function buildInterceptorScript(targetOrigin = '*'): string {
  return compactOfficialRuntimeSource(
    `(function () {
  var SRC = ${JSON.stringify(PREVIEW_MESSAGE_SOURCE)};
  var TARGET_ORIGIN = ${JSON.stringify(targetOrigin)};
  var MAX_LOG_PARTS = ${PREVIEW_MAX_LOG_PARTS};
  var MAX_LOG_PART_CHARS = ${PREVIEW_MAX_LOG_PART_CHARS};
  var MAX_ERROR_CHARS = ${PREVIEW_MAX_ERROR_CHARS};
  function truncateText(text) {
    if (typeof text !== 'string') return text;
    if (text.length <= MAX_LOG_PART_CHARS) return text;
    return text.slice(0, MAX_LOG_PART_CHARS) + '... [truncado]';
  }
  function truncateErrorText(text) {
    if (typeof text !== 'string') return text;
    if (text.length <= MAX_ERROR_CHARS) return text;
    return text.slice(0, MAX_ERROR_CHARS) + '... [truncado]';
  }
  function describeNode(node) {
    // Elemento: mostra a tag de abertura (como o navegador), ex.: <canvas id="tela" width="400">.
    if (node.nodeType === 1) {
      var html = typeof node.outerHTML === 'string' ? node.outerHTML : '';
      var m = html.match(/^<[^>]*>/);
      if (m) return m[0];
      return '<' + (node.tagName ? node.tagName.toLowerCase() : 'elemento') + '>';
    }
    // Nó de texto.
    if (node.nodeType === 3) return '"' + (node.textContent || '') + '"';
    if (node === document) return '[document]';
    return '[' + (node.nodeName || 'nó') + ']';
  }
  function isDomNode(v) {
    return typeof Node !== 'undefined' && v instanceof Node;
  }
  function safeStringify(v) {
    try {
      if (v === undefined) return 'undefined';
      if (v === null) return 'null';
      if (typeof v === 'function') return '[function ' + (v.name || 'anônima') + ']';
      if (typeof v === 'string') return truncateText(v);
      if (typeof v === 'number' || typeof v === 'boolean') return String(v);
      // Nós do DOM (ex.: a variável que guarda um <canvas>): JSON.stringify daria
      // "{}" porque não têm propriedades próprias enumeráveis. Mostra a tag.
      if (isDomNode(v)) return truncateText(describeNode(v));
      var seen = new WeakSet();
      var json = JSON.stringify(v, function (k, val) {
        if (isDomNode(val)) return describeNode(val);
        if (typeof val === 'object' && val !== null) {
          if (seen.has(val)) return '[circular]';
          seen.add(val);
        }
        if (typeof val === 'function') return '[function]';
        return val;
      });
      // Objeto sem propriedades próprias enumeráveis (host object, window, etc.):
      // JSON.stringify devolve "{}". Mostra o nome do construtor para dar pista.
      if (
        (json === '{}' || json === undefined) &&
        v &&
        v.constructor &&
        v.constructor.name &&
        v.constructor.name !== 'Object'
      ) {
        return '[' + v.constructor.name + ']';
      }
      return truncateText(json);
    } catch (e) {
      try {
        if (v && v.constructor && v.constructor.name) return '[' + v.constructor.name + ']';
      } catch (e2) {}
      return '[unserializável]';
    }
  }
  function send(kind, args, error) {
    try {
      var rawArgs = Array.prototype.slice.call(args || [], 0, MAX_LOG_PARTS);
      var parts = rawArgs.map(safeStringify);
      if (args && args.length > MAX_LOG_PARTS) {
        parts.push('... [' + (args.length - MAX_LOG_PARTS) + ' itens truncados]');
      }
      parent.postMessage({
        source: SRC,
        kind: kind,
        parts: parts,
        error: error,
        timestamp: Date.now()
      }, TARGET_ORIGIN);
    } catch (e) {
      // se postMessage falhar, não há para onde reclamar
    }
  }
  // Sinal de vida sem payload — o watchdog do PreviewIframe (Camada B) detecta
  // travamento síncrono pela AUSÊNCIA de heartbeats (o setInterval não dispara
  // enquanto o thread está preso). setInterval é capturado pristino aqui (o
  // interceptor é o primeiro script do <head>).
  function sendBare(kind) {
    try {
      parent.postMessage({ source: SRC, kind: kind, parts: [], timestamp: Date.now() }, TARGET_ORIGIN);
    } catch (e) {}
  }
  // Erro lançado pela guarda de loop (loopGuard) carrega a marca __szLoopGuard.
  function isLoopGuard(err) {
    return !!(err && typeof err === 'object' && err.__szLoopGuard);
  }
  // O erro veio do script.js do ALUNO? A cauda da data URL é semeada pelo
  // buildPreviewDoc (window.__SZ_USER_JS_TAIL) logo antes do script do aluno —
  // runtimes de extensão/extras têm URLs diferentes e ficam de fora.
  function isUserSrc(src) {
    try {
      var tail = window.__SZ_USER_JS_TAIL;
      if (!tail || typeof src !== 'string' || src.length < tail.length) return false;
      return src.slice(-tail.length) === tail;
    } catch (e) { return false; }
  }
  // O quadro do script.js do ALUNO num stack (a cauda da data URL seguida de ":linha:coluna").
  // Sem regex de propósito: este texto mora num template literal, e as barras invertidas
  // sumiriam no caminho.
  function userFrame(err) {
    try {
      var tail = window.__SZ_USER_JS_TAIL;
      if (!tail) return null;
      var lines = String((err && err.stack) || '').split(String.fromCharCode(10));
      for (var i = 0; i < lines.length; i++) {
        var at = lines[i].indexOf(tail + ':');
        if (at < 0) continue;
        var rest = lines[i].slice(at + tail.length + 1).split(':');
        var line = parseInt(rest[0], 10);
        var col = parseInt(rest[1], 10);
        if (line > 0) return { line: line, col: col > 0 ? col : undefined };
      }
    } catch (e) {}
    return null;
  }
  // Erro APANHADO por um runtime de extensão (o Jogo 2D para o bloco que falhou e segue): vai
  // como erro de execução, com a linha do script.js do aluno quando o stack a tem, para o
  // Estúdio mostrar o "Opa, o jogo parou" e pôr o sinal no bloco (redesenho de 11/2026).
  window.__szReportCaughtError = function (err, text) {
    var frame = userFrame(err);
    var msg = err && err.message ? String(err.message) : String(err);
    send('runtimeError', [truncateText(String(text || msg))], {
      message: truncateErrorText(msg),
      stack: err && err.stack ? truncateErrorText(String(err.stack)) : undefined,
      line: frame ? frame.line : undefined,
      col: frame ? frame.col : undefined,
      userCode: !!frame
    });
  };
  var origLog = console.log;
  var origWarn = console.warn;
  var origError = console.error;
  var origInfo = console.info;
  // Admission happens before formatting, IPC and the native DevTools console.
  // Receiver-only limits cannot prevent a queue of hundreds of thousands of messages.
  var consoleClock = Date.now;
  var consoleTimeout = setTimeout;
  var consoleStart = consoleClock();
  var consoleCount = 0;
  var consoleOmitted = 0;
  var consoleNotice = 0;
  function reportOmitted() {
    consoleNotice = 0;
    var count = consoleOmitted;
    consoleOmitted = 0;
    if (!count) return;
    var text = count + ' mensagens do console omitidas neste intervalo para manter o editor responsivo.';
    send('warn', [text]);
    origWarn.call(console, text);
  }
  function admitConsole() {
    var now = consoleClock();
    if (now - consoleStart >= ${PREVIEW_CONSOLE_WINDOW_MS}) {
      consoleStart = now;
      consoleCount = 0;
    }
    if (consoleCount < ${PREVIEW_CONSOLE_MESSAGE_BUDGET - 1}) {
      consoleCount++;
      return true;
    }
    consoleOmitted++;
    if (!consoleNotice) consoleNotice = consoleTimeout(reportOmitted, Math.max(0, ${PREVIEW_CONSOLE_WINDOW_MS} - (now - consoleStart)));
    return false;
  }
  console.log = function () { if (admitConsole()) { send('log', arguments); origLog.apply(console, arguments); } };
  console.warn = function () { if (admitConsole()) { send('warn', arguments); origWarn.apply(console, arguments); } };
  console.error = function () { if (admitConsole()) { send('error', arguments); origError.apply(console, arguments); } };
  console.info = function () { if (admitConsole()) { send('info', arguments); origInfo.apply(console, arguments); } };
  // Erro de uma extensão do navegador (o script dela roda dentro do quadro do jogo) não é do
  // jogo da criança: não para o jogo nem aparece como erro dela.
  function fromBrowserExtension(src, err) {
    var re = /(?:moz|chrome|safari-web)-extension:/;
    try {
      if (src && re.test(String(src))) return true;
      if (err && err.stack && re.test(String(err.stack))) return true;
    } catch (e) {}
    return false;
  }
  window.onerror = function (msg, src, line, col, err) {
    if (fromBrowserExtension(src, err)) return true;
    if (isLoopGuard(err)) {
      var loopMsg = String((err && err.message) || msg);
      send('loopStopped', [truncateText(loopMsg)], { message: truncateErrorText(loopMsg) });
      return true;
    }
    send('runtimeError', [truncateText(String(msg))], {
      message: truncateErrorText(String(msg)),
      stack: err && err.stack ? truncateErrorText(String(err.stack)) : undefined,
      line: line,
      col: col,
      userCode: isUserSrc(src)
    });
    return false;
  };
  window.addEventListener('unhandledrejection', function (ev) {
    var reason = ev && ev.reason;
    if (fromBrowserExtension(null, reason)) return;
    if (isLoopGuard(reason)) {
      var loopMsg = String(reason.message || 'Laço interrompido pela guarda de tempo.');
      send('loopStopped', [truncateText(loopMsg)], { message: truncateErrorText(loopMsg) });
      return;
    }
    var msg = reason && reason.message ? reason.message : safeStringify(reason);
    send('unhandledRejection', [truncateText(String(msg))], {
      message: truncateErrorText(String(msg)),
      stack: reason && reason.stack ? truncateErrorText(String(reason.stack)) : undefined
    });
  });
  // Âncoras internas (href="#secao"): num iframe srcdoc sandbox, o navegador
  // tentaria ir para "about:srcdoc#secao" e RECARREGA a página em branco. Em vez
  // disso, interceptamos o clique e rolamos suavemente até o alvo.
  document.addEventListener('click', function (ev) {
    // Ler o alvo pode lançar no Firefox ("Permission denied to access property target") quando o
    // evento vem de outro compartimento, como uma extensão do navegador: esse clique é ignorado.
    var a = null;
    try {
      var t = ev.target;
      a = t && t.closest ? t.closest('a[href^="#"]') : null;
    } catch (e) { a = null; }
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) !== '#') return;
    ev.preventDefault();
    if (href === '#' || href === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    var id = href.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    var target = document.getElementById(id);
    if (!target) {
      try { target = document.querySelector('a[name="' + id.replace(/"/g, '\\\\"') + '"]'); } catch (e) {}
    }
    if (target && target.scrollIntoView) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, true);
  // Heartbeat: imediato + periódico. Enquanto um loop síncrono prende o thread,
  // este intervalo NÃO dispara — é assim que o watchdog detecta travamento.
  sendBare('heartbeat');
  try { setInterval(function () { sendBare('heartbeat'); }, 1000); } catch (e) {}
})();`,
    { trimIndent: true },
  )
}

/**
 * Script padrão (targetOrigin `'*'`). Mantido por compatibilidade; prefira
 * `buildInterceptorScript(parentOrigin)` informando a origem da app.
 */
export const PREVIEW_INTERCEPTOR_SCRIPT = buildInterceptorScript('*')
