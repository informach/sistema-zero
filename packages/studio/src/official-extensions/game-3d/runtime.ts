/**
 * Runtime didático injetado no <head> do iframe quando a extensão "game-3d"
 * está instalada. É um SCRIPT MODULE (importa `three` via importmap — ver
 * `runtime.esmImports`), então roda DEFERIDO e em ordem antes do código do
 * aluno (que também vira module quando há importmap de extensão).
 *
 * Expõe `window.SZGame3D` — wrapper fino e legível sobre Three.js. Higiene de
 * GPU: pixelRatio ≤ 2; ao recriar/parar o loop, dispose de geometrias/materiais
 * e `setAnimationLoop(null)`. O vocabulário de grupos (spawnEnemy/updateGroup/
 * pruneOffscreen…) deixa a criança montar spawn+mover+limpar; pruneOffscreen
 * DESCARTA quem sai de cena — sem isso o teto de objetos estouraria.
 *
 * É uma STRING template: sem regex, sem ${...}, sem barra-n literal.
 */
import { buildProjectRunContextRuntime } from '#extensions'
import { withGameRules3DRuntime } from '../game3dRules/runtime'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import {
  PAUSED_FLAG_ENGINE,
  THREE_INVESTIGATION_VARIANT,
  type ThreeInvestigationEngine,
  withThreeInvestigation,
} from '../three3dInvestigation'
import { withThreeModelsRuntime } from '../three3dModelsRuntime'
import { withThreeRenderBudgetRuntime } from '../threeRenderBudgetRuntime'
import { GAME_3D_PLATFORM_KIT_METHODS } from './platformCodec'
import { GAME_3D_WITHOUT_PLATFORM_VARIANT } from './platformKitVariant'
import { gameThreeDModelAssetsRuntimeSource } from './runtimeModelAssets'
import { gameThreeDPlatformRuntimeSource } from './runtimePlatform'
import { gameThreeDPresentationRuntimeSource } from './runtimePresentation'
import { gameThreeDSceneAbsentRuntimeSource, gameThreeDSceneRuntimeSource } from './runtimeScene'
import { GAME_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

const gameThreeDRuntimeBase = `import * as THREE from 'three';
(function () {
  /*__SZ_GAME_3D_MULTIPLAYER_DECLARE__*/
  // Registro dos mundos criados nesta página. O navegador limita o número de
  // contextos WebGL ativos (~16): a cada "Atualizar" o preview roda este runtime
  // de novo e cria um WebGLRenderer novo. Sem liberar o contexto antigo, o mais
  // velho é forçado a perder o contexto e a cena fica preta. Mantemos a lista
  // para descartar tudo no fechamento/refresh da página.
  var worlds = [];
  // Only synchronous restart may hand an HTML canvas renderer to its next world.
  var _restartRenderers = null;
  // Orçamento de desenho compartilhado (createSzRenderBudget): resolução, sombra e nível.
  /*__SZ_THREE_RENDER_BUDGET_RUNTIME__*/

  // Teto rígido de objetos por mundo. Geometrias/materiais 3D são pesados na GPU:
  // se o aluno chamar createBox/createSphere DENTRO do "a cada quadro", o cenário
  // cresceria ~60 objetos/segundo e vazaria memória de GPU até o navegador perder
  // o contexto WebGL (cena preta). Acima do teto, addMesh devolve null em SILÊNCIO
  // (nunca lança — setPosition/setRotation já ignoram null) e avisa UMA vez.
  var MAX_OBJECTS = 300;
  // Luz do motor (27/10/2026; igual à oficina do Molda). O three.js divide a luz por pi:
  // com 0,6 + 0,9 a frente saía com ~78% da cor. Assim sai a cor escolhida (frente 0,99,
  // topo ~1,03, sombra 0,83). Os blocos de luz da criança SOMAM a esta.
  var LIGHT_AMBIENT = 2.1;
  var LIGHT_SUN = 1.7;
  var MAX_LIGHTS = 16;
  var MAX_ROWS = 60;
  var MAX_ROWS_PER_CALL = 30;
  var MAX_STACK_LAYERS = 100;
  var MAX_AUDIO_VOICES = 32;

  function warn(msg) {
    try { console.warn('SZGame3D: ' + msg); } catch (e) {}
  }
  var _warned = Object.create(null);
  function warnOnce(key, msg) {
    if (_warned[key]) return;
    _warned[key] = true;
    warn(msg);
  }
  function finite(value, fallback) {
    return typeof value === 'number' && isFinite(value) ? value : fallback;
  }
  function clamp(value, min, max, fallback) {
    var n = finite(value, fallback);
    return Math.max(min, Math.min(max, n));
  }
  function positive(value, fallback, max) {
    return clamp(value, 0.001, max || 10000, fallback);
  }
  // Unidades da BORDA da API: os blocos falam em POR SEGUNDO e em GRAUS. A física
  // interna segue "por quadro a 60 Hz" e em radianos (ver frameScale), então só a
  // entrada e a saída de cada função pública convertem.
  function perSecond(v) { return v / 60; }
  function deg(v) { return v * Math.PI / 180; }
  function toDeg(r) { return r * 180 / Math.PI; }

  // Texturas de imagem (Fase 6): o editor injeta os assets embutidos (data: URL)
  // em window.__SZGAME_ASSETS (nome -> dataURL). setTexture resolve o nome por aqui.
  var ASSETS = (typeof window !== 'undefined' && window.__SZGAME_ASSETS) || {};
  // Sons do projeto (nome -> dataURL), semeados pelo mesmo bridge das imagens.
  // O mapa NAO existe quando o projeto nao tem nenhum audio, por isso o || {}.
  var SOUNDS = (typeof window !== 'undefined' && window.__SZGAME_SOUNDS) || {};
  var _texCache = null;

  // Estado do teclado (por event.code). Lido por keyDown(...) e controlWithKeys(...).
  var keys = {};
  var virtualKeys = {};
  // Teclas que ACABARAM de ser apertadas. O teclado do sistema repete o keydown
  // enquanto a tecla fica presa; só a TRANSIÇÃO conta, senão "apertou agora"
  // seria verdadeiro o tempo todo. Limpo no fim de cada quadro do animate.
  var justPressed = {};
  // O dropdown comum tem UM shift (ShiftLeft): o da direita vale o mesmo (como no Mundo 3D e
  // no Avançado, que guardam os dois como "shift").
  function keyCode(e) { return e.code === 'ShiftRight' ? 'ShiftLeft' : e.code; }
  function onKeyDown(e) {
    // Pausado pelo anfitrião: os controles ficam soltos até a retomada.
    if (_hostPaused) return;
    var code = keyCode(e);
    var fresh = !keyDown(code);
    if (fresh) justPressed[code] = true;
    keys[code] = true;
    // "Quando apertar a tecla": só na transição (segurar não repete), dentro do gesto.
    if (fresh && rules) rules.key(code);
    // Evita rolar a página com espaço/setas (atrapalharia o jogo). Num botão (as telas de
    // início e de fim), o espaço é o clique dele e não pode ser cancelado.
    if (e.target && e.target.tagName === 'BUTTON') return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      if (e.preventDefault) e.preventDefault();
    }
  }
  function onKeyUp(e) { keys[keyCode(e)] = false; }
  function clearKeys() { keys = {}; virtualKeys = {}; justPressed = {}; }
  function keyDown(code) { return !!keys[code] || (virtualKeys[code] || 0) > 0; }
  function keyPressed(code) { return justPressed[code] === true; }
  // Fim do quadro: limpa NO LUGAR (um objeto novo por quadro seria lixo para o coletor).
  function clearJustPressed() {
    for (var code in justPressed) if (justPressed[code]) justPressed[code] = false;
  }

  function listen(world, target, name, handler, options, owner) {
    if (!target || !target.addEventListener) return;
    target.addEventListener(name, handler, options);
    if (!world) return;
    if (!world._listeners) world._listeners = [];
    world._listeners.push({
      target: target,
      name: name,
      handler: handler,
      options: options,
      owner: owner || null
    });
  }
  function removeObjectListeners(world, objects) {
    var entries = world && world._listeners ? world._listeners : [];
    for (var i = entries.length - 1; i >= 0; i--) {
      var entry = entries[i];
      if (!entry.owner || objects.indexOf(entry.owner) === -1) continue;
      if (entry.target && entry.target.removeEventListener) {
        try { entry.target.removeEventListener(entry.name, entry.handler, entry.options); } catch (e) {}
      }
      entries.splice(i, 1);
    }
  }
  function removeWorldListeners(world) {
    var entries = world && world._listeners ? world._listeners : [];
    for (var i = entries.length - 1; i >= 0; i--) {
      var entry = entries[i];
      if (entry.target && entry.target.removeEventListener) {
        try { entry.target.removeEventListener(entry.name, entry.handler, entry.options); } catch (e) {}
      }
    }
    if (world) world._listeners = [];
  }

  function prepareCanvasAccessibility(canvas) {
    if (!canvas || !canvas.setAttribute) return;
    var canvasId = canvas.id || 'tela';
    var descriptionId = canvas.getAttribute && canvas.getAttribute('aria-describedby');
    if (!descriptionId) descriptionId = canvasId + '-sz-game-3d-description';
    if (!canvas.getAttribute || !canvas.getAttribute('aria-label')) {
      canvas.setAttribute('aria-label', 'Cena de jogo 3D interativa');
    }
    if (!canvas.hasAttribute || !canvas.hasAttribute('tabindex')) {
      canvas.setAttribute('tabindex', '0');
    }
    canvas.setAttribute('aria-describedby', descriptionId);

    if (!document || !document.createElement || !document.body) return;
    var description = document.getElementById ? document.getElementById(descriptionId) : null;
    if (!description) {
      description = document.createElement('p');
      description.id = descriptionId;
      description.textContent = 'Use as setas, WASD, espaço, mouse ou toque conforme as instruções do jogo.';
      description.style.position = 'absolute';
      description.style.width = '1px';
      description.style.height = '1px';
      description.style.padding = '0';
      description.style.margin = '-1px';
      description.style.overflow = 'hidden';
      description.style.clip = 'rect(0, 0, 0, 0)';
      description.style.whiteSpace = 'nowrap';
      description.style.border = '0';
      document.body.appendChild(description);
    }

    var focusStyle = document.getElementById ? document.getElementById('sz-game-3d-focus-style') : null;
    if (!focusStyle && document.head) {
      focusStyle = document.createElement('style');
      focusStyle.id = 'sz-game-3d-focus-style';
      focusStyle.textContent = 'canvas:focus-visible{outline:3px solid #fff;outline-offset:-6px;}';
      document.head.appendChild(focusStyle);
    }
  }

  function requireCanvas(canvasId) {
    var canvas = document && document.getElementById ? document.getElementById(canvasId) : null;
    if (!canvas) {
      throw new Error('SZGame3D: o canvas "' + canvasId + '" não existe. Crie a tela no HTML ou use “Criar cena 3D em tela cheia”.');
    }
    return canvas;
  }
  function canvasDimension(canvas, axis, fallback) {
    if (!canvas) return fallback;
    var client = axis === 'width' ? canvas.clientWidth : canvas.clientHeight;
    var buffer = axis === 'width' ? canvas.width : canvas.height;
    return client || buffer || fallback;
  }

  function worldOf(value) {
    if (!value) return null;
    if (value.renderer && value.scene) return value;
    return value._szWorld || (value.userData && value.userData.sz && value.userData.sz.world) || null;
  }
  // Mantém a velocidade histórica dos blocos (valor por quadro a 60 Hz), mas
  // normaliza o deslocamento pelo tempo real. Assim aulas existentes não mudam
  // de escala e 60/120 Hz produzem a mesma simulação.
  function frameScale(value) {
    var world = worldOf(value);
    var d = world && typeof world._dt === 'number' ? world._dt : 0;
    return d > 0 ? clamp(d * 60, 0, 6, 1) : 1;
  }
  function attachWorld(obj, world) {
    if (!obj) return obj;
    obj._szWorld = world || null;
    return obj;
  }
  // Grupo (lista) que passa a pertencer a uma cena: a cena lembra dele para que
  // "Remover" tire o objeto da lista também (senão a contagem e o "para cada"
  // continuariam vendo quem já sumiu).
  function adoptGroup(group, world) {
    attachWorld(group, world);
    if (!world) return group;
    if (!world._groups) world._groups = [];
    if (world._groups.indexOf(group) === -1) world._groups.push(group);
    return group;
  }

  function belongsToWorld(world, obj, warningKey, action) {
    var actualWorld = worldOf(obj);
    if (world && actualWorld === world) return true;
    warnOnce(warningKey, action + ' só funciona com itens que pertencem à mesma cena.');
    return false;
  }

  function shareWorld(a, b, warningKey, action) {
    var firstWorld = worldOf(a);
    var secondWorld = worldOf(b);
    if (!firstWorld || !secondWorld || firstWorld === secondWorld) return true;
    warnOnce(warningKey, action + ' só funciona com itens que pertencem à mesma cena.');
    return false;
  }

  function removeFromArray(array, value) {
    if (!array) return false;
    var removed = false;
    for (var i = array.length - 1; i >= 0; i--) {
      if (array[i] !== value) continue;
      array.splice(i, 1);
      removed = true;
    }
    return removed;
  }

  function objectTree(root) {
    var nodes = [];
    if (!root) return nodes;
    if (root.traverse) root.traverse(function (node) { nodes.push(node); });
    else {
      nodes.push(root);
      var children = root.children || [];
      for (var i = 0; i < children.length; i++) {
        var descendants = objectTree(children[i]);
        for (var j = 0; j < descendants.length; j++) nodes.push(descendants[j]);
      }
    }
    return nodes;
  }

  function markObjectTreeOnce(root, marker) {
    if (!root || root[marker]) return false;
    var nodes = objectTree(root);
    for (var i = 0; i < nodes.length; i++) nodes[i][marker] = true;
    return true;
  }

  // Cópias de grupo compartilham a geometria do molde. A contagem mantém essa
  // geometria viva até o molde E todas as cópias terem sido removidos.
  var _sharedGeometryRefs = new WeakMap();
  function eachUniqueGeometry(root, fn) {
    var seen = new Set();
    var nodes = objectTree(root);
    for (var i = 0; i < nodes.length; i++) {
      var geometry = nodes[i] && nodes[i].geometry;
      if (!geometry || seen.has(geometry)) continue;
      seen.add(geometry);
      fn(geometry);
    }
  }
  // Material das cópias de grupo: COMPARTILHADO com o molde até a cópia (ou o molde) ser
  // pintada. A mesma contagem das geometrias decide quem descarta o original.
  function eachUniqueMaterial(root, fn) {
    var seen = new Set();
    var nodes = objectTree(root);
    for (var i = 0; i < nodes.length; i++) {
      var material = nodes[i] && nodes[i].material;
      if (!material) continue;
      var list = material.length ? material : [material];
      for (var j = 0; j < list.length; j++) {
        if (!list[j] || seen.has(list[j])) continue;
        seen.add(list[j]);
        fn(list[j]);
      }
    }
  }
  function retainShared(resource) {
    var state = _sharedGeometryRefs.get(resource);
    if (!state) state = { copies: 0, ownerReleased: false };
    state.copies += 1;
    _sharedGeometryRefs.set(resource, state);
  }
  function releaseShared(resource) {
    var state = _sharedGeometryRefs.get(resource);
    if (!state) return;
    state.copies = Math.max(0, state.copies - 1);
    if (state.copies === 0) {
      _sharedGeometryRefs.delete(resource);
      if (state.ownerReleased && resource.dispose) try { resource.dispose(); } catch (e) {}
    }
  }
  // Antes de MUDAR o material de um nó: se ele é de outros também (cópia que ainda usa o do
  // molde, ou molde que ainda empresta às cópias), o nó ganha um clone só dele.
  function ownMaterialsOf(node) {
    if (!node || !node.material) return;
    var list = node.material.length ? node.material : [node.material];
    var borrowed = !!node._szSharedMaterial;
    var changed = false;
    var mine = [];
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var state = m && !borrowed ? _sharedGeometryRefs.get(m) : null;
      var lent = !!(state && state.copies > 0);
      var cachedLook = !!(m && m.userData && m.userData.szStageCache);
      if (m && m.clone && (borrowed || lent || cachedLook)) {
        var own = m.clone();
        if (own.userData) own.userData.szStageCache = false;
        mine.push(own);
        changed = true;
        if (borrowed) releaseShared(m);
        else if (lent) state.ownerReleased = true;
      } else mine.push(m);
    }
    node._szSharedMaterial = false;
    if (changed) node.material = node.material.length ? mine : mine[0];
  }
  function retainSharedGeometries(root) {
    eachUniqueGeometry(root, function (geometry) {
      var state = _sharedGeometryRefs.get(geometry);
      if (!state) state = { copies: 0, ownerReleased: false };
      state.copies += 1;
      _sharedGeometryRefs.set(geometry, state);
    });
  }
  function releaseSharedGeometries(root) {
    eachUniqueGeometry(root, function (geometry) {
      var state = _sharedGeometryRefs.get(geometry);
      if (!state) return;
      state.copies = Math.max(0, state.copies - 1);
      if (state.copies === 0) {
        _sharedGeometryRefs.delete(geometry);
        if (state.ownerReleased && geometry.dispose) try { geometry.dispose(); } catch (e) {}
      }
    });
  }
  // Geometria das primitivas COMPARTILHADA por (forma, medidas) dentro da cena: cem caixas
  // iguais são UMA geometria na GPU. Cada malha que a usa conta (userData.szUsers); quem sai
  // devolve a vaga e só a última descarta (as cópias de grupo seguem o _sharedGeometryRefs).
  function sharedGeometry(world, key, make) {
    if (!world) return make();
    if (!world._geoCache) world._geoCache = Object.create(null);
    var cached = world._geoCache[key];
    if (cached && cached.userData && cached.userData.szUsers > 0) {
      cached.userData.szUsers += 1;
      return cached;
    }
    var geometry = make();
    if (!geometry) return geometry;
    if (!geometry.userData) geometry.userData = {};
    geometry.userData.szUsers = 1;
    geometry.userData.szCacheKey = key;
    geometry._szCacheWorld = world;
    world._geoCache[key] = geometry;
    return geometry;
  }
  function forgetSharedGeometry(geometry) {
    var world = geometry && geometry._szCacheWorld;
    var key = geometry && geometry.userData ? geometry.userData.szCacheKey : null;
    if (world && world._geoCache && key && world._geoCache[key] === geometry) delete world._geoCache[key];
  }
  // Serve para geometria E material (os dois contam as cópias no _sharedGeometryRefs).
  function disposeOwnedGeometry(geometry, force) {
    var users = geometry && geometry.userData ? geometry.userData.szUsers : 0;
    if (users > 1 && !force) {
      geometry.userData.szUsers = users - 1;
      return;
    }
    if (users) {
      geometry.userData.szUsers = 0;
      forgetSharedGeometry(geometry);
    }
    var state = _sharedGeometryRefs.get(geometry);
    if (state && state.copies > 0 && !force) {
      state.ownerReleased = true;
      return;
    }
    _sharedGeometryRefs.delete(geometry);
    if (geometry && geometry.dispose) try { geometry.dispose(); } catch (e) {}
  }

  function unregisterObjectTree(world, root) {
    if (!world || !root) return;
    var nodes = objectTree(root);
    removeObjectListeners(world, nodes);
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      removeFromArray(world._objects, node);
      removePickable(world, node);
      removeFromArray(world._models, node);
      removeFromArray(world._solids, node);
      node._szWorld = null;
    }
    // Cópia que sai da cena devolve a vaga do teto de cópias do mundo.
    if (root.userData && root.userData.szCopy) {
      world._copyCount = Math.max(0, (world._copyCount || 0) - 1);
    }
  }

  function objectContains(root, candidate) {
    var current = candidate;
    while (current) {
      if (current === root) return true;
      current = current.parent;
    }
    return false;
  }

  function keepActiveCamera(world, removedRoot) {
    var camera = world && world.camera;
    if (!camera || !objectContains(removedRoot, camera) || !world.scene) return;
    if (world.scene.attach) world.scene.attach(camera);
    else world.scene.add(camera);
  }

  function disposeOwnedMaterials(root) {
    var seen = new Set();
    var nodes = objectTree(root);
    for (var i = 0; i < nodes.length; i++) {
      var material = nodes[i] && nodes[i].material;
      if (!material) continue;
      var borrowed = !!nodes[i]._szSharedMaterial;
      var materials = material.length ? material : [material];
      for (var j = 0; j < materials.length; j++) {
        var item = materials[j];
        if (!item || seen.has(item)) continue;
        seen.add(item);
        if (borrowed) releaseShared(item);
        else disposeOwnedGeometry(item, false);
      }
    }
  }

  function disposeWorldsUsingCanvas(canvas) {
    for (var i = worlds.length - 1; i >= 0; i--) {
      if (!worlds[i] || worlds[i]._canvas !== canvas) continue;
      try { dispose(worlds[i]); } catch (e) {}
    }
  }

  // Metadados de física por malha (meia-extensão p/ AABB + velocidade + flags).
  // A escala (obj.scale) é aplicada na hora de medir, então setScale já reflete
  // na colisão sem mexer aqui.
  function szData(obj) {
    if (!obj) return null;
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.sz) {
      obj.userData.sz = { hw: 0.5, hh: 0.5, hd: 0.5, vx: 0, vy: 0, vz: 0,
        grounded: false, gravity: -0.002 };
    }
    return obj.userData.sz;
  }
  function halfX(o, s) { return s.hw * (o.scale ? o.scale.x : 1); }
  function halfY(o, s) { return s.hh * (o.scale ? o.scale.y : 1); }
  function halfZ(o, s) { return s.hd * (o.scale ? o.scale.z : 1); }

  // Monta renderer + cena + câmera + luzes a partir de um canvas e tamanho.
  // Compartilhado por createScene (canvas do HTML) e createFullscreenScene
  // (canvas criado em tela cheia). NÃO muda o comportamento do createScene.
  function _setupWorld(canvas, w, h, options) {
    options = options || {};
    prepareCanvasAccessibility(canvas);
    /*__SZ_GAME_3D_MULTIPLAYER_RENDERER_TRY__*/
    var renderer = _restartRenderers && _restartRenderers.get(canvas);
    if (renderer) _restartRenderers.delete(canvas);
    else renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !!options.alpha, canvas: canvas });
    /*__SZ_GAME_3D_MULTIPLAYER_RENDERER_CATCH__*/
    // Sombras suaves dão profundidade ao 3D (o chão recebe a sombra do jogador). O filtro
    // (PCFSoft no nível alta, PCF no leve) e o mapa vêm do orçamento de desenho.
    if (renderer.shadowMap) renderer.shadowMap.enabled = true;
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(options.background || '#0b1020');
    var camera = options.camera || new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    var sceneBaseLights = [];
    if (!options.camera) camera.position.set(0, 0, 5);
    // Luz para o MeshStandardMaterial ser visível sem passo extra.
    if (!options.skipLights) {
      var ambient = new THREE.AmbientLight(0xffffff, LIGHT_AMBIENT);
      scene.add(ambient);
      sceneBaseLights.push(ambient);
      var dir = new THREE.DirectionalLight(0xffffff, LIGHT_SUN);
      dir.position.set(3, 5, 4);
      dir.castShadow = true;
      if (dir.shadow && dir.shadow.camera) {
        dir.shadow.camera.near = 0.5;
        dir.shadow.camera.far = 60;
        dir.shadow.camera.left = -20;
        dir.shadow.camera.right = 20;
        dir.shadow.camera.top = 20;
        dir.shadow.camera.bottom = -20;
        // Sem isto a superfície faz sombra nela mesma em listras (acne), mais visível nas
        // faces quase de lado para o sol, como as paredes curvas de um modelo.
        dir.shadow.normalBias = 0.05;
      }
      scene.add(dir);
      sceneBaseLights.push(dir);
    }
    var world = {
      scene: scene, camera: camera, renderer: renderer, _objects: [], _pickSet: [], _canvas: canvas,
      _camFollow: null, _listeners: [], _solids: [], _dt: 0,
      _cameraMode: 'manual',
      _perspectiveCamera: camera && camera.isPerspectiveCamera ? camera : null,
      _resizeCamera: options.resizeCamera || null,
      _lightCount: options.skipLights ? 0 : 2,
      _copyCount: 0, _disposed: false, _sceneBaseLights: sceneBaseLights
    };
    // Orçamento de desenho: pixel ratio min(DPR, 2) com teto de pixels, nível alta/leve pela
    // sonda de FPS, mapa e filtro de sombra. A régua lógica é o tamanho CSS do canvas.
    world._budget = createSzRenderBudget({
      renderer: renderer,
      canvas: canvas,
      getScene: function () { return world.scene; },
      logical: function () {
        return { w: canvasDimension(canvas, 'width', w), h: canvasDimension(canvas, 'height', h) };
      },
      onTier: function () { applyShadowBudget(world); }
    });
    if (dir) world._shadowSun = dir;
    applyShadowBudget(world);
    world._resize = function () {
      var nw = canvasDimension(canvas, 'width', w);
      var nh = canvasDimension(canvas, 'height', h);
      if (!(nw > 0) || !(nh > 0)) return;
      world._budget.resize();
      var activeCamera = world.camera;
      if (typeof world._resizeCamera === 'function') world._resizeCamera(activeCamera, nw, nh);
      else if (typeof activeCamera.aspect === 'number') {
        activeCamera.aspect = nw / nh;
        if (activeCamera.updateProjectionMatrix) activeCamera.updateProjectionMatrix();
      }
    };
    world._resize();
    // UM caminho só de reajuste: o ResizeObserver do canvas (ou, sem ele, o resize da janela).
    world._budget.observe(world._resize);
    worlds.push(world);
    noteSceneChange();
    return world;
  }

  // Sombra pelo nível do orçamento: o filtro do renderer e o mapa de cada luz que projeta
  // sombra (o sol padrão, o "Adicionar sol" e a única luz pontual com sombra).
  function applyShadowBudget(world) {
    if (!world || !world._budget) return;
    world._budget.applyShadow(null);
    var lights = [world._shadowSun, world._shadowPoint];
    if (world._lights) lights = lights.concat(world._lights);
    for (var i = 0; i < lights.length; i++) {
      var l = lights[i];
      if (l && l.castShadow && !l.isPointLight) world._budget.applyShadow(l);
    }
  }

  function createScene(canvasId) {
    var canvas = requireCanvas(canvasId);
    // Mesmo canvas, novo "Atualizar"/recriar: descarta o mundo anterior ANTES
    // de instanciar outro WebGLRenderer sobre o MESMO canvas, senão o contexto
    // antigo fica vivo no registro e o navegador acaba forçando perda de
    // contexto (cena preta) ao estourar o limite de ~16 contextos WebGL.
    disposeWorldsUsingCanvas(canvas);
    var w = canvasDimension(canvas, 'width', 400);
    var h = canvasDimension(canvas, 'height', 300);
    return _setupWorld(canvas, w, h);
  }

  // The kits own their touch controls. They feed the same key transitions as
  // the physical keyboard, so the child's handlers and frame loop remain the
  // only game logic. A released pointer cannot release a physical key.
  function virtualKey(code, down) {
    if (down && _hostPaused) return;
    var fresh = !keyDown(code);
    virtualKeys[code] = Math.max(0, (virtualKeys[code] || 0) + (down ? 1 : -1));
    if (down && fresh) {
      justPressed[code] = true;
      if (rules) rules.key(code);
    }
  }
  function kitControls(world, kit) {
    if (!document.body) return;
    var directions = [['←', 'ArrowLeft', 'Ir para a esquerda'], ['↑', 'ArrowUp', 'Ir para a frente'],
      ['↓', 'ArrowDown', 'Ir para trás'], ['→', 'ArrowRight', 'Ir para a direita']];
    var items = kit === 'race'
      ? [['↑', 'ArrowUp', 'Acelerar'], ['↓', 'ArrowDown', 'Frear']]
      : kit === 'stack' ? [['Soltar', 'Space', 'Soltar o bloco']]
      : kit === 'platform' ? directions.concat([['Pular', 'Space', 'Pular'], ['Fogo', 'KeyF', 'Lançar fogo']])
      : directions;
    var pad = document.createElement('div');
    pad.setAttribute('data-sz-kit-controls', kit);
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', 'Controles do jogo');
    pad.style.cssText = 'position:fixed;bottom:62px;left:50%;transform:translateX(-50%);' +
      'z-index:6;display:flex;gap:6px;max-width:100%;flex-wrap:wrap;justify-content:center;pointer-events:auto';
    document.body.appendChild(pad);
    items.forEach(function (item) {
      var code = item[1];
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = item[0];
      button.setAttribute('aria-label', item[2]);
      button.setAttribute('data-sz-kit-key', code);
      button.style.cssText = 'min-width:44px;min-height:44px;padding:8px 12px;font:inherit;font-weight:bold;' +
        'border:2px solid #facc15;border-radius:10px;background:#0f172a;color:#fff;touch-action:none;user-select:none';
      pad.appendChild(button);
      var pointers = Object.create(null), keyboardHeld = false;
      function releasePointer(e) {
        if (!pointers[e.pointerId]) return;
        delete pointers[e.pointerId];
        virtualKey(code, false);
      }
      function releaseAll() {
        for (var pointer in pointers) { delete pointers[pointer]; virtualKey(code, false); }
        if (keyboardHeld) { keyboardHeld = false; virtualKey(code, false); }
      }
      listen(world, button, 'pointerdown', function (e) {
        if (e.button !== 0 || pointers[e.pointerId] || (rules && !rules.running())) return;
        e.preventDefault();
        e.stopPropagation();
        pointers[e.pointerId] = true;
        if (button.setPointerCapture) button.setPointerCapture(e.pointerId);
        virtualKey(code, true);
      });
      listen(world, button, 'pointerup', releasePointer);
      listen(world, button, 'pointercancel', releasePointer);
      listen(world, button, 'lostpointercapture', releasePointer);
      listen(world, button, 'keydown', function (e) {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault(); e.stopPropagation();
        if (keyboardHeld || (rules && !rules.running())) return;
        keyboardHeld = true; virtualKey(code, true);
      });
      listen(world, button, 'keyup', function (e) {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault(); e.stopPropagation();
        if (keyboardHeld) { keyboardHeld = false; virtualKey(code, false); }
      });
      listen(world, button, 'blur', releaseAll);
      listen(world, window, 'blur', releaseAll);
      listen(world, document, 'visibilitychange', function () { if (document.hidden) releaseAll(); });
      (world._disposers || (world._disposers = [])).push(releaseAll);
    });
    (world._disposers || (world._disposers = [])).push(function () {
      if (pad.parentNode) pad.parentNode.removeChild(pad);
    });
  }

  // Facilitador: cria um canvas que preenche a janela inteira, já responsivo,
  // sem precisar de <canvas> no HTML. É o bloco "criar cena 3D em tela cheia".
  function createFullscreenScene(bg, kit) {
    if (kit !== undefined && kit !== 'crossing' && kit !== 'race' && kit !== 'stack' && kit !== 'platform') {
      throw new Error('SZGame3D: tipo de kit desconhecido.');
    }
    var color = (typeof bg === 'string' && bg) ? bg : '#0b1020';
    for (var wi = worlds.length - 1; wi >= 0; wi--) {
      if (worlds[wi] && worlds[wi]._ownsCanvas) {
        try { dispose(worlds[wi]); } catch (e) {}
      }
    }
    var canvas = document.createElement('canvas');
    // Convenção do studio: a tela tem id "tela" (achável por getElementById).
    canvas.id = 'tela';
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.zIndex = '0';
    if (document.body) {
      var previousStyles = {
        margin: document.body.style.margin,
        background: document.body.style.background,
        overflow: document.documentElement && document.documentElement.style
          ? document.documentElement.style.overflow : ''
      };
      document.body.style.margin = '0';
      // Mesma cor no fundo da janela (defesa contra flash branco antes do render).
      document.body.style.background = color;
      if (document.documentElement && document.documentElement.style) {
        document.documentElement.style.overflow = 'hidden';
      }
      // Primeiro filho do body: um HUD em HTML (que vier depois) fica POR CIMA.
      if (document.body.firstChild) document.body.insertBefore(canvas, document.body.firstChild);
      else document.body.appendChild(canvas);
    }
    try {
      var world;
      if (kit === 'crossing') world = setupCrossingCanvas(canvas);
      else if (kit === 'race') world = setupRaceCanvas(canvas);
      else if (kit === 'stack') world = setupStackCanvas(canvas);
      else if (kit === 'platform') world = setupPlatformCanvas(canvas);
      else world = _setupWorld(canvas, window.innerWidth || 800, window.innerHeight || 600);
      // Cor de fundo da CENA 3D (o que aparece atrás dos objetos), escolhida no bloco.
      if (world.scene && THREE.Color) world.scene.background = new THREE.Color(color);
      world._ownsCanvas = true;
      world._styleRestore = previousStyles;
      if (kit) kitControls(world, kit);
      return world;
    } catch (error) {
      // Scene creation owns the canvas and the temporary host styles even when
      // WebGL or a kit fails before returning a fully registered world.
      disposeWorldsUsingCanvas(canvas);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      if (previousStyles && document.body) {
        document.body.style.margin = previousStyles.margin;
        document.body.style.background = previousStyles.background;
        if (document.documentElement && document.documentElement.style) {
          document.documentElement.style.overflow = previousStyles.overflow;
        }
      }
      throw error;
    }
  }

  function beginSkyChange(world) {
    if (!world) return 0;
    world._skyPhotoRequest = (world._skyPhotoRequest || 0) + 1;
    return world._skyPhotoRequest;
  }

  function setBackground(world, color) {
    if (!world || !world.scene) return;
    beginSkyChange(world);
    // Se havia um céu (a CanvasTexture de degradê do setSky), descarta antes de
    // trocar pela cor sólida — senão a textura vaza na GPU até o dispose do mundo.
    var old = world.scene.background;
    if (old && old.isTexture && old.dispose) try { old.dispose(); } catch (e) {}
    // Um céu de foto também iluminava a cena: a cor sólida desliga o reflexo dele.
    if (old && world.scene.environment === old) world.scene.environment = null;
    world.scene.background = new THREE.Color(color);
  }

  function setCameraPosition(world, x, y, z) {
    if (!world || !world.camera) return;
    activateCameraMode(world, 'manual');
    attachCameraToScene(world);
    world.camera.position.set(x, y, z);
    world.camera.lookAt(0, 0, 0);
    // O aluno reposicionou a câmera: refaz o offset do "segue" na próxima vez.
    world._camFollow = null;
  }

  // A malha de uma primitiva: material próprio e a régua de colisão local, ligada à cena mas
  // ainda fora dela. addMesh a registra como objeto da criança; a camada de apresentação
  // (runtimePresentation.ts) a pendura no grupo de quem hospeda o jogo.
  function makeMesh(world, geo, color, dims) {
    var mat = new THREE.MeshStandardMaterial({ color: color || '#22d3ee' });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    var d = dims || { hw: 0.5, hh: 0.5, hd: 0.5 };
    mesh.userData = mesh.userData || {};
    mesh.userData.sz = { hw: d.hw, hh: d.hh, hd: d.hd, vx: 0, vy: 0, vz: 0,
      grounded: false, gravity: -0.002 };
    return attachWorld(mesh, world);
  }
  function addMesh(world, geo, color, dims) {
    if (!world || !world.scene) return null;
    // Acima do teto: descarta a geometria recém-criada e devolve null. Sem isto,
    // criar objetos a cada quadro encheria a GPU até a cena ficar preta.
    if (world._objects.length >= MAX_OBJECTS) {
      if (geo) disposeOwnedGeometry(geo, false);
      if (!world._objectLimitWarned) {
        world._objectLimitWarned = true;
        warn("a cena chegou a " + MAX_OBJECTS + " objetos e os novos não aparecem. Apague os que saíram da tela, ou crie os objetos uma vez só, fora do bloco 'a cada quadro'.");
      }
      return null;
    }
    var mesh = makeMesh(world, geo, color, dims);
    world.scene.add(mesh);
    world._objects.push(mesh);
    addPickable(world, mesh);
    /*__SZ_GAME_3D_MULTIPLAYER_CREATED__*/
    return mesh;
  }

  function registerPickable(world, object) {
    if (!world || !object) return object;
    addPickable(world, object);
    return object;
  }
  // As primitivas de geometria compartilhada (por cena, com contagem de usos): a chave do cache,
  // a receita e a régua de colisão local. Servem aos objetos da criança e à camada de apresentação.
  function primitiveMeasure(value, fallback, max, exact) {
    if (!exact) return positive(value, fallback, max);
    if (value === undefined) return fallback;
    return typeof value === 'number' && isFinite(value) && value > 0 ? value : NaN;
  }
  function primitiveSpec(kind, opts, exact) {
    opts = opts || {};
    var r, h;
    if (kind === 'sphere') {
      r = primitiveMeasure(opts.radius, 0.5, 1000, exact);
      if (!(r > 0)) return null;
      return { key: 'sphere|' + r, dims: { hw: r, hh: r, hd: r },
        make: function () { return new THREE.SphereGeometry(r, 32, 16); } };
    }
    if (kind === 'cylinder') {
      r = primitiveMeasure(opts.radius, 0.5, 1000, exact);
      h = primitiveMeasure(opts.height, 1, 1000, exact);
      if (!(r > 0) || !(h > 0)) return null;
      return { key: 'cylinder|' + r + '|' + h, dims: { hw: r, hh: h / 2, hd: r },
        make: function () { return new THREE.CylinderGeometry(r, r, h, 24); } };
    }
    if (kind === 'capsule') {
      // Cápsula em pé (eixo y): raio e ALTURA TOTAL, as duas pontas redondas incluídas.
      r = primitiveMeasure(opts.radius, 0.5, 1000, exact);
      h = primitiveMeasure(opts.height, 2, 2000, exact);
      if (!(r > 0) || !(h > 0) || (exact && h < 2 * r)) return null;
      h = Math.max(h, 2 * r);
      return { key: 'capsule|' + r + '|' + h, dims: { hw: r, hh: h / 2, hd: r },
        make: function () { return new THREE.CapsuleGeometry(r, h - 2 * r, 8, 24); } };
    }
    var s = primitiveMeasure(opts.size, 1, 1000, exact);
    if (!(s > 0)) return null;
    return { key: 'box|' + s + '|' + s + '|' + s, dims: { hw: s / 2, hh: s / 2, hd: s / 2 },
      make: function () { return new THREE.BoxGeometry(s, s, s); } };
  }
  function addPrimitive(world, kind, opts) {
    var spec = primitiveSpec(kind, opts);
    return addMesh(world, sharedGeometry(world, spec.key, spec.make), opts && opts.color, spec.dims);
  }
  function createBox(world, opts) { return addPrimitive(world, 'box', opts); }
  function createSphere(world, opts) { return addPrimitive(world, 'sphere', opts); }
  function createBlock(world, opts) {
    opts = opts || {};
    var w = positive(opts.width, 1, 1000);
    var h = positive(opts.height, 1, 1000);
    var d = positive(opts.depth, 1, 1000);
    return addMesh(world, sharedGeometry(world, 'box|' + w + '|' + h + '|' + d, function () {
      return new THREE.BoxGeometry(w, h, d);
    }), opts.color, { hw: w / 2, hh: h / 2, hd: d / 2 });
  }

  // ====================================================================
  // GENÉRICOS Fase 6: formas, materiais, texturas e montar modelo.
  // ====================================================================
  function createCylinder(world, opts) { return addPrimitive(world, 'cylinder', opts); }
  // Cápsula em pé: { radius, height } com height = altura total (o mesmo formato da cápsula dos
  // colliders do Multiplayer). A colisão LOCAL do objeto continua sendo a caixa dele.
  function createCapsule(world, opts) { return addPrimitive(world, 'capsule', opts); }
  function createCone(world, opts) {
    opts = opts || {};
    var r = positive(opts.radius, 0.5, 1000);
    var h = positive(opts.height, 1, 1000);
    return addMesh(world, sharedGeometry(world, 'cone|' + r + '|' + h, function () {
      return new THREE.ConeGeometry(r, h, 24);
    }), opts.color, { hw: r, hh: h / 2, hd: r });
  }
  function createPlane(world, opts) {
    opts = opts || {};
    var w = positive(opts.width, 10, 2000);
    var d = positive(opts.depth, 10, 2000);
    var mesh = addMesh(world, sharedGeometry(world, 'plane|' + w + '|' + d, function () {
      return new THREE.PlaneGeometry(w, d);
    }), opts.color, { hw: w / 2, hh: 0.05, hd: d / 2 });
    // PlaneGeometry nasce em pé (no XY); deita no chão para virar piso.
    if (mesh && mesh.rotation) mesh.rotation.x = -Math.PI / 2;
    if (mesh && mesh.material && THREE.DoubleSide) mesh.material.side = THREE.DoubleSide;
    return mesh;
  }
  function createTorus(world, opts) {
    opts = opts || {};
    var r = positive(opts.radius, 0.5, 1000);
    var t = positive(opts.tube, 0.2, 1000);
    return addMesh(world, sharedGeometry(world, 'torus|' + r + '|' + t, function () {
      return new THREE.TorusGeometry(r, t, 16, 32);
    }), opts.color, { hw: r + t, hh: r + t, hd: t });
  }
  function createModel(world) {
    if (!world || !world.scene) return null;
    if (!world._models) world._models = [];
    if (world._models.length >= MAX_OBJECTS) {
      warnOnce('model-limit', 'há modelos demais nesta cena; remova alguns antes de criar novos.');
      return null;
    }
    var g = new THREE.Group();
    world.scene.add(g);
    world._models.push(g);
    return attachWorld(g, world);
  }
  function addToModel(model, part) {
    if (!model || !model.add || !part) return;
    var modelWorld = worldOf(model);
    if (!belongsToWorld(modelWorld, part, 'model-world', 'Juntar peças em um modelo')) return;
    model.add(part);
  }
  function eachMaterial(obj, fn) {
    if (!obj || typeof fn !== 'function') return;
    function visit(node) {
      if (!node || !node.material) return;
      ownMaterialsOf(node);
      var materials = node.material.length ? node.material : [node.material];
      for (var i = 0; i < materials.length; i++) if (materials[i]) fn(materials[i]);
    }
    if (obj.traverse) obj.traverse(visit); else visit(obj);
  }
  function rememberModelAppearance(obj, key) {
    var state = obj && obj.userData && obj.userData.sz;
    if (!state || !state.modelFile) return;
    if (!state.modelAppearance) state.modelAppearance = {};
    state.modelAppearance[key] = true;
  }
  function applyRememberedModelAppearance(obj, target) {
    var state = obj && obj.userData && obj.userData.sz;
    var remembered = state && state.modelAppearance;
    var source = obj && obj.material && (obj.material.length ? obj.material[0] : obj.material);
    if (!remembered || !source) return;
    eachMaterial(target, function (material) {
      if (remembered.color && source.color && material.color) {
        if (material.color.copy) material.color.copy(source.color);
        else if (material.color.set) material.color.set(source.color);
      }
      if (remembered.material) {
        material.wireframe = source.wireframe;
        if ('metalness' in material && 'metalness' in source) material.metalness = source.metalness;
        if ('roughness' in material && 'roughness' in source) material.roughness = source.roughness;
        material.transparent = source.transparent;
        material.opacity = source.opacity;
        if (source.emissive && material.emissive) {
          if (material.emissive.copy) material.emissive.copy(source.emissive);
          else if (material.emissive.set) material.emissive.set(source.emissive);
        }
      }
      if (remembered.opacity) {
        material.transparent = source.transparent;
        material.opacity = source.opacity;
      }
      if (remembered.texture) material.map = source.map;
      material.needsUpdate = true;
    });
  }
  function setColor(obj, color) {
    eachMaterial(obj, function (material) {
      if (material.color && material.color.set) material.color.set(color);
    });
    rememberModelAppearance(obj, 'color');
  }
  function setOpacity(obj, a) {
    var v = clamp(a, 0, 1, 1);
    eachMaterial(obj, function (material) {
      material.transparent = v < 1;
      material.opacity = v;
      material.needsUpdate = true;
    });
    rememberModelAppearance(obj, 'opacity');
  }
  function setMaterial(obj, kind) {
    eachMaterial(obj, function (m) {
      m.wireframe = false;
      if ('metalness' in m) m.metalness = 0;
      if ('roughness' in m) m.roughness = 1;
      m.transparent = false;
      m.opacity = 1;
      if (m.emissive && m.emissive.set) m.emissive.set('#000000');
      if (kind === 'metal') {
        if ('metalness' in m) m.metalness = 1;
        if ('roughness' in m) m.roughness = 0.25;
      } else if (kind === 'glass') {
        m.transparent = true;
        m.opacity = 0.35;
        if ('roughness' in m) m.roughness = 0;
      } else if (kind === 'glow') {
        if (m.emissive && m.color && m.emissive.copy) m.emissive.copy(m.color);
      } else if (kind === 'wireframe') {
        m.wireframe = true;
      }
      m.needsUpdate = true;
    });
    rememberModelAppearance(obj, 'material');
  }
  // repeat = quantas vezes a imagem se repete em cada lado (chão de grama, parede de tijolo).
  function setTexture(obj, asset, repeat) {
    if (!obj || !THREE.TextureLoader) return;
    var url = ASSETS[asset] || asset;
    if (!url) {
      warnOnce('texture-empty', 'escolha uma imagem válida antes de aplicar a textura.');
      return;
    }
    var times = Math.round(clamp(repeat, 1, 64, 1));
    // A repetição mora NA textura: a mesma imagem com repetições diferentes são duas texturas.
    var texKey = url + '|' + times;
    if (!_texCache) _texCache = {};
    var tex = _texCache[texKey];
    if (!tex) {
      tex = new THREE.TextureLoader().load(url, undefined, undefined, function () {
        warnOnce('texture:' + url, 'não foi possível carregar a textura "' + asset + '".');
      });
      // Pixel art do Pinta nítida de perto: só o magFilter (upscale) vira
      // nearest; minFilter/mipmaps ficam default para não serrilhar de longe.
      if (THREE.NearestFilter) {
        tex.magFilter = THREE.NearestFilter;
        tex.needsUpdate = true;
      }
      // Foto/desenho é COR: sRGB (sem isso sai lavada), repetindo, anisotropia modesta.
      var texWorld = worldOf(obj);
      models.configureColorTexture(tex, { repeat: times, renderer: texWorld && texWorld.renderer });
      _texCache[texKey] = tex;
    }
    eachMaterial(obj, function (material) {
      material.map = tex;
      material.needsUpdate = true;
    });
    rememberModelAppearance(obj, 'texture');
  }

  // ---- Estampas procedurais: textura desenhada pelo próprio programa --------
  // Nasce de um canvas 2D de 64x64 pintado com fillRect, o mesmo caminho do céu
  // em degradê. Não depende de imagem nenhuma, o que deixa o jogo inteiro
  // asset-free. O cache é do PROCESSO e compartilhado: a textura NUNCA é
  // descartada por objeto (disposeGroup só descarta com disposeTextures ligado).
  var _patternCache = null;
  var _patternCount = 0;
  var MAX_PATTERNS = 32;
  function _fill(g, color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function _drawPattern(g, kind, a, b) {
    var S = 64;
    _fill(g, a, 0, 0, S, S);
    if (kind === 'tijolo') {
      // Duas fiadas, a de baixo deslocada meia largura: a junta nunca alinha.
      _fill(g, b, 0, 0, S, 3);
      _fill(g, b, 0, 32, S, 3);
      _fill(g, b, 30, 3, 3, 29);
      _fill(g, b, 0, 35, 3, 29);
      _fill(g, b, 61, 35, 3, 29);
      return;
    }
    if (kind === 'pedra') {
      _fill(g, b, 6, 8, 18, 14); _fill(g, b, 34, 6, 22, 12);
      _fill(g, b, 10, 34, 24, 16); _fill(g, b, 42, 38, 16, 18);
      return;
    }
    if (kind === 'terra') {
      _fill(g, b, 8, 10, 6, 6); _fill(g, b, 30, 22, 5, 5);
      _fill(g, b, 48, 12, 7, 7); _fill(g, b, 18, 44, 6, 6);
      _fill(g, b, 40, 50, 5, 5); _fill(g, b, 56, 36, 5, 5);
      return;
    }
    if (kind === 'grama') {
      _fill(g, b, 0, 0, S, 22);
      _fill(g, b, 4, 22, 4, 8); _fill(g, b, 18, 22, 4, 6);
      _fill(g, b, 34, 22, 4, 9); _fill(g, b, 52, 22, 4, 7);
      return;
    }
    if (kind === 'interrogacao') {
      // Moldura de bloco surpresa + o ponto de interrogação em blocos 3x3.
      _fill(g, b, 0, 0, S, 5); _fill(g, b, 0, 59, S, 5);
      _fill(g, b, 0, 0, 5, S); _fill(g, b, 59, 0, 5, S);
      _fill(g, b, 22, 16, 20, 8); _fill(g, b, 36, 24, 8, 8);
      _fill(g, b, 28, 32, 10, 8); _fill(g, b, 28, 46, 8, 8);
      return;
    }
    if (kind === 'cano') {
      _fill(g, b, 0, 0, 10, S);
      _fill(g, b, 52, 0, 12, S);
      return;
    }
    if (kind === 'nuvem') {
      _fill(g, b, 10, 26, 44, 18); _fill(g, b, 20, 16, 24, 12);
      _fill(g, b, 4, 34, 12, 10); _fill(g, b, 48, 34, 12, 10);
      return;
    }
    if (kind === 'agua') {
      _fill(g, b, 0, 6, S, 4); _fill(g, b, 8, 22, 48, 4);
      _fill(g, b, 0, 38, S, 4); _fill(g, b, 12, 54, 40, 4);
      return;
    }
    if (kind === 'lava') {
      _fill(g, b, 0, 0, S, 12); _fill(g, b, 6, 20, 22, 8);
      _fill(g, b, 38, 26, 20, 8); _fill(g, b, 14, 44, 34, 10);
      return;
    }
    if (kind === 'moeda') {
      _fill(g, b, 22, 6, 20, 52); _fill(g, b, 14, 14, 8, 36);
      _fill(g, b, 42, 14, 8, 36); _fill(g, a, 28, 18, 8, 28);
      return;
    }
    if (kind === 'xadrez') {
      _fill(g, b, 0, 0, 32, 32); _fill(g, b, 32, 32, 32, 32);
      return;
    }
    if (kind === 'listras') {
      _fill(g, b, 0, 0, S, 16); _fill(g, b, 0, 32, S, 16);
      return;
    }
    // Desconhecida: bolinhas, para a criança ver que a estampa existe.
    _fill(g, b, 12, 12, 12, 12); _fill(g, b, 40, 40, 12, 12);
  }
  function paintPattern(obj, kind, colorA, colorB) {
    var tex = patternTexture(obj, kind, colorA, colorB);
    if (!tex) return;
    eachMaterial(obj, function (material) {
      material.map = tex;
      material.needsUpdate = true;
    });
  }
  // A textura da estampa para o tamanho do objeto (cacheada por estampa, cores e repetição).
  function patternTexture(obj, kind, colorA, colorB) {
    if (!obj || typeof document === 'undefined' || !THREE.CanvasTexture) return null;
    var name = String(kind || 'xadrez');
    var a = colorA || '#c8c8c8';
    var b = colorB || '#585858';
    var s = obj.userData && obj.userData.sz ? obj.userData.sz : null;
    // Quantas vezes a estampa se repete: uma cópia por unidade do mundo, senão
    // um chão de 40 de comprimento receberia UM tijolo esticado.
    var rx = s ? Math.max(1, Math.round(halfX(obj, s) * 2)) : 1;
    var ry = s ? Math.max(1, Math.round(halfY(obj, s) * 2)) : 1;
    if (rx > 32) rx = 32;
    if (ry > 32) ry = 32;
    var key = name + '|' + a + '|' + b + '|' + rx + '|' + ry;
    if (!_patternCache) _patternCache = {};
    var tex = _patternCache[key];
    if (!tex) {
      if (_patternCount >= MAX_PATTERNS) {
        warnOnce('estampas-demais', 'há estampas demais nesta cena; use menos combinações de cor.');
        return null;
      }
      var cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      var g = cv.getContext('2d');
      if (!g) return null;
      _drawPattern(g, name, a, b);
      tex = new THREE.CanvasTexture(cv);
      if (THREE.NearestFilter) tex.magFilter = THREE.NearestFilter;
      if (THREE.RepeatWrapping) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      if (tex.repeat && tex.repeat.set) tex.repeat.set(rx, ry);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      _patternCache[key] = tex;
      _patternCount = _patternCount + 1;
    }
    return tex;
  }
  // Tira o objeto do passe de sombra (continua recebendo sombra dos outros).
  function noShadow(obj) {
    if (!obj) return;
    if (obj.traverse) obj.traverse(function (child) { child.castShadow = false; });
    else obj.castShadow = false;
  }
  // Gaveta por objeto: direção do inimigo, tempo de espera, quantas vidas tem.
  // Espelho do "guardar valor na entidade" do Jogo 3D Avançado.
  function setObjectValue(obj, key, value) {
    var s = szData(obj);
    if (!s) return;
    if (!s.vals) s.vals = {};
    s.vals[String(key)] = value;
  }
  function objectValue(obj, key) {
    var s = obj && obj.userData && obj.userData.sz ? obj.userData.sz : null;
    if (!s || !s.vals) return 0;
    var v = s.vals[String(key)];
    return v === undefined ? 0 : v;
  }
  function setVisible(obj, mode) {
    if (obj) obj.visible = mode !== 'hide';
  }

  function setPosition(obj, x, y, z) {
    var world = worldOf(obj);
    if (world && world._sceneArrivals) world._sceneArrivals.delete(obj);
    if (world && world._sceneHandle) szData(obj).grounded = false;
    if (obj && obj.position) obj.position.set(finite(x, 0), finite(y, 0), finite(z, 0));
  }
  // Giro em GRAUS (a criança pensa em 90, 180…).
  function setRotation(obj, x, y, z) {
    if (obj && obj.rotation) obj.rotation.set(deg(finite(x, 0)), deg(finite(y, 0)), deg(finite(z, 0)));
  }
  function setScale(obj, factor) {
    if (!obj || !obj.scale) return;
    var f = positive(factor, 1, 1000);
    obj.scale.set(f, f, f);
  }
  function allFinite(values) {
    for (var i = 0; i < values.length; i++) {
      if (typeof values[i] !== 'number' || !isFinite(values[i])) return false;
    }
    return true;
  }
  // Giro exato por quaternion [x, y, z, w], a convenção do Three: mão direita, y para cima, w por
  // último (o mesmo formato do kernel do Multiplayer). Um quaternion que já é unitário (até 1e-6)
  // entra como veio; os outros são normalizados. Valores não finitos ou um quaternion nulo são
  // RECUSADOS (devolve false e o objeto não muda). O giro em graus da criança continua sendo
  // setRotation; getRot lê os graus de um giro feito por aqui.
  function setQuaternion(obj, x, y, z, w) {
    if (!obj || !obj.quaternion) return false;
    if (!allFinite([x, y, z, w])) {
      warnOnce('quaternion-finite', 'o giro por quaternion precisa de quatro números.');
      return false;
    }
    // Scale first: squaring a finite large component must not overflow into a zero quaternion.
    var span = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w));
    if (span === 0) {
      warnOnce('quaternion-zero', 'um quaternion de tamanho zero não é um giro.');
      return false;
    }
    var sx = x / span, sy = y / span, sz = z / span, sw = w / span;
    var scaledLength = Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
    var length = span * scaledLength;
    if (!(length > 1e-9)) {
      warnOnce('quaternion-zero', 'um quaternion de tamanho zero não é um giro.');
      return false;
    }
    if (Math.abs(length - 1) <= 1e-6) obj.quaternion.set(x, y, z, w);
    else obj.quaternion.set(sx / scaledLength, sy / scaledLength, sz / scaledLength, sw / scaledLength);
    return true;
  }
  function getQuaternion(obj) {
    if (!obj || !obj.quaternion) return null;
    var q = obj.quaternion;
    return [q.x, q.y, q.z, q.w];
  }
  // Escala por eixo, em vezes o tamanho original (a uniforme continua sendo setScale). Só
  // positiva: escala negativa espelha o objeto e inverte o sentido dos giros (a "rotação
  // espelhada"), então é RECUSADA, como valores não finitos (devolve false e nada muda).
  function setScaleXYZ(obj, x, y, z) {
    if (!obj || !obj.scale) return false;
    if (!allFinite([x, y, z]) || !(x > 0 && y > 0 && z > 0)) {
      warnOnce('scale-axes', 'a escala por eixo precisa de três números positivos.');
      return false;
    }
    obj.scale.set(x, y, z);
    return true;
  }

  function setVelocity(obj, x, y, z) {
    if (!obj) return;
    var s = szData(obj);
    s.vx = perSecond(finite(x, 0)); s.vy = perSecond(finite(y, 0)); s.vz = perSecond(finite(z, 0));
  }

  // AABB estável entre dois objetos, compartilhada pelas duas camadas de física.
  function collides(a, b) {
    if (!a || !b || !a.position || !b.position) return false;
    if (!shareWorld(a, b, 'collision-world', 'Verificar uma colisão')) return false;
    var sa = szData(a), sb = szData(b);
    var axh = halfX(a, sa), ayh = halfY(a, sa), azh = halfZ(a, sa);
    var bxh = halfX(b, sb), byh = halfY(b, sb), bzh = halfZ(b, sb);
    var xC = (a.position.x + axh) >= (b.position.x - bxh) && (a.position.x - axh) <= (b.position.x + bxh);
    var yC = (a.position.y - ayh) <= (b.position.y + byh) && (a.position.y + ayh) >= (b.position.y - byh);
    var zC = (a.position.z + azh) >= (b.position.z - bzh) && (a.position.z - azh) <= (b.position.z + bzh);
    return xC && yC && zC;
  }

  // Anda pela velocidade e pousa de forma estável sobre o chão.
  function applyGravity(obj, ground) {
    if (!obj || !obj.position) return;
    if (ground && !shareWorld(obj, ground, 'gravity-world', 'Aplicar gravidade com um chão')) return;
    var world = worldOf(obj);
    if (world && world._sceneHandle) {
      stepBody(obj, world);
      if (ground && ground !== world._sceneHandle.raiz) resolveAABB(obj, ground);
      return;
    }
    var s = szData(obj);
    var scale = frameScale(obj);
    var previousY = obj.position.y;
    s.vy += s.gravity * scale;
    obj.position.x += s.vx * scale;
    obj.position.y += s.vy * scale;
    obj.position.z += s.vz * scale;
    s.grounded = false;
    if (ground && collides(obj, ground) && s.vy <= 0) {
      var gs = szData(ground);
      var top = ground.position.y + halfY(ground, gs);
      var bottomBefore = previousY - halfY(obj, s);
      if (bottomBefore >= top - Math.max(0.1, Math.abs(s.vy * scale))) {
        // Veio de cima: pousa apoiado no topo do chão.
        obj.position.y = top + halfY(obj, s);
        s.grounded = true;
        s.vy = 0;
      } else {
        // Penetrou de lado (parede) ou por baixo: separa pelo menor eixo. Só
        // conta como "chão" (e libera o pulo) quando a separação deixou o objeto
        // APOIADO no topo. Encostar na lateral não pode virar pulo de parede.
        resolveAABB(obj, ground);
        if (obj.position.y - halfY(obj, s) >= top - 0.001) {
          s.grounded = true;
          s.vy = 0;
        }
      }
    }
  }

  // Pulo: só impulsiona se estiver no chão (evita "voar" segurando a tecla).
  function jump(obj, force) {
    if (!obj) return;
    var s = szData(obj);
    var f = perSecond(finite(force, 5));
    if (s.grounded) { s.vy = f; s.grounded = false; }
  }

  // Movimento no plano X/Z por WASD ou setas (zera e reaplica a cada quadro).
  function controlWithKeys(obj, speed) {
    if (!obj) return;
    var s = szData(obj);
    var sp = perSecond(finite(speed, 3));
    s.vx = 0; s.vz = 0;
    if (keys.KeyA || keys.ArrowLeft) s.vx = -sp;
    else if (keys.KeyD || keys.ArrowRight) s.vx = sp;
    if (keys.KeyW || keys.ArrowUp) s.vz = -sp;
    else if (keys.KeyS || keys.ArrowDown) s.vz = sp;
    // Na vista que o jogador gira (frameScene), "para cima" é para longe da câmera.
    var world = worldOf(obj), view = world && world._cameraMode === 'framed' && world._framedView;
    if (view && view.az && (s.vx || s.vz)) {
      var ca = Math.cos(view.az), sa = Math.sin(view.az), ix = s.vx, iz = s.vz;
      s.vx = ix * ca + iz * sa;
      s.vz = iz * ca - ix * sa;
    }
  }

  // Percurso iniciante: uma ação de movimento, sem listas nem leitura de propriedades.
  function walkArea(obj, minX, maxX, minZ, maxZ) {
    if (!obj || !obj.position) return;
    var a = finite(minX, -10), b = finite(maxX, 10), c = finite(minZ, -5), d = finite(maxZ, 5);
    var areas = szData(obj).walkAreas || (szData(obj).walkAreas = []);
    if (areas.length >= 128) return;
    areas.push({ minX: Math.min(a, b), maxX: Math.max(a, b), minZ: Math.min(c, d), maxZ: Math.max(c, d) });
  }
  function walkAnimations(obj, idle, walking) {
    if (!obj || !obj.position) return;
    szData(obj).walkClips = { idle: String(idle || ''), walking: String(walking || '') };
    if (idle) playAnimation(obj, idle, 'repetir');
  }
  function walkAllowed(areas, x, z) {
    if (!areas || !areas.length) return true;
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i];
      if (x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ) return true;
    }
    return false;
  }
  // As caixas dos objetos marcados como sólidos (menos quem anda), medidas uma vez por passo.
  // Uma caixa por PEDAÇO do modelo (a pedra da Ilha é um bloco, a cópia menor e duas colunas: uma
  // caixa só cobriria a trilha e a chave escondida atrás), sem as peças de efeito (szSemCaixa:
  // as folhas do coqueiro, as pedrinhas do pé).
  var _solidBox = null;
  function solidParts(o, out) {
    if (o.userData && o.userData.szSemCaixa) return;
    var g = isModelReserve(o) ? null : o.geometry;
    if (g) {
      if (g.boundingBox === null) g.computeBoundingBox();
      o.updateWorldMatrix(true, false);
      var b = _solidBox.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      if (!(b.isEmpty && b.isEmpty())) out.push([b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]);
    }
    for (var i = 0; i < o.children.length; i++) solidParts(o.children[i], out);
  }
  function solidBoxes(obj) {
    var world = worldOf(obj), solids = world && world._solids, out = [];
    if (!solids || !solids.length) return out;
    if (!_solidBox) _solidBox = new THREE.Box3();
    for (var i = 0; i < solids.length; i++) {
      var o = solids[i];
      if (o && o !== obj && o.visible !== false) solidParts(o, out);
    }
    return out;
  }
  // Quem anda ocupa a caixa dele; um sólido só barra se subir acima dos pés (o chão não barra).
  // Um modelo 3D (personagem) usa a pegada do corpo, 60% da caixa: a caixa inclui os braços e a
  // folga do Blender, e com ela inteira a criança batia na pedra antes de encostar.
  function solidAt(boxes, obj, s, x, z) {
    var foot = s.modelRoot ? 0.6 : 1;
    var hx = halfX(obj, s) * foot, hy = halfY(obj, s), hz = halfZ(obj, s) * foot, y = obj.position.y;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (x + hx > b[0] && x - hx < b[1] && z + hz > b[4] && z - hz < b[5] &&
        b[3] > y - hy + 0.05 && b[2] < y + hy) return true;
    }
    return false;
  }
  function topDown(obj, speed) {
    if (!obj || !obj.position) return;
    var framedWorld = worldOf(obj);
    if (framedWorld && framedWorld._framedView) framedWorld._framedView.focus = obj;
    controlWithKeys(obj, clamp(speed, 0, 100, 3));
    var s = szData(obj), scale = frameScale(obj), startX = obj.position.x, startZ = obj.position.z;
    if (framedWorld && framedWorld._sceneHandle) {
      stepBodyOnWorld(obj, framedWorld, s.walkAreas, true);
      finishTopDown(obj, s, startX, startZ);
      return;
    }
    var dx = s.vx * scale, dz = s.vz * scale;
    // "Marcar … como sólido": quem anda com as setas não atravessa, e desliza junto da parede.
    // Quem já começou dentro de um sólido pode sair dele.
    var boxes = dx || dz ? solidBoxes(obj) : [];
    var free = !boxes.length || !solidAt(boxes, obj, s, startX, startZ);
    // Verifica o caminho também, para não saltar por cima de um intervalo sem chão.
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.05));
    for (var i = 0; i < steps; i++) {
      var px = obj.position.x, pz = obj.position.z, x = px + dx / steps, z = pz + dz / steps;
      if (!walkAllowed(s.walkAreas, x, z)) break;
      if (free && solidAt(boxes, obj, s, x, z)) {
        if (x !== px && !solidAt(boxes, obj, s, x, pz) && walkAllowed(s.walkAreas, x, pz)) z = pz;
        else if (z !== pz && !solidAt(boxes, obj, s, px, z) && walkAllowed(s.walkAreas, px, z)) x = px;
        else break;
      }
      obj.position.x = x; obj.position.z = z;
    }
    finishTopDown(obj, s, startX, startZ);
  }
  function finishTopDown(obj, s, startX, startZ) {
    var moving = obj.position.x !== startX || obj.position.z !== startZ;
    if (moving) faceVelocity(obj);
    else { s.vx = 0; s.vz = 0; }
    if (s.walkClips) {
      var clip = moving ? s.walkClips.walking : s.walkClips.idle;
      if (clip) playAnimation(obj, clip, 'repetir');
    }
  }
  function onTouch(a, b, fn) {
    if (!a || !b || a === b || typeof fn !== 'function') return;
    if (worldOf(a) !== worldOf(b)) return;
    rules.onTouchGroup(a, [b], fn);
  }
  // Enquadramento de uma área conhecida, independente do tamanho do painel da prévia. O jogador
  // ajusta a vista: rodinha do mouse (ou dois dedos) aproxima e afasta, arrastar gira em volta,
  // duplo clique volta ao começo. De perto, a câmera acompanha quem anda pelo topDown, e as
  // setas andam em relação à câmera (controlWithKeys).
  var FRAMED_START = 0.75, FRAMED_ZOOM_MIN = 0.35, FRAMED_ZOOM_MAX = 1.6, FRAMED_FOLLOW = 0.35;
  var FRAMED_EL_START = Math.PI / 6, FRAMED_EL_MIN = 0.2, FRAMED_EL_MAX = 1.25;
  function frameScene(world, width, height, depth) {
    if (!world || !world.camera) return;
    var w = clamp(width, 1, 500, 24), h = clamp(height, 1, 500, 8), d = clamp(depth, 1, 500, 16);
    usePerspectiveCamera(world, true);
    activateCameraMode(world, 'framed');
    attachCameraToScene(world);
    var view = world._framedView ||
      (world._framedView = { az: 0, el: FRAMED_EL_START, zoom: 1, fit: 10, h: h, focus: null });
    view.h = h;
    world._resizeCamera = function (cam, nw, nh) {
      cam.aspect = nw / nh;
      var tan = Math.tan(cam.fov * Math.PI / 360), up = Math.sqrt(3) / 2;
      var projectedHeight = h / 2 * up + d / 4;
      var projectedDepth = h / 4 + d / 2 * up;
      // Começa perto (80% da área) e não se afasta só porque o painel é estreito: a proporção
      // conta no máximo como 1,2. Para ver tudo, o jogador afasta com a rodinha.
      view.fit = FRAMED_START * Math.max(w / 2 / (tan * Math.max(cam.aspect, 1.2)), projectedHeight / tan) +
        projectedDepth;
      cam.far = Math.max(1000, view.fit * FRAMED_ZOOM_MAX + projectedDepth + 10);
      placeFramedCamera(world);
      cam.updateProjectionMatrix();
    };
    wireFramedControls(world);
    world._resize();
  }
  function placeFramedCamera(world) {
    var v = world._framedView, cam = world.camera;
    if (!v || !cam || !cam.position || world._cameraMode !== 'framed') return;
    // A vista acompanha de leve quem anda (um terço do caminho), como nos jogos: a área fica
    // centrada e ninguém some na beira. Mais perto, acompanha até o fim; mais longe, solta.
    var t = v.zoom <= 1
      ? FRAMED_FOLLOW + (1 - FRAMED_FOLLOW) * (1 - v.zoom) / (1 - FRAMED_ZOOM_MIN)
      : FRAMED_FOLLOW * (FRAMED_ZOOM_MAX - v.zoom) / (FRAMED_ZOOM_MAX - 1);
    t = Math.max(0, Math.min(1, t));
    var f = v.focus && v.focus.position && worldOf(v.focus) === world ? v.focus.position : null;
    // Mira baixa (um quarto da altura): o chão onde se joga fica no meio da tela.
    var tx = f ? f.x * t : 0, tz = f ? f.z * t : 0, ty = v.h / 4;
    var dist = v.fit * v.zoom, ce = Math.cos(v.el);
    cam.position.set(tx + dist * ce * Math.sin(v.az), ty + dist * Math.sin(v.el), tz + dist * ce * Math.cos(v.az));
    if (cam.lookAt) cam.lookAt(tx, ty, tz);
  }
  function wireFramedControls(world) {
    var canvas = world._canvas;
    if (world._framedWired || !canvas || !canvas.addEventListener) return;
    world._framedWired = true;
    // Sem isto o navegador usa os dois dedos para dar zoom na página, não no jogo.
    if (canvas.style) canvas.style.touchAction = 'none';
    var pointers = {}, drag = null, pinch = null;
    function active() { return world._cameraMode === 'framed' && world._framedView; }
    function count() { var n = 0; for (var k in pointers) n++; return n; }
    function spread() {
      var p = [];
      for (var k in pointers) p.push(pointers[k]);
      return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }
    function setZoom(z) {
      world._framedView.zoom = Math.max(FRAMED_ZOOM_MIN, Math.min(FRAMED_ZOOM_MAX, z));
      placeFramedCamera(world);
    }
    listen(world, canvas, 'wheel', function (e) {
      if (!active()) return;
      // A página de fora não rola enquanto a criança dá zoom no jogo.
      if (e.preventDefault) e.preventDefault();
      setZoom(world._framedView.zoom * Math.pow(1.0015, finite(e.deltaY, 0)));
    }, { passive: false });
    listen(world, canvas, 'pointerdown', function (e) {
      if (!active()) return;
      pointers[e.pointerId] = { x: e.clientX || 0, y: e.clientY || 0 };
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      var n = count();
      if (n === 1) drag = { x: e.clientX || 0, y: e.clientY || 0, moved: false };
      else if (n === 2) { drag = null; pinch = { spread: spread(), zoom: world._framedView.zoom }; }
    });
    listen(world, canvas, 'pointermove', function (e) {
      if (_hostPaused || !active() || !pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX || 0, y: e.clientY || 0 };
      var v = world._framedView;
      if (pinch && count() >= 2) {
        var now = spread();
        if (pinch.spread > 0 && now > 0) setZoom(pinch.zoom * pinch.spread / now);
        return;
      }
      if (!drag) return;
      var dx = (e.clientX || 0) - drag.x, dy = (e.clientY || 0) - drag.y;
      // Um toque parado continua sendo clique; só gira depois de arrastar um pouco.
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true;
      drag.x = e.clientX || 0; drag.y = e.clientY || 0;
      v.az -= dx * 0.008;
      v.el = Math.max(FRAMED_EL_MIN, Math.min(FRAMED_EL_MAX, v.el + dy * 0.006));
      placeFramedCamera(world);
    });
    function release(e) {
      delete pointers[e.pointerId];
      if (count() < 2) pinch = null;
      if (count() === 0) drag = null;
    }
    listen(world, canvas, 'pointerup', release);
    listen(world, canvas, 'pointercancel', release);
    function reset() {
      if (!active()) return;
      var v = world._framedView;
      v.az = 0; v.el = FRAMED_EL_START; v.zoom = 1;
      placeFramedCamera(world);
    }
    listen(world, canvas, 'dblclick', reset);
    framedButtons(world, canvas, setZoom, reset);
  }
  // Os botões da vista no canto do jogo: o mesmo que a rodinha (ou dois dedos), o arrastar e o
  // duplo clique, para quem não sabe que eles existem. Não pegam o foco (as teclas continuam
  // indo para o jogo) e somem quando a câmera troca de modo.
  function framedButtons(world, canvas, setZoom, reset) {
    if (typeof document === 'undefined' || !document.createElement || !document.body) return;
    var fixed = !canvas.parentNode || (canvas.style && canvas.style.position === 'fixed');
    var bar = document.createElement('div');
    bar.setAttribute('data-sz-vista', '');
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Vista da cena');
    bar.style.cssText = (fixed ? 'position:fixed;' : 'position:absolute;') +
      'right:12px;bottom:56px;z-index:31;display:flex;flex-direction:column;gap:6px';
    function spin(d) {
      return function () {
        if (world._cameraMode !== 'framed' || !world._framedView) return;
        world._framedView.az += d;
        placeFramedCamera(world);
      };
    }
    var acts = [
      ['+', 'Aproximar', function () { if (world._framedView) setZoom(world._framedView.zoom / 1.25); }],
      ['\u2212', 'Afastar', function () { if (world._framedView) setZoom(world._framedView.zoom * 1.25); }],
      ['\u21BA', 'Girar a cena para um lado', spin(0.4)],
      ['\u21BB', 'Girar a cena para o outro lado', spin(-0.4)],
      ['\u2302', 'Voltar \u00e0 vista do come\u00e7o', reset]
    ];
    for (var i = 0; i < acts.length; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.tabIndex = -1;
      btn.textContent = acts[i][0];
      btn.title = acts[i][1];
      btn.setAttribute('aria-label', acts[i][1]);
      btn.style.cssText = 'width:40px;height:40px;padding:0;border-radius:50%;cursor:pointer;' +
        'font:bold 22px/1 var(--sz-game-ui-font,sans-serif);color:#fff;touch-action:manipulation;' +
        'background:rgba(15,23,42,0.6);border:2px solid rgba(255,255,255,0.75)';
      listen(world, btn, 'mousedown', function (e) { if (e.preventDefault) e.preventDefault(); });
      listen(world, btn, 'click', acts[i][2]);
      bar.appendChild(btn);
    }
    (fixed ? document.body : canvas.parentNode).appendChild(bar);
    world._vistaBar = bar;
    if (!world._disposers) world._disposers = [];
    world._disposers.push(function () {
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      world._vistaBar = null;
    });
  }

  // Câmera "segue de longe": guarda o enquadramento (offset) da hora em que ligou —
  // ou o da "distância da câmera", se a criança escolheu — e o _updateCameras
  // recompõe a posição a cada quadro.
  function followCamera(world, obj) {
    if (!world || !world.camera || !obj || !obj.position) return;
    if (!belongsToWorld(world, obj, 'camera-follow-world', 'Fazer a câmera seguir um objeto')) return;
    var changed = world._cameraMode !== 'follow' || world._camFollowTarget !== obj;
    usePerspectiveCamera(world);
    activateCameraMode(world, 'follow');
    attachCameraToScene(world);
    world._camFollowTarget = obj;
    if (changed || !world._camFollow) {
      var cd = world._camDistance;
      world._camFollow = cd
        ? { dx: 0, dy: cd.height, dz: cd.dist }
        : {
          dx: world.camera.position.x - obj.position.x,
          dy: world.camera.position.y - obj.position.y,
          dz: world.camera.position.z - obj.position.z
        };
    }
    updateFollow(world);
  }
  function updateFollow(world) {
    var obj = world._camFollowTarget;
    var f = world._camFollow;
    if (!obj || !obj.position || !f || !world.camera || !world.camera.position) return;
    world.camera.position.set(obj.position.x + f.dx, obj.position.y + f.dy, obj.position.z + f.dz);
    if (world.camera.lookAt) world.camera.lookAt(obj.position.x, obj.position.y, obj.position.z);
  }

  function createGroup() { return []; }

  // Remove um objeto da cena, do registro de GPU e descarta geometria/material.
  function removeObject(world, mesh) {
    if (!world || !mesh) return;
    if (!markObjectTreeOnce(mesh, '_szRemoved')) return;
    /*__SZ_GAME_3D_MULTIPLAYER_REMOVED__*/
    var actualWorld = worldOf(mesh) || world;
    if (actualWorld !== world) {
      warnOnce('remove-world', 'O objeto foi removido da cena em que ele foi criado.');
    }
    keepActiveCamera(actualWorld, mesh);
    // Tira do pai (a cena, ou o modelo onde foi montado).
    if (mesh.parent && mesh.parent.remove) mesh.parent.remove(mesh);
    else if (actualWorld.scene && actualWorld.scene.remove) actualWorld.scene.remove(mesh);
    unregisterObjectTree(actualWorld, mesh);
    releaseModelObjects(actualWorld, mesh);
    releaseTrackedLights(actualWorld, mesh);
    var groups = actualWorld._groups || [];
    for (var gi = 0; gi < groups.length; gi++) removeFromArray(groups[gi], mesh);
    if (mesh.userData && mesh.userData.szCopy) {
      releaseSharedGeometries(mesh);
      disposeOwnedMaterials(mesh);
      // Cancela também o GLB ainda na fila: a cópia removida não ganha filhos depois.
      mesh._szResourcesDisposed = true;
    }
    else disposeGroup(mesh, false);
  }

  // ====================================================================
  // ⏱️ Tempo: "A cada N segundos" (genérico, raiz própria em 🔁).
  // Irmão do "A cada quadro 3D": everySecondsLoop registra na cena ATUAL um laço
  // que roda o corpo a cada N segundos. Bloco SEM cena (como no 2D) — a maioria
  // dos jogos tem uma cena só. Contadores por chave; renovam a cada iframe.
  // ====================================================================
  var _secondTimers = Object.create(null);
  function _clockNow() {
    if (typeof performance !== 'undefined' && performance && performance.now) return performance.now();
    return Date.now();
  }
  function everySeconds(key, secs) {
    var period = Math.max(0.001, finite(secs, 1)) * 1000;
    var t = _clockNow();
    var last = _secondTimers[key];
    if (last === undefined) { _secondTimers[key] = t; return false; }
    if (t - last >= period) { _secondTimers[key] = t; return true; }
    return false;
  }
  // A cena ATUAL (a última criada) — o laço "A cada N segundos" é SEM
  // cena (iguais ao 2D) e se penduram no laço de animação dela.
  function _currentWorld() {
    for (var i = worlds.length - 1; i >= 0; i--) {
      if (worlds[i] && worlds[i].renderer) return worlds[i];
    }
    return null;
  }
  var _everyLoopN = 0;
  function everySecondsLoop(secs, fn) {
    if (typeof fn !== 'function') return;
    var world = _currentWorld();
    if (!world) { warnOnce('every-seconds-scene', 'Crie a cena 3D antes de usar "A cada N segundos".'); return; }
    var key = 'es' + (_everyLoopN++);
    animate(world, function () { if (everySeconds(key, secs)) fn(); });
  }

  // ====================================================================
  // 📦 Grupos: mexer com uma LISTA de objetos (o vocabulário de "muitos").
  // A criança MONTA a lógica; o kit só facilita a mecânica difícil (spawn).
  // ====================================================================
  // Kit Desvie: solta UM inimigo (cubo vermelho) vindo de longe (z=-20).
  function spawnEnemy(world, group, speed) {
    if (!world || !Array.isArray(group)) {
      warnOnce('enemy-group-kind', 'Escolha um grupo de objetos no bloco que solta inimigos.');
      return null;
    }
    var groupWorld = worldOf(group);
    if (groupWorld && groupWorld !== world) {
      warnOnce('enemy-group-world', 'O grupo de inimigos só pode ser usado na cena em que começou.');
      return null;
    }
    if (!groupWorld) adoptGroup(group, world);
    var enemy = createBlock(world, { width: 1, height: 1, depth: 1, color: '#ff4444' });
    if (enemy) {
      enemy.position.set((Math.random() - 0.5) * 10, 0, -20);
      szData(enemy).vz = perSecond(finite(speed, 6));
      group.push(enemy);
    }
    return enemy;
  }
  // Move cada objeto do grupo pela velocidade + gravidade (quica no chão).
  function updateGroup(group, ground) {
    if (!Array.isArray(group)) return;
    for (var i = 0; i < group.length; i++) {
      if (group[i]) applyGravity(group[i], ground);
    }
  }
  // Move cada objeto do grupo só pela velocidade (sem gravidade).
  function updateGroupNoGravity(group) {
    if (!Array.isArray(group)) return;
    for (var i = 0; i < group.length; i++) {
      var o = group[i];
      if (!o || !o.position) continue;
      var s = szData(o);
      var scale = frameScale(o);
      o.position.x += (s.vx || 0) * scale;
      o.position.y += (s.vy || 0) * scale;
      o.position.z += (s.vz || 0) * scale;
    }
  }
  // Roda fn(item) p/ cada objeto do grupo (do fim p/ o começo: pode remover).
  // Um item que dá erro não para os outros, mas o erro APARECE no console (como o do "A cada
  // quadro"); no máximo um aviso por segundo, porque o "para cada" costuma rodar todo quadro.
  var _groupErrorAt = -Infinity;
  function forEachInGroup(group, fn) {
    if (!Array.isArray(group) || typeof fn !== 'function') return;
    for (var i = group.length - 1; i >= 0; i--) {
      if (!group[i]) continue;
      try { fn(group[i]); } catch (e) {
        var now = _clockNow();
        if (now - _groupErrorAt >= 1000) {
          _groupErrorAt = now;
          console.error('SZGame3D: erro no "para cada objeto do grupo":', e);
        }
      }
    }
  }
  // Quantos objetos há no grupo agora.
  function countGroup(group) {
    return Array.isArray(group) ? group.length : 0;
  }
  // Tira um objeto do grupo E o remove da cena.
  function removeFromGroup(group, obj) {
    if (!Array.isArray(group) || !obj) return;
    if (!removeFromArray(group, obj)) return;
    removeObject(worldOf(group) || worldOf(obj), obj);
  }
  // Esvazia o grupo, removendo todos os objetos da cena.
  function clearGroup(group) {
    if (!Array.isArray(group)) return;
    var world = worldOf(group);
    for (var i = group.length - 1; i >= 0; i--) {
      if (group[i]) removeObject(world || worldOf(group[i]), group[i]);
    }
    group.length = 0;
  }
  // "Saiu da tela" = fora do tronco de visão da câmera (frustum). Lazy contra
  // o fake de THREE dos testes (igual ao _ensureRay do raycast).
  var _frustum = null;
  var _frustumMat = null;
  var _frustumVec = null;
  function _ensureFrustum() {
    if (_frustum) return true;
    if (!THREE.Frustum || !THREE.Matrix4 || !THREE.Vector3) return false;
    _frustum = new THREE.Frustum();
    _frustumMat = new THREE.Matrix4();
    _frustumVec = new THREE.Vector3();
    return true;
  }
  // Tira do grupo quem saiu da tela e roda fn(item) em cada um que saiu.
  function pruneOffscreen(world, group, fn) {
    if (!world || !world.camera || !Array.isArray(group)) return;
    if (!_ensureFrustum()) return;
    _syncMatrices(world);
    _frustumMat.multiplyMatrices(world.camera.projectionMatrix, world.camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_frustumMat);
    for (var i = group.length - 1; i >= 0; i--) {
      var e = group[i];
      if (!e) { group.splice(i, 1); continue; }
      if (!e.getWorldPosition) continue;
      e.getWorldPosition(_frustumVec);
      if (!_frustum.containsPoint(_frustumVec)) {
        group.splice(i, 1);
        removeObject(world, e);
        if (typeof fn === 'function') { try { fn(e); } catch (err) {} }
      }
    }
  }

  // ====================================================================
  // GENÉRICOS Fase 7: luz & céu (atmosfera). Criar UMA vez, fora do animate.
  // ====================================================================
  // Remover uma luz (ou um objeto com uma luz dentro) devolve a vaga do teto de luzes;
  // sem isto, apagar e acender de novo estourava o limite com a cena quase vazia.
  function releaseTrackedLights(world, root) {
    if (!world || !world._lights || !world._lights.length) return;
    var nodes = objectTree(root);
    for (var i = 0; i < nodes.length; i++) {
      var at = world._lights.indexOf(nodes[i]);
      if (at === -1) continue;
      world._lights.splice(at, 1);
      world._lightCount = Math.max(0, (world._lightCount || 0) - 1);
      if (world._shadowPoint === nodes[i]) world._shadowPoint = null;
    }
  }
  function _trackLight(world, light) {
    if (!world || world._lightCount >= MAX_LIGHTS) {
      warnOnce('light-limit', 'há luzes demais nesta cena; o limite é ' + MAX_LIGHTS + '.');
      if (light && light.dispose) try { light.dispose(); } catch (e) {}
      return null;
    }
    if (!world._lights) world._lights = [];
    world._lights.push(light);
    world._lightCount += 1;
    world.scene.add(light);
    return light;
  }
  function addAmbientLight(world, color, intensity) {
    if (!world || !world.scene || !THREE.AmbientLight) return null;
    var i = clamp(intensity, 0, 100, 0.6);
    return _trackLight(world, new THREE.AmbientLight(color || '#ffffff', i));
  }
  // Um sol com sombra por cena: se a cena já tem o sol padrão (ou outro "Adicionar sol"),
  // o novo ilumina sem projetar uma 2ª sombra (cada sombra redesenha a cena inteira).
  function addSunLight(world, color, intensity) {
    if (!world || !world.scene || !THREE.DirectionalLight) return null;
    var d = new THREE.DirectionalLight(color || '#ffffff', clamp(intensity, 0, 100, 0.9));
    d.position.set(5, 10, 7);
    var shadowSunAlive = world._shadowSun && world._shadowSun.parent;
    d.castShadow = !shadowSunAlive;
    if (d.shadow && d.shadow.camera) {
      d.shadow.camera.near = 0.5; d.shadow.camera.far = 60;
      d.shadow.camera.left = -20; d.shadow.camera.right = 20;
      d.shadow.camera.top = 20; d.shadow.camera.bottom = -20;
      d.shadow.normalBias = 0.05;
    }
    var tracked = _trackLight(world, d);
    if (tracked && d.castShadow) {
      world._shadowSun = d;
      applyShadowBudget(world);
    }
    return tracked;
  }
  // Luz pontual SEM sombra por padrão: a sombra dela é um cubo (6 desenhos da cena por
  // quadro). "Com sombra" vale para UMA luz pontual por cena; a 2ª avisa e fica sem.
  function addPointLight(world, color, intensity, x, y, z, shadow) {
    if (!world || !world.scene || !THREE.PointLight) return null;
    var p = new THREE.PointLight(color || '#ffffff', clamp(intensity, 0, 100, 1), 0);
    p.position.set(finite(x, 0), finite(y, 0), finite(z, 0));
    var wantsShadow = shadow === true || shadow === 'com-sombra' || shadow === 'sim';
    var shadowPointAlive = world._shadowPoint && world._shadowPoint.parent;
    if (wantsShadow && shadowPointAlive) {
      warnOnce('point-light-shadow', 'só UMA luz pontual pode ter sombra por cena: esta acende sem sombra.');
      wantsShadow = false;
    }
    p.castShadow = wantsShadow;
    var tracked = _trackLight(world, p);
    if (tracked && wantsShadow) world._shadowPoint = p;
    return tracked;
  }
  function setFog(world, color, near, far) {
    if (!world || !world.scene || !THREE.Fog) return;
    var n = Math.max(0, finite(near, 1));
    var f = Math.max(n + 0.01, finite(far, 30));
    world.scene.fog = new THREE.Fog(color || '#9ca3af', n, f);
  }
  function setSky(world, top, bottom) {
    if (!world || !world.scene) return;
    beginSkyChange(world);
    // Degradê topo->horizonte via canvas 2D (CSP-safe: sem shader/eval).
    if (typeof document === 'undefined' || !THREE.CanvasTexture) {
      if (THREE.Color) world.scene.background = new THREE.Color(top || '#1e3a8a');
      return;
    }
    var cv = document.createElement('canvas');
    cv.width = 2;
    cv.height = 256;
    var g = cv.getContext && cv.getContext('2d');
    if (!g) {
      if (THREE.Color) world.scene.background = new THREE.Color(top || '#1e3a8a');
      return;
    }
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, top || '#1e3a8a');
    grad.addColorStop(1, bottom || '#93c5fd');
    g.fillStyle = grad;
    g.fillRect(0, 0, 2, 256);
    var old = world.scene.background;
    if (old && old.isTexture && old.dispose) try { old.dispose(); } catch (e) {}
    if (old && world.scene.environment === old) world.scene.environment = null;
    world.scene.background = new THREE.CanvasTexture(cv);
  }
  function setShadows(world, on) {
    if (!world || !world.renderer || !world.renderer.shadowMap) return;
    world.renderer.shadowMap.enabled = on !== 'off' && on !== false;
  }

  // ====================================================================
  // GENÉRICOS Fase 8: cópias de um molde DENTRO de um grupo + som.
  // O grupo é a mesma lista do "Criar grupo de objetos": contar, "para cada",
  // tirar e esvaziar valem para as cópias sem vocabulário à parte.
  // ====================================================================
  // O clone do three copia o userData de CADA nó por JSON: um ciclo (um valor que aponta de
  // volta) LANÇA, e uma malha guardada ali (o modelRoot do .glb) vira a geometria inteira
  // serializada. O clone roda com o userData vazio (o original é devolvido logo depois) e cada
  // nó da cópia recebe só os dados simples do nó correspondente.
  function plainUserData(value, path) {
    if (typeof value === 'function') return undefined;
    if (value === null || typeof value !== 'object') return value;
    if (value.isObject3D || value.isBufferGeometry || value.isMaterial || value.isTexture) return undefined;
    if (path.indexOf(value) !== -1) return undefined;
    path.push(value);
    var out = Array.isArray(value) ? [] : {};
    for (var k in value) {
      if (!Object.prototype.hasOwnProperty.call(value, k)) continue;
      var v = plainUserData(value[k], path);
      if (v !== undefined) out[k] = v;
    }
    path.pop();
    return out;
  }
  function cloneWithoutUserData(original, cloneFn) {
    var nodes = objectTree(original);
    var saved = [];
    for (var i = 0; i < nodes.length; i++) { saved.push(nodes[i].userData); nodes[i].userData = {}; }
    var copy;
    try { copy = cloneFn(); } finally {
      for (var r = 0; r < nodes.length; r++) nodes[r].userData = saved[r];
    }
    var copyNodes = objectTree(copy);
    for (var c = 0; c < copyNodes.length && c < saved.length; c++) {
      copyNodes[c].userData = plainUserData(saved[c], []) || {};
    }
    return copy;
  }
  function spawnCopy(group, original, x, y, z) {
    if (!Array.isArray(group) || !original || !original.clone) {
      warnOnce('copy-group-kind', 'Escolha um grupo e um objeto para copiar.');
      return null;
    }
    var world = worldOf(original);
    if (!world || !world.scene) return null;
    var groupWorld = worldOf(group);
    if (groupWorld && groupWorld !== world) {
      warnOnce('copy-group-world', 'O grupo só recebe cópias da cena em que começou.');
      return null;
    }
    if (!groupWorld) adoptGroup(group, world);
    if ((world._copyCount || 0) >= MAX_OBJECTS) {
      warnOnce('copy-limit', 'há cópias demais nesta cena; tire do grupo as que saíram da tela.');
      return null;
    }
    var originalState = original.userData && original.userData.sz;
    var copy;
    // Cópia de um modelo .glb JÁ montado: ossos próprios (SkeletonUtils), senão a cópia
    // deformaria pelo esqueleto do original. O resto continua no clone comum.
    if (originalState && originalState.modelRoot) {
      try { copy = cloneWithoutUserData(original, function () { return models.clone(original); }); } catch (e) {
        warnOnce('copy-model-clone', 'não consegui copiar o modelo "' + originalState.modelFile + '": ' + e);
        return null;
      }
    } else copy = cloneWithoutUserData(original, function () { return original.clone(); });
    // Material EMPRESTADO do molde até a cópia ser pintada (copy-on-write no eachMaterial:
    // recolorir uma cópia não mexe nas outras). Geometria e material contam as cópias: o
    // descarte de uma cópia devolve a vaga, e só o último a sair descarta de verdade.
    var copyNodes = objectTree(copy);
    for (var ci = 0; ci < copyNodes.length; ci++) {
      var copyNode = copyNodes[ci];
      if (!copyNode || !copyNode.material) continue;
      if (copyNode.material.length) copyNode.material = copyNode.material.slice();
      copyNode._szSharedMaterial = true;
    }
    eachUniqueMaterial(copy, retainShared);
    copy.userData = copy.userData || {};
    copy.userData.szCopy = true;
    retainSharedGeometries(copy);
    if (copy.position) copy.position.set(x || 0, y || 0, z || 0);
    copy.visible = true;
    // Herda as medidas/física do original p/ a colisão funcionar nas cópias.
    if (original.userData && original.userData.sz) {
      var d = original.userData.sz;
      var remembered = null;
      if (d.modelAppearance) {
        remembered = {};
        for (var appearanceKey in d.modelAppearance) {
          if (d.modelAppearance[appearanceKey]) remembered[appearanceKey] = true;
        }
      }
      copy.userData = copy.userData || {};
      copy.userData.sz = { hw: d.hw, hh: d.hh, hd: d.hd, vx: 0, vy: 0, vz: 0,
        grounded: false, gravity: d.gravity, modelFile: d.modelFile,
        modelSize: d.modelSize, modelLoaded: !!(d.modelLoaded || d.modelRoot),
        modelAppearance: remembered };
      followModelCopy(original, copy, world);
    }
    world.scene.add(copy);
    attachWorld(copy, world);
    registerPickable(world, copy);
    group.push(copy);
    world._copyCount = (world._copyCount || 0) + 1;
    return copy;
  }
  // Tira do grupo (e da cena) quem passou dos limites num eixo — saiu da área.
  function pruneArea(group, axis, min, max) {
    if (!Array.isArray(group)) return;
    var a = axis === 'x' ? 'x' : axis === 'z' ? 'z' : 'y';
    var lo = finite(min, -20);
    var hi = finite(max, 20);
    if (lo > hi) { var swap = lo; lo = hi; hi = swap; }
    for (var i = group.length - 1; i >= 0; i--) {
      var it = group[i];
      if (!it) { group.splice(i, 1); continue; }
      var v = it.position ? it.position[a] : 0;
      if (v < lo || v > hi) removeFromGroup(group, it);
    }
  }

  // Som: síntese por Web Audio (sem arquivos). O contexto só "acorda" depois de
  // um gesto do usuário (clique/tecla) — por isso resume() a cada toque.
  var _audio = null;
  var _audioVoices = [];
  function _ensureAudio() {
    if (_audio) return _audio;
    if (typeof window === 'undefined') return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { _audio = new AC(); } catch (e) { return null; }
    return _audio;
  }
  function _finishAudioVoice(voice) {
    if (!voice || voice.done) return;
    voice.done = true;
    removeFromArray(_audioVoices, voice);
    if (voice.oscillator && voice.oscillator.disconnect) {
      try { voice.oscillator.disconnect(); } catch (e) {}
    }
    if (voice.gain && voice.gain.disconnect) {
      try { voice.gain.disconnect(); } catch (e2) {}
    }
  }
  function _startAudioVoice(ac, type, fromHz, toHz, dur, slide) {
    if (!ac || ac.state === 'closed') return;
    if (_audioVoices.length >= MAX_AUDIO_VOICES) {
      warnOnce('audio-voice-limit', 'há sons demais tocando ao mesmo tempo; espere um terminar antes de tocar outro.');
      return;
    }
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var voice = { oscillator: osc, gain: gain, done: false };
    _audioVoices.push(voice);
    osc.onended = function () { _finishAudioVoice(voice); };
    var t0 = ac.currentTime;
    try {
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, t0);
      if (toHz !== fromHz) {
        if (slide === 'exp' && osc.frequency.exponentialRampToValueAtTime) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + dur);
        } else if (osc.frequency.linearRampToValueAtTime) {
          osc.frequency.linearRampToValueAtTime(toHz, t0 + dur);
        }
      }
      gain.gain.setValueAtTime(0.12, t0);
      if (gain.gain.exponentialRampToValueAtTime) gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch (e) {
      _finishAudioVoice(voice);
      warnOnce('audio-play', 'não foi possível tocar este som. Tente clicar no jogo e tocar novamente.');
    }
  }
  function _beep(type, fromHz, toHz, dur, slide) {
    var ac = _ensureAudio();
    if (!ac) return;
    if (ac.state !== 'suspended' || !ac.resume) {
      _startAudioVoice(ac, type, fromHz, toHz, dur, slide);
      return;
    }
    try {
      var resuming = ac.resume();
      if (resuming && resuming.then) {
        resuming.then(function () {
          if (_audio === ac && ac.state !== 'suspended') {
            _startAudioVoice(ac, type, fromHz, toHz, dur, slide);
          }
        }).catch(function () {
          warnOnce('audio-resume', 'o navegador ainda não liberou o som. Clique ou pressione uma tecla no jogo.');
        });
      } else if (ac.state !== 'suspended') {
        _startAudioVoice(ac, type, fromHz, toHz, dur, slide);
      }
    } catch (e) {
      warnOnce('audio-resume', 'o navegador ainda não liberou o som. Clique ou pressione uma tecla no jogo.');
    }
  }
  function playNote(freq, ms) {
    var f = clamp(freq, 20, 20000, 440);
    var dur = clamp(ms, 10, 10000, 200) / 1000;
    _beep('square', f, f, dur, 'none');
  }
  function playEffect(kind) {
    if (kind === 'jump') _beep('square', 300, 700, 0.16, 'linear');
    else if (kind === 'explosion') _beep('sawtooth', 180, 40, 0.4, 'exp');
    else if (kind === 'hit') _beep('square', 440, 110, 0.12, 'exp');
    // coin (padrão)
    else _beep('square', 880, 1320, 0.18, 'exp');
  }
  // ---- Sons do projeto (os arquivos que a crianca enviou) ----
  // O bipe acima e sintetizado; isto aqui toca o mp3/wav importado em "Imagens e
  // sons". Sao dois caminhos de proposito: Web Audio para o bipe (precisa de
  // oscilador) e HTMLAudio para o arquivo (comeca a tocar sem decodificar tudo).
  var _sounds = {};
  // Fonte de cada apelido num mapa PARALELO, e nao numa propriedade do elemento:
  // o typecheck do runtime confere contra o DOM real, e HTMLAudioElement nao tem
  // campo livre para pendurar coisa nossa.
  var _soundSrc = {};
  var _soundVolume = 0.8;
  var _soundLoopKey = '';
  // ⚠️ O navegador RECUSA play() antes de um gesto do usuario, e a recusa e
  // silenciosa (promise rejeitada). Sem esta fila, "Tocar o som" dentro de
  // "Ao iniciar" simplesmente nao acontecia, e a crianca nao tinha como
  // descobrir por que. Aqui o pedido espera o primeiro clique/tecla e entao toca.
  var _soundGesture = false;
  var _soundWaiting = {};
  function _releaseSounds() {
    if (_soundGesture) return;
    _soundGesture = true;
    for (var key in _soundWaiting) {
      if (Object.prototype.hasOwnProperty.call(_soundWaiting, key)) {
        var start = _soundWaiting[key];
        delete _soundWaiting[key];
        try { start(); } catch (e) {}
      }
    }
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pointerdown', _releaseSounds);
    window.addEventListener('keydown', _releaseSounds);
    window.addEventListener('touchstart', _releaseSounds);
  }
  function _soundKey(name) {
    return typeof name === 'string' ? name.trim() : '';
  }
  function loadSound(name, asset) {
    var key = _soundKey(name) || _soundKey(asset);
    if (!key) { warnOnce('som-sem-apelido', 'o bloco "Carregar o som" precisa de um apelido.'); return; }
    var wanted = _soundKey(asset);
    var src = SOUNDS[wanted] || (wanted.indexOf('data:audio/') === 0 ? wanted : null);
    if (!src) {
      warnOnce('som-ausente-' + wanted, 'o som "' + wanted + '" nao esta no projeto. Envie o arquivo em "Sons", no menu de tres pontinhos.');
      return;
    }
    var already = _sounds[key];
    if (already && _soundSrc[key] === src) return;
    if (already) { try { already.pause(); } catch (e) {} }
    try {
      var el = new Audio();
      el.preload = 'auto';
      el.volume = _soundVolume;
      el.onerror = function () { warnOnce('som-falhou-' + key, 'o som "' + key + '" nao pode ser carregado.'); };
      el.src = src;
      _sounds[key] = el;
      _soundSrc[key] = src;
    } catch (e) {}
  }
  function _startSound(key, loop) {
    var el = _sounds[key];
    if (!el) return;
    try {
      el.loop = !!loop;
      el.volume = _soundVolume;
      el.currentTime = 0;
      var playing = el.play();
      if (playing && playing.catch) {
        playing.catch(function () {
          if (!_soundGesture) _soundWaiting[key] = function () { _startSound(key, loop); };
        });
      }
    } catch (e) {}
  }
  function _requestSound(key, loop) {
    if (!key) return;
    if (!_sounds[key]) {
      warnOnce('som-nao-carregado-' + key, 'o som "' + key + '" ainda nao foi carregado. Use "Carregar o som" no bloco de iniciar.');
      return;
    }
    if (!_soundGesture) { _soundWaiting[key] = function () { _startSound(key, loop); }; return; }
    _startSound(key, loop);
  }
  function playSound(name) {
    _requestSound(_soundKey(name), false);
  }
  function playMusic(name) {
    var key = _soundKey(name);
    if (!key) return;
    // UMA trilha por vez: comecar outra troca a que estava tocando. Duas musicas
    // sobrepostas nao teriam como ser desfeitas por bloco nenhum.
    if (_soundLoopKey && _soundLoopKey !== key) stopSound(_soundLoopKey);
    // Repetir a MESMA musica nao recomeca a faixa (o bloco costuma estar num
    // trecho que roda mais de uma vez, e recomecar seria um solavanco).
    if (_soundLoopKey === key && _sounds[key] && !_sounds[key].paused) return;
    _soundLoopKey = key;
    _requestSound(key, true);
  }
  function stopMusic() {
    if (_soundLoopKey) stopSound(_soundLoopKey);
  }
  function stopSound(name) {
    var key = _soundKey(name);
    if (key === _soundLoopKey) _soundLoopKey = '';
    delete _soundWaiting[key];
    var el = _sounds[key];
    if (!el) return;
    try { el.pause(); el.currentTime = 0; el.loop = false; } catch (e) {}
  }
  function setSoundVolume(level) {
    // A crianca pensa de 0 a 10; o navegador quer 0 a 1.
    _soundVolume = clamp(level, 0, 10, 8) / 10;
    for (var key in _sounds) {
      if (Object.prototype.hasOwnProperty.call(_sounds, key)) {
        try { _sounds[key].volume = _soundVolume; } catch (e) {}
      }
    }
  }
  // ⚠️⚠️ Mesmo conserto do Jogo 2D: "el.src = ''" dispara o evento
  // 'error' do elemento (medido no Chrome: MEDIA_ELEMENT_ERROR "Empty src
  // attribute"), e o onerror pendurado fazia a limpeza acusar TODOS os sons a
  // cada "jogar de novo". Soltar de verdade e tirar o ATRIBUTO e remandar
  // carregar, com o aviso desligado antes.
  function _releaseSoundElement(el) {
    if (!el) return;
    try { el.onerror = null; } catch (e) {}
    try { if (el.removeAttribute) el.removeAttribute('src'); } catch (e) {}
    try { if (el.load) el.load(); } catch (e) {}
  }
  // Sem isto a trilha em loop sobrevive ao "jogar de novo" e some so no F5.
  function _disposeSounds() {
    for (var key in _sounds) {
      if (Object.prototype.hasOwnProperty.call(_sounds, key)) {
        try { _sounds[key].pause(); } catch (e) {}
        _releaseSoundElement(_sounds[key]);
      }
    }
    _sounds = {};
    _soundSrc = {};
    _soundWaiting = {};
    _soundLoopKey = '';
  }

  function disposeAudio() {
    _disposeSounds();
    var audio = _audio;
    _audio = null;
    var voices = _audioVoices.slice();
    _audioVoices = [];
    for (var i = 0; i < voices.length; i++) {
      var voice = voices[i];
      if (voice && voice.oscillator && voice.oscillator.stop) {
        try { voice.oscillator.stop(); } catch (e) {}
      }
      _finishAudioVoice(voice);
    }
    if (!audio || !audio.close) return;
    try {
      var closing = audio.close();
      if (closing && closing.catch) {
        closing.catch(function () { warnOnce('audio-close', 'não foi possível encerrar o áudio desta execução.'); });
      }
    } catch (e) {
      warnOnce('audio-close', 'não foi possível encerrar o áudio desta execução.');
    }
  }

  // Verdadeiro se obj está encostando em algum do grupo. Usa a caixa REAL de cada
  // objeto no mundo (gira junto, vale para modelos e peças montadas), não a
  // medida declarada — é a mesma régua dos kits Travessia e Corrida.
  var _hitBoxA = null;
  var _hitBoxB = null;
  function hitAny(obj, group) {
    if (!obj || !group || !group.length) return false;
    if (!shareWorld(obj, group, 'hit-group-world', 'Verificar o grupo')) return false;
    if (!THREE.Box3) {
      for (var j = 0; j < group.length; j++) {
        if (group[j] && group[j] !== obj && collides(obj, group[j])) return true;
      }
      return false;
    }
    if (!_hitBoxA) { _hitBoxA = new THREE.Box3(); _hitBoxB = new THREE.Box3(); }
    boxOf(obj, _hitBoxA);
    for (var i = 0; i < group.length; i++) {
      var other = group[i];
      if (!other || other === obj || other._szRemoved) continue;
      if (_hitBoxA.intersectsBox(boxOf(other, _hitBoxB))) return true;
    }
    return false;
  }

  // ---- GENÉRICOS: ler vetores, mover/girar relativo, suavizar, tempo do quadro ----
  function getPos(obj, axis) {
    if (!obj || !obj.position) return 0;
    var a = axis === 'y' ? 'y' : axis === 'z' ? 'z' : 'x';
    return obj.position[a];
  }
  function getRot(obj, axis) {
    if (!obj || !obj.rotation) return 0;
    var a = axis === 'y' ? 'y' : axis === 'z' ? 'z' : 'x';
    return toDeg(obj.rotation[a]);
  }
  function getScale(obj) {
    return obj && obj.scale ? obj.scale.x : 1;
  }
  // Velocidade do objeto (por eixo x/y/z), POR SEGUNDO — vive em szData(obj).vx/vy/vz
  // por quadro (o mesmo que "Mudar a velocidade" grava). "Movendo" usa um limiar pequeno.
  function getVel(obj, axis) {
    if (!obj) return 0;
    var s = szData(obj);
    var a = axis === 'y' ? 'y' : axis === 'z' ? 'z' : 'x';
    return (s['v' + a] || 0) * 60;
  }
  function getSpeed(obj) {
    if (!obj) return 0;
    var s = szData(obj);
    return Math.sqrt((s.vx || 0) * (s.vx || 0) + (s.vy || 0) * (s.vy || 0) + (s.vz || 0) * (s.vz || 0)) * 60;
  }
  function isMoving(obj) {
    if (!obj) return false;
    var s = szData(obj);
    return (Math.abs(s.vx || 0) + Math.abs(s.vy || 0) + Math.abs(s.vz || 0)) > 0.01;
  }
  function dt(world) {
    return world && typeof world._dt === 'number' ? world._dt : 0;
  }
  // Anda DE UMA VEZ (um passo), somando à posição de agora.
  function moveBy(obj, dx, dy, dz) {
    if (!obj || !obj.position) return;
    obj.position.x += finite(dx, 0);
    obj.position.y += finite(dy, 0);
    obj.position.z += finite(dz, 0);
  }
  // Gira DE UMA VEZ, em graus. O giro contínuo é o "Girar … por segundo" (spin).
  function rotateBy(obj, axis, amount) {
    if (!obj || !obj.rotation) return;
    var a = axis === 'x' ? 'x' : axis === 'z' ? 'z' : 'y';
    obj.rotation[a] += deg(finite(amount, 0));
  }
  // Aproxima do ponto com "rapidez" k: a cada quadro anda a fração 1 - e^(-k·dt)
  // do que falta (igual em qualquer taxa de quadros). k = 5 ≈ a antiga força 0.08.
  function moveTowards(obj, x, y, z, t) {
    if (!obj || !obj.position) return;
    var k = Math.max(0, finite(t, 5));
    var f = 1 - Math.exp(-k * frameScale(obj) / 60);
    if (typeof x === 'number') obj.position.x += (x - obj.position.x) * f;
    if (typeof y === 'number') obj.position.y += (y - obj.position.y) * f;
    if (typeof z === 'number') obj.position.z += (z - obj.position.z) * f;
  }
  function lookAtObject(a, b) {
    if (!a || !a.lookAt || !b || !b.position) return;
    if (!shareWorld(a, b, 'look-object-world', 'Fazer um objeto olhar para outro')) return;
    a.lookAt(b.position.x, b.position.y, b.position.z);
  }
  function lookAtPoint(obj, x, y, z) {
    if (!obj || !obj.lookAt) return;
    obj.lookAt(
      typeof x === 'number' ? x : 0,
      typeof y === 'number' ? y : 0,
      typeof z === 'number' ? z : 0
    );
  }
  // Anda para a frente, POR SEGUNDO (contínuo: use dentro de "A cada quadro").
  var _forwardDir = null;
  function moveForward(obj, dist) {
    if (!obj || !obj.position || !obj.getWorldDirection) return;
    var d = perSecond(finite(dist, 0)) * frameScale(obj);
    var v = _forwardDir || (_forwardDir = new THREE.Vector3());
    var world = worldOf(obj);
    if (world && world._cameraMode === 'fps' && world._fpsObj === obj &&
        world.camera && world.camera.getWorldDirection) {
      // Em 1ª pessoa, "para a frente" é para onde o JOGADOR OLHA: a direção da
      // câmera (a câmera-filha olha -Z enquanto o getWorldDirection do corpo
      // aponta +Z — sem este ramo o passo saía 180° às costas da vista, a mesma
      // classe do fix do aimAhead). O pitch é achatado (y = 0 + normaliza):
      // andar olhando para cima/baixo segue no plano do chão, sem voar.
      world.camera.getWorldDirection(v);
      v.y = 0;
      if (v.lengthSq() > 1e-8) v.normalize();
    } else {
      obj.getWorldDirection(v);
    }
    obj.position.x += v.x * d;
    obj.position.y += v.y * d;
    obj.position.z += v.z * d;
  }
  function faceVelocity(obj) {
    if (!obj || !obj.position || !obj.lookAt) return;
    var s = obj.userData && obj.userData.sz;
    if (!s) return;
    if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz) < 1e-6) return;
    obj.lookAt(obj.position.x + s.vx, obj.position.y + s.vy, obj.position.z + s.vz);
  }
  function angleTo(a, b) {
    if (!a || !b || !a.position || !b.position) return 0;
    if (!shareWorld(a, b, 'angle-world', 'Calcular o ângulo entre objetos')) return 0;
    return toDeg(Math.atan2(b.position.x - a.position.x, b.position.z - a.position.z));
  }

  // ---- GENÉRICOS: mira & clique (raycast) ----
  // Lazy: o Raycaster/Vector3 só nascem ao usar (não quebra ambientes sem eles).
  var _ray, _down, _fwd, _origin;
  function _ensureRay() {
    if (_ray) return true;
    if (!THREE.Raycaster || !THREE.Vector3) return false;
    _ray = new THREE.Raycaster();
    _down = new THREE.Vector3(0, -1, 0);
    _fwd = new THREE.Vector3();
    _origin = new THREE.Vector3();
    return true;
  }
  function ensurePick(world) {
    if (!world || world._pickWired) return;
    world._pickWired = true;
    world._mouse = { x: 0, y: 0 };
    var canvas = world._canvas;
    function upd(e) {
      var rect = canvas && canvas.getBoundingClientRect
        ? canvas.getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth || 1, height: window.innerHeight || 1 };
      var cx = typeof e.clientX === 'number' ? e.clientX : 0;
      var cy = typeof e.clientY === 'number' ? e.clientY : 0;
      world._mouse.x = ((cx - rect.left) / (rect.width || 1)) * 2 - 1;
      world._mouse.y = -((cy - rect.top) / (rect.height || 1)) * 2 + 1;
    }
    listen(world, window, 'pointermove', upd);
    listen(world, window, 'pointerdown', upd);
  }
  // Quem pode ser mirado/clicado: world._pickSet, mantido no registro (addMesh,
  // registerPickable) e na remoção (unregisterObjectTree). Nada é montado por consulta: a
  // visibilidade só é conferida nos ACERTOS (pickAccepts/topPick).
  function addPickable(world, object) {
    if (!world || !object || object._szPickWorld === world) return;
    if (!world._pickSet) world._pickSet = [];
    object._szPickWorld = world;
    world._pickSet.push(object);
  }
  function removePickable(world, object) {
    if (!object || object._szPickWorld !== world) return;
    object._szPickWorld = null;
    removeFromArray(world._pickSet, object);
  }
  function pickList(world) {
    return world && world._pickSet ? world._pickSet : _emptyPickList;
  }
  var _emptyPickList = [];
  // Um candidato só vale com ele e os pais visíveis (o raycast do three não olha isso).
  function activeChain(o) {
    for (var c = o; c; c = c.parent) if (c.visible === false) return false;
    return true;
  }
  // O acerto vale se o candidato MAIS ALTO acima dele estiver visível com os pais: é o
  // que a lista filtrada de antes dava (um candidato escondido saía, os filhos junto).
  function pickAccepts(world, object) {
    var top = null;
    var bad = false;
    for (var o = object; o; o = o.parent) {
      if (o._szPickWorld === world) { top = o; bad = false; }
      if (top && o.visible === false) bad = true;
    }
    return !!top && !bad;
  }
  // Sem o loop de render rodando, matrixWorld fica defasado → o raycast não acha nada (ou
  // acha na posição antiga). Com o loop, UMA sincronização por quadro (carimbo world._frame).
  function _syncMatrices(world) {
    if (world._animationLoopInstalled && world._frame && world._syncedFrame === world._frame) return;
    world._syncedFrame = world._frame;
    if (world.camera && world.camera.updateMatrixWorld) world.camera.updateMatrixWorld();
    if (world.scene && world.scene.updateMatrixWorld) world.scene.updateMatrixWorld(true);
  }
  function topPick(world, obj) {
    for (var o = obj; o; o = o.parent) {
      if (o._szPickWorld === world && activeChain(o)) return o;
    }
    return obj;
  }
  // Acertos num array reaproveitado (o three devolve objetos de acerto novos, como sempre).
  var _hits = [];
  function castPickables(world) {
    _hits.length = 0;
    _ray.intersectObjects(pickList(world), true, _hits);
    var n = 0;
    for (var i = 0; i < _hits.length; i++) if (pickAccepts(world, _hits[i].object)) _hits[n++] = _hits[i];
    _hits.length = n;
    return _hits;
  }
  function pickAtMouse(world) {
    if (!world || !world.camera || !_ensureRay()) return null;
    ensurePick(world);
    _syncMatrices(world);
    _ray.setFromCamera(world._mouse, world.camera);
    var hits = castPickables(world);
    return hits.length ? topPick(world, hits[0].object) : null;
  }
  function pointerOver(world, obj) {
    var hit = pickAtMouse(world);
    var o = hit;
    while (o) { if (o === obj) return true; o = o.parent; }
    return false;
  }
  function aimAhead(world, obj, dist) {
    if (!world || !obj || !obj.getWorldDirection || !obj.position || !_ensureRay()) return null;
    if (!belongsToWorld(world, obj, 'aim-world', 'Mirar à frente')) return null;
    var d = typeof dist === 'number' ? dist : 100;
    _syncMatrices(world);
    if (world._cameraMode === 'fps' && world._fpsObj === obj && world.camera) {
      // Em 1ª pessoa a mira é o que o JOGADOR VÊ: a direção da câmera (que já
      // inclui o pitch do mouse), não o +Z do corpo — getWorldDirection de
      // Object3D aponta +Z enquanto a câmera-filha olha -Z, o que espelharia o
      // tiro 180°. Origem na câmera para o raio sair do olho (crosshair real).
      world.camera.getWorldDirection(_fwd);
      world.camera.getWorldPosition(_origin);
    } else {
      obj.getWorldDirection(_fwd);
      if (obj.getWorldPosition) obj.getWorldPosition(_origin); else _origin.copy(obj.position);
    }
    _ray.set(_origin, _fwd);
    _ray.far = d;
    var hits = castPickables(world);
    _ray.far = Infinity;
    for (var i = 0; i < hits.length; i++) {
      var t = topPick(world, hits[i].object);
      if (!objectContains(obj, hits[i].object) && !objectContains(obj, t)) return t;
    }
    return null;
  }
  function groundHit(world, obj) {
    if (!world || !obj || !obj.position || !_ensureRay()) return null;
    if (!belongsToWorld(world, obj, 'ground-world', 'Procurar o chão')) return null;
    _syncMatrices(world);
    if (obj.getWorldPosition) obj.getWorldPosition(_origin); else _origin.copy(obj.position);
    _ray.set(_origin, _down);
    var imported = importedGroundHit(world, _origin);
    var hits = castPickables(world);
    for (var i = 0; i < hits.length; i++) {
      var t = topPick(world, hits[i].object);
      if (!objectContains(obj, hits[i].object) && !objectContains(obj, t))
        return imported && imported.distance <= hits[i].distance ? imported : hits[i];
    }
    return imported;
  }
  var _groundBox = null;
  function onGround(world, obj) {
    if (world && world._sceneHandle && belongsToWorld(world, obj, 'ground-world', 'Procurar o chão') && szData(obj).grounded) return true;
    var h = groundHit(world, obj);
    if (!h) return false;
    var sy = obj.scale ? obj.scale.y : 1;
    var bottomOffset = obj.userData && obj.userData.sz ? obj.userData.sz.hh * sy : 0.5;
    if (THREE.Box3 && obj.getWorldPosition) {
      obj.getWorldPosition(_origin);
      var bounds = boxOf(obj, _groundBox || (_groundBox = new THREE.Box3()));
      if (bounds && bounds.min && isFinite(bounds.min.y)) bottomOffset = _origin.y - bounds.min.y;
    }
    return h.distance <= bottomOffset + 0.15;
  }
  function groundHeight(world, obj) {
    var h = groundHit(world, obj);
    return h && h.point ? h.point.y : world && world._sceneHandle ? null : 0;
  }

  // ---- GENÉRICOS: física (corpo, sólidos, presets plataforma/FPS) ----
  // Gravidade POSITIVA puxa para baixo, em unidades por segundo² (36 = a antiga
  // -0.01 por quadro). O valor interno continua por quadro: -g / 3600.
  function body(obj, gravity) {
    var s = szData(obj);
    if (s) s.gravity = -clamp(gravity, -36000, 36000, 36) / 3600;
  }
  function setSolid(obj) {
    if (!obj) return;
    if (!obj.userData) obj.userData = {};
    obj.userData._solid = true;
    var world = worldOf(obj);
    if (world) {
      if (!world._solids) world._solids = [];
      if (world._solids.indexOf(obj) === -1) world._solids.push(obj);
    }
  }
  // Guarda uma batida do quadro corrente. Só registra quando alguém está lendo
  // (o array nasce no stepBody): quem usa resolveCollision avulso não paga nada
  // e não acumula lixo. Os registros vêm de um POOL do próprio corpo (hitPool): a lista
  // zera a cada passo e reaproveita os mesmos objetos, então bater não aloca por quadro.
  // ⚠️ Por isso a batida vale no QUADRO em que aconteceu (o próximo passo a reescreve).
  function _recordHit(sa, solid, side) {
    if (!sa || !sa.hits) return;
    var n = sa.hits.length;
    for (var i = 0; i < n; i++) {
      if (sa.hits[i].other === solid && sa.hits[i].side === side) return;
    }
    if (!sa.hitPool) sa.hitPool = [];
    var hit = sa.hitPool[n];
    if (!hit) hit = sa.hitPool[n] = { other: null, side: '' };
    hit.other = solid;
    hit.side = side;
    sa.hits.push(hit);
  }
  function resolveAABB(obj, solid) {
    if (!obj || !solid || !obj.position || !solid.position) return;
    var sa = szData(obj), sb = szData(solid);
    var ax = halfX(obj, sa), ay = halfY(obj, sa), az = halfZ(obj, sa);
    var bx = halfX(solid, sb), by = halfY(solid, sb), bz = halfZ(solid, sb);
    var dx = obj.position.x - solid.position.x;
    var dy = obj.position.y - solid.position.y;
    var dz = obj.position.z - solid.position.z;
    var ox = ax + bx - Math.abs(dx);
    var oy = ay + by - Math.abs(dy);
    var oz = az + bz - Math.abs(dz);
    if (ox <= 0 || oy <= 0 || oz <= 0) return;
    // Plataforma que se atravessa por baixo: só segura quem vem CAINDO de cima.
    // Subindo, andando por dentro ou encostando de lado, ela não existe.
    if (solid.userData && solid.userData._passUnder) {
      if (!(dy > 0 && sa.vy <= 0)) return;
      obj.position.y += oy;
      sa.grounded = true;
      sa.vy = 0;
      _recordHit(sa, solid, 'pes');
      if (solid.userData._carry) _startRide(sa, solid);
      return;
    }
    if (ox <= oy && ox <= oz) {
      obj.position.x += dx < 0 ? -ox : ox; sa.vx = 0;
      _recordHit(sa, solid, dx < 0 ? 'direita' : 'esquerda');
    } else if (oy <= ox && oy <= oz) {
      obj.position.y += dy < 0 ? -oy : oy;
      if (dy > 0) sa.grounded = true;
      sa.vy = 0;
      _recordHit(sa, solid, dy > 0 ? 'pes' : 'cabeca');
      if (dy > 0 && solid.userData && solid.userData._carry) _startRide(sa, solid);
    } else {
      obj.position.z += dz < 0 ? -oz : oz; sa.vz = 0;
      _recordHit(sa, solid, dz > 0 ? 'tras' : 'frente');
    }
  }
  // Carona de plataforma. A lembrança de onde a plataforma estava fica NO
  // PASSAGEIRO (não na plataforma): duas pessoas em cima do mesmo elevador
  // precisam cada uma do seu deslocamento, e a plataforma não sabe quantas são.
  function _startRide(sa, solid) {
    sa.rideOn = solid;
    sa.rideX = solid.position.x;
    sa.rideY = solid.position.y;
    sa.rideZ = solid.position.z;
  }
  function _applyRide(obj, s) {
    var solid = s.rideOn;
    s.rideOn = null;
    if (!solid || !solid.position || !solid.userData || !solid.userData._carry) return;
    obj.position.x += solid.position.x - s.rideX;
    obj.position.y += solid.position.y - s.rideY;
    obj.position.z += solid.position.z - s.rideZ;
  }
  function carryRiders(obj) {
    if (!obj) return;
    if (!obj.userData) obj.userData = {};
    obj.userData._carry = true;
  }
  function passUnder(obj) {
    if (!obj) return;
    if (!obj.userData) obj.userData = {};
    obj.userData._passUnder = true;
  }
  // Para cada batida do último passo de física, no lado pedido.
  function forEachHit(obj, side, fn) {
    if (!obj || typeof fn !== 'function') return;
    var s = obj.userData && obj.userData.sz ? obj.userData.sz : null;
    if (!s || !s.hits) return;
    var wanted = side === 'pes' || side === 'cabeca' || side === 'esquerda' ||
      side === 'direita' || side === 'frente' || side === 'tras' ? side : 'qualquer';
    // Cópia num buffer reaproveitado POR NÍVEL: um "para cada batida" dentro de outro não
    // atropela a lista de fora.
    var list = _hitLists[_hitDepth] || (_hitLists[_hitDepth] = []);
    list.length = s.hits.length;
    for (var h = 0; h < s.hits.length; h++) list[h] = s.hits[h];
    var count = list.length;
    _hitDepth++;
    try {
      for (var i = 0; i < count; i++) {
        if (wanted !== 'qualquer' && list[i].side !== wanted) continue;
        try { fn(list[i]); } catch (e) {
          console.error('SZGame3D: erro ao tratar uma batida:', e);
        }
      }
    } finally {
      _hitDepth--;
      list.length = 0;
    }
  }
  var _hitLists = [];
  var _hitDepth = 0;
  // A batida foi contra este objeto?
  function hitIs(hit, obj) {
    return !!(hit && obj && hit.other === obj);
  }
  function resolveCollision(a, b) {
    if (!shareWorld(a, b, 'resolve-collision-world', 'Resolver uma colisão')) return;
    resolveAABB(a, b);
  }
  function stepBody(obj, world) {
    stepBodyOnWorld(obj, world, null, false);
  }
  function stepBodyOnWorld(obj, world, walkAreas, keepFooting) {
    if (!obj || !obj.position || !world) return;
    if (!belongsToWorld(world, obj, 'body-step-world', 'Atualizar o corpo físico')) return;
    var s = szData(obj);
    var scale = frameScale(world);
    // A carona entra ANTES da integração: o passageiro acompanha a plataforma
    // primeiro e só então cai/anda a partir do lugar novo.
    if (s.rideOn) _applyRide(obj, s);
    if (!s.hits) s.hits = [];
    // Solta quem foi batido no passo anterior (o registro volta ao pool sem segurar o objeto).
    for (var hp = 0; hp < s.hits.length; hp++) s.hits[hp].other = null;
    s.hits.length = 0;
    var snapToGround = keepFooting && s.grounded && s.vy <= 0;
    s.vy += s.gravity * scale;
    s.grounded = false;
    var maxMove = Math.max(Math.abs(s.vx * scale), Math.abs(s.vy * scale), Math.abs(s.vz * scale));
    var minHalf = Math.max(0.05, Math.min(halfX(obj, s), halfY(obj, s), halfZ(obj, s)));
    var steps = Math.min(8, Math.max(1, Math.ceil(maxMove / minHalf)));
    if (world._sceneHandle) {
      var radius = importedBodyRadius(obj, s);
      steps = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy, s.vz) * scale / (radius * 0.45)));
      if (steps > 2048) throw new Error('Corpo pequeno ou rápido demais para resolver a colisão do cenário com segurança.');
    }
    var solids = world._solids || [];
    for (var step = 0; step < steps; step++) {
      var nextX = obj.position.x + s.vx * scale / steps, nextZ = obj.position.z + s.vz * scale / steps;
      if (!walkAreas || walkAllowed(walkAreas, nextX, nextZ)) {
        obj.position.x = nextX;
        obj.position.z = nextZ;
      }
      obj.position.y += s.vy * scale / steps;
      for (var i = 0; i < solids.length; i++) {
        var o = solids[i];
        if (o !== obj) resolveAABB(obj, o);
      }
      if (world._sceneHandle) {
        if (snapToGround) supportImportedFeet(world, obj);
        resolveImportedBody(world, obj);
      }
    }
  }
  function platformerControls(obj, world, speed, jump) {
    if (!obj) return;
    if (!belongsToWorld(world, obj, 'platformer-controls-world', 'Controlar o personagem de plataforma')) return;
    var s = szData(obj);
    var sp = perSecond(finite(speed, 5));
    var jp = perSecond(finite(jump, 11));
    var mx = 0, mz = 0;
    if (keys.ArrowLeft || keys.KeyA) mx -= 1;
    if (keys.ArrowRight || keys.KeyD) mx += 1;
    if (keys.ArrowUp || keys.KeyW) mz -= 1;
    if (keys.ArrowDown || keys.KeyS) mz += 1;
    s.vx = mx * sp;
    s.vz = mz * sp;
    if (keys.Space && s.grounded) s.vy = jp;
    stepBody(obj, world);
  }
  // Movimento de plataforma CLÁSSICA, no corredor lateral (só o eixo X). É a
  // tradução para 3D do que o Jogo 2D já faz: acelera e derrapa em vez de ligar
  // e desligar, corre no dobro da velocidade segurando Shift, e o pulo é mais
  // alto quanto mais tempo o botão fica apertado. Os números seguem os do 2D,
  // reescalados pela velocidade máxima (lá a conta é em pixels, aqui em unidades).
  function classicPlatformer(obj, world, speed, jump) {
    if (!obj) return;
    if (!belongsToWorld(world, obj, 'classic-platformer-world', 'Mover como plataforma clássica')) return;
    var s = szData(obj);
    var scale = frameScale(world);
    var maxWalk = perSecond(Math.abs(finite(speed, 5)) || 5);
    var running = !!(keys.ShiftLeft || keys.KeyX);
    var max = running ? maxWalk * 2 : maxWalk;
    var dir = ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
    var wasGrounded = s.grounded;
    var vx = finite(s.vx, 0);
    // Virar contra o próprio movimento freia mais rápido do que sair do zero:
    // é o que dá o "derrapar" do gênero.
    var against = dir !== 0 && vx !== 0 && (vx < 0 ? -1 : 1) !== dir;
    var accel = (wasGrounded ? (against ? 0.34 : 0.16) : 0.09) * maxWalk;
    if (dir !== 0) {
      vx += dir * accel * scale;
      if (Math.abs(vx) > max) vx = dir * max;
    } else {
      var friction = (wasGrounded ? 0.13 : 0.015) * maxWalk * scale;
      if (Math.abs(vx) <= friction) vx = 0;
      else vx -= (vx < 0 ? -1 : 1) * friction;
    }
    s.vx = vx;
    s.vz = 0;

    var jumpForce = perSecond(Math.abs(finite(jump, 12)) || 12);
    var jumpHeld = !!(keys.Space || keys.ArrowUp || keys.KeyW);
    // A borda é lembrada NO OBJETO, não no teclado: assim cada personagem tem o
    // seu pulo e o teste não depende de um quadro de animação estar rodando.
    var jumpStarts = jumpHeld && !s.jumpWasHeld && wasGrounded;
    s.jumpWasHeld = jumpHeld;
    if (jumpStarts) {
      s.vy = jumpForce;
      s.jumpFrames = 0;
    } else if (jumpHeld && s.vy > 0 && finite(s.jumpFrames, 10) < 10) {
      s.vy += jumpForce * 0.09 * scale;
      s.jumpFrames = finite(s.jumpFrames, 0) + 1;
    } else if (!jumpHeld && s.vy > 0) {
      s.vy = s.vy * 0.55;
      s.jumpFrames = 10;
    }
    stepBody(obj, world);
  }
  function fpsControls(obj, world, speed) {
    if (!obj || !world) return;
    if (!belongsToWorld(world, obj, 'fps-controls-world', 'Controlar o personagem em primeira pessoa')) return;
    var s = szData(obj);
    var sp = perSecond(finite(speed, 5));
    var yaw = obj.rotation ? obj.rotation.y : 0;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var mf = 0, mr = 0;
    if (keys.KeyW || keys.ArrowUp) mf += 1;
    if (keys.KeyS || keys.ArrowDown) mf -= 1;
    if (keys.KeyD || keys.ArrowRight) mr += 1;
    if (keys.KeyA || keys.ArrowLeft) mr -= 1;
    s.vx = (fx * mf + rx * mr) * sp;
    s.vz = (fz * mf + rz * mr) * sp;
    if (keys.Space && s.grounded) s.vy = 0.18;
    stepBody(obj, world);
  }

  // ---- GENÉRICOS: câmeras vivas ----
  // Um bloco só ("Câmera da cena: …") escolhe o MODO; cada modo é recomposto a cada
  // quadro pelo _updateCameras, então o bloco cabe no "Ao iniciar" ou num evento.
  function attachCameraToScene(world) {
    if (!world || !world.scene || !world.camera) return;
    if (world.camera.parent === world.scene) return;
    if (world.camera.parent && world.scene.attach) world.scene.attach(world.camera);
    else world.scene.add(world.camera);
  }
  function activateCameraMode(world, mode) {
    if (!world) return;
    var previous = world._cameraMode;
    if (previous === 'framed' && mode !== 'framed') world._resizeCamera = null;
    world._cameraMode = mode;
    if (world._vistaBar) world._vistaBar.style.display = mode === 'framed' ? 'flex' : 'none';
    if (mode !== 'follow') {
      world._camFollow = null;
      world._camFollowTarget = null;
    }
    if (mode !== 'fps') world._fpsObj = null;
    if (mode !== 'third-person') world._tpObj = null;
    if (mode !== 'orbit') {
      world._orbitTarget = null;
      if (world._orbit) world._orbit.dragging = false;
    }
    if (mode !== 'isometric' && mode !== 'top') world._orthoFollow = null;
    if (previous === 'fps' && mode !== 'fps' && document &&
        document.pointerLockElement === world._canvas && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }
  }
  // Volta para a câmera em perspectiva (depois de uma vista de cima/isométrica).
  // Só troca quando a vista atual é de cima/isométrica (ortográfica), a menos que
  // o modo exija a perspectiva (1ª pessoa): os kits têm câmeras próprias.
  function usePerspectiveCamera(world, force) {
    var current = world.camera;
    if (!force && !(current && current.isOrthographicCamera)) return current;
    var cam = world._perspectiveCamera;
    if (!cam || !cam.isPerspectiveCamera) {
      var width = canvasDimension(world._canvas, 'width', 480);
      var height = canvasDimension(world._canvas, 'height', 360);
      cam = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
      var from = current && current.position;
      if (from && cam.position) cam.position.set(from.x, from.y, from.z);
      world._perspectiveCamera = cam;
    }
    if (world.camera !== cam) {
      if (world.camera && world.camera.parent && world.camera.parent.remove) world.camera.parent.remove(world.camera);
      world.camera = cam;
      world._resizeCamera = null;
      if (world._resize) world._resize();
    }
    return cam;
  }
  function fpsCamera(world, obj) {
    if (!world || !world.camera || !obj) return;
    if (!belongsToWorld(world, obj, 'fps-camera-world', 'Usar a câmera em primeira pessoa')) return;
    var changed = world._cameraMode !== 'fps' || world._fpsObj !== obj;
    var cam = usePerspectiveCamera(world, true);
    activateCameraMode(world, 'fps');
    world._fpsObj = obj;
    if (changed) {
      if (obj.add) obj.add(cam);
      if (cam.position) cam.position.set(0, 0.6, 0);
      if (cam.rotation) cam.rotation.set(0, 0, 0);
      world._pitch = 0;
    }
    if (world._fpsWired) return;
    world._fpsWired = true;
    var canvas = world._canvas;
    if (canvas && canvas.addEventListener) {
      listen(world, canvas, 'click', function () {
        if (canvas.requestPointerLock) canvas.requestPointerLock();
      });
    }
    listen(world, window, 'mousemove', function (e) {
      if (_hostPaused || world._cameraMode !== 'fps') return;
      if (document.pointerLockElement !== world._canvas) return;
      var mx = e.movementX || 0, my = e.movementY || 0;
      if (world._fpsObj && world._fpsObj.rotation) world._fpsObj.rotation.y -= mx * 0.0025;
      world._pitch -= my * 0.0025;
      if (world._pitch > 1.4) world._pitch = 1.4;
      if (world._pitch < -1.4) world._pitch = -1.4;
      if (world.camera && world.camera.rotation) world.camera.rotation.x = world._pitch;
    });
  }
  function orbitCamera(world, target) {
    if (!world || !world.camera) return;
    if (target && !belongsToWorld(world, target, 'orbit-camera-world', 'Usar a câmera orbital')) return;
    usePerspectiveCamera(world);
    activateCameraMode(world, 'orbit');
    attachCameraToScene(world);
    world._orbitTarget = target || null;
    if (!world._orbit) {
      var startDist = world._camDistance ? world._camDistance.dist : 12;
      var st = { az: 0.6, el: 0.5, dist: startDist, dragging: false, px: 0, py: 0 };
      world._orbit = st;
      var canvas = world._canvas;
      if (canvas && canvas.addEventListener) {
        listen(world, canvas, 'pointerdown', function (e) {
          st.dragging = true; st.px = e.clientX || 0; st.py = e.clientY || 0;
        });
        listen(world, canvas, 'wheel', function (e) {
          st.dist += e.deltaY > 0 ? 1 : -1;
          if (st.dist < 2) st.dist = 2;
          if (st.dist > 80) st.dist = 80;
        });
      }
      listen(world, window, 'pointermove', function (e) {
        if (_hostPaused || !st.dragging) return;
        var cx = e.clientX || 0, cy = e.clientY || 0;
        st.az -= (cx - st.px) * 0.01;
        st.el -= (cy - st.py) * 0.01;
        if (st.el > 1.4) st.el = 1.4;
        if (st.el < -1.4) st.el = -1.4;
        st.px = cx; st.py = cy;
      });
      listen(world, window, 'pointerup', function () { st.dragging = false; });
    }
    updateOrbit(world);
  }
  function updateOrbit(world) {
    var st = world._orbit;
    if (!st || !world.camera || !world.camera.position) return;
    var t = world._orbitTarget;
    var tx = t && t.position ? t.position.x : 0;
    var ty = t && t.position ? t.position.y : 0;
    var tz = t && t.position ? t.position.z : 0;
    var ce = Math.cos(st.el), se = Math.sin(st.el);
    world.camera.position.set(
      tx + st.dist * ce * Math.sin(st.az),
      ty + st.dist * se,
      tz + st.dist * ce * Math.cos(st.az)
    );
    if (world.camera.lookAt) world.camera.lookAt(tx, ty, tz);
  }
  function thirdPersonCamera(world, obj, dist, height) {
    if (!world || !world.camera || !obj) return;
    if (!belongsToWorld(world, obj, 'third-camera-world', 'Usar a câmera em terceira pessoa')) return;
    usePerspectiveCamera(world);
    activateCameraMode(world, 'third-person');
    attachCameraToScene(world);
    world._tpObj = obj;
    var cd = world._camDistance;
    world._tpDist = typeof dist === 'number' ? dist : cd ? cd.dist : 6;
    world._tpHeight = typeof height === 'number' ? height : cd ? cd.height : 3;
    updateThirdPerson(world);
  }
  function updateThirdPerson(world) {
    var obj = world._tpObj;
    if (!obj || !obj.position || !world.camera || !world.camera.position) return;
    var yaw = obj.rotation ? obj.rotation.y : 0;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    world.camera.position.set(
      obj.position.x - fx * world._tpDist,
      obj.position.y + world._tpHeight,
      obj.position.z - fz * world._tpDist
    );
    if (world.camera.lookAt) world.camera.lookAt(obj.position.x, obj.position.y + 1, obj.position.z);
  }
  // "Câmera da cena ⟨W⟩: ⟨modo⟩ ⟨objeto⟩". O objeto pode faltar nos modos que não
  // precisam de alvo (de cima, isométrica e em volta ficam olhando o centro).
  function cameraMode(world, mode, obj) {
    if (!world || !world.camera) return;
    var target = obj || null;
    if (mode === 'cima') { topCamera(world, target); return; }
    if (mode === 'isometrica') { isometricCamera(world, target); return; }
    if (mode === 'em-volta') { orbitCamera(world, target); return; }
    if (!target) {
      warnOnce('camera-mode-object', 'Escolha o objeto que a câmera vai acompanhar.');
      return;
    }
    if (mode === 'primeira-pessoa') fpsCamera(world, target);
    else if (mode === 'longe') followCamera(world, target);
    else thirdPersonCamera(world, target);
  }
  // Distância e altura da câmera que segue (de trás, de longe e em volta).
  function cameraDistance(world, dist, height) {
    if (!world) return;
    var d = clamp(dist, 0.5, 500, 6);
    var h = clamp(height, -500, 500, 3);
    world._camDistance = { dist: d, height: h };
    if (world._cameraMode === 'third-person') { world._tpDist = d; world._tpHeight = h; }
    else if (world._cameraMode === 'follow') world._camFollow = { dx: 0, dy: h, dz: d };
    else if (world._cameraMode === 'orbit' && world._orbit) world._orbit.dist = d;
  }
  function cameraLookAt(world, obj) {
    if (!world || !world.camera || !obj || !obj.position) return;
    if (!belongsToWorld(world, obj, 'look-camera-world', 'Apontar a câmera')) return;
    activateCameraMode(world, 'manual');
    attachCameraToScene(world);
    if (world.camera.lookAt) world.camera.lookAt(obj.position.x, obj.position.y, obj.position.z);
  }
  function setFOV(world, deg) {
    if (!world || !world.camera) return;
    var cam = world.camera;
    if (typeof cam.fov === 'number') {
      cam.fov = clamp(deg, 10, 120, 60);
      if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
    } else if (typeof cam.zoom === 'number') {
      // Câmera ortográfica (isométrica/aérea) não tem FOV. "Lente" vira zoom:
      // 60 = normal, 30 = aproxima 2x (luneta), 120 = afasta. Antes era um no-op
      // silencioso e o bloco "Lente" não fazia nada nessas câmeras.
      cam.zoom = clamp(60 / clamp(deg, 10, 120, 60), 0.5, 6, 1);
      if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
    }
  }
  // Câmera de quem HOSPEDA o jogo (o Multiplayer acompanha o próprio herói): aplicada a cada
  // quadro POR CIMA do modo de câmera do projeto, sem mexer nele (modo, alvo, distância e câmera
  // da criança ficam como estão). Ao soltar, a pose de antes volta e o modo do projeto segue
  // valendo do próximo quadro em diante, como se nada tivesse acontecido.
  var _hostCameraTarget = null;
  function hostFollowCamera(world, obj, opts) {
    if (!world || world._disposed || !world.camera || !obj || !obj.position) return false;
    if (!belongsToWorld(world, obj, 'host-camera-world', 'A câmera de quem hospeda o jogo')) return false;
    opts = opts || {};
    var hold = world._hostCamera;
    if (!hold || hold.camera !== world.camera) {
      if (hold) releaseHostCamera(world);
      var cam = world.camera;
      hold = world._hostCamera = { camera: cam, position: cam.position.clone(), quaternion: cam.quaternion.clone() };
    }
    hold.target = obj;
    hold.distance = clamp(opts.distance, 0.5, 500, 7);
    hold.height = clamp(opts.height, -500, 500, 4);
    applyHostCamera(world);
    return true;
  }
  function releaseHostCamera(world) {
    var hold = world && world._hostCamera;
    if (!hold) return false;
    world._hostCamera = null;
    if (!world._disposed && world.camera === hold.camera) {
      hold.camera.position.copy(hold.position);
      hold.camera.quaternion.copy(hold.quaternion);
    }
    return true;
  }
  function applyHostCamera(world) {
    var hold = world._hostCamera;
    if (!hold || !hold.target || hold.target._szRemoved || world.camera !== hold.camera) return;
    var cam = hold.camera;
    var at = _hostCameraTarget || (_hostCameraTarget = new THREE.Vector3());
    hold.target.updateWorldMatrix(true, false);
    hold.target.getWorldPosition(at);
    var x = at.x, y = at.y, z = at.z;
    cam.position.set(x, y + hold.height, z + hold.distance);
    // Câmera pendurada num objeto do projeto (1ª pessoa): a pose vai no espaço do pai.
    if (cam.parent && cam.parent !== world.scene && cam.parent.worldToLocal) {
      cam.parent.updateWorldMatrix(true, false);
      cam.parent.worldToLocal(cam.position);
    }
    cam.lookAt(x, y, z);
  }
  function _updateCameras(world) {
    if (world._cameraMode === 'follow') updateFollow(world);
    else if (world._cameraMode === 'orbit') updateOrbit(world);
    else if (world._cameraMode === 'framed') placeFramedCamera(world);
    else if (world._cameraMode === 'third-person') updateThirdPerson(world);
    else if ((world._cameraMode === 'isometric' || world._cameraMode === 'top') && world._orthoFollow) {
      updateOrthoFollow(world);
    }
  }

  function animate(world, fn) {
    if (!world || !world.renderer || typeof fn !== 'function') return;
    if (!world._animationCallbacks) world._animationCallbacks = [];
    world._animationCallbacks.push(fn);
    if (world._animationLoopInstalled) return;
    world._animationLoopInstalled = true;
    // Delta-time: passa os segundos do último quadro p/ fn (callbacks de 0 args ignoram).
    world._lastT = 0;
    world.renderer.setAnimationLoop(function (t) {
      try {
        var now = typeof t === 'number' ? t : 0;
        var d = world._lastT ? (now - world._lastT) / 1000 : 0;
        if (d < 0) d = 0;
        if (d > 0.1) d = 0.1;
        world._dt = d;
        world._lastT = now;
        // Sonda de FPS do orçamento (entre 1,5 s e 4 s; abaixo de 45 passa ao nível leve).
        if (world._budget) world._budget.sample(d);
        // As regras de jogo andam com a cena ATUAL; com o jogo pausado (tela de início, fim
        // de jogo, recomeçando) os laços da criança esperam e a cena só é redesenhada.
        var ruled = world === _currentWorld();
        var waitingForScene = world._scenePending && !world._sceneHandle;
        /*__SZ_3D_INVESTIGAR_QUADRO__*/
        if (ruled) rules.beforeFrame(world.camera);
        // Carimbo do quadro: as consultas de mira/chão sincronizam as matrizes uma vez só.
        world._frame = (world._frame || 0) + 1;
        /*__SZ_GAME_3D_MULTIPLAYER_FRAME__*/
        if (!_paused && !_hostPaused && !waitingForScene) {
          // Cópia num array REAPROVEITADO (quem se remove ou se soma no meio não pula ninguém).
          var callbacks = world._callbackScratch || (world._callbackScratch = []);
          var source = world._animationCallbacks;
          callbacks.length = source.length;
          for (var ci = 0; ci < source.length; ci++) callbacks[ci] = source[ci];
          for (var i = 0; i < callbacks.length; i++) {
            try {
              callbacks[i](d);
            } catch (callbackError) {
              console.error('SZGame3D: erro em um bloco de animação. Esse bloco foi pausado:', callbackError);
              removeFromArray(world._animationCallbacks, callbacks[i]);
            }
            if (!world._animationLoopInstalled) return;
            if (_paused || _hostPaused) break;
          }
          if (ruled && !_paused && !_hostPaused) rules.step(d);
          if (!world._animationLoopInstalled) return;
        }
        _updateCameras(world);
        applyHostCamera(world);
        occludeImportedCamera(world);
        var frameDelta = _paused || _hostPaused || waitingForScene ? 0 : d;
        if (ruled) rules.afterFrame(world.camera, frameDelta);
        // Modelos do Molda: animação de cada objeto e pintura animada (pausado = congela).
        stepModelAnimations(world, frameDelta, now);
        updateImportedScene(world, frameDelta);
        world.renderer.render(world.scene, world.camera);
        // Fim do quadro: "apertou agora" vale só para o quadro do aperto.
        clearJustPressed();
      } catch (e) {
        console.error('SZGame3D: erro durante a animação:', e);
        world.renderer.setAnimationLoop(null);
        world._animationCallbacks = [];
        world._animationLoopInstalled = false;
      }
    });
  }

  // Libera GPU: para o loop e descarta geometrias/materiais/renderer.
  function dispose(world) {
    disposeWorld(world, false);
  }
  function disposeWorld(world, keepRenderer) {
    if (!world || world._disposed) return;
    world._disposed = true;
    /*__SZ_GAME_3D_MULTIPLAYER_WORLD_DISPOSED__*/
    disposeImportedScene(world);
    // Tira o mundo do registro mesmo que o descarte abaixo falhe.
    var idx = worlds.indexOf(world);
    if (idx !== -1) worlds.splice(idx, 1);
    noteSceneChange();
    removeWorldListeners(world);
    if (world._budget) try { world._budget.dispose(); } catch (e) {}
    var disposers = world._disposers || [];
    world._disposers = [];
    for (var di = 0; di < disposers.length; di++) try { disposers[di](); } catch (e) {}
    if (document && document.pointerLockElement === world._canvas && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }
    if (world._ownsCanvas && world._canvas && world._canvas.parentNode) {
      try { world._canvas.parentNode.removeChild(world._canvas); } catch (e) {}
    }
    if (world._ownsCanvas && world._styleRestore && document.body) {
      document.body.style.margin = world._styleRestore.margin;
      document.body.style.background = world._styleRestore.background;
      if (document.documentElement && document.documentElement.style) {
        document.documentElement.style.overflow = world._styleRestore.overflow;
      }
    }
    // Uma única travessia cobre primitivas, modelos e objetos internos dos kits.
    // Sets impedem descarte duplicado quando uma peça também aparece em _objects.
    var seen = { geometries: new Set(), materials: new Set() };
    disposeWorldAnimations(world);
    if (world.scene) disposeGroup(world.scene, false, seen, true);
    if (
      world.scene &&
      world.scene.background &&
      world.scene.background.isTexture &&
      world.scene.background.dispose
    ) {
      try { world.scene.background.dispose(); } catch (e) {}
    }
    if (world.renderer) {
      world.renderer.setAnimationLoop(null);
      world._animationCallbacks = [];
      world._animationLoopInstalled = false;
      if (!keepRenderer) {
        try { world.renderer.dispose(); } catch (e) {}
        // \`dispose()\` sozinho NÃO devolve o contexto WebGL ao navegador — é o
        // \`forceContextLoss()\` que libera o slot de GPU e evita a cena preta
        // depois de vários "Atualizar".
        try { world.renderer.forceContextLoss(); } catch (e) {}
      }
    }
    world._copyCount = 0;
  }

  // Descarta TODOS os mundos vivos — usado no fechamento/refresh da página.
  function disposeAll() {
    // Copia a lista: dispose() mexe no array original via splice.
    var pending = worlds.slice();
    var announce = !_disposedAll || pending.length > 0 || _announcedScene !== null;
    // Fim da execução: um recomeço ainda na fila (as regras o adiam para fora do quadro) não
    // roda a fábrica de novo, e a pausa do anfitrião acaba junto. Um runProject novo recomeça.
    _disposedAll = true;
    _executionEpoch++;
    _hostPaused = false;
    _quietScenes++;
    try { disposeEverything(pending); } finally {
      _quietScenes--;
      if (announce) emitLifecycle('dispose');
    }
  }
  function disposeEverything(pending) {
    for (var i = 0; i < pending.length; i++) {
      if (pending[i].renderer) pending[i].renderer.setAnimationLoop(null);
    }
    // Texturas são compartilhadas entre mundos (cache global) — libera aqui.
    if (_texCache) {
      for (var tk in _texCache) {
        if (_texCache[tk] && _texCache[tk].dispose) try { _texCache[tk].dispose(); } catch (e) {}
      }
      _texCache = null;
    }
    // Modelos .glb e céus .hdr parseados (cache global, como as texturas).
    // Liberar o cache enquanto os renderers ainda conservam suas propriedades GL.
    // Recomeçar a partida continua usando dispose(world), preservando os caches.
    disposeModelAssets();
    for (var wi = 0; wi < pending.length; wi++) {
      try { dispose(pending[wi]); } catch (e) {}
    }
    disposeAudio();
    if (rules) rules.dispose();
  }

  // ======================================================================
  // GENÉRICOS de grade/isométrico + Kit Travessia (atravessar a rua).
  // Mundo z-up (chão no plano XY, altura em Z). Escala: 1 tile = 1 unidade.
  // ======================================================================
  // tamanho do tile (unidade do mundo)
  var TS = 1;
  var MIN_TILE = -8;
  var MAX_TILE = 8;
  // 17
  var TILES_PER_ROW = MAX_TILE - MIN_TILE + 1;

  // Descarta recursivamente as geometrias/materiais de um grupo (higiene de GPU).
  function disposeGroup(group, disposeTextures, seen, forceGeometries) {
    if (!group) return;
    var visited = seen || { geometries: new Set(), materials: new Set() };
    function visit(o) {
      if (!o || o._szResourcesDisposed) return;
      o._szResourcesDisposed = true;
      // Ossos são do OBJETO (cada cópia tem os seus): a textura de ossos sai com ele.
      if (o.isSkinnedMesh && o.skeleton && o.skeleton.dispose) try { o.skeleton.dispose(); } catch (e0) {}
      // O mapa de sombra é da LUZ: com o renderer mantido no recomeçar, ficaria na GPU.
      if (o.isLight && o.shadow && o.shadow.dispose) try { o.shadow.dispose(); } catch (e1) {}
      if (o.geometry && o.geometry.dispose && !visited.geometries.has(o.geometry)) {
        visited.geometries.add(o.geometry);
        // Geometria de modelo .glb é do CACHE (compartilhada por todo objeto do mesmo
        // arquivo, em qualquer cena): quem a solta é o disposeAll, nunca um mundo.
        if (!(o.geometry.userData && o.geometry.userData.szCachedModel)) {
          disposeOwnedGeometry(o.geometry, !!forceGeometries);
        }
      }
      if (o.material) {
        var materials = o.material.length ? o.material : [o.material];
        for (var i = 0; i < materials.length; i++) {
          var m = materials[i];
          if (!m || visited.materials.has(m)) continue;
          visited.materials.add(m);
          var cachedMap = m.map && m.map.userData && m.map.userData.szCachedModel;
          if (disposeTextures && m.map && m.map.dispose && !cachedMap) try { m.map.dispose(); } catch (e2) {}
          if (o._szSharedMaterial && !forceGeometries) releaseShared(m);
          else disposeOwnedGeometry(m, !!forceGeometries);
        }
      }
    }
    if (group.traverse) group.traverse(visit);
    else {
      visit(group);
      var children = group.children || [];
      for (var ci = 0; ci < children.length; ci++) disposeGroup(children[ci], disposeTextures, visited, forceGeometries);
    }
  }

  // Câmera ortográfica isométrica (z-up), enquadrada pelo aspecto do canvas.
  function makeIsoCamera(canvas) {
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    // unidades visíveis na vertical
    var vs = 14;
    var ratio = w / h;
    var cam = new THREE.OrthographicCamera(
      (-vs * ratio) / 2, (vs * ratio) / 2, vs / 2, -vs / 2, 0.1, 1000
    );
    cam.up.set(0, 0, 1);
    cam.position.set(12, -12, 14);
    cam.lookAt(0, 0, 0);
    return cam;
  }
  // Câmera isométrica genérica no padrão Three.js (y = altura).
  function makeYUpIsoCamera(canvas) {
    var cam = makeIsoCamera(canvas);
    cam.up.set(0, 1, 0);
    cam.position.set(12, 12, 12);
    cam.lookAt(0, 0, 0);
    return cam;
  }
  function resizeIsoCamera(cam, w, h) {
    var vs = 14, ratio = w / h;
    cam.left = (-vs * ratio) / 2; cam.right = (vs * ratio) / 2;
    cam.top = vs / 2; cam.bottom = -vs / 2;
    if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
  }

  // Estado de grade por objeto (linha/coluna + fila de passos + animação).
  function gridData(obj) {
    if (!obj) return null;
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.grid) {
      obj.userData.grid = {
        row: 0, col: 0, queue: [], moving: false, t: 0, tile: TS,
        sx: 0, sy: 0, ex: 0, ey: 0, targetRot: 0, inner: null, wired: false,
        yUp: true
      };
    }
    return obj.userData.grid;
  }

  // Célula final após aplicar uma sequência de passos a partir de (row,col).
  function endCell(row, col, moves) {
    var r = row, c = col;
    for (var i = 0; i < moves.length; i++) {
      var d = moves[i];
      if (d === 'forward') r += 1;
      else if (d === 'backward') r -= 1;
      else if (d === 'left') c -= 1;
      else if (d === 'right') c += 1;
    }
    return { row: r, col: c };
  }

  // Posição válida? (borda do tabuleiro + árvore). Sem mundo Travessia = livre.
  function validCell(world, row, col) {
    var cs = world && world._crossing;
    if (!cs) return true;
    if (row < 0 || col < MIN_TILE || col > MAX_TILE) return false;
    var meta = cs.rowByIndex[row];
    if (meta && meta.type === 'forest' && meta.trees) {
      for (var i = 0; i < meta.trees.length; i++) if (meta.trees[i].tileIndex === col) return false;
    }
    return true;
  }

  // Enfileira um passo (valida contra borda/árvore quando há mundo Travessia).
  function enqueueMove(obj, dir, world) {
    var g = gridData(obj);
    if (!g) return;
    var end = endCell(g.row, g.col, g.queue.concat([dir]));
    if (!validCell(world, end.row, end.col)) return;
    g.queue.push(dir);
  }

  // Liga (uma vez por objeto) as setas do teclado à fila de passos.
  function wireGridKeys(obj, world) {
    var g = gridData(obj);
    if (!g || g.wired) return;
    g.wired = true;
    if (typeof window === 'undefined' || !window.addEventListener) return;
    listen(world, window, 'keydown', function (e) {
      if (_hostPaused) return;
      var dir =
        e.code === 'ArrowUp' ? 'forward'
        : e.code === 'ArrowDown' ? 'backward'
        : e.code === 'ArrowLeft' ? 'left'
        : e.code === 'ArrowRight' ? 'right'
        : null;
      if (dir) { if (e.preventDefault) e.preventDefault(); enqueueMove(obj, dir, world); }
    }, undefined, obj);
  }

  // Anima um passo em grade (lerp + saltinho + giro). Devolve true ao COMPLETAR.
  function animateStep(obj) {
    var g = gridData(obj);
    if (!g) return false;
    var inner = g.inner;
    if (!g.moving) {
      if (g.queue.length === 0) return false;
      var dir = g.queue[0];
      g.moving = true; g.t = 0;
      g.sx = g.col * g.tile; g.sy = g.row * g.tile;
      g.ex = g.sx; g.ey = g.sy;
      if (dir === 'left') g.ex -= g.tile;
      else if (dir === 'right') g.ex += g.tile;
      else if (dir === 'forward') g.ey += g.tile;
      else if (dir === 'backward') g.ey -= g.tile;
      g.targetRot =
        dir === 'forward' ? 0 : dir === 'left' ? Math.PI / 2 : dir === 'right' ? -Math.PI / 2 : Math.PI;
    }
    g.t = Math.min(1, g.t + 0.12 * frameScale(obj));
    obj.position.x = g.sx + (g.ex - g.sx) * g.t;
    var lift = Math.sin(g.t * Math.PI) * (g.tile * 0.35);
    if (g.yUp) {
      obj.position.z = g.sy + (g.ey - g.sy) * g.t;
      obj.position.y = lift;
      if (inner) inner.rotation.y = inner.rotation.y + (g.targetRot - inner.rotation.y) * g.t;
      else if (obj.rotation) obj.rotation.y = obj.rotation.y + (g.targetRot - obj.rotation.y) * g.t;
    } else {
      obj.position.y = g.sy + (g.ey - g.sy) * g.t;
      if (inner) inner.position.z = lift; else obj.position.z = lift;
      if (inner) inner.rotation.z = inner.rotation.z + (g.targetRot - inner.rotation.z) * g.t;
    }
    if (g.t >= 1) {
      g.moving = false;
      var done = g.queue.shift();
      if (done === 'forward') g.row += 1;
      else if (done === 'backward') g.row -= 1;
      else if (done === 'left') g.col -= 1;
      else if (done === 'right') g.col += 1;
      if (g.yUp) obj.position.y = 0;
      else if (inner) inner.position.z = 0;
      else obj.position.z = 0;
      return true;
    }
    return false;
  }

  // ---- Genéricos expostos ----
  function installOrthographicCamera(world, kind, followObj, factory, resizeCamera) {
    if (!world || !world.scene) return null;
    if (followObj && !belongsToWorld(world, followObj, kind + '-camera-world', 'Fazer a câmera seguir um objeto')) return null;
    activateCameraMode(world, kind);
    var current = world.camera;
    var cameraKind = current && current.userData ? current.userData.szCameraKind : null;
    var camera = current;
    if (cameraKind !== kind) {
      if (current && current.parent && current.parent.remove) current.parent.remove(current);
      camera = factory(world._canvas);
      camera.userData = camera.userData || {};
      camera.userData.szCameraKind = kind;
      // Guarda o deslocamento do molde (a posição inicial já é o offset em relação
      // ao alvo) para o "seguir" recompor a posição a cada quadro SEM parentear —
      // parentear herdaria a ROTAÇÃO do alvo e giraria a vista junto com ele.
      camera.userData.szCamOffset = {
        x: camera.position ? camera.position.x : 0,
        y: camera.position ? camera.position.y : 0,
        z: camera.position ? camera.position.z : 0
      };
    }
    world.camera = camera;
    world._resizeCamera = resizeCamera;
    // A câmera ortográfica fica SEMPRE na cena (nunca filha do alvo): quem segue
    // é o _updateCameras, copiando só a POSIÇÃO do alvo (nunca a rotação).
    attachCameraToScene(world);
    world._orthoFollow = followObj || null;
    if (world._orthoFollow) updateOrthoFollow(world);
    if (world._resize) world._resize();
    return camera;
  }
  // Recoloca a câmera ortográfica "que segue": posição do alvo + offset do molde.
  function updateOrthoFollow(world) {
    var target = world._orthoFollow;
    var cam = world.camera;
    if (!target || !target.position || !cam || !cam.position) return;
    var off = (cam.userData && cam.userData.szCamOffset) || { x: 0, y: 0, z: 0 };
    cam.position.set(target.position.x + off.x, target.position.y + off.y, target.position.z + off.z);
    if (cam.lookAt) cam.lookAt(target.position.x, target.position.y, target.position.z);
  }
  function isometricCamera(world, followObj) {
    installOrthographicCamera(world, 'isometric', followObj, makeYUpIsoCamera, resizeIsoCamera);
  }
  function gridPosition(obj, row, col) {
    if (!obj || !obj.position) return;
    var g = gridData(obj);
    g.yUp = true;
    g.row = row || 0; g.col = col || 0;
    obj.position.x = g.col * g.tile;
    obj.position.z = g.row * g.tile;
  }
  function gridMove(obj, dir) { enqueueMove(obj, dir, null); }
  function gridStep(obj) {
    if (!obj) return;
    wireGridKeys(obj, worldOf(obj));
    animateStep(obj);
  }
  // Faixa que dá a volta (esteira, trânsito): velocidade POR SEGUNDO.
  function moveAcross(group, speed, min, max) {
    if (!group || !group.length) return;
    var sp = perSecond(typeof speed === 'number' ? speed : 6);
    var lo = typeof min === 'number' ? min : -10;
    var hi = typeof max === 'number' ? max : 10;
    if (lo > hi) { var swap = lo; lo = hi; hi = swap; }
    for (var i = 0; i < group.length; i++) {
      var o = group[i];
      if (!o || !o.position) continue;
      o.position.x += sp * frameScale(o);
      if (sp >= 0 && o.position.x > hi) o.position.x = lo;
      else if (sp < 0 && o.position.x < lo) o.position.x = hi;
    }
  }
  // Caixa real do objeto no mundo; reaproveita a caixa "target" quando vem uma.
  // Peça de EFEITO de um modelo (nó com szSemCaixa nos extras do .glb, como o feixe de luz
  // de um farol) não entra: girando, ela faria a área de toque crescer e encolher, e o
  // encontro com o objeto começaria e acabaria sozinho. Sem peça marcada, é o setFromObject.
  // Por modelo montado (WeakMap: o userData é copiado por JSON nas cópias de grupo).
  var _partBox = null;
  var _noBoxByRoot = new WeakMap();
  function hasNoBoxParts(obj) {
    var s = obj && obj.userData && obj.userData.sz;
    var root = s && s.modelRoot;
    if (!root) return false;
    var known = _noBoxByRoot.get(root);
    if (known === undefined) {
      known = false;
      root.traverse(function (n) { if (n.userData && n.userData.szSemCaixa) known = true; });
      _noBoxByRoot.set(root, known);
    }
    return known;
  }
  // O objeto de um modelo nasce como um cubo de reserva do tamanho do lado MAIOR, e o modelo
  // carregado entra como filho dele. O cubo fica (é o objeto da criança), só sem tinta; montado
  // o modelo, a forma dele não conta mais: medida com ele, a área de toque do farol (5,3 de
  // altura) ia até o meio do cais, e o cubo do cenário (140) envolvia quem anda, que por
  // começar "dentro de um sólido" nunca era barrado pela pedra.
  function isModelReserve(o) {
    var s = o && o.userData && o.userData.sz;
    return !!(s && s.modelRoot);
  }
  function expandWithoutEffects(box, o) {
    if (o.userData && o.userData.szSemCaixa) return;
    o.updateWorldMatrix(false, false);
    var g = isModelReserve(o) ? null : o.geometry;
    if (g) {
      if (g.boundingBox === null) g.computeBoundingBox();
      if (!_partBox) _partBox = new THREE.Box3();
      _partBox.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(_partBox);
    }
    for (var i = 0; i < o.children.length; i++) expandWithoutEffects(box, o.children[i]);
  }
  function boxOf(obj, target) {
    var box = target || new THREE.Box3();
    if (!hasNoBoxParts(obj)) {
      if (!isModelReserve(obj)) return box.setFromObject(obj);
      // A régua de sempre (setFromObject) só dos filhos: o modelo e o que estiver preso nele.
      box.makeEmpty();
      obj.updateWorldMatrix(true, false);
      for (var i = 0; i < obj.children.length; i++) box.expandByObject(obj.children[i]);
      return box;
    }
    box.makeEmpty();
    expandWithoutEffects(box, obj);
    return box;
  }

  // ---- Modelos compostos do Kit Travessia (escala 1 tile = 1 unidade) ----
  function lambert(color, flat) {
    return new THREE.MeshLambertMaterial({ color: color, flatShading: flat !== false });
  }
  function part(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color));
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function makeWheel(x) { return part(0.28, 0.78, 0.28, '#333333', x, 0, 0.14); }
  function makeCar(direction, color) {
    var car = new THREE.Group();
    if (!direction || direction === 'left') car.rotation.z = Math.PI;
    car.add(part(1.42, 0.71, 0.36, color, 0, 0, 0.3));
    car.add(part(0.78, 0.57, 0.29, '#cccccc', -0.14, 0, 0.6));
    car.add(makeWheel(0.43));
    car.add(makeWheel(-0.43));
    return car;
  }
  function makeTruck(direction, color) {
    var truck = new THREE.Group();
    if (!direction || direction === 'left') truck.rotation.z = Math.PI;
    truck.add(part(1.66, 0.83, 0.83, '#b4c6fc', -0.36, 0, 0.6));
    truck.add(part(0.71, 0.71, 0.71, color, 0.83, 0, 0.48));
    truck.add(makeWheel(0.88));
    truck.add(makeWheel(0.12));
    truck.add(makeWheel(-0.83));
    return truck;
  }
  function makeTree(tileIndex, height) {
    var tree = new THREE.Group();
    tree.position.x = tileIndex * TS;
    tree.add(part(0.36, 0.36, 0.48, '#4d2926', 0, 0, 0.24));
    var crown = part(0.71, 0.71, height, '#7aa21d', 0, 0, height / 2 + 0.48);
    tree.add(crown);
    return tree;
  }
  function makeRowSection(color, isPlane) {
    var geo = isPlane
      ? new THREE.PlaneGeometry(TILES_PER_ROW * TS, TS)
      : new THREE.BoxGeometry(TILES_PER_ROW * TS, TS, 0.05);
    var m = new THREE.Mesh(geo, lambert(color, false));
    m.receiveShadow = true;
    return m;
  }
  function makeRowGround(rowIndex, kind) {
    var row = new THREE.Group();
    row.position.y = rowIndex * TS;
    var isRoad = kind === 'car' || kind === 'truck';
    var mid = makeRowSection(isRoad ? '#454a59' : '#baf455', isRoad);
    row.add(mid);
    var side = makeRowSection(isRoad ? '#393d49' : '#99c846', isRoad);
    side.position.x = -TILES_PER_ROW * TS;
    row.add(side);
    var side2 = makeRowSection(isRoad ? '#393d49' : '#99c846', isRoad);
    side2.position.x = TILES_PER_ROW * TS;
    row.add(side2);
    return row;
  }
  function makeCrosser(color) {
    var outer = new THREE.Group();
    var inner = new THREE.Group();
    var body = part(0.36, 0.36, 0.5, color || '#ffffff', 0, 0, 0.25);
    inner.add(body);
    inner.add(part(0.12, 0.12, 0.12, '#f0619a', 0, 0.06, 0.55));
    outer.add(inner);
    return { outer: outer, inner: inner };
  }

  function crossingState(world) {
    if (!world._crossing) {
      world._crossing = {
        tileSize: TS, minTile: MIN_TILE, maxTile: MAX_TILE,
        map: new THREE.Group(), rowByIndex: {}, nextRow: 1, player: null, gameOver: false
      };
      world.scene.add(world._crossing.map);
    }
    return world._crossing;
  }

  function setupCrossingLights(world) {
    // Fica com a luz de antes de 27/10/2026: a paleta foi feita para ela (a grama virava limão).
    var amb = new THREE.AmbientLight(0xffffff, 0.6);
    world.scene.add(amb);
    var dir = new THREE.DirectionalLight(0xffffff, 0.7);
    dir.position.set(-10, -10, 20);
    dir.up.set(0, 0, 1);
    dir.castShadow = true;
    if (dir.shadow && dir.shadow.camera) {
      dir.shadow.camera.left = -20; dir.shadow.camera.right = 20;
      dir.shadow.camera.top = 20; dir.shadow.camera.bottom = -20;
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 80;
      dir.shadow.normalBias = 0.05;
    }
    world.scene.add(dir);
    world._shadowSun = dir;
    applyShadowBudget(world);
    world._lightCount = Math.min(MAX_LIGHTS, (world._lightCount || 0) + 2);
  }

  // ---- Kit Travessia exposto ----
  function createCrossingScene(canvasId) {
    return setupCrossingCanvas(requireCanvas(canvasId));
  }
  function setupCrossingCanvas(canvas) {
    disposeWorldsUsingCanvas(canvas);
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    var camera = makeIsoCamera(canvas);
    var world = _setupWorld(canvas, w, h, {
      alpha: true, background: '#87ceeb', camera: camera,
      skipLights: true, resizeCamera: resizeIsoCamera
    });
    setupCrossingLights(world);
    crossingState(world);
    // linha de início (grama segura) na linha 0 + algumas atrás.
    for (var r = 0; r > -6; r--) world._crossing.map.add(makeRowGround(r, 'grass'));
    return world;
  }

  function createCrosser(world, opts) {
    if (!world || !world.scene) return null;
    opts = opts || {};
    var cs = crossingState(world);
    if (cs.player) {
      if (cs.player.parent && cs.player.parent.remove) cs.player.parent.remove(cs.player);
      unregisterObjectTree(world, cs.player);
      disposeGroup(cs.player, false);
      cs.player = null;
    }
    var built = makeCrosser(opts.color);
    world.scene.add(built.outer);
    attachWorld(built.outer, world);
    attachWorld(built.inner, world);
    registerPickable(world, built.outer);
    var g = gridData(built.outer);
    g.row = 0; g.col = 0; g.tile = TS; g.inner = built.inner; g.yUp = false;
    built.outer.position.set(0, 0, 0);
    cs.player = built.outer;
    // câmera segue o personagem (parenteada — translada junto, sem girar).
    if (world.camera) {
      if (world.camera.parent && world.camera.parent.remove) world.camera.parent.remove(world.camera);
      built.outer.add(world.camera);
    }
    return built.outer;
  }

  function crosserMove(obj, dir) {
    var g = gridData(obj);
    var world = g && g.world ? g.world : null;
    if (world && world._crossing && world._crossing.gameOver) return;
    enqueueMove(obj, dir, world);
  }

  function crosserStep(obj, world) {
    if (!obj || !world) return;
    if (!belongsToWorld(world, obj, 'crosser-step-world', 'Atualizar o personagem da travessia')) return;
    var cs = crossingState(world);
    var g = gridData(obj);
    // para o crosserMove validar
    g.world = world;
    if (cs.gameOver) return;
    wireGridKeys(obj, world);
    animateStep(obj);
    // estende o mapa à frente e descarta o que ficou muito atrás.
    if (g.row > cs.nextRow - 10) generateRows(world, 10);
    cullRows(world, g.row);
  }

  function crosserReset(obj, world) {
    if (!obj || !world) return;
    if (!belongsToWorld(world, obj, 'crosser-reset-world', 'Reiniciar a travessia')) return;
    var cs = crossingState(world);
    // limpa o mapa
    var ids = [];
    for (var key in cs.rowByIndex) if (cs.rowByIndex.hasOwnProperty(key)) ids.push(key);
    for (var i = 0; i < ids.length; i++) {
      var meta = cs.rowByIndex[ids[i]];
      if (meta && meta.group) { cs.map.remove(meta.group); disposeGroup(meta.group); }
    }
    cs.rowByIndex = {}; cs.nextRow = 1; cs.gameOver = false;
    var g = gridData(obj);
    g.row = 0; g.col = 0; g.queue = []; g.moving = false;
    obj.position.set(0, 0, 0);
    if (g.inner) { g.inner.position.z = 0; g.inner.rotation.z = 0; }
    generateRows(world, 20);
  }

  function buildRow(world, rowIndex, kind, direction, speed) {
    var cs = crossingState(world);
    var previous = cs.rowByIndex[rowIndex];
    if (previous && previous.group) {
      cs.map.remove(previous.group);
      disposeGroup(previous.group);
    } else if (Object.keys(cs.rowByIndex).length >= MAX_ROWS) {
      warnOnce('row-limit', 'o mapa já tem linhas suficientes; remova as antigas antes de criar outras.');
      return false;
    }
    var row = makeRowGround(rowIndex, kind);
    var meta = { type: kind, group: row, direction: direction, speed: speed, vehicles: [], trees: [] };
    if (kind === 'forest') {
      var used = {};
      var n = 4;
      for (var t = 0; t < n; t++) {
        var ti;
        var tries = 0;
        do { ti = THREE.MathUtils.randInt(MIN_TILE, MAX_TILE); tries++; } while (used[ti] && tries < 20);
        used[ti] = true;
        var heights = [0.5, 1, 1.4];
        var hgt = heights[Math.floor(Math.random() * heights.length)];
        meta.trees.push({ tileIndex: ti, height: hgt });
        row.add(makeTree(ti, hgt));
      }
    } else if (kind === 'car' || kind === 'truck') {
      var count = kind === 'truck' ? 2 : 3;
      var colors = ['#a52523', '#bdb638', '#78b14b'];
      for (var v = 0; v < count; v++) {
        var startTile = THREE.MathUtils.randInt(MIN_TILE, MAX_TILE);
        var col = colors[Math.floor(Math.random() * colors.length)];
        var mesh = kind === 'truck' ? makeTruck(direction, col) : makeCar(direction, col);
        mesh.position.x = startTile * TS;
        row.add(mesh);
        meta.vehicles.push({ ref: mesh });
      }
    }
    cs.rowByIndex[rowIndex] = meta;
    cs.map.add(row);
    if (rowIndex >= cs.nextRow) cs.nextRow = rowIndex + 1;
    return true;
  }

  function addRow(world, rowIndex, kind, direction, speed) {
    if (!world) return;
    var row = Math.floor(finite(rowIndex, 0));
    buildRow(world, row, kind, direction, positive(speed, 150, 10000));
  }

  function generateRows(world, count) {
    if (!world) return;
    var cs = crossingState(world);
    // Inclui 'grass' (fileira segura de descanso) para o mapa não ser só
    // obstáculo à frente — senão fica mais difícil que o pretendido.
    var kinds = ['grass', 'car', 'truck', 'forest'];
    var speeds = [125, 156, 188];
    var existing = Object.keys(cs.rowByIndex).length;
    var room = Math.max(0, MAX_ROWS - existing);
    var n = Math.min(room, Math.floor(clamp(count, 0, MAX_ROWS_PER_CALL, 20)));
    if (room === 0) warnOnce('row-limit', 'o mapa já tem linhas suficientes; as antigas serão removidas conforme o personagem avança.');
    for (var i = 0; i < n; i++) {
      var kind = kinds[Math.floor(Math.random() * kinds.length)];
      var direction = Math.random() < 0.5 ? 'right' : 'left';
      var speed = speeds[Math.floor(Math.random() * speeds.length)];
      buildRow(world, cs.nextRow, kind, direction, speed);
    }
  }

  // Remove (e descarta) linhas muito atrás do personagem — segura a GPU.
  function cullRows(world, playerRow) {
    var cs = world._crossing;
    if (!cs) return;
    var ids = [];
    for (var key in cs.rowByIndex) if (cs.rowByIndex.hasOwnProperty(key)) ids.push(key);
    for (var i = 0; i < ids.length; i++) {
      var idx = parseInt(ids[i], 10);
      if (idx < playerRow - 10) {
        var meta = cs.rowByIndex[ids[i]];
        if (meta && meta.group) { cs.map.remove(meta.group); disposeGroup(meta.group); }
        delete cs.rowByIndex[ids[i]];
      }
    }
  }

  function moveTraffic(world) {
    var cs = world && world._crossing;
    if (!cs || cs.gameOver) return;
    var begin = (MIN_TILE - 2) * TS;
    var end = (MAX_TILE + 2) * TS;
    for (var key in cs.rowByIndex) {
      if (!cs.rowByIndex.hasOwnProperty(key)) continue;
      var meta = cs.rowByIndex[key];
      if (!meta || (meta.type !== 'car' && meta.type !== 'truck')) continue;
      var step = (meta.speed || 150) / 42 / 60 * frameScale(world);
      for (var i = 0; i < meta.vehicles.length; i++) {
        var ref = meta.vehicles[i] && meta.vehicles[i].ref;
        if (!ref) continue;
        if (meta.direction === 'right') {
          ref.position.x = ref.position.x > end ? begin : ref.position.x + step;
        } else {
          ref.position.x = ref.position.x < begin ? end : ref.position.x - step;
        }
      }
    }
  }

  var _crossBoxA = null;
  var _crossBoxB = null;
  function crosserHit(obj, world) {
    var cs = world && world._crossing;
    if (!obj || !cs) return false;
    if (!belongsToWorld(world, obj, 'crosser-hit-world', 'Verificar uma batida na travessia')) return false;
    if (cs.gameOver) return true;
    var g = gridData(obj);
    if (!_crossBoxA) { _crossBoxA = new THREE.Box3(); _crossBoxB = new THREE.Box3(); }
    var pb = boxOf(obj, _crossBoxA);
    // Durante o pulo (hop) o boneco já se moveu para a faixa de destino, mas
    // g.row só avança quando o passo TERMINA (ver animateStep). Checar apenas
    // g.row deixaria o personagem ATRAVESSAR o carro ileso durante a animação.
    // Então, enquanto anda, testamos também a linha de destino do passo em curso.
    var nextRow = null;
    if (g.moving && g.queue.length) {
      var dir = g.queue[0];
      if (dir === 'forward') nextRow = g.row + 1;
      else if (dir === 'backward') nextRow = g.row - 1;
    }
    for (var r = 0; r < 2; r++) {
      var rowIndex = r === 0 ? g.row : nextRow;
      if (rowIndex === null) continue;
      var meta = cs.rowByIndex[rowIndex];
      if (!meta || (meta.type !== 'car' && meta.type !== 'truck')) continue;
      for (var i = 0; i < meta.vehicles.length; i++) {
        var ref = meta.vehicles[i] && meta.vehicles[i].ref;
        if (ref && pb.intersectsBox(boxOf(ref, _crossBoxB))) { cs.gameOver = true; return true; }
      }
    }
    return false;
  }

  function crosserRow(obj) {
    var g = gridData(obj);
    return g ? g.row : 0;
  }

  // ======================================================================
  // GENÉRICOS: câmera aérea + movimento circular + distância. E Kit Corrida.
  // ======================================================================
  function makeAerialCamera(canvas) {
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    // unidades visíveis na vertical (vê a pista inteira)
    var vs = 30;
    var ratio = w / h;
    var cam = new THREE.OrthographicCamera(
      (-vs * ratio) / 2, (vs * ratio) / 2, vs / 2, -vs / 2, 0.1, 2000
    );
    cam.up.set(0, 0, 1);
    cam.position.set(0, -16, 26);
    cam.lookAt(0, 0, 0);
    return cam;
  }
  // Câmera aérea genérica no chão X-Z (y = altura).
  function makeYUpAerialCamera(canvas) {
    var cam = makeAerialCamera(canvas);
    cam.up.set(0, 0, -1);
    cam.position.set(0, 26, 0);
    cam.lookAt(0, 0, 0);
    return cam;
  }
  function resizeAerialCamera(cam, w, h) {
    var vs = 30, ratio = w / h;
    cam.left = (-vs * ratio) / 2; cam.right = (vs * ratio) / 2;
    cam.top = vs / 2; cam.bottom = -vs / 2;
    if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
  }
  function topCamera(world, followObj) {
    installOrthographicCamera(world, 'top', followObj, makeYUpAerialCamera, resizeAerialCamera);
  }
  function circleData(obj) {
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.circle) obj.userData.circle = { angle: 0 };
    return obj.userData.circle;
  }
  function moveInCircle(obj, radius, speed) {
    if (!obj || !obj.position) return;
    var c = circleData(obj);
    var r = positive(radius, 7, 10000);
    var sp = deg(perSecond(finite(speed, 60)));
    c.angle += sp * frameScale(obj);
    obj.position.x = Math.cos(c.angle) * r;
    obj.position.z = Math.sin(c.angle) * r;
    if (obj.rotation) obj.rotation.y = -c.angle;
  }
  function distanceTo(a, b) {
    if (!a || !b || !a.position || !b.position) return 0;
    if (!shareWorld(a, b, 'distance-world', 'Calcular a distância entre objetos')) return Infinity;
    return Math.sqrt(
      (b.position.x - a.position.x) * (b.position.x - a.position.x) +
        (b.position.z - a.position.z) * (b.position.z - a.position.z)
    );
  }
  function distanceXY(a, b) {
    if (!a || !b || !a.position || !b.position) return Infinity;
    return Math.hypot(b.position.x - a.position.x, b.position.y - a.position.y);
  }
  function isNear(a, b, dist) {
    return distanceTo(a, b) < (typeof dist === 'number' ? dist : 1);
  }

  // ---- Kit Corrida (pista oval; carro nos trilhos; rivais; voltas) ----
  var RACE_INNER = 5, RACE_OUTER = 9, RACE_MID = 7, RACE_XS = 1.5;

  function raceState(world) {
    if (!world._race) {
      world._race = {
        group: new THREE.Group(), player: null, rivals: [],
        laps: 0, gameOver: false, totalAngle: 0, spawnElapsed: 0,
        midRx: RACE_MID * RACE_XS, midRy: RACE_MID
      };
      world.scene.add(world._race.group);
    }
    return world._race;
  }
  function placeOnTrack(rs, mesh, angle, clockwise, lane) {
    // "lane" desloca o raio (faixa interna/central/externa). Jogador = 0.
    var off = typeof lane === 'number' ? lane : 0;
    mesh.position.x = Math.cos(angle) * (rs.midRx + off * RACE_XS);
    mesh.position.y = Math.sin(angle) * (rs.midRy + off);
    if (mesh.rotation) mesh.rotation.z = angle + (clockwise ? -Math.PI / 2 : Math.PI / 2);
  }
  function flatRing(inner, outer, color, z) {
    var m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), lambert(color, false));
    m.scale.x = RACE_XS;
    m.position.z = z;
    m.receiveShadow = true;
    return m;
  }

  function createRaceScene(canvasId) {
    return setupRaceCanvas(requireCanvas(canvasId));
  }
  function setupRaceCanvas(canvas) {
    disposeWorldsUsingCanvas(canvas);
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    var camera = makeAerialCamera(canvas);
    var world = _setupWorld(canvas, w, h, {
      alpha: true, background: '#bfe3ff', camera: camera,
      skipLights: true, resizeCamera: resizeAerialCamera
    });
    setupCrossingLights(world);
    return world;
  }

  function createRaceTrack(world) {
    if (!world) return;
    var rs = raceState(world);
    if (rs.trackBuilt) return;
    rs.trackBuilt = true;
    var field = new THREE.Mesh(new THREE.PlaneGeometry(48, 34), lambert('#67C240', false));
    field.receiveShadow = true;
    rs.group.add(field);
    rs.group.add(flatRing(RACE_INNER, RACE_OUTER, '#546E90', 0.02));
    rs.group.add(flatRing(RACE_INNER, RACE_INNER + 0.15, '#E0FFFF', 0.03));
    rs.group.add(flatRing(RACE_OUTER - 0.15, RACE_OUTER, '#E0FFFF', 0.03));
    var spots = [[14, 8], [16, -7], [-15, 9], [-16, -8], [0, 12], [10, -11], [-9, -11]];
    var heights = [0.5, 1, 1.4];
    for (var i = 0; i < spots.length; i++) {
      var t = makeTree(0, heights[i % heights.length]);
      t.position.x = spots[i][0];
      t.position.y = spots[i][1];
      rs.group.add(t);
    }
  }

  function createRaceCar(world, opts) {
    if (!world || !world.scene) return null;
    opts = opts || {};
    var rs = raceState(world);
    if (rs.player) {
      rs.group.remove(rs.player);
      unregisterObjectTree(world, rs.player);
      disposeGroup(rs.player, false);
      rs.player = null;
    }
    var car = makeCar('right', opts.color || '#ef2d56');
    rs.group.add(car);
    attachWorld(car, world);
    registerPickable(world, car);
    rs.player = car;
    rs.totalAngle = 0; rs.laps = 0;
    if (!car.userData) car.userData = {};
    car.userData.laps = 0; car.userData.throttle = 'normal';
    placeOnTrack(rs, car, Math.PI, false);
    return car;
  }

  function raceStep(car, world) {
    if (!car || !world) return;
    if (!belongsToWorld(world, car, 'race-step-world', 'Atualizar o carro da corrida')) return;
    var rs = raceState(world);
    if (rs.gameOver) return;
    rs.player = car;
    if (!car.userData) car.userData = {};
    var base = 0.012;
    var accel = keys.ArrowUp || car.userData.throttle === 'accelerate';
    var brake = keys.ArrowDown || car.userData.throttle === 'decelerate';
    var sp = accel ? base * 2 : brake ? base * 0.4 : base;
    rs.totalAngle += sp * frameScale(world);
    placeOnTrack(rs, car, Math.PI + rs.totalAngle, false);
    var laps = Math.floor(rs.totalAngle / (Math.PI * 2));
    rs.laps = laps;
    car.userData.laps = laps;
  }

  function raceControl(car, mode) {
    if (!car) return;
    var world = worldOf(car);
    if (world && world._race && world._race.gameOver) return;
    if (!car.userData) car.userData = {};
    car.userData.throttle = mode || 'normal';
  }

  function runRivals(world) {
    if (!world) return;
    var rs = raceState(world);
    if (rs.gameOver) return;
    // Faixas SÓ nos lados (interna/externa), nunca na central (0) do jogador:
    // separação lateral >= 1.7 > 1.4 (raio de batida), então o rival passa
    // ao lado sem batida inevitável. O jogador corre livre na faixa central.
    var lanes = [-1.7, 1.7];
    rs.spawnElapsed = (rs.spawnElapsed || 0) + (world._dt > 0 ? world._dt : 1 / 60);
    var MAX_RIVALS = 6;
    if (rs.rivals.length < MAX_RIVALS && rs.spawnElapsed >= 2.5) {
      rs.spawnElapsed -= 2.5;
      var isTruck = Math.random() < 0.4;
      var colors = ['#a52523', '#ef2d56', '#0ad3ff', '#ff9f1c'];
      var col = colors[Math.floor(Math.random() * colors.length)];
      var mesh = isTruck ? makeTruck('right', col) : makeCar('right', col);
      attachWorld(mesh, world);
      rs.group.add(mesh);
      rs.rivals.push({
        mesh: mesh,
        angle: Math.random() * Math.PI * 2,
        speed: 0.006 + Math.random() * 0.012,
        // Mesmo sentido do jogador (clockwise=false): sem rivais de frente,
        // não existe mais a batida inevitável.
        cw: false,
        lane: lanes[Math.floor(Math.random() * lanes.length)]
      });
    }
    for (var i = 0; i < rs.rivals.length; i++) {
      var rv = rs.rivals[i];
      rv.angle += (rv.cw ? -rv.speed : rv.speed) * frameScale(world);
      placeOnTrack(rs, rv.mesh, rv.angle, rv.cw, rv.lane);
    }
  }

  function raceHit(car, world) {
    if (!car || !world) return false;
    if (!belongsToWorld(world, car, 'race-hit-world', 'Verificar uma batida na corrida')) return false;
    var rs = raceState(world);
    if (rs.gameOver) return true;
    for (var i = 0; i < rs.rivals.length; i++) {
      if (rs.rivals[i] && distanceXY(car, rs.rivals[i].mesh) < 1.4) {
        rs.gameOver = true;
        return true;
      }
    }
    return false;
  }

  function raceLaps(car) {
    return car && car.userData && typeof car.userData.laps === 'number' ? car.userData.laps : 0;
  }

  function raceReset(car, world) {
    if (!world) return;
    if (car && !belongsToWorld(world, car, 'race-reset-world', 'Reiniciar a corrida')) return;
    var rs = raceState(world);
    for (var i = 0; i < rs.rivals.length; i++) {
      var m = rs.rivals[i] && rs.rivals[i].mesh;
      if (m) { rs.group.remove(m); disposeGroup(m); }
    }
    rs.rivals = []; rs.gameOver = false; rs.totalAngle = 0; rs.laps = 0; rs.spawnElapsed = 0;
    if (car) {
      placeOnTrack(rs, car, Math.PI, false);
      if (!car.userData) car.userData = {};
      car.userData.laps = 0; car.userData.throttle = 'normal';
    }
  }

  // ======================================================================
  // GENÉRICOS de movimento/física SEM lib (cair com tombo, deslizar, girar)
  // + Kit Empilhar (Stack). Mundo y-up: empilha em +Y, gravidade -Y.
  // ======================================================================
  // aceleração da gravidade por quadro (queda livre)
  var FALL_G = -0.012;

  // Estado de queda por objeto (lazy): velocidade + giro (tombo).
  function fallData(obj) {
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.szFall) {
      obj.userData.szFall = {
        vx: (Math.random() - 0.5) * 0.06, vy: 0, vz: (Math.random() - 0.5) * 0.06,
        rx: (Math.random() - 0.5) * 0.08, rz: (Math.random() - 0.5) * 0.08
      };
    }
    return obj.userData.szFall;
  }
  // Integra 1 quadro de queda livre + giro. Devolve true quando some da tela.
  function integrateFall(obj) {
    if (!obj || !obj.position) return true;
    var f = fallData(obj);
    var scale = frameScale(obj);
    f.vy += FALL_G * scale;
    obj.position.x += f.vx * scale; obj.position.y += f.vy * scale; obj.position.z += f.vz * scale;
    if (obj.rotation) { obj.rotation.x += f.rx * scale; obj.rotation.z += f.rz * scale; }
    return obj.position.y < -24;
  }
  // GENÉRICO: solta o objeto em queda livre, girando, até sumir (gravidade).
  function fall(obj) {
    if (!obj || !obj.position || obj._szRemoved) return;
    if (integrateFall(obj)) {
      var world = worldOf(obj);
      if (world) removeObject(world, obj);
      else {
        if (!markObjectTreeOnce(obj, '_szRemoved')) return;
        if (obj.parent && obj.parent.remove) obj.parent.remove(obj);
        disposeGroup(obj);
      }
    }
  }
  // GENÉRICO: vaivém num eixo entre min e max (plataformas, patrulha).
  function slideData(obj) {
    if (!obj.userData) obj.userData = {};
    if (!obj.userData.szSlide) obj.userData.szSlide = { dir: 1 };
    return obj.userData.szSlide;
  }
  function slideBetween(obj, axis, min, max, speed) {
    if (!obj || !obj.position) return;
    var ax = axis === 'y' ? 'y' : axis === 'z' ? 'z' : 'x';
    var lo = typeof min === 'number' ? min : -5;
    var hi = typeof max === 'number' ? max : 5;
    if (lo > hi) { var t = lo; lo = hi; hi = t; }
    var sp = perSecond(finite(speed, 3)) * frameScale(obj);
    var s = slideData(obj);
    obj.position[ax] += sp * s.dir;
    if (obj.position[ax] >= hi) { obj.position[ax] = hi; s.dir = -1; }
    else if (obj.position[ax] <= lo) { obj.position[ax] = lo; s.dir = 1; }
  }
  // GENÉRICO: rotação contínua num eixo (moedas, hélices, planetas), em graus por segundo.
  function spin(obj, axis, speed) {
    if (!obj || !obj.rotation) return;
    var ax = axis === 'x' ? 'x' : axis === 'z' ? 'z' : 'y';
    obj.rotation[ax] += deg(perSecond(finite(speed, 120))) * frameScale(obj);
  }

  // ---- Kit Empilhar (torre de blocos; câmera iso que sobe) ----
  // altura de cada andar
  var STACK_H = 1;
  // largura/profundidade inicial
  var STACK_W0 = 3;
  // velocidade que o bloco do topo desliza
  var STACK_SPEED = 0.07;
  // de onde o bloco entra (no eixo que desliza)
  var STACK_START = 10;
  // passou disso sem soltar = errou
  var STACK_LIMIT = 10;

  // Câmera ortográfica isométrica y-up (igual à referência: olha p/ 0,0,0).
  function makeStackCamera(canvas) {
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    var width = 10;
    var height = width / (w / h);
    var cam = new THREE.OrthographicCamera(
      width / -2, width / 2, height / 2, height / -2, 0, 100
    );
    cam.position.set(4, 4, 4);
    cam.lookAt(0, 0, 0);
    return cam;
  }
  function resizeStackCamera(cam, w, h) {
    var width = 10, height = width / (w / h);
    cam.left = width / -2; cam.right = width / 2;
    cam.top = height / 2; cam.bottom = height / -2;
    if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
  }
  function stackState(world) {
    if (!world._stack) {
      world._stack = {
        world: world, group: new THREE.Group(), layers: [], overhangs: [],
        moving: null, score: 0, gameOver: false
      };
      world.scene.add(world._stack.group);
    }
    return world._stack;
  }
  function layerColor(n) {
    return new THREE.Color('hsl(' + ((30 + n * 4) % 360) + ', 100%, 50%)');
  }
  function stackBox(st, x, y, z, width, depth, color) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(width, STACK_H, depth), lambert(color, false));
    mesh.position.set(x, y, z);
    st.group.add(mesh);
    return attachWorld(mesh, st.world);
  }
  // Adiciona um andar; direction 'x'/'z' = bloco que desliza, null = base/fixo.
  function addStackLayer(st, x, z, width, depth, direction) {
    if (st.layers.length >= MAX_STACK_LAYERS) {
      st.gameOver = true;
      warnOnce('stack-limit', 'a torre atingiu o limite seguro de ' + MAX_STACK_LAYERS + ' andares.');
      return null;
    }
    var y = STACK_H * st.layers.length;
    var mesh = stackBox(st, x, y, z, width, depth, layerColor(st.layers.length));
    var layer = { mesh: mesh, width: width, depth: depth, direction: direction || null };
    st.layers.push(layer);
    st.moving = direction ? layer : st.moving;
    return layer;
  }
  function createStackScene(canvasId) {
    return setupStackCanvas(requireCanvas(canvasId));
  }
  function setupStackCanvas(canvas) {
    disposeWorldsUsingCanvas(canvas);
    var w = canvasDimension(canvas, 'width', 480);
    var h = canvasDimension(canvas, 'height', 360);
    var camera = makeStackCamera(canvas);
    var world = _setupWorld(canvas, w, h, {
      alpha: true, background: '#fbe7c6', camera: camera,
      skipLights: true, resizeCamera: resizeStackCamera
    });
    var scene = world.scene;
    // Luzes y-up (a setupCrossingLights é z-up): ambiente + direcional como a referência.
    scene.add(new THREE.AmbientLight(0xffffff, LIGHT_AMBIENT));
    var dir = new THREE.DirectionalLight(0xffffff, LIGHT_SUN);
    dir.position.set(10, 20, 0);
    scene.add(dir);
    world._lightCount = Math.min(MAX_LIGHTS, (world._lightCount || 0) + 2);
    return world;
  }
  function createStackTower(world) {
    if (!world) return;
    var st = stackState(world);
    if (st.layers.length > 0) {
      warnOnce('stack-already-built', 'a torre já foi montada; use recomeçar para reconstruí-la.');
      return;
    }
    // fundação (fixa)
    addStackLayer(st, 0, 0, STACK_W0, STACK_W0, null);
    // 1º bloco deslizante
    addStackLayer(st, -STACK_START, 0, STACK_W0, STACK_W0, 'x');
    st.score = 0; st.gameOver = false;
  }
  // O bloco do topo inteiro vira sobra e cai (errou o encaixe).
  function stackMiss(st) {
    var lay = st.layers[st.layers.length - 1];
    if (lay && st.moving === lay) {
      st.overhangs.push(lay.mesh);
      st.layers.pop();
      st.moving = null;
    }
    st.gameOver = true;
  }
  function stackStep(world) {
    if (!world) return;
    var st = stackState(world);
    if (!st.gameOver && st.moving) {
      var ax = st.moving.direction;
      st.moving.mesh.position[ax] += STACK_SPEED * frameScale(world);
      if (st.moving.mesh.position[ax] > STACK_LIMIT) stackMiss(st);
    }
    // Câmera sobe junto com a torre (sem re-olhar: a referência só translada em Y).
    var targetY = 4 + STACK_H * Math.max(0, st.layers.length - 2);
    if (world.camera && world.camera.position.y < targetY) {
      world.camera.position.y = Math.min(targetY, world.camera.position.y + STACK_SPEED * frameScale(world));
    }
    // Sobras caindo (física manual).
    for (var i = st.overhangs.length - 1; i >= 0; i--) {
      if (integrateFall(st.overhangs[i])) {
        st.group.remove(st.overhangs[i]); disposeGroup(st.overhangs[i]);
        st.overhangs.splice(i, 1);
      }
    }
  }
  function stackDrop(world) {
    if (!world) return;
    var st = stackState(world);
    if (st.gameOver || !st.moving) return;
    var top = st.layers[st.layers.length - 1];
    var prev = st.layers[st.layers.length - 2];
    if (!prev) return;
    // 'x' ou 'z'
    var dir = top.direction;
    var size = dir === 'x' ? top.width : top.depth;
    var delta = top.mesh.position[dir] - prev.mesh.position[dir];
    var overhangSize = Math.abs(delta);
    var overlap = size - overhangSize;
    if (overlap <= 0) { stackMiss(st); return; }
    // Corta o bloco do topo para o tamanho do encaixe.
    if (dir === 'x') top.width = overlap; else top.depth = overlap;
    top.mesh.scale[dir] = overlap / size;
    top.mesh.position[dir] -= delta / 2;
    top.direction = null;
    st.moving = null;
    // Sobra (parte cortada) cai.
    var shift = (overlap / 2 + overhangSize / 2) * (delta < 0 ? -1 : 1);
    var ox = dir === 'x' ? top.mesh.position.x + shift : top.mesh.position.x;
    var oz = dir === 'z' ? top.mesh.position.z + shift : top.mesh.position.z;
    var ow = dir === 'x' ? overhangSize : top.width;
    var od = dir === 'z' ? overhangSize : top.depth;
    st.overhangs.push(stackBox(st, ox, top.mesh.position.y, oz, ow, od, layerColor(st.layers.length - 1)));
    // Próximo bloco: eixo oposto, tamanho do corte, entrando do início.
    var nextDir = dir === 'x' ? 'z' : 'x';
    var nx = nextDir === 'x' ? -STACK_START : top.mesh.position.x;
    var nz = nextDir === 'z' ? -STACK_START : top.mesh.position.z;
    addStackLayer(st, nx, nz, top.width, top.depth, nextDir);
    st.score = st.layers.length - 2;
  }
  function stackScore(world) {
    var st = world && world._stack;
    return st ? st.score : 0;
  }
  function stackGameOver(world) {
    var st = world && world._stack;
    return st ? !!st.gameOver : false;
  }
  function stackReset(world) {
    if (!world) return;
    var st = stackState(world);
    for (var i = st.layers.length - 1; i >= 0; i--) {
      st.group.remove(st.layers[i].mesh); disposeGroup(st.layers[i].mesh);
    }
    for (var j = st.overhangs.length - 1; j >= 0; j--) {
      st.group.remove(st.overhangs[j]); disposeGroup(st.overhangs[j]);
    }
    st.layers = []; st.overhangs = []; st.moving = null; st.score = 0; st.gameOver = false;
    if (world.camera) { world.camera.position.set(4, 4, 4); world.camera.lookAt(0, 0, 0); }
    createStackTower(world);
  }

  function handlePageHide(event) {
    // Uma página guardada no bfcache volta com o mesmo contexto JavaScript.
    // Descartar o WebGL aqui deixaria a cena perdida ao navegar de volta.
    if (event && event.persisted) {
      clearKeys();
      return;
    }
    disposeAll();
  }

  // Auto-registro: não dependemos de GC preguiçoso nem de o host chamar dispose.
  // pagehide definitivo e beforeunload liberam GPU, áudio e listeners.
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', disposeAll);
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearKeys();
    });
  }

  // ---- Ciclo de vida para quem hospeda o jogo (a prévia, o Multiplayer) ----
  // A cena vigente é a última cena viva ("_currentWorld"); uma cena descartada sai de "worlds" e
  // nunca volta. Avisos para "onLifecycle(fn)", sempre fora das chamadas de quem escuta (fila):
  // - 'scene': a cena vigente mudou fora de um recomeço (criada, trocada ou descartada pelo
  //   projeto); juntado numa microtarefa, um aviso por mudança;
  // - 'restart': o recomeço terminou (a fábrica rodou de novo, mesmo que tenha falhado); a cena
  //   do evento é a nova, ou null se a fábrica falhou antes de criar uma;
  // - 'pause' e 'resume': a pausa do anfitrião ("pause()"/"resume()"), separada do fim de jogo e
  //   da tela de início da criança; pausar solta as teclas e congela laços, regras e animações;
  // - 'dispose': tudo foi descartado ("disposeAll").
  var _hostPaused = false;
  var _lifecycleListeners = [];
  var _lifecycleQueue = [];
  var _lifecycleBusy = false;
  var _announcedScene = null;
  var _sceneCheckQueued = false;
  var _quietScenes = 0;
  var _disposedAll = false;
  var _executionEpoch = 0;
  function currentScene() { return _currentWorld(); }
  function onLifecycle(fn) {
    if (typeof fn !== 'function') return function () {};
    var entry = { fn: fn };
    _lifecycleListeners.push(entry);
    return function () { removeFromArray(_lifecycleListeners, entry); };
  }
  function emitLifecycle(type) {
    _lifecycleQueue.push(type);
    if (_lifecycleBusy) return;
    _lifecycleBusy = true;
    try {
      while (_lifecycleQueue.length) {
        var next = _lifecycleQueue.shift();
        var event = Object.freeze({ type: next, scene: currentScene() });
        if (next !== 'pause' && next !== 'resume') _announcedScene = event.scene;
        var listeners = _lifecycleListeners.slice();
        for (var i = 0; i < listeners.length; i++) {
          if (_lifecycleListeners.indexOf(listeners[i]) === -1) continue;
          try { listeners[i].fn(event); } catch (e) {
            try { console.error('SZGame3D: erro em quem acompanha o ciclo de vida do jogo:', e); } catch (e2) {}
          }
        }
      }
    } finally {
      _lifecycleBusy = false;
    }
  }
  function noteSceneChange() {
    if (_quietScenes > 0 || _sceneCheckQueued) return;
    _sceneCheckQueued = true;
    Promise.resolve().then(function () {
      _sceneCheckQueued = false;
      if (_quietScenes > 0) return;
      if (currentScene() !== _announcedScene) emitLifecycle('scene');
    });
  }
  function pause() {
    if (_hostPaused) return;
    _hostPaused = true;
    clearKeys();
    emitLifecycle('pause');
  }
  function resume() {
    if (!_hostPaused) return;
    _hostPaused = false;
    clearKeys();
    emitLifecycle('resume');
  }
  function isPaused() { return _hostPaused; }

  // ---- Partida: a fábrica do projeto roda de novo a cada "Recomeçar" ----
  var _paused = false;
  /*__SZ_3D_INVESTIGAR__*/
  var _projectFactory = null;
  function _runFactory() {
    _paused = false;
    try { _projectFactory(); } catch (e) { warn('erro em "Ao iniciar": ' + e); }
  }
  function runProject(fn) {
    if (typeof fn !== 'function') {
      warn('o projeto precisa de uma função de início');
      return;
    }
    var previousExecution = _projectFactory !== null;
    _projectFactory = fn;
    _executionEpoch++;
    // Discard any rule-level restart reservation owned by the previous execution. The first run
    // has none, and rules written by hand before runProject belong to it and must stay.
    if (previousExecution) rules.reset();
    _disposedAll = false;
    _runFactory();
  }
  // O recomeçar de verdade (as regras o chamam FORA do quadro): descarta as cenas, os
  // objetos, os laços e os listeners da partida e roda a fábrica outra vez. Caches (texturas,
  // modelos, sons carregados) ficam: são do documento, não da partida.
  function _restartNow() {
    // Depois do descarte geral não há o que recomeçar (o pedido ficou na fila das regras).
    if (_disposedAll) return;
    // Um aviso só, no fim: as cenas que saem e a que entra não avisam 'scene' no meio.
    _quietScenes++;
    try { restartWorlds(); } finally {
      _quietScenes--;
      emitLifecycle('restart');
    }
  }
  function restartWorlds() {
    /*__SZ_GAME_3D_MULTIPLAYER_RESET__*/
    var pending = worlds.slice();
    var renderers = new Map();
    _restartRenderers = renderers;
    for (var i = 0; i < pending.length; i++) {
      var world = pending[i], keep = !world._ownsCanvas && !!world.renderer;
      if (keep) renderers.set(world._canvas, world.renderer);
      try { disposeWorld(world, keep); } catch (e) {}
    }
    clearKeys();
    _secondTimers = Object.create(null);
    try { stopMusic(); } catch (e) {}
    // A pintura animada do Molda volta ao 1º quadro (o cache de modelos fica).
    models.resetFlipbooks();
    rules.reset();
    try {
      if (_projectFactory) _runFactory();
      else _paused = false;
    } finally {
      _restartRenderers = null;
      renderers.forEach(function (renderer) {
        try { renderer.dispose(); } catch (e) {}
        try { renderer.forceContextLoss(); } catch (e) {}
      });
    }
  }
  function restart() { rules.restart(); }

  /*__SZ_GAME_RULES_3D_RUNTIME__*/

  var rules = createSzGameRules({
    canvas: function () { var w = _currentWorld(); return w ? w._canvas : null; },
    pause: function () { _paused = true; },
    resume: function () { _paused = false; },
    restart: _restartNow,
    defer: function (work) {
      var epoch = _executionEpoch;
      setTimeout(function () { if (epoch === _executionEpoch && !_disposedAll) work(); }, 0);
    },
    warn: warnOnce,
    // Contagem, piscar e encostar andam no quadro: sem "A cada quadro" a cena liga um vazio.
    wake: function () {
      var w = _currentWorld();
      if (w && !w._szRulesTick) { w._szRulesTick = true; animate(w, function () {}); }
    },
    // A mesma régua do "encostando em algum do grupo": a caixa REAL de cada objeto.
    touching: function (obj, group, out) {
      out.length = 0;
      _ruleOne.length = 1;
      for (var i = 0; i < group.length; i++) {
        var other = group[i];
        if (!other || other === obj || other._szRemoved) continue;
        _ruleOne[0] = other;
        if (hitAny(obj, _ruleOne)) out.push(other);
      }
      return out;
    },
    wireClick: function () {
      var w = _currentWorld();
      if (!w || w._szClickWired || !w._canvas) return;
      w._szClickWired = true;
      ensurePick(w);
      listen(w, w._canvas, 'pointerdown', function (e) {
          if (_hostPaused) return;
          if (typeof e.button === 'number' && e.button !== 0) return;
        var rect = w._canvas.getBoundingClientRect ? w._canvas.getBoundingClientRect() : null;
        if (rect && typeof e.clientX === 'number') {
          w._mouse.x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
          w._mouse.y = -((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
        }
        rules.click(pickAtMouse(w));
      });
    }
  });
  var _ruleOne = [];

  /*__SZ_GAME_3D_PLATFORM_RUNTIME__*/

  /*__SZ_GAME_3D_MODEL_ASSETS_RUNTIME__*/

  /*__SZ_GAME_3D_PRESENTATION_RUNTIME__*/
  /*__SZ_GAME_3D_SCENE_RUNTIME__*/

  window.SZGame3D = {
    createPlatformScene: createPlatformScene,
    setStageTheme: setStageTheme,
    createHero: createHero,
    loadStage: loadStage,
    clearStage: clearStage,
    stageReset: stageReset,
    stageStep: stageStep,
    shootFire: shootFire,
    sideCamera: sideCamera,
    onStageEvent: onStageEvent,
    stageValue: stageValue,
    setStageNumber: setStageNumber,
    heroIs: heroIs,
    stageIs: stageIs,
    runProject: runProject,
    restart: restart,
    pause: pause,
    resume: resume,
    isPaused: isPaused,
    currentScene: currentScene,
    onLifecycle: onLifecycle,
    createPresentationLayer: createPresentationLayer,
    hostFollowCamera: hostFollowCamera,
    releaseHostCamera: releaseHostCamera,
    hudText: rules.hudText,
    addScore: rules.addScore,
    score: rules.score,
    setLife: rules.setLife,
    hurt: rules.hurt,
    heal: rules.heal,
    lifeOf: rules.lifeOf,
    onLifeOver: rules.onLifeOver,
    setScreenText: rules.setScreenText,
    endGame: rules.endGame,
    afterSeconds: rules.afterSeconds,
    startTimer: rules.startTimer,
    timeLeft: rules.timeLeft,
    stopTimer: rules.stopTimer,
    onTimerEnd: rules.onTimerEnd,
    randomBetween: rules.randomBetween,
    randomChance: rules.randomChance,
    cameraShake: rules.cameraShake,
    blink: rules.blink,
    onKey: rules.onKey,
    onClickObject: rules.onClickObject,
    onCanvasClick: rules.onCanvasClick,
    onTouchGroup: rules.onTouchGroup,
    onEnterRegion: rules.onEnterRegion,
    createScene: createScene,
    createFullscreenScene: createFullscreenScene,
    setBackground: setBackground,
    setCameraPosition: setCameraPosition,
    createBox: createBox,
    createSphere: createSphere,
    createBlock: createBlock,
    setPosition: setPosition,
    setRotation: setRotation,
    setScale: setScale,
    setQuaternion: setQuaternion,
    getQuaternion: getQuaternion,
    setScaleXYZ: setScaleXYZ,
    setVelocity: setVelocity,
    applyGravity: applyGravity,
    jump: jump,
    topDown: topDown, walkArea: walkArea, walkAnimations: walkAnimations, onTouch: onTouch, frameScene: frameScene,
    controlWithKeys: controlWithKeys,
    keyDown: keyDown,
    keyPressed: keyPressed,
    collides: collides,
    hitAny: hitAny,
    createGroup: createGroup,
    spawnEnemy: spawnEnemy,
    updateGroup: updateGroup,
    updateGroupNoGravity: updateGroupNoGravity,
    pruneOffscreen: pruneOffscreen,
    forEachInGroup: forEachInGroup,
    countGroup: countGroup,
    removeFromGroup: removeFromGroup,
    clearGroup: clearGroup,
    everySeconds: everySeconds,
    everySecondsLoop: everySecondsLoop,
    gridPosition: gridPosition,
    gridStep: gridStep,
    gridMove: gridMove,
    moveAcross: moveAcross,
    createCrossingScene: createCrossingScene,
    createCrosser: createCrosser,
    crosserMove: crosserMove,
    crosserStep: crosserStep,
    crosserReset: crosserReset,
    addRow: addRow,
    generateRows: generateRows,
    moveTraffic: moveTraffic,
    crosserHit: crosserHit,
    crosserRow: crosserRow,
    moveInCircle: moveInCircle,
    distanceTo: distanceTo,
    isNear: isNear,
    createRaceScene: createRaceScene,
    createRaceTrack: createRaceTrack,
    createRaceCar: createRaceCar,
    raceStep: raceStep,
    raceControl: raceControl,
    runRivals: runRivals,
    raceHit: raceHit,
    raceLaps: raceLaps,
    raceReset: raceReset,
    fall: fall,
    slideBetween: slideBetween,
    spin: spin,
    createStackScene: createStackScene,
    createStackTower: createStackTower,
    stackDrop: stackDrop,
    stackStep: stackStep,
    stackReset: stackReset,
    stackScore: stackScore,
    stackGameOver: stackGameOver,
    getPos: getPos,
    getRot: getRot,
    getScale: getScale,
    getVel: getVel,
    getSpeed: getSpeed,
    isMoving: isMoving,
    dt: dt,
    moveBy: moveBy,
    rotateBy: rotateBy,
    moveTowards: moveTowards,
    lookAtObject: lookAtObject,
    lookAtPoint: lookAtPoint,
    moveForward: moveForward,
    faceVelocity: faceVelocity,
    angleTo: angleTo,
    pickAtMouse: pickAtMouse,
    pointerOver: pointerOver,
    aimAhead: aimAhead,
    onGround: onGround,
    groundHeight: groundHeight,
    body: body,
    stepBody: stepBody,
    setSolid: setSolid,
    platformerControls: platformerControls,
    classicPlatformer: classicPlatformer,
    fpsControls: fpsControls,
    resolveCollision: resolveCollision,
    forEachHit: forEachHit,
    hitIs: hitIs,
    carryRiders: carryRiders,
    passUnder: passUnder,
    setObjectValue: setObjectValue,
    objectValue: objectValue,
    cameraMode: cameraMode,
    cameraDistance: cameraDistance,
    cameraLookAt: cameraLookAt,
    setFOV: setFOV,
    createCylinder: createCylinder,
    createCapsule: createCapsule,
    createCone: createCone,
    createPlane: createPlane,
    createTorus: createTorus,
    createModel: createModel,
    addToModel: addToModel,
    setColor: setColor,
    setOpacity: setOpacity,
    setMaterial: setMaterial,
    setTexture: setTexture,
    paintPattern: paintPattern,
    noShadow: noShadow,
    setVisible: setVisible,
    remove: removeObject,
    addAmbientLight: addAmbientLight,
    addSunLight: addSunLight,
    addPointLight: addPointLight,
    setFog: setFog,
    setSky: setSky,
    skyPhoto: skyPhoto,
    loadScene: loadScene,
    sceneStart: sceneStart,
    createModelFile: createModelFile,
    playAnimation: playAnimation,
    stopAnimation: stopAnimation,
    animationDone: animationDone,
    setShadows: setShadows,
    spawnCopy: spawnCopy,
    pruneArea: pruneArea,
    playNote: playNote,
    playEffect: playEffect,
    loadSound: loadSound,
    playSound: playSound,
    stopSound: stopSound,
    playMusic: playMusic,
    stopMusic: stopMusic,
    setSoundVolume: setSoundVolume,
    animate: animate,
    dispose: dispose,
    disposeAll: disposeAll,
    THREE: THREE
  };
  /*__SZ_GAME_3D_MULTIPLAYER_HOST__*/
})();`

/**
 * O Kit Plataforma entra por substituição, do mesmo jeito que o Jogo 3D Avançado
 * compõe os seus subsistemas: o fragmento roda DENTRO da IIFE e enxerga tudo que
 * o runtime principal já definiu, sem criar outro global nem outro import.
 */
/**
 * A aba Investigar e a medida no Jogo 3D (`../three3dInvestigation.ts`): a pausa é a `_paused`
 * das regras; o laço que conta é o da cena atual (`ruled`), fora da espera da cena.
 */
const GAME_3D_INVESTIGATION: ThreeInvestigationEngine = {
  inspector: 'game-3d:investigar',
  ...PAUSED_FLAG_ENGINE,
  frameGuard: 'ruled',
  plays: '!_paused && !_hostPaused && !waitingForScene',
  frameRenderer: 'world.renderer',
  renderer: '(_currentWorld() || {}).renderer',
  scene: '(_currentWorld() || {}).scene',
}

/**
 * Os ganchos privados da variante Multiplayer (`multiplayerHost.ts`, Etapa 3): cada um entra no
 * lugar do seu marcador. Sem eles (o jogo individual, a exportação, as cópias Pro), a LINHA inteira
 * de cada marcador sai e o texto é exatamente o de sempre. Este módulo não importa os ganchos:
 * quem os passa é a variante (`multiplayerRuntime.ts`).
 */
export interface GameThreeDNativeHostHooks {
  readonly declare: string
  readonly created: string
  readonly removed: string
  readonly worldDisposed: string
  readonly frame: string
  readonly reset: string
  readonly rendererTry: string
  readonly rendererCatch: string
  readonly host: string
}

export const GAME_3D_MULTIPLAYER_MARKERS: Readonly<
  Record<keyof GameThreeDNativeHostHooks, string>
> = Object.freeze({
  declare: '/*__SZ_GAME_3D_MULTIPLAYER_DECLARE__*/',
  created: '/*__SZ_GAME_3D_MULTIPLAYER_CREATED__*/',
  removed: '/*__SZ_GAME_3D_MULTIPLAYER_REMOVED__*/',
  worldDisposed: '/*__SZ_GAME_3D_MULTIPLAYER_WORLD_DISPOSED__*/',
  frame: '/*__SZ_GAME_3D_MULTIPLAYER_FRAME__*/',
  reset: '/*__SZ_GAME_3D_MULTIPLAYER_RESET__*/',
  rendererTry: '/*__SZ_GAME_3D_MULTIPLAYER_RENDERER_TRY__*/',
  rendererCatch: '/*__SZ_GAME_3D_MULTIPLAYER_RENDERER_CATCH__*/',
  host: '/*__SZ_GAME_3D_MULTIPLAYER_HOST__*/',
})

function withGameThreeDMultiplayer(
  source: string,
  hooks: GameThreeDNativeHostHooks | null,
): string {
  let result = source
  for (const key of Object.keys(
    GAME_3D_MULTIPLAYER_MARKERS,
  ) as (keyof GameThreeDNativeHostHooks)[]) {
    const marker = GAME_3D_MULTIPLAYER_MARKERS[key].replace(/[/*]/g, (char) => `\\${char}`)
    const line = new RegExp(`^[ \\t]*${marker}\\n`, 'gm')
    if ((result.match(line) ?? []).length !== 1)
      throw new Error(`o runtime do Jogo 3D precisa de UM marcador do Multiplayer: ${key}`)
    result = result.replace(line, () => (hooks ? hooks[key] : ''))
  }
  return result
}

function composeGameThreeDRuntime(
  platformSource: string,
  sceneSource: string = gameThreeDSceneRuntimeSource,
  investigate = false,
  multiplayer: GameThreeDNativeHostHooks | null = null,
): string {
  return compactOfficialRuntimeSource(
    withThreeRenderBudgetRuntime(
      withGameRules3DRuntime(
        withThreeModelsRuntime(
          withThreeInvestigation(
            withGameThreeDMultiplayer(gameThreeDRuntimeBase, multiplayer),
            investigate ? GAME_3D_INVESTIGATION : null,
          )
            .replace('  /*__SZ_GAME_3D_SCENE_RUNTIME__*/', () => sceneSource)
            // Funções como substituto: um `$&`/`$'` no fragmento seria lido como padrão.
            .replace('  /*__SZ_GAME_3D_PLATFORM_RUNTIME__*/', () => platformSource)
            // Modelos .glb e céu .hdr (lote 7 do Molda): mesmo mecanismo, outro fragmento. O
            // fragmento traz o marcador do carregador compartilhado (`three3dModelsRuntime.ts`).
            .replace(
              '  /*__SZ_GAME_3D_MODEL_ASSETS_RUNTIME__*/',
              () => gameThreeDModelAssetsRuntimeSource,
            )
            // A camada de apresentação de quem hospeda o jogo (MP-36): mesmo mecanismo.
            .replace(
              '  /*__SZ_GAME_3D_PRESENTATION_RUNTIME__*/',
              () => gameThreeDPresentationRuntimeSource,
            ),
        ),
        sceneSource !== gameThreeDSceneAbsentRuntimeSource,
      ),
    ),
    // Sem crase no runtime composto: a indentação sai do payload sem mudar texto nenhum.
    { trimIndent: true },
  ).replace(
    // O contexto da partida (`managedProjectRun`): listeners e timers do código gerado morrem a
    // cada "Recomeçar", antes de a fábrica rodar de novo. Entra DEPOIS da compactação: é o
    // `toString()` de uma função do pacote, e no build minificado o esbuild escreve template
    // literals ali (a compactação com trimIndent recusaria a crase).
    "import * as THREE from 'three';\n",
    (line) => `${line}${compactOfficialRuntimeSource(buildProjectRunContextRuntime())}\n`,
  )
}

