import { buildProjectRunContextRuntime } from '#extensions'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { exerciseRuntime } from './exercises'
import { trainingArtRuntime } from './runtimeArt'
import { trainingMechanicsRuntime } from './runtimeMechanics'
import { trainingPiecesRuntime } from './runtimePieces'
import { frameCss, visualRuntime } from './visual/frame'

/**
 * Motor do Jogo de Treino: `window.SZTreino`, em DOM (botões de verdade, leitor de tela e
 * teclado de graça), injetado na prévia isolada quando a extensão está instalada.
 *
 * O projeto registra o jogo com `SZTreino.jogo({ visual, regra, rodadas })`. O motor roda a
 * aparência e as rodadas uma vez e chama a REGRA a cada rodada: é ali que a criança sorteia os
 * números, faz a pergunta e diz qual é a resposta certa.
 *
 * Regras deste arquivo (as mesmas dos outros motores):
 * - string de JS ES5, SEM crase nem interpolação: texto dinâmico é concatenado com '+';
 * - nada de DOM no topo: a tela nasce em `boot()`;
 * - a partida começa sozinha (sem tela de Começar), para a conferência por execução rodar o jogo;
 * - nunca quebrar o jogo da criança: erros do código dela viram aviso no console.
 */
const trainingEngineSource = `
(function () {
  if (window.SZTreino) return;
  var FONT = (window.SZGameUIFont && window.SZGameUIFont.family) || 'Nunito, system-ui, sans-serif';
  var MECH = {};
  var PIECE = {};
  var ART = {};

  function fresh() {
    return {
      project: null, game: null, booted: false, disposed: false, paused: false, finished: false,
      look: { scene: 'pronta:feira', host: 'pronta:zappy', object: 'pronta:maca', title: 'Meu jogo de treino', sound: 'sininho' },
      rules: { mechanic: 'tocar', options: 4, total: 10, onMiss: 'tentar', harder: 0, seconds: 0 },
      events: { hit: [], miss: [], end: [] },
      round: 0, level: 0, streak: 0, firstTry: 0, retries: 0, tries: 0,
      current: null, root: null, timers: [], voice: true, sound: true, captions: false, calm: Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      caption: '', keyListener: null
    };
  }
  var S = fresh();

  function lifecycleRun(fn, args) {
    if (typeof fn !== 'function') return undefined;
    var lc = window.__SZProjectLifecycle;
    try {
      return lc && lc.run ? lc.run(fn, null, args || []) : fn.apply(null, args || []);
    } catch (e) {
      if (lc && lc.isControlSignal && lc.isControlSignal(e)) throw e;
      console.warn('[Jogo de Treino] ' + (e && e.message ? e.message : e));
      return undefined;
    }
  }
  // Os timers da partida (próxima rodada, passos do robô, relógio) param na pausa e voltam de
  // onde pararam: nenhum deles redesenha a tela por cima do painel "Em pausa".
  function later(fn, ms) {
    var t = { fn: fn, left: ms, id: null, at: 0 };
    S.timers.push(t);
    arm(t);
  }
  function arm(t) {
    var owner = S;
    t.at = Date.now();
    t.id = setTimeout(function () {
      owner.timers = owner.timers.filter(function (x) { return x !== t; });
      if (!owner.disposed && owner === S) t.fn();
    }, t.left);
  }
  function holdTimers() {
    S.timers.forEach(function (t) {
      if (t.id === null) return;
      clearTimeout(t.id);
      t.id = null;
      t.left = Math.max(0, t.left - (Date.now() - t.at));
    });
  }
  function releaseTimers() {
    S.timers.forEach(function (t) { if (t.id === null) arm(t); });
  }
  function clearTimers() {
    S.timers.forEach(function (t) { if (t.id !== null) clearTimeout(t.id); });
    S.timers = [];
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = cls==='szt-msg'?pt(text):displayText(pt(text));
    return e;
  }
  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }
  function same(a, b) {
    if (typeof a === 'boolean' || typeof b === 'boolean') return a === b;
    if (typeof a === 'number' || typeof b === 'number') {
      var x = num(a, NaN), y = num(b, NaN);
      if (!isFinite(x) || !isFinite(y)) return false;
      // Só a margem de arredondamento binário, relativa à grandeza dos números.
      // Não aproxima um número pequeno de zero nem transforma resposta errada em acerto.
      return x === y || Math.abs(x - y) <= 4 * Number.EPSILON * Math.max(Math.abs(x), Math.abs(y));
    }
    return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  }
  /** Legenda da fala: uma faixa com o texto falado, quando a chave Legendas está ligada. */
  function drawCaption() {
    if (!S.root) return;
    var old = S.root.querySelector('.szt-cap');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!S.captions || S.paused || !S.caption) return;
    var cap = el('div', 'szt-cap', S.caption);
    cap.setAttribute('aria-hidden', 'true');
    S.root.appendChild(cap);
  }
  function speak(text) {
    if(text!=null)text=pt(text);
    S.caption = text === undefined || text === null ? '' : String(text);
    drawCaption();
    if (!S.voice) return;
    try {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') return;
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'pt-BR';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function beep(ok) {
    if (!S.sound || S.look.sound === 'nenhum' || !ok) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = S.audio || (S.audio = new Ctx());
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.frequency.value = S.look.sound === 'palmas' ? 330 : 880;
      g.gain.value = 0.06;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.18);
    } catch (e) {}
  }
  function reportRound(correct) {
    try {
      if (typeof window.__szReportRound === 'function')
        window.__szReportRound({ round: S.round, total: S.rules.total, correct: !!correct, firstTry: !!correct && S.tries === 0 });
    } catch (e) {}
  }

  // ------------------------------------------------------------------ estilo e tela
  var CSS = [
    '.szt{position:fixed;inset:0;display:flex;flex-direction:column;font-family:' + FONT + ';color:#1b2340;overflow-x:hidden;overflow-y:auto;user-select:none}',
    '.szt *{box-sizing:border-box}',
    '.szt-top{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}',
    '.szt-pill{color:#1b2340;background:#ffffffe6;border-radius:999px;padding:6px 12px;font-weight:800;font-size:15px;display:flex;align-items:center;gap:6px;box-shadow:0 2px 0 #0000001a}',
    '.szt-dots{display:flex;gap:4px}.szt-dots i{width:10px;height:10px;border-radius:50%;background:#c7cdea;display:block}.szt-dots i.ok{background:#22a06b}.szt-dots i.now{background:#4f46e5}',
    '.szt-icons{margin-left:auto;display:flex;gap:8px}',
    '.szt-icon{color:#1b2340;width:44px;height:44px;border-radius:14px;border:0;background:#ffffffe6;display:grid;place-items:center;box-shadow:0 2px 0 #0000001a;cursor:pointer;font:inherit;font-size:20px}',
    '.szt-icon:focus-visible,.szt-ans:focus-visible,.szt-btn:focus-visible{outline:3px solid #4f46e5;outline-offset:2px}',
    '.szt-q{color:#1b2340;margin:8px 14px 0;background:#fff;border-radius:18px;padding:12px 14px;font-weight:800;font-size:clamp(16px,2.6vw,22px);line-height:1.3;display:flex;gap:12px;align-items:center;box-shadow:0 3px 0 #0000001a}',
    '.szt-host{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;overflow:hidden}',
    '.szt-stage{flex:1 0 auto;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:8px 12px;min-height:0}',
    '.szt-msg{min-height:30px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:clamp(15px,2.2vw,19px);padding:0 14px;text-align:center}',
    '.szt-msg.ok{color:#0d5c37}.szt-msg.try{color:#3730a3}',
    '.szt-msg.ok,.szt-msg.try{background:#ffffffe6;align-self:center;border-radius:12px}',
    '.szt-answers{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:10px;padding:8px 14px 16px}',
    '.szt-ans{min-height:64px;border-radius:18px;background:#fff;border:3px solid #c7cdea;font:inherit;font-weight:800;font-size:clamp(22px,4vw,34px);color:#1b2340;box-shadow:0 4px 0 #b7bedf;cursor:pointer}',
    '.szt-ans.ok{border-color:#1f8f5a;background:#dcf5e8;box-shadow:0 4px 0 #1f8f5a;color:#0d5c37}',
    '.szt-ans.no{border-color:#d7d2c5;background:#f1eee6;color:#8a8576;box-shadow:none}',
    '.szt-btn{min-height:56px;border-radius:18px;border:0;background:#22a06b;color:#fff;font:inherit;font-weight:800;font-size:19px;box-shadow:0 4px 0 #15774d;cursor:pointer;padding:0 20px}',
    '.szt-btn.ind{background:#4f46e5;box-shadow:0 4px 0 #2e2a8f}',
    '.szt-btn.light{background:#fff;color:#1b2340;border:2px solid #d6deea;box-shadow:0 3px 0 #b9c6d9}',
    '.szt-over{color:#1b2340;position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#eef0ffeb;text-align:center;padding:24px}',
    '.szt-over h2{margin:0;font-size:clamp(26px,4vw,40px)}',
    '.szt-over p{margin:0;font-size:clamp(16px,2.4vw,20px);font-weight:700;max-width:460px}',
    '.szt-panel{background:#fff;border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:10px;width:min(420px,92%)}',
    '.szt-tg{color:#1b2340;display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:14px;background:#f3f6fb;padding:10px 14px;font-weight:800;border:0;font:inherit;cursor:pointer}',
    '.szt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '.szt-warn{margin:8px 14px 16px;border-radius:18px;background:#fff7d6;border:3px dashed #b07d00;color:#5a4200;padding:12px 14px;display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center;font-weight:800;font-size:17px}',
    '.szt-cap{position:relative;z-index:2;align-self:center;max-width:min(92%,640px);margin:0 14px 12px;border-radius:12px;background:#1b2340e6;color:#fff;padding:6px 14px;font-weight:700;font-size:clamp(15px,2.2vw,18px);text-align:center;pointer-events:none}',
    '.szt.calm *{animation:none!important;transition:none!important}'
  ].join('\\n');

  function ensureStyle() {
    if (document.getElementById('szt-style')) return;
    var st = el('style');
    st.id = 'szt-style';
    st.textContent = CSS + '\\n' + (window.__szTreinoExtraCss || []).join('\\n');
    document.head.appendChild(st);
  }

  /* shared-frame */
  function render() {
    if (!S.root || !S.current) return;
    var c = S.current;
    var focused = document.activeElement;
    var hadFocus = focused && S.root.contains(focused);
    var focusLabel = hadFocus ? focused.getAttribute('aria-label') : null;
    var focusText = hadFocus ? focused.textContent : null;
    S.root.className = 'szt' + (S.calm ? ' calm' : '');
    var v=updateView(c), board=v.game;
    var stage=layer(board,'szt-stage');
    if(c.piece)(Object.prototype.hasOwnProperty.call(PIECE,c.piece.kind)?PIECE[c.piece.kind]:PIECE.numero)(stage,c.piece,S.look.object,ART);
    if(c.broken)board.appendChild(brokenNotice(c.broken));
    else if(c.exercise)MECH.exercise(board,c,answer,el);
    else (Object.prototype.hasOwnProperty.call(MECH,S.rules.mechanic)?MECH[S.rules.mechanic]:MECH.tocar)(board,c,answer,el);
    if(!c.broken&&!c.exercise)composePlay(board,c,stage);
    freezeMotion();
    drawCaption();
    if (hadFocus) {
      var controls = Array.prototype.slice.call(S.root.querySelectorAll('button'));
      var target = controls.filter(function (b) {
        return focusLabel ? b.getAttribute('aria-label') === focusLabel : b.textContent === focusText;
      })[0] || S.root.querySelector('.szt-answers button') || controls[0];
      if (target) target.focus({ preventScroll: true });
    }
  }
  /** Regra sem resposta certa: um aviso para quem montou o jogo e um botão para seguir. */
  function brokenNotice(text) {
    var box = el('div', 'szt-warn');
    box.setAttribute('role', 'alert');
    box.appendChild(el('span', '', text));
    var go = el('button', 'szt-btn ind', 'Próxima rodada');
    go.type = 'button';
    go.onclick = function () { if (!S.paused) nextRound(); };
    box.appendChild(go);
    return box;
  }
  function missingAnswer(c) {
    if (c.configurationError) return c.configurationError;
    if (typeof c.answer === 'number' && !isFinite(c.answer))
      return 'A regra precisa de uma resposta numérica finita. Confira a conta e os divisores.';
    if(c.exercise)return null;
    var m = S.rules.mechanic;
    if (m === 'caixas' && !(c.sortItems && c.sortItems.length))
      return 'Para responder com caixas, a regra do desafio precisa do bloco "Separar itens".';
    if (m === 'ordenar' && !(c.orderItems && c.orderItems.length))
      return 'Para pôr em ordem, a regra do desafio precisa do bloco "Mostrar números para pôr em ordem".';
    if (m === 'caminho' && !c.robot)
      return 'Para programar o caminho, a regra do desafio precisa da malha do robô.';
    if (c.answer === undefined || c.answer === null || c.answer === '')
      return 'Falta a resposta certa na regra do desafio.';
    if ((m === 'reta' || m === 'digitar' || m === 'montar') && !isFinite(num(c.answer, NaN)))
      return 'Para responder com números, a resposta certa da regra precisa ser um número.';
    return null;
  }

  // Relógio da rodada ("Tempo para responder"): conta de segundo em segundo; quando acaba, a
  // rodada passa sem resposta e sem tirar pontos. Para na pausa (timers suspensos) e no acerto.
  function clockTick(c) {
    return function () {
      if (S.current !== c || c.done) return;
      c.timeLeft -= 1;
      if (c.timeLeft > 0) {
        var pill = S.root && S.root.querySelector('.szt-clock');
        if (pill) {
          pill.textContent = String(c.timeLeft);
          pill.setAttribute('aria-label', 'Tempo: ' + c.timeLeft + ' segundos');
        }
        later(clockTick(c), 1000);
        return;
      }
      c.done = true;
      c.timedOut = true;
      S.streak = 0;
      c.feedback = { kind: 'try', text: 'O tempo acabou. Vamos para a próxima rodada.' };
      render();
      speak(c.feedback.text);
      reportRound(false);
      afterSpeech(nextRound);
    };
  }

  // ------------------------------------------------------------------ rodadas
  function distractors(answer, kind, count) {
    var a = num(answer, NaN);
    var out = [];
    if (!isFinite(a)) return out;
    var steps = kind === 'sorteadas' ? [3, -4, 7, -2, 9, 5] : kind === 'comuns' ? [1, -1, 10, -10, 2, -2] : [1, -1, 2, -2, 3, 5];
    for (var i = 0; i < steps.length && out.length < count; i++) {
      var v = a + steps[i];
      if ((a < 0 || v >= 0) && v !== a && out.indexOf(v) === -1) out.push(v);
    }
    // Também preenche as oito opções junto do zero e em números de grande magnitude.
    var unit = Math.max(1, Math.abs(a) * Number.EPSILON * 16);
    for (var k = 1; k <= count * 4 && out.length < count; k++) {
      var candidate = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * unit;
      if (isFinite(candidate) && (a < 0 || candidate >= 0) && candidate !== a && out.indexOf(candidate) === -1)
        out.push(candidate);
    }
    return out;
  }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function nextRound() {
    clearTimers();
    if (S.round >= S.rules.total) return finish();
    if(S.current&&S.current.storyEnded)S.storyAt=null;
    S.round += 1;
    S.tries = 0;
    S.current = { vars: Object.create(null), question: '', answer: undefined, piece: null, wrong: 'vizinhas', feedback: null, choices: [] };
    if (S.game && typeof S.game.regra === 'function') lifecycleRun(S.game.regra);
    var c = S.current;
    if (c.sortItems && S.game && typeof S.game.regra === 'function') classify(c);
    if (c.answer !== undefined && typeof c.answer !== 'boolean') {
      var wrong = c.textOptions
        ? c.textOptions.filter(function (o) { return !same(o, c.answer); })
        : distractors(c.answer, c.wrong, Math.max(1, S.rules.options - 1));
      var unique = [];
      wrong.forEach(function (o) {
        if (!unique.some(function (u) { return same(u, o); })) unique.push(o);
      });
      c.choices = shuffle([c.answer].concat(unique.slice(0, Math.max(1, S.rules.options - 1))));
    }
    c.broken = missingAnswer(c);
    if (S.rules.seconds > 0 && !c.broken) {
      c.timeLeft = S.rules.seconds;
      later(clockTick(c), 1000);
    }
    render();
    speak(c.narration||c.question);
    S.storySpoken=null;
  }
  /** Caixas: roda a regra de novo para cada item e anota a caixa que a regra escolhe. */
  function classify(c) {
    var expected = [];
    c.boxes = c.boxes || [];
    c.sortItems.forEach(function (item) {
      c.classifying = { item: item, box: null };
      lifecycleRun(S.game.regra);
      var box = c.classifying.box || c.restBox || (c.boxes[c.boxes.length - 1] || 'B');
      if (c.boxes.indexOf(box) === -1) c.boxes.push(box);
      expected.push(box);
      c.classifying = null;
    });
    c.boxes.sort();
    c.expectedBoxes = expected;
    c.answer = expected.join('|');
  }

  function answer(value) {
    var c = S.current;
    if (!c || S.paused || c.done) return;
    var ok = c.answer !== undefined && same(value, c.answer);
    if (ok) {
      c.done = true;
      if (S.tries === 0) { S.firstTry += 1; S.streak += 1; } else { S.retries += 1; S.streak = 0; }
      if (S.rules.harder > 0 && S.streak > 0 && S.streak % S.rules.harder === 0) S.level += 1;
      c.picked = value;
      c.feedback = { kind: 'ok', text: c.successText || 'Isso! A resposta é ' + answerLabel(c) + '.' };
      if(S.rules.mechanic==='sequencia')soundCue(270,720,.16);else beep(true);
      render();
      if(c.transition)S.storySpoken=S.storyAt;
      speak(c.narration||c.feedback.text);
      reportRound(true);
      S.events.hit.forEach(function (fn) { lifecycleRun(fn); });
      afterSpeech(nextRound);
    } else {
      S.tries += 1;
      c.missed = (c.missed || []).concat([value]);
      var hint = c.missText ? c.missText : S.rules.onMiss === 'dica'
        ? 'Quase. Olhe de novo para a pergunta: ' + c.question
        : S.rules.onMiss === 'pecas'
          ? 'Quase. Conte com as peças e tente outra vez.'
          : 'Quase. Tente outra vez.';
      c.feedback = { kind: 'try', text: hint };
      render();
      speak(c.narration||S.view.readback);
      S.events.miss.forEach(function (fn) { lifecycleRun(fn); });
    }
  }
  /** Fim da partida: avisa (fala e quandoTerminar) uma vez só; depois só redesenha. */
  function endTitle() {
    return S.rules.total===1?'Você jogou 1 rodada':'Você jogou as ' + S.rules.total + ' rodadas';
  }
  function finish() {
    S.current = null;
    if (S.finished) return drawEnd();
    S.finished = true;
    drawEnd();
    speak(endTitle()+'.');
    S.events.end.forEach(function (fn) { lifecycleRun(fn); });
  }
  function drawEnd() {
    if(S.view){S.view.game.textContent='';S.view.top.remove();S.view.question.style.display='none';}
    S.root.className = 'szt' + (S.calm ? ' calm' : '');
    var over = el('div', 'szt-over');
    over.appendChild(el('h2', '', endTitle()));
    var results=[];
    if(S.firstTry)results.push(S.firstTry+' de primeira');
    if(S.retries)results.push(S.retries+' depois de tentar de novo');
    if(results.length)over.appendChild(el('p','',results.join(' e ')+'.'));
    var again = el('button', 'szt-btn', 'Jogar de novo');
    again.type = 'button';
    again.onclick = function () { api.restart(); };
    over.appendChild(again);celebrate(over);
    S.root.appendChild(over);
    drawCaption();
  }

  function boot() {
    if (S.disposed || S.booted || !S.game) return;
    S.booted = true;
    ensureStyle();
    S.root = el('div', 'szt');
    S.root.setAttribute('role', 'application');
    S.root.setAttribute('aria-label', S.look.title);
    document.body.appendChild(S.root);
    document.addEventListener('visibilitychange',freezeMotion);
    if (typeof S.game.visual === 'function') lifecycleRun(S.game.visual);
    if (typeof S.game.rodadas === 'function') lifecycleRun(S.game.rodadas);
    S.root.setAttribute('aria-label', S.look.title);
    nextRound();
  }

  function pausePanel() {
    Array.prototype.forEach.call(S.root.children, function (child) { child.setAttribute('inert', ''); });
    var over = el('div', 'szt-over');
    over.setAttribute('role', 'dialog');
    over.setAttribute('aria-modal', 'true');
    over.setAttribute('aria-label', 'Em pausa');
    var p = el('div', 'szt-panel');
    p.appendChild(el('h2', '', 'Em pausa'));
    var go = el('button', 'szt-btn', 'Continuar o jogo');
    go.type = 'button';
    go.onclick = function () { api.resume(); };
    p.appendChild(go);
    function toggle(label, key) {
      var b = el('button', 'szt-tg', label + (S[key] ? ': ligado' : ': desligado'));
      b.type = 'button';
      b.setAttribute('aria-pressed', S[key] ? 'true' : 'false');
      b.onclick = function () { S[key] = !S[key]; S.root.removeChild(over); pausePanel(); };
      p.appendChild(b);
    }
    toggle('Som', 'sound');
    toggle('Voz', 'voice');
    toggle('Legendas', 'captions');
    toggle('Modo calmo', 'calm');
    over.appendChild(p);
    S.root.appendChild(over);
    over.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); api.resume(); return; }
      if (e.key !== 'Tab') return;
      var buttons = over.querySelectorAll('button');
      var first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    go.focus();
  }

  // ------------------------------------------------------------------ API pública
  var api = {
    runProject: function (fn) {
      S.project = fn;
      lifecycleRun(fn);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
      else boot();
    },
    restart: function () {
      var project = S.project;
      var settings = { voice: S.voice, sound: S.sound, captions: S.captions, calm: S.calm };
      api.disposeAll();
      S = fresh();
      Object.keys(settings).forEach(function (key) { S[key] = settings[key]; });
      if (project) api.runProject(project);
    },
    pause: function () {
      if (S.paused || !S.root) return;
      S.paused = true;
      holdTimers();freezeMotion();
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
      drawCaption();
      pausePanel();
    },
    resume: function () {
      if (!S.paused) return;
      S.paused = false;
      var dialog=S.root.querySelector('[role="dialog"]');if(dialog)dialog.remove();
      Array.prototype.forEach.call(S.root.children,function(node){node.removeAttribute('inert');});
      S.root.classList.toggle('calm',S.calm);freezeMotion();
      if(S.view&&(S.view.w!==S.root.clientWidth||S.view.h!==S.root.clientHeight)&&S.current)render();
      drawCaption();
      var focus = S.root && (S.root.querySelector('[aria-label="Pausar o jogo"]') || S.root.querySelector('button'));
      if (focus) focus.focus();
      releaseTimers();
    },
    disposeAll: function () {
      if (S.disposed) return;
      S.disposed = true;
      document.removeEventListener('visibilitychange',freezeMotion);
      if(S.view&&S.view.observer)S.view.observer.disconnect();
      document.removeEventListener('DOMContentLoaded', boot);
      var lifecycle = window.__SZProjectLifecycle;
      if (lifecycle && typeof lifecycle.dispose === 'function') lifecycle.dispose();
      clearTimers();
      if (S.keyListener) {
        window.removeEventListener('keydown', S.keyListener);
        S.keyListener = null;
      }
      if (S.root && S.root.parentNode) S.root.parentNode.removeChild(S.root);
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
      if (S.audio && S.audio.close) try { S.audio.close(); } catch (e) {}
    },
    jogo: function (parts) { S.game = parts || null; },

    // 🎨 Aparência do jogo
    cenario: function (art) { S.look.scene = String(art); },
    personagem: function (art) { S.look.host = String(art); },
    objeto: function (art) { S.look.object = String(art); },
    nome: function (text) { S.look.title = String(text); },
    somAcerto: function (sound) { S.look.sound = String(sound); },

    // 🧩 A regra do desafio (chamada a cada rodada)
    sortear: function (name, a, b) {
      if (!S.current || S.current.classifying) return;
      var lo = Math.round(num(a, 0)), hi = Math.round(num(b, lo));
      if (hi < lo) { var t = lo; lo = hi; hi = t; }
      hi += S.level;
      S.current.vars[String(name)] = lo + Math.floor(Math.random() * (hi - lo + 1));
    },
    escolher: function (name, list) {
      if (!S.current || S.current.classifying) return;
      var items = String(list).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      S.current.vars[String(name)] = items.length ? items[Math.floor(Math.random() * items.length)] : '';
    },
    juntar: joinText,
    perguntar: function (text) { if (S.current && !S.current.classifying) {S.current.question = pt(text);S.current.authored=true;} },
    certa: function (value) { if (S.current && !S.current.classifying) S.current.answer = value; },
    erradas: function (kind) { if (S.current && !S.current.classifying) S.current.wrong = String(kind); },
    mostrar: function (piece, a, b) { if (S.current && !S.current.classifying) S.current.piece = { kind: String(piece), a: a, b: b }; },
    valor: function (name) {
      var v = S.current && S.current.vars[String(name)];
      return v === undefined ? 0 : v;
    },
    conta: function (a, op, b) {
      var x = num(api.valor(a), 0), y = num(api.valor(b), 0);
      if (op === '*') return x * y;
      if (op === '+') return x + y;
      if (op === '-') return x - y;
      if (op === '/') return y === 0 ? NaN : Math.round((x / y) * 100) / 100;
      return 0;
    },

    // 🏁 Rodadas
    responder: function (mechanic, count) {
      S.rules.mechanic = String(mechanic);
      S.rules.options = Math.max(2, Math.min(8, Math.round(num(count, 4))));
    },
    rodadas: function (count) { S.rules.total = Math.max(1, Math.min(50, Math.round(num(count, 10)))); },
    aoErrar: function (mode) { S.rules.onMiss = String(mode); },
    dificuldade: function (count) { S.rules.harder = Math.max(0, Math.round(num(count, 0))); },
    tempo: function (seconds) { S.rules.seconds = Math.max(0, Math.round(num(seconds, 0))); },
    quandoAcertar: function (fn) { if (typeof fn === 'function') S.events.hit.push(fn); },
    quandoErrar: function (fn) { if (typeof fn === 'function') S.events.miss.push(fn); },
    quandoTerminar: function (fn) { if (typeof fn === 'function') S.events.end.push(fn); },
    dizer: function (text) { speak(text); }
  };

  // Padrões, sequências, ordenar e caixas.
  function setDefaultQuestion(c, text) { if (!c.question) c.question = text; }
  api.padrao = function (list) {
    var c = S.current;
    if (!c || c.classifying) return;
    var unit = String(list).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!unit.length) return;
    var shown = [];
    var size = unit.length * 2 + Math.floor(Math.random() * unit.length) + 1;
    for (var i = 0; i < size; i++) shown.push(unit[i % unit.length]);
    c.sequenceItems = shown;
    c.answer = unit[size % unit.length];
    c.textOptions = unit.slice();
    setDefaultQuestion(c,'Qual vagão falta no fim do trem?');c.successText='Encaixou! Lá vai o trem!';c.missText='Esse não encaixou. Olhe de um vagão para o outro.';
  };
  api.sequencia = function (start, step) {
    var c = S.current;
    if (!c || c.classifying) return;
    var a = num(start, 0), d = num(step, 1);
    var items = [];
    for (var i = 0; i < 5; i++) items.push(a + i * d);
    c.sequenceItems = items;
    c.answer = a + 5 * d;
    setDefaultQuestion(c,'Qual vagão falta no fim do trem?');c.successText='Encaixou! Lá vai o trem!';c.missText='Esse não encaixou. Olhe de um vagão para o outro.';
  };
  api.ordenarNumeros = function (count, a, b) {
    var c = S.current;
    if (!c || c.classifying) return;
    var n = Math.max(2, Math.min(8, Math.round(num(count, 5))));
    var lo = Math.round(num(a, 1)), hi = Math.round(num(b, 50));
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    var range = hi - lo + 1;
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || !Number.isSafeInteger(range)) {
      c.configurationError = 'O intervalo para ordenar precisa usar inteiros seguros.';
      return;
    }
    // Amostragem sem reposição em no máximo oito passos. Um sorteio repetido nunca trava o jogo.
    var pool = [], selected = [];
    n = Math.min(n, range);
    for (var j = range - n; j < range; j++) {
      var pick = Math.floor(Math.random() * (j + 1));
      var index = selected.indexOf(pick) === -1 ? pick : j;
      selected.push(index);
      pool.push(lo + index);
    }
    shuffle(pool);
    c.orderItems = pool;
    c.answer = pool.slice().sort(function (x, y) { return x - y; }).join(',');
    c.successText = 'Isso! Na ordem certa.';
    setDefaultQuestion(c, 'Do menor ao maior. Quem sobe agora?');c.missText='Ainda não está em ordem. Tente outra vez.';
  };
  api.separar = function (count, list) {
    var c = S.current;
    if (!c || c.classifying) return;
    var items = shuffle(String(list).split(',').map(function (x) { return x.trim(); }).filter(Boolean));
    c.sortItems = items.slice(0, Math.max(1, Math.min(8, Math.round(num(count, 4)))));
    c.successText = 'Isso! Tudo na caixa certa.';
    c.missText = 'Alguns itens voltaram. Olhe a regra de novo e tente outra vez.';
    setDefaultQuestion(c, S.look.scene==='pronta:aeroporto'?'Me ajuda com a carga? Cada coisa tem a sua caixa.':'Me ajuda a separar? Cada coisa tem a sua caixa.');
  };
  api.caixa = function (box, when) {
    var c = S.current;
    if (!c) return;
    c.boxes = c.boxes || [];
    if (c.boxes.indexOf(String(box)) === -1) c.boxes.push(String(box));
    if (c.classifying && !c.classifying.box && when) c.classifying.box = String(box);
  };
  api.resto = function (box) {
    var c = S.current;
    if (!c) return;
    c.boxes = c.boxes || [];
    if (c.boxes.indexOf(String(box)) === -1) c.boxes.push(String(box));
    c.restBox = String(box);
  };
  api.itemTem = function (text) {
    var c = S.current;
    return !!(c && c.classifying && String(c.classifying.item).toLowerCase().indexOf(String(text).toLowerCase()) !== -1);
  };
  api.itemNumero = function () {
    var c = S.current;
    return c && c.classifying ? num(c.classifying.item, NaN) : NaN;
  };
  api.e = function (a, b) { return !!a && !!b; };
  api.ou = function (a, b) { return !!a || !!b; };
  api.nao = function (a) { return !a; };
  api.pecasParaMontar = function (list) {
    var c = S.current;
    if (!c || c.classifying) return;
    c.buildPieces = String(list).split(',').map(function (x) { return num(x.trim(), NaN); }).filter(function (x) { return isFinite(x) && x > 0; });
  };

  // Robô: a malha, onde começa, o tesouro e as paredes. A rodada é chegar ao tesouro.
  function robot() {
    var c = S.current;
    if (!c.robot) c.robot = { rows: 5, cols: 6, start: [1, 1], goal: [5, 6], walls: [], set: 'setas' };
    c.answer = 'chegou';
    c.successText = S.look.host==='pronta:robo'?'Cheguei! Olha quanta joia!':'O robô chegou ao tesouro!';
    c.missText = 'O robô não chegou. Mude os comandos e tente de novo.';
    if (!c.question) c.question = S.look.host==='pronta:robo'?'Me leva até o baú? Monte o caminho.':'Leve o robô até o baú. Monte o caminho.';
    return c.robot;
  }
  api.malha = function (rows, cols) {
    if (!S.current || S.current.classifying) return;
    var r = robot();
    r.rows = Math.max(2, Math.min(10, Math.round(num(rows, 5))));
    r.cols = Math.max(2, Math.min(10, Math.round(num(cols, 6))));
  };
  api.roboInicio = function (row, col) { if (S.current && !S.current.classifying) robot().start = [Math.round(num(row, 1)), Math.round(num(col, 1))]; };
  api.tesouro = function (row, col) { if (S.current && !S.current.classifying) robot().goal = [Math.round(num(row, 1)), Math.round(num(col, 1))]; };
  api.parede = function (row, col) { if (S.current && !S.current.classifying) robot().walls.push([Math.round(num(row, 1)), Math.round(num(col, 1))]); };
  api.comandosRobo = function (set) { if (S.current && !S.current.classifying) robot().set = String(set); };

  // Situações: a história é declarada a cada rodada; a rodada mostra a cena da vez.
  api.cena = function (id, text, options) {
    if (!S.current || S.current.classifying) return;
    var st = S.current.story || (S.current.story = { order: [], settings: Object.create(null), scenes: Object.create(null), choices: Object.create(null) });
    st.order.push(String(id));
    st.scenes[String(id)] = String(text);
    st.settings[String(id)] = options || {};
    st.last = String(id);
    S.current.answer = 'boa';
    setDefaultQuestion(S.current, 'O que você faz?');
    S.current.successText = 'Boa escolha!';
    S.current.missText = 'Pense de novo: o que pode acontecer depois?';
  };
  api.escolha = function (text, to, kind) {
    var st = S.current && S.current.story;
    if (!st || !st.last) return;
    (st.choices[st.last] = st.choices[st.last] || []).push({ text: String(text), to: String(to), kind: String(kind) });
  };

  window.__szTreinoInternals = { MECH: MECH, PIECE: PIECE, ART: ART, el: el, num: num };
  /* add-training-exercises */
  window.SZTreino = api;
})();
`

export const trainingEngine = (family = false): string =>
  trainingEngineSource
    .replace('/* shared-frame */', () => visualRuntime(family))
    .replace('st.textContent = CSS', () => 'st.textContent = CSS + ' + JSON.stringify(frameCss))
    .replace('/* add-training-exercises */', () => exerciseRuntime)
    .replace('var MECH = {};', `var MECH = {};\n${trainingMechanicsRuntime}`)
    .replace('var PIECE = {};', `var PIECE = {};\n${trainingPiecesRuntime}`)
    .replace('var ART = {};', `var ART = {};\n${trainingArtRuntime}`)

// biome-ignore lint/style/useTemplate: o motor é concatenado de propósito (sem crase no texto injetado).
export const trainingGameRuntimeSource = buildProjectRunContextRuntime() + '\n' + trainingEngine()

export const trainingGameRuntime =
  buildProjectRunContextRuntime() +
  '\n' +
  compactOfficialRuntimeSource(trainingEngine(), { trimIndent: true, stripBlockComments: true })
