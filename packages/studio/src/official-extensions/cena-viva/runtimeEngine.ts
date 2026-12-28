import {
  CENA_CONDITION_IDS,
  CENA_MAX_PENDING_SIGNALS,
  CENA_MAX_SIGNAL_DELIVERIES,
  CENA_MAX_STARS,
  CENA_MAX_UNTIL_ACTIVE_MS,
  CENA_MAX_UNTIL_ITERATIONS,
  CENA_SIGNAL_IDS,
} from './stateVocabulary'

/**
 * O motor da LINGUAGEM da Cena Viva (`window.SZCenaViva`): grava o programa de cada chapéu, roda
 * um passo de cada vez (andar leva tempo, a nota toca e só então vem a próxima), dispara os
 * "Quando" e cuida das estrelas, da luz, das cenas e do fim. O DESENHO fica com o palco, uma
 * interface pequena (`STAGE_METHODS`) que o palco 2D (C3) e o palco 3D (C6) implementam; sem
 * palco, o motor roda igual e só não desenha (é o que a conferência e os testes usam).
 *
 * Regras deste texto (as mesmas dos outros motores): JS ES5, SEM crase nem interpolação; nada de
 * DOM no topo; nunca quebrar o jogo da criança (erro vira aviso no console).
 */
export const cenaEngineSource = `
(function () {
  if (window.SZCenaViva) return;
  var COLS = 6, ROWS = 4;
  var STEP_MS = 360, JUMP_MS = 520, NOTE_MS = 420, SOUND_MS = 360, TICK_MS = 16;
  var WAIT_MS = { '1': 500, '2': 1000, '3': 2000 };
  var DIR = { direita: [1, 0], esquerda: [-1, 0], cima: [0, -1], baixo: [0, 1] };
  var STATES = /*__SZ_CENA_STATES__*/ {};
  var EVENTS = ['comecar', 'tocar', 'encostar', 'juntar', 'acender', 'cena', 'sinal'];
  var METHODS = ['andar', 'pular', 'irAte', 'voltar', 'cara', 'mostrar', 'tamanho', 'desenho', 'virar', 'luz',
    'falar', 'som', 'nota', 'esperar', 'estrela', 'iniciarEstrelas', 'acrescentarEstrelas',
    'retirarEstrelas', 'reiniciarEstrelas', 'enviarSinal', 'mudarCena', 'fim'];
  var STAGE_METHODS = ['mount', 'render', 'move', 'jump', 'face', 'visible', 'size', 'frame', 'flip', 'light',
    'scene', 'stars', 'condition', 'notice', 'signal', 'sound', 'note', 'recording', 'celebrate', 'stop', 'pause', 'resume', 'dispose', 'passos'];
  var MAX_STARS = STATES.maxStars;
  var MIN_SIZE = 0.5, MAX_SIZE = 2, SIZE_STEP = 1.25;

  function warn(message, error) {
    try { console.warn('[Cena Viva] ' + message + (error ? ': ' + (error && error.message ? error.message : error) : '')); } catch (e) { /* sem console */ }
  }
  function isName(value) { return typeof value === 'string' && /^(pronta:)?[a-z0-9][a-z0-9-]{0,47}$/.test(value); }

  var NULL_STAGE = {};
  STAGE_METHODS.forEach(function (name) { NULL_STAGE[name] = function () { return 0; }; });

  function fresh(stage) {
    return {
      stage: stage || NULL_STAGE, project: null, def: null, scripts: [], actors: {}, order: [],
      light: true, stars: 0, scene: '', ended: false, paused: false, disposed: false, started: false,
      initialStars: 0, counterControls: false, condition: null, notice: '', signal: '',
      pausedAt: null, pausedMs: 0, signalGeneration: 0, pendingSignals: 0,
      threads: [], timers: [], touching: {}, generation: 0, waiting: false
    };
  }
  var S = fresh(null);

  function call(name) {
    var fn = S.stage && S.stage[name];
    if (typeof fn !== 'function') return 0;
    try { return fn.apply(S.stage, Array.prototype.slice.call(arguments, 1)) || 0; }
    catch (e) { warn('o palco falhou em ' + name, e); return 0; }
  }

  // ---------------------------------------------------------------- tempo
  function clock() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function activeClock() { return (S.paused && S.pausedAt !== null ? S.pausedAt : clock()) - S.pausedMs; }
  /** Um tempo da partida: na pausa, guarda o que faltava; ao continuar, espera só isso. */
  function arm(timer) {
    var generation = S.generation;
    timer.due = clock() + timer.left;
    timer.handle = setTimeout(function () {
      S.timers = S.timers.filter(function (t) { return t !== timer; });
      if (generation !== S.generation || S.disposed) return;
      timer.fn();
    }, timer.left);
  }
  function later(fn, ms) {
    var timer = { fn: fn, left: Math.max(0, ms), due: 0, handle: null };
    S.timers.push(timer);
    if (!S.paused) arm(timer);
  }
  function clearTimers() {
    S.timers.forEach(function (t) { if (t.handle !== null) clearTimeout(t.handle); });
    S.timers = [];
  }

  // ---------------------------------------------------------------- o bloco que roda (Explorador)
  /**
   * No jeito do Explorador (a dica que só o Estúdio põe na prévia, __szCenaVivaJeito), cada passo
   * gravado guarda a linha do script do aluno de onde veio (a mesma cauda __SZ_USER_JS_TAIL que o
   * interceptor usa para o erro) e o palco recebe, juntando os avisos de um instante, as linhas que
   * rodam agora e a volta do Repetir. Sem a dica nada disso é calculado: o player, a conferência e
   * as outras faixas rodam como antes.
   */
  var TRACE = false, traceTimer = null;
  function userLine() {
    var tail = window.__SZ_USER_JS_TAIL, stack = '';
    if (!TRACE || !tail) return 0;
    try { throw new Error('cv'); } catch (e) { stack = String((e && e.stack) || ''); }
    var lines = stack.split(String.fromCharCode(10));
    for (var i = 0; i < lines.length; i++) {
      var at = lines[i].indexOf(tail + ':');
      if (at < 0) continue;
      var line = parseInt(lines[i].slice(at + tail.length + 1), 10);
      if (line > 0) return line;
    }
    return 0;
  }
  function traceSoon() {
    if (!TRACE || traceTimer !== null) return;
    traceTimer = setTimeout(function () { traceTimer = null; traceNow(); }, 60);
  }
  /** As linhas que rodam agora (uma por programa) e a volta do Repetir mais por dentro. */
  function traceNow() {
    var lines = [], loop = null;
    S.threads.forEach(function (t) {
      if (!t.alive) return;
      if (t.line && lines.indexOf(t.line) < 0 && lines.length < 8) lines.push(t.line);
      for (var i = t.frames.length - 1; i >= 0 && !loop; i--) {
        var f = t.frames[i];
        if (typeof f.n === 'number') loop = { vez: f.n - f.left + 1, de: f.n };
      }
    });
    call('passos', lines, loop);
  }

  // ---------------------------------------------------------------- gravação dos programas
  var REC = null;
  function record(fn, self) {
    var steps = [], previous = REC;
    REC = steps;
    try { fn(self); } catch (e) { warn('um programa não pôde ser lido', e); }
    finally { REC = previous; }
    return steps;
  }
  var SELF = {};
  METHODS.forEach(function (name) {
    SELF[name] = function () {
      if (!REC) return;
      var args = Array.prototype.slice.call(arguments), line = userLine();
      if (name === 'andar') {
        // Cada casa é um passo: entre uma casa e outra o personagem pode encostar em alguém.
        var count = Math.max(1, Math.min(5, Number(args[1]) || 1));
        for (var i = 0; i < count; i++) REC.push({ m: 'passo', a: [args[0]], l: line });
        return;
      }
      REC.push({ m: name, a: args, l: line });
    };
  });
  SELF.repetir = function (times, fn) {
    if (!REC || typeof fn !== 'function') return;
    var line = userLine();
    REC.push({ m: 'repetir', n: times === 'sempre' ? 'sempre' : Math.max(1, Math.min(4, Number(times) || 1)), steps: record(fn, SELF), l: line });
  };
  ['se', 'repetirAte'].forEach(function (method) {
    SELF[method] = function (condition, fn) {
      if (!REC || typeof fn !== 'function') return;
      if (STATES.conditions.indexOf(condition) < 0) { warn('essa condição não faz parte da Cena Viva'); return; }
      var line = userLine();
      REC.push({ m: method, condition: condition, steps: record(fn, SELF), l: line });
    };
  });

  /** A pergunta lê o estado da partida, nunca o estado de quando os programas foram gravados. */
  function testCondition(condition) {
    var result = condition === 'luz-acesa' ? S.light : condition === 'luz-apagada' ? !S.light : S.stars === Number(condition.slice(9));
    S.condition = { id: condition, resultado: result };
    call('condition', condition, result);
    return result;
  }
  function notice(message) {
    if (S.notice === message) return;
    S.notice = message;
    warn(message);
    call('notice', message);
  }
  function halt(thread, message) { thread.halted = true; finish(thread); notice(message); return -1; }

  // ---------------------------------------------------------------- personagens
  function actor(name) { return S.actors[name] || null; }
  function cellKey(a) { return a.col + ',' + a.row; }
  function inside(col, row) { return col >= 0 && col < COLS && row >= 0 && row < ROWS; }

  function placeCast(list) {
    S.actors = {};
    S.order = [];
    (Array.isArray(list) ? list : []).forEach(function (member) {
      if (!member || !isName(member.quem) || S.actors[member.quem]) return;
      var col = Number(member.coluna), row = Number(member.linha);
      if (!inside(col, row)) return;
      S.actors[member.quem] = {
        quem: member.quem, col: col, row: row, startCol: col, startRow: row, level: 0,
        visible: true, size: 1, face: '', frame: 1, flip: false
      };
      S.order.push(member.quem);
    });
  }

  // ---------------------------------------------------------------- encostar
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function checkContacts(moved, signal) {
    var a = actor(moved);
    if (!a) return;
    S.order.forEach(function (other) {
      if (other === moved) return;
      var b = actor(other), key = pairKey(moved, other);
      var now = !!b && a.visible && b.visible && a.col === b.col && a.row === b.row && a.level === b.level;
      var before = !!S.touching[key];
      if (now) S.touching[key] = true; else delete S.touching[key];
      if (now && !before) {
        fire('encostar', function (script) {
          return (script.quem === moved && script.com[0] === other) || (script.quem === other && script.com[0] === moved);
        }, signal);
      }
    });
  }

  // ---------------------------------------------------------------- execução
  function stopThread(thread) { thread.alive = false; }
  function cancelPendingSignals() {
    S.signalGeneration += 1;
    S.pendingSignals = 0;
  }
  function stopAll() {
    S.threads.forEach(stopThread);
    S.threads = [];
    cancelPendingSignals();
    traceSoon();
  }

  function startScript(script, signal) {
    if (signal) {
      if (signal.trail.indexOf(script) >= 0) { halt(signal.from, 'Esse sinal voltou ao mesmo programa. A sequência parou; mude um dos sinais e rode de novo.'); return false; }
      if (signal.budget.left <= 0) { halt(signal.from, 'Muitos sinais nesta sequência. Ela parou; use menos blocos de sinal e rode de novo.'); return false; }
      signal.budget.left -= 1;
    }
    S.threads.forEach(function (t) { if (t.script === script) stopThread(t); });
    S.threads = S.threads.filter(function (t) { return t.alive; });
    if (!actor(script.quem)) return;
    var thread = { script: script, alive: true, frames: [{ steps: script.steps, i: 0, left: 1 }], path: [],
      signal: signal ? { trail: signal.trail.concat([script]), budget: signal.budget } : null };
    S.threads.push(thread);
    // Quem começa por uma pergunta olha depois que os outros arrumaram a cena (a lâmpada que
    // apaga no Começar), em qualquer ordem dos programas na mesa.
    var asks = script.quando === 'comecar' && script.steps[0] && script.steps[0].condition;
    function go() { advance(thread); }
    later(asks ? function () { later(go, 0); } : go, 0);
    return true;
  }

  function fire(event, match, signal) {
    if (S.ended || S.disposed || S.waiting) return;
    for (var i = 0; i < S.scripts.length; i++) {
      var script = S.scripts[i];
      if (script.quando === event && (!match || match(script)) && startScript(script, signal) === false) return;
    }
  }
  function signalFrom(thread) {
    return thread.signal ? { trail: thread.signal.trail, budget: thread.signal.budget, from: thread } : null;
  }
  function untilTimeLeft(thread) {
    var left = Infinity, now = activeClock();
    thread.frames.forEach(function (frame) { if (frame.until) left = Math.min(left, STATES.untilActiveMs - (now - frame.began)); });
    return left;
  }

  function advance(thread) {
    var budget = 200;
    while (thread.alive) {
      if (untilTimeLeft(thread) <= 0) { halt(thread, 'A repetição esperou demais. A sequência parou; confira a condição e rode de novo.'); return; }
      if (thread.path.length) {
        var cell = thread.path.shift();
        schedule(thread, moveTo(thread.script.quem, cell[0], cell[1], thread, cell[2], cell[3]));
        return;
      }
      var frame = thread.frames[thread.frames.length - 1];
      if (!frame) { finish(thread); return; }
      if (frame.until && frame.i === 0) {
        if (testCondition(frame.until)) { thread.frames.pop(); continue; }
        if (frame.iterations >= STATES.untilIterations) { halt(thread, 'A repetição não chegou à condição. A sequência parou; mude o programa e rode de novo.'); return; }
        frame.iterations += 1;
      }
      if (frame.i >= frame.steps.length) {
        if (frame.until) { frame.i = 0; schedule(thread, TICK_MS); return; }
        if (frame.left === 'sempre' && frame.steps.length) frame.i = 0;
        else if (typeof frame.left === 'number' && frame.left > 1) { frame.left -= 1; frame.i = 0; }
        else { thread.frames.pop(); continue; }
        // Um "sempre" só de passos instantâneos não pode travar a página.
        if (--budget <= 0) { schedule(thread, TICK_MS); return; }
        continue;
      }
      var step = frame.steps[frame.i++];
      if (TRACE) { thread.line = step.l; traceSoon(); }
      if (step.m === 'se' || step.m === 'repetirAte') {
        if (step.m === 'repetirAte') thread.frames.push({ steps: step.steps, i: 0, left: 1, until: step.condition, iterations: 0, began: activeClock() });
        else if (testCondition(step.condition) && step.steps.length) thread.frames.push({ steps: step.steps, i: 0, left: 1 });
        if (--budget <= 0) { schedule(thread, TICK_MS); return; }
        continue;
      }
      if (step.m === 'repetir') {
        if (step.steps.length) thread.frames.push({ steps: step.steps, i: 0, left: step.n, n: step.n });
        continue;
      }
      var duration = run(thread, step, frame.steps[frame.i]);
      // Duração negativa encerra o roteiro.
      if (duration < 0) { finish(thread); return; }
      if (!thread.alive) return;
      if (duration > 0 || thread.path.length) { schedule(thread, duration); return; }
      if (--budget <= 0) { schedule(thread, TICK_MS); return; }
    }
  }
  function schedule(thread, ms) { later(function () { if (thread.alive) advance(thread); }, Math.min(ms, Math.max(0, untilTimeLeft(thread)))); }
  function finish(thread) {
    thread.alive = false;
    S.threads = S.threads.filter(function (t) { return t !== thread; });
    traceSoon();
  }

  function moveTo(name, col, row, thread, level, meet) {
    var a = actor(name);
    if (!a || !inside(col, row)) return 0;
    a.col = col; a.row = row;
    if (level != null) a.level = level;
    call('move', name, col, row, STEP_MS, a.level, meet);
    // A chegada atualiza o contato mesmo se o evento substituiu seu próprio roteiro.
    // Uma guarda ou troca de cena, porém, não pode disparar encontros atrasados.
    var generation = S.signalGeneration;
    later(function () { if (!thread.halted && generation === S.signalGeneration) checkContacts(name, signalFrom(thread)); }, STEP_MS);
    return STEP_MS;
  }

  /** Caminho casa a casa: primeiro na horizontal, depois na vertical (como a seta mostra). */
  function pathTo(a, col, row, level) {
    var cells = [], c = a.col, r = a.row;
    while (c !== col) { c += col > c ? 1 : -1; cells.push([c, r]); }
    while (r !== row) { r += row > r ? 1 : -1; cells.push([c, r]); }
    var h = a.level;
    while (h !== level) { h += level > h ? 1 : -1; cells.push([c, r, h]); }
    return cells;
  }

  function run(thread, step, next) {
    var name = thread.script.quem, a = actor(name), arg = step.a ? step.a[0] : undefined;
    if (!a) return 0;
    // F6: com o Estúdio guiando, o palco põe o halo e o balão do bloco em quem age.
    if (TRACE) call('agindo', name, step.m, arg);
    switch (step.m) {
      case 'passo': {
        if (arg === 'subir' || arg === 'descer') {
          if (!S.def || S.def.palco !== '3d') return 0;
          var to = Math.max(0, Math.min(5, a.level + (arg === 'subir' ? 1 : -1)));
          return moveTo(name, a.col, a.row, thread, to);
        }
        var d = DIR[arg];
        if (!d) return 0;
        var col = a.col + d[0], row = a.row + d[1];
        // Na borda do palco o personagem fica onde está (e o passo ainda leva o seu tempo).
        if (!inside(col, row)) { call('move', name, a.col, a.row, STEP_MS, a.level); return STEP_MS; }
        return moveTo(name, col, row, thread);
      }
      case 'pular': call('jump', name, JUMP_MS); return JUMP_MS;
      case 'irAte': {
        var target = actor(arg);
        if (!target || target === a) return 0;
        thread.path = pathTo(a, target.col, target.row, target.level);
        // Só o último passo do Ir até apresenta a dupla. Andar preserva a sobreposição normal.
        if (thread.path.length) thread.path[thread.path.length - 1][3] = arg;
        return 0;
      }
      case 'voltar': thread.path = pathTo(a, a.startCol, a.startRow, 0); return 0;
      case 'cara':
        if (['feliz', 'triste', 'bravo', 'surpreso'].indexOf(arg) < 0) return 0;
        a.face = arg; call('face', name, arg); return 0;
      case 'mostrar':
        a.visible = arg !== 'sumir'; call('visible', name, a.visible);
        // Quem some deixa de encostar: aparecer de novo na mesma casa é um encontro novo.
        if (!a.visible) Object.keys(S.touching).forEach(function (key) {
          if (key.split('|').indexOf(name) >= 0) delete S.touching[key];
        });
        else checkContacts(name, signalFrom(thread));
        // Dois comandos opostos seguidos não podem se anular antes de o palco desenhar.
        return next && next.m === 'mostrar' && next.a[0] !== arg ? STEP_MS : 0;
      case 'tamanho':
        a.size = Math.max(MIN_SIZE, Math.min(MAX_SIZE, arg === 'diminuir' ? a.size / SIZE_STEP : a.size * SIZE_STEP));
        call('size', name, a.size); return 0;
      case 'desenho': a.frame = /^[1-4]$/.test(String(arg)) ? Number(arg) : 1; call('frame', name, a.frame); return window.__szCenaVivaJeito === 'faisca' ? STEP_MS : 0;
      // Virar: cada vez olha para o outro lado (espelho).
      case 'virar': a.flip = !a.flip; call('flip', name, a.flip); return 0;
      case 'luz': {
        var on = arg !== 'apagar', was = S.light;
        S.light = on; call('light', on);
        if (on && !was) fire('acender', null, signalFrom(thread));
        return 0;
      }
      case 'falar': return Math.max(0, Number(call('recording', name, arg)) || 0);
      case 'som': call('sound', name, arg); return SOUND_MS;
      case 'nota': call('note', name, arg); return NOTE_MS;
      case 'esperar': return WAIT_MS[String(arg)] || WAIT_MS['1'];
      case 'estrela': {
        if (S.stars >= MAX_STARS) return 0;
        changeStars(S.stars + 1, true, thread);
        return 0;
      }
      case 'iniciarEstrelas':
      case 'acrescentarEstrelas':
      case 'retirarEstrelas': {
        var amount = Number(arg), minimum = step.m === 'iniciarEstrelas' ? 0 : 1;
        if (!isFinite(amount) || amount % 1 !== 0 || amount < minimum || amount > MAX_STARS) return 0;
        if (step.m === 'iniciarEstrelas') { S.counterControls = true; S.initialStars = amount; changeStars(amount, false, thread); }
        else changeStars(S.stars + (step.m === 'retirarEstrelas' ? -amount : amount), step.m === 'acrescentarEstrelas', thread);
        return 0;
      }
      case 'reiniciarEstrelas': S.counterControls = true; changeStars(S.initialStars, false, thread); return 0;
      case 'enviarSinal': return sendSignal(thread, arg);
      case 'mudarCena': return changeScene(arg, signalFrom(thread));
      case 'fim':
        S.ended = true; stopAll(); call('celebrate'); return -1;
    }
    return 0;
  }

  function changeStars(value, award, thread) {
    var before = S.stars;
    S.stars = Math.max(0, Math.min(MAX_STARS, value));
    if (S.counterControls) call('stars', S.stars, S.initialStars); else call('stars', S.stars);
    var reached = S.stars;
    if (award && reached > before) fire('juntar', function (script) { return Number(script.com[0]) === reached; }, signalFrom(thread));
  }

  function sendSignal(thread, token) {
    if (STATES.signals.indexOf(token) < 0) return 0;
    if (S.pendingSignals >= STATES.pendingSignals) return halt(thread, 'Muitos sinais foram enviados juntos. A sequência parou; coloque uma espera e rode de novo.');
    var signal = signalFrom(thread) || { trail: [thread.script], budget: { left: STATES.signalDeliveries }, from: thread };
    var generation = S.signalGeneration;
    S.pendingSignals += 1;
    S.signal = token;
    call('signal', token);
    later(function () {
      if (generation !== S.signalGeneration) return;
      S.pendingSignals -= 1;
      fire('sinal', function (script) { return script.com[0] === token; }, signal);
    }, TICK_MS);
    return TICK_MS;
  }

  function changeScene(scene, signal) {
    // Sem "Quando cena", mudar o fundo é só mais um passo.
    var transition = S.scripts.some(function (script) { return script.quando === 'cena'; });
    if (!isName(scene) || scene === S.scene) return transition ? -1 : STEP_MS;
    if (transition) stopAll();
    else cancelPendingSignals();
    S.scene = scene;
    call('scene', scene);
    if (!transition) return STEP_MS;
    fire('cena', function (script) { return script.com[0] === scene; }, signal);
    return -1;
  }

  // ---------------------------------------------------------------- partida
  function setup(def) {
    TRACE = window.__szCenaVivaJeito === 'explorador' || window.__szCenaVivaJeito === 'faisca';
    S.def = def;
    placeCast(def && def.elenco);
    S.scene = def && isName(def.inicio) ? def.inicio : 'pronta:praia';
    S.scripts = [];
    (def && Array.isArray(def.roteiros) ? def.roteiros : []).forEach(function (r) {
      if (!r || EVENTS.indexOf(r.quando) < 0 || !isName(r.quem) || typeof r.fazer !== 'function') return;
      S.scripts.push({
        quando: r.quando, quem: r.quem, com: Array.isArray(r.com) ? r.com.map(String) : [],
        steps: record(r.fazer, SELF)
      });
    });
  }

  function mountStage() {
    call('mount', {
      palco: S.def && S.def.palco === '3d' ? '3d' : '2d', cols: COLS, rows: ROWS,
      scene: S.scene, light: S.light, stars: S.stars, parado: S.waiting === true, bandeira: S.flag === true,
      initialStars: S.initialStars, counterControls: S.counterControls, condition: S.condition, notice: S.notice, signal: S.signal,
      inicio: S.def && isName(S.def.inicio) ? S.def.inicio : S.scene,
      escolhido: S.def && isName(S.def.escolhido) ? S.def.escolhido : '',
      cenas: scenesUsed(),
      actors: S.order.map(function (name) { var a = S.actors[name]; return { quem: name, col: a.col, row: a.row }; })
    });
  }

  /** As cenas que os programas usam (para a fileira de cenas do palco). */
  function scenesUsed() {
    var out = [];
    function add(name) { if (isName(name) && out.indexOf(name) < 0) out.push(name); }
    function visit(steps) {
      steps.forEach(function (step) {
        if (step.m === 'mudarCena') add(step.a && step.a[0]);
        if (step.steps) visit(step.steps);
      });
    }
    S.scripts.forEach(function (script) {
      if (script.quando === 'cena') add(script.com[0]);
      visit(script.steps);
    });
    return out;
  }

  function begin() {
    S.started = true;
    // O documento que nasceu de arrumar o palco abre PARADO (a dica do Estúdio vale uma vez):
    // nada acontece até o Rodar.
    var hold = window.__szCenaVivaParado;
    if (hold) {
      try { delete window.__szCenaVivaParado; } catch (e) { window.__szCenaVivaParado = false; }
      S.waiting = true;
      S.flag = hold === 'bandeira';
      mountStage();
      return;
    }
    mountStage();
    fire('comecar');
    fire('cena', function (script) { return script.com[0] === S.scene; });
  }

  function reset(keepProject) {
    var stage = S.stage, project = S.project, lastDef = S.lastDef;
    S.generation += 1;
    clearTimers();
    stopAll();
    call('stop');
    var generation = S.generation;
    S = fresh(stage);
    S.generation = generation;
    if (keepProject) { S.project = project; S.lastDef = lastDef; }
  }

  /** O programa inteiro: o palco e os programas de cada chapéu. Começa sozinho. */
  function api_cena (def) {
    if (S.disposed) return;
    // Uma segunda cena no mesmo projeto SUBSTITUI a primeira: nada do que ela fazia continua.
    if (S.started) {
      var project = S.project;
      reset(true);
      S.project = project;
    }
    // Guardada para o Rodar de um código sem o runProject (escrito à mão no modo Código).
    S.lastDef = def || {};
    setup(S.lastDef);
    begin();
  };
  function api_runProject (fn) {
    reset(false);
    S.project = typeof fn === 'function' ? fn : null;
    if (!S.project) return;
    try { S.project(); } catch (e) { warn('o projeto parou com um erro', e); }
  };
  /** Rodar de novo, do começo: as casas, as estrelas e a luz voltam ao início. */
  function api_restart () {
    var project = S.project, lastDef = S.lastDef;
    reset(true);
    if (project) {
      try { project(); } catch (e) { warn('o projeto parou com um erro', e); }
      return;
    }
    // Sem o runProject (código escrito à mão), roda de novo a última cena.
    if (lastDef) api_cena(lastDef);
  };
  /** Parar: tudo fica onde está; nada mais acontece até rodar de novo. */
  function api_stop () {
    S.generation += 1;
    clearTimers();
    stopAll();
    S.ended = true;
    call('stop');
  };
  function api_pause () {
    if (S.paused) return;
    S.pausedAt = clock();
    S.paused = true;
    var now = clock();
    S.timers.forEach(function (t) {
      if (t.handle === null) return;
      clearTimeout(t.handle);
      t.handle = null;
      t.left = Math.max(0, t.due - now);
    });
    call('pause');
  };
  function api_resume () {
    if (!S.paused) return;
    if (S.pausedAt !== null) S.pausedMs += clock() - S.pausedAt;
    S.pausedAt = null;
    S.paused = false;
    S.timers.forEach(arm);
    call('resume');
  };
  function api_disposeAll () {
    reset(false);
    // Descartado, o motor não avisa mais nada (o Estúdio apaga o bloco aceso a cada documento).
    TRACE = false;
    if (traceTimer !== null) { clearTimeout(traceTimer); traceTimer = null; }
    S.disposed = true;
    call('dispose');
  };
  /** O palco avisa que a criança tocou num personagem. */
  function api_tocar (name) {
    var a = actor(name);
    if (!a || !a.visible) return;
    fire('tocar', function (script) { return script.quem === name; });
  };
  /** O palco se apresenta (2D ou 3D); sem palco, o motor roda sem desenhar. */
  function api_usarPalco (stage) {
    S.stage = stage && typeof stage === 'object' ? stage : NULL_STAGE;
    // Um palco que chega depois da partida começar só desenha o que já está em cena.
    if (S.started) mountStage();
  };
  /** O retrato da cena, para o palco desenhar e para a conferência ler. */
  function api_estado () {
    return {
      palco: S.def && S.def.palco === '3d' ? '3d' : '2d', cena: S.scene, luz: S.light, estrelas: S.stars,
      estrelasIniciais: S.initialStars, condicao: S.condition ? { id: S.condition.id, resultado: S.condition.resultado } : null,
      aviso: S.notice, sinal: S.signal,
      fim: S.ended, rodando: S.threads.length,
      personagens: S.order.map(function (name) {
        var a = S.actors[name];
        var state = { quem: name, coluna: a.col, linha: a.row, aparece: a.visible, tamanho: a.size, cara: a.face, desenho: a.frame, virado: a.flip };
        if (S.def && S.def.palco === '3d') state.altura = a.level;
        return state;
      })
    };
  };
  window.SZCenaViva = {
    cena: api_cena,
    runProject: api_runProject,
    restart: api_restart,
    stop: api_stop,
    pause: api_pause,
    resume: api_resume,
    disposeAll: api_disposeAll,
    tocar: api_tocar,
    usarPalco: api_usarPalco,
    estado: api_estado,
    COLUNAS: COLS,
    LINHAS: ROWS
  };
})();
`.replace('/*__SZ_CENA_STATES__*/ {}', () =>
  JSON.stringify({
    conditions: CENA_CONDITION_IDS,
    signals: CENA_SIGNAL_IDS,
    maxStars: CENA_MAX_STARS,
    untilIterations: CENA_MAX_UNTIL_ITERATIONS,
    untilActiveMs: CENA_MAX_UNTIL_ACTIVE_MS,
    signalDeliveries: CENA_MAX_SIGNAL_DELIVERIES,
    pendingSignals: CENA_MAX_PENDING_SIGNALS,
  }),
)
