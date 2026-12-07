/**
 * Capacidade nativa privada de apresentação do Jogo 3D Avançado (Etapa 3.3, decisão de 06/12/2026:
 * o personagem que a criança cria vira o jogador, como no Jogo 2D).
 *
 * Só existe na variante Multiplayer do runtime (`multiplayerRuntime.ts`), com o registrador
 * confiável do executor. A identidade vem do próprio motor: o personagem nasceu por `spawn`
 * ("Nascer", e `spawnFrom`/`spawnRing`, que passam por ele) nesta execução, e o modelo `mesh` e as
 * peças `position`, `quaternion`, `rotation` e `scale` são os que o motor tinha com ele no
 * nascimento; nada é lido de campos copiados nem por um getter da criança. O modelo vem do pool do
 * molde e pode ter servido a outras vidas: o vínculo é da entidade (o objeto que `spawn` devolveu,
 * novo a cada nascimento), e a pose fica presa no modelo enquanto ela vale.
 *
 * Enquanto o vínculo vale, a posição e o giro do personagem ficam presos à pose confirmada pela
 * partida: a física local, os comportamentos (seguir, patrulhar, mirar), os blocos de movimento e
 * as escritas da criança são ignorados, com um aviso só. O tamanho continua o do molde. A pose
 * confirmada põe o centro da caixa declarada do molde no centro da forma das regras. A câmera de
 * quem hospeda acompanha o personagem e solta ao encerrar. Recolher o personagem, a partida nova e
 * o descarte encerram o vínculo. Não oferece rede, identidade ou regras e não acrescenta métodos ao
 * `SZGameKit3D` da criança.
 *
 * Os ganchos abaixo entram no texto do motor só na variante Multiplayer; o runtime individual
 * conserva os mesmos bytes (`__tests__/multiplayerHost.test.ts`).
 */

/** Declarações dos ganchos, no topo do motor. */
export const gameKit3DMultiplayerDeclare = `  var _multiplayerEntityCreated;
  var _multiplayerEntityRemoved;
  var _multiplayerPresentationFrame;
  var _multiplayerReset;
  var _multiplayerDisposed;
  var _multiplayerSceneUnavailable;
`

/**
 * Em volta da criação do desenho (`initWorld`): sem WebGL (desligado, driver bloqueado, contextos
 * esgotados), o motor avisa a partida antes de seguir com o aviso de sempre ao projeto. Sem isso, a
 * tela ficava parada e a partida nunca falhava.
 */
export const gameKit3DMultiplayerRendererTry = `      try { /* a cena da partida */
`
export const gameKit3DMultiplayerRendererCatch = `      } catch (rendererError) {
        if (_multiplayerSceneUnavailable) _multiplayerSceneUnavailable(rendererError);
        throw rendererError;
      }
`

/** Dentro de `spawn`, antes dos ganchos de estado da criança ("parado"). */
export const gameKit3DMultiplayerCreated = `    if (_multiplayerEntityCreated) _multiplayerEntityCreated(e, m);
`

/** Dentro de `recycle`, na primeira vez que a entidade viva sai do jogo. */
export const gameKit3DMultiplayerRemoved = `    if (_multiplayerEntityRemoved) _multiplayerEntityRemoved(e);
`

/** Dentro de `releaseAll` ("Recolher todos" e a partida nova), para cada entidade viva. */
export const gameKit3DMultiplayerReleased = `      if (_multiplayerEntityRemoved && e._alive) _multiplayerEntityRemoved(e);
`

/** No começo de cada quadro, antes dos sistemas e dos blocos "a cada quadro" da criança. */
export const gameKit3DMultiplayerFrame = `    if (_multiplayerPresentationFrame) _multiplayerPresentationFrame.prepare();
`

/** No começo do descarte geral. */
export const gameKit3DMultiplayerDisposed = `    if (_multiplayerDisposed) _multiplayerDisposed();
`

/** Na partida nova (a receita roda de novo), antes de recolher as entidades. */
export const gameKit3DMultiplayerReset = `      if (_multiplayerReset) _multiplayerReset();
`

/**
 * Na câmera de quem hospeda (`hostCameraFrame`): o personagem vinculado não é um objeto da camada
 * de apresentação, então a câmera que o acompanha confere o vínculo no lugar da camada. Se a ponte
 * de réplicas mudar o alvo (`hostFollowCamera`), vale a conferência de sempre: o `else` encadeia a
 * da camada.
 */
