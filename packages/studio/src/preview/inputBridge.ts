/**
 * Runtime de ENTRADA compartilhado pelo preview e pelo site exportado. Dá ao
 * programa do aluno uma forma simples de LER teclado e mouse/dedo sem montar
 * listeners na mão, usada pelos blocos do caminho "na mão" (Canvas + Programação):
 *
 *   - `window.__szInput.key("ArrowRight")` → true enquanto a tecla está apertada.
 *   - `window.__szInput.x` / `.y` → posição do mouse/dedo DENTRO do canvas.
 *   - `.gamepadConnected(0)`, `.gamepadAxis(0, 0)` e `.gamepadButton(0, 0)`
 *     → leitura segura de controles físicos, também no site exportado.
 *
 * Auto-contido (entra como STRING num `<script>`): sem imports nem refs externas.
 * É independente do runtime da extensão Jogo 2D (SZGame2D) — os dois podem
 * coexistir sem conflito.
 */
export function buildInputRuntime(): string {
  return buildInputRuntimeSource(false)
}

/** Runtime do preview: entrada compartilhada + controles do player/host. */
export function buildInputBridgeRuntime(parentOrigin?: string, projectId?: string): string {
  return buildInputRuntimeSource(true, parentOrigin, projectId)
}

function buildInputRuntimeSource(
  includePreviewControls: boolean,
  parentOrigin?: string,
  projectId?: string,
): string {
  const previewControls = includePreviewControls
    ? buildPreviewControlsRuntime(parentOrigin, projectId)
    : ''
  return `(function () {
  var pressed = Object.create(null);
  window.addEventListener('keydown', function (e) { pressed[e.key] = true; pressed[e.code] = true; });
  window.addEventListener('keyup', function (e) { pressed[e.key] = false; pressed[e.code] = false; });
  // Ao perder o foco (alt-tab, clicar fora do iframe) o navegador pode NÃO mandar
  // o keyup, deixando a tecla "presa". Zeramos tudo no blur p/ não travar o jogo.
  window.addEventListener('blur', function () {
    pressed = Object.create(null);
    if (input) input.down = false;
  });
  var input = {
    x: 0,
    y: 0,
    down: false,
    key: function (name) {
      if (name === 'Space') return !!(pressed[' '] || pressed['Space']);
      return !!pressed[name];
    },
    gamepadConnected: function (index) {
      var pad = gamepadAt(index);
      return !!(pad && pad.connected !== false);
    },
    gamepadAxis: function (index, axis) {
      var pad = gamepadAt(index);
      var n = pad && pad.axes ? Number(pad.axes[safeIndex(axis)]) : 0;
      if (!isFinite(n)) return 0;
      n = Math.max(-1, Math.min(1, n));
      var magnitude = Math.abs(n);
      if (magnitude < 0.15) return 0;
      return (n < 0 ? -1 : 1) * (magnitude - 0.15) / 0.85;
    },
    gamepadButton: function (index, button) {
      var pad = gamepadAt(index);
      var item = pad && pad.buttons ? pad.buttons[safeIndex(button)] : null;
      var n = item && typeof item === 'object' ? Number(item.value) : Number(item);
      return isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
    }
  };
  function safeIndex(value) {
    var n = Number(value);
    return isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  }
  var gamepadsCache = null;
  var gamepadsClearScheduled = false;
  function clearGamepadsCache() {
    gamepadsCache = null;
    gamepadsClearScheduled = false;
  }
  function gamepadsNow() {
    if (gamepadsCache !== null) return gamepadsCache;
    try {
      if (!window.navigator || typeof window.navigator.getGamepads !== 'function') return [];
      gamepadsCache = window.navigator.getGamepads() || [];
      if (!gamepadsClearScheduled && typeof window.requestAnimationFrame === 'function') {
        gamepadsClearScheduled = true;
        window.requestAnimationFrame(clearGamepadsCache);
      }
      return gamepadsCache;
    } catch (err) {
      gamepadsCache = [];
      return gamepadsCache;
    }
  }
  function gamepadAt(index) {
    var pads = gamepadsNow();
    return pads[safeIndex(index)] || null;
  }
  // Cache do <canvas>: re-buscar no DOM a cada pointermove (que dispara dezenas de
  // vezes por segundo) é caro. Guardamos a referência e só re-consultamos quando
  // ela some (null) ou foi removida da página (isConnected === false).
  var canvasEl = null;
  function getCanvas() {
    if (canvasEl && canvasEl.isConnected !== false) return canvasEl;
    try { canvasEl = document.querySelector('canvas'); } catch (err) { canvasEl = null; }
    return canvasEl;
  }
  function at(e) {
    // O evento sabe em qual tela aconteceu. Isso é essencial quando a página
    // tem mais de um canvas: usamos esse alvo e o tornamos a tela ativa; sem um
    // alvo Canvas, o primeiro canvas do DOM continua sendo o fallback estável.
    // No Firefox, um evento vindo de outro compartimento (uma extensão do navegador que roda em
    // todos os quadros) lança "Permission denied to access property target" só de ler o alvo.
    // Esse evento não é do jogo: sem alvo, o primeiro canvas continua valendo.
    // Um evento externo também pode bloquear só uma coordenada. Leia as duas antes
    // de trocar a tela ativa ou alterar o estado do último toque válido.
    var x, y;
    try { x = e.clientX || 0; y = e.clientY || 0; } catch (err) { return false; }
    var eventCanvas = null;
    try {
      var target = e && e.target;
      eventCanvas = target && typeof target.getContext === 'function' ? target : null;
    } catch (err) { eventCanvas = null; }
    if (eventCanvas) canvasEl = eventCanvas;
    var c = eventCanvas || getCanvas();
    var rect = c && c.getBoundingClientRect ? c.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    // Escala display -> coordenadas internas do canvas (quando exibido em tamanho
    // diferente da resolução, ex.: canvas que preenche a janela).
    var sx = c && rect.width ? c.width / rect.width : 1;
    var sy = c && rect.height ? c.height / rect.height : 1;
    input.x = (x - rect.left) * sx;
    input.y = (y - rect.top) * sy;
    return true;
  }
  // passive: true — nunca chamamos preventDefault aqui, então avisamos o navegador
  // (scroll/zoom não bloqueiam, listener mais leve no hot-path do pointermove).
  window.addEventListener('pointermove', at, { passive: true });
  window.addEventListener('pointerdown', function (e) { if (at(e)) input.down = true; }, { passive: true });
  window.addEventListener('pointerup', function () { input.down = false; }, { passive: true });
  window.addEventListener('pointercancel', function () { input.down = false; }, { passive: true });
${previewControls}
  window.__szInput = input;
})();`
}

