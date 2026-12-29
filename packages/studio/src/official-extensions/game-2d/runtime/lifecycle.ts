export const gameTwoDLifecycleRuntime = composeGameTwoDLifecycleRuntime(false)

/** Native presentation surrounds authored frames without becoming a child callback. */
export function composeGameTwoDLifecycleRuntime(nativeHost: boolean): string {
  return (
    `  // ---- Ciclo de vida da partida ----
  // Há UM scheduler físico, mas ele compõe todos os blocos "A cada quadro".
  // Cada bloco gerado fornece o próprio id estável: executar de novo o MESMO
  // bloco substitui seu callback; blocos diferentes continuam coexistindo.
  var _loopHandlers = Object.create(null);
  var _loopOrder = [];
  var _startHandlers = Object.create(null);
  var _startOrder = [];
  var _restarting = false;
  var _handlerIds = new WeakMap();
  var _nextHandlerId = 1;
  var _driverFrame = 0;
  var _driverTickActive = false;
  var _driverGeneration = 0;
  var _lastDriverTime = null;
  var _frameAccumulator = 0;
  var _consecutiveDroppedTicks = 0;
  var _runningLoopId = null;
  var _activeProjectCallbacks = 0;
  // Absolute for this loaded motor: errors before the first observation still matter.
  var _observationErrors = 0;
  var _restartBoundarySignal = {};
  var FIXED_FRAME_MS = 1000 / 60;
  var MAX_CATCH_UP_STEPS = 5;

  function _resetDriverClock() {
    _lastDriverTime = null;
    _frameAccumulator = 0;
    _consecutiveDroppedTicks = 0;
  }

  function _suspendDriver() {
    _driverGeneration++;
    if (_driverFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(_driverFrame);
    }
    _driverFrame = 0;
    _resetDriverClock();
  }

  /** A partida mudou enquanto um callback da criança estava em execução. */
  function _runGenerationChanged(generation) {
    return generation !== _driverGeneration;
  }

  /**
   * Toda função entregue pela criança ao runtime atravessa esta fronteira. Um
   * restart lança um sinal privado que sobe por callbacks compostos e só é
   * consumido na chamada raiz, encerrando a pilha antiga por completo.
   */
  function _invokeProjectCallback(fn, thisArg, args) {
    var projectLifecycle = window.__SZProjectLifecycle;
    if (projectLifecycle && typeof projectLifecycle.run === 'function') {
      return projectLifecycle.run(fn, thisArg, args);
    }
    var isRootCallback = _activeProjectCallbacks === 0;
    _activeProjectCallbacks++;
    try {
      return fn.apply(thisArg, args || []);
    } catch (error) {
      if (error === _restartBoundarySignal && isRootCallback) return;
      throw error;
    } finally {
      _activeProjectCallbacks--;
    }
  }

  function _endRestartedCallback() {
    var projectLifecycle = window.__SZProjectLifecycle;
    if (projectLifecycle && typeof projectLifecycle.endCallback === 'function') {
      projectLifecycle.endCallback();
      return;
    }
    if (_activeProjectCallbacks > 0) throw _restartBoundarySignal;
  }

  function _stableHandlerId(prefix, explicitId, fn) {
    if (typeof explicitId === 'string' && explicitId) return prefix + ':' + explicitId;
    var known = _handlerIds.get(fn);
    if (!known) {
      known = prefix + ':funcao-' + _nextHandlerId++;
      _handlerIds.set(fn, known);
    }
    return known;
  }

  function _removeOrdered(registry, order, id) {
    if (!registry[id]) return;
    delete registry[id];
    var index = order.indexOf(id);
    if (index !== -1) order.splice(index, 1);
  }

  /** Remove só a inscrição que realmente falhou, mesmo se o driver mudou no callback. */
  function _removeOrderedIfCurrent(registry, order, id, expected) {
    if (registry[id] !== expected) return;
    _removeOrdered(registry, order, id);
  }

  function _reportHandlerError(kind, id, error) {
    _observationErrors++;
    var message = error && error.message ? error.message : String(error);
    var key = 'erro:' + kind + ':' + id + ':' + message;
    if (_warnedOnce[key]) return;
    _warnedOnce[key] = true;
    var text = 'SZGame2D: parei o bloco ' + kind + ' porque aconteceu um erro: ' + message;
    try {
      // No Estúdio o erro vai como erro de execução, com a linha do bloco (o interceptor acha no
      // stack); fora dele (jogar publicado, testes), o console.error de sempre.
      if (typeof window !== 'undefined' && typeof window.__szReportCaughtError === 'function')
        window.__szReportCaughtError(error, text);
      else console.error(text);
    } catch (ignored) {}
  }

  function _driverHasWork() {
    return _loopOrder.length > 0 || (typeof _overlapOrder !== 'undefined' && _overlapOrder.length > 0) || (_spriteScene && _spriteScene.active())` +
    (nativeHost ? ' || !!_multiplayerPresentationFrame' : '') +
    `;
  }

  function _runSimulationFrame() {
    if (_paused) return;
` +
    (nativeHost
      ? "    if (!(_loopOrder.length > 0 || (typeof _overlapOrder !== 'undefined' && _overlapOrder.length > 0) || (_spriteScene && _spriteScene.active()))) return;\n"
      : '') +
    `    var generation = _driverGeneration;
    _frameStamp++;
    _particlesDrawnThisFrame = false;
    if (_spriteScene && _spriteScene.active()) {
      _spriteScene.step(1 / 60);
      if (_runGenerationChanged(generation)) return;
      clear();
    }
    var loops = _loopOrder.slice();
    for (var i = 0; i < loops.length; i++) {
      if (_paused || (_spriteScene && _spriteScene.simulationBlocked())) break;
      var id = loops[i];
      var fn = _loopHandlers[id];
      if (typeof fn !== 'function') continue;
      _runningLoopId = id;
      try { _invokeProjectCallback(fn, undefined, []); }
      catch (error) {
        _reportHandlerError('“A cada quadro”', id, error);
        _removeOrderedIfCurrent(_loopHandlers, _loopOrder, id, fn);
      }
      _runningLoopId = null;
      if (_runGenerationChanged(generation)) return;
    }
    if (!_spriteScene || !_spriteScene.simulationBlocked()) _runOverlapHandlers();
    if (_runGenerationChanged(generation)) return;
    if (_spriteScene && _spriteScene.active()) {
      _spriteScene.draw('world');
    }
    // Partículas são desenhadas uma vez depois de TODOS os blocos de quadro.
    if (!_particlesDrawnThisFrame && particles.length) {
      try { _camWrap(drawParticles)(ensureStage()); }
      catch (error) { _reportHandlerError('de partículas', 'interno', error); }
    }
    if (_spriteScene && _spriteScene.active()) { _spriteScene.draw('front'); _spriteScene.draw('hud'); }
  }

  function _driverTick(timestamp) {
    _driverFrame = 0;
    _driverTickActive = true;
    var generation = _driverGeneration;
    try {
      if (!_driverHasWork()) {
        _resetDriverClock();
        return;
      }
` +
    (nativeHost
      ? `      var presentation = _multiplayerPresentationFrame;
      if (presentation) presentation.prepare();
      if (_runGenerationChanged(generation)) return;
`
      : '') +
    `      if (typeof timestamp !== 'number') {
        _runSimulationFrame();
      } else {
        if (_lastDriverTime === null) {
          _lastDriverTime = timestamp;
          _frameAccumulator += FIXED_FRAME_MS;
        } else {
          var elapsed = Math.max(0, Math.min(250, timestamp - _lastDriverTime));
          _lastDriverTime = timestamp;
          _frameAccumulator += elapsed;
        }
        var steps = 0;
        while (_frameAccumulator + 0.0001 >= FIXED_FRAME_MS && steps < MAX_CATCH_UP_STEPS) {
          _frameAccumulator -= FIXED_FRAME_MS;
          _runSimulationFrame();
          steps++;
          if (_runGenerationChanged(generation)) return;
        }
        if (steps === MAX_CATCH_UP_STEPS && _frameAccumulator >= FIXED_FRAME_MS) {
          _frameAccumulator = _frameAccumulator % FIXED_FRAME_MS;
          _consecutiveDroppedTicks++;
          // Um frame isolado pode atrasar por DevTools, resize ou trabalho do próprio
          // navegador. Só há problema pedagógico quando o jogo perde tempo em vários
          // ticks visíveis seguidos. Troca de aba/blur zera o relógio logo abaixo.
          if (_consecutiveDroppedTicks >= 3 && !(typeof document !== 'undefined' && document.hidden)) {
            warnOnce('quadros-atrasados', 'o jogo está demorando para desenhar há vários quadros; descartei atualizações atrasadas para ele continuar responsivo.');
          }
        } else {
          _consecutiveDroppedTicks = 0;
        }
      }
` +
    (nativeHost
      ? `      if (presentation && presentation === _multiplayerPresentationFrame) presentation.paint();
`
      : '') +
    `    } finally {
      _driverTickActive = false;
      _ensureDriver();
    }
  }

  function _ensureDriver() {
    if (` +
    (nativeHost ? '(!_paused || !!_multiplayerPresentationFrame)' : '!_paused') +
    ` && !_driverTickActive && !_driverFrame && _driverHasWork()) {
      _driverFrame = requestAnimationFrame(_driverTick);
    }
  }

  /** Registra um comportamento de quadro. Blocos diferentes rodam juntos. */
  // Carimbo do quadro atual: avança 1× por passada do "a cada quadro do jogo"
  // (nunca em pausa). O piscar de invencibilidade decai por ESTE carimbo, não por
  // desenho — desenhar o mesmo sprite 2× não devora a invencibilidade pela metade,
  // e a pausa não a consome. Sem loop ativo, o decaimento cai no modo antigo.
  var _frameStamp = 0;
  function gameLoop(fn, id) {
    if (typeof fn !== 'function') return function () {};
    var handlerId = _stableHandlerId('quadro', id, fn);
    if (!_loopHandlers[handlerId]) _loopOrder.push(handlerId);
    _loopHandlers[handlerId] = fn;
    _ensureDriver();
    function stop() {
      _removeOrdered(_loopHandlers, _loopOrder, handlerId);
      if (!_driverHasWork() && _driverFrame) {
        cancelAnimationFrame(_driverFrame);
        _driverFrame = 0;
      }
    }
    return stop;
  }

  /** Registra e executa a preparação de uma partida; restart() repete este corpo. */
  function onStart(fn, id) {
    if (typeof fn !== 'function') return;
    var handlerId = _stableHandlerId('inicio', id, fn);
    if (!_startHandlers[handlerId]) _startOrder.push(handlerId);
    _startHandlers[handlerId] = fn;
    try { _invokeProjectCallback(fn, undefined, []); }
    catch (error) {
      _reportHandlerError('“Ao iniciar”', handlerId, error);
      _removeOrderedIfCurrent(_startHandlers, _startOrder, handlerId, fn);
    }
  }

  _registerRuntimeDomain('lifecycle', {
    reset: function () {
      _suspendDriver();
      _loopHandlers = Object.create(null);
      _loopOrder = [];
      _runningLoopId = null;
      _frameStamp = 0;
    }
  });

`
  )
}
