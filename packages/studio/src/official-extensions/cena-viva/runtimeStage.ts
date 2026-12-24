import { CENA_ICONS, CENA_SIGNAL_ICONS, CENA_STAR_COUNTS } from './icons'
import { CENA_MAX_STARS, CENA_POSE_TILT } from './stateVocabulary'

/**
 * A casca dos dois palcos da Cena Viva (pranchas P1 e P2): tudo o que não é desenho. A barra de
 * cima com Rodar e Parar grandes e o placar de três estrelas, e o palco. Parado, a criança arrasta
 * um personagem para a casa onde ele começa. Também o som, as falas gravadas e o palco que se
 * apresenta ao motor da linguagem com `SZCenaViva.usarPalco`.
 *
 * A fileira de personagens e de cenas, o + e o cartão do escolhido moram no ESTÚDIO desde o L2 da
 * proposta do canvas da Faísca (15/12/2026, `cena-viva/CenaArrumacao.tsx`, embaixo da prévia): são
 * edição do projeto, não jogo. Por isso o player e o site exportado não têm mais botões mortos.
 * A barra tem altura fixa (`CENA_STAGE_BAR_PX`): o Estúdio dá ao documento a altura do palco
 * (1180 × 600) mais a barra, e o palco ocupa a largura toda, sem faixas escuras.
 *
 * O desenho é de uma VISTA, injetada no marcador `__SZ_CENA_VIEW__` dentro do mesmo fecho
 * (`runtimeView2D.ts` com o canvas do Jogo 2D, `runtimeView3D.ts` com o three). A vista define:
 * - `VIEW` (`kind`);
 * - `viewBuild(box)`, que devolve o elemento que recebe o toque;
 * - `viewDraw(t)` (a cada quadro), `viewActorAt(e)` e `viewCellAt(e)` (pelo ponto do toque);
 * - `viewCelebrate()` e `viewDispose()`.
 * Ela lê `P` (o estado), `actorCell(a, t)` (a casa de cada um, fracionária durante o passo, e a
 * altura do pulo) e `P.drag` (quem a criança está arrastando e onde está o dedo).
 *
 * Os pedidos ao Estúdio (a casa nova, o escolhido, Rodar e Parar) saem pelo aviso
 * `__szCenaVivaReport` da prévia; fora do Estúdio (player, site exportado) ele não existe e o
 * palco só joga.
 *
 * `SZCenaViva.__palco` (o `VIEW.kind` do palco que se apresentou) é contrato: além de impedir uma
 * segunda casca, a conferência por execução do studio-runtime (`runtime/check-models-ready.mjs`)
 * o lê para esperar as peças do Molda da mesa 3D (`'3d'`) antes dos passos de um objetivo.
 *
 * No jeito do Explorador (proposta visual de 11/12/2026, pranchas F1, F2 e P6), lido da dica
 * `__szCenaVivaJeito` que só o Estúdio põe na prévia (`stageHint.ts`): os botões ganham o nome
 * embaixo, o Parar deixa tudo onde está (para comparar), o Começo volta ao começo, o placar mostra
 * o número ao lado das estrelas, o selo "Repetindo: vez N de M" aparece embaixo do palco e as
 * linhas que rodam vão ao Estúdio pelo aviso `__szCenaVivaPassos` (ele acende os blocos). Sem a
 * dica (Faísca, outras faixas, player, conferência), o palco é o de sempre.
 *
 * Regras do texto: JS ES5, SEM crase nem interpolação; o DOM nasce em `mount`.
 */
export const CENA_VIEW_MARKER = '/*__SZ_CENA_VIEW__*/'

/**
 * A altura da barra do palco (Rodar, Parar, placar), em px: a mesma do `BAR` do texto abaixo. O
 * Estúdio soma a altura do palco (largura × 600 / 1180) a ela para o documento não sobrar.
 */
export const CENA_STAGE_BAR_PX = 100

