/**
 * A vista 2D da Cena Viva (prancha P1), injetada na casca (`runtimeStage.ts`): o cenário, as
 * casas tracejadas (6 × 4 sobre 1180 × 600), os personagens (artes prontas e desenhos do Pinta,
 * com o segundo quadro da folha), a cara num balão roxo, a luz da cena e a festa do fim, num
 * canvas desenhado pelo laço do Jogo 2D (`SZGame2D.loadImage`).
 *
 * Regras do texto: JS ES5, SEM crase nem interpolação.
 */
export const cenaView2DSource = `
  var W = 1180, H = 600, LEFT = 60, TOP = 40, CELL_W = 176, CELL_H = 130;
  var VIEW = { kind: '2d', title: 'Cena Viva · palco 2D', addLabel: 'Trazer do Pinta', addAction: 'trazer', scenes: true };
  var V = { canvas: null, ctx: null, particles: [] };

  function cellX(col) { return LEFT + CELL_W * col + CELL_W / 2; }
  function cellY(row) { return TOP + CELL_H * row + CELL_H / 2; }

  function viewBuild(box) {
    var canvas = el('canvas', 'display:block;max-width:100%;max-height:100%;aspect-ratio:1180/600;touch-action:none', box);
    canvas.width = W;
    canvas.height = H;
    canvas.id = 'tela';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Palco da Cena Viva');
    V.canvas = canvas;
    V.ctx = canvas.getContext('2d');
    return canvas;
  }
  function viewDispose() {}

  var images = {};
  function image(name, frame) {
    var key = name + '#' + frame;
    if (images[key]) return images[key];
    // Uma peça do Molda (de um projeto que voltou ao palco 2D) aparece como o cubo da fileira.
    var url = frame === 2 && READY2[name] ? READY2[name] : thumbUrl(name);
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

  function logical(point) {
    var r = V.canvas.getBoundingClientRect();
    return { x: (point.clientX - r.left) * W / r.width, y: (point.clientY - r.top) * H / r.height };
  }
  function actorPos(a, t) {
    if (P.drag && P.drag.quem === a.quem) return logical(P.drag);
    var at = actorCell(a, t);
    return { x: cellX(at.col), y: cellY(at.row) - at.hop * 70 };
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
    for (var c = 0; c <= COLS; c++) { ctx.moveTo(LEFT + CELL_W * c, TOP); ctx.lineTo(LEFT + CELL_W * c, TOP + CELL_H * ROWS); }
    for (var r = 0; r <= ROWS; r++) { ctx.moveTo(LEFT, TOP + CELL_H * r); ctx.lineTo(LEFT + CELL_W * COLS, TOP + CELL_H * r); }
    ctx.stroke();
    ctx.restore();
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
  function viewCelebrate() {
    V.particles = [];
    var colours = ['#ffd34d', '#ff5a5a', '#4fc3f7', '#2fbf71', '#7b4fd6'];
    for (var i = 0; i < 40; i++)
      V.particles.push({ x: W / 2, y: H / 2, vx: Math.cos(i) * (2 + i % 5), vy: -3 - (i % 7), c: colours[i % colours.length] });
  }
  function drawParticles(ctx, t) {
    if (!P.celebrate) return;
    var age = t - P.celebrate;
    V.particles.forEach(function (q) {
      var x = q.x + q.vx * age / 16, y = q.y + q.vy * age / 16 + 0.0009 * age * age;
      ctx.fillStyle = q.c;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  function viewDraw(t) {
    if (!V.ctx) return;
    var ctx = V.ctx;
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

  function viewActorAt(e) {
    var pt = logical(e), t = now();
    for (var i = P.order.length - 1; i >= 0; i--) {
      var a = P.actors[P.order[i]];
      if (!a.visible && !P.parado) continue;
      var p = actorPos(a, t);
      if (Math.abs(pt.x - p.x) <= CELL_W / 2 && Math.abs(pt.y - p.y) <= CELL_H / 2) return a.quem;
    }
    return null;
  }
  function viewCellAt(point) {
    var pt = logical(point);
    return { col: Math.floor((pt.x - LEFT) / CELL_W), row: Math.floor((pt.y - TOP) / CELL_H) };
  }
`
