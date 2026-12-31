/**
 * Capacidade nativa privada de apresentação do Jogo 2D Avançado (Etapa 3, decisão de 06/12/2026:
 * o personagem que a criança cria vira o jogador, como no Jogo 2D).
 *
 * Só existe na variante Multiplayer do runtime (`../multiplayerRuntime.ts`), com o registrador
 * confiável do executor. A identidade vem do próprio motor (o personagem nasceu por
 * `createCharacter` neste documento), nunca de campos copiados. Os personagens do Jogo 2D
 * Avançado sobrevivem ao recomeço sem fábrica: o recomeço solta os vínculos (o personagem volta a
 * ser local e visível) em vez de retirá-los, e um novo vínculo explícito pode religá-lo. O motor guarda a pose compartilhada;
 * a física local, os blocos de movimento e as escritas da criança não a sobrescrevem. Não oferece
 * rede, identidade ou regras e não acrescenta métodos à API da criança (`SZGameKit`).
 *
 * Os ganchos abaixo entram no texto do motor só na variante Multiplayer; o runtime individual
 * conserva os mesmos bytes (`__tests__/multiplayerHost.test.ts`).
 */

/** Declarações dos ganchos, no topo do motor. */
export const gameKitMultiplayerDeclarations = `  var _multiplayerCharacterCreated;
  var _multiplayerEntityVisible;
  var _multiplayerPresentationFrame;
  var _multiplayerCampaignView;
`

/** Dentro de `createCharacter`, antes de devolver o personagem. */
export const gameKitMultiplayerCharacterCreated = `    if (_multiplayerCharacterCreated) _multiplayerCharacterCreated(c);
`

/** No começo de `drawEntity`: um personagem retirado da partida não é desenhado. */
export const gameKitMultiplayerEntityVisible = `    if (_multiplayerEntityVisible && !_multiplayerEntityVisible(c)) return;
`

/** No começo do quadro, antes da simulação local: a pose confirmada vale para o quadro todo. */
export const gameKitMultiplayerFramePrepare = `      if (_multiplayerCampaignView) _multiplayerCampaignView.hold();
      if (_multiplayerPresentationFrame) _multiplayerPresentationFrame.prepare();
`

/**
 * Depois do desenho da aventura local (que a partida desliga): a fase que o kernel decidiu, só o
 * cenário (céu, morros e peças). Heróis, moedas, plataformas e marcas são as réplicas da partida.
 */
export const gameKitMultiplayerCampaignDraw = `    if (_multiplayerCampaignView) _multiplayerCampaignView.draw();
`

/** No fim do passe de mundo (com a câmera aplicada): as réplicas dos outros jogadores. */
export const gameKitMultiplayerFramePaint = `    if (_multiplayerPresentationFrame) _multiplayerPresentationFrame.paint();
`

/** Depois do HUD da criança: o placar da partida. */
export const gameKitMultiplayerFramePaintHud = `    if (_multiplayerPresentationFrame) _multiplayerPresentationFrame.paintHud();
`

