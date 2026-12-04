/**
 * Peças de matemática do Jogo de Treino: desenham a pergunta da rodada (grupos iguais, quadro
 * de dez, reta numérica…). Cada peça é uma função `(palco, peça, arteDoObjeto, ART)`, onde
 * `peça = { kind, a, b }` vem do bloco "Mostrar com ⟨peça⟩ usando ⟨a⟩ e ⟨b⟩".
 *
 * Trecho inserido dentro do IIFE do motor (ES5, sem crase): usa `el` e `num`, definidos lá.
 * Cada peça tem rótulo para o leitor de tela, porque o desenho sozinho não diz o número.
 */
export const trainingPiecesRuntime = `
  var PIECE_CSS = [
    '.szp-group{width:min(30%,150px);aspect-ratio:1.15;background:#c98b4e;border-radius:10px 10px 26px 26px;border:3px solid #8f5a2b;display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:3px;padding:8px;align-content:center}',
    '.szp-item{aspect-ratio:1;display:block}',
    '.szp-frame{display:grid;grid-template-columns:repeat(5,minmax(36px,64px));gap:4px;background:#3730a3;padding:4px;border-radius:12px}',
    '.szp-cell{aspect-ratio:1;background:#eef0ff;border-radius:8px;padding:6px}',
    '.szp-number{font-weight:800;font-size:clamp(48px,10vw,110px);line-height:1;background:#ffffffd9;border-radius:24px;padding:10px 28px}',
    '.szp-line{position:relative;width:min(92%,640px);height:110px}',
    '.szp-axis{position:absolute;left:0;right:0;top:64px;height:4px;background:#1b2340;border-radius:2px}',
    '.szp-tick{position:absolute;top:56px;width:3px;height:20px;background:#1b2340;transform:translateX(-50%)}',
    '.szp-num{position:absolute;top:80px;font-weight:800;font-size:15px;transform:translateX(-50%)}',
    '.szp-mark{position:absolute;top:22px;width:34px;height:34px;transform:translateX(-50%)}',
    '.szp-jump{position:absolute;top:18px;height:46px;border:3px dashed #4f46e5;border-bottom:0;border-radius:80px 80px 0 0}'
  ];
  (window.__szTreinoExtraCss = window.__szTreinoExtraCss || []).push(PIECE_CSS.join('\\n'));

  function labelled(node, text) {
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', text);
    return node;
  }
  function item(objectArt, ART) {
    var it = el('i', 'szp-item');
    ART.paint(it, objectArt, '');
    it.removeAttribute('role');
    it.removeAttribute('aria-label');
    return it;
  }

  /** a grupos com b itens em cada. */
  PIECE.grupos = function (stage, piece, objectArt, ART) {
    var groups = Math.max(0, Math.min(12, Math.round(num(piece.a, 0))));
    var each = Math.max(0, Math.min(12, Math.round(num(piece.b, 0))));
    var wrap = labelled(el('div'), groups + ' grupos com ' + each + ' em cada');
    wrap.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;justify-content:center;width:100%';
    for (var g = 0; g < groups; g++) {
      var box = el('div', 'szp-group');
      box.style.setProperty('--cols', String(each > 4 ? 3 : 2));
      for (var i = 0; i < each; i++) box.appendChild(item(objectArt, ART));
      wrap.appendChild(box);
    }
    stage.appendChild(wrap);
  };

  /** Quadro de dez com a fichas (b quadros, se precisar de mais de um). */
  PIECE.quadroDez = function (stage, piece, objectArt, ART) {
    var count = Math.max(0, Math.min(40, Math.round(num(piece.a, 0))));
    var frames = Math.max(1, Math.ceil(count / 10));
    var wrap = labelled(el('div'), count + ' fichas no quadro de dez');
    wrap.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;justify-content:center';
    for (var f = 0; f < frames; f++) {
      var frame = el('div', 'szp-frame');
      for (var c = 0; c < 10; c++) {
        var cell = el('i', 'szp-cell');
        if (f * 10 + c < count) cell.appendChild(item(objectArt, ART));
        frame.appendChild(cell);
      }
      wrap.appendChild(frame);
    }
    stage.appendChild(wrap);
  };

  /** Reta numérica: começa em a e dá um salto de b (marca onde o salto termina com "?"). */
  PIECE.reta = function (stage, piece) {
    var start = num(piece.a, 0), jump = num(piece.b, 1);
    var lo = Math.min(start, start + jump), hi = Math.max(start, start + jump);
    var min = Math.floor(lo - 2), max = Math.ceil(hi + 2);
    if (max - min > 20) { min = Math.floor(lo); max = Math.ceil(hi); }
    var span = Math.max(1, max - min);
    var pos = function (v) { return ((v - min) / span) * 100 + '%'; };
    var line = labelled(el('div', 'szp-line'), 'Reta numérica: começa em ' + start + ' e salta ' + jump);
    line.appendChild(el('i', 'szp-axis'));
    var stepLabel = span > 12 ? Math.ceil(span / 10) : 1;
    for (var v = min; v <= max; v++) {
      var t = el('i', 'szp-tick');
      t.style.left = pos(v);
      line.appendChild(t);
      if ((v - min) % stepLabel === 0) {
        var n = el('span', 'szp-num', v);
        n.style.left = pos(v);
        line.appendChild(n);
      }
    }
    var arc = el('i', 'szp-jump');
    arc.style.left = pos(lo);
    arc.style.width = ((hi - lo) / span) * 100 + '%';
    line.appendChild(arc);
    var mark = el('i', 'szp-mark');
    mark.style.left = pos(start);
    mark.innerHTML = '<svg viewBox="0 0 34 34"><ellipse cx="17" cy="20" rx="15" ry="12" fill="#22a06b"/><circle cx="11" cy="12" r="5" fill="#22a06b"/><circle cx="23" cy="12" r="5" fill="#22a06b"/><circle cx="11" cy="12" r="2" fill="#1b2340"/><circle cx="23" cy="12" r="2" fill="#1b2340"/></svg>';
    line.appendChild(mark);
    stage.appendChild(line);
  };

  /** Só o número (ou a conta escrita): o padrão quando a peça não tem desenho. */
  PIECE.numero = function (stage, piece) {
    var text = piece.b === undefined || piece.b === '' || piece.b === null
      ? String(piece.a)
      : String(piece.a) + ' e ' + String(piece.b);
    stage.appendChild(labelled(el('div', 'szp-number', text), text));
  };
`
