/**
 * Capacidade nativa privada de apresentação do Mundo 3D (Etapa 3.4, decisão de 06/12/2026: o
 * personagem que a criança cria vira o jogador, como no Jogo 2D e nos outros motores 3D).
 *
 * Só existe na variante Multiplayer do runtime (`multiplayerRuntime.ts`), com o registrador
 * confiável do executor. O Mundo 3D tem um personagem a pé só, que mora no próprio motor: não há
 * objeto da criança para provar. Por isso "Criar o personagem a pé" (`person`) devolve, só nesta
 * variante, um valor opaco desta execução, e é ele que a criança liga com `mp.bindPlayer`. A porta
 * conhece os valores que ela mesma criou (WeakMap); nada é lido de um objeto da criança.
 *
 * Enquanto o vínculo vale, a partida compartilhada já segura o jogador da criança (a suspensão da
 * ponte da MP-38): a pessoa, o carro e o barco não andam pelo teclado, e o que eles disparam no
 * mundo espera. A diferença é que o personagem a pé APARECE e anda pela pose confirmada (os pés na
 * posição do kernel, a volta em torno de y), com a animação pela velocidade dessa pose. O tamanho
 * continua o da criança. "Levar o personagem" da criança é ignorado, com um aviso só. A câmera do
 * mundo, no modo da criança, acompanha o personagem. Soltar devolve a suspensão de antes (o
 * personagem some e a réplica da partida volta a mostrar o jogador). Não oferece rede, identidade
 * ou regras, e não acrescenta métodos ao `SZWorld3D` da criança.
 *
 * Os ganchos abaixo entram no texto do motor só na variante Multiplayer; o runtime individual
 * conserva os mesmos bytes (`__tests__/multiplayerHost.test.ts`).
 */

/** Declarações dos ganchos, no topo do motor. */
export const world3DMultiplayerDeclare = `  var _multiplayerPresentationFrame;
  var _multiplayerPersonToken;
  var _multiplayerPersonHeld;
  var _multiplayerPersonShown;
  var _multiplayerDisposed;
  var _multiplayerSceneUnavailable;
`

/**
 * Em volta da criação do desenho (`initWorld`): sem WebGL (desligado, driver bloqueado, contextos
 * esgotados), o motor avisa a partida antes de seguir com o aviso de sempre ao projeto.
 */
export const world3DMultiplayerRendererTry = `      try { /* a cena da partida */
`
export const world3DMultiplayerRendererCatch = `      } catch (rendererError) {
        if (_multiplayerSceneUnavailable) _multiplayerSceneUnavailable(rendererError);
        throw rendererError;
      }
`

/** No começo de cada quadro, antes dos passos e do "A cada quadro" da criança. */
export const world3DMultiplayerFrame = `    if (_multiplayerPresentationFrame) _multiplayerPresentationFrame.prepare();
`

/** No começo do descarte geral. */
export const world3DMultiplayerDisposed = `    if (_multiplayerDisposed) _multiplayerDisposed();
`

/** No fim de "Criar o personagem a pé": o valor desta execução que a criança liga à partida. */
export const world3DMultiplayerPerson = `      if (_multiplayerPersonToken) return _multiplayerPersonToken();
`

/** No começo de "Levar o personagem": com o vínculo, a partida decide onde ele fica. */
export const world3DMultiplayerPersonPlace = `      if (_multiplayerPersonHeld && _multiplayerPersonHeld()) return;
`

/** Na suspensão do jogador da criança: o personagem vinculado continua aparecendo. */
export const world3DMultiplayerShown = `    if (personGroup && _multiplayerPersonShown && _multiplayerPersonShown()) personGroup.visible = true;
`