/** A porta, no fim do motor (depois de `window.SZGameKit`). */
export const gameKitMultiplayerHostRuntime = `  (function () {
    var own = Object.getOwnPropertyDescriptor;
    var hasOwn = Object.hasOwn;
    var bootstrap = own(window, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP');
    if (!bootstrap || !hasOwn(bootstrap, 'value') || !bootstrap.value) return;
    var registration = own(bootstrap.value, 'registerGameKit');
    if (!registration || !hasOwn(registration, 'value') || typeof registration.value !== 'function') return;
    var register = registration.value.bind(bootstrap.value);
    var defineProperties = Object.defineProperties;
    var freeze = Object.freeze;
    var create = Object.create;
    var extensible = Object.isExtensible;
    var finite = Number.isFinite;
    var states = new WeakMap();
    var getState = states.get.bind(states), putState = states.set.bind(states);
    var born = new WeakSet();
    var isBorn = born.has.bind(born), putBorn = born.add.bind(born);
    var active = new Set();
    var add = active.add.bind(active), remove = active.delete.bind(active), each = active.forEach.bind(active);
    var bindings = new WeakMap();
    var getBinding = bindings.get.bind(bindings), putBinding = bindings.set.bind(bindings);
    var fields = ['x', 'y', 'w', 'h', 'vx', 'vy', '_angle'];
    var generation = 1, count = 0, disposed = false;
    var following = null;
    var campaignStage = null;
    var localCamera = { x: camera.x, y: camera.y, on: camera.on, worldW: camera.worldW, worldH: camera.worldH };
    var warnOut = typeof console.warn === 'function' ? console.warn.bind(console) : null;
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
    function nativeState(entity) {
      // A prova de identidade vem antes de qualquer acesso ao objeto, inclusive ao protótipo.
      if (!entity || typeof entity !== 'object' || !isBorn(entity))
        unavailable('Use um personagem criado pelo motor nesta execução da partida.');
      var existing = getState(entity);
      if (existing) {
        if (existing.owner) unavailable('Este personagem já está ligado à partida.');
        if (!good(existing.values)) unavailable('A posição ou o tamanho deste personagem não é válido.');
        return existing;
      }
      if (!extensible(entity)) unavailable('O personagem precisa permitir a ligação à partida.');
      var values = create(null);
      for (var i = 0; i < fields.length; i++) {
        var name = fields[i], property = own(entity, name);
        if (!property || !hasOwn(property, 'value') || !property.configurable || !property.writable)
          unavailable('O personagem tem uma propriedade que não pode ser ligada à partida.');
        values[name] = property.value;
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
          if (warnOut) warnOut('Este personagem é compartilhado. Use os blocos de regras da partida para movê-lo.');
        };
        return attributes;
      }
      for (var j = 0; j < fields.length; j++) descriptors[fields[j]] = field(fields[j]);
      // O objeto é do motor e todos os descritores foram conferidos sem executar código autoral.
      defineProperties(entity, descriptors);
      putState(entity, state);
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
    var campaignView = record({
      // A cada quadro, antes do passo fixo: a aventura local continua parada, mesmo depois de um
      // "jogar de novo" do projeto (que carrega a fase local outra vez).
      hold: function () {
        if (disposed || !campaignStage) return;
        proCampaign.active = false;
        proCampaign.transition = null;
      },
      draw: function () {
        var stage = campaignStage;
        if (disposed || !stage || !ctx2d) return;
        var colors = proThemeColors(stage.theme);
        ctx2d.fillStyle = colors[0]; ctx2d.fillRect(camera.x, camera.y, config.w, config.h);
        ctx2d.fillStyle = colors[1];
        for (var hill = 0; hill < 8; hill++) { var hx = Math.floor(camera.x / 96) * 96 + hill * 96; ctx2d.beginPath(); ctx2d.arc(hx, stage.height * 16 - 12, 46, Math.PI, 0); ctx2d.fill(); }
        var firstCol = Math.max(0, Math.floor(camera.x / 16) - 1); var lastCol = Math.min(stage.width - 1, Math.ceil((camera.x + config.w) / 16) + 1);
        var firstRow = Math.max(0, Math.floor(camera.y / 16) - 1); var lastRow = Math.min(stage.height - 1, Math.ceil((camera.y + config.h) / 16) + 1);
        for (var r = firstRow; r <= lastRow; r++) for (var c = firstCol; c <= lastCol; c++) proDrawTile(stage.tiles[r].charAt(c), c * 16, r * 16, colors);
      }
    });
    function resetGeneration() {
      if (disposed) return;
      generation++;
      each(function (binding) { binding.release(); });
    }
    var port = record({
      bind: function (entity, onClosed) {
        if (onClosed !== undefined && typeof onClosed !== 'function') unavailable('O aviso do vínculo é inválido.');
        if (disposed || count >= 128) unavailable('A apresentação desta partida não aceita mais personagens.');
        var state = nativeState(entity), epoch = generation, token = create(null), released = false;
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
            catch (error) { if (warnOut) warnOut('Não foi possível avisar o encerramento do vínculo da partida.'); }
          }
        }
        function live() {
          if (disposed || released || epoch !== generation || state.owner !== token) unavailable();
        }
        var binding = record({
          apply: function (raw) {
            live();
            var next = pose(raw);
            state.values.x = next.x; state.values.y = next.y;
            state.values.w = next.w; state.values.h = next.h; state.values._angle = next.angle;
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
        if (disposed) return null;
        return record({ width: config.w, height: config.h });
      },
      present: function (prepare, paint, paintHud, onError) {
        if (disposed || typeof prepare !== 'function' || typeof paint !== 'function' || typeof paintHud !== 'function' || typeof onError !== 'function')
          unavailable('A apresentação precisa de um executor válido.');
        function stop() {
          if (_multiplayerPresentationFrame === phase) _multiplayerPresentationFrame = null;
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
        var phase = record({
          prepare: function () { invoke(prepare); },
          paint: function () { invoke(paint); },
          paintHud: function () { invoke(paintHud); }
        });
        _multiplayerPresentationFrame = phase;
        return stop;
      },
      reset: resetGeneration,
      // A aventura na partida (MP-35, lote C): a fase é a do kernel, igual em todas as telas. A
      // aventura local para (sem herói, inimigos, gatilhos nem tempo próprios) e a tela mostra o
      // cenário da fase que o kernel decidiu; o resto são as réplicas da partida.
      campaign: record({
        stages: function () {
          var out = [];
          if (disposed) return freeze(out);
          for (var i = 0; i < proCampaign.stageOrder.length; i++) {
            var stage = proCampaign.stages[proCampaign.stageOrder[i]];
            if (stage) out[out.length] = record({ id: stage.id, width: stage.width, height: stage.height, tiles: freeze(stage.tiles.slice()) });
          }
          return freeze(out);
        },
        show: function (index) {
          if (disposed || typeof index !== 'number' || index !== (index | 0) || index < 0) return false;
          var id = proCampaign.stageOrder[index];
          var source = typeof id === 'string' ? proCampaign.stages[id] : null;
          if (!source) return false;
          campaignStage = proStageInstance(source);
          _multiplayerCampaignView = campaignView;
          campaignView.hold();
          return true;
        },
        // O bloco que a cabeçada tirou na partida (MP-35): só vazio, prêmio e tijolo, na fase mostrada.
        setTile: function (column, row, tile) {
          var stage = campaignStage;
          if (disposed || !stage || (tile !== '.' && tile !== '?' && tile !== 'B')) return false;
          if (typeof column !== 'number' || column !== (column | 0) || column < 0 || column >= stage.width) return false;
          if (typeof row !== 'number' || row !== (row | 0) || row < 0 || row >= stage.height) return false;
          var line = stage.tiles[row], current = line.charAt(column);
          if (current !== '.' && current !== '?' && current !== 'B') return false;
          stage.tiles[row] = line.slice(0, column) + tile + line.slice(column + 1);
          return true;
        },
        // O gatilho que a partida disparou (MP-35): os ouvintes do projeto recebem o nome e o gatilho.
        emit: function (number) {
          if (disposed || typeof number !== 'number' || number !== (number | 0) || number < 1) return false;
          var seen = 0;
          for (var i = 0; i < proCampaign.stageOrder.length; i++) {
            var stage = proCampaign.stages[proCampaign.stageOrder[i]];
            if (!stage) continue;
            if (number > seen + stage.triggers.length) { seen += stage.triggers.length; continue; }
            var trigger = stage.triggers[number - seen - 1];
            proEmitCampaign(trigger.kind, { kind: trigger.kind, x: trigger.x, y: trigger.y, w: trigger.w, h: trigger.h, target: trigger.target, value: trigger.value });
            return true;
          }
          return false;
        },
        // Os outros avisos que a partida decidiu (MP-35): número = tipo + 8 × detalhe
        // (\`campaignNotice\` do compilador). Os ouvintes do projeto recebem o que a campanha manda.
        notify: function (number) {
          if (disposed || typeof number !== 'number' || number !== (number | 0) || number < 0) return false;
          var kind = number % 8, detail = (number - kind) / 8;
          function stageAt(index) {
            var id = proCampaign.stageOrder[index];
            return typeof id === 'string' && proCampaign.stages[id] ? proCampaign.stages[id] : null;
          }
          if (kind === 1 || kind === 3 || kind === 6) {
            var owner = stageAt((detail - detail % 128) / 128);
            var spec = owner ? owner.entities[detail % 128] : null;
            if (!spec) return false;
            if (kind === 1) proEmitCampaign('coleta', { kind: spec.kind, id: spec.id });
            else if (kind === 3) proEmitCampaign('checkpoint', { id: spec.id });
            else proEmitCampaign('guardiao', { id: spec.id });
            return true;
          }
          if (kind === 2) {
            // Os blocos que a cabeçada tira, fase a fase, linha a linha: o de prêmio e, com poder na
            // aventura, o tijolo (a mesma conta do compilador).
            var forms = false, seen = 0, s, r, c;
            for (s = 0; s < proCampaign.stageOrder.length; s++) {
              var withPower = stageAt(s);
              if (withPower) for (var e = 0; e < withPower.entities.length; e++) if (withPower.entities[e].kind === 'powerup') forms = true;
            }
            for (s = 0; s < proCampaign.stageOrder.length; s++) {
              var blocks = stageAt(s);
              if (!blocks) continue;
              for (r = 0; r < blocks.tiles.length; r++)
                for (c = 0; c < blocks.width; c++) {
                  var tile = blocks.tiles[r].charAt(c);
                  if (tile !== '?' && !(forms && tile === 'B')) continue;
                  if (seen++ === detail) {
                    proEmitCampaign('bloco', { kind: tile === '?' ? 'surpresa' : 'quebrado', column: c, row: r });
                    return true;
                  }
                }
            }
            return false;
          }
          if (kind === 4) {
            var reason = ['start', 'next', 'go', 'warp'][detail % 4];
            var entered = stageAt((detail - detail % 4) / 4);
            if (!entered) return false;
            proEmitCampaign('fase', { stageId: entered.id, reason: reason });
            return true;
          }
          if (kind === 5 && detail <= 1) {
            proEmitCampaign('fim', { complete: detail === 1, journey: detail === 1 ? 2 : 1 });
            return true;
          }
          if (kind === 7 && detail === 0) {
            proEmitCampaign('saida-bloqueada', { boss: true });
            return true;
          }
          return false;
        },
        hide: function () {
          campaignStage = null;
          if (_multiplayerCampaignView === campaignView) _multiplayerCampaignView = undefined;
        }
      }),
      dispose: function () {
        if (disposed) return;
        disposed = true;
        campaignStage = null;
        if (_multiplayerCampaignView === campaignView) _multiplayerCampaignView = undefined;
        _multiplayerPresentationFrame = null;
        following = null;
        each(function (binding) { binding.release(); });
        _multiplayerCharacterCreated = undefined;
        _multiplayerEntityVisible = undefined;
      }
    });
    // A câmera escrita pelo projeto continua sendo a intenção dele. Só a leitura, enquanto o
    // anfitrião acompanha o próprio jogador, usa a pose confirmada; ao soltar, volta a intenção.
    // O mundo é o do projeto quando ele o definiu (com o mesmo limite de bordas de updateCamera);
    // sem mundo, a tela: keepOnScreen e as bordas continuam no palco, nunca num mundo vazio.
    var cameraDescriptors = create(null);
    function followedWorld(axis) {
      var stored = axis === 'x' ? localCamera.worldW : localCamera.worldH;
      var screen = axis === 'x' ? config.w : config.h;
      return finite(stored) && stored > screen ? stored : 0;
    }
    function cameraField(name) {
      var attributes = create(null);
      attributes.enumerable = true;
      attributes.get = function () {
        if (!disposed && following) {
          var values = following.state.values;
          if (name === 'on') return true;
          if (name === 'worldW') return followedWorld('x') || config.w;
          if (name === 'worldH') return followedWorld('y') || config.h;
          var horizontal = name === 'x';
          var center = horizontal ? values.x + values.w / 2 - config.w / 2
            : values.y + values.h / 2 - config.h / 2;
          var world = followedWorld(horizontal ? 'x' : 'y');
          if (!world) return center;
          return Math.max(0, Math.min(world - (horizontal ? config.w : config.h), center));
        }
        return localCamera[name];
      };
      attributes.set = function (value) { localCamera[name] = value; };
      return attributes;
    }
    cameraDescriptors.x = cameraField('x');
    cameraDescriptors.y = cameraField('y');
    cameraDescriptors.on = cameraField('on');
    cameraDescriptors.worldW = cameraField('worldW');
    cameraDescriptors.worldH = cameraField('worldH');
    defineProperties(camera, cameraDescriptors);
    _multiplayerEntityVisible = function (entity) {
      var state = getState(entity);
      return disposed || !state || !state.hidden;
    };
    _multiplayerCharacterCreated = function (entity) { putBorn(entity); };
    // Recomeçar a partida ou rodar o projeto de novo encerra os vínculos dessa execução.
    _registerRuntimeDomain('multiplayer-native-host', {
      resetGame: resetGeneration,
      resetProject: resetGeneration
    });
    register(port);
  })();
`