/**
 * O que entra no lugar do Kit Plataforma quando o código do projeto não usa nenhum método dele
 * (lote 14 do review 3D, P2; a detecção é `platformKitVariant.ts`). A API pública
 * (`window.SZGame3D`) aponta para os métodos do kit pelo nome, então eles continuam
 * declarados, todos no mesmo substituto: se um dia a detecção errar, o jogo para com um recado
 * claro em vez de um ReferenceError no carregamento. A lista é a de `platformCodec.ts`.
 */
const PLATFORM_KIT_ABSENT_SOURCE = [
  '  function setupPlatformCanvas() { return platformKitAbsent(); }',
  '  function platformKitAbsent() {',
  "    throw new Error('SZGame3D: o Kit Plataforma não foi carregado neste jogo.');",
  '  }',
  `  var ${GAME_3D_PLATFORM_KIT_METHODS.map((name) => `${name} = platformKitAbsent`).join(', ')};`,
].join('\n')

/** O runtime COMPLETO: o que `loadBootstrapScript()` sem contexto injeta e os harnesses leem. */
export const gameThreeDRuntime = composeGameThreeDRuntime(gameThreeDPlatformRuntimeSource)

/** O runtime sem o Kit Plataforma (~33 mil caracteres a menos), para quem não usa o kit. */
export const gameThreeDRuntimeWithoutPlatform = composeGameThreeDRuntime(PLATFORM_KIT_ABSENT_SOURCE)