export const cenaStageShellSource = `
(function () {
  var CV = window.SZCenaViva, G = window.SZGame2D;
  if (!CV || !G || CV.__palco) return;
  var COLS = 6, ROWS = 4, BAR = 100;
  var READY = /*__SZ_CENA_READY_ART__*/ {};
  var READY2 = /*__SZ_CENA_READY_ART_2__*/ {};
  var FACES = /*__SZ_CENA_FACES__*/ {};
  var STATE_ICONS = /*__SZ_CENA_STATE_ICONS__*/ {};
  var ACTS = /*__SZ_CENA_ACTS__*/ {};
  var ASSETS = window.__SZGAME_ASSETS || {};
  var META = window.__SZGAME_ASSET_META || {};
  var SOUNDS = window.__SZGAME_SOUNDS || {};
  var MODELS3D = (window.__SZGAME_ASSETS_3D && typeof window.__SZGAME_ASSETS_3D === 'object') ? window.__SZGAME_ASSETS_3D : {};
  var FONT = 'Nunito, system-ui, sans-serif';

  var P = null;

  /** O quadro escolhido na folha do Pinta. Se a folha mudou, o primeiro. */
  function pintaRows(name) {
    return META[name] && META[name].sprite && META[name].sprite.faceRows;
  }
  function frameRect(name, frame, img, face) {
    var meta = META[name] && META[name].sprite;
    if (!meta || !img || !meta.frameW || !meta.frameH) return null;
    var cols = Math.max(1, Math.floor(img.naturalWidth / meta.frameW));
    var rows = Math.max(1, Math.floor(img.naturalHeight / meta.frameH));
    var offset = 0, hasFace = meta.faceRows > 0 && meta.faceRows * 5 === rows;
    if (hasFace) {
      rows = meta.faceRows;
      offset = rows * (['feliz','triste','bravo','surpreso'].indexOf(face) + 1);
    }
    // Uma folha de um quadro só não tem desenho 2: fica o desenho 1.
    var index = frame >= 1 && frame <= cols * rows ? frame - 1 : 0;
    return { hasFace: hasFace, second: cols * rows >= 2, sx: (index % cols) * meta.frameW, sy: (offset + Math.floor(index / cols)) * meta.frameH, sw: meta.frameW, sh: meta.frameH };
  }
  function poseTilt(a, rect) {
    return window.__szCenaVivaJeito === 'faisca' && a.frame === 2 && !READY2[a.quem] && !rect ? /*__SZ_POSE_TILT__*/ 0 : 0;
  }

  function isName(v) { return typeof v === 'string' && /^(pronta:)?[a-z0-9][a-z0-9-]{0,47}$/.test(v); }
  function imageUrl(name) {
    if (READY[name]) return READY[name];
    return Object.prototype.hasOwnProperty.call(ASSETS, name) ? ASSETS[name] : null;
  }
  /** Uma peça do Molda do projeto (modelo 3D). */
  function isModel(name) {
    return Object.prototype.hasOwnProperty.call(MODELS3D, name) && MODELS3D[name] && MODELS3D[name].kind === 'model3d';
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
  function now() { return P && P.pausedAt !== null ? P.pausedAt : clock(); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /** Onde o personagem está agora: a casa (fracionária durante o passo) e a altura do pulo (0 a 1). */
  function actorCell(a, t) {
    var k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1;
    var e = ease(k);
    var hop = 0;
    if (a.jumpDur > 0) hop = Math.sin(Math.min(1, (t - a.jump0) / a.jumpDur) * Math.PI);
    return { col: a.fromCol + (a.col - a.fromCol) * e, row: a.fromRow + (a.row - a.fromRow) * e, hop: hop, level: a.fromLevel + (a.level - a.fromLevel) * e };
  }
  /** Quem está na casa (inteira), menos o próprio. */
  function occupant(col, row, except) {
    for (var i = 0; i < P.order.length; i++) {
      var b = P.actors[P.order[i]];
      if (b !== except && b.col === col && b.row === row) return b;
    }
    return null;
  }

  // ---------------------------------------------------------------- figuras (SVG da prancha)
  var STAR_PATH = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z';
  function svg(body, size, view) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (view || '0 0 48 48') + '" width="' + size + '" height="' + size + '" aria-hidden="true">' + body + '</svg>';
  }
  function starSvg(on, size) {
    return svg('<path d="' + STAR_PATH + '" fill="' + (on ? '#ffc02e' : 'none') + '" stroke="#ffc02e" stroke-width="3.4" stroke-linejoin="round"/>', size || 44);
  }
  // A7 (L4 do canvas): a festa. Com menos movimento pedido, nada voa nem pula.
  var STILL = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function animate(node, frames, ms, times) {
    return !STILL && node && node.animate ? node.animate(frames, { duration: ms, easing: 'ease-out', iterations: times || 1 }) : null;
  }
  /** A estrela ganha voa do meio do palco até o placar, que pula ao recebê-la. */
  function flyStar() {
    if (STILL || !P.stageBox) return;
    var from = P.stageBox.getBoundingClientRect(), to = P.placar.getBoundingClientRect();
    var x = from.left + from.width / 2 - 28, y = from.top + from.height / 2 - 28;
    var star = el('div', 'position:fixed;left:' + x + 'px;top:' + y + 'px;pointer-events:none;z-index:5', P.stageBox);
    star.setAttribute('data-sz-cena-voo', '');
    star.innerHTML = starSvg(true, 56);
    var fly = animate(star, [{ transform: 'scale(1.5)' }, { transform: 'translate(' + (to.right - 50 - x) + 'px,' + (to.top - y) + 'px) scale(.6)', opacity: 0.5 }], 650);
    if (!fly) { star.remove(); return; }
    fly.onfinish = function () {
      if (!star.isConnected) return;
      star.remove();
      if (P) animate(P.placar, [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 300);
    };
  }
  /** O fim do jogo: uma estrela grande no meio do palco. */
  function bigStar() {
    if (!P.stageBox) return;
    var big = el('div', 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none', P.stageBox);
    big.setAttribute('data-sz-cena-festa', '');
    var star = el('div', 'width:min(180px,30%);aspect-ratio:1;filter:drop-shadow(0 6px 0 rgba(0,0,0,.3))', big);
    star.innerHTML = starSvg(true, '100%');
    animate(star, [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.15) rotate(8deg)', offset: 0.6 }, { transform: 'scale(1)' }], 650);
    setTimeout(function () { big.remove(); }, 2200);
  }
  function clearParty() {
    P.celebrate = 0;
    P.stageBox.querySelectorAll('[data-sz-cena-festa],[data-sz-cena-voo]').forEach(function (e) { e.remove(); });
    if (P.placar.getAnimations) P.placar.getAnimations().forEach(function (a) { a.cancel(); });
  }
  var FLAG_SVG = svg('<path d="M14 42V6" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M14 8h20l-5 7 5 7H14" fill="#fff"/>', 40);
  var STOP_SVG = svg('<rect x="10" y="10" width="28" height="28" rx="5" fill="#fff"/>', 34);
  var BACK_SVG = svg('<path d="M15 13a15 15 0 1 1-4 13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M9 5v10h10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', 34);
  var LOOP_SVG = svg('<path d="M10 20a14 14 0 0 1 24-8l4 4M38 28a14 14 0 0 1-24 8l-4-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M38 8v8h-8M10 40v-8h8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', 22);
  /** Um modelo do Molda no palco 2D (o modelo não tem imagem pronta). */
  var CUBE_SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 6l16 9v18l-16 9-16-9V15z" fill="#9b7bff"/><path d="M24 6l16 9-16 9-16-9z" fill="#c4b0ff"/><path d="M24 24v18l16-9V15z" fill="#6a4fd0"/></svg>');

  /** F6: a figura do bloco que roda (o passo e o som pela escolha), do mapa injetado. */
  function actUrl(m, arg) {
    var key = m === 'passo' || m === 'som' ? arg : m;
    var body = ACTS.b && ACTS.b[key === 'subir' ? 'cima' : key === 'descer' ? 'baixo' : key];
    return body ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ACTS.h + body + '</svg>') : null;
  }
  /** F6: o halo amarelo e o balão com a figura do bloco sobre quem age (x, y: o meio; r: o raio). */
  function drawActing(ctx, a, x, y, r) {
    var g = P.agindo;
    if (!g || g.quem !== a.quem || now() - g.t > 700) return;
    var icon = g.url && G.loadImage(g.url), by = y - r - 36;
    ctx.save();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#ffd34d';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (icon) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1b2540';
      ctx.beginPath();
      ctx.arc(x, by, 30, 0, Math.PI * 2);
      ctx.moveTo(x - 10, by + 26);
      ctx.lineTo(x, by + 42);
      ctx.lineTo(x + 10, by + 26);
      ctx.fill();
      if (icon.loaded && icon.img) ctx.drawImage(icon.img, x - 20, by - 20, 40, 40);
    }
    ctx.restore();
  }
  /** A vista do palco: o desenho (2D ou 3D) no mesmo fecho. */
  /*__SZ_CENA_VIEW__*/

  function thumbUrl(name) { return imageUrl(name) || (isModel(name) ? CUBE_SVG : null); }

  // ---------------------------------------------------------------- montagem
  function bigButton(parent, label, colour, icon, onPress, name) {
    // O Explorador lê palavras curtas: o nome embaixo do botão (o rótulo acessível é o mesmo).
    var box = name ? el('span', 'display:flex;flex-direction:column;align-items:center;gap:4px;color:#cbd4e8;font-size:13px;font-weight:800', parent) : parent;
    // A Faísca e o Explorador reduzem as margens, os botões e as estrelas conforme a largura da prévia.
    var size = name ? 'clamp(46px,14vw,62px)' : P.guia ? 'clamp(44px,14vw,58px)' : '72px';
    var b = el('button', 'display:inline-flex;align-items:center;justify-content:center;width:' + size + ';height:' + size + ';border-radius:999px;border:0;cursor:pointer;background:' + colour + ';box-shadow:inset 0 -5px 0 rgba(0,0,0,.25),0 3px 0 rgba(0,0,0,.25);touch-action:manipulation', box);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    b.addEventListener('click', onPress);
    if (name) el('span', '', box).textContent = name;
    return b;
  }
  function mount(info) {
    if (!P) build();
    if (P.pausedAt !== null && typeof G.resumeGame === 'function') G.resumeGame();
    P.pausedAt = null;
    P.press = P.drag = null;
    P.info = info;
    P.scene = info.scene;
    P.light = info.light !== false;
    P.actors = {};
    P.order = [];
    (info.actors || []).forEach(function (a) {
      P.actors[a.quem] = { quem: a.quem, col: a.col, row: a.row, startCol: a.col, startRow: a.row, fromCol: a.col, fromRow: a.row, level: 0, fromLevel: 0, t0: 0, dur: 0, jump0: 0, jumpDur: 0, visible: true, size: 1, face: '', frame: 1, flip: false };
      P.order.push(a.quem);
    });
    P.escolhido = isName(info.escolhido) && P.actors[info.escolhido] ? info.escolhido : (P.order[0] || '');
    P.parado = info.parado === true;
    // Na aula, à espera da bandeira: ela pulsa e ninguém fica escolhido.
    if (P.pulse) P.pulse.cancel();
    P.pulse = null;
    if (info.bandeira) {
      P.escolhido = '';
      P.pulse = animate(P.playButton, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 1200, Infinity);
    }
    P.bandeira = info.bandeira;
    stopSounds();
    clearParty();
    clearObservations();
    showLoop(null);
    setStars(info.stars || 0, info.counterControls ? info.initialStars : undefined);
    if (info.condition) showCondition(info.condition.id, info.condition.resultado);
    if (info.notice) showNotice(info.notice);
    if (info.signal) showSignal(info.signal);
    return 0;
  }

  function build() {
    P = { actors: {}, order: [], drag: null, parado: false, celebrate: 0, pausedAt: null, drawReset: null };
    var jeito = window.__szCenaVivaJeito, ex = P.explorador = jeito === 'explorador';
    // O Estúdio guia também a Faísca (F6): Começo, Parar que deixa tudo onde está, rastro e bloco
    // aceso; sem os textos do Explorador (nomes, número das estrelas, "vez N de M").
    var guia = P.guia = ex || jeito === 'faisca';
    document.body.style.cssText = 'margin:0;background:#1b2547;font-family:' + FONT + ';height:100vh;overflow:hidden';
    var root = el('div', 'display:flex;flex-direction:column;height:100vh;background:#1b2547', document.body);
    root.setAttribute('data-sz-cena-viva', VIEW.kind);
    var bar = el('div', 'display:flex;align-items:center;justify-content:space-between;height:' + BAR + 'px;box-sizing:border-box;padding:0 20px;gap:12px;flex:none', root);
    var buttons = el('div', 'display:flex;gap:14px;align-items:center', bar);
    P.playButton = bigButton(buttons, 'Rodar', '#1fa35b', FLAG_SVG, function () {
      P.parado = false;
      report({ acao: 'rodar' });
      CV.restart();
    }, ex && 'Rodar');
    bigButton(buttons, 'Parar', '#d93636', STOP_SVG, function () {
      CV.stop();
      // No Explorador o Parar deixa tudo onde está (para comparar com o que queria); o Começo volta.
      if (!guia) toStart();
      P.parado = true;
      report({ acao: 'parar' });
    }, ex && 'Parar');
    if (guia) bigButton(buttons, 'Voltar ao começo', '#3a4a85', BACK_SVG, function () {
      CV.stop();
      toStart();
      setStars(P.initialCount === null ? 0 : P.initialCount);
      showLoop(null);
      P.parado = true;
      report({ acao: 'parar' });
    }, ex && 'Começo');
    // Sem título na barra do palco (C4, 12/12/2026): o cabeçalho do Estúdio já diz "Jogo".
    // O Explorador lê o número: "Estrelas" em cima, as estrelas e o número ao lado.
    var score = ex ? el('div', 'display:flex;flex-direction:column;align-items:flex-end;gap:4px', bar) : bar;
    if (ex) el('span', 'color:#8e9bba;font-weight:900;font-size:13px;letter-spacing:.08em;text-transform:uppercase', score).textContent = 'Estrelas';
    var row = ex ? el('div', 'display:flex;align-items:center;gap:8px', score) : score;
    P.placar = el('div', 'display:flex;gap:8px', row);
    P.placar.setAttribute('role', 'img');
    if (guia && !ex) {
      bar.style.padding = '0 min(3vw,20px)';
      buttons.style.gap = 'min(2.5vw,14px)';
      P.placar.style.gap = 'min(1vw,8px)';
    }
    if (ex) {
      P.starNumber = el('span', 'color:#fff;font-weight:900;font-size:24px;min-width:1ch', row);
      P.starNumber.setAttribute('aria-hidden', 'true');
      P.starNumber.setAttribute('data-sz-cena-estrelas', '');
    }
    // Só aparece quando um recurso novo é usado; os projetos anteriores conservam o palco.
    P.observations = el('div', 'display:none;align-items:center;gap:10px;flex-wrap:wrap;padding:0 20px 12px;color:#fff;font-size:14px;font-weight:800', root);
    P.observations.setAttribute('data-sz-cena-observations', '');
    var stageBox = P.stageBox = el('div', 'position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;background:#22305d', root);
    P.surface = viewBuild(stageBox);
    if (ex) {
      // "Repetindo: vez N de M" (prancha P6): a volta do Repetir que está rodando.
      P.loop = el('div', 'display:none;position:absolute;left:12px;bottom:12px;align-items:center;gap:12px;padding:8px 14px 8px 8px;border-radius:14px;background:rgba(13,20,38,.88);color:#cbd4e8;font-weight:800;font-size:17px', stageBox);
      P.loop.setAttribute('data-sz-cena-repetindo', '');
      var mark = el('span', 'width:34px;height:34px;border-radius:10px;background:#e0701a;display:flex;align-items:center;justify-content:center', P.loop);
      mark.innerHTML = LOOP_SVG;
      P.loopText = el('span', '', P.loop);
    }
    P.surface.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    P.stopLoop = G.gameLoop(function () {
      if (!P || P.drawReset !== null) return;
      // O motor pode recuperar vários passos em um único quadro do navegador. A vista
      // interpola pelo relógio e só precisa pintar uma vez; o desenho permanece no
      // callback protegido do motor. Esta liberação é agendada antes do próximo tick.
      P.drawReset = requestAnimationFrame(function () { if (P) P.drawReset = null; });
      viewDraw(now());
    }, '__sz-cena-viva-palco');
  }

  function cancelDrawReset() {
    if (!P || P.drawReset === null) return;
    cancelAnimationFrame(P.drawReset);
    P.drawReset = null;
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
      a.row = a.fromRow = a.startRow; a.level = a.fromLevel = 0;
      a.dur = 0; a.jumpDur = 0; a.visible = true; a.size = 1; a.face = ''; a.frame = 1; a.flip = false; a.trail = [];
    });
    P.agindo = null;
    P.light = P.info ? P.info.light !== false : true;
    if (P.info) P.scene = P.info.scene;
    clearParty();
    stopSounds();
  }

  function setStars(count, initial) {
    if (!P) return 0;
    if (P.stars !== count) {
      var up = typeof P.stars === 'number' && count > P.stars;
      P.stars = count;
      var html = '';
      for (var i = 0; i < STATE_ICONS.maxStars; i++) html += starSvg(i < count, P.explorador ? 'clamp(24px,20vw - 45px,44px)' : P.guia ? 'min(10vw,44px)' : 44);
      P.placar.innerHTML = html;
      P.placar.setAttribute('aria-label', 'Placar: ' + count + ' de ' + STATE_ICONS.maxStars + ' estrelas');
      if (P.starNumber) P.starNumber.textContent = String(count);
      if (up) flyStar();
    }
    if (typeof initial === 'number' && window.__szCenaVivaJeito !== 'faisca') {
      var chip = observation('initial', 'Começou com');
      if (P.initialCount !== initial) {
        P.initialCount = initial;
        chip.image.src = STATE_ICONS.counts[initial];
        chip.node.setAttribute('aria-label', 'Início da contagem: ' + initial + ' estrelas');
      }
    }
    return 0;
  }

  /** O selo do Repetir (só no Explorador): a volta de agora ou nada. */
  function showLoop(loop) {
    if (!P || !P.loop) return 0;
    var on = !!loop && loop.de > 0;
    P.loop.style.display = on ? 'flex' : 'none';
    P.loopText.textContent = on ? 'Repetindo: vez ' + loop.vez + ' de ' + loop.de : '';
    return 0;
  }
  /** As linhas do script que rodam agora vão ao Estúdio (acender os blocos) e a volta ao selo. */
  function steps(lines, loop) {
    if (!P || !P.guia) return 0;
    if (P.explorador) showLoop(loop);
    if (typeof window.__szCenaVivaPassos === 'function') window.__szCenaVivaPassos(lines || []);
    return 0;
  }

  /** Um elemento por observação: repetir uma pergunta não recria o DOM a cada passo. */
  function observation(kind, label) {
    if (P.chips[kind]) return P.chips[kind];
    P.observations.style.display = 'flex';
    var node = el('div', 'display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 10px;border-radius:12px;background:#1b2540;box-sizing:border-box;max-width:100%', P.observations);
    node.setAttribute('data-sz-cena-observation', kind);
    node.setAttribute('role', 'img');
    var text = el('span', '', node);
    text.textContent = label;
    var image = el('img', 'width:44px;height:44px;object-fit:contain', node);
    image.alt = '';
    var result = el('span', 'font-size:24px;line-height:1', node);
    result.setAttribute('aria-hidden', 'true');
    P.chips[kind] = { node: node, image: image, result: result };
    return P.chips[kind];
  }
  function clearObservations() {
    P.chips = {};
    P.initialCount = null;
    P.lastCondition = '';
    P.lastResult = null;
    P.lastSignal = '';
    P.lastNotice = '';
    P.noticeNode = null;
    P.observations.innerHTML = '';
    P.observations.style.display = 'none';
  }
  function showCondition(condition, result) {
    if (!P || window.__szCenaVivaJeito === 'faisca' || (P.lastCondition === condition && P.lastResult === result)) return 0;
    var light = condition === 'luz-acesa' || condition === 'luz-apagada';
    var count = light ? 0 : Number(condition.slice(9));
    var picture = light ? STATE_ICONS[condition] : STATE_ICONS.counts[count];
    if (!picture) return 0;
    P.lastCondition = condition;
    P.lastResult = result;
    var chip = observation('condition', 'Último teste');
    chip.image.src = picture;
    chip.result.textContent = result ? '✓' : '✕';
    chip.result.style.color = result ? '#6ee7a5' : '#ffb4a9';
    chip.node.setAttribute('aria-label', 'Último teste: ' + (light ? (condition === 'luz-acesa' ? 'luz acesa' : 'luz apagada') : count + ' estrelas') + '? ' + (result ? 'Sim.' : 'Não.'));
    return 0;
  }
  function showNotice(message) {
    if (!P || !message || P.lastNotice === message) return 0;
    P.lastNotice = message;
    if (!P.noticeNode) {
      P.observations.style.display = 'flex';
      P.noticeNode = el('div', 'flex-basis:100%;padding:10px 12px;border-radius:12px;background:#5c3514;color:#fff0d1;line-height:1.4', P.observations);
      P.noticeNode.setAttribute('role', 'status');
      P.noticeNode.setAttribute('data-sz-cena-notice', '');
    }
    P.noticeNode.textContent = message;
    return 0;
  }
  function showSignal(token) {
    if (!P || !STATE_ICONS.signals[token] || P.lastSignal === token) return 0;
    P.lastSignal = token;
    var chip = observation('signal', 'Sinal enviado');
    chip.image.src = STATE_ICONS.signals[token];
    chip.node.setAttribute('aria-label', 'Sinal enviado: ' + (token === 'coracao' ? 'coração' : token));
    return 0;
  }

  // ---------------------------------------------------------------- toque e arrastar
  function onPointerDown(e) {
    var name = viewActorAt(e), a = name ? P.actors[name] : null;
    if (!a) return;
    if (!P.parado) { CV.tocar(a.quem); return; }
    if (P.bandeira) return;
    // Parado, só levante a peça depois que o dedo começar a arrastá-la.
    if (P.press || P.drag) return;
    P.press = { quem: a.quem, id: e.pointerId, clientX: e.clientX, clientY: e.clientY };
    try { P.surface.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  }
  function onPointerMove(e) {
    if (!P || !P.parado) return;
    if (P.press && P.press.id === e.pointerId) {
      var dx = e.clientX - P.press.clientX, dy = e.clientY - P.press.clientY;
      if (dx * dx + dy * dy < 36) return;
      P.drag = P.press;
      P.press = null;
    }
    if (!P.drag || e.pointerId !== P.drag.id) return;
    P.drag.clientX = e.clientX;
    P.drag.clientY = e.clientY;
  }
  function onPointerUp(e) {
    if (!P) return;
    if (P.press && P.press.id === e.pointerId) {
      P.press = null;
      if (P.parado && e.type === 'pointerup' && P.guia)
        animate(P.playButton, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], 450);
      return;
    }
    if (!P.drag || e.pointerId !== P.drag.id) return;
    var drag = P.drag, a = P.actors[drag.quem];
    P.drag = null;
    if (e.type === 'pointercancel' || !P.parado) return;
    var cell = viewCellAt(drag);
    if (!a || !cell) return;
    var col = Math.max(0, Math.min(COLS - 1, cell.col));
    var row = Math.max(0, Math.min(ROWS - 1, cell.row));
    var busy = occupant(col, row, a);
    if (a.col === col && a.row === row) return;
    if (busy && P.info.palco === '3d') { a.treme = now(); return; }
    // No palco, o desenho que a criança solta fica por cima até a prévia recarregar.
    if (busy) {
      P.order.splice(P.order.indexOf(a.quem), 1);
      P.order.push(a.quem);
    }
    // A7: um som curto de "encaixou" (o som do Jogo 2D obedece ao mudo do projeto).
    G.playSound(880, 70);
    a.col = a.fromCol = a.startCol = col;
    a.row = a.fromRow = a.startRow = row;
    a.dur = 0;
    P.escolhido = a.quem;
    report({ acao: 'casa', quem: a.quem, coluna: col, linha: row });
    report({ acao: 'escolhido', quem: a.quem });
  }

  // ---------------------------------------------------------------- som
  var recordings = {};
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
  }
  // As durações das falas do projeto, lidas antes do primeiro "falar".
  Object.keys(SOUNDS).forEach(function (name) { if (/^fala-[0-9]{1,3}$/.test(name)) recordingEntry(name); });
  var NOTE_KEY = { 'do': 'C', 'mi': 'E', 'sol': 'G' };

  // ---------------------------------------------------------------- o palco para o motor
  var stage = {
    mount: mount,
    render: function () { return 0; },
    move: function (name, col, row, ms, level) {
      var a = P && P.actors[name];
      if (!a) return 0;
      var t = now(), at = actorCell(a, t);
      a.fromCol = at.col;
      a.fromRow = at.row; a.fromLevel = at.level; a.level = level || 0;
      // O rastro (F6, só com o Estúdio guiando): as últimas casas por onde passou.
      if (P.guia && (col !== a.col || row !== a.row)) (a.trail = (a.trail || []).slice(-5)).push({ col: a.col, row: a.row });
      a.col = col; a.row = row; a.t0 = t; a.dur = ms;
      return 0;
    },
    jump: function (name, ms) { var a = P && P.actors[name]; if (a) { a.jump0 = now(); a.jumpDur = ms; } return 0; },
    face: function (name, face) { var a = P && P.actors[name]; if (a) a.face = face; return 0; },
    visible: function (name, on) { var a = P && P.actors[name]; if (a) a.visible = !!on; return 0; },
    size: function (name, size) { var a = P && P.actors[name]; if (a) a.size = size; return 0; },
    frame: function (name, frame) { var a = P && P.actors[name]; if (a) a.frame = frame; return 0; },
    flip: function (name, on) { var a = P && P.actors[name]; if (a) a.flip = !!on; return 0; },
    light: function (on) { if (P) P.light = !!on; return 0; },
    scene: function (name) { if (P) P.scene = name; return 0; },
    stars: setStars,
    passos: steps,
    agindo: function (name, m, arg) { if (P && P.guia) P.agindo = { quem: name, t: now(), url: actUrl(m, arg) }; return 0; },
    condition: showCondition,
    notice: showNotice,
    signal: showSignal,
    sound: function (name, kind) {
      if (kind === 'palma') G.playFx('cena-clap');
      else if (kind === 'sino') G.playFx('cena-bell');
      else if (kind === 'bicho') G.playFx('cena-chirp');
      return 0;
    },
    note: function (name, note) { G.playNote(NOTE_KEY[note] || 'C', 380); return 0; },
    recording: function (name, recordingName) { return recording(recordingName); },
    celebrate: function () {
      if (!P) return 0;
      if (!STILL) { P.celebrate = now(); viewCelebrate(); }
      bigStar();
      G.playFx('win');
      return 0;
    },
    stop: function () { stopSounds(); return 0; },
    pause: function () {
      if (P && P.pausedAt === null) P.pausedAt = clock();
      cancelDrawReset();
      // A pausa de quem hospeda congela também o laço de quadros e o som do Jogo 2D.
      if (typeof G.pauseGame === 'function') G.pauseGame();
      Object.keys(recordings).forEach(function (name) { try { recordings[name].audio.pause(); } catch (e) { /* sem áudio */ } });
      return 0;
    },
    resume: function () {
      if (!P || P.pausedAt === null) return 0;
      if (typeof G.resumeGame === 'function') G.resumeGame();
      var delta = clock() - P.pausedAt;
      P.pausedAt = null;
      P.order.forEach(function (name) { var a = P.actors[name]; a.t0 += delta; a.jump0 += delta; });
      if (P.celebrate) P.celebrate += delta;
      return 0;
    },
    dispose: function () {
      if (!P) return 0;
      clearParty();
      cancelDrawReset();
      if (typeof P.stopLoop === 'function') P.stopLoop();
      viewDispose();
      return 0;
    }
  };
  CV.__palco = VIEW.kind;
  CV.usarPalco(stage);
})();
`
  .replace('/*__SZ_POSE_TILT__*/ 0', () => String((CENA_POSE_TILT * Math.PI) / 180))
  .replace('/*__SZ_CENA_STATE_ICONS__*/ {}', () =>
    JSON.stringify({
      maxStars: CENA_MAX_STARS,
      counts: CENA_STAR_COUNTS,
      signals: CENA_SIGNAL_ICONS,
      'luz-acesa': CENA_ICONS.luzAcesa,
      'luz-apagada': CENA_ICONS.luzApagada,
    }),
  )
