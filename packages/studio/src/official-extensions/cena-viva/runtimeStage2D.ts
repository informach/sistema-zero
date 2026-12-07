/**
 * O palco 2D da Cena Viva (prancha P1): desenha a cena sobre o motor do Jogo 2D (`SZGame2D`:
 * imagens do projeto e do Pinta, o laço de quadros que pausa com o anfitrião, as notas e os
 * efeitos de som) e se apresenta ao motor da linguagem com `SZCenaViva.usarPalco`.
 *
 * O que a prancha mostra: a barra de cima com Rodar e Parar grandes e o placar de três estrelas;
 * o cenário com as casas tracejadas (6 × 4); embaixo, a fileira de personagens (o escolhido com a
 * borda amarela, que é o que nasce nos "Quando") com o + que traz desenhos do Pinta, e a fileira
 * de cenas. Parado, a criança arrasta um personagem para a casa onde ele começa.
 *
 * Os pedidos ao Estúdio (a casa nova, o escolhido, a cena do começo, "trazer do Pinta") saem pelo
 * aviso `__szCenaVivaReport` da prévia; fora do Estúdio (player, site exportado) ele não existe e
 * o palco só joga.
 *
 * Regras do texto: JS ES5, SEM crase nem interpolação; o DOM nasce em `mount`.
 */
