import { buildProjectRunContextRuntime } from '#extensions'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { trainingArtRuntime } from './runtimeArt'
import { trainingMechanicsRuntime } from './runtimeMechanics'
import { trainingPiecesRuntime } from './runtimePieces'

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
      project: null, game: null, booted: false, disposed: false, paused: false,
      look: { scene: 'pronta:feira', host: 'pronta:zappy', object: 'pronta:maca', title: 'Meu jogo de treino', sound: 'sininho' },
      rules: { mechanic: 'tocar', options: 4, total: 10, onMiss: 'tentar', harder: 0, seconds: 0 },
      events: { hit: [], miss: [], end: [] },
      round: 0, level: 0, streak: 0, firstTry: 0, retries: 0, tries: 0,
      current: null, root: null, timers: [], voice: true, captions: true, calm: false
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
  function later(fn, ms) {
    var id = setTimeout(function () {
      S.timers = S.timers.filter(function (t) { return t !== id; });
      if (!S.disposed) fn();
    }, ms);
    S.timers.push(id);
  }
  function clearTimers() {
    S.timers.forEach(function (t) { clearTimeout(t); });
    S.timers = [];
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }
  function same(a, b) {
    if (typeof a === 'number' || typeof b === 'number') return num(a, NaN) === num(b, NaN);
    return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  }
  function speak(text) {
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
    if (S.look.sound === 'nenhum' || !ok) return;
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
        window.__szReportRound({ round: S.round, total: S.rules.total, correct: !!correct, firstTry: S.tries === 0 });
    } catch (e) {}
  }

  // ------------------------------------------------------------------ estilo e tela
  var CSS = [
    '.szt{position:fixed;inset:0;display:flex;flex-direction:column;font-family:' + FONT + ';color:#1b2340;overflow:hidden;user-select:none}',
    '.szt *{box-sizing:border-box}',
    '.szt-top{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}',
    '.szt-pill{background:#ffffffe6;border-radius:999px;padding:6px 12px;font-weight:800;font-size:15px;display:flex;align-items:center;gap:6px;box-shadow:0 2px 0 #0000001a}',
    '.szt-dots{display:flex;gap:4px}.szt-dots i{width:10px;height:10px;border-radius:50%;background:#c7cdea;display:block}.szt-dots i.ok{background:#22a06b}.szt-dots i.now{background:#4f46e5}',
    '.szt-icons{margin-left:auto;display:flex;gap:8px}',
    '.szt-icon{width:44px;height:44px;border-radius:14px;border:0;background:#ffffffe6;display:grid;place-items:center;box-shadow:0 2px 0 #0000001a;cursor:pointer;font:inherit;font-size:20px}',
    '.szt-icon:focus-visible,.szt-ans:focus-visible,.szt-btn:focus-visible{outline:3px solid #4f46e5;outline-offset:2px}',
    '.szt-q{margin:8px 14px 0;background:#fff;border-radius:18px;padding:12px 14px;font-weight:800;font-size:clamp(16px,2.6vw,22px);line-height:1.3;display:flex;gap:12px;align-items:center;box-shadow:0 3px 0 #0000001a}',
    '.szt-host{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;overflow:hidden}',
    '.szt-stage{flex:1;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:8px 12px;min-height:0}',
    '.szt-msg{min-height:30px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:clamp(15px,2.2vw,19px);padding:0 14px;text-align:center}',
    '.szt-msg.ok{color:#0d5c37}.szt-msg.try{color:#3730a3}',
    '.szt-answers{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:10px;padding:8px 14px 16px}',
    '.szt-ans{min-height:64px;border-radius:18px;background:#fff;border:3px solid #c7cdea;font:inherit;font-weight:800;font-size:clamp(22px,4vw,34px);color:#1b2340;box-shadow:0 4px 0 #b7bedf;cursor:pointer}',
    '.szt-ans.ok{border-color:#1f8f5a;background:#dcf5e8;box-shadow:0 4px 0 #1f8f5a;color:#0d5c37}',
    '.szt-ans.no{border-color:#d7d2c5;background:#f1eee6;color:#8a8576;box-shadow:none}',
    '.szt-btn{min-height:56px;border-radius:18px;border:0;background:#22a06b;color:#fff;font:inherit;font-weight:800;font-size:19px;box-shadow:0 4px 0 #15774d;cursor:pointer;padding:0 20px}',
    '.szt-btn.ind{background:#4f46e5;box-shadow:0 4px 0 #2e2a8f}',
    '.szt-btn.light{background:#fff;color:#1b2340;border:2px solid #d6deea;box-shadow:0 3px 0 #b9c6d9}',
    '.szt-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#eef0ffeb;text-align:center;padding:24px}',
    '.szt-over h2{margin:0;font-size:clamp(26px,4vw,40px)}',
    '.szt-over p{margin:0;font-size:clamp(16px,2.4vw,20px);font-weight:700;max-width:460px}',
    '.szt-panel{background:#fff;border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:10px;width:min(420px,92%)}',
    '.szt-tg{display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:14px;background:#f3f6fb;padding:10px 14px;font-weight:800;border:0;font:inherit;cursor:pointer}',
    '.szt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '.szt.calm *{animation:none!important;transition:none!important}'
  ].join('\\n');

  function ensureStyle() {
    if (document.getElementById('szt-style')) return;
    var st = el('style');
    st.id = 'szt-style';
    st.textContent = CSS + '\\n' + (window.__szTreinoExtraCss || []).join('\\n');
    document.head.appendChild(st);
  }

  function dots() {
    var d = el('span', 'szt-pill szt-dots');
    d.setAttribute('aria-hidden', 'true');
    for (var i = 1; i <= Math.min(S.rules.total, 20); i++) {
      var dot = el('i', i < S.round ? 'ok' : i === S.round ? 'now' : '');
      d.appendChild(dot);
    }
    return d;
  }

  function render() {
    if (!S.root || !S.current) return;
    var c = S.current;
    S.root.innerHTML = '';
    S.root.className = 'szt' + (S.calm ? ' calm' : '');
    ART.paintScene(S.root, S.look.scene);
    var top = el('div', 'szt-top');
    top.appendChild(el('span', 'szt-pill', 'Rodada ' + S.round + ' de ' + S.rules.total));
    top.appendChild(dots());
    var icons = el('span', 'szt-icons');
    var hear = el('button', 'szt-icon', '🔊');
    hear.type = 'button';
    hear.setAttribute('aria-label', 'Ouvir a pergunta de novo');
    hear.onclick = function () { speak(c.question); };
    var pause = el('button', 'szt-icon', '⏸');
    pause.type = 'button';
    pause.setAttribute('aria-label', 'Pausar o jogo');
    pause.onclick = function () { api.pause(); };
    icons.appendChild(hear); icons.appendChild(pause);
    top.appendChild(icons);
    S.root.appendChild(top);
    var q = el('div', 'szt-q');
    var host = el('span', 'szt-host');
    ART.paintHost(host, S.look.host);
    q.appendChild(host);
    q.appendChild(el('span', '', c.question || 'Qual é a resposta?'));
    S.root.appendChild(q);
    var stage = el('div', 'szt-stage');
    (PIECE[c.piece && c.piece.kind] || PIECE.numero)(stage, c.piece || { kind: 'numero', a: '', b: '' }, S.look.object, ART);
    S.root.appendChild(stage);
    var msg = el('div', 'szt-msg' + (c.feedback ? ' ' + c.feedback.kind : ''), c.feedback ? c.feedback.text : '');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    S.root.appendChild(msg);
    (MECH[S.rules.mechanic] || MECH.tocar)(S.root, c, answer, el);
  }

  // ------------------------------------------------------------------ rodadas
  function distractors(answer, kind, count) {
    var a = num(answer, NaN);
    var out = [];
    if (!isFinite(a)) return out;
    var steps = kind === 'sorteadas' ? [3, -4, 7, -2, 9, 5] : kind === 'comuns' ? [1, -1, 10, -10, 2, -2] : [1, -1, 2, -2, 3, 5];
    for (var i = 0; i < steps.length && out.length < count; i++) {
      var v = a + steps[i];
      if (v >= 0 && v !== a && out.indexOf(v) === -1) out.push(v);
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
    S.round += 1;
    S.tries = 0;
    S.current = { vars: {}, question: '', answer: undefined, piece: null, wrong: 'vizinhas', feedback: null, choices: [] };
    if (S.game && typeof S.game.regra === 'function') lifecycleRun(S.game.regra);
    var c = S.current;
    if (c.answer !== undefined && typeof c.answer !== 'boolean') {
      var wrong = distractors(c.answer, c.wrong, Math.max(1, S.rules.options - 1));
      c.choices = shuffle([c.answer].concat(wrong));
    }
    render();
    speak(c.question);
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
      c.feedback = { kind: 'ok', text: 'Isso! A resposta é ' + c.answer + '.' };
      beep(true);
      render();
      speak(c.feedback.text);
      reportRound(true);
      S.events.hit.forEach(function (fn) { lifecycleRun(fn); });
      later(nextRound, 1300);
    } else {
      S.tries += 1;
      c.missed = (c.missed || []).concat([value]);
      var hint = S.rules.onMiss === 'dica'
        ? 'Quase. Olhe de novo para a pergunta: ' + c.question
        : S.rules.onMiss === 'pecas'
          ? 'Quase. Conte com as peças e tente outra vez.'
          : 'Quase. Tente outra vez.';
      c.feedback = { kind: 'try', text: hint };
      render();
      speak(hint);
      S.events.miss.forEach(function (fn) { lifecycleRun(fn); });
    }
  }
  function finish() {
    S.current = null;
    S.root.innerHTML = '';
    ART.paintScene(S.root, S.look.scene);
    var over = el('div', 'szt-over');
    over.appendChild(el('h2', '', 'Você jogou as ' + S.rules.total + ' rodadas'));
    over.appendChild(el('p', '', S.firstTry + ' de primeira e ' + S.retries + ' depois de tentar de novo.'));
    var again = el('button', 'szt-btn', 'Jogar de novo');
    again.type = 'button';
    again.onclick = function () { api.restart(); };
    over.appendChild(again);
    S.root.appendChild(over);
    speak('Você jogou as ' + S.rules.total + ' rodadas.');
    S.events.end.forEach(function (fn) { lifecycleRun(fn); });
  }

  function boot() {
    if (S.booted || !S.game) return;
    S.booted = true;
    ensureStyle();
    S.root = el('div', 'szt');
    S.root.setAttribute('role', 'application');
    S.root.setAttribute('aria-label', S.look.title);
    document.body.appendChild(S.root);
    if (typeof S.game.visual === 'function') lifecycleRun(S.game.visual);
    if (typeof S.game.rodadas === 'function') lifecycleRun(S.game.rodadas);
    S.root.setAttribute('aria-label', S.look.title);
    nextRound();
  }

  function pausePanel() {
    var over = el('div', 'szt-over');
    over.setAttribute('role', 'dialog');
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
    toggle('Voz', 'voice');
    toggle('Legendas', 'captions');
    toggle('Modo calmo', 'calm');
    over.appendChild(p);
    S.root.appendChild(over);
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
      api.disposeAll();
      S = fresh();
      if (project) api.runProject(project);
    },
    pause: function () {
      if (S.paused || !S.root) return;
      S.paused = true;
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
      pausePanel();
    },
    resume: function () {
      if (!S.paused) return;
      S.paused = false;
      if (S.current) render(); else finish();
    },
    disposeAll: function () {
      S.disposed = true;
      clearTimers();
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
      if (!S.current) return;
      var lo = Math.round(num(a, 0)), hi = Math.round(num(b, lo));
      if (hi < lo) { var t = lo; lo = hi; hi = t; }
      hi += S.level;
      S.current.vars[String(name)] = lo + Math.floor(Math.random() * (hi - lo + 1));
    },
    escolher: function (name, list) {
      if (!S.current) return;
      var items = String(list).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      S.current.vars[String(name)] = items.length ? items[Math.floor(Math.random() * items.length)] : '';
    },
    perguntar: function (text) { if (S.current) S.current.question = String(text); },
    certa: function (value) { if (S.current) S.current.answer = value; },
    erradas: function (kind) { if (S.current) S.current.wrong = String(kind); },
    mostrar: function (piece, a, b) { if (S.current) S.current.piece = { kind: String(piece), a: a, b: b }; },
    valor: function (name) {
      var v = S.current && S.current.vars[String(name)];
      return v === undefined ? 0 : v;
    },
    conta: function (a, op, b) {
      var x = num(api.valor(a), 0), y = num(api.valor(b), 0);
      if (op === '*') return x * y;
      if (op === '+') return x + y;
      if (op === '-') return x - y;
      if (op === '/') return y === 0 ? 0 : Math.round((x / y) * 100) / 100;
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

  window.__szTreinoInternals = { MECH: MECH, PIECE: PIECE, ART: ART, el: el, num: num };
  window.SZTreino = api;
})();
`

const trainingEngine = (): string =>
  trainingEngineSource
    .replace('var MECH = {};', `var MECH = {};\n${trainingMechanicsRuntime}`)
    .replace('var PIECE = {};', `var PIECE = {};\n${trainingPiecesRuntime}`)
    .replace('var ART = {};', `var ART = {};\n${trainingArtRuntime}`)

// biome-ignore lint/style/useTemplate: o motor é concatenado de propósito (sem crase no texto injetado).
export const trainingGameRuntimeSource = buildProjectRunContextRuntime() + '\n' + trainingEngine()

export const trainingGameRuntime =
  buildProjectRunContextRuntime() +
  '\n' +
  compactOfficialRuntimeSource(trainingEngine(), { trimIndent: true, stripBlockComments: true })