/** A porta, no fim do motor (depois de `window.SZWorld3D`). */
export const world3DMultiplayerHostRuntime = `  (function () {
    var own = Object.getOwnPropertyDescriptor;
    var hasOwn = Object.hasOwn;
    var bootstrap = typeof window !== 'undefined' ? own(window, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP') : undefined;
    if (!bootstrap || !hasOwn(bootstrap, 'value') || !bootstrap.value) return;
    var registration = own(bootstrap.value, 'registerWorld3D');
    if (!registration || !hasOwn(registration, 'value') || typeof registration.value !== 'function') return;
    var register = registration.value.bind(bootstrap.value);
    var defineProperties = Object.defineProperties;
    var freeze = Object.freeze;
    var create = Object.create;
    var finite = Number.isFinite;
    var sqrt = Math.sqrt;
    var atan2 = Math.atan2;
    var abs = Math.abs;
    var sin = Math.sin;
    var min = Math.min;
    var tokens = new WeakMap();
    var tokenGeneration = tokens.get.bind(tokens), putToken = tokens.set.bind(tokens);
    var bindings = new WeakMap();
    var getBinding = bindings.get.bind(bindings), putBinding = bindings.set.bind(bindings);
    var generation = 1, portDisposed = false;
    var current = null;
    var owner = null;
    var following = null;
    var failure = null;
    var last = null;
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
    function held() { return !!owner && !portDisposed; }
    // O personagem vinculado anda pela pose: a animação de sempre, pela velocidade dessa pose.
    function animate() {
      if (!held()) return;
      // Acompanhando o personagem, a câmera de quem hospeda não volta a tomar a frente.
      if (following && _hostCam && _hostScene) releaseHostCamera(_hostScene);
      if (!personState || !personGroup) return;
      var s = personState, dt = currentDt > 0 ? currentDt : 0;
      var moved = last ? sqrt((s.x - last.x) * (s.x - last.x) + (s.z - last.z) * (s.z - last.z)) : 0;
      var speed = dt > 0 ? moved / dt : 0;
      last = { x: s.x, z: s.z };
      s.speed = speed;
      s.vis += (speed - s.vis) * min(1, 8 * dt);
      s.phase += (2.2 + s.vis * 1.4) * dt * (s.vis > 0.15 ? 1 : 0);
      var airborne = s.y > heightAt(s.x, s.z) + 0.25;
      personGroup.visible = true;
      if (personParts) {
        var swing = sin(s.phase * 4) * min(0.7, s.vis * 0.16);
        personParts.legL.rotation.x = swing;
        personParts.legR.rotation.x = -swing;
        personParts.armL.rotation.x = -swing * 0.8;
        personParts.armR.rotation.x = swing * 0.8;
        var bob = abs(sin(s.phase * 4)) * min(0.06, s.vis * 0.02);
        personParts.body.position.y = 0.95 + bob;
        personParts.head.position.y = 1.42 + bob;
      } else if (personModel) {
        stepModelAnim(personModel, animMap.personagem, airborne ? 'pulando' : speed <= 0.2 ? 'parado' : speed > 6 ? 'correndo' : 'andando', dt, s.phase, s.vis);
      }
    }
    function release() {
      var selection = following;
      following = null;
      if (selection) selection.stopped = true;
      var state = owner;
      owner = null;
      last = null;
      // A suspensão da partida volta a valer: o personagem some até um vínculo novo.
      hostKeepPlayerHidden();
      if (state && state.onClosed) {
        try { state.onClosed(); }
        catch (error) { if (warnOut) warnOut('Não foi possível avisar o encerramento do vínculo da partida.'); }
      }
    }
    function resetGeneration() {
      if (portDisposed) return;
      generation++;
      current = null;
      if (owner) owner.binding.release();
    }
    var port = record({
      present: function (prepare, onError) {
        if (portDisposed || typeof prepare !== 'function' || typeof onError !== 'function')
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
            if (portDisposed || _multiplayerPresentationFrame !== phase) return;
            try { prepare(); animate(); }
            catch (error) { report(error); }
          }
        });
        _multiplayerPresentationFrame = phase;
        return stop;
      },
      bind: function (person, onClosed) {
        if (onClosed !== undefined && typeof onClosed !== 'function') unavailable('O aviso do vínculo é inválido.');
        if (portDisposed || disposed) unavailable('A apresentação desta partida já terminou.');
        // A prova de identidade vem antes de qualquer acesso ao valor.
        var born = person && typeof person === 'object' ? tokenGeneration(person) : undefined;
        if (born !== generation || person !== current)
          unavailable('Use o personagem a pé criado nesta execução da partida.');
        if (!personCfg) unavailable('Crie o personagem a pé antes de ligá-lo à partida.');
        if (driving) unavailable('O personagem precisa estar a pé para ser ligado à partida.');
        if (owner) unavailable('Este personagem já está ligado à partida.');
        var epoch = generation, released = false, warned = false;
        var state = { binding: null, onClosed: onClosed, warn: null };
        function valid() { return !portDisposed && !released && epoch === generation && owner === state; }
        function live() { if (!valid()) unavailable(); }
        function close() {
          if (released) return;
          released = true;
          if (owner === state) release();
        }
        state.warn = function () {
          if (warned) return;
          warned = true;
          if (warnOut) warnOut('Este personagem é compartilhado. Use os blocos de regras da partida para movê-lo.');
        };
        var binding = record({
          apply: function (raw) {
            live();
            var next = pose(raw);
            // Frente do personagem = +z local girado: a volta em torno de y do quaternion confirmado.
            var fx = 2 * (next.qx * next.qz + next.qw * next.qy);
            var fz = 1 - 2 * (next.qx * next.qx + next.qy * next.qy);
            var yaw = atan2(fx, fz);
            if (!personState) personState = { x: next.x, y: next.y, z: next.z, yaw: yaw, vy: 0, airborne: false, vis: 0, phase: 0, speed: 0 };
            personState.x = next.x; personState.y = next.y; personState.z = next.z; personState.yaw = yaw;
            personState.vy = 0;
            personState.airborne = false;
            if (personGroup) {
              personGroup.position.set(next.x, next.y, next.z);
              personGroup.rotation.y = yaw;
              personGroup.visible = true;
            }
          },
          release: close,
          retire: close
        });
        state.binding = binding;
        putBinding(binding, { valid: valid, live: live });
        owner = state;
        last = null;
        // Aparece já, mesmo com a partida segurando o jogador da criança.
        if (personGroup) personGroup.visible = true;
        return binding;
      },
      follow: function (binding) {
        var target = binding && typeof binding === 'object' ? getBinding(binding) : null;
        if (portDisposed || !target) unavailable('Use um personagem ligado a esta partida para acompanhar com a câmera.');
        target.live();
        // A câmera do mundo, no modo da criança, segue o jogador ativo: o personagem vinculado. A
        // câmera de quem hospeda (a da réplica que mostrava o jogador antes) solta. Antes do
        // "start" (a ordem de sempre do projeto) ainda não há câmera nem cena: a escolha fica e
        // vale quando o mundo existir (a fase do quadro solta a câmera de quem hospeda).
        if (_hostCam && _hostScene) releaseHostCamera(_hostScene);
        camSnap = true;
        var selection = { stopped: false };
        following = selection;
        return function () {
          if (following === selection) following = null;
          selection.stopped = true;
        };
      },
      reset: resetGeneration,
      dispose: function () {
        if (portDisposed) return;
        if (owner) owner.binding.release();
        portDisposed = true;
        _multiplayerPresentationFrame = null;
        failure = null;
        _multiplayerSceneUnavailable = undefined;
        _multiplayerPersonToken = undefined;
        _multiplayerPersonHeld = undefined;
        _multiplayerPersonShown = undefined;
        _multiplayerDisposed = undefined;
      }
    });
    _multiplayerPersonToken = function () {
      if (portDisposed) return undefined;
      // Um personagem só por mundo: o mesmo valor enquanto a execução da partida for a mesma.
      if (!current) {
        current = freeze(create(null));
        putToken(current, generation);
      }
      return current;
    };
    _multiplayerPersonHeld = function () {
      if (!held()) return false;
      owner.warn();
      return true;
    };
    _multiplayerPersonShown = held;
    _multiplayerDisposed = function () {
      if (owner) owner.binding.release();
    };
    _multiplayerSceneUnavailable = function () {
      if (portDisposed || !failure) return;
      var error = new Error('Este navegador não conseguiu criar a cena 3D: o WebGL está desligado ou indisponível.');
      error.name = 'MultiplayerSceneUnavailable';
      failure(error);
    };
    register(port);
  })();
`
