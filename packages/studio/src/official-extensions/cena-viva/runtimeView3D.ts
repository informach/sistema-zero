/**
 * A vista 3D da Cena Viva (prancha P2), injetada na casca (`runtimeStage.ts`): uma mesa com o
 * chão em casas (as mesmas 6 × 4 do palco 2D, para o mesmo programa valer nos dois palcos), vista
 * de um ângulo fixo, como o guia pede para a faixa Faísca (sem câmera livre). Os personagens de
 * imagem (artes prontas e desenhos do Pinta) ficam em pé na casa, sempre de frente; as peças do
 * Molda entram pelo carregador de modelos compartilhado dos runtimes 3D (`createSzModels`, no
 * marcador `__SZ_THREE_MODELS_RUNTIME__`), assentadas no chão da casa.
 *
 * Roda dentro do script de MÓDULO da variante 3D: `THREE` vem do `import` no topo do runtime
 * (`runtime.ts`), resolvido pelo importmap que só esta variante pede (`esmImportsByVariant`).
 *
 * Coordenadas: a coluna anda em +x e a linha em +z; a casa (c, l) tem o centro em
 * (c − 3 + 0,5; 0; l − 2 + 0,5). O chão fica em y = 0.
 *
 * Regras do texto: JS ES5, SEM crase nem interpolação. Comentários de linha inteira com //.
 */
