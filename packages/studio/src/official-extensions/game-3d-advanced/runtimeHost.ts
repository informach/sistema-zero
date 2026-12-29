import { GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS } from './runtimeContract'

/**
 * Quem HOSPEDA o Jogo 3D Avançado (MP-37): a prévia (pausa e recomeço) e o Multiplayer, que mostra
 * numa camada própria o que o kernel decidiu. Fragmento inserido na IIFE do runtime principal
 * (marcador `__SZ_GAME_KIT_3D_HOST_RUNTIME__`), como os demais `runtime*.ts`: enxerga o estado do
 * motor sem criar outro global. As funções entram no `window.SZGameKit3D` como propriedades NÃO
 * enumeráveis (como `runProject`/`disposeAll`): não são blocos da criança.
 *
 * Contrato tipado: `runtimeContract.ts`. Semântica:
 * - CENA: um marcador congelado por execução do mundo. Nasce quando o mundo fica pronto (`start`),
 *   é trocado a cada partida nova (a receita roda de novo e os moldes são refeitos), num
 *   `runProject` com o mundo pronto, e vira `null` no `disposeAll`. Um marcador antigo nunca volta.
 *   Trocar o marcador fecha as camadas e solta a câmera da cena anterior. "Próxima fase" e o
 *   cenário do Molda NÃO trocam a cena: a camada é de quem hospeda, não da fase da criança.
 * - AVISOS (`onLifecycle`): 'scene', 'restart', 'pause', 'resume' e 'dispose', em fila e numa
 *   microtarefa (nunca dentro de quem chamou nem de quem escuta), um por mudança.
 * - PAUSA de quem hospeda: separada do estado "pausado" da criança. Congela os sistemas, as
 *   regras, as animações e o tremor, solta teclas e cliques e ignora teclado, mouse e o arrasto da
 *   câmera; o desenho continua. Acaba no `disposeAll`.
 * - CAMADA de apresentação: objetos fora dos moldes vivos da criança (fora do teto de 200, da
 *   grade, da mira, das zonas, do "Para cada", da física local e dos ganchos de estado), com teto
 *   próprio derivado dos limites da simulação por cena somando as camadas. Instância de molde = clone do molde da criança
 *   (recursos compartilhados com contagem de usos, custo de modelo dentro do orçamento global). A
 *   pose entra só por `setPose` (o caminho online da física, `runtimePhysics.ts`).
 *
 * ⚠️ Sem crase e sem cifrão-chave dentro do literal. Avisos sem o vocabulário interno
 * (`docDrift.test.ts`).
 */
