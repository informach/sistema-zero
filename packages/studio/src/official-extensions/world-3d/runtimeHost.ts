import { WORLD_3D_PRESENTATION_MAX_OBJECTS } from './runtimeContract'

/**
 * Quem HOSPEDA o Mundo 3D (MP-38): a prévia (pausa) e o Multiplayer, que mostra numa camada
 * própria o que o kernel decidiu. Fragmento inserido na IIFE do runtime principal (marcador
 * `__SZ_WORLD_3D_HOST_RUNTIME__`): enxerga o estado do motor sem criar outro global. As funções
 * entram no `window.SZWorld3D` como propriedades NÃO enumeráveis (como `runProject`/`disposeAll`):
 * não são blocos da criança.
 *
 * Contrato tipado: `runtimeContract.ts`. Semântica:
 * - CENA: um marcador congelado por mundo. Nasce quando o mundo fica pronto (`start`) e vira
 *   `null` no `disposeAll`; uma nova carga é um documento novo. O reinício leve ("Jogar de novo")
 *   não refaz o mundo: a cena fica e o aviso 'restart' sai. Um marcador antigo nunca volta;
 *   aposentar o marcador fecha as camadas, solta a câmera e devolve o jogador da criança.
 * - AVISOS (`onLifecycle`): 'scene', 'restart', 'pause', 'resume' e 'dispose', em fila e numa
 *   microtarefa (nunca dentro de quem chamou nem de quem escuta), um por mudança.
 * - PAUSA de quem hospeda: separada da pausa da criança (fim de jogo, tela de início). Congela
 *   os passos e as regras, solta as teclas e ignora teclado, toque e os botões do mundo; o
 *   desenho continua. Acaba no `disposeAll`.
 * - JOGADOR SUSPENSO: com a partida compartilhada, a pessoa, o carro e o barco da criança não
 *   andam nem aparecem, e o que eles disparam no mundo (moedas, pontos, portas, corrida) fica
 *   parado. É o caminho online explícito: quem anda é a réplica, pela pose que o kernel decidiu.
 * - CAMADA de apresentação: objetos fora dos colisores, das moedas, das portas, do minimapa e dos
 *   ganchos da criança, com o teto comum dos motores 3D por cena (`presentationLimits.ts`),
 *   somando as camadas. O avatar usa o
 *   visual da pessoa da criança (o modelo do Molda quando ele já chegou, o boneco enquanto não).
 * - MAPA DE COLISÃO: a foto do mundo PUBLICADO, tirada uma vez quando tudo carregou (terreno,
 *   colisores e limites). O que muda durante o jogo não entra nela.
 *
 * - FIM: depois do `disposeAll` nada roda nem avisa: `dispose` é o último aviso, uma execução nova
 *   do projeto é ignorada e um "Jogar de novo" que estava a caminho não recomeça o mundo descartado.
 *
 * ⚠️ Sem crase e sem cifrão-chave dentro do literal (fora o teto, interpolado aqui no TypeScript). Avisos sem o vocabulário interno
 * (`docDrift.test.ts`).
 */
