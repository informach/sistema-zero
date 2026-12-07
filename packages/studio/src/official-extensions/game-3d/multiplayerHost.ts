/**
 * Capacidade nativa privada de apresentação do Jogo 3D (Etapa 3, decisão de 06/12/2026: o objeto
 * que a criança cria vira o jogador, como no Jogo 2D).
 *
 * Só existe na variante Multiplayer do runtime (`multiplayerRuntime.ts`), com o registrador
 * confiável do executor. A identidade vem do próprio motor: o objeto nasceu por `addMesh`
 * (`createBox`, `createSphere`, `createCylinder`, `createCapsule`, `createBlock`,
 * `createModelFile`) nesta execução, e as peças `position`, `quaternion` e `rotation` são as que
 * o motor criou com ele; nada é lido de campos copiados nem por um getter da criança.
 *
 * Enquanto o vínculo vale, a posição e o giro do objeto ficam presos à pose confirmada pela
 * partida: a física local, os blocos de movimento e as escritas da criança são ignorados, com um
 * aviso só. O tamanho continua o do objeto da criança. A câmera de quem hospeda acompanha o
 * objeto (`hostFollowCamera`) e solta ao encerrar. Recomeçar, apagar o objeto ou descartar a cena
 * encerram o vínculo. Não oferece rede, identidade ou regras e não acrescenta métodos ao
 * `SZGame3D` da criança.
 *
 * Os ganchos abaixo entram no texto do motor só na variante Multiplayer; o runtime individual
 * conserva os mesmos bytes (`__tests__/multiplayerHost.test.ts`).
 */

/** Declarações dos ganchos, no topo do motor. */
export const gameThreeDMultiplayerDeclare = `  var _multiplayerObjectCreated;
  var _multiplayerObjectRemoved;
  var _multiplayerWorldDisposed;
  var _multiplayerPresentationFrame;
  var _multiplayerReset;
  var _multiplayerSceneUnavailable;
`

/** Dentro de `addMesh`, depois de registrar o objeto da criança na cena. */
export const gameThreeDMultiplayerCreated = `    if (_multiplayerObjectCreated) _multiplayerObjectCreated(mesh, world);
`

/** Dentro de `removeObject`, na primeira remoção. */
export const gameThreeDMultiplayerRemoved = `    if (_multiplayerObjectRemoved) _multiplayerObjectRemoved(mesh);
`

/** Dentro de `disposeWorld`, quando a cena é descartada. */
export const gameThreeDMultiplayerWorldDisposed = `    if (_multiplayerWorldDisposed) _multiplayerWorldDisposed(world);
`

/** No começo do quadro da cena vigente, antes dos blocos da criança. */
export const gameThreeDMultiplayerFrame = `        if (_multiplayerPresentationFrame && ruled) _multiplayerPresentationFrame.prepare();
`

/** No começo do recomeço, antes de descartar as cenas. */
export const gameThreeDMultiplayerReset = `    if (_multiplayerReset) _multiplayerReset();
`

/**
 * Em volta da criação do desenho da cena (`_setupWorld`): sem WebGL (desligado, driver bloqueado,
 * contextos esgotados), o motor avisa a partida antes de devolver o erro de sempre ao projeto. Sem
 * isso, a tela ficava parada e a partida nunca falhava.
 */
export const gameThreeDMultiplayerRendererTry = `    try { /* a cena da partida */
`
export const gameThreeDMultiplayerRendererCatch = `    } catch (rendererError) {
      if (_multiplayerSceneUnavailable) _multiplayerSceneUnavailable(rendererError);
      throw rendererError;
    }
`