export const gameKit3DMultiplayerCamera = `    if (hold.native && hold.target === hold.nativeTarget) { if (!hold.native()) { if (!releaseHostCamera(_hostScene)) _hostCam = null; return false; } } else
`

/** A porta, no fim do motor (depois de `window.SZGameKit3D`). */
export const gameKit3DMultiplayerHostRuntime = `  (function () {
    var own = Object.getOwnPropertyDescriptor;
    var hasOwn = Object.hasOwn;
    var bootstrap = own(window, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP');
    if (!bootstrap || !hasOwn(bootstrap, 'value') || !bootstrap.value) return;
    var registration = own(bootstrap.value, 'registerGameKit3D');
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
    var PROPERTY = 'O personagem tem uma propriedade que não pode ser ligada à partida.';
    var generation = 1, count = 0, disposed = false;
    var following = null;
    var failure = null;
    var warnOut = typeof console.warn === 'function' ? console.warn.bind(console) : null;
    var reportError = typeof console.error === 'function' ? console.error.bind(console) : null;
    function unavailable(message) {
      var error = new Error(message || 'Este personagem não tem mais um vínculo válido com a partida.');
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
      var property = target && typeof target === 'object' ? own(target, name) : undefined;
      return property && hasOwn(property, 'value') ? property : null;
    }
    // O centro da caixa DECLARADA das peças do molde (origem nos pés), lido do molde do motor.
    function boxCenter(mold) {
      var boxes = mold && mold.partBoxes;
      if (!boxes || !boxes.length) return [0, 0, 0];
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i], at = [b.x, b.y, b.z], half = [b.dx, b.dy, b.dz];
        for (var k = 0; k < 3; k++) {
          if (at[k] - half[k] < lo[k]) lo[k] = at[k] - half[k];
          if (at[k] + half[k] > hi[k]) hi[k] = at[k] + half[k];
        }
      }
      var center = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
      return finite(center[0]) && finite(center[1]) && finite(center[2]) ? center : [0, 0, 0];
    }
    function lockMesh(entity, origin) {
      // O modelo da entidade fica sendo o do nascimento: o motor nunca o troca numa mesma vida.
      var slot = dataOf(entity, 'mesh');
      if (!slot || slot.value !== origin.mesh) unavailable(PROPERTY);
      if (slot.configurable) {
        if (!extensible(entity)) unavailable('O personagem precisa permitir a ligação à partida.');
        defineProperty(entity, 'mesh', attributes({
          value: origin.mesh, writable: false, enumerable: true, configurable: false
        }));
      } else if (slot.writable) unavailable(PROPERTY);
    }
    function nativeState(entity) {
      // A prova de identidade vem antes de qualquer acesso ao objeto, inclusive ao protótipo.
      var origin = entity && typeof entity === 'object' ? getBorn(entity) : undefined;
      if (!origin || origin.generation !== generation || isGone(entity))
        unavailable('Use um personagem que nasceu no motor nesta execução da partida.');
      var alive = dataOf(entity, '_alive');
      if (!alive || alive.value !== true) unavailable('Use um personagem que ainda está no jogo.');
      var mesh = origin.mesh;
      var existing = getState(mesh);
      if (existing && existing.owner) unavailable('Este personagem já está ligado à partida.');
      lockMesh(entity, origin);
      if (existing) return existing;
      if (!extensible(mesh)) unavailable('O personagem precisa permitir a ligação à partida.');
      var values = create(null);
      for (var i = 0; i < PARTS.length; i++) {
        var part = PARTS[i], slot = dataOf(mesh, part.slot), target = origin[part.slot];
        // A peça tem de ser a mesma que o motor tinha com o modelo, nunca uma trocada depois.
        if (!slot || slot.value !== target || !extensible(target)) unavailable(PROPERTY);
        for (var j = 0; j < part.names.length; j++) {
          var property = dataOf(target, part.names[j]);
          if (!property || !property.configurable || !property.writable || !finite(property.value))
            unavailable(PROPERTY);
          values[part.prefix + part.names[j]] = property.value;
        }
      }
      var state = { mesh: mesh, origin: origin, values: values, owner: null, binding: null, warned: false, hidden: false };
      function field(key) {
        return attributes({
          enumerable: true,
          configurable: false,
          get: function () { return state.values[key]; },
          set: function (value) {
            if (!state.owner) { state.values[key] = value; return; }
            if (value === state.values[key] || state.warned) return;
            state.warned = true;
            if (warnOut) warnOut('Este personagem é compartilhado. Use os blocos de regras da partida para movê-lo.');
          }
        });
      }
      // O modelo é do motor e todos os descritores foram conferidos sem executar código autoral.
      for (var k = 0; k < PARTS.length; k++) {
        var item = PARTS[k], descriptors = create(null);
        for (var n = 0; n < item.names.length; n++) descriptors[item.names[n]] = field(item.prefix + item.names[n]);
        defineProperties(origin[item.slot], descriptors);
        defineProperty(mesh, item.slot, attributes({
          value: origin[item.slot], writable: false, enumerable: true, configurable: false
        }));
      }
      putState(mesh, state);
      return state;
    }
    function pose(raw) {
      if (!raw || typeof raw !== 'object') unavailable('A pose confirmada do personagem é inválida.');
      var result = create(null), names = ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw'];
      for (var i = 0; i < names.length; i++) {
        var property = dataOf(raw, names[i]);
        if (!property || !finite(property.value)) unavailable('A pose confirmada do personagem é inválida.');
        result[names[i]] = property.value;
      }
      var length = sqrt(result.qx * result.qx + result.qy * result.qy + result.qz * result.qz + result.qw * result.qw);
      if (!(length > 1e-9)) unavailable('O giro confirmado do personagem é inválido.');
      result.qx /= length; result.qy /= length; result.qz /= length; result.qw /= length;
      return result;
    }
    function scaleOf(origin, name) {
      var property = dataOf(origin.scale, name);
      return property && finite(property.value) ? property.value : 1;
    }
    function orderOf(state) {
      var property = dataOf(state.origin.rotation, '_order');
      return property && typeof property.value === 'string' && hasOwn(ORDERS, property.value) ? property.value : 'XYZ';
    }
    function setVisible(mesh, visible) {
      var property = dataOf(mesh, 'visible');
      if (property && property.writable) mesh.visible = visible;
    }
    // A troca da cena de quem hospeda (uma receita nova com o mundo pronto) e a ponte, ao soltar a
    // câmera dela, desfazem a câmera de quem hospeda: enquanto o vínculo vale, ela volta a
    // acompanhar o personagem no quadro seguinte, guardando de novo a pose da criança.
    function rearmFollow() {
      var selection = following;
      if (!selection || _hostCam || !camera) return;
      if (!selection.valid()) { selection.stop(); return; }
      var hold = selection.hold;
      // A ponte pode ter trocado o alvo e a distância deste mesmo registro ao acompanhar uma réplica.
      hold.target = hold.nativeTarget;
      hold.distance = FOLLOW.distance;
      hold.height = FOLLOW.height;
      hold.position = null;
      hold.quaternion = null;
      _hostCam = hold;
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
            rearmFollow();
            try { prepare(); }
            catch (error) { report(error); }
          }
        });
        _multiplayerPresentationFrame = phase;
        return stop;
      },
      bind: function (entity, onClosed) {
        if (onClosed !== undefined && typeof onClosed !== 'function') unavailable('O aviso do vínculo é inválido.');
        if (disposed || count >= 128) unavailable('A apresentação desta partida não aceita mais personagens.');
        var state = nativeState(entity), origin = getBorn(entity), mesh = state.mesh;
        var epoch = generation, token = create(null), released = false;
        function close(retire) {
          if (released) return;
          released = true;
          if (following && following.binding === binding) following.stop();
          if (state.owner === token) {
            state.owner = null; state.binding = null; state.entity = null;
            if (retire) { state.hidden = true; setVisible(mesh, false); }
          }
          remove(binding);
          count--;
          if (onClosed) {
            try { onClosed(); }
            catch (error) { if (warnOut) warnOut('Não foi possível avisar o encerramento do vínculo da partida.'); }
          }
        }
        function valid() {
          return !disposed && !released && epoch === generation && state.owner === token && !isGone(entity);
        }
        function live() {
          if (!valid()) unavailable();
        }
        var binding = record({
          apply: function (raw) {
            live();
            var next = pose(raw), values = state.values, center = origin.center;
            // O centro da caixa do molde (na escala do modelo) vai ao centro confirmado, girado.
            var cx = center[0] * scaleOf(origin, 'x'), cy = center[1] * scaleOf(origin, 'y'), cz = center[2] * scaleOf(origin, 'z');
            var tx = 2 * (next.qy * cz - next.qz * cy), ty = 2 * (next.qz * cx - next.qx * cz), tz = 2 * (next.qx * cy - next.qy * cx);
            var rx = cx + next.qw * tx + (next.qy * tz - next.qz * ty);
            var ry = cy + next.qw * ty + (next.qz * tx - next.qx * tz);
            var rz = cz + next.qw * tz + (next.qx * ty - next.qy * tx);
            values.px = next.x - rx; values.py = next.y - ry; values.pz = next.z - rz;
            values.q_x = next.qx; values.q_y = next.qy; values.q_z = next.qz; values.q_w = next.qw;
            // O giro em graus que o motor e a criança leem vem do mesmo quaternion confirmado.
            setScratch(next.qx, next.qy, next.qz, next.qw);
            eulerOf(scratchQuaternion, orderOf(state), false);
            values.e_x = scratchEuler._x; values.e_y = scratchEuler._y; values.e_z = scratchEuler._z;
            // Parado, o motor congela a matriz do modelo: a pose nova volta a valer no desenho.
            var auto = dataOf(mesh, 'matrixAutoUpdate');
            if (auto && auto.writable && auto.value === false) mesh.matrixAutoUpdate = true;
          },
          release: function () { close(false); },
          retire: function () { close(true); }
        });
        putBinding(binding, { state: state, mesh: mesh, live: live, valid: valid });
        state.binding = binding;
        state.entity = entity;
        state.owner = token;
        state.warned = false;
        if (state.hidden) { state.hidden = false; setVisible(mesh, true); }
        add(binding); count++;
        return binding;
      },
      follow: function (binding) {
        var target = binding && typeof binding === 'object' ? getBinding(binding) : null;
        if (disposed || !target) unavailable('Use um personagem ligado a esta partida para acompanhar com a câmera.');
        target.live();
        // Sem exigir a cena de quem hospeda: na partida nova ela só volta depois dos ganchos
        // "quando o jogo entrar no estado jogando", que é onde a criança liga o personagem.
        if (!camera) unavailable('A câmera não conseguiu acompanhar este personagem.');
        if (following) following.stop();
        // Um registro próprio da câmera de quem hospeda: ele guarda a pose da criança no primeiro
        // quadro e a devolve ao soltar. Se a ponte já acompanhava uma réplica, a pose guardada é a
        // que ela tinha guardado.
        var previous = _hostCam;
        var hold = {
          position: previous ? previous.position : null,
          quaternion: previous ? previous.quaternion : null,
          target: target.mesh,
          nativeTarget: target.mesh,
          distance: FOLLOW.distance,
          height: FOLLOW.height,
          native: null
        };
        var selection = { binding: binding, hold: hold, valid: target.valid, stop: null };
        hold.native = function () { return following === selection && target.valid(); };
        _hostCam = hold;
        selection.stop = function () {
          if (following !== selection) return;
          following = null;
          if (_hostCam === hold && hold.target === hold.nativeTarget && !releaseHostCamera(_hostScene)) _hostCam = null;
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
        _multiplayerEntityCreated = undefined;
        _multiplayerEntityRemoved = undefined;
        _multiplayerReset = undefined;
        _multiplayerDisposed = undefined;
      }
    });
    _multiplayerEntityCreated = function (entity, mold) {
      // A entidade acabou de nascer no motor: o modelo e as peças lidos aqui são os dela.
      var mesh = dataOf(entity, 'mesh');
      if (!mesh || !mesh.value || typeof mesh.value !== 'object') return;
      var parts = create(null);
      var names = ['position', 'quaternion', 'rotation', 'scale'];
      for (var i = 0; i < names.length; i++) {
        var slot = dataOf(mesh.value, names[i]);
        if (!slot) return;
        parts[names[i]] = slot.value;
      }
      // O modelo do pool começa uma vida nova visível: a retirada de uma vida anterior não vale mais.
      var reused = getState(mesh.value);
      if (reused && !reused.owner) reused.hidden = false;
      putBorn(entity, {
        generation: generation, mesh: mesh.value, center: boxCenter(mold),
        position: parts.position, quaternion: parts.quaternion, rotation: parts.rotation, scale: parts.scale
      });
    };
    _multiplayerEntityRemoved = function (entity) {
      putGone(entity);
      var origin = getBorn(entity);
      var state = origin ? getState(origin.mesh) : null;
      if (state && state.binding && state.entity === entity) state.binding.retire();
    };
    _multiplayerReset = resetGeneration;
    _multiplayerDisposed = function () {
      if (following) following.stop();
      each(function (binding) { binding.release(); });
    };
    _multiplayerSceneUnavailable = function () {
      if (disposed || !failure) return;
      var error = new Error('Este navegador não conseguiu criar a cena 3D: o WebGL está desligado ou indisponível.');
      error.name = 'MultiplayerSceneUnavailable';
      failure(error);
    };
    register(port);
  })();
`