export const world3DHostRuntimeSource = `
  // ---- Quem hospeda o mundo (a prévia e o Multiplayer) ----
  var MAX_HOSTED_OBJECTS = ${WORLD_3D_PRESENTATION_MAX_OBJECTS};
  var _hostTerminal = false;
  // Corpos de avatar com o modelo do Molda por cena (os demais usam o boneco, leve).
  var HOST_AVATAR_MODELS_MAX = 32;
  var HOST_AVATAR_TRIANGLES_MAX = 600000;
  var _hostAvatarModels = 0;
  var _hostAvatarTriangles = 0;
  var HOST_MAP_SAMPLES = 65;
  var _hostPaused = false;
  var _hostRestartQueued = false;
  var _hostScene = null;
  var _hostSerial = 0;
  var _lifecycleListeners = [];
  var _lifecycleQueue = [];
  var _lifecycleBusy = false;
  var _hostLayers = [];
  var _hostUsed = 0;
  var _hostGeos = Object.create(null);
  var _hostCam = null;
  var _hostPlayer = false;
  var _hostPlayerHolds = 0;
  var _hostMap = null;
  var _hostTv = null;
  var _hostTq = null;
  var _hostSv = null;
  // World-building APIs cannot change the published collision world during a shared match.
  var _hostWorldWrites = Object.create(null);
  'setup loadScene terrain flatten path water scatter scatterModel placeThing placeModel clearArea islands bridge lighthouse waterfall lamp city district roadGrid houseRow crops barn windmill fence crater flag rocket door stringLights campfire pushPlace pushScatter letters explosive collectible removeNamed point zone totemText totemImage galleryCreate galleryAdd raceCreate raceCheckpoint bowlingCreate bowlingReset stack npc npcModel animals traffic'.split(' ').forEach(function (name) { _hostWorldWrites[name] = true; });

  function currentScene() { return _hostScene; }
  function onLifecycle(fn) {
    if (typeof fn !== 'function') return function () {};
    var entry = { fn: fn };
    _lifecycleListeners.push(entry);
    return function () {
      var i = _lifecycleListeners.indexOf(entry);
      if (i >= 0) _lifecycleListeners.splice(i, 1);
    };
  }
  function emitLifecycle(type) {
    // Depois do descarte não sai mais nada: o aviso de descarte é o último.
    if (_hostTerminal) return;
    if (type === 'dispose') _hostTerminal = true;
    _lifecycleQueue.push(Object.freeze({ type: type, scene: _hostScene }));
    if (_lifecycleBusy) return;
    _lifecycleBusy = true;
    Promise.resolve().then(flushLifecycle);
  }
  function flushLifecycle() {
    try {
      while (_lifecycleQueue.length) {
        var event = _lifecycleQueue.shift();
        var list = _lifecycleListeners.slice();
        for (var i = 0; i < list.length; i++) {
          if (_lifecycleListeners.indexOf(list[i]) === -1) continue;
          try { list[i].fn(event); } catch (e) {
            try { console.error('SZWorld3D: erro em quem acompanha o mundo:', e); } catch (e2) {}
          }
        }
      }
    } finally {
      _lifecycleBusy = false;
    }
  }
  // A cena de quem hospeda acaba: a câmera volta, as camadas saem e o jogador da criança volta.
  function retireHostScene() {
    releaseHostCamera(_hostScene);
    closeHostLayers();
    if (_hostPlayer) {
      _hostPlayerHolds = 0;
      _hostPlayer = false;
      showLocalPlayer();
    }
    _hostScene = null;
  }
  function renewHostScene(type) {
    retireHostScene();
    if (disposed) return;
    _hostScene = !disposed && worldReady && scene
      ? Object.freeze({ serial: ++_hostSerial, scene: scene, camera: camera, renderer: renderer })
      : null;
    emitLifecycle(type);
  }
  // O disposeAll começa por aqui: nada de quem hospeda sobrevive ao mundo.
  // Mesmo que algo falhe ao soltar a cena, a pausa acaba e o aviso de descarte sai (quem
  // acompanha precisa dele para soltar os próprios ouvintes).
  function disposeHost() {
    _hostPaused = false;
    _hostRestartQueued = false;
    _hostMap = null;
    try {
      retireHostScene();
    } finally {
      _hostScene = null;
      for (var key in _hostGeos) {
        try { _hostGeos[key].geo.dispose(); } catch (e) {}
      }
      _hostGeos = Object.create(null);
      emitLifecycle('dispose');
    }
  }

  function hostReleaseKeys() {
    keys = {};
    for (var jk in justPressed) justPressed[jk] = false;
  }
  function hostPause() {
    if (_hostPaused || disposed) return false;
    _hostPaused = true;
    hostReleaseKeys();
    emitLifecycle('pause');
    return true;
  }
  function hostResume() {
    if (!_hostPaused || disposed) return false;
    _hostPaused = false;
    hostReleaseKeys();
    emitLifecycle('resume');
    if (_hostRestartQueued) {
      _hostRestartQueued = false;
      restartLight();
    }
    return true;
  }
  function isHostPaused() { return _hostPaused; }

  // ---- Jogador da criança suspenso (a partida compartilhada manda nas réplicas) ----
  // Quem segura a suspensão conta: só o último a soltar devolve o jogador à tela.
  function suspendLocalPlayer(token) {
    if (!token || token !== _hostScene) return false;
    _hostPlayerHolds++;
    if (_hostPlayer) return true;
    if (_hostMap) _hostMap = snapshotHostMap();
    _hostPlayer = true;
    // A capa "Começar o passeio" é do jogo individual (dirigir, pular): na partida compartilhada
    // ela sai, como sairia com a primeira tecla.
    hideSplash();
    hostReleaseKeys();
    setLocalTouchVisible(false);
    if (carState) carState.speed = 0;
    if (boatState) boatState.speed = 0;
    hostKeepPlayerHidden();
    return true;
  }
  function restoreLocalPlayer(token) {
    if (!_hostPlayer || !token || token !== _hostScene) return false;
    if (--_hostPlayerHolds > 0) return true;
    _hostPlayerHolds = 0;
    _hostPlayer = false;
    setLocalTouchVisible(true);
    showLocalPlayer();
    return true;
  }
  function isLocalPlayerSuspended() { return _hostPlayer; }
  // Pelo estado ATUAL (não por uma foto da suspensão): a pessoa aparece a pé, o carro e o barco
  // sempre. Um corpo refeito ou um piscar no meio da partida não deixam o jogador sumido depois.
  function showLocalPlayer() {
    if (personGroup) personGroup.visible = !driving;
    if (carGroup) carGroup.visible = true;
    if (boatGroup) boatGroup.visible = true;
  }
  // Um corpo refeito (o modelo que chegou), um piscar ou o reinício leve não devolvem o jogador
  // suspenso à tela.
  function hostKeepPlayerHidden() {
    if (!_hostPlayer) return;
    if (personGroup) personGroup.visible = false;
    /*__SZ_WORLD_3D_MULTIPLAYER_SHOWN__*/
    if (carGroup) carGroup.visible = false;
    if (boatGroup) boatGroup.visible = false;
  }

  // ---- Camada de apresentação ----
  function hostOwned(obj) {
    var layer = obj && obj.userData && obj.userData.szLayer;
    return !!layer && !obj.userData.szRemoved && layer.alive();
  }
  function hostGeometry(key, make) {
    var slot = _hostGeos[key];
    if (!slot) slot = _hostGeos[key] = { geo: make(), uses: 0 };
    slot.uses++;
    return slot.geo;
  }
  function dropHostGeometry(key) {
    var slot = _hostGeos[key];
    if (!slot || --slot.uses > 0) return;
    delete _hostGeos[key];
    try { slot.geo.dispose(); } catch (e) {}
  }
  function positive(v) { return typeof v === 'number' && isFinite(v) && v > 0; }
  function finite(v) { return typeof v === 'number' && isFinite(v); }
  // Primitiva com material próprio (só dela) e geometria compartilhada com contagem de usos.
  function hostPrimitive(kind, o) {
    o = o || {};
    var key;
    var make;
    if (kind === 'capsule') {
      var r = positive(o.radius) ? o.radius : 0.5;
      var h = positive(o.height) ? Math.max(o.height, 2 * r) : 2;
      key = 'capsule:' + r + ':' + h;
      make = function () { return new THREE.CapsuleGeometry(r, h - 2 * r, 6, 16); };
    } else if (kind === 'ring') {
      key = 'ring';
      make = function () { return new THREE.RingGeometry(0.62, 0.8, 32); };
    } else {
      key = kind === 'sphere' || kind === 'cylinder' ? kind : 'box';
      make = function () {
        return key === 'sphere' ? new THREE.SphereGeometry(0.5, 20, 14)
          : key === 'cylinder' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 20)
          : new THREE.BoxGeometry(1, 1, 1);
      };
    }
    var mat = new THREE.MeshStandardMaterial({ color: text(o.color, '#9ca3af') });
    var mesh = new THREE.Mesh(hostGeometry(key, make), mat);
    mesh.userData.szGeoKey = key;
    mesh.userData.szOwnMaterial = mat;
    mesh.castShadow = kind !== 'ring';
    mesh.receiveShadow = true;
    return mesh;
  }
  // O corpo do avatar: o modelo da pessoa da criança (se já chegou) ou o boneco dela.
  function hostAvatarBody(holder) {
    var av = holder.userData.szAvatar;
    var pm = modelCfg.person;
    var hit = pm && pm.hit ? pm.hit : null;
    var body = null;
    av.tried = hit;
    if (hit) {
      var triangles = hit.metrics && hit.metrics.triangles > 0 ? hit.metrics.triangles : 0;
      if (_hostAvatarModels + 1 > HOST_AVATAR_MODELS_MAX || _hostAvatarTriangles + triangles > HOST_AVATAR_TRIANGLES_MAX) {
        warnOnce('host-avatar-budget', 'os modelos dos avatares chegaram ao limite desta cena: os próximos aparecem como boneco.');
      } else {
        body = modelBody(hit, 'height', pm.size);
        if (body) {
          av.cost = triangles;
          _hostAvatarModels++;
          _hostAvatarTriangles += triangles;
        }
      }
    }
    if (body) {
      av.model = body;
      av.parts = null;
      av.rig = null;
      holder.add(body.holder);
    } else {
      var rig = makeRig(av.color, personCfg ? personCfg.hat : 'nenhum');
      av.model = null;
      av.parts = rig.parts;
      av.rig = rig.group;
      av.rigMaterial = rig.parts.body.material;
      holder.add(rig.group);
      hit = null;
    }
    av.hit = hit;
    // Na altura pedida por quem hospeda (a do colisor das regras), pés na origem.
    var natural = body ? num(pm.size, 1.7) : 1.7;
    var scale = av.height > 0 && natural > 0 ? av.height / natural : 1;
    (body ? body.holder : av.rig).scale.setScalar(scale);
  }
  function dropAvatarBody(holder) {
    var av = holder.userData.szAvatar;
    if (av.model) {
      if (av.model.holder.parent) av.model.holder.parent.remove(av.model.holder);
      disposeModelBody(av.model);
      av.model = null;
      _hostAvatarModels = Math.max(0, _hostAvatarModels - 1);
      _hostAvatarTriangles = Math.max(0, _hostAvatarTriangles - (av.cost || 0));
      av.cost = 0;
    }
    if (av.rig) {
      if (av.rig.parent) av.rig.parent.remove(av.rig);
      disposeObjectTree(av.rig, true);
      av.rig = null;
      av.parts = null;
      av.rigMaterial = null;
    }
  }
  function hostTree(obj, out) {
    out.push(obj);
    for (var i = 0; i < obj.children.length; i++) hostTree(obj.children[i], out);
    return out;
  }
  // Pose validada: posição finita e quaternion finito e não nulo (normalizado pela maior
  // componente; um quaternion já unitário entra exato).
  function hostPose(obj, x, y, z, qx, qy, qz, qw) {
    if (!finite(x) || !finite(y) || !finite(z)) return false;
    if (!finite(qx) || !finite(qy) || !finite(qz) || !finite(qw)) return false;
    var big = Math.max(Math.abs(qx), Math.abs(qy), Math.abs(qz), Math.abs(qw));
    if (!(big > 0)) return false;
    var len = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    if (Math.abs(len - 1) > 1e-6) {
      qx /= big; qy /= big; qz /= big; qw /= big;
      len = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      qx /= len; qy /= len; qz /= len; qw /= len;
    }
    obj.position.set(x, y, z);
    obj.quaternion.set(qx, qy, qz, qw);
    return true;
  }

  function createPresentationLayer(token, opts) {
    if (!token || token !== _hostScene || _hostLayers.length >= MAX_HOSTED_OBJECTS) {
      warnOnce('host-layer', 'a camada de apresentação precisa da cena atual do mundo.');
      return null;
    }
    opts = opts || {};
    var budget = Math.floor(Math.max(1, Math.min(MAX_HOSTED_OBJECTS, num(opts.budget, MAX_HOSTED_OBJECTS))));
    var group = new THREE.Group();
    group.name = 'sz-apresentacao';
    scene.add(group);
    var count = 0;
    var closed = false;
    var layer = {};
    var avatars = [];
    function live() { return !closed && token === _hostScene; }
    function owns(obj) { return !!obj && !!obj.userData && obj.userData.szLayer === layer && !obj.userData.szRemoved; }
    function take() {
      if (!live()) return false;
      if (count >= budget || _hostUsed >= MAX_HOSTED_OBJECTS) {
        warnOnce('host-budget', 'a camada de apresentação chegou ao limite de objetos desta cena.');
        return false;
      }
      count++;
      _hostUsed++;
      return true;
    }
    function own(obj) {
      obj.userData.szLayer = layer;
      group.add(obj);
      return obj;
    }
    function release(obj) {
      var nodes = hostTree(obj, []);
      var freed = 0;
      if (_hostCam && nodes.indexOf(_hostCam.target) >= 0) releaseHostCamera(token);
      if (obj.parent) obj.parent.remove(obj);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.userData.szLayer === layer && !n.userData.szRemoved) {
          n.userData.szRemoved = true;
          freed++;
        }
        if (n.userData.szAvatar) {
          var at = avatars.indexOf(n);
          if (at >= 0) avatars.splice(at, 1);
          dropAvatarBody(n);
          n.userData.szAvatar = null;
        }
        if (n.userData.szOwnMaterial) { try { n.userData.szOwnMaterial.dispose(); } catch (e) {} n.userData.szOwnMaterial = null; }
        if (n.userData.szGeoKey) { dropHostGeometry(n.userData.szGeoKey); n.userData.szGeoKey = null; }
      }
      count -= freed;
      _hostUsed = Math.max(0, _hostUsed - freed);
    }
    function primitive(kind, o) {
      if (!take()) return null;
      return own(hostPrimitive(kind, o));
    }
    // Um grupo vazio para juntar peças com add (uma forma de vários colisores).
    layer.createModel = function () {
      if (!take()) return null;
      return own(new THREE.Group());
    };
    layer.add = function (parent, part) {
      if (!live() || !owns(parent) || !owns(part) || parent === part || hostTree(part, []).indexOf(parent) >= 0) {
        warnOnce('host-add', 'só dá para juntar peças da mesma camada de apresentação.');
        return false;
      }
      parent.add(part);
      return true;
    };
    layer.createBox = function (o) { return primitive('box', o); };
    layer.createSphere = function (o) { return primitive('sphere', o); };
    layer.createCylinder = function (o) { return primitive('cylinder', o); };
    layer.createCapsule = function (o) { return primitive('capsule', o); };
    // Avatar com o visual da pessoa da criança, pés no chão da pose (como o personagem dela).
    layer.createAvatar = function (o) {
      if (!take()) return null;
      o = o || {};
      var holder = new THREE.Group();
      holder.userData.szAvatar = {
        color: text(o.color, personCfg ? personCfg.color : '#3b82f6'),
        height: positive(o.height) ? o.height : 0,
        state: '', phase: 0, vis: 0, lastX: null, lastZ: null,
        model: null, parts: null, rig: null, rigMaterial: null, hit: null, tried: null
      };
      hostAvatarBody(holder);
      avatars.push(holder);
      return own(holder);
    };
    layer.remove = function (obj) {
      if (!live() || !owns(obj)) return false;
      release(obj);
      return true;
    };
    layer.setPose = function (obj, x, y, z, qx, qy, qz, qw) {
      return live() && owns(obj) && hostPose(obj, x, y, z, qx, qy, qz, qw);
    };
    layer.setScaleXYZ = function (obj, x, y, z) {
      if (!live() || !owns(obj) || !positive(x) || !positive(y) || !positive(z)) return false;
      obj.scale.set(x, y, z);
      return true;
    };
    layer.setColor = function (obj, color) {
      if (!live() || !owns(obj)) return false;
      var c = text(color, '#9ca3af');
      if (obj.userData.szOwnMaterial) {
        obj.userData.szOwnMaterial.color.set(c);
        return true;
      }
      var av = obj.userData.szAvatar;
      if (!av) return false;
      av.color = c;
      if (av.rigMaterial && av.rigMaterial.color) av.rigMaterial.color.set(c);
      return true;
    };
    layer.setVisible = function (obj, on) {
      if (!live() || !owns(obj)) return false;
      obj.visible = on !== false;
      return true;
    };
    // Anel no chão marcando o objeto escolhido por quem olha (só nesta tela).
    layer.setSelected = function (obj, on) {
      if (!live() || !owns(obj)) return false;
      var ring = obj.userData.szRing;
      if (on === false) {
        if (ring) {
          release(ring);
          obj.userData.szRing = null;
        }
        return true;
      }
      if (ring) return true;
      ring = primitive('ring', { color: text(on && on.color, '#facc15') });
      if (!ring) return false;
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      obj.userData.szRing = ring;
      obj.add(ring);
      return true;
    };
    layer.isSelected = function (obj) { return live() && owns(obj) && !!obj.userData.szRing; };
    // Estado do avatar ('parado', 'andando', 'correndo', 'pulando'…): toca a animação que a
    // criança amarrou ao personagem; vazio volta ao automático (pela velocidade da pose).
    layer.setState = function (obj, stateName) {
      if (!live() || !owns(obj) || !obj.userData.szAvatar) return false;
      obj.userData.szAvatar.state = text(stateName, '');
      return true;
    };
    layer.stateOf = function (obj) { return live() && owns(obj) && obj.userData.szAvatar ? obj.userData.szAvatar.state : ''; };
    // Explosão de partículas num ponto (um efeito confirmado).
    layer.burst = function (x, y, z) {
      if (!live() || !finite(x) || !finite(y) || !finite(z)) return false;
      burstAt(x, y, z);
      return true;
    };
    layer.count = function () { return count; };
    layer.alive = live;
    layer.budget = budget;
    layer.dispose = function () {
      if (closed) return;
      var children = group.children.slice();
      for (var i = 0; i < children.length; i++) if (owns(children[i])) release(children[i]);
      if (group.parent) group.parent.remove(group);
      closed = true;
      var at = _hostLayers.indexOf(entry);
      if (at >= 0) _hostLayers.splice(at, 1);
    };
    var entry = { layer: layer, avatars: avatars };
    _hostLayers.push(entry);
    return Object.freeze(layer);
  }
  function closeHostLayers() {
    var list = _hostLayers.slice();
    for (var i = 0; i < list.length; i++) list[i].layer.dispose();
  }
  // Um quadro de quem hospeda: o modelo da pessoa que chegou e o andar dos avatares.
  function stepHost(dt) {
    var pm = modelCfg.person;
    var hit = pm && pm.hit ? pm.hit : null;
    for (var i = 0; i < _hostLayers.length; i++) {
      var list = _hostLayers[i].avatars;
      for (var j = 0; j < list.length; j++) {
        var holder = list[j];
        var av = holder.userData.szAvatar;
        if (!av) continue;
        if (hit && av.tried !== hit) {
          dropAvatarBody(holder);
          hostAvatarBody(holder);
        }
        if (dt <= 0) continue;
        // A posição no MUNDO: o avatar pode estar dentro de um grupo que é quem anda.
        if (!_hostSv) _hostSv = new THREE.Vector3();
        holder.updateWorldMatrix(true, false);
        holder.getWorldPosition(_hostSv);
        var x = _hostSv.x;
        var z = _hostSv.z;
        var moved = av.lastX === null ? 0 : Math.sqrt((x - av.lastX) * (x - av.lastX) + (z - av.lastZ) * (z - av.lastZ));
        av.lastX = x;
        av.lastZ = z;
        var speed = moved / dt;
        av.vis += (Math.min(8, speed) - av.vis) * damp(8, dt);
        av.phase += dt * Math.min(2.2, 0.6 + av.vis * 0.35);
        var stateName = av.state || (speed > 6 ? 'correndo' : speed > 0.3 ? 'andando' : 'parado');
        if (av.model) {
          stepModelAnim(av.model, animMap.personagem, stateName, dt, av.phase, av.vis);
        } else if (av.parts) {
          var swing = Math.sin(av.phase * 4) * Math.min(0.9, av.vis * 0.3);
          av.parts.legL.rotation.x = swing;
          av.parts.legR.rotation.x = -swing;
          av.parts.armL.rotation.x = -swing * 0.8;
          av.parts.armR.rotation.x = swing * 0.8;
        }
      }
    }
  }

  // ---- Câmera de quem hospeda: segue um objeto da camada POR CIMA do modo da criança ----
  var HOST_CAMERA_MODES = { seguir: true, topo: true, cinema: true };
  function hostFollowCamera(token, obj, opts) {
    if (!token || token !== _hostScene || !camera || !hostOwned(obj)) return false;
    opts = opts || {};
    var mode = text(opts.mode, 'seguir');
    if (!HOST_CAMERA_MODES[mode]) mode = 'seguir';
    if (!_hostCam) _hostCam = { position: null, quaternion: null, angle: 0, snap: true };
    if (_hostCam.target !== obj || _hostCam.mode !== mode) _hostCam.snap = true;
    _hostCam.target = obj;
    _hostCam.mode = mode;
    return true;
  }
  function releaseHostCamera(token) {
    var hold = _hostCam;
    if (!hold || !token || token !== _hostScene) return false;
    _hostCam = null;
    if (camera && hold.position) {
      rules.beforeFrame(camera);
      camera.position.copy(hold.position);
      camera.quaternion.copy(hold.quaternion);
      camSnap = true;
    }
    return true;
  }
  // Para onde a câmera de quem hospeda olha (o sol e a grama acompanham esse ponto).
  function hostFocus() {
    var hold = _hostCam;
    if (!hold || !hostOwned(hold.target)) return null;
    if (!_hostTv) { _hostTv = new THREE.Vector3(); _hostTq = new THREE.Quaternion(); }
    hold.target.updateWorldMatrix(true, false);
    hold.target.getWorldPosition(_hostTv);
    hold.target.getWorldQuaternion(_hostTq);
    // Frente do avatar = +Z local girado (a mesma convenção do personagem da criança).
    var fx = 2 * (_hostTq.x * _hostTq.z + _hostTq.w * _hostTq.y);
    var fz = 1 - 2 * (_hostTq.x * _hostTq.x + _hostTq.y * _hostTq.y);
    return { x: _hostTv.x, y: _hostTv.y, z: _hostTv.z, yaw: Math.atan2(fx, fz), speed: 0 };
  }
  // Chamada pelo updateCamera: com a câmera de quem hospeda, o modo da criança espera.
  function hostCameraFrame(dt) {
    var hold = _hostCam;
    if (!hold || !camera) return false;
    var s = hostFocus();
    if (!s) {
      releaseHostCamera(_hostScene);
      return false;
    }
    if (!hold.position) {
      hold.position = camera.position.clone();
      hold.quaternion = camera.quaternion.clone();
    }
    var bx, by, bz;
    if (hold.mode === 'topo') {
      bx = s.x; bz = s.z + 0.01; by = s.y + 22;
    } else if (hold.mode === 'cinema') {
      hold.angle += dt * 0.25;
      bx = s.x + Math.cos(hold.angle) * 12;
      bz = s.z + Math.sin(hold.angle) * 12;
      by = s.y + 5;
    } else {
      bx = s.x - Math.sin(s.yaw) * 5;
      bz = s.z - Math.cos(s.yaw) * 5;
      by = s.y + 2.3;
    }
    var minY = heightAt(bx, bz) + 1.2;
    if (by < minY) by = minY;
    if (hold.snap) {
      camera.position.set(bx, by, bz);
      _look.set(s.x, s.y + 1.1, s.z);
      hold.snap = false;
    } else {
      var k = damp(hold.mode === 'topo' ? 6 : 4.5, dt);
      camera.position.x += (bx - camera.position.x) * k;
      camera.position.y += (by - camera.position.y) * k;
      camera.position.z += (bz - camera.position.z) * k;
      var k2 = damp(8, dt);
      _look.x += (s.x - _look.x) * k2;
      _look.y += (s.y + 1.1 - _look.y) * k2;
      _look.z += (s.z - _look.z) * k2;
    }
    camera.lookAt(_look);
    return true;
  }

  // ---- Mapa de colisão do mundo publicado ----
  // Arredonda a 1/per (100 = centímetro, 1000 = milímetro) sem resto de ponto flutuante.
  function q(v, per) { return Math.round(v * per) / per; }
  // A foto é tirada uma vez, quando o mundo terminou de carregar: o terreno amostrado numa grade
  // de até 65 x 65 e os colisores do mundo (sem nada que nasça durante o jogo).
  function snapshotHostMap() {
    var n = HOST_MAP_SAMPLES;
    var size = config.world;
    var heights = [];
    for (var row = 0; row < n; row++) {
      var z = -size / 2 + (size * row) / (n - 1);
      for (var col = 0; col < n; col++) {
        var x = -size / 2 + (size * col) / (n - 1);
        heights.push(q(heightAt(x, z), 100));
      }
    }
    var seen = new Set();
    var colliders = [];
    for (var key in collCells) {
      var cell = collCells[key];
      for (var i = 0; i < cell.length; i++) {
        var c = cell[i];
        if (seen.has(c)) continue;
        seen.add(c);
        colliders.push(Object.freeze({
          x: q(c.x, 1000), z: q(c.z, 1000), r: q(c.r, 1000), ground: q(heightAt(c.x, c.z), 100)
        }));
      }
    }
    colliders.sort(function (a, b) { return a.x - b.x || a.z - b.z || a.r - b.r; });
    var limit = size / 2 - 1.5;
    return Object.freeze({
      version: 1,
      worldSize: size,
      bounds: Object.freeze({ minX: -limit, maxX: limit, minZ: -limit, maxZ: limit }),
      terrain: Object.freeze({ rows: n, columns: n, heights: Object.freeze(heights), sizeX: size, sizeZ: size }),
      colliders: Object.freeze(colliders),
      waterLevel: waterCfg ? q(num(waterCfg.y, 0), 100) : null,
      scene: importedScene ? 'molda' : null
    });
  }
  function hostSettled() {
    if (disposed || !worldReady || _hostMap) return;
    try { _hostMap = snapshotHostMap(); } catch (e) {
      warnOnce('host-map', 'não consegui medir o mapa do mundo', e);
    }
  }
  function exportCollisionMap() {
    if (disposed || !worldReady) return Object.freeze({ ok: false, code: 'MAP_NOT_READY' });
    if (!_hostMap) return Object.freeze({ ok: false, code: 'MAP_MODELS_PENDING' });
    if (!_hostPlayer) _hostMap = snapshotHostMap();
    return Object.freeze({ ok: true, map: _hostMap });
  }

  var hostApi = {
    currentScene: currentScene,
    onLifecycle: onLifecycle,
    pause: hostPause,
    resume: hostResume,
    isPaused: isHostPaused,
    suspendLocalPlayer: suspendLocalPlayer,
    restoreLocalPlayer: restoreLocalPlayer,
    isLocalPlayerSuspended: isLocalPlayerSuspended,
    createPresentationLayer: createPresentationLayer,
    hostFollowCamera: hostFollowCamera,
    releaseHostCamera: releaseHostCamera,
    exportCollisionMap: exportCollisionMap
  };
`