export const cenaView3DSource = `
  /** A7: a casa ocupada recusa e o personagem treme um instante (menos movimento: nada). */
  function shake(a, t) {
    var p = (t - (a.treme || -1e9)) / 350;
    return p < 1 && !STILL ? Math.sin(p * 40) * 10 * (1 - p) : 0;
  }

  var W = 1180, H = 600;
  var VIEW = { kind: '3d' };
  var V = { lados: {}, renderer: null, scene: null, camera: null, board: null, tiles: [], items: {}, ring: null, overlay: null, octx: null, particles: [], disposed: false, cancelRecovery: null, sceneKey: '', lightKey: '' };
  var warned = {};
  function warn(message) { try { console.warn('[Cena Viva] ' + message); } catch (e) { /* sem console */ } }
  function warnOnce(key, message) { if (warned[key]) return; warned[key] = true; warn(message || key); }

  /*__SZ_THREE_MODELS_RUNTIME__*/
  var models = createSzModels({
    THREE: THREE,
    warn: warn,
    warnOnce: warnOnce,
    assets: MODELS3D,
    fallbackNote: '; a peça fica de fora do palco',
    isDisposed: function () { return V.disposed; },
    // Quantos modelos ainda estão chegando: o executor dos objetivos espera chegar a zero.
    trackPending: function (promise) {
      window.__szModelosPendentes = (window.__szModelosPendentes || 0) + 1;
      promise.then(function () { window.__szModelosPendentes -= 1; });
    },
    getRenderer: function () { return V.renderer; },
    getScene: function () { return V.scene; },
    getCamera: function () { return V.camera; }
  });

  // O lado de onde a câmera olha a mesa (45 graus): as peças do Molda viram para ela.
  var AZIMUTH = Math.PI / 4;
  // Quanto a peça do Molda gira para o lado em que olha.
  var TURN = 0.6;
  function cellCenter(col, row) { return { x: col - COLS / 2 + 0.5, z: row - ROWS / 2 + 0.5 }; }

  // As cores das cenas prontas: as duas cores do chão em casas e a da borda (a prancha P2 é o campo).
  var SCENES = {
    'pronta:praia': { a: 0xf3d9a0, b: 0xe6c788, edge: 0xcaa865 },
    'pronta:floresta': { a: 0x8fd27a, b: 0x7bc566, edge: 0x5aa84a },
    'pronta:noite': { a: 0x3d4f8a, b: 0x334379, edge: 0x24305e }
  };
  var FIELD = { a: 0x8fd27a, b: 0x7bc566, edge: 0x5aa84a };

  function createViewRenderer(canvas) {
    // O Three registra a restauração antes de inicializar a GPU. Se o contexto se perder no
    // construtor, não existe renderer para descartar: seus listeners parciais precisam sair.
    // Só observamos este canvas durante a construção síncrona; no sucesso eles ficam intactos.
    var listeners = [], add = canvas.addEventListener;
    var ownAdd = Object.getOwnPropertyDescriptor(canvas, 'addEventListener');
    canvas.addEventListener = function (type, listener, options) {
      listeners.push([type, listener, options]);
      return add.call(canvas, type, listener, options);
    };
    try {
      return new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    } catch (error) {
      listeners.forEach(function (entry) { canvas.removeEventListener(entry[0], entry[1], entry[2]); });
      throw error;
    } finally {
      if (ownAdd) Object.defineProperty(canvas, 'addEventListener', ownAdd);
      else delete canvas.addEventListener;
    }
  }

  function viewContextLost(canvas) {
    try {
      var context = canvas.getContext('webgl2');
      return !!(context && context.isContextLost());
    } catch (e) { return false; }
  }
  // Uma restauração real, por até três segundos, autoriza UMA nova construção no mesmo canvas.
  // O próximo turno evita inscrever callbacks novos no evento que encerrou a tentativa anterior.
  function waitForViewContext(canvas, restored, failed) {
    var active = true, retry = null, deadline = null;
    function cancel() {
      if (!active) return;
      active = false;
      clearTimeout(deadline);
      if (retry !== null) clearTimeout(retry);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restore);
      if (V.cancelRecovery === cancel) V.cancelRecovery = null;
    }
    function lost(event) { if (active) event.preventDefault(); }
    function restore() {
      if (!active || retry !== null) return;
      clearTimeout(deadline);
      canvas.removeEventListener('webglcontextrestored', restore);
      retry = setTimeout(function () {
        if (!active || V.disposed) return;
        cancel();
        restored();
      }, 0);
    }
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restore);
    deadline = setTimeout(function () { cancel(); if (!V.disposed) failed(); }, 3000);
    V.cancelRecovery = cancel;
  }

  function viewBuild(box) {
    var canvas = el('canvas', veste('__tela', 'display:block;max-width:100%;max-height:100%;aspect-ratio:1180/600;touch-action:none'), box);
    canvas.id = 'tela';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Palco');
    // A festa do fim (e o escuro sobre um cenário do Pinta) desenha por cima, num canvas 2D que não
    // recebe toque. Metade do tamanho por dentro: a capa escolhe o maior canvas, que é o do palco.
    V.overlay = el('canvas', 'position:absolute;pointer-events:none', box);
    V.overlay.width = W / 2;
    V.overlay.height = H / 2;
    V.octx = V.overlay.getContext('2d');
    V.octx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    var unavailable = false;
    function showUnavailable(error) {
      if (V.disposed || unavailable) return;
      unavailable = true;
      warn('este aparelho não desenha 3D: ' + error);
      // Sem WebGL: um aviso para o adulto, em vez de um palco escuro e calado.
      var notice = el('div', veste('__sem3d', 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#cbd4e8;font-weight:800;font-size:18px;text-align:center;padding:24px'), box);
      notice.setAttribute('role', 'alert');
      notice.textContent = 'Este aparelho não mostra a mesa 3D. O programa continua o mesmo no palco 2D.';
    }
    function construct(retrying) {
      if (V.disposed) return;
      try { V.renderer = createViewRenderer(canvas); }
      catch (error) {
        if (!retrying && viewContextLost(canvas)) {
          waitForViewContext(canvas, function () { construct(true); }, function () { showUnavailable(error); });
        } else showUnavailable(error);
        return;
      }
      finishViewBuild(canvas, box);
    }
    construct(false);
    return canvas;
  }
  function finishViewBuild(canvas, box) {
    V.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    V.renderer.setSize(W, H, false);
    V.scene = new THREE.Scene();
    // Câmera fixa, de cima e de lado (isométrica): a mesa inteira à vista, sem girar nem aproximar.
    var viewH = 4.9, viewW = viewH * W / H;
    V.camera = new THREE.OrthographicCamera(-viewW / 2, viewW / 2, viewH / 2, -viewH / 2, 0.1, 100);
    var elevation = Math.PI / 6, azimuth = AZIMUTH, distance = 30;
    V.camera.position.set(
      distance * Math.cos(elevation) * Math.sin(azimuth),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(azimuth)
    );
    V.camera.lookAt(0, 0.35, 0);
    V.ambient = new THREE.AmbientLight(0xffffff, 1.6);
    V.sun = new THREE.DirectionalLight(0xffffff, 1.5);
    V.sun.position.set(-4, 10, 6);
    V.scene.add(V.ambient);
    V.scene.add(V.sun);
    buildBoard();
    // A casa do escolhido (parado): uma moldura amarela chapada no chão, grossa como a do 2D.
    var frame = new THREE.Shape();
    frame.moveTo(-0.48, -0.48); frame.lineTo(0.48, -0.48); frame.lineTo(0.48, 0.48); frame.lineTo(-0.48, 0.48); frame.lineTo(-0.48, -0.48);
    var hole = new THREE.Path();
    hole.moveTo(-0.39, -0.39); hole.lineTo(-0.39, 0.39); hole.lineTo(0.39, 0.39); hole.lineTo(0.39, -0.39); hole.lineTo(-0.39, -0.39);
    frame.holes.push(hole);
    var frameGeometry = new THREE.ShapeGeometry(frame);
    frameGeometry.rotateX(-Math.PI / 2);
    V.ring = new THREE.Mesh(frameGeometry, new THREE.MeshBasicMaterial({ color: 0xffc02e, side: THREE.DoubleSide }));
    var glow = new THREE.PlaneGeometry(0.9, 0.9);
    glow.rotateX(-Math.PI / 2);
    V.ring.add(new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ color: 0xffc02e, transparent: true, opacity: 0.16, depthWrite: false })));
    V.ring.visible = false;
    V.scene.add(V.ring);
    // A7 e F6 como no 2D: a casa de destino do arraste (branca, vermelha se ocupada) e o rastro.
    var spot = new THREE.PlaneGeometry(0.86, 0.86);
    spot.rotateX(-Math.PI / 2);
    V.alvo = new THREE.Mesh(spot, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    V.alvo.add(new THREE.Mesh(frameGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    V.alvo.visible = false;
    V.scene.add(V.alvo);
    V.dots = [];
    // A camada segue o canvas: a fileira de baixo entra depois e muda o tamanho e o lugar dele.
    if (typeof ResizeObserver === 'function') {
      V.observer = new ResizeObserver(placeOverlay);
      V.observer.observe(canvas);
      V.observer.observe(box);
    }
    window.addEventListener('resize', placeOverlay);
  }
  function placeOverlay() {
    if (!V.renderer || !V.overlay) return;
    var c = V.renderer.domElement, box = c.parentNode.getBoundingClientRect(), r = c.getBoundingClientRect();
    V.overlay.style.left = (r.left - box.left) + 'px';
    V.overlay.style.top = (r.top - box.top) + 'px';
    V.overlay.style.width = r.width + 'px';
    V.overlay.style.height = r.height + 'px';
  }

  function buildBoard() {
    V.board = new THREE.Group();
    // As casas encostadas (sem vão), como o chão liso do palco 2D: quem divide é a grade tracejada.
    var geometry = new THREE.BoxGeometry(1, 0.14, 1);
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var tile = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0xffffff }));
        var at = cellCenter(c, r);
        tile.position.set(at.x, -0.07, at.z);
        tile.userData.szCell = { col: c, row: r };
        V.tiles.push(tile);
        V.board.add(tile);
      }
    }
    var base = new THREE.Mesh(new THREE.BoxGeometry(COLS + 0.2, 0.2, ROWS + 0.2), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    base.position.y = -0.2;
    V.base = base;
    V.board.add(base);
    V.board.add(dashedGrid());
    V.scene.add(V.board);
  }

  // A grade tracejada branca do palco 2D (drawGrid de runtimeView2D.ts), deitada na mesa: um
  // traço é um retângulo fino no chão (a linha do WebGL tem sempre 1 px), tudo numa malha só.
  function dashedGrid() {
    var points = [], DASH = 0.07, GAP = 0.07, HALF = 0.016, Y = 0.004;
    function dash(x1, z1, x2, z2) {
      var horizontal = z1 === z2, a = horizontal ? x1 : z1, b = horizontal ? x2 : z2;
      for (var t = a; t < b - 0.001; t += DASH + GAP) {
        var e = Math.min(t + DASH, b);
        var q = horizontal
          ? [t, z1 - HALF, e, z1 - HALF, e, z1 + HALF, t, z1 + HALF]
          : [x1 - HALF, t, x1 + HALF, t, x1 + HALF, e, x1 - HALF, e];
        points.push(q[0], Y, q[1], q[2], Y, q[3], q[4], Y, q[5], q[0], Y, q[1], q[4], Y, q[5], q[6], Y, q[7]);
      }
    }
    var x0 = -COLS / 2, z0 = -ROWS / 2, edge = 0.03;
    for (var c = 1; c < COLS; c++) dash(x0 + c, z0, x0 + c, -z0);
    for (var r = 1; r < ROWS; r++) dash(x0, z0 + r, -x0, z0 + r);
    dash(x0 + edge, z0 + edge, -x0 - edge, z0 + edge);
    dash(x0 + edge, -z0 - edge, -x0 - edge, -z0 - edge);
    dash(x0 + edge, z0 + edge, x0 + edge, -z0 - edge);
    dash(-x0 - edge, z0 + edge, -x0 - edge, -z0 - edge);
    var grid = new THREE.BufferGeometry();
    grid.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    var lines = new THREE.Mesh(grid, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    lines.raycast = function () {};
    // A grade é do chão: sem isto ela entrava depois das figuras e riscava o rosto delas.
    lines.renderOrder = -1;
    return lines;
  }

  /** O céu e o chão da cena atual (as prontas por cor; um desenho do Pinta vira o fundo). */
  function paintScene() {
    var key = P.scene + '|' + (P.light ? 1 : 0);
    if (key === V.sceneKey) return;
    V.sceneKey = key;
    var look = SCENES[P.scene] || FIELD;
    var dim = P.light ? 1 : 0.45;
    function tint(hex) { return new THREE.Color(hex).multiplyScalar(dim); }
    // O chão liso, na cor da cena (o xadrez forte saiu: quem marca as casas é a grade).
    V.tiles.forEach(function (tile) {
      var cell = tile.userData.szCell;
      tile.material.color.copy(tint(look.a)).lerp(tint(look.b), (cell.col + cell.row) % 2 === 0 ? 0 : 0.35);
    });
    V.base.material.color.copy(tint(look.edge)).multiplyScalar(0.85);
    V.ambient.intensity = P.light ? 1.6 : 0.6;
    V.sun.intensity = P.light ? 1.5 : 0.4;
    var handle = !SCENES[P.scene] && imageUrl(P.scene) ? picture(P.scene, 1, 1024) : null;
    V.pictureBackground = false;
    if (handle && pictureReady(P.scene, 1, handle)) {
      V.scene.background = handle.texture;
      V.pictureBackground = true;
    } else {
      // Em volta da mesa, o mesmo azul-escuro do painel do palco (canvas de 15/12/2026).
      V.scene.background = new THREE.Color(0x1b2547);
      // O desenho do fundo ainda está chegando: pinta de novo quando chegar.
      if (handle) V.sceneKey = '';
    }
  }

  // ---------------------------------------------------------------- figuras e peças
  var pictures = {};
  /** A figura (arte pronta ou desenho do Pinta, no quadro pedido) como textura de um canvas. */
  function picture(name, frame, side, face) {
    var key = name + '#' + frame + '#' + (side || 256) + '#' + (face || '');
    var hit = pictures[key];
    if (hit) return hit;
    var url = frame === 2 && READY2[name] ? READY2[name] : imageUrl(name);
    if (!url) return null;
    hit = pictures[key] = { face: face, handle: G.loadImage(url), texture: null, aspect: 1, side: side || 256 };
    return hit;
  }
  function pictureReady(name, frame, hit) {
    if (hit.texture || !hit.handle || !hit.handle.loaded || !hit.handle.img) return !!hit.texture;
    var img = hit.handle.img, rect = hit.rect = frameRect(name, frame, img, hit.face);
    var sx = rect ? rect.sx : 0, sy = rect ? rect.sy : 0;
    var sw = rect ? rect.sw : img.naturalWidth || 256, sh = rect ? rect.sh : img.naturalHeight || 256;
    var side = hit.side || 256, scale = side / Math.max(sw, sh);
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    hit.texture = new THREE.CanvasTexture(canvas);
    hit.texture.colorSpace = THREE.SRGBColorSpace;
    hit.aspect = canvas.width / canvas.height;
    return true;
  }

  /** A figura em pé (desenho do Pinta, ou a arte pronta sem modelo). */
  function standing(a, it) {
    var material = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.05, depthWrite: false });
    it.sprite = new THREE.Sprite(material);
    it.sprite.center.set(0.5, 0);
    it.sprite.userData.szActor = a.quem;
    it.sprite.visible = false;
    it.root.add(it.sprite);
  }
  /** O que representa cada personagem na cena: uma figura em pé, a peça do Molda ou o personagem pronto em 3D. */
  function item(a) {
    var it = V.items[a.quem];
    if (it) return it;
    it = V.items[a.quem] = { root: new THREE.Group(), sprite: null, frame: 0, model: null, face: null, faceKey: '' };
    it.root.userData.szActor = a.quem;
    V.scene.add(it.root);
    it.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshBasicMaterial({ color: 0x342d50, transparent: true, opacity: 0.35, depthWrite: false }));
    it.shadow.rotation.x = -Math.PI / 2;
    V.scene.add(it.shadow);
    if (isModel(a.quem)) {
      // Enquanto a peça chega (e se ela não chegar): a figura em pé do personagem pronto, ou um cubo,
      // como a miniatura da fileira.
      if (imageUrl(a.quem)) standing(a, it);
      else {
        it.reserve = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshLambertMaterial({ color: 0x9b7bff, transparent: true, opacity: 0.6 }));
        it.reserve.position.y = 0.35;
        it.reserve.userData.szActor = a.quem;
        it.root.add(it.reserve);
      }
      var attach = function (hit) {
        if (V.disposed || !hit || V.items[a.quem] !== it) return;
        var clone = models.instantiate(hit, { ownMaterials: true, shadows: false });
        if (!clone) return;
        // O personagem pronto já vem do tamanho da casa, com os pés no zero (encaixar pela caixa o
        // encolheria pelos raios da lâmpada, que só aparecem no desenho 2).
        if (!READY[a.quem]) models.fit(clone, hit, { mode: 'longest', anchor: 'floor', size: 0.9 });
        // O personagem pronto traz as malhas que se revezam: pose1-* e pose2-* no "trocar desenho"
        // e um rosto por carinha (cara-normal-*, cara-feliz-*...), no lugar do balão.
        it.poses = [];
        it.caras = {};
        it.mats = [];
        clone.traverse(function (node) {
          node.userData.szActor = a.quem;
          // O GLB do Molda traz cinco expressões na mesma textura. Um mapa por instância.
          if (node.userData.szCarinha === 1 && node.material && node.material.map) {
            (it.rostos || (it.rostos = [])).push(node.material.map = node.material.map.clone());
          }
          var pose = /^pose([12])/.exec(node.name || '');
          if (pose) it.poses.push({ node: node, frame: +pose[1] });
          var cara = /^cara-([a-z]+)-/.exec(node.name || '');
          if (cara) (it.caras[cara[1]] = it.caras[cara[1]] || []).push(node);
          (Array.isArray(node.material) ? node.material : node.material ? [node.material] : []).forEach(function (m) {
            it.mats.push({ m: m, opacity: m.opacity, transparent: m.transparent });
          });
        });
        it.model = clone;
        // A peça olha para a câmera, como as figuras em pé (o Zappy com as asas à vista, não de
        // perfil). O giro fica num grupo próprio: o encaixe do fit não sai do centro da casa.
        var facing = new THREE.Group();
        facing.rotation.y = AZIMUTH;
        facing.add(clone);
        it.root.add(facing);
        it.facing = facing;
        // Uma peça com os movimentos do personagem se mexe na mesa: parado no lugar, voar (o Zappy)
        // ou andar enquanto anda e pular no pulo. Sem esses nomes, a peça fica como veio.
        var anim = models.animator(clone, hit, { owner: 'o personagem "' + a.quem + '"' });
        if (anim && hit.clipNames && hit.clipNames.indexOf('parado') >= 0) it.anim = anim;
        else if (anim) anim.dispose();
        if (it.reserve) {
          it.root.remove(it.reserve);
          it.reserve.geometry.dispose();
          it.reserve.material.dispose();
          it.reserve = null;
        }
        if (it.sprite) {
          it.root.remove(it.sprite);
          it.sprite.material.dispose();
          it.sprite = null;
        }
      };
      var hit = models.load(a.quem, attach);
      if (hit) attach(hit);
    } else {
      standing(a, it);
    }
    return it;
  }
  /** A peça tem este movimento? (sem o aviso do "não tem a animação"). */
  function hasClip(it, clip) {
    var list = it.anim.clips;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === clip) return true;
    return false;
  }
  /** O movimento da vez: o pulo segue o relógio do palco (que sobe e desce o personagem). */
  function playClip(a, it, t) {
    var hop = a.jumpDur > 0 ? (t - a.jump0) / a.jumpDur : 1;
    if (hop < 1 && hasClip(it, 'pular')) {
      it.anim.play('pular', { fade: 0.06, speed: 0 });
      var action = it.anim.action();
      if (action) action.time = Math.max(0, hop) * action.getClip().duration * 0.999;
    } else {
      var going = a.dur > 0 && t - a.t0 < a.dur ? (hasClip(it, 'voar') ? 'voar' : hasClip(it, 'andar') ? 'andar' : '') : '';
      it.anim.play(going || 'parado', { speed: 1 });
    }
    it.anim.update(V.lastT ? Math.max(0, Math.min(0.1, (t - V.lastT) / 1000)) : 0);
  }
  function updateSprite(a, it) {
    if (!it.sprite) return;
    var hit = picture(a.quem, a.frame, 0, pintaRows(a.quem) ? a.face : '');
    if (!hit && a.frame === 2) hit = picture(a.quem, 1);
    if (!hit || !pictureReady(a.quem, a.frame, hit)) return;
    if (it.sprite.material.map !== hit.texture) {
      it.sprite.material.map = hit.texture;
      it.sprite.material.needsUpdate = true;
    }
    it.sprite.material.rotation = -poseTilt(a, hit.rect);
    var tall = 1.1;
    // O shader de Sprite usa o comprimento da escala e perde o sinal.
    // Espelha a textura do personagem e do quadro atual, sem recriar a imagem.
    hit.texture.repeat.x = a.flip ? -1 : 1;
    hit.texture.offset.x = a.flip ? 1 : 0;
    it.sprite.scale.set(tall * Math.min(1.3, hit.aspect), tall * Math.min(1.3, hit.aspect) / hit.aspect, 1);
    it.sprite.visible = true;
  }
  /** O desenho 1 ou 2 e o rosto da vez do personagem pronto. */
  function dress(a, it) {
    if (!it.poses) return;
    var second = a.frame === 2, cara = it.caras[a.face] ? a.face : second && it.caras.outra ? 'outra' : 'normal';
    if (it.rostos) {
      cara = a.face || 'normal';
      it.rostos.forEach(function(map) { map.offset.x = (['feliz','triste','bravo','surpreso'].indexOf(cara) + 1) / 5; });
    }
    var key = cara + second;
    if (it.dressed === key) return;
    it.dressed = key;
    it.poses.forEach(function (p) { p.node.visible = p.frame === (second ? 2 : 1); });
    Object.keys(it.caras).forEach(function (name) {
      it.caras[name].forEach(function (node) { node.visible = name === cara; });
    });
  }
  /** A cara num balão roxo (como no palco 2D), em pé ao lado da cabeça de quem não troca de rosto. */
  function updateFace(a, it) {
    var key = a.face && !it.rostos && !pintaRows(a.quem) && FACES[a.face] && !(it.caras && it.caras[a.face]) ? a.face : '';
    if (key === it.faceKey) return;
    it.faceKey = key;
    if (it.face) {
      it.root.remove(it.face);
      if (it.face.material.map) it.face.material.map.dispose();
      it.face.material.dispose();
      it.face = null;
    }
    if (!key) return;
    var handle = G.loadImage(FACES[key]);
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    var material = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
    var paint = function () {
      var c = canvas.getContext('2d');
      c.clearRect(0, 0, 96, 96);
      c.fillStyle = '#7b4fd6';
      c.beginPath();
      c.arc(48, 48, 46, 0, Math.PI * 2);
      c.fill();
      if (handle && handle.loaded && handle.img) c.drawImage(handle.img, 14, 14, 68, 68);
      if (material.map) material.map.needsUpdate = true;
      return handle && handle.loaded;
    };
    material.map = new THREE.CanvasTexture(canvas);
    material.map.colorSpace = THREE.SRGBColorSpace;
    it.face = new THREE.Sprite(material);
    it.face.scale.set(0.42, 0.42, 1);
    it.face.position.set(0.42, 1.15, 0);
    it.face.userData.szPaint = paint;
    it.face.userData.szPainted = paint();
    it.root.add(it.face);
  }

  /** O ponto do chão sob o dedo (ou nada, fora da mesa e do céu). */
  var raycaster = null;
  function pointerRay(point) {
    if (!V.renderer) return null;
    var r = V.renderer.domElement.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    if (!raycaster) raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(((point.clientX - r.left) / r.width) * 2 - 1, -((point.clientY - r.top) / r.height) * 2 + 1), V.camera);
    return raycaster;
  }
  function floorPoint(point) {
    var ray = pointerRay(point);
    if (!ray) return null;
    var hit = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) ? hit : null;
  }

  // Dois na mesma casa ficam lado a lado (o gato que chega na estrela), sem um corpo entrar no
  // outro: cada um se afasta para o lado da tela de onde veio. Só o desenho: a casa não muda.
  var LADO_A_LADO = 0.8;
  function sideBySide(spots) {
    spots.forEach(function (p, i) {
      for (var j = i + 1; j < spots.length; j++) {
        var q = spots[j], dx = q.at.x - p.at.x, dz = q.at.z - p.at.z, d = Math.sqrt(dx * dx + dz * dz);
        var key = p.quem + '|' + q.quem;
        if (d >= LADO_A_LADO || p.level !== q.level) { V.lados[key] = dx - dz < -0.001 ? -1 : 1; continue; }
        var push = (LADO_A_LADO - d) * 0.5 * Math.SQRT1_2 * (V.lados[key] || 1);
        p.x -= push; p.z += push; q.x += push; q.z -= push;
      }
    });
  }

  function viewDraw(t) {
    if (!V.renderer || V.disposed) return;
    paintScene();
    // Reserva espaço acima da mesa quando alguém voa. Mantém a borda de baixo fixa.
    // Dois níveis deixam espaço visível entre o foguete e a estrela na mesma casa.
    var levelHeight = 0.60;
    var dark = !P.light, extra = 0, spots = {};
    // Quem saiu do palco numa arrumação ao vivo some da mesa (a peça fica pronta se voltar).
    Object.keys(V.items).forEach(function (name) { if (!P.actors[name]) V.items[name].root.visible = false; });
    P.order.forEach(function (name) {
      var a = P.actors[name], at = actorCell(a, t), c = cellCenter(at.col, at.row);
      if (a.visible && !(P.drag && P.drag.quem === name)) spots[name] = { quem: name, at: c, x: c.x, z: c.z, level: at.level };
    });
    sideBySide(Object.keys(spots).map(function (name) { return spots[name]; }));
    P.order.forEach(function (name) {
      var a = P.actors[name], it = item(a);
      // Sem arrasto, null não esconde o grupo: o Three.js exige visible === false.
      var dragging = !!P.drag && P.drag.quem === name;
      var pos;
      if (dragging) {
        var f = floorPoint(P.drag);
        pos = f ? { x: f.x, z: f.z, y: 0.25 } : null;
      }
      if (!pos) {
        var at = actorCell(a, t), c = spots[name] || cellCenter(at.col, at.row);
        pos = { x: c.x + shake(a, t) * 0.02, z: c.z, y: at.level * levelHeight + at.hop * 0.9 };
      }
      if (a.visible && !dragging) extra = Math.max(extra, at.level * levelHeight * 0.87);
      it.shadow.visible = a.visible && !dragging && pos.y > 0.01;
      if (it.shadow.visible) it.shadow.position.set(pos.x, 0.014, pos.z);
      it.root.position.set(pos.x, pos.y, pos.z);
      it.root.scale.setScalar((a.size || 1) * (dragging ? 1.15 : 1));
      it.root.visible = a.visible || P.parado || dragging;
      updateSprite(a, it);
      updateFace(a, it);
      // A peça do Molda olha um pouco para a direita da tela (16/12/2026, "olhos para o lado"):
      // virada, o espelho de frente para a câmera e o giro para a esquerda. Sem o giro, o Zappy
      // (simétrico, de frente) ficava igual depois do Virar.
      if (it.facing) {
        it.facing.scale.x = a.flip ? -1 : 1;
        it.facing.rotation.z = -poseTilt(a);
        it.facing.rotation.y = AZIMUTH + (a.flip ? -TURN : TURN);
      }
      if (it.anim) playClip(a, it, t);
      dress(a, it);
      if (it.face && !it.face.userData.szPainted) it.face.userData.szPainted = it.face.userData.szPaint();
      // Apagada, a cena escurece e as figuras ficam na sombra, ainda à vista; escondido e parado,
      // a figura aparece clarinha para a criança poder arrastar.
      var opacity = a.visible ? 1 : 0.35;
      if (it.sprite) {
        it.sprite.material.color.setScalar(dark ? 0.55 : 1);
        it.sprite.material.opacity = opacity;
      }
      if (it.mats && it.opacity !== opacity) {
        it.opacity = opacity;
        it.mats.forEach(function (s) {
          s.m.opacity = s.opacity * opacity;
          s.m.transparent = s.transparent || opacity < 1;
          s.m.needsUpdate = true;
        });
      }
    });
    V.lastT = t;
    if (V.camera.top !== 2.45 + extra) {
      V.camera.top = 2.45 + extra;
      V.camera.right = (4.9 + extra) * W / H / 2;
      V.camera.left = -V.camera.right;
      V.camera.updateProjectionMatrix();
    }
    var chosen = P.parado && !P.drag && P.actors[P.escolhido];
    V.ring.visible = !!chosen;
    if (chosen) {
      var spot = cellCenter(chosen.col, chosen.row);
      V.ring.position.set(spot.x, 0.01, spot.z);
    }
    var aim = P.drag && viewCellAt(P.drag);
    V.alvo.visible = !!aim;
    if (aim) {
      var mid = cellCenter(aim.col, aim.row), busy = occupant(aim.col, aim.row, P.actors[P.drag.quem]);
      V.alvo.position.set(mid.x, 0.012, mid.z);
      V.alvo.material.color.setHex(busy ? 0xdc2626 : 0x22c55e);
      V.alvo.material.opacity = busy ? 0.35 : 0.5;
    }
    var used = 0;
    P.order.forEach(function (name) {
      (P.actors[name].trail || []).forEach(function (q, i, all) {
        var dot = V.dots[used++];
        if (!dot) {
          var disc = new THREE.CircleGeometry(0.13, 20), edge = new THREE.RingGeometry(0.13, 0.17, 20);
          disc.rotateX(-Math.PI / 2);
          edge.rotateX(-Math.PI / 2);
          dot = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
          // Um contorno escuro: o branco sozinho sumia no chão claro da mesa.
          dot.add(new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: 0x0d1426, transparent: true, depthWrite: false })));
          V.dots.push(dot);
          V.scene.add(dot);
        }
        var c = cellCenter(q.col, q.row);
        dot.position.set(c.x, 0.015, c.z + 0.3);
        dot.material.color.setScalar(dark ? 0.55 : 1);
        dot.material.opacity = 0.3 + 0.5 * (i + 1) / all.length;
        dot.children[0].material.opacity = dot.material.opacity * 0.6;
        dot.visible = true;
      });
    });
    for (var d = used; d < V.dots.length; d++) V.dots[d].visible = false;
    V.renderer.render(V.scene, V.camera);
    drawParticles(t);
    // F6: o halo e o balão de quem age, na camada de cima, sobre o meio da figura.
    P.order.forEach(function (name) {
      var a = P.actors[name], it = V.items[name];
      if (!a.visible || !it) return;
      var v = it.root.position.clone();
      v.y += 0.5 * (a.size || 1);
      v.project(V.camera);
      drawActing(V.octx, a, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, 70 * (a.size || 1));
    });
  }

  function viewCelebrate() {
    V.particles = [];
    var colours = ['#ffd34d', '#ff5a5a', '#4fc3f7', '#2fbf71', '#7b4fd6'];
    for (var i = 0; i < 40; i++)
      V.particles.push({ x: W / 2, y: H / 2, vx: Math.cos(i) * (2 + i % 5), vy: -3 - (i % 7), c: colours[i % colours.length] });
  }
  function drawParticles(t) {
    if (!V.octx) return;
    V.octx.clearRect(0, 0, W, H);
    // Luz apagada sobre um cenário do Pinta: o fundo também escurece, como no palco 2D.
    if (!P.light && V.pictureBackground) {
      V.octx.fillStyle = 'rgba(5,10,30,0.55)';
      V.octx.fillRect(0, 0, W, H);
    }
    if (!P.celebrate) return;
    var age = t - P.celebrate;
    V.particles.forEach(function (q) {
      var x = q.x + q.vx * age / 16, y = q.y + q.vy * age / 16 + 0.0009 * age * age;
      V.octx.fillStyle = q.c;
      V.octx.beginPath();
      V.octx.arc(x, y, 7, 0, Math.PI * 2);
      V.octx.fill();
    });
  }

  function viewActorAt(e) {
    var ray = pointerRay(e);
    if (!ray) return null;
    var targets = [];
    P.order.forEach(function (name) {
      var it = V.items[name];
      if (it && it.root.visible && (P.actors[name].visible || P.parado)) targets.push(it.root);
    });
    var hits = ray.intersectObjects(targets, true);
    for (var i = 0; i < hits.length; i++) {
      var name = hits[i].object.userData.szActor;
      if (name && P.actors[name]) return name;
    }
    // Pelo chão: quem está na casa tocada.
    var cell = viewCellAt(e);
    if (!cell) return null;
    var who = occupant(cell.col, cell.row, null);
    return who && !who.level && (who.visible || P.parado) ? who.quem : null;
  }
  function viewCellAt(point) {
    var f = floorPoint(point);
    if (!f) return null;
    var col = Math.floor(f.x + COLS / 2), row = Math.floor(f.z + ROWS / 2);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    return { col: col, row: row };
  }

  function viewDispose() {
    if (V.disposed) return;
    V.disposed = true;
    if (V.cancelRecovery) V.cancelRecovery();
    window.removeEventListener('resize', placeOverlay);
    if (V.observer) V.observer.disconnect();
    Object.keys(V.items).forEach(function (key) { if (V.items[key].rostos) V.items[key].rostos.forEach(function(map){ map.dispose(); }); if (V.items[key].anim) V.items[key].anim.dispose(); });
    try { models.cancelAll(); models.disposeAll(); } catch (e) { /* já descartado */ }
    Object.keys(pictures).forEach(function (key) { if (pictures[key].texture) pictures[key].texture.dispose(); });
    if (V.scene) {
      V.scene.traverse(function (node) {
        if (node.geometry && !node.geometry.userData.szCachedModel) node.geometry.dispose();
        if (node.material) {
          var list = Array.isArray(node.material) ? node.material : [node.material];
          list.forEach(function (m) { if (m.map && m.map.isCanvasTexture) m.map.dispose(); m.dispose(); });
        }
      });
    }
    if (V.renderer) {
      V.renderer.dispose();
      if (V.renderer.forceContextLoss) V.renderer.forceContextLoss();
    }
  }
  // Fechar ou recarregar a página libera o contexto WebGL (o navegador limita quantos vivem).
  // Indo para o bfcache (persisted), a página pode voltar: a cena fica viva, como no Jogo 3D.
  window.addEventListener('pagehide', function (event) {
    if (event && event.persisted) return;
    viewDispose();
  });
`
