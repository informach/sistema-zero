/**
 * Mecânicas de resposta do Jogo de Treino: o jeito de responder em cada rodada. Cada uma é uma
 * função `(raiz, rodada, responder, el)` que desenha os controles e chama `responder(valor)`.
 * As que ainda não têm desenho próprio caem em "tocar na resposta", que sempre funciona.
 *
 * Trecho inserido dentro do IIFE do motor (ES5, sem crase).
 */
export const trainingMechanicsRuntime = `
  var MECH_CSS = [
    '.szm-keys{display:grid;grid-template-columns:repeat(5,minmax(44px,1fr));gap:8px;padding:6px 14px 14px}',
    '.szm-typed{margin:4px auto;min-width:150px;height:64px;border-radius:16px;border:3px solid #4f46e5;background:#fff;display:grid;place-items:center;font-weight:800;font-size:34px;color:#3730a3}',
    '.szm-row{display:flex;gap:10px;justify-content:center;padding:0 14px 16px;flex-wrap:wrap}'
  ];
  (window.__szTreinoExtraCss = window.__szTreinoExtraCss || []).push(MECH_CSS.join('\\n'));

  function answerButton(label, value, round, respond) {
    var b = el('button', 'szt-ans', label);
    b.type = 'button';
    if (round.done) b.className += String(value) === String(round.picked) ? ' ok' : ' no';
    else if ((round.missed || []).some(function (m) { return String(m) === String(value); })) b.className += ' no';
    b.onclick = function () { respond(value); };
    return b;
  }

  /** Tocar na resposta: uma grade de botões com a certa e as erradas embaralhadas. */
  MECH.tocar = function (root, round, respond) {
    var grid = el('div', 'szt-answers');
    grid.setAttribute('aria-label', 'Escolha a resposta');
    (round.choices.length ? round.choices : [round.answer]).forEach(function (v) {
      grid.appendChild(answerButton(pt(v), v, round, respond));
    });
    root.appendChild(grid);
  };

  /** Digitar o número: teclado na tela (e o do computador). */
  function typeKey(round, k) {
    if (round.done || S.paused) return;
    var typed = round.typed || '';
    if (k === 'apagar') round.typed = typed.slice(0, -1);
    else if (k === '-') round.typed = typed.charAt(0) === '-' ? typed.slice(1) : '-' + typed;
    else if (k === '.' || k === ',') {
      if (typed.indexOf('.') === -1) round.typed = (typed === '' || typed === '-' ? typed + '0' : typed) + '.';
    } else if (/^[0-9]$/.test(k) && typed.length < 32) round.typed = typed + k;
    var box = S.root && S.root.querySelector('.szm-typed');
    if (box) {
      box.textContent = typedLabel(round.typed || ' ');
      fitDigits(box);box.setAttribute('aria-label', 'Sua resposta: ' + typedLabel(round.typed || 'vazia'));
    }
  }
  function submitTyped(round, respond) {
    if (!round.typed || round.done || S.paused) return;
    var value = Number(round.typed);
    if (!isFinite(value)) return;
    if (!same(value, round.answer)) round.typed = '';
    respond(value);
  }
  // Um listener só por motor (solto no disposeAll), que sempre lê a rodada da vez.
  function onTypingKey(e) {
    var round = S.current;
    if (!round || S.paused || round.done || round.broken || S.rules.mechanic !== 'digitar') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9.,-]$/.test(e.key)) { e.preventDefault(); typeKey(round, e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); typeKey(round, 'apagar'); }
    else if (e.key === 'Enter') {
      // Com o foco num botão (Conferir, uma tecla), o Enter já vira clique nele: não responde duas vezes.
      if (e.target && e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      submitTyped(round, answer);
    }
  }
  MECH.digitar = function (root, round, respond) {
    var typed = round.typed || '';
    var box = el('div', 'szm-typed', typedLabel(typed || ' '));
    box.setAttribute('aria-label', 'Sua resposta: ' + typedLabel(typed || 'vazia'));
    root.appendChild(box);
    var keys = el('div', 'szm-keys');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', ','].forEach(function (k) {
      var b = el('button', 'szt-ans', k === '-' ? '−' : k);
      b.type = 'button';
      if (k === '-') b.setAttribute('aria-label', 'Trocar o sinal');
      if (k === ',') b.setAttribute('aria-label', 'Vírgula decimal');
      b.onclick = function () { typeKey(round, k); };
      keys.appendChild(b);
    });
    root.appendChild(keys);
    var row = el('div', 'szm-row');
    var del = el('button', 'szt-btn light', 'Apagar');
    del.type = 'button';
    del.onclick = function () { typeKey(round, 'apagar'); };
    var ok = el('button', 'szt-btn', 'Conferir');
    ok.type = 'button';
    ok.onclick = function () { submitTyped(round, respond); };
    row.appendChild(del); row.appendChild(ok);
    root.appendChild(row);
    if (!S.keyListener) {
      S.keyListener = onTypingKey;
      window.addEventListener('keydown', onTypingKey);
    }
  };

  // Ladrilho de um item: cor e forma pelo nome ("círculo vermelho"), número ou texto.
  var COLORS = { vermelho: '#e23b3b', vermelha: '#e23b3b', azul: '#2f6fde', amarelo: '#f4b400', amarela: '#f4b400',
    verde: '#22a06b', roxo: '#7c3aed', roxa: '#7c3aed', laranja: '#f97316', rosa: '#ec4899', preto: '#1b2340', preta: '#1b2340' };
  function tile(text) {
    var t = el('span', 'szm-tile');
    var words = String(text).toLowerCase().split(/\\s+/);
    var color = null, shape = null;
    words.forEach(function (w) {
      if (Object.prototype.hasOwnProperty.call(COLORS, w)) color = COLORS[w];
      if (w.indexOf('círculo') === 0 || w.indexOf('bola') === 0) shape = 'circle';
      else if (w.indexOf('quadrado') === 0) shape = 'square';
      else if (w.indexOf('triângulo') === 0) shape = 'triangle';
    });
    t.setAttribute('aria-label', String(text));
    if (color || shape) {
      var c = color || '#4f46e5';
      var d = el('i', 'szm-shape szm-' + (shape || 'circle'));
      if (shape === 'triangle') d.style.borderBottomColor = c; else d.style.background = c;
      t.appendChild(d);
    } else t.textContent = String(text);
    return t;
  }
  MECH_CSS.push(
    '.szm-tile{min-width:56px;height:56px;border-radius:14px;background:#fff;border:3px solid #3730a3;display:inline-grid;place-items:center;font-weight:800;font-size:22px;padding:0 8px}',
    '.szm-tile.q{border-style:dashed;background:#eef0ff;color:#4f46e5}',
    '.szm-shape{display:block;width:30px;height:30px}',
    '.szm-circle{border-radius:50%}',
    '.szm-triangle{width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-bottom:28px solid #4f46e5;background:none!important}',
    '.szm-train{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;padding:6px 14px}',
    '.szm-boxes{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;padding:6px 14px}',
    '.szm-box{border-radius:16px;border:3px solid #3730a3;background:#ffffffd9;min-height:96px;padding:8px;display:flex;flex-direction:column;gap:6px;font:inherit;cursor:pointer;text-align:left}',
    '.szm-box b{font-size:16px;color:#3730a3}',
    '.szm-box div{display:flex;gap:6px;flex-wrap:wrap}',
    '.szm-pick{outline:4px solid #f4b400;outline-offset:2px}',
    '.szm-grid{display:grid;gap:3px;background:#3730a3;padding:3px;border-radius:12px;margin:4px auto}',
    '.szm-cell{width:clamp(20px,6vw,46px);aspect-ratio:1;background:#eef0ff;border-radius:6px;display:grid;place-items:center;font-size:20px}',
    '.szm-cell.w{background:#55607f}.szm-cell.g{background:#ffe8a3}.szm-cell.r{background:#c9f2dc}',
    '.szm-prog{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:44px;padding:4px 14px}',
    '.szm-cmd{min-width:48px;height:48px;border-radius:14px;border:0;background:#4f46e5;color:#fff;font:inherit;font-weight:800;font-size:22px;box-shadow:0 4px 0 #2e2a8f;cursor:pointer}',
    '.szm-story{margin:6px 14px;border-radius:18px;background:#fff;padding:14px;font-weight:800;font-size:clamp(16px,2.4vw,20px)}',
    '.szm-choice{min-height:52px;border-radius:14px;border:3px solid #c7cdea;background:#fff;font:inherit;font-weight:800;font-size:16px;text-align:left;padding:8px 12px;cursor:pointer;box-shadow:0 4px 0 #b7bedf}'
  );
  MECH_CSS.push('.szm-tile,.szm-story,.szm-choice{color:#1b2340}');
  window.__szTreinoExtraCss[window.__szTreinoExtraCss.length - 1] = MECH_CSS.join('\\n');

  function confirmRow(label, onConfirm, onReset) {
    var row = el('div', 'szm-row');
    if (onReset) {
      var back = el('button', 'szt-btn light', 'Recomeçar');
      back.type = 'button';
      back.onclick = onReset;
      row.appendChild(back);
    }
    var ok = el('button', 'szt-btn', label);
    ok.type = 'button';
    ok.onclick = onConfirm;
    row.appendChild(ok);
    return row;
  }

  /** Completar a sequência: o trem com o "?" no fim e as opções como ladrilhos. */
  MECH.sequencia = function (root, round, respond) {
    var train = el('div', 'szm-train');
    train.setAttribute('aria-label', 'Sequência');
    (round.sequenceItems || []).forEach(function (it) { train.appendChild(tile(it)); });
    var q = el('span', 'szm-tile q', goalReached(round) ? pt(round.answer) : '?');
    train.appendChild(q);
    root.appendChild(train);
    var opts = el('div', 'szt-answers');
    (round.choices.length ? round.choices : [round.answer]).forEach(function (v) {
      var b = answerButton('', v, round, respond);
      b.appendChild(tile(v));
      b.setAttribute('aria-label', pt(v));
      opts.appendChild(b);
    });
    root.appendChild(opts);
  };

  /** Ordenar e conferir: toca do menor para o maior; os tocados vão para as casas. */
  MECH.ordenar = function (root, round, respond) {
    round.order = round.order || [];
    var slots = el('div', 'szm-train');
    var items = round.orderItems || [];
    for (var i = 0; i < items.length; i++) slots.appendChild(el('span', 'szm-tile' + (round.order[i] === undefined ? ' q' : ''), round.order[i] === undefined ? ' ' : round.order[i]));
    root.appendChild(slots);
    var pool = el('div', 'szt-answers');
    items.forEach(function (v) {
      if (round.order.indexOf(v) !== -1) return;
      var b = el('button', 'szt-ans', pt(v));
      b.type = 'button';
      b.onclick = function () { round.order.push(v); render(); };
      pool.appendChild(b);
    });
    root.appendChild(pool);
    if (!round.done && round.order.length === items.length)
      root.appendChild(confirmRow('Conferir', function () {
        var got = round.order.join(',');
        if (!same(got, round.answer)) round.order = [];
        respond(got);
      }, function () { round.order = []; render(); }));
  };


  /**
   * Pôr na reta: cada marca da reta é um botão. São 17 marcas ancoradas na resposta (a resposta é
   * sempre uma delas), de 1 em 1, ou de 0,1 / 0,01 quando a resposta tem casas decimais. Se a
   * resposta não é negativa, a reta não desce abaixo de zero.
   */
  MECH.reta = function (root, round, respond) {
    var a = num(round.answer, 0);
    var text = String(a), dot = text.indexOf('.');
    var places = dot === -1 || text.indexOf('e') !== -1 ? 0 : Math.min(2, text.length - dot - 1);
    var step = Math.pow(10, -places);
    var first = a >= 0 ? -Math.min(8, Math.floor(a / step + 1e-9)) : -8;
    var line = el('div', 'szt-answers');
    line.setAttribute('aria-label', 'Reta numérica: toque no número');
    for (var k = first; k <= first + 16; k++) {
      var v = k === 0 ? a : Number((a + k * step).toFixed(places));
      line.appendChild(answerButton(pt(v), v, round, respond));
    }
    root.appendChild(line);
  };

  /** Montar com peças: junta peças (moedas, blocos) até chegar na resposta. */
  MECH.montar = function (root, round, respond) {
    var pieces = round.buildPieces && round.buildPieces.length ? round.buildPieces : [1, 2, 5, 10];
    round.tray = round.tray || [];
    var tray = el('div', 'szm-train');
    tray.setAttribute('aria-label', 'Peças juntadas: ' + round.tray.map(function(n){return coinLabel(round,n);}).join(', '));
    if (!round.tray.length) tray.appendChild(el('span', 'szm-tile q', ' '));
    round.tray.forEach(function (v) { tray.appendChild(el('span', 'szm-tile', v)); });
    root.appendChild(tray);
    var pal = el('div', 'szt-answers');
    pieces.forEach(function (v) {
      var b = el('button', 'szt-ans', '+' + v);
      b.type = 'button';
      b.setAttribute('aria-label', 'Pôr uma peça de ' + coinLabel(round,v));
      b.onclick = function () { if (!round.done) { round.tray.push(v);soundCue(440,170,.1); render(); } };
      pal.appendChild(b);
    });
    root.appendChild(pal);
    if (!round.done)
      root.appendChild(confirmRow('Conferir', function () {
        var sum = round.tray.reduce(function (s, v) { return s + v; }, 0);
        if (!same(sum, round.answer)) round.tray = [];
        respond(sum);
      }, function () { round.tray.pop(); render(); }));
    if(!round.done)root.lastChild.firstChild.textContent='Tirar a última';
  };

  /** Programar o caminho: monta os comandos e roda o robô na malha. */
  MECH.caminho = function (root, round, respond) {
    var r = round.robot || { rows: 5, cols: 6, start: [1, 1], goal: [5, 6], walls: [], set: 'setas' };
    round.program = round.program || [];
    var pos = round.robotAt || r.start;
    var isWall = function (row, col) { return r.walls.some(function (w) { return w[0] === row && w[1] === col; }); };
    drawPath(root,round,r,pos,isWall);
    var cmds = el('div', 'szm-row');
    var names = { '↑': 'para cima', '↓': 'para baixo', '←': 'para a esquerda', '→': 'para a direita' };
    ['↑', '↓', '←', '→'].forEach(function (c) {
      var b = el('button', 'szm-cmd', c);
      b.type = 'button';
      b.setAttribute('aria-label', 'Andar ' + names[c]);
      b.onclick = function () { editRoute(round,'write',c,render); };
      cmds.appendChild(b);
    });
    if (r.set !== 'setas') {
      var rep = el('button', 'szm-cmd', '×2');
      rep.type = 'button';
      rep.setAttribute('aria-label', 'Repetir o último comando');
      rep.onclick = function () { editRoute(round,'repeat',null,render); };
      cmds.appendChild(rep);
    }
    if (r.set === 'se') {
      var conditional = el('button', 'szm-cmd', 'Se → bloqueado: ↓');
      conditional.type = 'button';
      conditional.style.cssText = 'height:auto;min-height:48px;padding:8px;font-size:16px';
      conditional.setAttribute('aria-label', 'Se houver parede à direita, andar para baixo');
      conditional.onclick = function () {
        editRoute(round,'write','se-parede-direita',render);
      };
      cmds.appendChild(conditional);
    }
    root.appendChild(cmds);
    if (!round.done)
      root.appendChild(confirmRow('Andar', function () {
        if (round.running || !round.program.length) return;
        round.running = true;round.robotAt=null;round.trace=[];round.feedback=null;round.crash=false;round.hitIndex=null;
        var runId = round.robotRunId = (round.robotRunId || 0) + 1;
        var at = r.start.slice(), i = 0;
        var moves = { '↑': [-1, 0], '↓': [1, 0], '←': [0, -1], '→': [0, 1] };
        var step = function () {
          if (round.robotRunId !== runId || round.done) return;
          if (i >= round.program.length) {
            round.running = false;
            var ok = at[0] === r.goal[0] && at[1] === r.goal[1];
            if (!ok) {
 round.cursor=round.program.length;
 round.missText=readyId(S.look.host)==='robo'?'Parei aqui. O que falta para chegar no baú?':'O robô parou aqui. O que falta para chegar no baú?';
 later(function(){if(S.current===round&&round.robotRunId===runId&&!round.done){round.robotAt=null;round.trace=[];render();}},1050);
 }
            else soundCue(450,1080,.22);
            respond(ok ? 'chegou' : 'nao-chegou');
            return;
          }
          var command = round.program[i++];
          if (command === 'se-parede-direita' && at[1] < r.cols && !isWall(at[0], at[1] + 1)) {
            later(step, S.calm ? 120 : 320);
            return;
          }
          var m = command === 'se-parede-direita' ? moves['↓'] : moves[command];
          var next = [at[0] + m[0], at[1] + m[1]];
          if (next[0] < 1 || next[1] < 1 || next[0] > r.rows || next[1] > r.cols || isWall(next[0], next[1])) {
            round.running = false;round.crash=true;round.cursor=round.hitIndex=i-1;
            var edge=!isWall(next[0],next[1]),solo=readyId(S.look.host)==='robo';
            var setting=V.LUGAR[readyId(S.look.scene)],words=V.NO_CAMINHO[setting?setting[2]:'pedra'];
            round.missText=solo?(edge?'Ai! Aqui acaba o chão. Por onde eu passo?':'Ai! Aqui tem '+words[0]+'. Por onde eu passo?'):(edge?'O robô chegou à beira. Por onde ele passa?':'O robô '+words[1]+'. Por onde ele passa?');
            soundCue(155,75,.09);
            respond('bateu');
            later(function(){if(S.current===round&&round.robotRunId===runId&&round.crash){round.crash=false;round.robotAt=null;round.trace=[];render();}},1500);
            return;
          }
          round.trace.push(at.join(','));soundCue(420,270,.07);at = next; round.robotAt = at.slice(); render();
          later(step, S.calm ? 120 : 320);
        };
        render();step();
      }, function () {
        round.robotRunId = (round.robotRunId || 0) + 1;
        round.running = false;
        round.program = [];round.cursor=0; round.robotAt = null;round.trace=[];round.feedback=null;round.crash=false;round.hitIndex=null; render();
      }));
    pathBar(root,round,cmds);
  };


  /** Verdadeiro ou falso: o jogo mostra um valor e a criança diz se é a resposta certa. */
  MECH.vf = function (root, round, respond) {
    var booleanAnswer = typeof round.answer === 'boolean';
    if (round.shown === undefined) {
      var options = round.choices.length ? round.choices : [round.answer];
      round.shown = Math.random() < 0.5 ? round.answer : options[Math.floor(Math.random() * options.length)];
    }
    var truth = booleanAnswer ? round.answer : String(round.shown) === String(round.answer);
    if (!booleanAnswer) root.appendChild(el('div', 'szt-msg', 'A resposta é ' + pt(round.shown) + '?'));
    var row = el('div', 'szt-answers');
    var yes = answerButton('Verdadeiro', truth ? round.answer : '__vf_errado', round, respond);
    var no = answerButton('Falso', truth ? '__vf_errado' : round.answer, round, respond);
    row.appendChild(yes); row.appendChild(no);
    root.appendChild(row);
  };
`