/** A porta, no fim do motor (depois de `window.SZGame3D`). */
export const gameThreeDMultiplayerHostRuntime = `  (function () {
    var own = Object.getOwnPropertyDescriptor;
    var hasOwn = Object.hasOwn;
    var bootstrap = own(window, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP');
    if (!bootstrap || !hasOwn(bootstrap, 'value') || !bootstrap.value) return;
    var registration = own(bootstrap.value, 'registerGame3d');
    if (!registration || !hasOwn(registration, 'value') || typeof registration.value !== 'function') return;
    var register = registration.value.bind(bootstrap.value);
    var defineProperty = Object.defineProperty;
    var defineProperties = Object.defineProperties;
    var freeze = Object.freeze;
    var create = Object.create;
    var extensible = Object.isExtensible;
    var finite = Number.isFinite;
    var sqrt = Math.sqrt;
    var scratchQuaternion = new THREE.Quaternion();
    var scratchEuler = new THREE.Euler();
    var setScratch = scratchQuaternion.set.bind(scratchQuaternion);
    var eulerOf = scratchEuler.setFromQuaternion.bind(scratchEuler);
    var born = new WeakMap();
    var getBorn = born.get.bind(born), putBorn = born.set.bind(born);
    var gone = new WeakSet();
    var isGone = gone.has.bind(gone), putGone = gone.add.bind(gone);
    var deadWorlds = new WeakSet();
    var isDeadWorld = deadWorlds.has.bind(deadWorlds), putDeadWorld = deadWorlds.add.bind(deadWorlds);
    var states = new WeakMap();
    var getState = states.get.bind(states), putState = states.set.bind(states);
    var active = new Set();
    var add = active.add.bind(active), remove = active.delete.bind(active), each = active.forEach.bind(active);
    var bindings = new WeakMap();
    var getBinding = bindings.get.bind(bindings), putBinding = bindings.set.bind(bindings);
    var ORDERS = { XYZ: true, YXZ: true, ZXY: true, ZYX: true, YZX: true, XZY: true };
    var PARTS = [
      { slot: 'position', prefix: 'p', names: ['x', 'y', 'z'] },
      { slot: 'quaternion', prefix: 'q', names: ['_x', '_y', '_z', '_w'] },
      { slot: 'rotation', prefix: 'e', names: ['_x', '_y', '_z'] }
    ];
    var FOLLOW = { distance: 7, height: 4 };
    var generation = 1, count = 0, disposed = false;
    var following = null;
    var failure = null;
    var warnOut = typeof console.warn === 'function' ? console.warn.bind(console) : null;
    var reportError = typeof console.error === 'function' ? console.error.bind(console) : null;
    function unavailable(message) {
      var error = new Error(message || 'Este objeto não tem mais um vínculo válido com a partida.');
      error.name = 'MultiplayerPresentationUnavailable';
      throw error;
    }
    function attributes(entries) {
      var result = create(null);
      for (var key in entries) if (hasOwn(entries, key)) result[key] = entries[key];
      return result;
    }
    function record(entries) {
      var result = create(null);
      for (var key in entries) if (hasOwn(entries, key)) {
        var descriptor = create(null);
        descriptor[key] = attributes({ value: entries[key], enumerable: true });
        defineProperties(result, descriptor);
      }
      return freeze(result);
    }
    function dataOf(target, name) {
      var property = own(target, name);
      return property && hasOwn(property, 'value') ? property : null;
    }
    function nativeState(object) {
      // A prova de identidade vem antes de qualquer acesso ao objeto, inclusive ao protótipo.
      var origin = object && typeof object === 'object' ? getBorn(object) : undefined;
      if (!origin || origin.generation !== generation || isGone(object) || isDeadWorld(origin.world))
        unavailable('Use um objeto criado pelo motor nesta execução da partida.');
      var existing = getState(object);
      if (existing) {
        if (existing.owner) unavailable('Este objeto já está ligado à partida.');
        return existing;
      }
      if (!extensible(object)) unavailable('O objeto precisa permitir a ligação à partida.');
      var values = create(null);
      for (var i = 0; i < PARTS.length; i++) {
        var part = PARTS[i], slot = dataOf(object, part.slot), target = origin[part.slot];
        // A peça tem de ser a mesma que o motor criou com o objeto, nunca uma trocada depois.
        if (!slot || slot.value !== target || !extensible(target))
          unavailable('O objeto tem uma propriedade que não pode ser ligada à partida.');
        for (var j = 0; j < part.names.length; j++) {
          var property = dataOf(target, part.names[j]);
          if (!property || !property.configurable || !property.writable || !finite(property.value))
            unavailable('O objeto tem uma propriedade que não pode ser ligada à partida.');
          values[part.prefix + part.names[j]] = property.value;
        }
      }
      var state = { origin: origin, values: values, owner: null, binding: null, warned: false, hidden: false };
      function field(key) {
        return attributes({
          enumerable: true,
          configurable: false,
          get: function () { return state.values[key]; },
          set: function (value) {
            if (!state.owner) { state.values[key] = value; return; }
            if (value === state.values[key] || state.warned) return;
            state.warned = true;
            if (warnOut) warnOut('Este objeto é compartilhado. Use os blocos de regras da partida para movê-lo.');
          }
        });
      }
      // O objeto é do motor e todos os descritores foram conferidos sem executar código autoral.
      for (var k = 0; k < PARTS.length; k++) {
        var item = PARTS[k], descriptors = create(null);
        for (var n = 0; n < item.names.length; n++) descriptors[item.names[n]] = field(item.prefix + item.names[n]);
        defineProperties(origin[item.slot], descriptors);
        defineProperty(object, item.slot, attributes({
          value: origin[item.slot], writable: false, enumerable: true, configurable: false
        }));
      }
      putState(object, state);
      return state;
    }
    function pose(raw) {
      if (!raw || typeof raw !== 'object') unavailable('A pose confirmada do objeto é inválida.');
      var result = create(null), names = ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw'];
      for (var i = 0; i < names.length; i++) {
        var property = dataOf(raw, names[i]);
        if (!property || !finite(property.value)) unavailable('A pose confirmada do objeto é inválida.');
        result[names[i]] = property.value;
      }
      var length = sqrt(result.qx * result.qx + result.qy * result.qy + result.qz * result.qz + result.qw * result.qw);
      if (!(length > 1e-9)) unavailable('O giro confirmado do objeto é inválido.');
      result.qx /= length; result.qy /= length; result.qz /= length; result.qw /= length;
      return result;
    }
    function orderOf(state) {
      var property = dataOf(state.origin.rotation, '_order');
      return property && typeof property.value === 'string' && hasOwn(ORDERS, property.value) ? property.value : 'XYZ';
    }
    function setVisible(object, visible) {
      var property = dataOf(object, 'visible');
      if (property && property.writable) object.visible = visible;
    }
    function resetGeneration() {
      if (disposed) return;
      generation++;
      each(function (binding) { binding.release(); });
    }
    var port = record({
      present: function (prepare, onError) {
        if (disposed || typeof prepare !== 'function' || typeof onError !== 'function')
          unavailable('A apresentação precisa de um executor válido.');
        function stop() {
          if (_multiplayerPresentationFrame === phase) _multiplayerPresentationFrame = null;
          if (failure === report) failure = null;
        }
        function report(error) {
          stop();
          try { onError(error); }
          catch (reportingError) { if (reportError) reportError('[multiplayer] falha ao informar erro da apresentação', reportingError); }
        }
        failure = report;
        var phase = record({
          prepare: function () {
            if (disposed || _multiplayerPresentationFrame !== phase) return;
            try { prepare(); }
            catch (error) { report(error); }
          }
        });
        _multiplayerPresentationFrame = phase;
        return stop;
      },
      bind: function (object, onClosed) {
        if (onClosed !== undefined && typeof onClosed !== 'function') unavailable('O aviso do vínculo é inválido.');
        if (disposed || count >= 128) unavailable('A apresentação desta partida não aceita mais objetos.');
        var state = nativeState(object), epoch = generation, token = create(null), released = false;
        function close(retire) {
          if (released) return;
          released = true;
          if (following && following.binding === binding) following.stop();
          if (state.owner === token) {
            state.owner = null; state.binding = null;
            if (retire) { state.hidden = true; setVisible(object, false); }
          }
          remove(binding);
          count--;
          if (onClosed) {
            try { onClosed(); }
            catch (error) { if (warnOut) warnOut('Não foi possível avisar o encerramento do vínculo da partida.'); }
          }
        }
        function live() {
          if (disposed || released || epoch !== generation || state.owner !== token || isGone(object)) unavailable();
        }
        var binding = record({
          apply: function (raw) {
            live();
            var next = pose(raw), values = state.values;
            values.px = next.x; values.py = next.y; values.pz = next.z;
            values.q_x = next.qx; values.q_y = next.qy; values.q_z = next.qz; values.q_w = next.qw;
            // O giro em graus que o motor e a criança leem vem do mesmo quaternion confirmado.
            setScratch(next.qx, next.qy, next.qz, next.qw);
            eulerOf(scratchQuaternion, orderOf(state), false);
            values.e_x = scratchEuler._x; values.e_y = scratchEuler._y; values.e_z = scratchEuler._z;
          },
          release: function () { close(false); },
          retire: function () { close(true); }
        });
        putBinding(binding, { state: state, object: object, live: live });
        state.binding = binding;
        state.owner = token;
        state.warned = false;
        if (state.hidden) { state.hidden = false; setVisible(object, true); }
        add(binding); count++;
        // A pose confirmada chega pela fase do quadro: sem um bloco "a cada quadro" na cena, liga o
        // laço dela como as regras fazem (um quadro vazio), senão o objeto e a câmera parariam.
        var looping = dataOf(state.origin.world, '_animationLoopInstalled');
        if (!looping || looping.value !== true) animate(state.origin.world, function () {});
        return binding;
      },
      follow: function (binding) {
        var target = binding && typeof binding === 'object' ? getBinding(binding) : null;
        if (disposed || !target) unavailable('Use um objeto ligado a esta partida para acompanhar com a câmera.');
        target.live();
        var world = target.state.origin.world;
        if (following) following.stop();
        if (!hostFollowCamera(world, target.object, FOLLOW))
          unavailable('A câmera não conseguiu acompanhar este objeto.');
        var selection = { binding: binding, stop: null };
        selection.stop = function () {
          if (following !== selection) return;
          following = null;
          releaseHostCamera(world);
        };
        following = selection;
        return selection.stop;
      },
      reset: resetGeneration,
      dispose: function () {
        if (disposed) return;
        if (following) following.stop();
        disposed = true;
        _multiplayerPresentationFrame = null;
        failure = null;
        each(function (binding) { binding.release(); });
        _multiplayerSceneUnavailable = undefined;
        _multiplayerObjectCreated = undefined;
        _multiplayerObjectRemoved = undefined;
        _multiplayerWorldDisposed = undefined;
        _multiplayerReset = undefined;
      }
    });
    _multiplayerObjectCreated = function (mesh, world) {
      // O objeto acabou de nascer no motor: as peças lidas aqui são as dele.
      var position = dataOf(mesh, 'position'), quaternion = dataOf(mesh, 'quaternion'), rotation = dataOf(mesh, 'rotation');
      if (!position || !quaternion || !rotation) return;
      putBorn(mesh, { generation: generation, world: world, position: position.value, quaternion: quaternion.value, rotation: rotation.value });
    };
    _multiplayerObjectRemoved = function (mesh) {
      putGone(mesh);
      var state = getState(mesh);
      if (state && state.binding) state.binding.retire();
    };
    _multiplayerWorldDisposed = function (world) {
      putDeadWorld(world);
      each(function (binding) {
        var target = getBinding(binding);
        if (target && target.state.origin.world === world) binding.release();
      });
    };
    _multiplayerReset = resetGeneration;
    _multiplayerSceneUnavailable = function () {
      if (disposed || !failure) return;
      var error = new Error('Este navegador não conseguiu criar a cena 3D: o WebGL está desligado ou indisponível.');
      error.name = 'MultiplayerSceneUnavailable';
      failure(error);
    };
    register(port);
  })();
`
