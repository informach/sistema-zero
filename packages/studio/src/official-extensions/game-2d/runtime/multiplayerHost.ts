/**
 * Capacidade nativa privada de apresentação. Só existe com o registrador confiável do executor.
 * O motor guarda a pose compartilhada antes da apresentação; a física local não a sobrescreve.
 * Não oferece rede, identidade ou regras e não acrescenta métodos à API da criança.
 */
export const gameTwoDMultiplayerHostRuntime = `
  (function () {
    var own = Object.getOwnPropertyDescriptor;
    var hasOwn = Object.hasOwn;
    var bootstrap = own(window, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP');
    if (!bootstrap || !hasOwn(bootstrap, 'value') || !bootstrap.value) return;
    var registration = own(bootstrap.value, 'registerGame2d');
    if (!registration || !hasOwn(registration, 'value') || typeof registration.value !== 'function') return;
    var register = registration.value.bind(bootstrap.value);
    var defineProperties = Object.defineProperties;
    var freeze = Object.freeze;
    var create = Object.create;
    var extensible = Object.isExtensible;
    var finite = Number.isFinite;
    var isManaged = _managedSprites.has.bind(_managedSprites);
    var isDestroyed = _destroyedSprites.has.bind(_destroyedSprites);
    var states = new WeakMap();
    var getState = states.get.bind(states), putState = states.set.bind(states);
    var born = new WeakMap();
    var getBorn = born.get.bind(born), putBorn = born.set.bind(born);
    var active = new Set();
    var add = active.add.bind(active), remove = active.delete.bind(active), each = active.forEach.bind(active);
    var bindings = new WeakMap();
    var getBinding = bindings.get.bind(bindings), putBinding = bindings.set.bind(bindings);
    var fields = ['x', 'y', 'w', 'h', 'vx', 'vy', 'angle'];
    var generation = 1, count = 0, disposed = false;
    var following = null, localCameraX = camera.x, localCameraY = camera.y;
    var warn = typeof console.warn === 'function' ? console.warn.bind(console) : null;
    var reportError = typeof console.error === 'function' ? console.error.bind(console) : null;
    function unavailable(message) {
      var error = new Error(message || 'Este personagem não tem mais um vínculo válido com a partida.');
      error.name = 'MultiplayerPresentationUnavailable';
      throw error;
    }
    function record(entries) {
      var result = create(null);
      for (var key in entries) if (hasOwn(entries, key))
        defineProperties(result, (function () {
          var descriptor = create(null);
          var attributes = create(null);
          attributes.value = entries[key]; attributes.enumerable = true;
          descriptor[key] = attributes;
          return descriptor;
        })());
      return freeze(result);
    }
    function good(values) {
      for (var i = 0; i < fields.length; i++) if (!finite(values[fields[i]])) return false;
      return values.w > 0 && values.h > 0;
    }
    function nativeState(sprite) {
      // A prova de identidade vem antes de qualquer acesso ao objeto, inclusive ao protótipo.
      if (!sprite || typeof sprite !== 'object' || !isManaged(sprite) || isDestroyed(sprite) || getBorn(sprite) !== generation)
        unavailable('Use um personagem criado pelo motor nesta execução da partida.');
      var existing = getState(sprite);
      if (existing) {
        if (existing.owner) unavailable('Este personagem já está ligado à partida.');
        if (!good(existing.values)) unavailable('A posição ou o tamanho deste personagem não é válido.');
        return existing;
      }
      if (!extensible(sprite)) unavailable('O personagem precisa permitir a ligação à partida.');
      var values = create(null);
      for (var i = 0; i < fields.length; i++) {
        var name = fields[i], property = own(sprite, name);
        if (property && (!hasOwn(property, 'value') || !property.configurable || !property.writable))
          unavailable('O personagem tem uma propriedade que não pode ser ligada à partida.');
        values[name] = property ? property.value : name === 'angle' ? 0 : undefined;
      }
      if (!good(values)) unavailable('A posição ou o tamanho deste personagem não é válido.');
      var state = { values: values, owner: null, binding: null, warned: false, hidden: false };
      var descriptors = create(null);
      function field(name) {
        var attributes = create(null);
        attributes.enumerable = true;
        attributes.configurable = false;
        attributes.get = function () { return state.values[name]; };
        attributes.set = function (value) {
            if (!state.owner) { state.values[name] = value; return; }
            if (value === state.values[name] || state.warned) return;
            state.warned = true;
            if (warn) warn('Este personagem é compartilhado. Use os blocos de regras da partida para movê-lo.');
        };
        return attributes;
      }
      for (var i = 0; i < fields.length; i++) descriptors[fields[i]] = field(fields[i]);
      // O objeto é nativo e todos os descritores foram conferidos sem executar código autoral.
      defineProperties(sprite, descriptors);
      putState(sprite, state);
      return state;
    }
    function pose(raw) {
      if (!raw || typeof raw !== 'object') unavailable('A pose confirmada do personagem é inválida.');
      var result = create(null), names = ['x', 'y', 'w', 'h', 'angle'];
      for (var i = 0; i < names.length; i++) {
        var name = names[i], property = own(raw, name);
        if (!property || !hasOwn(property, 'value') || !finite(property.value))
          unavailable('A pose confirmada do personagem é inválida.');
        result[name] = property.value;
      }
      if (result.w <= 0 || result.h <= 0) unavailable('O tamanho confirmado do personagem é inválido.');
      return result;
    }
    function resetGeneration() {
      if (disposed) return;
      generation++;
      each(function (binding) { binding.retire(); });
    }
    var port = record({
      bind: function (sprite, onClosed) {
        if (onClosed !== undefined && typeof onClosed !== 'function') unavailable('O aviso do vínculo é inválido.');
        if (disposed || count >= 128) unavailable('A apresentação desta partida não aceita mais personagens.');
        var state = nativeState(sprite), epoch = generation, token = create(null), released = false;
        function close(retire) {
          if (released) return;
          released = true;
          if (following && following.binding === binding) following = null;
          if (state.owner === token) {
            state.owner = null; state.binding = null; state.hidden = retire;
          }
          remove(binding);
          count--;
          if (onClosed) {
            try { onClosed(); }
            catch (error) { if (warn) warn('Não foi possível avisar o encerramento do vínculo da partida.'); }
          }
        }
        function live() {
          if (disposed || released || epoch !== generation || state.owner !== token || isDestroyed(sprite))
            unavailable();
        }
        var binding = record({
          apply: function (raw) {
            live();
            var next = pose(raw);
            state.values.x = next.x; state.values.y = next.y;
            state.values.w = next.w; state.values.h = next.h; state.values.angle = next.angle;
            state.values.vx = 0; state.values.vy = 0;
          },
          release: function () { close(false); },
          retire: function () { close(true); }
        });
        putBinding(binding, { state: state, live: live });
        state.binding = binding;
        state.owner = token;
        state.warned = false;
        state.hidden = false;
        state.values.vx = 0; state.values.vy = 0;
        add(binding); count++;
        return binding;
      },
      follow: function (binding) {
        var target = binding && typeof binding === 'object' ? getBinding(binding) : null;
        if (disposed || !target) unavailable('Use um personagem ligado a esta partida para acompanhar com a câmera.');
        target.live();
        var selection = { binding: binding, state: target.state };
        following = selection;
        return function () { if (following === selection) following = null; };
      },
      stageSize: function () {
        // Recipient confirmations must not depend on rAF for an offscreen sandbox.
        // While parsing, preserve the authored canvas that has not arrived yet.
        if (!disposed && !_stageCtx && typeof document !== 'undefined' && document.body && document.readyState !== 'loading') ensureStage();
        if (disposed || !_stageCanvas || !_stageCtx) return null;
        return record({ width: stageW(_stageCtx), height: stageH(_stageCtx) });
      },
      present: function (prepare, paint, onError) {
        if (disposed || typeof prepare !== 'function' || typeof paint !== 'function' || typeof onError !== 'function')
          unavailable('A apresentação precisa de um executor válido.');
        function stop() {
          if (_multiplayerPresentationFrame !== phase) return;
          _multiplayerPresentationFrame = null;
          if (!_driverHasWork()) _suspendDriver();
        }
        function invoke(callback) {
          if (disposed || _multiplayerPresentationFrame !== phase) return;
          try { callback(); }
          catch (error) {
            stop();
            try { onError(error); }
            catch (reportingError) { if (reportError) reportError('[multiplayer] falha ao informar erro da apresentação', reportingError); }
          }
        }
        function prepareStage() {
          // A native frame may run while the body is still parsing, before its canvas arrives.
          // Only after parsing may the ordinary implicit-stage path adopt/create the canvas.
          if (!_stageCtx && typeof document !== 'undefined' && document.body && document.readyState !== 'loading') ensureStage();
          prepare();
        }
        var phase = record({ prepare: function () { invoke(prepareStage); }, paint: function () { invoke(paint); } });
        _multiplayerPresentationFrame = phase;
        _ensureDriver();
        return stop;
      },
      reset: resetGeneration,
      dispose: function () {
        if (disposed) return;
        disposed = true;
        _multiplayerPresentationFrame = null;
        if (!_driverHasWork()) _suspendDriver();
        following = null;
        each(function (binding) { binding.release(); });
        _multiplayerSpriteCreated = undefined;
        _multiplayerSpriteDestroyed = undefined;
        _multiplayerSpriteVisible = undefined;
      }
    });
    // Camera writes remain the project's own intention. Only reads during the host's follow
    // use the confirmed pose, so detaching restores the latest intention without a frame patch.
    var cameraDescriptors = create(null);
    function cameraField(axis) {
      var attributes = create(null);
      attributes.enumerable = true;
      attributes.get = function () {
        if (!disposed && following) {
          var values = following.state.values;
          return axis === 'x' ? values.x + values.w / 2 - stageWidth() / 2
            : values.y + values.h / 2 - stageHeight() / 2;
        }
        return axis === 'x' ? localCameraX : localCameraY;
      };
      attributes.set = function (value) {
        if (axis === 'x') localCameraX = value; else localCameraY = value;
      };
      return attributes;
    }
    cameraDescriptors.x = cameraField('x'); cameraDescriptors.y = cameraField('y');
    defineProperties(camera, cameraDescriptors);
    _multiplayerSpriteVisible = function (sprite) {
      var state = getState(sprite);
      return disposed || !state || !state.hidden;
    };
    // Only this module knows these accessors. Observation reads their backing data without
    // calling a getter from the child's source or recognizing a lookalike descriptor.
    _multiplayerReadOwnData = function (sprite, key) {
      var state = getState(sprite);
      return state && hasOwn(state.values, key) ? { found: true, value: state.values[key] } : null;
    };
    _multiplayerSpriteCreated = function (sprite) { putBorn(sprite, generation); };
    _multiplayerSpriteDestroyed = function (sprite) {
      var state = getState(sprite);
      if (!state || !state.owner) return;
      // Retirar o vínculo da capacidade evita reter sprites destruídos ou esgotar o limite.
      if (state.binding) state.binding.release();
    };
    _registerRuntimeDomain('multiplayer-native-host', {
      reset: function () { resetGeneration(); _ensureDriver(); },
      pause: function () { _ensureDriver(); }
    });
    register(port);
  })();
`