/**
 * Controles exclusivos do iframe/player. São inseridos DENTRO do mesmo IIFE do
 * runtime para reutilizar `input` e `getCanvas`, mas ficam fora do site exportado.
 */
function buildPreviewControlsRuntime(parentOrigin?: string, projectId?: string): string {
  return `
  var _szReportOrigin = ${JSON.stringify(parentOrigin ?? null)};
  var _szReportProject = ${JSON.stringify(projectId ?? null)};
  var _szInteractionReported = false;
  // A última entrada REAL (toque, clique ou tecla da criança): o código do projeto não forja
  // isTrusted. Os pedidos do palco da Cena Viva só valem logo depois de uma.
  var _szLastTrustedInput = 0;
  function noteTrustedInput(e) { if (e.isTrusted === true) _szLastTrustedInput = Date.now(); }
  window.addEventListener('pointerdown', noteTrustedInput, { capture: true, passive: true });
  window.addEventListener('pointerup', noteTrustedInput, { capture: true, passive: true });
  window.addEventListener('keydown', noteTrustedInput, { capture: true, passive: true });
  function reportInteraction(e) {
    if (!_szReportOrigin || _szInteractionReported || e.isTrusted !== true) return;
    _szInteractionReported = true;
    window.parent.postMessage({ type: 'sz:game-interaction' }, _szReportOrigin);
  }
  window.addEventListener('pointerdown', reportInteraction, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey ||
        ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].indexOf(e.key) !== -1) return;
    reportInteraction(e);
  });
  // Só o preview possui esta ponte. A atividade de aula conta o alvo depois que
  // o callback real de onGroupClick foi executado pelo runtime Jogo 2D.
  window.__szReportGroupClick = function (x, y) {
    if (!_szReportOrigin || !isFinite(x) || !isFinite(y)) return;
    window.parent.postMessage({ type: 'sz:g2d:group-click', x: x, y: y }, _szReportOrigin);
  };
  // Jogo de Treino: cada rodada jogada vira um aviso para quem hospeda (o player de atividades
  // conta "jogou" sem a criança declarar). Só números e booleanos atravessam.
  window.__szReportRound = function (info) {
    if (!_szReportOrigin || !info) return;
    window.parent.postMessage({
      type: 'sz:round-played',
      round: Number(info.round) || 0,
      total: Number(info.total) || 0,
      correct: info.correct === true,
      firstTry: info.firstTry === true
    }, _szReportOrigin);
  };
  // Cena Viva: o palco pede ao Estúdio o que é do projeto (a casa onde um personagem começa, o
  // escolhido, a cena do começo) e avisa Rodar e Parar. Só nomes de ator ou de cena e números de
  // casa atravessam; o Estúdio confere de novo e aplica. Trazer arte do Pinta ou do Molda é do
  // painel do Estúdio (desde 15/12/2026): o documento do jogo não abre janelas.
  var _szCenaName = /^(pronta:)?[a-z0-9][a-z0-9-]{0,47}$/;
  window.__szCenaVivaReport = function (info) {
    if (!_szReportOrigin || !info || Date.now() - _szLastTrustedInput > 1500) return;
    var acao = info.acao, out = { type: 'sz:cena-viva', projectId: _szReportProject, acao: acao };
    if (acao === 'placar') {
      // A aula usa o número só para orientar o aluno. O placar não concede progresso.
      if (!Number.isSafeInteger(info.estrelas) || info.estrelas < 0) return;
      window.parent.postMessage({ type: 'sz:cena-viva-placar', estrelas: info.estrelas }, _szReportOrigin);
      return;
    }
    if (acao === 'casa') {
      if (!_szCenaName.test(String(info.quem)) || [0, 1, 2, 3, 4, 5].indexOf(info.coluna) < 0 || [0, 1, 2, 3].indexOf(info.linha) < 0) return;
      out.quem = info.quem; out.coluna = info.coluna; out.linha = info.linha;
    } else if (acao === 'escolhido') {
      if (!_szCenaName.test(String(info.quem))) return;
      out.quem = info.quem;
    } else if (acao === 'inicio') {
      if (!_szCenaName.test(String(info.cena))) return;
      out.cena = info.cena;
    } else if (acao !== 'rodar' && acao !== 'parar') return;
    window.parent.postMessage(out, _szReportOrigin);
  };
  // Cena Viva no jeito do Explorador: as linhas do script.js que rodam agora (o Estúdio acende o
  // bloco de cada uma). Só números inteiros atravessam; o Estúdio confere de novo.
  window.__szCenaVivaPassos = function (lines) {
    if (!_szReportOrigin || !Array.isArray(lines)) return;
    var out = [];
    for (var i = 0; i < lines.length && out.length < 8; i++) {
      var n = lines[i];
      if (typeof n === 'number' && n % 1 === 0 && n > 0 && n <= 10000000) out.push(n);
    }
    window.parent.postMessage({ type: 'sz:cena-viva-passos', projectId: _szReportProject, linhas: out }, _szReportOrigin);
  };
  var _szGameReadyReported = false;
  window.__szReportGameReady = function () {
    if (!_szReportOrigin || _szGameReadyReported) return;
    _szGameReadyReported = true;
    window.parent.postMessage({ type: 'sz:g2d:ready' }, _szReportOrigin);
  };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && _szReportOrigin) {
      window.parent.postMessage({ type: 'sz:escape' }, _szReportOrigin);
    }
  });
  // A retomada dos achados salvos usa o MESMO pipeline do toque no canvas.
  // Coordenadas lógicas e dimensões são declaradas pela atividade; o canvas
  // transforma a posição exibida em posição interna como faria com um dedo.
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:pointer-at') return;
    if (![d.x, d.y, d.w, d.h].every(function (n) { return typeof n === 'number' && isFinite(n); })) return;
    if (d.w <= 0 || d.h <= 0 || d.w > 8192 || d.h > 8192 || d.x < 0 || d.y < 0 || d.x > d.w || d.y > d.h) return;
    var c = getCanvas();
    if (!c || typeof c.dispatchEvent !== 'function' || typeof window.MouseEvent !== 'function') return;
    var rect = c.getBoundingClientRect();
    var x = rect.left + c.clientLeft + d.x / d.w * c.clientWidth;
    var y = rect.top + c.clientTop + d.y / d.h * c.clientHeight;
    c.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
    c.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, clientX: x, clientY: y }));
  });
  // Gamepad virtual: o parent (página /jogar) envia postMessage com teclas simuladas.
  // O iframe sandboxed tem origem opaca (srcdoc) — e.origin será 'null'; verificamos
  // apenas o formato da mensagem para não confundir com outras mensagens.
  // Despachamos um KeyboardEvent SINTÉTICO no window (não mutamos 'pressed' direto):
  // os runtimes de extensão (SZGame2D/SZGame3D) e os blocos de evento do aluno têm
  // listeners keydown/keyup PRÓPRIOS — só um evento real alcança todos eles (inclusive
  // o listener deste bridge, que atualiza 'pressed' sozinho).
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:gamepad') return;
    var name = d.action === 'keydown' || d.action === 'keyup' ? d.action : null;
    if (!name || typeof d.key !== 'string') return;
    try {
      window.dispatchEvent(new KeyboardEvent(name, { key: d.key, code: d.code || d.key, bubbles: true }));
    } catch (err) {}
  });
  // Mute/unmute: interceptamos AudioContext criados PELO jogo para suspender/resumir.
  // Só intercepta se a API existir (segurança: nunca lança).
  var _audioInstances = [];
  var _audioSuspendedByHost = new WeakSet();
  var _OrigAC = window.AudioContext || window.webkitAudioContext;
  if (_OrigAC) {
    var _PatchedAC = function () { var ctx = new _OrigAC(); _audioInstances.push(ctx); return ctx; };
    _PatchedAC.prototype = _OrigAC.prototype;
    window.AudioContext = _PatchedAC;
    if (window.webkitAudioContext) window.webkitAudioContext = _PatchedAC;
  }
  // Sons IMPORTADOS tocam via new Audio(dataUrl) (HTMLAudioElement), que o patch
  // de AudioContext acima NAO alcanca. Rastreamos as instancias e as silenciamos
  // com .muted (novas nascem ja mudas se o jogo estiver mudo).
  var _mediaEls = [];
  var _muted = false;
  var _OrigAudio = window.Audio;
  if (_OrigAudio) {
    var _PatchedAudio = function (src) {
      var el = src !== undefined ? new _OrigAudio(src) : new _OrigAudio();
      try { el.muted = _muted; } catch (err) {}
      _mediaEls.push(el);
      return el;
    };
    _PatchedAudio.prototype = _OrigAudio.prototype;
    window.Audio = _PatchedAudio;
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:audio') return;
    _muted = !!d.muted;
    // A Cena Viva consulta o estado antes de criar ou retomar o contexto no toque.
    window.__szAudioMuted = _muted;
    _audioInstances = _audioInstances.filter(function (ctx) {
      if (ctx.state !== 'closed') return true;
      _audioSuspendedByHost.delete(ctx);
      return false;
    });
    _audioInstances.forEach(function (ctx) {
      // A sincronização inicial de "som ligado" não é um gesto de autoplay.
      // Só retomamos contextos que estavam tocando e foram suspensos pelo host.
      try {
        var operation;
        if (_muted && ctx.state === 'running' && !_audioSuspendedByHost.has(ctx)) {
          operation = ctx.suspend();
          _audioSuspendedByHost.add(ctx);
        } else if (!_muted && _audioSuspendedByHost.has(ctx)) {
          _audioSuspendedByHost.delete(ctx);
          operation = ctx.resume();
        }
        // O jogo pode fechar o contexto enquanto a operação assíncrona termina.
        if (operation && operation.catch) operation.catch(function () {});
      } catch (err) {}
    });
    _mediaEls.forEach(function (el) {
      try { el.muted = _muted; } catch (err) {}
    });
  });
  // Formato do palco: o parent (a página pública de jogar) precisa da PROPORÇÃO
  // do jogo para dar ao iframe uma caixa do tamanho exato — sem tarja preta nas
  // laterais e sem espaço vazio sobrando. Ele não consegue ler nada daqui (o
  // sandbox não concede mesma origem, e a nossa é opaca), então PERGUNTA e nós
  // respondemos. É pergunta/resposta, e não aviso espontâneo, por dois motivos:
  // a resposta ganha um targetOrigin de verdade (e.origin) em vez de '*', como
  // no screenshot; e o canvas NASCE DEPOIS (quem o cria é o "Ao iniciar" do
  // jogo) e ainda pode ser trocado, então quem insiste é quem espera.
  //
  // Respondemos c.width/c.height, a resolução INTERNA: depois do resize de
  // nitidez ela vale DPR vezes o tamanho lógico, mas a PROPORÇÃO — que é tudo o
  // que o parent usa — continua exata. Sem canvas nenhum (projeto só de HTML e
  // CSS) a resposta é 0 por 0, que significa "não tenho palco".
  //
  // ⚠️ Procura o MAIOR canvas, e NÃO reusa o getCanvas() do ponteiro: aquele
  // cache aponta para a última tela TOCADA, então encostar num canvas
  // secundário faria o palco mudar de tamanho no meio do jogo. Maior é a mesma
  // convenção da captura de capa.
  function biggestCanvas() {
    var best = null;
    var bestArea = -1;
    try {
      var all = document.querySelectorAll('canvas');
      for (var i = 0; i < all.length; i++) {
        var one = all[i];
        var area = (Number(one.width) || 0) * (Number(one.height) || 0);
        if (area > bestArea) { bestArea = area; best = one; }
      }
    } catch (err) {}
    return best;
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:stage?') return;
    var stage = biggestCanvas();
    var sw = stage && isFinite(stage.width) ? stage.width : 0;
    var sh = stage && isFinite(stage.height) ? stage.height : 0;
    try {
      window.parent.postMessage({ type: 'sz:stage', w: sw, h: sh }, e.origin);
    } catch (err) {}
  });
  // Pad de dentro do jogo: o runtime do Jogo 2D sabe desenhar o próprio direcional
  // por cima do palco ("Ativar controles clássicos"). Quando a página de jogar
  // desenha o console DELA, os dois aparecem juntos e a criança vê dois
  // direcionais na mesma tela. O host manda desligar; jogo que não tem esse pad
  // ignora em silêncio.
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:pad-interno') return;
    var mode = d.mode === 'auto' || d.mode === 'always' || d.mode === 'off' ? d.mode : null;
    if (!mode) return;
    try {
      var api = window.SZGame2D;
      if (api && typeof api.enableClassicControls === 'function') api.enableClassicControls(mode);
    } catch (err) {}
  });
  // Screenshot: o parent pede, o iframe responde com o dataURL do canvas principal.
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.type !== 'sz:screenshot') return;
    var c = getCanvas();
    var dataUrl = null;
    try { dataUrl = c ? c.toDataURL('image/png') : null; } catch (err) {}
    window.parent.postMessage({ type: 'sz:screenshot:result', dataUrl: dataUrl }, e.origin);
  });
`
}