export const cenaStage2DSource = `
(function () {
  var CV = window.SZCenaViva, G = window.SZGame2D;
  if (!CV || !G || CV.__palco2d) return;
  var W = 1180, H = 600, LEFT = 60, TOP = 40, CELL_W = 176, CELL_H = 130;
  var READY = /*__SZ_CENA_READY_ART__*/ {};
  var READY2 = /*__SZ_CENA_READY_ART_2__*/ {};
  var FACES = /*__SZ_CENA_FACES__*/ {};
  var ASSETS = window.__SZGAME_ASSETS || {};
  var META = window.__SZGAME_ASSET_META || {};
  var SOUNDS = window.__SZGAME_SOUNDS || {};
  var FONT = 'Nunito, system-ui, sans-serif';

  var P = null;

  function cellX(col) { return LEFT + CELL_W * col + CELL_W / 2; }
  function cellY(row) { return TOP + CELL_H * row + CELL_H / 2; }
  function isName(v) { return typeof v === 'string' && /^(pronta:)?[a-z0-9][a-z0-9-]{0,47}$/.test(v); }
  function imageUrl(name) {
    if (READY[name]) return READY[name];
    return Object.prototype.hasOwnProperty.call(ASSETS, name) ? ASSETS[name] : null;
  }
  function report(info) {
    if (typeof window.__szCenaVivaReport === 'function') window.__szCenaVivaReport(info);
  }
  function el(tag, style, parent) {
    var node = document.createElement(tag);
    if (style) node.style.cssText = style;
    if (parent) parent.appendChild(node);
    return node;
  }
  function clock() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  /** O tempo das animações: parado durante a pausa de quem hospeda. */
  function now() { return P && P.pausedAt ? P.pausedAt : clock(); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // ---------------------------------------------------------------- figuras (SVG da prancha)
  var STAR_PATH = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z';
  function svg(body, size, view) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (view || '0 0 48 48') + '" width="' + size + '" height="' + size + '" aria-hidden="true">' + body + '</svg>';
  }
  function starSvg(on) {
    return svg('<path d="' + STAR_PATH + '" fill="' + (on ? '#ffd34d' : 'none') + '" stroke="#ffd34d" stroke-width="3"/>', 44);
  }
  var FLAG_SVG = svg('<path d="M14 42V6" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M14 8h20l-5 7 5 7H14" fill="#fff"/>', 40);
  var STOP_SVG = svg('<rect x="10" y="10" width="28" height="28" rx="5" fill="#fff"/>', 34);
  var PLUS_SVG = svg('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.5"/>', 34, '0 0 24 24');

  // ---------------------------------------------------------------- montagem
  function bigButton(parent, label, colour, shadow, icon, onPress) {
    var b = el('button', 'display:inline-flex;align-items:center;justify-content:center;width:72px;height:72px;border-radius:999px;border:0;cursor:pointer;background:' + colour + ';box-shadow:0 5px 0 ' + shadow + ';touch-action:manipulation', parent);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    b.addEventListener('click', onPress);
    return b;
  }
  function thumb(parent, src, label, selected) {
    var t = el('button', 'width:76px;height:76px;border-radius:16px;background:#1b2540;display:flex;align-items:center;justify-content:center;border:3px solid ' + (selected ? '#ffc02e' : 'transparent') + ';padding:6px;cursor:pointer;touch-action:manipulation', parent);
    t.type = 'button';
    t.setAttribute('aria-label', label);
    t.setAttribute('aria-pressed', selected ? 'true' : 'false');
    var im = el('img', 'max-width:60px;max-height:60px;object-fit:contain;pointer-events:none', t);
    im.alt = '';
    if (src) im.src = src;
    return t;
  }

  function mount(info) {
    if (!P) build();
    P.info = info;
    P.scene = info.scene;
    P.light = info.light !== false;
    P.actors = {};
    P.order = [];
    (info.actors || []).forEach(function (a) {
      P.actors[a.quem] = { quem: a.quem, col: a.col, row: a.row, startCol: a.col, startRow: a.row, fromCol: a.col, fromRow: a.row, t0: 0, dur: 0, jump0: 0, jumpDur: 0, visible: true, size: 1, face: '', frame: 1 };
      P.order.push(a.quem);
    });
    P.escolhido = isName(info.escolhido) && P.actors[info.escolhido] ? info.escolhido : (P.order[0] || '');
    P.parado = info.parado === true;
    stopSounds();
    P.celebrate = 0;
    setStars(info.stars || 0);
    renderStrip();
    return 0;
  }

  function build() {
    P = { actors: {}, order: [], drag: null, parado: false, celebrate: 0, particles: [] };
    document.body.style.cssText = 'margin:0;background:#121a30;font-family:' + FONT + ';height:100vh;overflow:hidden';
    var root = el('div', 'display:flex;flex-direction:column;height:100vh;background:#121a30', document.body);
    root.setAttribute('data-sz-cena-viva', '2d');
    var bar = el('div', 'display:flex;align-items:center;justify-content:space-between;padding:14px 20px;gap:12px', root);
    var buttons = el('div', 'display:flex;gap:14px;align-items:center', bar);
    bigButton(buttons, 'Rodar', '#0b7a3e', '#075a2d', FLAG_SVG, function () {
      P.parado = false;
      report({ acao: 'rodar' });
      CV.restart();
    });
    bigButton(buttons, 'Parar', '#a3271f', '#7a1c16', STOP_SVG, function () {
      CV.stop();
      toStart();
      P.parado = true;
    });
    var title = el('span', 'color:#cbd4e8;font-weight:800;font-size:15px', bar);
    title.textContent = 'Cena Viva · palco 2D';
    P.placar = el('div', 'display:flex;gap:8px', bar);
    P.placar.setAttribute('role', 'img');
    var stageBox = el('div', 'flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;background:#0d1426', root);
    var canvas = el('canvas', 'display:block;max-width:100%;max-height:100%;aspect-ratio:1180/600;touch-action:none', stageBox);
    canvas.width = W;
    canvas.height = H;
    canvas.id = 'tela';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Palco da Cena Viva');
    P.canvas = canvas;
    P.ctx = canvas.getContext('2d');
    P.strip = el('div', 'display:flex;gap:12px;align-items:center;padding:12px 18px;flex-wrap:wrap', root);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    P.stopLoop = G.gameLoop(draw, '__sz-cena-viva-palco');
  }

  /**
   * Parado, o palco mostra o COMEÇO: cada um na casa onde começa, como a criança arruma (as casas
   * que o projeto guarda), sem as caras e tamanhos do meio da partida.
   */
  function toStart() {
    if (!P) return;
    P.order.forEach(function (name) {
      var a = P.actors[name];
      a.col = a.fromCol = a.startCol;
      a.row = a.fromRow = a.startRow;
      a.dur = 0; a.jumpDur = 0; a.visible = true; a.size = 1; a.face = ''; a.frame = 1;
    });
    P.light = P.info ? P.info.light !== false : true;
    P.celebrate = 0;
    stopSounds();
  }

  function setStars(count) {
    if (!P) return 0;
    P.stars = count;
    var html = '';
    for (var i = 0; i < 3; i++) html += starSvg(i < count);
    P.placar.innerHTML = html;
    P.placar.setAttribute('aria-label', 'Placar: ' + count + ' de 3 estrelas');
    return 0;
  }

  /** As cenas da fileira: as prontas e as que o programa usa. */
  function stripScenes() {
    var list = ['pronta:praia', 'pronta:floresta', 'pronta:noite'];
    function add(name) { if (isName(name) && list.indexOf(name) < 0 && imageUrl(name)) list.push(name); }
    add(P.info && P.info.inicio);
    add(P.scene);
    ((P.info && P.info.cenas) || []).forEach(add);
    return list;
  }

  function renderStrip() {
    P.strip.innerHTML = '';
    P.order.forEach(function (name) {
      var t = thumb(P.strip, imageUrl(name), name.replace('pronta:', ''), name === P.escolhido);
      t.addEventListener('click', function () {
        P.escolhido = name;
        report({ acao: 'escolhido', quem: name });
        renderStrip();
      });
    });
    var add = el('button', 'width:76px;height:76px;border-radius:16px;border:3px dashed #74829f;background:transparent;color:#cbd4e8;display:flex;align-items:center;justify-content:center;cursor:pointer', P.strip);
    add.type = 'button';
    add.setAttribute('aria-label', 'Trazer do Pinta');
    add.innerHTML = PLUS_SVG;
    add.addEventListener('click', function () { report({ acao: 'trazer' }); });
    el('span', 'flex:1 1 auto', P.strip);
    stripScenes().forEach(function (name) {
      var t = thumb(P.strip, imageUrl(name), 'cena ' + name.replace('pronta:', ''), name === (P.info && P.info.inicio));
      t.addEventListener('click', function () {
        if (P.info) P.info.inicio = name;
        P.scene = name;
        report({ acao: 'inicio', cena: name });
        renderStrip();
      });
    });
  }

  // ---------------------------------------------------------------- desenho
  var images = {};
  function image(name, frame) {
    var key = name + '#' + frame;
    if (images[key]) return images[key];
    var url = frame === 2 && READY2[name] ? READY2[name] : imageUrl(name);
    images[key] = url ? G.loadImage(url) : null;
    return images[key];
  }
  /** O quadro 2 de um desenho do Pinta com dois quadros (folha), ou o próprio desenho. */
  function frameRect(name, frame, img) {
    var meta = META[name] && META[name].sprite;
    if (!meta || !img || !meta.frameW || !meta.frameH) return null;
    var cols = Math.max(1, Math.floor(img.naturalWidth / meta.frameW));
    var rows = Math.max(1, Math.floor(img.naturalHeight / meta.frameH));
    // Uma folha de um quadro só não tem desenho 2: fica o desenho 1.
    var index = frame === 2 && cols * rows >= 2 ? 1 : 0;
    return { sx: (index % cols) * meta.frameW, sy: Math.floor(index / cols) * meta.frameH, sw: meta.frameW, sh: meta.frameH };
  }

  function drawScene(ctx) {
    var handle = image(P.scene, 1);
    if (handle && handle.loaded && handle.img) {
      var img = handle.img, scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#9fdcff';
      ctx.fillRect(0, 0, W, H);
    }
  }
  function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    for (var c = 0; c <= 6; c++) { ctx.moveTo(LEFT + CELL_W * c, TOP); ctx.lineTo(LEFT + CELL_W * c, TOP + CELL_H * 4); }
    for (var r = 0; r <= 4; r++) { ctx.moveTo(LEFT, TOP + CELL_H * r); ctx.lineTo(LEFT + CELL_W * 6, TOP + CELL_H * r); }
    ctx.stroke();
    ctx.restore();
  }
  function actorPos(a, t) {
    var k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1;
    var e = ease(k);
    var x = cellX(a.fromCol) + (cellX(a.col) - cellX(a.fromCol)) * e;
    var y = cellY(a.fromRow) + (cellY(a.row) - cellY(a.fromRow)) * e;
    if (a.jumpDur > 0) {
      var j = Math.min(1, (t - a.jump0) / a.jumpDur);
      y -= Math.sin(j * Math.PI) * 70;
    }
    if (P.drag && P.drag.quem === a.quem) { x = P.drag.x; y = P.drag.y; }
    return { x: x, y: y };
  }
  function drawActor(ctx, a, t) {
    if (!a.visible && !(P.drag && P.drag.quem === a.quem)) return;
    var p = actorPos(a, t), size = 110 * a.size;
    var handle = image(a.quem, a.frame), img = handle && handle.loaded ? handle.img : null;
    ctx.save();
    if (!a.visible) ctx.globalAlpha = 0.35;
    if (img) {
      var rect = frameRect(a.quem, a.frame, img);
      var sw = rect ? rect.sw : img.naturalWidth, sh = rect ? rect.sh : img.naturalHeight;
      var scale = size / Math.max(sw, sh), dw = sw * scale, dh = sh * scale;
      if (rect) ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, p.x - dw / 2, p.y - dh / 2, dw, dh);
      else ctx.drawImage(img, p.x - dw / 2, p.y - dh / 2, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size / 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (a.face && FACES[a.face]) {
      var face = G.loadImage(FACES[a.face]);
      var bx = p.x + size * 0.38, by = p.y - size * 0.42, br = 24;
      ctx.fillStyle = '#7b4fd6';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      if (face && face.loaded && face.img) ctx.drawImage(face.img, bx - 18, by - 18, 36, 36);
    }
    if (P.parado && a.quem === P.escolhido) {
      ctx.strokeStyle = '#ffc02e';
      ctx.lineWidth = 4;
      ctx.setLineDash([]);
      ctx.strokeRect(p.x - CELL_W / 2 + 6, p.y - CELL_H / 2 + 6, CELL_W - 12, CELL_H - 12);
    }
    ctx.restore();
  }
  function drawParticles(ctx, t) {
    if (!P.celebrate) return;
    var age = t - P.celebrate;
    P.particles.forEach(function (q) {
      var x = q.x + q.vx * age / 16, y = q.y + q.vy * age / 16 + 0.0009 * age * age;
      ctx.fillStyle = q.c;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  function draw() {
    if (!P || !P.ctx) return;
    var ctx = P.ctx, t = now();
    ctx.setLineDash([]);
    drawScene(ctx);
    drawGrid(ctx);
    P.order.forEach(function (name) { drawActor(ctx, P.actors[name], t); });
    if (!P.light) {
      // Luz e sombra: apagada, a cena escurece (os personagens continuam à vista).
      ctx.fillStyle = 'rgba(5,10,30,0.55)';
      ctx.fillRect(0, 0, W, H);
    }
    drawParticles(ctx, t);
  }

  // ---------------------------------------------------------------- toque e arrastar
  function logical(e) {
    var r = P.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function actorAt(pt) {
    var t = now();
    for (var i = P.order.length - 1; i >= 0; i--) {
      var a = P.actors[P.order[i]];
      if (!a.visible && !P.parado) continue;
      var p = actorPos(a, t);
      if (Math.abs(pt.x - p.x) <= CELL_W / 2 && Math.abs(pt.y - p.y) <= CELL_H / 2) return a;
    }
    return null;
  }
  function onPointerDown(e) {
    var pt = logical(e), a = actorAt(pt);
    if (!a) return;
    if (!P.parado) { CV.tocar(a.quem); return; }
    P.drag = { quem: a.quem, x: pt.x, y: pt.y, id: e.pointerId };
    try { P.canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  }
  function onPointerMove(e) {
    if (!P || !P.drag || e.pointerId !== P.drag.id) return;
    var pt = logical(e);
    P.drag.x = pt.x;
    P.drag.y = pt.y;
  }
  function onPointerUp(e) {
    if (!P || !P.drag || e.pointerId !== P.drag.id) return;
    var drag = P.drag, a = P.actors[drag.quem];
    P.drag = null;
    var col = Math.max(0, Math.min(5, Math.floor((drag.x - LEFT) / CELL_W)));
    var row = Math.max(0, Math.min(3, Math.floor((drag.y - TOP) / CELL_H)));
    var taken = P.order.some(function (name) { var b = P.actors[name]; return b !== a && b.col === col && b.row === row; });
    if (!a || taken || (a.col === col && a.row === row)) return;
    a.col = a.fromCol = a.startCol = col;
    a.row = a.fromRow = a.startRow = row;
    a.dur = 0;
    P.escolhido = a.quem;
    report({ acao: 'casa', quem: a.quem, coluna: col, linha: row });
    report({ acao: 'escolhido', quem: a.quem });
    renderStrip();
  }

  // ---------------------------------------------------------------- som
  var recordings = {};
  var soundTimers = [];
  /** A fala gravada já com a duração lida (o motor espera a fala acabar antes do próximo bloco). */
  function recordingEntry(name) {
    var url = Object.prototype.hasOwnProperty.call(SOUNDS, name) ? SOUNDS[name] : null;
    if (!url) return null;
    var entry = recordings[name];
    if (!entry) {
      entry = recordings[name] = { audio: new Audio(url), ms: 0 };
      entry.audio.preload = 'metadata';
      entry.audio.addEventListener('loadedmetadata', function () {
        if (isFinite(entry.audio.duration)) entry.ms = Math.round(entry.audio.duration * 1000);
      });
    }
    return entry;
  }
  function recording(name) {
    var entry = recordingEntry(name);
    if (!entry) return 0;
    try { entry.audio.currentTime = 0; entry.audio.play(); } catch (e) { /* sem áudio */ }
    return entry.ms || 1500;
  }
  function stopSounds() {
    Object.keys(recordings).forEach(function (name) {
      try { recordings[name].audio.pause(); recordings[name].audio.currentTime = 0; } catch (e) { /* sem áudio */ }
    });
    soundTimers.forEach(function (t) { clearTimeout(t); });
    soundTimers = [];
  }
  // As durações das falas do projeto, lidas antes do primeiro "falar".
  Object.keys(SOUNDS).forEach(function (name) { if (/^fala-[0-9]{1,3}$/.test(name)) recordingEntry(name); });
  var NOTE_KEY = { 'do': 'C', 'mi': 'E', 'sol': 'G' };

  // ---------------------------------------------------------------- o palco para o motor
  var stage = {
    mount: mount,
    render: function () { return 0; },
    move: function (name, col, row, ms) {
      var a = P && P.actors[name];
      if (!a) return 0;
      var t = now(), p = actorPos(a, t);
      a.fromCol = (p.x - LEFT - CELL_W / 2) / CELL_W;
      a.fromRow = (p.y - TOP - CELL_H / 2) / CELL_H;
      if (a.jumpDur > 0) a.fromRow = a.row;
      a.col = col; a.row = row; a.t0 = t; a.dur = ms;
      return 0;
    },
    jump: function (name, ms) { var a = P && P.actors[name]; if (a) { a.jump0 = now(); a.jumpDur = ms; } return 0; },
    face: function (name, face) { var a = P && P.actors[name]; if (a) a.face = face; return 0; },
    visible: function (name, on) { var a = P && P.actors[name]; if (a) a.visible = !!on; return 0; },
    size: function (name, size) { var a = P && P.actors[name]; if (a) a.size = size; return 0; },
    frame: function (name, frame) { var a = P && P.actors[name]; if (a) a.frame = frame; return 0; },
    light: function (on) { if (P) P.light = !!on; return 0; },
    scene: function (name) { if (P) P.scene = name; return 0; },
    stars: setStars,
    sound: function (name, kind) {
      if (kind === 'palma') G.playFx('punch');
      else if (kind === 'sino') G.playFx('gem');
      else if (kind === 'bicho') { G.playSound(700, 140); soundTimers.push(setTimeout(function () { G.playSound(520, 220); }, 150)); }
      return 0;
    },
    note: function (name, note) { G.playNote(NOTE_KEY[note] || 'C', 380); return 0; },
    recording: function (name, recordingName) { return recording(recordingName); },
    celebrate: function () {
      if (!P) return 0;
      P.celebrate = now();
      P.particles = [];
      var colours = ['#ffd34d', '#ff5a5a', '#4fc3f7', '#2fbf71', '#7b4fd6'];
      for (var i = 0; i < 40; i++)
        P.particles.push({ x: W / 2, y: H / 2, vx: Math.cos(i) * (2 + i % 5), vy: -3 - (i % 7), c: colours[i % colours.length] });
      G.playFx('win');
      return 0;
    },
    stop: function () { stopSounds(); return 0; },
    pause: function () {
      if (P && !P.pausedAt) P.pausedAt = clock();
      // A pausa de quem hospeda congela também o laço de quadros e o som do Jogo 2D.
      if (typeof G.pauseGame === 'function') G.pauseGame();
      Object.keys(recordings).forEach(function (name) { try { recordings[name].audio.pause(); } catch (e) { /* sem áudio */ } });
      return 0;
    },
    resume: function () {
      if (!P || !P.pausedAt) return 0;
      if (typeof G.resumeGame === 'function') G.resumeGame();
      var delta = clock() - P.pausedAt;
      P.pausedAt = 0;
      P.order.forEach(function (name) { var a = P.actors[name]; a.t0 += delta; a.jump0 += delta; });
      if (P.celebrate) P.celebrate += delta;
      return 0;
    },
    dispose: function () {
      if (!P) return 0;
      if (typeof P.stopLoop === 'function') P.stopLoop();
      return 0;
    }
  };
  CV.__palco2d = true;
  CV.usarPalco(stage);
})();
`