const composedByVariant = new Map<string, string>([
  ['', gameThreeDRuntime],
  [GAME_3D_WITHOUT_PLATFORM_VARIANT, gameThreeDRuntimeWithoutPlatform],
])

/**
 * O runtime de uma variante de `gameThreeDRuntimeVariant` (`sceneVariant.ts`): cada parte da
 * chave tira um fragmento que o projeto não usa (`sem-kit-plataforma`, `sem-cenario-molda`).
 * Composto uma vez por variante.
 */
export function gameThreeDRuntimeForVariant(variant: string): string {
  const cached = composedByVariant.get(variant)
  if (cached !== undefined) return cached
  const composed = composeGameThreeDRuntimeForVariant(variant, null)
  composedByVariant.set(variant, composed)
  return composed
}

/**
 * A mesma variante com os ganchos da apresentação nativa do Multiplayer (`multiplayerRuntime.ts`,
 * que guarda o cache). Com `null`, é o runtime individual.
 */
export function composeGameThreeDRuntimeForVariant(
  variant: string,
  multiplayer: GameThreeDNativeHostHooks | null,
): string {
  const parts = new Set(variant.split('+'))
  return composeGameThreeDRuntime(
    parts.has(GAME_3D_WITHOUT_PLATFORM_VARIANT)
      ? PLATFORM_KIT_ABSENT_SOURCE
      : gameThreeDPlatformRuntimeSource,
    parts.has(GAME_3D_WITHOUT_SCENE_VARIANT)
      ? gameThreeDSceneAbsentRuntimeSource
      : gameThreeDSceneRuntimeSource,
    parts.has(THREE_INVESTIGATION_VARIANT),
    multiplayer,
  )
}
