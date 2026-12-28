import { cenaFaces2DSource } from './runtimeFaces2D'

/**
 * A vista 2D da Cena Viva (prancha P1), injetada na casca (`runtimeStage.ts`): o cenário, a
 * grade tracejada de 6 × 4 sobre o cenário inteiro de 1180 × 600 (canvas "Cena Viva: blocos e
 * palco redesenhados", 15/12/2026; a casa do escolhido com o contorno dourado), afastada das
 * bordas do painel escuro, os personagens (artes prontas e desenhos do Pinta,
 * com o segundo quadro da folha), as expressões, a luz da cena e a festa do fim, num
 * canvas desenhado pelo laço do Jogo 2D (`SZGame2D.loadImage`).
 *
 * Regras do texto: JS ES5, SEM crase nem interpolação.
 */
export const cenaView2DSource = `
  ${cenaFaces2DSource}
  var W = 1180, H = 600, LEFT = 0, TOP = 0, CELL_W = W / 6, CELL_H = H / 4;
  var VIEW = { kind: '2d' };
  var V = { canvas: null, ctx: null, particles: [] };

  function cellX(col) { return LEFT + CELL_W * col + CELL_W / 2; }
  function cellY(row) { return TOP + CELL_H * row + CELL_H / 2; }

  function viewBuild(box) {
    var canvas = el('canvas', veste('__tela', 'display:block;max-width:90%;max-height:90%;aspect-ratio:1180/600;border-radius:6px;touch-action:none'), box);
    canvas.width = W;
    canvas.height = H;
    canvas.id = 'tela';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Palco');
    V.canvas = canvas;
    V.ctx = canvas.getContext('2d');
    return canvas;
  }
  function viewDispose() {}

  var images = {};
  function image(name, frame, expression) {
    var key = name + '#' + frame + (expression || '');
    if (images[key]) return images[key];
    // Uma peça do Molda (de um projeto que voltou ao palco 2D) aparece como o cubo da fileira.
    var url = frame === 2 && READY2[name] ? READY2[name] : thumbUrl(name);
    if (url && expression) url = expressionUrl(url, name, frame, expression);
    images[key] = url ? G.loadImage(url) : null;
    return images[key];
  }


  function logical(point) {
    var r = V.canvas.getBoundingClientRect();
    return { x: (point.clientX - r.left) * W / r.width, y: (point.clientY - r.top) * H / r.height };
  }
  function actorPos(a, t) {
    if (P.drag && P.drag.quem === a.quem) return logical(P.drag);
    var at = actorCell(a, t);
    // O encontro ocupa uma única casa lógica, com uma metade para cada rosto.
    var dx = 0;
    if (a.pair && P.actors[a.pair].visible && a.visible && !P.parado) {
      var other = actorCell(P.actors[a.pair],t);
      dx = a.side * 47 * Math.max(0,1-Math.abs(at.col-other.col)-Math.abs(at.row-other.row));
    }
    return { x: cellX(at.col) + dx, y: cellY(at.row) - at.hop * 70, split: dx };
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
  function box(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  /** A2: a grade tracejada (as casas sem caixa, como no canvas); a casa do escolhido, dourada. */
  function drawGrid(ctx) {
    var chosen = P.parado && P.actors[P.escolhido] && !P.drag ? P.actors[P.escolhido] : null;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([11, 11]);
    ctx.beginPath();
    for (var c = 1; c < COLS; c++) { ctx.moveTo(LEFT + CELL_W * c, TOP); ctx.lineTo(LEFT + CELL_W * c, TOP + CELL_H * ROWS); }
    for (var r = 1; r < ROWS; r++) { ctx.moveTo(LEFT, TOP + CELL_H * r); ctx.lineTo(LEFT + CELL_W * COLS, TOP + CELL_H * r); }
    ctx.rect(LEFT + 2, TOP + 2, CELL_W * COLS - 4, CELL_H * ROWS - 4);
    ctx.stroke();
    ctx.setLineDash([]);
    if (chosen) {
      box(ctx, LEFT + CELL_W * chosen.col + 4, TOP + CELL_H * chosen.row + 4, CELL_W - 8, CELL_H - 8, 11);
      ctx.fillStyle = 'rgba(255,192,46,0.12)';
      ctx.fill();
      ctx.strokeStyle = '#ffc02e';
      ctx.lineWidth = 6.5;
      ctx.stroke();
    }
    // A7: arrastando, a casa de onde saiu fica tracejada e a de destino acende em verde.
    if (P.drag) {
      var from = P.actors[P.drag.quem];
      if (from) {
        box(ctx, LEFT + CELL_W * from.col + 7, TOP + CELL_H * from.row + 7, CELL_W - 14, CELL_H - 14, 14);
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      var at = viewCellAt(P.drag), dc = Math.max(0, Math.min(COLS - 1, at.col)), dr = Math.max(0, Math.min(ROWS - 1, at.row));
      box(ctx, LEFT + CELL_W * dc + 5, TOP + CELL_H * dr + 5, CELL_W - 10, CELL_H - 10, 16);
      ctx.fillStyle = 'rgba(34,197,94,0.45)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    // F6: o rastro, pontinhos nas casas por onde cada um passou (os mais antigos, mais claros).
    P.order.forEach(function (name) {
      (P.actors[name].trail || []).forEach(function (q, i, all) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.5 * (i + 1) / all.length) + ')';
        ctx.beginPath();
        ctx.arc(cellX(q.col), cellY(q.row) + 40, 13, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.restore();
  }
  function drawActor(ctx, a, t) {
    if (!a.visible && !(P.drag && P.drag.quem === a.quem)) return;
    // A7: quem é arrastado fica um pouco maior (levantado do chão).
    var lift = P.drag && P.drag.quem === a.quem ? 1.15 : 1;
    var p = actorPos(a, t), size = 110 * a.size * lift;
    // A5: parado, um balanço leve (menos movimento: nenhum).
    if (P.parado && !STILL && !(P.drag && P.drag.quem === a.quem)) p = { x: p.x, y: p.y + Math.sin(t / 420 + a.col * 1.7 + a.row) * 3 };
    var faceKey = a.face && FACES[a.face] ? a.face : '';
    var integrated = faceKey && ((READY[a.quem] && FEATURES[a.quem.slice(7)]) || (a.quem === 'zappy' && officialZappy()));
    var handle = image(a.quem, a.frame, integrated ? faceKey : '');
    if (integrated && (!handle || !handle.loaded)) handle = image(a.quem, a.frame);
    var img = handle && handle.loaded ? handle.img : null;
    ctx.save();
    if (!a.visible) ctx.globalAlpha = 0.35;
    else if (!P.light && a.quem === 'pronta:lampada') ctx.globalAlpha = 0.6;
    // A2: a sombra no chão da casa.
    ctx.fillStyle = 'rgba(8,16,40,0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 48 * a.size, 46 * a.size, 10 * a.size, 0, 0, Math.PI * 2);
    ctx.fill();
    if (img) {
      var rect = frameRect(a.quem, a.frame, img, faceKey);
      var sw = rect ? rect.sw : img.naturalWidth, sh = rect ? rect.sh : img.naturalHeight;
      // A5: a figura ocupa a casa (até 70% da largura e 72% da altura, com a grade no cenário inteiro).
      var scale = Math.min(CELL_W * 0.7 / sw, CELL_H * 0.72 / sh) * a.size * lift, dw = sw * scale, dh = sh * scale;
      // A expressão já faz parte do desenho e acompanha a pose e o espelho.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(poseTilt(a, rect));
      if (a.flip) ctx.scale(-1, 1);
      if (rect) ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, -dw / 2, -dh / 2, dw, dh);
      else ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size / 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Desenhos livres do Pinta e peças sem rosto não têm olhos ou boca mapeados.
    if (faceKey && !integrated && !(rect && rect.hasFace)) {
      var face = G.loadImage(FACES[a.face]);
      var bx = p.x + size * 0.38, by = p.y - size * 0.42, br = 24;
      ctx.fillStyle = '#7b4fd6';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      if (face && face.loaded && face.img) ctx.drawImage(face.img, bx - 18, by - 18, 36, 36);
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
    // No escuro, preserve a luz de recorte dos personagens para a criança achar onde tocar.
    if (!P.light) {
      ctx.fillStyle = 'rgba(5,10,30,0.4)';
      ctx.fillRect(0, 0, W, H);
    }
    P.frente.forEach(function (name) {
      if (!P.drag || P.drag.quem !== name) drawActor(ctx, P.actors[name], t);
    });
    if (P.drag) drawActor(ctx, P.actors[P.drag.quem], t);
    if (!P.light) {
      ctx.fillStyle = 'rgba(5,10,30,0.25)';
      ctx.fillRect(0, 0, W, H);
    }
    P.frente.forEach(function (name) {
      var a = P.actors[name], p = actorPos(a, t);
      if (a.visible) drawActing(ctx, a, p.x, p.y, 62 * a.size);
    });
    drawParticles(ctx, t);
  }

  function viewActorAt(e) {
    var pt = logical(e), t = now();
    for (var i = P.frente.length - 1; i >= 0; i--) {
      var a = P.actors[P.frente[i]];
      if (!a.visible && !P.parado) continue;
      var p = actorPos(a, t);
      if (p.split && (pt.x - cellX(a.col)) * p.split < 0) continue;
      if (Math.abs(pt.x - p.x) <= CELL_W / 2 && Math.abs(pt.y - p.y) <= CELL_H / 2) {
        // Parado, a miniatura permite pegar até uma figura inteiramente coberta.
        var chosen = P.parado && P.actors[P.escolhido];
        return chosen && chosen.col === a.col && chosen.row === a.row ? chosen.quem : a.quem;
      }
    }
    return null;
  }
  function viewCellAt(point) {
    var pt = logical(point);
    return { col: Math.floor((pt.x - LEFT) / CELL_W), row: Math.floor((pt.y - TOP) / CELL_H) };
  }
`
