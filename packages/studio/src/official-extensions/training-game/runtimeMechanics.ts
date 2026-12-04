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
      grid.appendChild(answerButton(String(v), v, round, respond));
    });
    root.appendChild(grid);
  };

  /** Digitar o número: teclado na tela (e o do computador). */
  MECH.digitar = function (root, round, respond) {
    var typed = round.typed || '';
    var box = el('div', 'szm-typed', typed || ' ');
    box.setAttribute('aria-label', 'Sua resposta: ' + (typed || 'vazia'));
    root.appendChild(box);
    var keys = el('div', 'szm-keys');
    var press = function (k) {
      if (round.done) return;
      if (k === 'apagar') round.typed = typed.slice(0, -1);
      else if (typed.length < 6) round.typed = typed + k;
      box.textContent = round.typed || ' ';
      typed = round.typed || '';
    };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach(function (k) {
      var b = el('button', 'szt-ans', k);
      b.type = 'button';
      b.onclick = function () { press(k); };
      keys.appendChild(b);
    });
    root.appendChild(keys);
    var row = el('div', 'szm-row');
    var del = el('button', 'szt-btn light', 'Apagar');
    del.type = 'button';
    del.onclick = function () { press('apagar'); };
    var ok = el('button', 'szt-btn', 'Conferir');
    ok.type = 'button';
    ok.onclick = function () { if (round.typed) respond(Number(round.typed)); };
    row.appendChild(del); row.appendChild(ok);
    root.appendChild(row);
    if (!round.keysBound) {
      round.keysBound = true;
      var onKey = function (e) {
        if (!document.body.contains(box)) { window.removeEventListener('keydown', onKey); return; }
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') press('apagar');
        else if (e.key === 'Enter' && round.typed) respond(Number(round.typed));
      };
      window.addEventListener('keydown', onKey);
    }
  };

  /** Verdadeiro ou falso: o jogo mostra um valor e a criança diz se é a resposta certa. */
  MECH.vf = function (root, round, respond) {
    if (round.shown === undefined) {
      var options = round.choices.length ? round.choices : [round.answer];
      round.shown = Math.random() < 0.5 ? round.answer : options[Math.floor(Math.random() * options.length)];
    }
    var truth = String(round.shown) === String(round.answer);
    root.appendChild(el('div', 'szt-msg', 'A resposta é ' + round.shown + '?'));
    var row = el('div', 'szt-answers');
    var yes = answerButton('Verdadeiro', truth ? round.answer : '__vf_errado', round, respond);
    var no = answerButton('Falso', truth ? '__vf_errado' : round.answer, round, respond);
    row.appendChild(yes); row.appendChild(no);
    root.appendChild(row);
  };
`