export const gameKit3DHostRuntimeSource = `
  // ---- Quem hospeda o jogo (a prévia e o Multiplayer) ----
  var MAX_HOSTED_OBJECTS = ${GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS};
  var _hostPaused = false;
  var _hostScene = null;
  var _hostSerial = 0;
  var _lifecycleListeners = [];
  var _lifecycleQueue = [];
  var _lifecycleBusy = false;
  var _forceNewRun = false;
  var _hostRenewPending = false;
  var _hostLayers = [];
  var _hostUsed = 0;
  var _hostGeos = Object.create(null);
  var _hostCam = null;
  var _hostFlashes = [];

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
            try { console.error('SZGameKit3D: erro em quem acompanha o jogo:', e); } catch (e2) {}
          }
        }
      }
    } finally {
      _lifecycleBusy = false;
    }
  }
  // A cena de quem hospeda acaba: a câmera volta e as camadas saem, devolvendo recursos e o
  // custo de modelo ANTES de a partida zerar o orçamento (senão o desconto cairia sobre os vivos
  // novos da criança).
  function retireHostScene() {
    releaseHostCamera(_hostScene);
    closeHostLayers();
    _hostScene = null;
  }
  // Troca o marcador da cena: o que era da anterior (camadas, câmera) sai junto.
  function renewHostScene(type) {
    _hostRenewPending = false;
    retireHostScene();
    if (disposed) return;
    _hostScene = !disposed && worldReady && scene
      ? Object.freeze({ serial: ++_hostSerial, scene: scene, camera: camera, renderer: renderer })
      : null;
    emitLifecycle(type);
  }

  function hostPause() {
    if (_hostPaused || disposed) return false;
    _hostPaused = true;
    keys = {};
    justPressed = {};
    mouseHeld = false;
    mouseJust = false;
    releaseFpsInput();
    if (orbit) orbit.dragging = false;
    emitLifecycle('pause');
    return true;
  }
  function hostResume() {
    if (!_hostPaused) return false;
    _hostPaused = false;
    keys = {};
    justPressed = {};
    emitLifecycle('resume');
    return true;
  }
  // Partida nova pelo caminho de sempre (a receita roda de novo), mesmo no meio de uma.
  function hostRestart() {
    // Durante o carregamento (modelos ainda chegando) não há partida para recomeçar: o fim do
    // carregamento leva ao menu.
    if (disposed || !worldReady || changingState || state === 'carregando') return false;
    _forceNewRun = true;
    try { setState('jogando'); } finally { _forceNewRun = false; }
    return true;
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
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  // Instância de um molde da criança: o clone divide geometria, material e textura com o molde
  // (e com os vivos dele); o molde só libera os materiais quando nenhuma instância os usa.
  function hostMoldRecord(name) {
    var m = molds[text(name, '')];
    if (!m || m.retired || !m.template) return null;
    var problem = activeModelBudgetProblem(m);
    if (problem) {
      warnOnce('host-model-budget:' + problem, 'os modelos 3D no jogo chegaram ao limite de ' + problem);
      return null;
    }
    var mesh;
    try { mesh = cloneModel(m.template); } catch (e) {
      warnOnce('host-clone:' + m.name, 'não consegui mostrar o molde "' + m.name + '": ' + e);
      return null;
    }
    var rec = { mold: m.name, owner: m, revision: m.resourceRevision, mesh: mesh, anim: null, state: '', _modelCost: null, _hosted: true };
    m.resourceCount++;
    claimActiveModelCost(rec, m);
    hostAnimator(rec);
    return rec;
  }
  function hostAnimator(rec) {
    var m = rec.owner;
    if (!m.modelClips || !m.modelClips.length) return;
    rec.anim = models.animator(rec.mesh, { name: m.model, clips: m.modelClips }, { owner: 'o modelo do molde "' + m.name + '"' });
  }
  function releaseHostRecord(rec) {
    releaseActiveModelCost(rec);
    disposeModelResource({ mesh: rec.mesh, anim: rec.anim, owner: rec.owner });
    rec.anim = null;
    rec.mesh = null;
  }
  // O molde ganhou o modelo (o GLB chegou depois): a instância troca o clone, na mesma pose.
  function refreshHostRecord(holder) {
    var rec = holder.userData.szHosted;
    var m = rec.owner;
    if (molds[rec.mold] !== m || m.retired || rec.revision === m.resourceRevision) return;
    var old = rec.mesh;
    var cost = rec._modelCost;
    releaseActiveModelCost(rec);
    var next = hostMoldRecord(rec.mold);
    if (!next) {
      // Fica com o clone de antes (e o custo dele) e tenta de novo no próximo quadro.
      if (cost) {
        claimActiveModelCost(rec, { modelTriangles: cost.triangles, modelMeshes: cost.meshes,
          modelBones: cost.bones, modelMaterials: cost.materials, modelDrawCalls: cost.drawCalls });
      }
      return;
    }
    holder.remove(old);
    releaseHostRecord(rec);
    holder.add(next.mesh);
    holder.userData.szHosted = next;
    if (rec.state) hostPlayState(next, rec.state);
  }
  function hostPlayState(rec, stateName) {
    rec.state = stateName;
    var anims = rec.owner.stateAnims;
    var cue = anims ? anims[stateName] : null;
    if (rec.anim && cue && cue.clip) rec.anim.play(cue.clip, { once: !cue.loop });
  }
  function hostTree(obj, out) {
    out.push(obj);
    for (var i = 0; i < obj.children.length; i++) hostTree(obj.children[i], out);
    return out;
  }

  function createPresentationLayer(token, opts) {
    if (!token || token !== _hostScene || _hostLayers.length >= MAX_HOSTED_OBJECTS) {
      warnOnce('host-layer', 'a camada de apresentação precisa da cena atual do jogo.');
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
    var holders = [];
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
        if (n.userData.szHosted) {
          var at = holders.indexOf(n);
          if (at >= 0) holders.splice(at, 1);
          releaseHostRecord(n.userData.szHosted);
          n.userData.szHosted = null;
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
    layer.createModel = function () {
      if (!take()) return null;
      return own(new THREE.Group());
    };
    layer.createBox = function (o) { return primitive('box', o); };
    layer.createSphere = function (o) { return primitive('sphere', o); };
    layer.createCylinder = function (o) { return primitive('cylinder', o); };
    layer.createCapsule = function (o) { return primitive('capsule', o); };
    // Instância de um molde do projeto (null se o molde não existe ou o orçamento acabou).
    layer.createMold = function (name) {
      if (!take()) return null;
      var rec = hostMoldRecord(name);
      if (!rec) {
        count--;
        _hostUsed--;
        return null;
      }
      var holder = new THREE.Group();
      holder.add(rec.mesh);
      holder.userData.szHosted = rec;
      holders.push(holder);
      return own(holder);
    };
    // A caixa DECLARADA do molde (as medidas das peças), que não muda quando um modelo chega.
    layer.moldBox = function (name) {
      if (!live()) return null;
      var m = molds[text(name, '')];
      if (!m || !m.partBoxes.length) return null;
      var box = null;
      for (var i = 0; i < m.partBoxes.length; i++) {
        var b = m.partBoxes[i];
        var lo = [b.x - b.dx, b.y - b.dy, b.z - b.dz];
        var hi = [b.x + b.dx, b.y + b.dy, b.z + b.dz];
        if (!box) box = { min: lo, max: hi };
        for (var k = 0; k < 3; k++) {
          if (lo[k] < box.min[k]) box.min[k] = lo[k];
          if (hi[k] > box.max[k]) box.max[k] = hi[k];
        }
      }
      return box;
    };
    layer.add = function (parent, part) {
      if (!live() || !owns(parent) || !owns(part) || parent === part || hostTree(part, []).indexOf(parent) >= 0) {
        warnOnce('host-add', 'só dá para juntar peças da mesma camada de apresentação.');
        return false;
      }
      parent.add(part);
      return true;
    };
    layer.remove = function (obj) {
      if (!live() || !owns(obj)) return false;
      release(obj);
      return true;
    };
    layer.setPose = function (obj, x, y, z, qx, qy, qz, qw) {
      return live() && owns(obj) && placeHosted(obj, x, y, z, qx, qy, qz, qw);
    };
    layer.setScaleXYZ = function (obj, x, y, z) {
      if (!live() || !owns(obj) || !positive(x) || !positive(y) || !positive(z)) return false;
      obj.scale.set(x, y, z);
      return true;
    };
    layer.setColor = function (obj, color) {
      if (!live() || !owns(obj) || !obj.userData.szOwnMaterial) return false;
      obj.userData.szOwnMaterial.color.set(text(color, '#9ca3af'));
      return true;
    };
    layer.setVisible = function (obj, on) {
      if (!live() || !owns(obj)) return false;
      obj.visible = on !== false;
      for (var i = 0; i < _hostFlashes.length; i++) if (_hostFlashes[i].obj === obj) _hostFlashes[i].was = obj.visible;
      return true;
    };
    // Estado de apresentação: toca só a animação que a criança amarrou ao estado, sem rodar os
    // "Quando … entrar no estado" (eles podem mudar o jogo).
    layer.setState = function (obj, stateName) {
      if (!live() || !owns(obj) || !obj.userData.szHosted) return false;
      var s = text(stateName, '');
      if (!s) return false;
      if (obj.userData.szHosted.state !== s) hostPlayState(obj.userData.szHosted, s);
      return true;
    };
    layer.stateOf = function (obj) { return owns(obj) && obj.userData.szHosted ? obj.userData.szHosted.state : ''; };
    // Pisca o objeto por alguns segundos (um acerto confirmado).
    layer.flash = function (obj, seconds) {
      if (!live() || !owns(obj)) return false;
      var t = Math.max(0.05, Math.min(5, num(seconds, 0.5)));
      for (var i = 0; i < _hostFlashes.length; i++) {
        if (_hostFlashes[i].obj === obj) { _hostFlashes[i].t = t; return true; }
      }
      _hostFlashes.push({ obj: obj, t: t, was: obj.visible });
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
    var entry = { layer: layer, holders: holders };
    _hostLayers.push(entry);
    return Object.freeze(layer);
  }
  function closeHostLayers() {
    var list = _hostLayers.slice();
    for (var i = 0; i < list.length; i++) list[i].layer.dispose();
    _hostFlashes.length = 0;
  }
  // Um quadro de quem hospeda: modelos que chegaram, animações e piscadas (paradas na pausa).
  function stepHost(dt) {
    for (var i = 0; i < _hostLayers.length; i++) {
      var holders = _hostLayers[i].holders.slice();
      for (var j = 0; j < holders.length; j++) {
        var holder = holders[j];
        if (!holder.userData.szHosted) continue;
        refreshHostRecord(holder);
        var anim = holder.userData.szHosted.anim;
        if (anim && dt > 0) { try { anim.mixer.update(dt); } catch (e) {} }
      }
    }
    for (var f = _hostFlashes.length - 1; f >= 0; f--) {
      var fl = _hostFlashes[f];
      if (!hostOwned(fl.obj)) { _hostFlashes.splice(f, 1); continue; }
      fl.t -= dt;
      if (fl.t <= 0) {
        fl.obj.visible = fl.was;
        _hostFlashes.splice(f, 1);
      } else {
        fl.obj.visible = fl.was && Math.floor(fl.t * 10) % 2 === 0;
      }
    }
  }

  // ---- Câmera de quem hospeda: segue um objeto da camada POR CIMA do modo da criança ----
  function hostFollowCamera(token, obj, opts) {
    if (!token || token !== _hostScene || !camera || !hostOwned(obj)) return false;
    opts = opts || {};
    if (!_hostCam) _hostCam = { position: null, quaternion: null };
    _hostCam.target = obj;
    _hostCam.distance = Math.max(0.5, Math.min(500, num(opts.distance, 7)));
    _hostCam.height = Math.max(-500, Math.min(500, num(opts.height, 4)));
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
    }
    return true;
  }
  // Chamada pelo updateCamera: com a câmera de quem hospeda, o modo da criança espera.
  function hostCameraFrame(dt) {
    var hold = _hostCam;
    if (!hold || !camera) return false;
    /*__SZ_GAME_KIT_3D_MULTIPLAYER_CAMERA__*/
    if (!hostOwned(hold.target)) {
      releaseHostCamera(_hostScene);
      return false;
    }
    // O primeiro quadro guarda a pose da criança (o tremor do quadro anterior já saiu).
    if (!hold.position) {
      hold.position = camera.position.clone();
      hold.quaternion = camera.quaternion.clone();
    }
    hold.target.updateWorldMatrix(true, false);
    hold.target.getWorldPosition(_tv2);
    camera.position.set(_tv2.x, _tv2.y + hold.height, _tv2.z + hold.distance);
    camera.lookAt(_tv2.x, _tv2.y, _tv2.z);
    applyShake(dt);
    return true;
  }
`
