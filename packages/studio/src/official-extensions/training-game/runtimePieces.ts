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
    '.szp-group{width:min(30%,150px);aspect-ratio:1.15;background:#c98b4e;border-radius:10px 10px 26px 26px;border:3px solid #8f5a2b;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:3px;padding:8px;align-content:center}',
    '.szp-item{aspect-ratio:1;display:block;min-width:0;min-height:0}',
    '.szp-frame{display:grid;grid-template-columns:repeat(5,minmax(36px,64px));gap:4px;background:#3730a3;padding:4px;border-radius:12px}',
    '.szp-cell{aspect-ratio:1;background:#eef0ff;border-radius:8px;padding:6px}',
    '.szp-number{font-weight:800;font-size:clamp(48px,10vw,110px);line-height:1;background:#ffffffd9;border-radius:24px;padding:10px 28px}',
    '.szp-line{position:relative;width:min(92%,640px);height:110px;color:#1b2340;background:#fff;border-radius:14px}',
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
  function whole(n, max) { return isFinite(n) && n >= 0 && Math.floor(n) === n && n <= max; }
  function summary(stage, text) {
    var node = labelled(el('div', 'szp-summary', text), text);
    node.style.cssText = 'max-width:100%;padding:14px;border-radius:16px;background:#fff;color:#1b2340;font-weight:800;text-align:center;overflow-wrap:anywhere';
    stage.appendChild(node);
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
    var groups = num(piece.a, NaN), each = num(piece.b, NaN);
    if (!whole(groups, 12) || !whole(each, 12))
      return summary(stage, String(piece.a) + ' grupos com ' + String(piece.b) + ' em cada · representação numérica');
    var wrap = labelled(el('div'), groups + ' grupos com ' + each + ' em cada');
    wrap.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;justify-content:center;width:100%';
    for (var g = 0; g < groups; g++) {
      var box = el('div', 'szp-group');
      box.style.setProperty('--cols', String(each > 9 ? 4 : each > 4 ? 3 : 2));
      for (var i = 0; i < each; i++) box.appendChild(item(objectArt, ART));
      wrap.appendChild(box);
    }
    stage.appendChild(wrap);
  };

  /** Quadro de dez com a fichas (b quadros, se precisar de mais de um). */
  PIECE.quadroDez = function (stage, piece, objectArt, ART) {
    var count = num(piece.a, NaN);
    if (!whole(count, 40)) return summary(stage, String(piece.a) + ' fichas · representação numérica');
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
    // Intervalo grande (reta de 0 a um milhão): versão resumida, com no máximo 11 marcas, todas
    // com número; senão, uma marca por número, como antes.
    var tickStep = span > 20 ? Math.ceil(span / 10) : 1;
    var stepLabel = tickStep === 1 && span > 12 ? Math.ceil(span / 10) : 1;
    var marks = [];
    for (var k = 0; k * tickStep <= span; k++) marks.push(min + k * tickStep);
    if (tickStep > 1 && marks[marks.length - 1] !== max) marks.push(max);
    marks.forEach(function (v, idx) {
      var t = el('i', 'szp-tick');
      t.style.left = pos(v);
      line.appendChild(t);
      if (idx % stepLabel === 0) {
        var n = el('span', 'szp-num', v);
        n.style.left = pos(v);
        line.appendChild(n);
      }
    });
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

  PIECE_CSS.push(
    '.szp-rack{display:flex;flex-direction:column;gap:6px;background:#8f5a2b;padding:10px;border-radius:14px}',
    '.szp-bead{width:clamp(18px,3.4vw,28px);aspect-ratio:1;border-radius:50%;display:inline-block}',
    '.szp-row{display:flex;gap:3px;align-items:center}',
    '.szp-flat{width:90px;height:90px;background:#f4b400;border:2px solid #b07d00;border-radius:4px}',
    '.szp-rod{width:14px;height:90px;background:#2f6fde;border:2px solid #1d4ea3;border-radius:3px}',
    '.szp-unit{width:14px;height:14px;background:#e23b3b;border:2px solid #a12020;border-radius:3px}',
    '.szp-many{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:18px}',
    '.szp-coin{width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe28a,#d4a017 70%);border:3px solid #a67c00;display:grid;place-items:center;font-weight:800;font-size:13px;color:#5a4200}',
    '.szp-note{width:104px;height:56px;border-radius:8px;background:#a8d5ba;border:3px solid #4f8a65;display:grid;place-items:center;font-weight:800;color:#24543a}',
    '.szp-bar{width:min(90%,480px);height:54px;display:flex;border:3px solid #3730a3;border-radius:10px;overflow:hidden;background:#fff}',
    '.szp-bar i{flex:1;border-right:2px solid #3730a3}.szp-bar i:last-child{border-right:0}.szp-bar i.on{background:#4f46e5}',
    '.szp-plane{position:relative;width:min(80%,320px);aspect-ratio:1.3;background-color:#fff;border-left:3px solid #1b2340;border-bottom:3px solid #1b2340}',
    '.szp-dot{position:absolute;width:18px;height:18px;border-radius:50%;background:#e23b3b;border:3px solid #fff;box-shadow:0 0 0 2px #e23b3b;transform:translate(-50%,50%)}',
    '.szp-bars{display:flex;align-items:flex-end;gap:14px;height:180px;padding:0 16px;border-bottom:3px solid #1b2340}',
    '.szp-bars div{width:46px;border-radius:8px 8px 0 0;display:flex;justify-content:center;color:#fff;font-weight:800;padding-top:4px}',
    '.szp-wheel{width:min(46vw,200px);aspect-ratio:1;border-radius:50%;border:4px solid #1b2340}',
    '.szp-cards{display:flex;gap:8px}.szp-card{width:52px;height:70px;border-radius:10px;border:3px solid #3730a3;display:grid;place-items:center;font-weight:800;font-size:26px;background:#fff}.szp-card.on{background:#3730a3;color:#fff}',
    '.szp-scale{display:flex;flex-direction:column;align-items:center}',
    '.szp-beam{width:min(80%,320px);height:10px;background:#55607f;border-radius:5px}',
    '.szp-pans{display:flex;justify-content:space-between;width:min(84%,340px)}',
    '.szp-pan{min-width:110px;min-height:60px;border-radius:0 0 60px 60px;background:#ffffffd9;border:3px solid #55607f;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:24px;padding:6px}',
    '.szp-clock{position:relative;width:min(44vw,190px);aspect-ratio:1;border-radius:50%;background:#fff;border:5px solid #1b2340}',
    '.szp-hand{position:absolute;left:50%;bottom:50%;width:6px;margin-left:-3px;border-radius:3px;background:#1b2340;transform-origin:50% 100%}'
  );
  PIECE_CSS.push('.szp-number,.szp-card,.szp-pan{color:#1b2340}.szp-card.on{color:#fff}');
  window.__szTreinoExtraCss[window.__szTreinoExtraCss.length - 1] = PIECE_CSS.join('\\n');

  var BEAD_COLORS = ['#e23b3b', '#fff'];
  /** Contas (rekenrek): a contas em fileiras de dez, cinco vermelhas e cinco brancas. */
  PIECE.contas = function (stage, piece) {
    var count = num(piece.a, NaN);
    if (!whole(count, 100)) return summary(stage, String(piece.a) + ' contas · representação numérica');
    var rack = labelled(el('div', 'szp-rack'), count + ' contas');
    for (var r = 0; r < Math.max(1, Math.ceil(count / 10)); r++) {
      var row = el('div', 'szp-row');
      for (var i = 0; i < 10; i++) {
        var bead = el('i', 'szp-bead');
        var on = r * 10 + i < count;
        bead.style.background = on ? BEAD_COLORS[i < 5 ? 0 : 1] : 'transparent';
        bead.style.border = on ? '2px solid #00000033' : '2px dashed #ffffff55';
        row.appendChild(bead);
      }
      rack.appendChild(row);
    }
    stage.appendChild(rack);
  };

  /** Base dez: placas de cem, barras de dez e cubinhos. */
  PIECE.baseDez = function (stage, piece) {
    var n = num(piece.a, NaN);
    if (!whole(n, 999)) return summary(stage, String(piece.a) + ' em base dez · representação numérica');
    var wrap = labelled(el('div'), n + ' em base dez');
    wrap.style.cssText = 'display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;justify-content:center';
    var add = function (count, cls) { for (var i = 0; i < count; i++) wrap.appendChild(el('i', cls)); };
    add(Math.floor(n / 100), 'szp-flat');
    add(Math.floor((n % 100) / 10), 'szp-rod');
    add(n % 10, 'szp-unit');
    stage.appendChild(wrap);
  };

  /**
   * Dinheiro em real: decompõe o valor em cédulas e moedas. Com mais de 30 peças, mostra uma de
   * cada tipo com a quantidade ("R$ 20 × 50000"), em vez de desenhar milhares de cédulas.
   */
  var MONEY = [[2000, 'R$ 20', 'szp-note'], [1000, 'R$ 10', 'szp-note'], [500, 'R$ 5', 'szp-note'], [200, 'R$ 2', 'szp-note'],
    [100, 'R$1', 'szp-coin'], [50, '50¢', 'szp-coin'], [25, '25¢', 'szp-coin'], [10, '10¢', 'szp-coin'], [5, '5¢', 'szp-coin'], [1, '1¢', 'szp-coin']];
  PIECE.dinheiro = function (stage, piece) {
    var cents = Math.max(0, Math.round(num(piece.a, 0) * 100));
    var wrap = labelled(el('div'), 'R$ ' + (cents / 100).toFixed(2).replace('.', ','));
    wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center';
    var counts = [], total = 0;
    MONEY.forEach(function (m) {
      var n = Math.floor(cents / m[0]);
      cents -= n * m[0];
      counts.push(n);
      total += n;
    });
    MONEY.forEach(function (m, i) {
      if (!counts[i]) return;
      if (total <= 30) {
        for (var j = 0; j < counts[i]; j++) wrap.appendChild(el('span', m[2], m[1]));
        return;
      }
      var many = el('span', 'szp-many');
      many.appendChild(el('span', m[2], m[1]));
      many.appendChild(el('b', '', '× ' + counts[i]));
      wrap.appendChild(many);
    });
    stage.appendChild(wrap);
  };

  /** Relógio de ponteiros: a horas e b minutos. */
  PIECE.relogio = function (stage, piece) {
    var h = ((Math.round(num(piece.a, 0)) % 12) + 12) % 12, m = ((Math.round(num(piece.b, 0)) % 60) + 60) % 60;
    var clock = labelled(el('div', 'szp-clock'), 'Relógio: ' + h + ' horas e ' + m + ' minutos');
    var hand = function (len, deg, w) {
      var d = el('i', 'szp-hand');
      d.style.height = len + '%';
      d.style.width = w + 'px';
      d.style.transform = 'rotate(' + deg + 'deg)';
      clock.appendChild(d);
    };
    hand(28, (h + m / 60) * 30, 8);
    hand(40, m * 6, 5);
    stage.appendChild(clock);
  };

  /** Barra de fração: b partes, a pintadas. */
  PIECE.fracao = function (stage, piece) {
    var parts = num(piece.b, NaN), on = num(piece.a, NaN);
    if (!whole(parts, 24) || parts < 1 || !whole(on, parts))
      return summary(stage, 'Fração: ' + String(piece.a) + '/' + String(piece.b) + ' · representação numérica');
    var bar = labelled(el('div', 'szp-bar'), on + ' de ' + parts + ' partes pintadas');
    for (var i = 0; i < parts; i++) bar.appendChild(el('i', i < on ? 'on' : ''));
    stage.appendChild(bar);
  };

  /** Balança: a de um lado e "?" (ou b) do outro. */
  PIECE.balanca = function (stage, piece) {
    var right = piece.b === undefined || piece.b === null || piece.b === '' ? '?' : String(piece.b);
    var scale = labelled(el('div', 'szp-scale'), 'Balança: ' + piece.a + ' de um lado e ' + right + ' do outro');
    scale.appendChild(el('i', 'szp-beam'));
    var pans = el('div', 'szp-pans');
    pans.appendChild(el('div', 'szp-pan', piece.a));
    pans.appendChild(el('div', 'szp-pan', right));
    scale.appendChild(pans);
    stage.appendChild(scale);
  };

  /** Malha: a linhas por b colunas, para contar a área. */
  PIECE.malha = function (stage, piece) {
    var rows = num(piece.a, NaN), cols = num(piece.b, NaN);
    if (!whole(rows, 12) || !whole(cols, 12) || rows < 1 || cols < 1)
      return summary(stage, String(piece.a) + ' linhas e ' + String(piece.b) + ' colunas · representação numérica');
    var grid = labelled(el('div', 'szp-frame'), rows + ' linhas e ' + cols + ' colunas');
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(18px, 40px))';
    for (var i = 0; i < rows * cols; i++) grid.appendChild(el('i', 'szp-cell'));
    stage.appendChild(grid);
  };

  /** Plano cartesiano (primeiro quadrante): o ponto (a, b). */
  PIECE.plano = function (stage, piece) {
    var x = num(piece.a, NaN), y = num(piece.b, NaN);
    if (!isFinite(x) || !isFinite(y) || x < 0 || x > 10 || y < 0 || y > 10)
      return summary(stage, 'Ponto no plano: x ' + String(piece.a) + ', y ' + String(piece.b) + ' · representação numérica');
    var plane = labelled(el('div', 'szp-plane'), 'Ponto no plano: x ' + x + ', y ' + y);
    plane.style.backgroundImage = 'linear-gradient(#dfe4f5 1px, transparent 1px), linear-gradient(90deg, #dfe4f5 1px, transparent 1px)';
    plane.style.backgroundSize = '10% 10%';
    var dot = el('i', 'szp-dot');
    dot.style.left = x * 10 + '%';
    dot.style.bottom = y * 10 + '%';
    plane.appendChild(dot);
    stage.appendChild(plane);
  };

  /** Formas: a lista de formas separadas por vírgula (ou a forma de a lados). */
  PIECE.formas = function (stage, piece) {
    var wrap = labelled(el('div'), 'Formas: ' + piece.a);
    wrap.style.cssText = 'display:flex;gap:14px;flex-wrap:wrap;justify-content:center';
    var sides = num(piece.a, NaN);
    if (isFinite(sides) && (!whole(sides, 24) || sides < 3))
      return summary(stage, 'Forma com ' + String(piece.a) + ' lados · representação numérica');
    if (isFinite(sides) && sides >= 3) {
      var pts = [];
      for (var i = 0; i < sides; i++) {
        var ang = (Math.PI * 2 * i) / sides - Math.PI / 2;
        pts.push((50 + 42 * Math.cos(ang)).toFixed(1) + ',' + (50 + 42 * Math.sin(ang)).toFixed(1));
      }
      var box = el('i');
      box.style.cssText = 'width:140px;height:140px;display:block';
      box.innerHTML = '<svg viewBox="0 0 100 100"><polygon points="' + pts.join(' ') + '" fill="#4f46e5" stroke="#312e81" stroke-width="3"/></svg>';
      wrap.appendChild(box);
    } else String(piece.a).split(',').forEach(function (name) { wrap.appendChild(tile(name.trim())); });
    stage.appendChild(wrap);
  };

  /** Gráfico de colunas: "rótulo: valor" separados por vírgula em a. */
  PIECE.grafico = function (stage, piece) {
    var data = String(piece.a).split(',').map(function (pair) {
      var p = pair.split(':');
      return { label: (p[0] || '').trim(), value: num(p[1], 0) };
    }).filter(function (d) { return d.label; });
    var max = data.reduce(function (m, d) { return Math.max(m, d.value); }, 1);
    var colors = ['#e23b3b', '#f4b400', '#7c3aed', '#22a06b', '#2f6fde', '#ec4899'];
    var wrap = labelled(el('div'), 'Gráfico: ' + data.map(function (d) { return d.label + ' ' + d.value; }).join(', '));
    var bars = el('div', 'szp-bars');
    var labels = el('div');
    labels.style.cssText = 'display:flex;gap:14px;padding:4px 16px 0;font-weight:800;font-size:13px';
    data.forEach(function (d, i) {
      var b = el('div', '', d.value);
      b.style.height = Math.max(8, (d.value / max) * 160) + 'px';
      b.style.background = colors[i % colors.length];
      bars.appendChild(b);
      var l = el('span', '', d.label);
      l.style.cssText = 'width:46px;text-align:center';
      labels.appendChild(l);
    });
    wrap.appendChild(bars);
    wrap.appendChild(labels);
    stage.appendChild(wrap);
  };

  /** Roleta: as cores separadas por vírgula em a (cada cor é uma parte igual). */
  PIECE.roleta = function (stage, piece) {
    var parts = String(piece.a).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) parts = ['vermelho', 'azul'];
    var step = 100 / parts.length;
    var stops = parts.map(function (name, i) {
      var key = name.toLowerCase();
      return (Object.prototype.hasOwnProperty.call(COLORS, key) ? COLORS[key] : '#c7cdea') + ' ' + (i * step) + '% ' + ((i + 1) * step) + '%';
    });
    var wheel = labelled(el('div', 'szp-wheel'), 'Roleta com ' + parts.join(', '));
    wheel.style.background = 'conic-gradient(' + stops.join(', ') + ')';
    stage.appendChild(wheel);
  };

  /** Cartões binários: o número a em b cartões (8, 4, 2, 1…). */
  PIECE.binario = function (stage, piece) {
    var n = num(piece.a, NaN);
    var bits = Math.max(1, Math.min(8, Math.round(num(piece.b, 4))));
    if (!whole(n, Math.pow(2, bits) - 1))
      return summary(stage, 'Número ' + String(piece.a) + ': não cabe em ' + bits + ' cartões binários.');
    var wrap = labelled(el('div', 'szp-cards'), 'Cartões binários do número ' + n);
    for (var i = bits - 1; i >= 0; i--) {
      var on = (n >> i) & 1;
      wrap.appendChild(el('span', 'szp-card' + (on ? ' on' : ''), on ? '1' : '0'));
    }
    stage.appendChild(wrap);
  };

  /** Só o número (ou a conta escrita): o padrão quando a peça não tem desenho. */
  PIECE.numero = function (stage, piece) {
    var text = piece.b === undefined || piece.b === '' || piece.b === null
      ? String(piece.a)
      : String(piece.a) + ' e ' + String(piece.b);
    stage.appendChild(labelled(el('div', 'szp-number', text), text));
  };
`
