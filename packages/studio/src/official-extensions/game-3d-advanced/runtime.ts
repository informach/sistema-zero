import { buildProjectRunContextRuntime } from '#extensions'
import { withGameRules3DRuntime } from '../game3dRules/runtime'
import { withNativeHostHooks } from '../nativeHostHooks'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import {
  THREE_INVESTIGATION_VARIANT,
  type ThreeInvestigationEngine,
  withThreeInvestigation,
} from '../three3dInvestigation'
import { withThreeModelsRuntime } from '../three3dModelsRuntime'
import { withThreePostProcessingRuntime } from '../threePostProcessingRuntime'
import { withThreeRenderBudgetRuntime } from '../threeRenderBudgetRuntime'
import { gameKit3DCameraRuntimeSource } from './runtimeCamera'
import { gameKit3DGameplayRuntimeSource } from './runtimeGameplay'
import { gameKit3DHostRuntimeSource } from './runtimeHost'
import { gameKit3DModelAssetsRuntimeSource } from './runtimeModelAssets'
import { gameKit3DPhysicsRuntimeSource } from './runtimePhysics'
import { gameKit3DProjectRuntimeSource } from './runtimeProject'
import { gameKit3DSceneAbsentRuntimeSource, gameKit3DSceneRuntimeSource } from './runtimeScene'
import { GAME_KIT_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

/**
 * Runtime do "Jogo 3D Avançado" — injetado no <head> do iframe quando a
 * extensão "game-3d-advanced" está instalada. É um SCRIPT MODULE (importa
 * `three` via importmap — ver `runtime.esmImports`), então roda DEFERIDO e em
 * ordem antes do código do aluno.
 *
 * Expõe `window.SZGameKit3D`: a base de um jogo 3D PROFISSIONAL (curso do
 * SimonDev) achatada num facade. O motor cuida do que nunca muda — renderer com
 * sombras e tone mapping, canvas com régua fixa + letterbox (resolução pelo orçamento),
 * telas de UI injetadas por JS, laço com delta-time clampado, entidades com
 * pool por molde, máquina de estados POR ENTIDADE (o coração didático do
 * curso: parado → mirar → atirar → recarregar), busca de vizinhos por grade
 * espacial (nunca O(n²)), mira suave por slerp, combate com i-frames e som.
 * O que muda é config (dimensões, cores, tecla de pausa) e a MECÂNICA é da
 * criança, nos ganchos.
 *
 * Regras deste arquivo (mesmas do gameKitRuntime/gameThreeDRuntime):
 * - A PRIMEIRA linha da string é exatamente `import * as THREE from 'three';`
 *   (os testes tiram essa linha e avaliam o resto com um stub de THREE).
 * - String pura de JS ES5-like, SEM backticks nem interpolação — texto
 *   dinâmico é concatenado com '+'.
 * - Zero `new THREE.*` e zero DOM no top-level: tudo lazy em ensureShell()/
 *   initWorld() (os testes avaliam com stub sem document e THREE vazio).
 * - Nunca quebrar o jogo do aluno: API pública embrulhada em try/catch com
 *   console.warn; avisos de gancho saem UMA vez (60×/s afogaria o console).
 * - Higiene de GPU: resolução e pixel ratio pelo orçamento compartilhado (a régua
 *   config.w/h continua fixa para as contas do aluno), teto de entidades,
 *   clone de molde compartilha geometria/material, dispose + forceContextLoss
 *   no fechamento (o navegador limita ~16 contextos WebGL).
 */
const gameKit3DRuntimeBeforeModelSource = `import * as THREE from 'three';
(function () {
  /*__SZ_GAME_KIT_3D_MULTIPLAYER_DECLARE__*/
  // ---- Config (do bloco "Preparar o jogo 3D") ----
  var config = {
    w: 1280,
    h: 720,
    world: 80,
    sky: '#0b1026',
    skyBottom: '',
    ground: '#14532d',
    accent: '#22d3ee',
    pauseKey: 'escape',
    shadows: true,
    // Efeitos de cinema (pós-processamento próprio, sem addons): ligados por
    // padrão — são a identidade do kit. setEffects desliga (modo turbo).
    bloom: true,
    bloomStrength: 1.2,
    vignette: true,
    ambient: 0.55,
    fog: null
  };

  // ---- Tetos (higiene de GPU/CPU) ----
  // Cada entidade é um Group multi-peça com sombra; um molde tem até 20 peças e mantém
  // template/material próprios; cada efeito pré-aloca buffers para 300 partículas; enfeites do
  // cenário; a luz pontual multiplica o custo de cada material. Os comentários ficam em linha
  // própria: no fim da linha eles iam para o jogo (o compactar só tira a linha inteira).
  var MAX_ENTITIES = 200;
  var MAX_PARTS = 20;
  var MAX_MOLDS = 64;
  var MAX_EFFECTS = 32;
  var MAX_DECOR = 64;
  var MAX_EXTRA_LIGHTS = 8;
  var MAX_ATTRACTORS_PER_EFFECT = 16;
  var MAX_RENDER_PIXELS = 1920 * 1080;
  // O teto POR MODELO (MAX_MODEL_*) é do carregador compartilhado; aqui, o do quadro.
  var MAX_ACTIVE_MODEL_TRIANGLES = 2000000;
  var MAX_ACTIVE_MODEL_MESHES = 512;
  var MAX_ACTIVE_MODEL_BONES = 1024;
  var MAX_ACTIVE_MODEL_MATERIALS = 512;
  var MAX_ACTIVE_MODEL_DRAW_CALLS = 1024;
  var MAX_AUDIO_VOICES = 32;
  var MIN_TONE_FREQUENCY = 20;
  var MAX_TONE_FREQUENCY = 20000;
  var MAX_TONE_SECONDS = 10;
  var MAX_GAME_STATE_TRANSITIONS = 32;

  // ---- Estado interno ----
  var state = 'menu';
  /*__SZ_3D_INVESTIGAR__*/
  var stateQueue = [];
  var changingState = false;
  var started = false;
  var lifecycleGeneration = 0;
  var shellReady = false;
  var worldReady = false;
  var keys = {};
  var justPressed = {};
  // promessas de carregamento (sons)
  var pending = [];
  var updateHooks = [];
  // estado do JOGO -> [fn]
  var enterStateHooks = Object.create(null);
  // aviso -> [fn]  (event bus)
  var listeners = Object.create(null);
  var projectFactory = null;
  var runningProjectFactory = false;
  // nome -> { el, title, text, mainBtn }
  var screens = Object.create(null);
  // botões extras criados pela fábrica do aluno
  var projectButtons = [];
  // nome -> HTMLAudioElement
  var sounds = Object.create(null);
  // nome -> data URL usada pelo Audio
  var soundSources = Object.create(null);
  // nome -> encerra timer/listeners pendentes
  var soundLoadCleanups = Object.create(null);
  // nome -> { health, speed, template, radius }
  var molds = Object.create(null);
  var moldCount = 0;
  // nome -> { active:[], free:[], _sweeping } (contador de profundidade)
  var pools = Object.create(null);
  // { mold, interval, timer, where }
  var spawners = [];
  // mold -> estado -> { enter:[], step:[], exit:[] }
  var fsmHooks = Object.create(null);
  // { mold, state, sec, next }
  var stateTimers = [];
  // mold -> [fn]
  var deathHooks = Object.create(null);
  // mold -> [fn] (roda a cada dano levado)
  var hurtHooks = Object.create(null);
  // mold -> clipe -> [fn(quem terminou)]
  var animEndHooks = Object.create(null);
  // mold da ZONA -> [fn(zona, quem)]
  var overlapHooks = Object.create(null);
  // nome -> receita + Points + buffers (faíscas)
  var effects = Object.create(null);
  var effectCount = 0;
  // Jorros contínuos VIVOS (lista, não mapa por efeito: várias tochas da mesma
  // receita convivem — o mapa antigo fazia o 2º jorro apagar o 1º em silêncio).
  var jets = [];
  // mini-composer próprio (bloom + vinheta + ACES)
  var composer = null;
  // WebGL/targets falharam -> render direto p/ sempre
  var composerFailed = false;
  // Orçamento de desenho COMPARTILHADO: resolução pelo canvas real, sombra, efeitos e MSAA
  // por nível ('alta' | 'leve', este medido pela sonda de FPS). config.w/h seguem a régua.
  var renderBudget = null;
  /*__SZ_THREE_RENDER_BUDGET_RUNTIME__*/
  renderBudget = createSzRenderBudget({
    getRenderer: function () { return renderer; },
    getCanvas: function () { return canvasEl; },
    getScene: function () { return scene; },
    logical: function () { return { w: config.w, h: config.h }; },
    onTier: function (tier) {
      if (tier === 'leve') {
        warn('modo leve ligado: este computador pediu um jogo mais leve (sombra menor, sem efeitos de cinema)');
        if (composer) disposeComposer();
      }
      if (sunLight) try { renderBudget.applyShadow(sunLight); } catch (e) {}
    }
  });
  // círculo suave compartilhado (CanvasTexture)
  var spriteTex = null;
  var stageEl = null;
  var canvasEl = null;
  var styleEl = null;
  var hudLayer = null;
  var a11yDescriptionEl = null;
  var a11yHudEl = null;
  var a11yHudValues = Object.create(null);
  var a11yHudTimer = null;
  var a11yHudLastAt = -500;
  var a11yHudSignature = '';
  var renderer = null;
  var scene = null;
  var camera = null;
  var groundMesh = null;
  // luz do ambiente (setAmbient muda a força)
  var ambientLight = null;
  // o sol (o orçamento ajusta o mapa de sombra)
  var sunLight = null;
  // luzes pontuais adicionadas (addLight)
  var extraLights = [];
  // luzes declaradas antes de o mundo nascer
  var pendingLights = [];
  var decor = [];
  var currentDt = 0;
  var playTime = 0;
  // entidades vivas (todos os moldes)
  var totalAlive = 0;
  var activeModelCost = { triangles: 0, meshes: 0, bones: 0, materials: 0, drawCalls: 0 };
  var entityLimitWarned = false;
  // contexto de montagem do defineMold
  var _currentMold = null;
  // Câmera viva: um MODO por vez (órbita arrastável / seguir / topo).
  var camMode = { kind: 'orbit', target: null, dist: 25, height: 4, pivot: null, pivotGen: 0, targetGen: 0 };
  var orbit = null;
  // suavidade do seguir (era literal); maior = mais colada
  var camSmooth = 3;
  // Vetores/quaternions temporários (alocados no initWorld — nunca no top-level).
  var _tv1 = null;
  var _tv2 = null;
  var _tq1 = null;
  // Base do WASD: frente/direita da CÂMERA achatadas no chão. Vetores PRÓPRIOS
  // (não reusam _tv1/_tv2) porque quem chama a base também chama moveForward e
  // companhia — aliasing aqui seria um bug invisível.
  var _camF = null;
  var _camR = null;

  // Grade espacial (plano XZ): a resposta do curso ao "getNearbyEntities O(n)".
  // Células por índice NUMÉRICO (gx * GRID_DIM + gz, de 0 a GRID_DIM² - 1, sem
  // chave de texto montada a cada consulta); cada entidade guarda a faixa de
  // células que ocupa e só re-insere quando os índices mudam.
  var GRID_DIM = 16;
  var gridCells = [];
  // Balde de quem passa da borda do mundo: a parte de dentro fica nas células e
  // a entidade entra também aqui. A consulta que passa da borda olha o balde, e
  // as células da beirada não acumulam o tiro que voou para longe.
  var gridOutside = [];
  // Dedup da consulta por CARIMBO (sem alloc + sem indexOf O(k²)); buffer de
  // resultado reusado (o chamador consome antes da próxima consulta). Scratch
  // de faixa evita alocar um array por entidade/quadro na sincronização.
  // Faixa = [gx0, gz0, gx1, gz1, fora (0/1)].
  var gridStamp = 0;
  var gridResults = [];
  var _rangeScratch = [0, 0, 0, 0, 0];
  var _rangeQScratch = [0, 0, 0, 0, 0];
  // "Para cada vizinho" reentrante sem alocar: um buffer por NÍVEL de chamada
  // (o gancho de um vizinho pode chamar forEachNear de novo).
  var _nearBufs = [];
  var _nearDepth = 0;
  // Raycast do mouse: só as entidades VIVAS (o mesh raiz de cada uma), mantidas
  // no nascer/recolher. O chão é um plano matemático, fora desta lista.
  var pickables = [];
  var _pickOwners = [];
  var _pickHits = [];
  // Matrizes do mouse: no máximo UMA atualização da cena por quadro (carimbo).
  // Depois do desenho o próprio renderer já atualizou, e o carimbo vale até o
  // próximo quadro.
  var _frameNo = 0;
  var _matrixFrame = -1;

  var SOUNDS = (typeof window !== 'undefined' && window.__SZGAME_SOUNDS && typeof window.__SZGAME_SOUNDS === 'object')
    ? window.__SZGAME_SOUNDS
    : {};
  // Imagens do projeto (data:URL) para textura de peça — semeado pelo assetsBridge.
  var ASSETS = (typeof window !== 'undefined' && window.__SZGAME_ASSETS && typeof window.__SZGAME_ASSETS === 'object')
    ? window.__SZGAME_ASSETS
    : {};
  var _texCache = null;
  // Raycast (mira/clique no mundo) e câmera 1ª pessoa — tudo LAZY (o Raycaster
  // só nasce ao usar; ambientes de teste sem ele seguem sem quebrar).
  // THREE.Raycaster (mira pelo mouse)
  var _ray = null;
  // { x, y } em coords normalizadas (-1..1)
  var _mouse = null;
  // botão/dedo apertado agora
  var mouseHeld = false;
  // apertou NESTE quadro (limpa com justPressed)
  var mouseJust = false;
  // rastreio do ponteiro já ligado?
  var _pickWired = false;
  // pointer-lock/olhar do FPS já ligado?
  var _fpsWired = false;
  // gesto de arrasto que controla o olhar no toque
  var _fpsTouchId = null;
  var _fpsTouchX = 0;
  var _fpsTouchY = 0;
  var _stepSystemsWarned = false;

  function warn(msg) {
    try { console.warn('SZGameKit3D: ' + msg); } catch (e) {}
  }

  // Aviso UMA vez por chave. Coisa chamada a cada quadro (tocar animação, por
  // exemplo) com um nome errado entupiria o console a 60/s e esconderia o resto.
  var _warned = {};
  function warnOnce(key, msg) {
    if (_warned[key]) return;
    _warned[key] = true;
    warn(msg);
  }

  // Acaso do motor. Sem semente = Math.random (cada partida diferente, o padrão).
  // COM semente = gerador próprio determinístico: a mesma semente dá exatamente a
  // mesma partida — enfeites no mesmo lugar, inimigos nascendo igual, faíscas
  // iguais. É o Mersenne semeado do curso (o ponto didático é a reprodutibilidade,
  // não o algoritmo — mulberry32 dá o mesmo em 5 linhas, e vendorizar o Mersenne
  // inteiro nesta string não se paga).
  // ⚠️ TODO acaso do motor passa por aqui — trocar por Math.random em qualquer
  // lugar fura o determinismo em silêncio.
  var _rngState = 0;
  var _rngOn = false;
  function rand() {
    if (!_rngOn) return Math.random();
    _rngState |= 0;
    _rngState = (_rngState + 0x6d2b79f5) | 0;
    var t = Math.imul(_rngState ^ (_rngState >>> 15), 1 | _rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function setSeed(n) {
    var s = num(n, 0);
    if (!s) { _rngOn = false; return; }
    _rngOn = true;
    _rngState = Math.floor(s) | 0;
  }

  // ---- 🏆 Placar, texto nos cantos, contagem, sorteio e tremor (regras COMUNS) ----
  // O fragmento compartilhado das regras de jogo 3D (game3dRules/runtime.ts), o mesmo do
  // Jogo 3D e do Mundo 3D. O sorteio passa pelo rand() acima, então o código do sorteio
  // repetível (setSeed) continua valendo. As telas, o fim de jogo e o recomeçar NÃO vêm de
  // lá: são os ESTADOS do jogo daqui (menu, jogando, pausado, fim, vitoria).
  /*__SZ_GAME_RULES_3D_RUNTIME__*/
  var rules = createSzGameRules({
    canvas: function () { return canvasEl; },
    // Acima do jogo e do balão de fala, abaixo das telas (1000).
    layerZ: 500,
    random: function () { return rand(); },
    warn: function (key, msg) { warnOnce('regras-' + key, msg); }
  });

  function num(v, fallback) {
    if (v == null || v === '') return fallback;
    var n = Number(v);
    return (typeof n === 'number' && isFinite(n)) ? n : fallback;
  }

  function text(v, fallback) {
    if (v == null) return fallback;
    return String(v);
  }

  // '#rgb'/'#rrggbb' -> {r,g,b} (0-255) ou null.
  function hexToRgb(hex) {
    var h = String(hex == null ? '' : hex).replace('#', '');
    if (h.length === 3) {
      h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    }
    // Rejeita hex malformado ANTES do parseInt (senão '12xy56' vira parse parcial
    // 18 e devolveria uma cor errada em silêncio em vez de null). Sem regex (o
    // arquivo vive num template literal): checa os 6 dígitos na mão.
    if (h.length !== 6) return null;
    for (var ci = 0; ci < 6; ci++) {
      var cc = h.charCodeAt(ci);
      var okDigit = cc >= 48 && cc <= 57;
      var okLower = cc >= 97 && cc <= 102;
      var okUpper = cc >= 65 && cc <= 70;
      if (!okDigit && !okLower && !okUpper) return null;
    }
    var n = parseInt(h, 16);
    if (!isFinite(n)) return null;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, alpha) {
    var c = hexToRgb(hex);
    if (!c) return 'rgba(34, 211, 238, ' + alpha + ')';
    return 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + alpha + ')';
  }

  // Mistura a cor com branco (0..1) — usada no horizonte do céu.
  function lighten(hex, amount) {
    var c = hexToRgb(hex);
    if (!c) return '#93c5fd';
    var r = Math.round(c.r + (255 - c.r) * amount);
    var g = Math.round(c.g + (255 - c.g) * amount);
    var b = Math.round(c.b + (255 - c.b) * amount);
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  }

  // Normaliza nome de tecla p/ o mapa (lowercase; apelidos comuns em PT).
  function normKey(k) {
    var s = String(k == null ? '' : k).toLowerCase();
    if (s === 'espaco' || s === 'espaço' || s === 'space' || s === 'barra de espaco' || s === 'barra de espaço') return ' ';
    if (s === 'esc') return 'escape';
    if (s === 'seta direita' || s === 'direita') return 'arrowright';
    if (s === 'seta esquerda' || s === 'esquerda') return 'arrowleft';
    if (s === 'seta para cima' || s === 'cima') return 'arrowup';
    if (s === 'seta para baixo' || s === 'baixo') return 'arrowdown';
    // Os códigos do dropdown COMUM das extensões 3D (KeyW, Digit1, ShiftLeft…), já em minúsculas.
    if (s.length === 4 && s.indexOf('key') === 0) return s.charAt(3);
    if (s.length === 6 && s.indexOf('digit') === 0) return s.charAt(5);
    if (s === 'shiftleft' || s === 'shiftright') return 'shift';
    return s;
  }

  // ---- Telas + HUD (o index.html/styles.css do kit, injetados por JS) ----

  function buildCss() {
    var glowStrong = rgba(config.accent, 0.5);
    var glowSoft = rgba(config.accent, 0.3);
    return '' +
      '#szg3k-stage { position: fixed; inset: 0; display: flex; justify-content: center; align-items: center; ' +
        'background: #05060f; overflow: hidden; ' +
        'font-family: var(--sz-game-ui-font); color: #eee; }' +
      '#szg3k-frame { position: relative; }' +
      '#szg3k-canvas { display: block; border: 4px solid #1f2337; background: ' + config.sky + '; }' +
      // Balão de fala: ancorado no MUNDO (o say projeta a posição da entidade a
      // cada quadro). translate(-50%,-100%) põe a ponta do balão na cabeça dela.
      '.szg3k-say { position: absolute; max-width: 40%; padding: 8px 12px; border-radius: 14px; ' +
      'background: rgba(255,255,255,0.95); color: #0f172a; font-size: 16px; font-weight: 600; ' +
      'line-height: 1.3; pointer-events: none; transform: translate(-50%, -100%); ' +
      'box-shadow: 0 4px 14px rgba(0,0,0,0.35); white-space: pre-wrap; }' +
      '.szg3k-panel { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); ' +
        'background: rgba(2, 4, 12, 0.55); backdrop-filter: blur(10px); ' +
        'border: 3px solid ' + config.accent + '; padding: 30px; border-radius: 15px; text-align: center; ' +
        'box-shadow: 0 0 30px ' + glowSoft + '; z-index: 1000; display: none; max-width: 82%; }' +
      '.szg3k-panel.szg3k-active { display: block; }' +
      '.szg3k-panel h1, .szg3k-panel h2 { color: ' + config.accent + '; margin: 0 0 20px 0; ' +
        'text-shadow: 0 0 20px ' + glowStrong + '; }' +
      '.szg3k-panel h1 { font-size: 40px; }' +
      '.szg3k-panel h2 { font-size: 35px; }' +
      '.szg3k-panel p { margin: 0 0 12px 0; font-size: 14px; min-height: 1em; }' +
      '.szg3k-panel button { background: rgba(0, 0, 0, 0.4); color: white; ' +
        'border: 2px solid ' + config.accent + '; padding: 12px 24px; margin: 8px; font-size: 16px; ' +
        'cursor: pointer; font-family: inherit; border-radius: 8px; transition: all 0.3s; ' +
        'box-shadow: 0 0 15px ' + rgba(config.accent, 0.2) + '; }' +
      '.szg3k-panel button:hover { background: ' + config.accent + '; ' +
        'box-shadow: 0 0 25px ' + glowStrong + '; transform: translateY(-2px); }' +
      '.szg3k-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; ' +
        'overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }' +
      '#szg3k-canvas:focus-visible { outline: none; box-shadow: inset 0 0 0 3px rgba(255,255,255,0.9), ' +
        'inset 0 0 0 5px rgba(0,0,0,0.55); }' +
      // Barra de vida flutuante: mesma mecânica do balão de fala (projetada por
      // quadro), um tico abaixo dele para os dois conviverem na mesma cabeça.
      '.szg3k-bar { position: absolute; width: 52px; height: 8px; border-radius: 5px; ' +
        'background: rgba(2, 4, 12, 0.72); border: 1px solid rgba(255,255,255,0.35); ' +
        'transform: translate(-50%, -100%); pointer-events: none; z-index: 450; }' +
      '.szg3k-bar i { display: block; height: 100%; border-radius: 4px; background: #4ade80; }';
  }

  function makeScreen(name, titleTag, titleText, bodyText) {
    var el = document.createElement('div');
    el.className = 'szg3k-panel';
    el.setAttribute('data-szg3k-screen', name);
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'false');
    el.setAttribute('aria-hidden', 'true');
    el.tabIndex = -1;
    var title = document.createElement(titleTag);
    title.id = 'szg3k-screen-title-' + Object.keys(screens).length;
    title.textContent = titleText;
    el.setAttribute('aria-labelledby', title.id);
    el.appendChild(title);
    var p = document.createElement('p');
    p.textContent = bodyText;
    el.appendChild(p);
    if (stageEl) stageEl.appendChild(el);
    var entry = { el: el, title: title, text: p, mainBtn: null };
    screens[name] = entry;
    return entry;
  }

  function makeButton(entry, label, fn) {
    var btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = function () {
      if (_hostPaused) return;
      resumeAudio();
      try { playEffect('click'); } catch (e) {}
      try { fn(); } catch (e) { warn('erro no clique do botão "' + label + '": ' + e); }
    };
    entry.el.appendChild(btn);
    if (!entry.mainBtn) entry.mainBtn = btn;
    return btn;
  }

  // Monta a casca do jogo (palco + moldura + canvas + telas prontas) — LAZY.
  // O canvas fica dentro de uma MOLDURA relative: o HUD e os painéis são
  // posicionados sobre a área do jogo (não sobre a janela inteira).
  function ensureShell() {
    if (shellReady) return true;
    try {
      if (typeof document === 'undefined' || !document || !document.body) return false;

      styleEl = document.createElement('style');
      styleEl.id = 'szg3k-style';
      styleEl.textContent = buildCss();
      document.head.appendChild(styleEl);

      stageEl = document.createElement('div');
      stageEl.id = 'szg3k-stage';
      stageEl.setAttribute('role', 'region');
      stageEl.setAttribute('aria-label', 'Jogo 3D interativo');
      var frame = document.createElement('div');
      frame.id = 'szg3k-frame';
      canvasEl = document.createElement('canvas');
      canvasEl.id = 'szg3k-canvas';
      canvasEl.width = config.w;
      canvasEl.height = config.h;
      canvasEl.tabIndex = 0;
      canvasEl.style.touchAction = 'none';
      canvasEl.setAttribute('aria-label', 'Cena do jogo 3D');
      canvasEl.setAttribute('aria-describedby', 'szg3k-description');
      frame.appendChild(canvasEl);
      hudLayer = frame;
      stageEl.appendChild(frame);
      a11yDescriptionEl = document.createElement('p');
      a11yDescriptionEl.id = 'szg3k-description';
      a11yDescriptionEl.className = 'szg3k-sr-only';
      a11yDescriptionEl.setAttribute('role', 'status');
      a11yDescriptionEl.setAttribute('aria-live', 'polite');
      a11yDescriptionEl.setAttribute('aria-atomic', 'true');
      a11yDescriptionEl.textContent = 'Jogo 3D interativo';
      stageEl.appendChild(a11yDescriptionEl);
      a11yHudEl = document.createElement('p');
      a11yHudEl.id = 'szg3k-hud-status';
      a11yHudEl.className = 'szg3k-sr-only';
      a11yHudEl.setAttribute('role', 'status');
      a11yHudEl.setAttribute('aria-live', 'polite');
      a11yHudEl.setAttribute('aria-atomic', 'true');
      stageEl.appendChild(a11yHudEl);
      document.body.appendChild(stageEl);

      var menu = makeScreen('menu', 'h1', 'Meu Jogo 3D', 'WASD ou setas para andar');
      makeButton(menu, 'Jogar', function () { api.setState('jogando'); });
      var pausa = makeScreen('pausa', 'h2', 'Pausa', '');
      makeButton(pausa, 'Continuar', function () { api.setState('jogando'); });
      makeButton(pausa, 'Sair para o menu', function () { api.returnToMenu(); });
      makeScreen('carregando', 'h2', 'Carregando...', 'Montando o mundo...');
      var fim = makeScreen('fim', 'h2', 'Fim de jogo', '');
      makeButton(fim, 'Jogar de novo', function () { api.setState('jogando'); });
      makeButton(fim, 'Sair para o menu', function () { api.returnToMenu(); });
      var vitoria = makeScreen('vitoria', 'h2', 'Vitória!', 'Você venceu!');
      makeButton(vitoria, 'Jogar de novo', function () { api.setState('jogando'); });
      makeButton(vitoria, 'Sair para o menu', function () { api.returnToMenu(); });

      shellReady = true;
      return true;
    } catch (e) {
      warn('não consegui montar a tela do jogo: ' + e);
      return false;
    }
  }

  function hideScreens(focusCanvas) {
    if (!shellReady) return;
    for (var name in screens) {
      var s = screens[name];
      if (s && s.el) {
        s.el.classList.remove('szg3k-active');
        s.el.setAttribute('aria-hidden', 'true');
      }
    }
    if (focusCanvas && canvasEl && canvasEl.focus) {
      try { canvasEl.focus({ preventScroll: true }); }
      catch (e) { warnOnce('focus-canvas', 'não consegui focar a cena do jogo: ' + e); }
    }
  }

  function showScreen(name) {
    if (!ensureShell()) return;
    var key = text(name, '');
    var entry = screens[key];
    if (!entry) {
      warn('a tela "' + key + '" não existe — crie com "Criar a tela" (prontas: menu, pausa, carregando, fim, vitoria)');
      return;
    }
    hideScreens(false);
    entry.el.classList.add('szg3k-active');
    entry.el.setAttribute('aria-hidden', 'false');
    if (a11yDescriptionEl) {
      a11yDescriptionEl.textContent = ['Jogo 3D interativo', entry.title.textContent, entry.text.textContent]
        .filter(Boolean).join('. ');
    }
    if (entry.el.focus) {
      try { entry.el.focus({ preventScroll: true }); }
      catch (e) { warnOnce('focus-screen', 'não consegui focar a tela "' + key + '": ' + e); }
    }
  }

  function applyStateScreens(name) {
    if (!shellReady) return;
    if (name === 'menu') showScreen('menu');
    else if (name === 'pausado') showScreen('pausa');
    else if (name === 'fim') showScreen('fim');
    else if (name === 'vitoria') showScreen('vitoria');
    else if (name === 'carregando') showScreen('carregando');
    else hideScreens(true);
  }

  function flushAccessibleHud() {
    a11yHudTimer = null;
    if (!a11yHudEl) return;
    var values = [];
    var keysList = Object.keys(a11yHudValues).sort();
    for (var i = 0; i < keysList.length; i++) {
      var value = a11yHudValues[keysList[i]];
      if (value) values.push(value);
    }
    var signature = values.join('. ');
    if (signature !== a11yHudSignature) {
      a11yHudSignature = signature;
      a11yHudEl.textContent = signature;
    }
    a11yHudLastAt = Date.now();
  }

  function resetAccessibleHud() {
    if (a11yHudTimer !== null) { clearTimeout(a11yHudTimer); a11yHudTimer = null; }
    a11yHudValues = Object.create(null);
    a11yHudSignature = '';
    a11yHudLastAt = -500;
    if (a11yHudEl) a11yHudEl.textContent = '';
  }

  function updateAccessibleHud(key, content) {
    if (content) a11yHudValues[key] = content;
    else delete a11yHudValues[key];
    var wait = 500 - (Date.now() - a11yHudLastAt);
    if (wait <= 0) {
      if (a11yHudTimer !== null) { clearTimeout(a11yHudTimer); a11yHudTimer = null; }
      flushAccessibleHud();
    } else if (a11yHudTimer === null) {
      a11yHudTimer = setTimeout(flushAccessibleHud, wait);
    }
  }

  // Texto num canto da tela: o gerenciador de cantos é o das regras comuns (pilha por canto,
  // texto vazio apaga). Aqui só se soma o anúncio para leitor de tela.
  function hudText(corner, value) {
    if (!ensureShell()) return;
    var key = text(corner, 'top-left');
    var content = text(value, '');
    rules.hudText(key, content);
    updateAccessibleHud(key, content);
  }

  function disposeMoldTemplate(mold, disposedMaterials) {
    if (!mold || mold.retired) return;
    mold.retired = true;
    disposeModelSkeletons(mold.template);
    releaseRetiredMoldMaterials(mold, disposedMaterials);
  }

  // A recipe owns primitive/reserve materials, including reserves replaced after loading.
  function releaseRetiredMoldMaterials(mold, disposedMaterials) {
    if (!mold.retired || mold.resourceCount !== 0) return;
    var seen = disposedMaterials || new Set();
    mold.ownedMaterials.forEach(function (material) {
      if (!material || !material.dispose || seen.has(material)) return;
      seen.add(material);
      try { material.dispose(); }
      catch (e) { warnOnce('dispose-mold', 'não consegui liberar um material antigo: ' + e); }
    });
    mold.ownedMaterials.clear();
    mold.template = null;
  }

  /*__SZ_GAME_KIT_3D_PROJECT_RUNTIME__*/

  // ---- Entrada (mapa de teclas com limpeza em blur/contextmenu) ----

  function bindInput() {
    window.addEventListener('keydown', function (e) {
      if (_hostPaused) return;
      resumeAudio();
      var k = String(e.key).toLowerCase();
      var wasDown = keys[k] === true;
      keys[k] = true;
      // O SO repete keydown enquanto a tecla fica segurada. Borda e toggle são
      // eventos da transição solta→pressionada, não de cada repetição nativa.
      if (wasDown || e.repeat === true) return;
      justPressed[k] = true;
      if (k === config.pauseKey) {
        if (state === 'jogando') setState('pausado');
        else if (state === 'pausado') setState('jogando');
      }
    });
    window.addEventListener('keyup', function (e) {
      keys[String(e.key).toLowerCase()] = false;
    });
    // O clique do mouse/dedo, no MESMO contrato das teclas: mouseDown = segurando,
    // mouseJust = só no quadro do aperto (limpo junto do justPressed). Sem isto o
    // "pick" só enxergava o cursor PARADO — point-and-click não tinha o CLIQUE.
    if (canvasEl && canvasEl.addEventListener) {
      canvasEl.addEventListener('pointerdown', function () {
        if (_hostPaused) return;
        resumeAudio();
        mouseHeld = true;
        mouseJust = true;
      });
    }
    var releasePointer = function () { mouseHeld = false; };
    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', function () {
      mouseHeld = false;
      mouseJust = false;
    });
    window.addEventListener('contextmenu', function () { keys = {}; justPressed = {}; });
    window.addEventListener('blur', function () { keys = {}; justPressed = {}; mouseHeld = false; mouseJust = false; releaseFpsInput(); });
    // Rastreia o ponteiro desde o COMEÇO (não só no 1º pick): senão o primeiro
    // clique da partida mirava o centro da tela, não onde a criança clicou.
    ensurePointer();
  }

  // ---- Canvas responsivo (régua fixa + letterbox por CSS; a resolução é do orçamento) ----

  function resizeCanvas() {
    if (!shellReady || !canvasEl) return;
    var ratio = config.w / config.h;
    var margin = 15;
    var availW = window.innerWidth - margin * 2;
    var availH = window.innerHeight - margin * 2;
    if (!(availW > 0) || !(availH > 0)) return;
    var w;
    var h;
    if (availW / availH > ratio) {
      h = availH;
      w = h * ratio;
    } else {
      w = availW;
      h = w / ratio;
    }
    canvasEl.style.width = w + 'px';
    canvasEl.style.height = h + 'px';
  }

  // Mantém a proporção e respeita simultaneamente pixels totais e lado da GPU.
  function fitRenderSize(width, height, maxSide) {
    var w = Math.max(1, num(width, 1280));
    var h = Math.max(1, num(height, 720));
    var side = Math.max(1, num(maxSide, 4096));
    var scale = Math.min(1, side / w, side / h, Math.sqrt(MAX_RENDER_PIXELS / (w * h)));
    return { w: Math.max(1, Math.floor(w * scale)), h: Math.max(1, Math.floor(h * scale)) };
  }

  // ---- Mundo three (renderer/cena/câmera/luz/céu/chão) — só no start ----

  function initWorld() {
    if (worldReady) return true;
    try {
      _tv1 = new THREE.Vector3();
      _tv2 = new THREE.Vector3();
      _tq1 = new THREE.Quaternion();
      _camF = new THREE.Vector3(0, 0, -1);
      _camR = new THREE.Vector3(1, 0, 0);

      /*__SZ_GAME_KIT_3D_MULTIPLAYER_RENDERER_TRY__*/
      renderer = new THREE.WebGLRenderer({ antialias: true, canvas: canvasEl });
      /*__SZ_GAME_KIT_3D_MULTIPLAYER_RENDERER_CATCH__*/
      var maxTexture = renderer.capabilities && renderer.capabilities.maxTextureSize
        ? renderer.capabilities.maxTextureSize
        : 4096;
      var fitted = fitRenderSize(config.w, config.h, maxTexture);
      config.w = fitted.w;
      config.h = fitted.h;
      // A régua (config.w/h) não muda com a janela: as contas do aluno são as mesmas. O
      // orçamento põe o pixel ratio que leva a régua ao tamanho REAL do canvas na tela.
      renderBudget.resize();
      if (renderer.shadowMap) renderer.shadowMap.enabled = config.shadows !== false;
      if (THREE.ACESFilmicToneMapping) renderer.toneMapping = THREE.ACESFilmicToneMapping;

      scene = new THREE.Scene();
      applySky();
      if (_pendingEnvironmentTexture) {
        var pendingEnvironment = _pendingEnvironmentTexture;
        _pendingEnvironmentTexture = null;
        useEnvironmentTexture(pendingEnvironment);
      }

      camera = new THREE.PerspectiveCamera(60, config.w / config.h, 0.1, Math.max(1000, config.world * 6));

      ambientLight = new THREE.AmbientLight(0xffffff, config.ambient);
      scene.add(ambientLight);
      if (config.fog) {
        scene.fog = new THREE.Fog(config.fog.color, config.fog.near, config.fog.far);
      }
      var sun = new THREE.DirectionalLight(0xffffff, 1.0);
      sun.position.set(config.world * 0.35, config.world * 0.55, config.world * 0.25);
      sun.castShadow = true;
      if (sun.shadow && sun.shadow.camera) {
        var half = config.world * 0.6;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = config.world * 2;
        sun.shadow.camera.left = -half;
        sun.shadow.camera.right = half;
        sun.shadow.camera.top = half;
        sun.shadow.camera.bottom = -half;
        // Anti-acne do curso. Aqui importa AINDA MAIS que lá: o nosso ortho cobre
        // o mundo inteiro (texel de sombra maior) — sem o bias, superfícies rasantes
        // ficam listradas.
        sun.shadow.normalBias = 0.05;
      }
      // Mapa (2048/1024) e filtro (PCFSoft/PCF) pelo nível do orçamento.
      sunLight = sun;
      renderBudget.applyShadow(sun);
      scene.add(sun);

      var groundGeo = new THREE.PlaneGeometry(config.world, config.world);
      var groundMat = new THREE.MeshStandardMaterial({ color: config.ground });
      groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      for (var pli = 0; pli < pendingLights.length; pli++) attachPointLight(pendingLights[pli]);
      pendingLights.length = 0;

      // Câmera default: órbita arrastável em volta do centro do mundo.
      if (camMode.kind === 'orbit') setOrbit(camMode.dist);
      updateCamera(0);

      worldReady = true;
      prepareImportedScene();
      renewHostScene('scene');
      return true;
    } catch (e) {
      warn('não consegui montar o mundo 3D: ' + e);
      return false;
    }
  }

  // Céu = degradê da cor escolhida para um horizonte mais claro (canvas 2D).
  function applySky() {
    if (!scene) return;
    clearEnvironmentTexture();
    scene.environment = null;
    if (scene.background && scene.background.isTexture) {
      disposeTexture(scene.background, 'dispose-sky');
    }
    scene.background = null;
    try {
      var cv = document.createElement('canvas');
      cv.width = 2;
      cv.height = 256;
      var g = cv.getContext('2d');
      if (!g) {
        scene.background = new THREE.Color(config.sky);
        return;
      }
      var grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, config.sky);
      // Horizonte: cor explícita (setSky com 2 cores) ou um tom mais claro do topo.
      grad.addColorStop(1, config.skyBottom ? config.skyBottom : lighten(config.sky, 0.55));
      g.fillStyle = grad;
      g.fillRect(0, 0, 2, 256);
      scene.background = new THREE.CanvasTexture(cv);
    } catch (e) {
      try { scene.background = new THREE.Color(config.sky); } catch (e2) {}
    }
  }

  // ---- 💡 Luz & céu (atmosfera) — mexer depois do start ----

  function attachPointLight(opts) {
    if (!THREE.PointLight) return;
    var p = new THREE.PointLight(opts.color, opts.intensity, 0);
    p.position.set(opts.x, opts.y, opts.z);
    // A fase em que a luz acendeu (a troca de fase apaga as da fase que acabou).
    p.userData.szLevelEpoch = levelEpoch;
    scene.add(p);
    extraLights.push(p);
  }
  function removePointLight(light) {
    if (scene && light) scene.remove(light);
    if (light && light.dispose) {
      try { light.dispose(); } catch (e) { warnOnce('dispose-light', 'não consegui liberar uma luz antiga: ' + e); }
    }
  }
  function addLight(color, x, y, z, intensity) {
    if (extraLights.length + pendingLights.length >= MAX_EXTRA_LIGHTS) {
      warnOnce('light-limit', 'o mundo já tem ' + MAX_EXTRA_LIGHTS + ' luzes extras — reutilize as existentes');
      return;
    }
    var opts = {
      color: text(color, '#ffffff'),
      x: num(x, 0), y: num(y, 5), z: num(z, 0),
      intensity: Math.max(0, num(intensity, 1))
    };
    if (!worldReady) { pendingLights.push(opts); return; }
    attachPointLight(opts);
  }
  function setFog(color, near, far) {
    config.fog = {
      color: text(color, '#9ca3af'),
      near: num(near, 8),
      far: num(far, config.world)
    };
    if (worldReady && THREE.Fog) {
      scene.fog = new THREE.Fog(config.fog.color, config.fog.near, config.fog.far);
    }
  }
  function setSkyRuntime(top, bottom) {
    _skyPhotoRequest++;
    clearPendingEnvironmentTexture();
    config.sky = text(top, config.sky);
    if (bottom != null) config.skyBottom = text(bottom, '');
    if (worldReady) applySky();
  }
  function setAmbient(intensity) {
    config.ambient = Math.max(0, num(intensity, 0.55));
    if (ambientLight) ambientLight.intensity = config.ambient;
  }

  function clearDecor() {
    var disposedMaterials = new Set();
    for (var d = 0; d < decor.length; d++) {
      var old = decor[d];
      if (old.parent) old.parent.remove(old);
      // A geometria é COMPARTILHADA (UNIT_GEOS) — não dispor aqui; só o material.
      if (old.material && old.material.dispose && !disposedMaterials.has(old.material)) {
        disposedMaterials.add(old.material);
        try { old.material.dispose(); } catch (e) { warnOnce('dispose-decor', 'não consegui liberar um material de enfeite: ' + e); }
      }
    }
    decor.length = 0;
  }

  // Enfeites procedurais (pedras cinzas + cristais na cor de destaque).
  function scatterDecor(count) {
    if (!worldReady && !initWorldLater('Espalhar enfeites')) return;
    var asked = Math.floor(num(count, 16));
    if (asked > MAX_DECOR) warnOnce('enfeites-64', 'espalhar enfeites usa no máximo 64: espalhei 64.');
    var n = Math.max(0, Math.min(MAX_DECOR, asked));
    clearDecor();
    var radius = config.world * 0.45;
    // Geometrias-unidade COMPARTILHADAS pelos enfeites (antes cada um alocava a
    // sua — até 64 geometrias à toa). São liberadas no disposeAll (UNIT_GEOS).
    var rockGeo = unitGeo('rock');
    var crystalGeo = unitGeo('crystal');
    // O cristal é UM material só (todos usam o accent) — antes cada um dos ~32
    // alocava um idêntico à toa. A pedra mantém o material próprio: a variação de
    // cinza por pedra é de propósito. O clearDecor deduplica o material
    // compartilhado antes de descartá-lo.
    var crystalMat = new THREE.MeshStandardMaterial({ color: config.accent });
    if (crystalMat.emissive && crystalMat.emissive.set) {
      crystalMat.emissive.set(config.accent);
      crystalMat.emissiveIntensity = 0.25;
    }
    for (var i = 0; i < n; i++) {
      var isRock = i % 2 === 0;
      var geo = isRock ? rockGeo : crystalGeo;
      var mat;
      if (isRock) {
        var shade = 90 + Math.floor(rand() * 60);
        mat = new THREE.MeshStandardMaterial({ color: 'rgb(' + shade + ', ' + shade + ', ' + (shade + 8) + ')' });
      } else {
        mat = crystalMat;
      }
      var mesh = new THREE.Mesh(geo, mat);
      var ang = rand() * Math.PI * 2;
      var dist = Math.sqrt(rand()) * radius;
      var s = isRock ? (0.5 + rand() * 1.3) : (0.4 + rand() * 0.8);
      mesh.scale.set(s, isRock ? s * 0.7 : s * 1.6, s);
      mesh.position.set(Math.cos(ang) * dist, (isRock ? s * 0.35 : s * 0.8), Math.sin(ang) * dist);
      mesh.rotation.y = rand() * Math.PI * 2;
      // ⭐ Enfeite NÃO projeta sombra: é cenário. O passe de sombra roda sobre o
      // playfield inteiro (não é cortado pelo frustum da câmera), então cada
      // enfeite que projetava dobrava a si mesmo lá — até 64 desenhos à toa.
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      // Enfeite não anda: congela a matriz (o mesmo ganho do estático das
      // entidades, aqui direto porque não passa pelo stepEntity).
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      decor.push(mesh);
    }
  }

  // Blocos de mundo usados antes do start: avisa (o mundo nasce no start).
  function initWorldLater(label) {
    warn('"' + label + '" só funciona durante a partida — deixe-o num "Quando…" (ex.: Quando o jogo entrar no estado jogando)');
    return false;
  }

  // ---- Grade espacial (plano XZ, células esparsas) ----

  // Índice da célula num eixo: -1 antes da borda do mundo, GRID_DIM depois dela
  // (NaN conta como fora). A borda exata (+metade) ainda é a última célula.
  function gridIndex(v) {
    var half = config.world / 2;
    var t = (v + half) / (config.world || 1);
    if (!(t >= 0)) return -1;
    if (t > 1) return GRID_DIM;
    var i = Math.floor(t * GRID_DIM);
    return i >= GRID_DIM ? GRID_DIM - 1 : i;
  }

  // Faixa de células (cortada na borda) + a marca de "passa da borda".
  // Quem fica todo fora sai com a faixa vazia (início maior que o fim).
  function gridRangeInto(out, x, z, half) {
    var a0 = gridIndex(x - half);
    var b0 = gridIndex(z - half);
    var a1 = gridIndex(x + half);
    var b1 = gridIndex(z + half);
    out[4] = (a0 < 0 || b0 < 0 || a1 >= GRID_DIM || b1 >= GRID_DIM) ? 1 : 0;
    out[0] = a0 < 0 ? 0 : a0;
    out[1] = b0 < 0 ? 0 : b0;
    out[2] = a1 >= GRID_DIM ? GRID_DIM - 1 : a1;
    out[3] = b1 >= GRID_DIM ? GRID_DIM - 1 : b1;
    return out;
  }

  function gridInsert(e, range) {
    for (var gx = range[0]; gx <= range[2]; gx++) {
      for (var gz = range[1]; gz <= range[3]; gz++) {
        var k = gx * GRID_DIM + gz;
        (gridCells[k] || (gridCells[k] = [])).push(e);
      }
    }
    if (range[4]) gridOutside.push(e);
    e._gi = range;
  }

  function gridRemove(e) {
    var r = e._gi;
    if (!r) return;
    for (var gx = r[0]; gx <= r[2]; gx++) {
      for (var gz = r[1]; gz <= r[3]; gz++) {
        var cell = gridCells[gx * GRID_DIM + gz];
        if (!cell) continue;
        var idx = cell.indexOf(e);
        if (idx !== -1) cell.splice(idx, 1);
      }
    }
    if (r[4]) {
      var oi = gridOutside.indexOf(e);
      if (oi !== -1) gridOutside.splice(oi, 1);
    }
    e._gi = null;
  }

  // Recalcula a faixa de células; só re-insere se os índices mudaram. A faixa
  // mora num array da PRÓPRIA entidade (_gr), reescrito no lugar: andar de
  // célula não aloca.
  function gridSync(e) {
    // A grade só guarda VIVOS: o recycle já tirou o morto, e devolvê-lo à grade
    // vazaria uma célula por ciclo (as consultas filtram, mas a lista só cresce).
    if (!e._alive) return;
    var m = molds[e._mold];
    var half = m ? Math.max(0.5, m.radius) : 0.5;
    var p = e.mesh.position;
    var r = gridRangeInto(_rangeScratch, p.x, p.z, half);
    var old = e._gi;
    if (old && old[0] === r[0] && old[1] === r[1] && old[2] === r[2] && old[3] === r[3] && old[4] === r[4]) return;
    gridRemove(e);
    var keep = e._gr || (e._gr = [0, 0, 0, 0, 0]);
    keep[0] = r[0]; keep[1] = r[1]; keep[2] = r[2]; keep[3] = r[3]; keep[4] = r[4];
    gridInsert(e, keep);
  }

  // Vizinhos brutos num raio (broad-phase) — o chamador refina por distância.
  // Dedup por carimbo (_stamp); devolve o BUFFER reusado gridResults (o
  // chamador consome antes da próxima consulta; nested = snapshot em buffer próprio).
  function gridQuery(x, z, radius) {
    gridStamp++;
    gridResults.length = 0;
    var r = gridRangeInto(_rangeQScratch, x, z, radius);
    var c;
    for (var gx = r[0]; gx <= r[2]; gx++) {
      for (var gz = r[1]; gz <= r[3]; gz++) {
        var cell = gridCells[gx * GRID_DIM + gz];
        if (!cell) continue;
        for (var i = 0; i < cell.length; i++) {
          c = cell[i];
          if (c._stamp !== gridStamp) {
            c._stamp = gridStamp;
            gridResults.push(c);
          }
        }
      }
    }
    // A consulta passa da borda: quem está fora do mundo também pode estar perto.
    if (r[4]) {
      for (var oi = 0; oi < gridOutside.length; oi++) {
        c = gridOutside[oi];
        if (c._stamp !== gridStamp) {
          c._stamp = gridStamp;
          gridResults.push(c);
        }
      }
    }
    return gridResults;
  }

  // ---- Lista do raycast do mouse (as entidades vivas) ----

  function pickAdd(e) {
    if (e._pi >= 0 || !e.mesh) return;
    e._pi = pickables.length;
    pickables.push(e.mesh);
    _pickOwners.push(e);
  }

  // Tira em O(1): o último ocupa o lugar de quem saiu (a ordem não importa, o
  // raycast ordena os acertos pela distância).
  function pickRemove(e) {
    var i = e._pi;
    if (!(i >= 0)) return;
    e._pi = -1;
    if (_pickOwners[i] !== e) return;
    var last = pickables.length - 1;
    if (i !== last) {
      pickables[i] = pickables[last];
      _pickOwners[i] = _pickOwners[last];
      _pickOwners[i]._pi = i;
    }
    pickables.pop();
    _pickOwners.pop();
  }

  // Quem nasce ou é teleportado DEPOIS da atualização do quadro ganha a matriz
  // na hora (só o mesh dele): o mouse acerta onde ele está, não onde estava.
  function freshPickMatrix(e) {
    if (_matrixFrame === _frameNo && e && e.mesh && e.mesh.updateMatrixWorld) e.mesh.updateMatrixWorld(true);
  }

  // ---- Moldes (aparência por composição de peças) + pool + spawner ----

  // Cunha unitária (rampa) — 6 vértices, 8 triângulos. Caixa de -0.5..0.5 em X e
  // Z; em Y vai de 0 (base) até a reta que sobe de z=-0.5 (altura 0) a z=+0.5
  // (altura 1). Feita na mão porque o three não tem primitiva de cunha (e addons
  // de geometria não valem o download). computeVertexNormals dá a sombra certa.
  function wedgeGeo() {
    var g = new THREE.BufferGeometry();
    // 0..3 = base (y=0); 4..5 = aresta alta (y=1, z=+0.5)
    var v = [
      -0.5, 0, -0.5,   0.5, 0, -0.5,   0.5, 0, 0.5,   -0.5, 0, 0.5,
      -0.5, 1, 0.5,    0.5, 1, 0.5
    ];
    var idx = [
      // base
      0, 2, 1,  0, 3, 2,
      // topo (a rampa em si)
      3, 4, 2,  2, 4, 5,
      // ré (parede alta, z=+0.5)...
      0, 1, 5,  0, 5, 4,
      // lateral direita
      1, 2, 5,
      0, 4, 3                     // lateral esquerda
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  var UNIT_GEOS = null;
  function unitGeo(shape) {
    if (!UNIT_GEOS) UNIT_GEOS = {};
    if (UNIT_GEOS[shape]) return UNIT_GEOS[shape];
    var g;
    if (shape === 'sphere') g = new THREE.SphereGeometry(0.5, 20, 14);
    else if (shape === 'cylinder') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
    else if (shape === 'cone') g = new THREE.ConeGeometry(0.5, 1, 20);
    // Plano deitado no chão (para pisos/paredes); rosca (donut) e pirâmide.
    else if (shape === 'plane') g = new THREE.PlaneGeometry(1, 1);
    else if (shape === 'torus') g = new THREE.TorusGeometry(0.35, 0.15, 12, 24);
    else if (shape === 'pyramid') g = new THREE.ConeGeometry(0.5, 1, 4);
    // Rampa: cunha unitária feita na mão (o three não tem). Sobe ao longo de +Z:
    // em z=-0.5 a altura é 0 (pé) e em z=+0.5 é 1 (topo). O COLISOR de rampa usa
    // exatamente essa reta (ver rampHeight) — malha e colisão casam por construção.
    else if (shape === 'rampa') g = wedgeGeo();
    // Enfeites do cenário (facetados) — compartilhados pelo scatterDecor.
    else if (shape === 'rock') g = new THREE.IcosahedronGeometry(0.5, 0);
    else if (shape === 'crystal') g = new THREE.OctahedronGeometry(0.5, 0);
    else g = new THREE.BoxGeometry(1, 1, 1);
    UNIT_GEOS[shape] = g;
    return g;
  }

`

const gameKit3DRuntimeAfterModelSource = `
  // Textura de imagem do projeto (data:URL) → cache global + pixel-nítida.
  function moldTexture(asset) {
    var a = text(asset, '');
    if (!a || !THREE.TextureLoader) return null;
    var url = ASSETS[a] || (a.indexOf('data:') === 0 ? a : null);
    if (!url) return null;
    if (!_texCache) _texCache = {};
    if (_texCache[url]) return _texCache[url];
    var tex = new THREE.TextureLoader().load(url);
    if (THREE.NearestFilter) {
      tex.magFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
    }
    // Imagem de COR entra como sRGB (o curso faz o mesmo no loadTexture): sem
    // isto o pipeline ACES amostra o albedo como linear e a estampa escurece.
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    _texCache[url] = tex;
    return tex;
  }

  function defineMold(name, opts, buildFn) {
    var k = text(name, '');
    if (!k) { warn('"Criar o molde 3D" precisa de um nome'); return; }
    var previousMold = molds[k];
    if (!previousMold && moldCount >= MAX_MOLDS) {
      warnOnce('mold-limit', 'o mundo já tem ' + MAX_MOLDS + ' moldes — reutilize um molde existente');
      return;
    }
    var o = (opts && typeof opts === 'object') ? opts : {};
    var group;
    try {
      group = new THREE.Group();
    } catch (e) {
      warn('não consegui criar o molde "' + k + '": ' + e);
      return;
    }
    var mold = {
      name: k,
      health: Math.max(1, num(o.health, 30)),
      speed: num(o.speed, 3),
      template: group,
      ownedMaterials: new Set(),
      resourceCount: 0,
      resourceRevision: 0,
      retired: false,
      parts: 0,
      radius: 0.5,
      // Caixa LOCAL do colisor (origem = pés, y=0). min/max em vez de meia-largura
      // simétrica: peça fora do centro não infla mais a caixa (uma peça em x=5 com
      // w=1 vira 4.5..5.5, e não ±5.5 para cada lado) e peça ABAIXO de y=0 entra
      // na caixa (antes o fundo era grampeado em 0 e a peça ficava sem colisão).
      col: {
        // 0 caixa · 1 bola · 2 cápsula · 3 rampa
        kind: 0,
        minX: 0, maxX: 0,
        minY: 0, maxY: 0,
        minZ: 0, maxZ: 0,
        // bola/cápsula: raio
        r: 0.5,
        rampAxis: 2, rampY0: 0, rampY1: 0 // rampa: sobe ao longo de Z (2) ou X (0)
      },
      // DERIVADOS da caixa (finishMoldBox) — mantidos porque a grade e o resto do
      // motor já os lêem. hw/hd = meia-extensão; top = altura.
      hw: 0, hd: 0, top: 0,
      // A caixa de CADA peça (centro + meia-extensão), para recalcular a união quando um
      // modelo importado chega e a caixa dele vira a medida encaixada (o que se vê).
      partBoxes: [],
      solid: false,
      trigger: false,
      // Barra de vida flutuante sobre cada entidade viva deste molde (showHealthBar).
      healthBar: false,
      // Quique: 0 = não quica. Vale como COISA QUE CAI e como SUPERFÍCIE — o maior
      // dos dois manda (ver contact).
      bounce: 0,
      // Atrito: -1 = "não definido". Precisa do sentinela porque o mesmo campo
      // serve a dois papéis com defaults OPOSTOS: como SUPERFÍCIE, não-definido
      // vale 0 (gelo — sempre foi assim); como COISA QUE ANDA, vale 1 (sem
      // opinião, quem manda é o chão). Fora isso, o mais escorregadio vence.
      friction: -1,
      // Gravidade-padrão do molde (só quem chama "ter física de" define): o spawn
      // aplica por entidade. 0 = o molde não opina, a criança usa "cair com".
      gravity: 0,
      // Nome do .glb de que este molde é feito ('' = só peças). O spawn usa para
      // montar o mixer da entidade; o "no estado X, tocar Y" usa para achar os
      // clipes.
      model: '',
      modelClips: null,
      modelTriangles: 0,
      modelMeshes: 0,
      modelBones: 0,
      modelMaterials: 0,
      modelDrawCalls: 0,
      stateAnims: null           // estado -> { clip, loop }
    };
    if (!previousMold) moldCount++;
    molds[k] = mold;
    if (!pools[k]) pools[k] = { active: [], free: [], _sweeping: 0 };
    if (previousMold) {
      disposeMoldTemplate(previousMold, new Set());
      discardStaleModelResources(pools[k], mold);
    }
    // O corpo de blocos roda AGORA, com o molde corrente implícito (as peças
    // se montam nele) — mesmo padrão do defineShape/defineLook do 2D.
    if (typeof buildFn === 'function') {
      _currentMold = mold;
      try { buildFn(); } catch (e) { warn('erro ao montar as peças do molde "' + k + '": ' + e); }
      _currentMold = null;
    }
    if (mold.parts === 0) {
      // Molde sem peça nenhuma: um cubinho da cor de destaque (nunca invisível).
      _currentMold = mold;
      part({ shape: 'box', color: config.accent, w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 });
      _currentMold = null;
    }
  }

  // Meia-extensão da geometria UNITÁRIA de cada forma, em coords LOCAIS da peça
  // (antes do scale). Só o plano é girado no part() (deita em XZ), então leva um
  // flag: o giro de -90 em X mapeia (x,y,z) -> (x, z, -y), ou seja o 'h' vira
  // PROFUNDIDADE e o 'd' não participa. Era exatamente o que a conta antiga
  // errava (usava eixo e parâmetro trocados).
  var UNIT_HALF = {
    box:      { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    sphere:   { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    cylinder: { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    cone:     { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    pyramid:  { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    rampa:    { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    // raio 0.35 + tubo 0.15
    torus:    { x: 0.5, y: 0.5, z: 0.15, rot: 0 },
    plane:    { x: 0.5, y: 0.5, z: 0,    rot: 1 },
    modelo:   { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    rock:     { x: 0.5, y: 0.5, z: 0.5,  rot: 0 },
    crystal:  { x: 0.5, y: 0.5, z: 0.5,  rot: 0 }
  };
  // Espessura MÍNIMA de qualquer eixo do colisor. É load-bearing: sem ela, o
  // plano (que tem espessura ZERO de verdade) vira um colisor sem volume e a
  // criança atravessa o próprio piso — a correção honesta da caixa CRIARIA essa
  // regressão. 10 cm é fino de ver e grosso de colidir.
  var MIN_THICK = 0.1;
  var _ext = { x: 0, y: 0, z: 0 };

  function partExtents(shape, w, h, d, out) {
    var u = UNIT_HALF[shape] || UNIT_HALF.box;
    if (u.rot) {
      out.x = u.x * w;
      // espessura da folha (≈0) vira o eixo vertical
      out.y = u.z * d;
      // a altura da folha vira PROFUNDIDADE
      out.z = u.y * h;
    } else {
      out.x = u.x * w;
      out.y = u.y * h;
      out.z = u.z * d;
    }
    return out;
  }

  // A caixa local do colisor = UNIÃO das caixas das peças (min/max de verdade).
  function unionMoldBox(mold) {
    var c = mold.col;
    var boxes = mold.partBoxes;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      var x = b.x + (b.cx || 0), y = b.y + (b.cy || 0), z = b.z + (b.cz || 0);
      if (i === 0 || x - b.ex < c.minX) c.minX = x - b.ex;
      if (i === 0 || x + b.ex > c.maxX) c.maxX = x + b.ex;
      if (i === 0 || y - b.ey < c.minY) c.minY = y - b.ey;
      if (i === 0 || y + b.ey > c.maxY) c.maxY = y + b.ey;
      if (i === 0 || z - b.ez < c.minZ) c.minZ = z - b.ez;
      if (i === 0 || z + b.ez > c.maxZ) c.maxZ = z + b.ez;
    }
    finishMoldBox(mold);
  }

  // Deriva da caixa local o que o resto do motor já lê (grade, alcance, topo).
  function finishMoldBox(mold) {
    var c = mold.col;
    // Espessura mínima: cresce simetricamente em volta do centro do eixo magro.
    if (c.maxX - c.minX < MIN_THICK) {
      var mx = (c.minX + c.maxX) / 2; c.minX = mx - MIN_THICK / 2; c.maxX = mx + MIN_THICK / 2;
    }
    if (c.maxY - c.minY < MIN_THICK) {
      var my = (c.minY + c.maxY) / 2; c.minY = my - MIN_THICK / 2; c.maxY = my + MIN_THICK / 2;
    }
    if (c.maxZ - c.minZ < MIN_THICK) {
      var mz = (c.minZ + c.maxZ) / 2; c.minZ = mz - MIN_THICK / 2; c.maxZ = mz + MIN_THICK / 2;
    }
    mold.hw = (c.maxX - c.minX) / 2;
    mold.hd = (c.maxZ - c.minZ) / 2;
    mold.top = c.maxY;
    // Raio da grade: o canto mais longe da origem no plano XZ.
    var rx = Math.max(Math.abs(c.minX), Math.abs(c.maxX));
    var rz = Math.max(Math.abs(c.minZ), Math.abs(c.maxZ));
    mold.radius = Math.max(0.5, Math.sqrt(rx * rx + rz * rz));
    // Bola/cápsula: raio derivado da caixa (o maior semi-eixo horizontal).
    c.r = Math.max(mold.hw, mold.hd);
    // Rampa: sobe ao longo de +Z, de minY (no minZ) até maxY (no maxZ).
    c.rampY0 = c.minY;
    c.rampY1 = c.maxY;
  }

  function part(opts) {
    var mold = _currentMold;
    if (!mold) {
      warn('o bloco "Peça" só funciona DENTRO de "Criar o molde 3D"');
      return;
    }
    if (mold.parts >= MAX_PARTS) {
      warn('molde com peças demais — o teto é ' + MAX_PARTS + ' por molde');
      return;
    }
    var o = (opts && typeof opts === 'object') ? opts : {};
    var shape = text(o.shape, 'box');
    var w = Math.max(0.05, num(o.w, 1));
    var h = Math.max(0.05, num(o.h, 1));
    var d = Math.max(0.05, num(o.d, 1));
    var x = num(o.x, 0);
    var y = num(o.y, 0.5);
    var z = num(o.z, 0);
    try {
      var color = text(o.color, config.accent);
      var mat = new THREE.MeshStandardMaterial({ color: color });
      mold.ownedMaterials.add(mat);
      // Acabamento da peça. 'brilho' = emissivo → o bloom pega e a peça ACENDE
      // (é o controle explícito do neon que faltava; antes só os cristais brilhavam).
      var kind = text(o.material, 'normal');
      if (kind === 'metal') {
        mat.metalness = 1;
        mat.roughness = 0.25;
      } else if (kind === 'vidro') {
        mat.transparent = true;
        mat.opacity = 0.4;
        mat.roughness = 0;
      } else if (kind === 'brilho') {
        if (mat.emissive && mat.emissive.set) mat.emissive.set(color);
        mat.emissiveIntensity = 1.4;
      }
      // Textura de imagem do projeto (opcional): a peça ganha o desenho.
      var tex = o.texture ? moldTexture(o.texture) : null;
      if (tex) mat.map = tex;
      var mesh;
      // A caixa DESTA peça entra na união do molde antes de o modelo chegar (o modelo pode
      // chegar na mesma hora, se já estiver no cache).
      partExtents(shape, w, h, d, _ext);
      // dx/dy/dz: a medida DECLARADA (quem hospeda encaixa a instância por ela, não pelo GLB).
      var partBox = { x: x, y: y, z: z, ex: _ext.x, ey: _ext.y, ez: _ext.z, dx: _ext.x, dy: _ext.y, dz: _ext.z };
      mold.partBoxes.push(partBox);
      if (shape === 'modelo') {
        // Peça = MODELO do projeto. O GLB chega assíncrono (import do addon +
        // parse), então a peça nasce com um cubo de reserva e o modelo entra no
        // lugar quando fica pronto. O start() espera os modelos dos moldes
        // definidos ANTES dele, então o caso comum nunca aparece quebrado; um
        // molde definido DEPOIS do start troca o cubo só nos spawns FUTUROS (quem
        // nasceu durante o parse fica com o reserva).
        // ⭐ O SUPORTE não é esticado: quem recebe o W×H×D é só o cubo de reserva. O modelo
        // é ENCAIXADO na caixa (cabe inteiro, sem esticar) e a colisão vira a medida dele.
        mesh = new THREE.Group();
        var holder = mesh;
        // O molde ANOTA de qual modelo ele é feito: o spawn precisa saber para
        // clonar com esqueleto (SkeletonUtils) e montar o mixer da entidade. Só
        // UM modelo animado por molde: com dois, o mixer usaria os clipes de um
        // e o aviso de "animação não existe" MENTIRIA (a animação existe, só é do
        // outro modelo). Avisa na hora certa em vez de enganar depois.
        if (mold.model && mold.model !== text(o.model, '')) {
          warnOnce('twomodel:' + mold.name, 'o molde "' + mold.name + '" tem mais de um modelo (.glb); a animação usa só o último ("' + text(o.model, '') + '")');
        }
        mold.model = text(o.model, '');
        mold.modelClips = null;
        var modelName = mold.model;
        var modelInstalled = false;
        var installModel = function (hit) {
          if (modelInstalled || disposed || molds[mold.name] !== mold) return;
          try {
            var imported = cloneModel(hit.scene);
            var fitted = models.fit(imported, hit, { mode: 'contain', box: { w: w, h: h, d: d }, anchor: 'center' });
            while (holder.children.length) holder.remove(holder.children[0]);
            holder.add(imported);
            modelInstalled = true;
            // A colisão é a caixa de CONTATO do modelo (sem as peças szSemContato), com o centro
            // dela (cx/cy/cz); o encaixe na caixa declarada continua pela caixa inteira.
            var touch = fitted.contact;
            partBox.ex = touch.hw;
            partBox.ey = touch.hh;
            partBox.ez = touch.hd;
            partBox.cx = touch.x;
            partBox.cy = touch.y;
            partBox.cz = touch.z;
            unionMoldBox(mold);
            if (mold.model === modelName) mold.modelClips = hit.clips;
            mold.modelTriangles += hit.metrics.triangles;
            mold.modelMeshes += hit.metrics.meshes;
            mold.modelBones += hit.metrics.bones;
            mold.modelMaterials += hit.metrics.materials;
            mold.modelDrawCalls += hit.metrics.drawCalls;
            mold.resourceRevision++;
            discardStaleModelResources(pools[mold.name], mold);
          } catch (e) {
            warnOnce('model-clone:' + mold.name, 'não consegui preparar o modelo do molde "' + mold.name + '": ' + e);
          }
        };
        var ready = loadModel(o.model, installModel);
        if (ready) installModel(ready);
        if (!modelInstalled) {
          var reserve = new THREE.Mesh(unitGeo('box'), mat);
          reserve.scale.set(w, h, d);
          holder.add(reserve);
        }
      } else {
        mesh = new THREE.Mesh(unitGeo(shape), mat);
        mesh.scale.set(w, h, d);
      }
      // Plano nasce deitado no chão (deita a folha em XZ) — piso/parede útil.
      if (shape === 'plane') mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mold.template.add(mesh);
      mold.resourceRevision++;
      discardStaleModelResources(pools[mold.name], mold);
      mold.parts += 1;
      // Caixa LOCAL do colisor: UNIÃO das caixas de cada peça (min/max de verdade,
      // não meia-largura simétrica). Uma peça só em x=5 não faz mais o molde
      // colidir do lado oposto, e peça abaixo de y=0 passa a contar.
      // A peça de RAMPA manda no formato do colisor (cunha em vez de caixa).
      if (shape === 'rampa') mold.col.kind = 3;
      unionMoldBox(mold);
    } catch (e) {
      warn('não consegui criar a peça: ' + e);
    }
  }

  // Entidade nova com TODAS as propriedades (identidade pública de uma única vida).
  function blankEntity() {
    return {
      mesh: null,
      vx: 0, vy: 0, vz: 0,
      drag: 0,
      speed: 0,
      health: 0, maxHealth: 0,
      state: '',
      stateTime: 0,
      // Transições são uma pequena transação por entidade. Um gancho de saída ou
      // entrada pode pedir outro estado; a fila preserva a ordem sem reentrar no
      // estado antigo nem deixar a chamada externa sobrescrever a interna.
      _stateChanging: false,
      _stateQueue: [],
      // Física: gravidade própria (0 = desligada) e se está pisando em algo.
      gravity: 0,
      grounded: false,
      // 0 = colide com sólidos · 1 = fantasma (atravessa tudo). É POR ENTIDADE e
      // não por molde de propósito: os casos interessantes são por instância (o
      // tiro mágico que passa a cerca, o inimigo fantasma, a câmera que entra na
      // parede) — um flag por molde obrigaria a criança a criar um 2º molde.
      body: 0,
      // Normal do chão sob os pés (o que decide o grounded, em vez do desempate
      // de eixo): (0,1,0) no plano, inclinada na rampa.
      nx: 0, ny: 0, nz: 0,
      // Plataforma que está me carregando (+ geração do recurso reutilizado).
      _ride: null, _rideGen: 0,
      // Geração da barra de vida já criada (stepBars recria quando difere).
      _barGen: 0,
      // Deslocamento DESTA entidade neste quadro (o passageiro soma o da
      // plataforma). Sai de pos - _l, então captura integração E teleporte por
      // place() — velocidade sozinha perderia o segundo.
      _dx: 0, _dy: 0, _dz: 0,
      _lx: 0, _ly: 0, _lz: 0,
      // Zona: mapa visitante -> geração de TODOS que já estão dentro. Um único
      // carimbo não distingue duas entidades na mesma geração de slots do pool.
      _inside: null,
      // A "gaveta" de dados da criança (cronômetro/alvo/contador por entidade).
      // Zerada a cada nascimento — nunca vaza da vida que usou o recurso antes.
      data: null,
      // Ronda do "Patrulhar entre": qual ponta é o alvo agora e a pausa que falta
      // nela. Declarados aqui pelo mesmo motivo do _anim abaixo (forma final).
      _patrolLeg: 0,
      _patrolWait: 0,
      _alive: false,
      _mold: '',
      _iFrames: 0,
      // Animação do modelo: mixer/clipes/ação são POR ENTIDADE (o mesh é dela).
      // Declarados aqui só para o objeto nascer com a forma final — trocar a forma
      // depois faz o motor de JS re-otimizar o objeto quente.
      _anim: null,
      _mixer: null,
      _clips: null,
      _action: null,
      // Custo do modelo reclamado por ESTA vida; guardado na entidade porque o
      // molde pode ser redefinido antes de ela ser recolhida.
      _modelCost: null,
      // Owner/revision describe the cloned resource, not whichever recipe now has this name.
      _resourceOwner: null,
      _resourceRevision: 0,
      // Geração: incrementa a cada nascimento do recurso gráfico reutilizado.
      _gen: 0,
      _gi: null,
      // Array da faixa de células desta vida (reescrito no lugar pelo gridSync).
      _gr: null,
      // Lugar na lista do raycast do mouse (-1 = fora dela).
      _pi: -1,
      // Carimbo da última consulta de grade que já viu esta entidade (dedup O(1)).
      _stamp: 0
    };
  }

  // O pool guarda recursos caros; o objeto-entidade público nunca é ressuscitado.
  function pooledResources(e) {
    return {
      mesh: e.mesh,
      anim: e._anim,
      mixer: e._mixer,
      clips: e._clips,
      gen: e._gen,
      owner: e._resourceOwner,
      revision: e._resourceRevision
    };
  }

  function resetActiveModelCost() {
    activeModelCost.triangles = 0;
    activeModelCost.meshes = 0;
    activeModelCost.bones = 0;
    activeModelCost.materials = 0;
    activeModelCost.drawCalls = 0;
  }

  // Orçamento é do FRAME inteiro, não de cada molde isolado.
  function activeModelBudgetProblem(m) {
    if (activeModelCost.triangles + m.modelTriangles > MAX_ACTIVE_MODEL_TRIANGLES) return 'triângulos';
    if (activeModelCost.meshes + m.modelMeshes > MAX_ACTIVE_MODEL_MESHES) return 'malhas';
    if (activeModelCost.bones + m.modelBones > MAX_ACTIVE_MODEL_BONES) return 'ossos';
    if (activeModelCost.materials + m.modelMaterials > MAX_ACTIVE_MODEL_MATERIALS) return 'materiais';
    if (activeModelCost.drawCalls + m.modelDrawCalls > MAX_ACTIVE_MODEL_DRAW_CALLS) return 'chamadas de desenho';
    return '';
  }

  function claimActiveModelCost(e, m) {
    var cost = {
      triangles: m.modelTriangles,
      meshes: m.modelMeshes,
      bones: m.modelBones,
      materials: m.modelMaterials,
      drawCalls: m.modelDrawCalls
    };
    e._modelCost = cost;
    activeModelCost.triangles += cost.triangles;
    activeModelCost.meshes += cost.meshes;
    activeModelCost.bones += cost.bones;
    activeModelCost.materials += cost.materials;
    activeModelCost.drawCalls += cost.drawCalls;
  }

  function releaseActiveModelCost(e) {
    var cost = e && e._modelCost;
    if (!cost) return;
    activeModelCost.triangles = Math.max(0, activeModelCost.triangles - cost.triangles);
    activeModelCost.meshes = Math.max(0, activeModelCost.meshes - cost.meshes);
    activeModelCost.bones = Math.max(0, activeModelCost.bones - cost.bones);
    activeModelCost.materials = Math.max(0, activeModelCost.materials - cost.materials);
    activeModelCost.drawCalls = Math.max(0, activeModelCost.drawCalls - cost.drawCalls);
    e._modelCost = null;
  }

  function spawn(name, x, y, z) {
    if (!worldReady) {
      warn('"Nascer" só funciona durante a partida — use dentro de "quando o jogo entrar no estado jogando"');
      return null;
    }
    var k = text(name, '');
    var m = molds[k];
    if (!m) {
      warn('o molde "' + k + '" não existe — crie com "Criar o molde 3D"');
      return null;
    }
    var budgetProblem = activeModelBudgetProblem(m);
    if (budgetProblem) {
      warnOnce('model-live-budget:' + budgetProblem, 'os modelos 3D no jogo chegaram ao limite de ' + budgetProblem + ' — tire algum do jogo antes de fazer nascer outro');
      return null;
    }
    if (totalAlive >= MAX_ENTITIES) {
      if (!entityLimitWarned) {
        entityLimitWarned = true;
        warn('o mundo lotou (' + MAX_ENTITIES + ' objetos) — tire do jogo os que não servem mais');
      }
      return null;
    }
    var pool = pools[k] || (pools[k] = { active: [], free: [], _sweeping: 0 });
    var resource = pool.free.pop();
    while (resource && (resource.owner !== m || resource.revision !== m.resourceRevision)) {
      disposeModelResource(resource);
      resource = pool.free.pop();
    }
    var e = blankEntity();
    if (resource) {
      e.mesh = resource.mesh;
      e._anim = resource.anim;
      e._mixer = resource.mixer;
      e._clips = resource.clips;
      e._gen = resource.gen;
    } else {
      try {
        // cloneModel compartilha geometria e material E,
        // ⭐ quando há SkinnedMesh, REAMARRA o esqueleto aos ossos deste clone.
        // O clone comum do Object3D compartilha o esqueleto por referência: o
        // mixer da entidade animaria os ossos do CLONE enquanto a malha deforma
        // pelos ossos do TEMPLATE, que ninguém move — todo boneco rigado ficava
        // parado em bind pose, sem um aviso. Molde só de peças cai no clone comum
        // (sem SkeletonUtils) e não paga nada.
        e.mesh = cloneModel(m.template);
        m.resourceCount++;
      } catch (err) {
        warn('não consegui fazer nascer do molde "' + k + '": ' + err);
        return null;
      }
    }
    e._resourceOwner = m;
    e._resourceRevision = m.resourceRevision;
    // Ponte mesh→entidade para o raycast. Na reutilização aponta para a vida NOVA,
    // nunca para o handle morto que devolveu o mesh ao pool.
    if (e.mesh.userData) e.mesh.userData.szEntity = e;
    else e.mesh.userData = { szEntity: e };
    // Entra (ou volta) para a cena — o recycle removeu ao recolher. scene.add num
    // filho que já está lá é no-op, então nascer de novo sem recolher é seguro.
    if (scene && e.mesh.parent !== scene) scene.add(e.mesh);
    e.mesh.visible = true;
    // ⭐ Re-arma o auto-update: uma vida ESTÁTICA anterior congelou a matriz
    // (matrixAutoUpdate=false) e o ramo estático só re-assa quando o flag está
    // ligado — sem isto, o renascido do pool RENDERIZAVA (e recebia raycast) no
    // lugar da vida passada, com o .position já no lugar novo. Fantasma.
    e.mesh.matrixAutoUpdate = true;
    e.mesh.position.set(num(x, 0), num(y, 0), num(z, 0));
    e.mesh.rotation.set(0, 0, 0);
    e.mesh.scale.set(1, 1, 1);
    e.vx = 0; e.vy = 0; e.vz = 0;
    e.drag = 0;
    e.speed = m.speed;
    e.health = m.health;
    e.maxHealth = m.health;
    e.stateTime = 0;
    // Gravidade-padrão do molde ("ter física de bola/caixa/…"). Molde que não
    // opina nasce em 0, exatamente como antes — "fazer cair com" segue mandando.
    e.gravity = m.gravity ? -Math.abs(m.gravity) : 0;
    e.grounded = false;
    // Higiene do pool: tudo que a vida anterior do recurso pôde sujar volta ao zero
    // (mesmo motivo do data = {} logo abaixo).
    e.body = 0;
    e.nx = 0; e.ny = 0; e.nz = 0;
    e._ride = null; e._rideGen = 0;
    e._dx = 0; e._dy = 0; e._dz = 0;
    e._lx = num(x, 0); e._ly = num(y, 0); e._lz = num(z, 0);
    // Se este slot já foi uma zona em outra vida, nenhuma entrada atravessa o
    // recycle. O Map só nasce para moldes trigger, na passada própria de zonas.
    e._inside = null;
    // Gaveta de dados NOVA a cada nascimento — nunca herda o lixo da vida anterior
    // do pool (era o vazamento de campo custom entre vidas).
    e.data = {};
    e._patrolLeg = 0;
    e._patrolWait = 0;
    e._alive = true;
    e._mold = k;
    e._iFrames = 0;
    // Mixer POR ENTIDADE (cada boneco anima no tempo dele). Slot reusado do pool
    // já tem o seu — não remonta, só rebobina.
    if (!e._mixer) attachMixer(e, m);
    else e._action = null;
    // O animador do pool passa a responder por ESTA vida (o "terminou a animação" confere) e
    // volta à velocidade normal: a vida anterior pode ter pedido câmera lenta.
    if (e._anim) {
      e._anim._szEntity = e;
      e._anim.setSpeed(1);
    }
    e._gen = (e._gen || 0) + 1;
    e._gi = null;
    pool.active.push(e);
    totalAlive += 1;
    claimActiveModelCost(e, m);
    gridSync(e);
    pickAdd(e);
    freshPickMatrix(e);
    // Toda entidade NASCE no estado 'parado' (a FSM do curso): os ganchos de
    // entrar rodam já no nascimento.
    /*__SZ_GAME_KIT_3D_MULTIPLAYER_CREATED__*/
    e.state = '';
    setEntityState(e, 'parado');
    return e;
  }

  function spawnFrom(name, src) {
    if (!isEntity(src)) return null;
    var e = spawn(name, posAxis(src, 'x'), posAxis(src, 'y'), posAxis(src, 'z'));
    if (e && src && src.mesh && e.mesh.quaternion && src.mesh.quaternion) {
      e.mesh.quaternion.copy(src.mesh.quaternion);
    }
    return e;
  }

  // Anel de tiros: faz nascer N entidades do molde ao redor da fonte, cada uma
  // voando para FORA (o ataque de chefão / bullet-hell na unha). Reusa o spawn
  // (respeita o teto global do pool). O molde do tiro decide o desenho.
  function spawnRing(mold, count, from, speed) {
    if (!isEntity(from)) return;
    var n = Math.floor(num(count, 8));
    if (n < 1) n = 1;
    // teto de bom senso por anel (o pool ainda tem o teto global)
    if (n > 60) n = 60;
    var sp = num(speed, 6);
    var cx = posAxis(from, 'x');
    var cy = posAxis(from, 'y');
    var cz = posAxis(from, 'z');
    for (var i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2;
      var e = spawn(mold, cx, cy, cz);
      // bateu o teto global de entidades
      if (!e) break;
      // +Z é a frente do curso; o vetor unitário girado por ang dá (sin, 0, cos).
      e.vx = Math.sin(ang) * sp;
      e.vz = Math.cos(ang) * sp;
    }
  }

  function isEntity(e) {
    return !!(e && typeof e === 'object' && e.mesh && e._alive === true);
  }

  // "Quem é você?" — o filtro de identidade das zonas e dos vizinhos. É o
  // isValidTarget do curso em forma de pergunta: o "quem" do gancho de zona
  // pode ser QUALQUER corpo que entrou (herói, bola, tiro), e sem perguntar o
  // molde a moeda conta ponto para o tiro perdido que passou por ela.
  function isMold(e, mold) {
    return isEntity(e) && e._mold === text(mold, '');
  }

  function posAxis(e, axis) {
    if (!isEntity(e) || !e.mesh.position) return 0;
    var v = e.mesh.position[axis];
    return (typeof v === 'number' && isFinite(v)) ? v : 0;
  }

  function recycle(e) {
    if (!e || typeof e !== 'object' || !e._mold) return;
    if (!e._alive) return;
    /*__SZ_GAME_KIT_3D_MULTIPLAYER_REMOVED__*/
    importedArrivals.delete(e);
    // Para a animação ANTES de baixar o _alive: o stopAnim passa pelo isEntity, que
    // exige entidade viva — invertido, ele saía calado e a ação seguia mexendo nos
    // ossos de um boneco invisível até o slot ser reusado.
    if (e._mixer) stopAnim(e);
    releaseActiveModelCost(e);
    e._alive = false;
    e._iFrames = 0;
    // SAI da cena (não só invisível). Recolhido, o mesh continuava sendo
    // percorrido pelo updateMatrixWorld, pelo projectObject do renderer e pelo
    // raycast do pick — um enxame morto pesava por nada. O spawn re-adiciona.
    if (e.mesh && scene) scene.remove(e.mesh);
    gridRemove(e);
    pickRemove(e);
    totalAlive = Math.max(0, totalAlive - 1);
    var pool = pools[e._mold];
    if (!pool) return;
    // Dentro de uma varredura (contador > 0), a compactação no fim devolve ao
    // free[]; fora dela, devolvemos agora (senão ficava presa no active[]).
    if (pool._sweeping === 0) {
      var idx = pool.active.indexOf(e);
      if (idx > -1) {
        pool.active.splice(idx, 1);
        returnModelResource(pool, e);
      }
    }
  }

  function compact(pool) {
    for (var i = pool.active.length - 1; i >= 0; i--) {
      if (!pool.active[i]._alive) {
        var dead = pool.active[i];
        pool.active.splice(i, 1);
        returnModelResource(pool, dead);
      }
    }
  }

  function releaseAll(pool, disposedResources) {
    for (var i = 0; i < pool.active.length; i++) {
      var e = pool.active[i];
      /*__SZ_GAME_KIT_3D_MULTIPLAYER_RELEASED__*/
      if (e._alive) {
        totalAlive = Math.max(0, totalAlive - 1);
        releaseActiveModelCost(e);
      }
      if (e._mixer) stopAnim(e);
      e._alive = false;
      e._iFrames = 0;
      if (e.mesh && scene) scene.remove(e.mesh);
      gridRemove(e);
      pickRemove(e);
      returnModelResource(pool, e, disposedResources);
    }
    pool.active.length = 0;
  }

  function recycleAll(name) {
    var pool = pools[text(name, '')];
    if (pool) releaseAll(pool);
  }

  function forEachAlive(name, fn) {
    var pool = pools[text(name, '')];
    if (!pool || typeof fn !== 'function') return;
    // Contador de profundidade: varreduras ANINHADAS (ex.: forEachNear no mesmo
    // molde dentro de um gancho de step) não podem compactar no meio da externa.
    pool._sweeping++;
    for (var i = pool.active.length - 1; i >= 0; i--) {
      var e = pool.active[i];
      if (!e || !e._alive) continue;
      try {
        fn(e);
      } catch (err) {
        // Avisa UMA vez por CALLBACK (flag persistente na fn) — senão 60×/s afoga.
        if (!fn.__szg3kWarned) {
          fn.__szg3kWarned = true;
          warn('erro no "Para cada … que está no jogo": ' + err);
        }
      }
    }
    pool._sweeping--;
    if (pool._sweeping === 0) compact(pool);
  }

  function countAlive(name) {
    var pool = pools[text(name, '')];
    if (!pool) return 0;
    var n = 0;
    for (var i = 0; i < pool.active.length; i++) {
      if (pool.active[i]._alive) n++;
    }
    return n;
  }

  function cullFar(name, dist) {
    var pool = pools[text(name, '')];
    if (!pool) return;
    var d = Math.max(1, num(dist, 60));
    var d2 = d * d;
    pool._sweeping++;
    for (var i = 0; i < pool.active.length; i++) {
      var e = pool.active[i];
      if (!e || !e._alive || !e.mesh) continue;
      var p = e.mesh.position;
      if (p.x * p.x + p.y * p.y + p.z * p.z > d2) recycle(e);
    }
    pool._sweeping--;
    if (pool._sweeping === 0) compact(pool);
  }

  function startSpawner(mold, seconds, where) {
    var k = text(mold, '');
    if (!k) return;
    var mode = text(where, 'edge') === 'anywhere' ? 'anywhere' : 'edge';
    // Dedupe por molde: religar SUBSTITUI o ritmo (senão o bloco dentro de
    // "quando entrar em jogando" dobrava a taxa a cada "Jogar de novo").
    for (var i = 0; i < spawners.length; i++) {
      if (spawners[i].mold === k) {
        spawners[i].interval = Math.max(0.05, num(seconds, 2));
        spawners[i].where = mode;
        spawners[i].timer = 0;
        return;
      }
    }
    spawners.push({ mold: k, interval: Math.max(0.05, num(seconds, 2)), timer: 0, where: mode });
  }

  function stopSpawner(mold) {
    var k = text(mold, '');
    for (var i = spawners.length - 1; i >= 0; i--) {
      if (spawners[i].mold === k) spawners.splice(i, 1);
    }
  }

  function spawnFromSpawner(sp) {
    var radius = config.world * 0.45;
    var ang = rand() * Math.PI * 2;
    var dist = sp.where === 'anywhere' ? Math.sqrt(rand()) * radius : radius;
    spawn(sp.mold, Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
  }

  /*__SZ_GAME_KIT_3D_PHYSICS_RUNTIME__*/
  // ---- Comportamentos (a matemática do curso pronta em blocos) ----

  // A base do WASD: para onde a CÂMERA olha, achatado no plano do chão.
  // ⭐ É o que faz "W entra na tela" valer em TODOS os modos de câmera, que é
  // como todo jogo 3D de verdade funciona (Mario 64, Zelda). Antes o WASD andava
  // por eixo FIXO do mundo (W = -Z sempre): certo por acidente na câmera de cima,
  // torto 40° na de órbita e EXATAMENTE ao contrário na que segue — porque a
  // câmera que segue fica ATRÁS do alvo, olhando para +Z.
  // Lê a orientação REAL da câmera (não o modo), então já nasce certo para
  // qualquer câmera futura, e o amortecimento do seguir suaviza a base de graça.
  function camBasisXZ() {
    _camF.set(0, 0, -1);
    if (camera) {
      camera.getWorldDirection(_camF);
      _camF.y = 0;
      // Olhando reto para baixo (câmera de cima): o topo da tela é -Z.
      if (_camF.lengthSq() < 0.000000000001) _camF.set(0, 0, -1);
      else _camF.normalize();
    }
    // A direita da tela = cross(cima, -frente), achatada.
    _camR.set(-_camF.z, 0, _camF.x);
  }

  // Anda no chão pela base da câmera (o miolo do WASD e do 1ª pessoa).
  function moveOnCamBasis(e, sp) {
    var mf = 0;
    var mr = 0;
    if (keys.w || keys.arrowup) mf += 1;
    if (keys.s || keys.arrowdown) mf -= 1;
    if (keys.d || keys.arrowright) mr += 1;
    if (keys.a || keys.arrowleft) mr -= 1;
    if (!mf && !mr) {
      e.vx = 0;
      e.vz = 0;
      return;
    }
    camBasisXZ();
    var dx = _camF.x * mf + _camR.x * mr;
    var dz = _camF.z * mf + _camR.z * mr;
    var len = Math.sqrt(dx * dx + dz * dz);
    if (len > 0.000001) {
      e.vx = (dx / len) * sp;
      e.vz = (dz / len) * sp;
    } else {
      e.vx = 0;
      e.vz = 0;
    }
  }

  function moveWithKeys(e, speed) {
    if (!isEntity(e)) return;
    moveOnCamBasis(e, num(speed, 8));
  }

  // ---- 🏃 Física jogável (gravidade/pulo/plataforma) ----

  function fall(e, g) {
    if (!isEntity(e)) return;
    // Gravidade para BAIXO (o valor é a força; negativo interno).
    e.gravity = -Math.abs(num(g, 20));
  }
  function jump(e, force) {
    if (!isEntity(e)) return;
    if (e.grounded) {
      e.vy = Math.abs(num(force, 8));
      e.grounded = false;
    }
  }
  // Recalcula os gates globais (custo zero p/ jogo que não usa sólido/zona).
  function refreshSolidGates() {
    anySolid = false; anyTrigger = false; anyCarrier = false;
    _minSolidThin = 1e9;
    for (var k in molds) {
      var m = molds[k];
      if (m.trigger) { anyTrigger = true; continue; }
      if (!m.solid) continue;
      anySolid = true;
      // O critério do substep é o sólido mais FINO do mundo — não a espessura do
      // movedor: um movedor gordo atravessa uma parede fina do mesmo jeito.
      var c = m.col;
      var thin = Math.min(c.maxX - c.minX, Math.min(c.maxY - c.minY, c.maxZ - c.minZ));
      if (thin < _minSolidThin) _minSolidThin = thin;
      // Velocidade é da ENTIDADE e pode mudar em runtime. Todo sólido é uma
      // plataforma potencial, então as entidades sólidas andam antes dos
      // passageiros no mesmo quadro, mesmo se o molde nasceu com velocidade 0.
      anyCarrier = true;
    }
  }
  function makeSolid(mold) {
    var m = molds[text(mold, '')];
    if (!m) return;
    m.solid = true;
    m.trigger = false;
    refreshSolidGates();
  }
  // Zona: detecta quem entra, mas NÃO empurra (moeda, porta, armadilha).
  function makeTrigger(mold) {
    var m = molds[text(mold, '')];
    if (!m) return;
    m.trigger = true;
    m.solid = false;
    refreshSolidGates();
  }
  // Fantasma POR ENTIDADE: atravessa tudo que é sólido.
  function passThrough(e, on) {
    if (!isEntity(e)) return;
    e.body = on === false ? 0 : 1;
  }
  function setBounce(mold, amount) {
    var m = molds[text(mold, '')];
    if (m) m.bounce = Math.max(0, Math.min(1, num(amount, 0)));
  }
  function setFriction(mold, amount) {
    var m = molds[text(mold, '')];
    if (m) m.friction = Math.max(0, Math.min(1, num(amount, 0)));
  }
  // Tipos de física prontos: um bloco só e o molde se comporta como a COISA que
  // ele é. É o atalho por cima dos ajustes finos (colisor/quique/atrito/cair),
  // que continuam valendo para quem quiser afinar.
  var PHYS_TYPES = {
    bola:       { col: 1, bounce: 0.7,  friction: 0.4,  g: 20 },
    caixa:      { col: 0, bounce: 0.1,  friction: 0.7,  g: 20 },
    personagem: { col: 2, bounce: 0,    friction: 0.9,  g: 20 },
    gelo:       { col: 0, bounce: 0.05, friction: 0.02, g: 20 },
    flutuante:  { col: 1, bounce: 0.3,  friction: 0.1,  g: 0 }
  };
  function setPhysics(mold, type) {
    var m = molds[text(mold, '')];
    if (!m) return;
    var t = PHYS_TYPES[text(type, 'caixa')];
    if (!t) t = PHYS_TYPES.caixa;
    m.col.kind = t.col;
    m.bounce = t.bounce;
    m.friction = t.friction;
    m.gravity = t.g;
    refreshSolidGates();
  }
  // Formato invisível que colide: caixa (padrão) · bola · cápsula.
  function setCollider(mold, shape) {
    var m = molds[text(mold, '')];
    if (!m) return;
    var s = text(shape, 'box');
    m.col.kind = s === 'sphere' ? 1 : (s === 'capsule' ? 2 : 0);
    refreshSolidGates();
  }
  function onOverlap(mold, fn) {
    var k = text(mold, '');
    if (!k || typeof fn !== 'function') return;
    if (!overlapHooks[k]) overlapHooks[k] = [];
    overlapHooks[k].push(fn);
  }
  // Plataforma pronta: WASD/setas no plano (preserva a queda) + pulo com espaço.
  function platformerKeys(e, speed, jumpForce) {
    if (!isEntity(e)) return;
    if (!e.gravity) e.gravity = -20;
    moveOnCamBasis(e, num(speed, 8));
    if ((keys[' '] || justPressed[' ']) && e.grounded) {
      e.vy = Math.abs(num(jumpForce, 9));
      e.grounded = false;
    }
  }

  function seek(who, target) {
    if (!isEntity(who) || !isEntity(target)) return;
    var dx = target.mesh.position.x - who.mesh.position.x;
    var dy = target.mesh.position.y - who.mesh.position.y;
    var dz = target.mesh.position.z - who.mesh.position.z;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (!(len > 0.0001)) { who.vx = 0; who.vy = 0; who.vz = 0; return; }
    var sp = num(who.speed, 3);
    who.vx = (dx / len) * sp;
    who.vy = (dy / len) * sp;
    who.vz = (dz / len) * sp;
  }

  // Irmão do seek para um PONTO do mundo: anda rumo a x/z na velocidade do
  // molde, SÓ no plano — o Y continua da gravidade (um patrulheiro com física
  // de personagem segue pisando no chão). Perto o bastante do destino, para de
  // empurrar (senão a entidade vibra em cima do ponto para sempre).
  function seekPoint(who, x, z) {
    if (!isEntity(who)) return;
    var dx = num(x, 0) - who.mesh.position.x;
    var dz = num(z, 0) - who.mesh.position.z;
    var len = Math.sqrt(dx * dx + dz * dz);
    if (!(len > 0.05)) { who.vx = 0; who.vz = 0; return; }
    var sp = num(who.speed, 3);
    who.vx = (dx / len) * sp;
    who.vz = (dz / len) * sp;
  }

  /*__SZ_GAME_KIT_3D_GAMEPLAY_RUNTIME__*/

  // Mira suave da torre do curso: slerp com t = 1 - exp(-suavidade · dt).
  function aimAt(who, target, smooth) {
    if (!isEntity(who) || !isEntity(target) || !_tv1) return;
    _tv1.copy(target.mesh.position).sub(who.mesh.position);
    _tv1.y = 0;
    if (!(_tv1.lengthSq() > 0.000001)) return;
    _tv1.normalize();
    _tq1.setFromUnitVectors(_tv2.set(0, 0, 1), _tv1);
    // λ default 8 (o curso usa 10 na torre; a criança pode subir a suavidade).
    var lambda = Math.max(0.1, num(smooth, 8));
    var t = 1 - Math.exp(-lambda * currentDt);
    who.mesh.quaternion.slerp(_tq1, t);
    touchStatic(who);
  }

  // "Já mirou?" da torre: frente · direção-do-alvo > 0.999.
  function isAimingAt(who, target) {
    if (!isEntity(who) || !isEntity(target) || !_tv1) return false;
    _tv1.copy(target.mesh.position).sub(who.mesh.position);
    _tv1.y = 0;
    if (!(_tv1.lengthSq() > 0.000001)) return true;
    _tv1.normalize();
    _tv2.set(0, 0, 1).applyQuaternion(who.mesh.quaternion);
    _tv2.y = 0;
    if (!(_tv2.lengthSq() > 0.000001)) return false;
    _tv2.normalize();
    return _tv1.dot(_tv2) > 0.999;
  }

  // Recompõe a matriz AGORA se ela está congelada (entidade estática). Todo
  // setter que escreve a transform de uma entidade que pode estar parada
  // (place/setYaw/lookAt/aimAt) chama isto — senão o congelamento do stepEntity
  // engoliria o movimento em silêncio (a coisa mudava de posição por dentro e não
  // na tela). updateMatrix marca matrixWorldNeedsUpdate, então o render seguinte
  // recompõe o matrixWorld mesmo com o auto-update desligado.
  function touchStatic(e) {
    if (e && e.mesh && e.mesh.matrixAutoUpdate === false) e.mesh.updateMatrix();
  }

  function faceVelocity(e) {
    if (!isEntity(e)) return;
    if (Math.abs(e.vx) < 0.000001 && Math.abs(e.vz) < 0.000001) return;
    e.mesh.rotation.set(0, Math.atan2(e.vx, e.vz), 0);
    touchStatic(e);
  }

  function moveForward(e, speed) {
    if (!isEntity(e) || !_tv1) return;
    var sp = num(speed, 6);
    _tv1.set(0, 0, 1).applyQuaternion(e.mesh.quaternion);
    e.vx = _tv1.x * sp;
    e.vy = _tv1.y * sp;
    e.vz = _tv1.z * sp;
  }

  function lookAt(who, target) {
    if (!isEntity(who) || !isEntity(target)) return;
    who.mesh.lookAt(target.mesh.position.x, who.mesh.position.y, target.mesh.position.z);
    touchStatic(who);
  }

  function distanceBetween(a, b) {
    if (!isEntity(a) || !isEntity(b)) return Infinity;
    var dx = a.mesh.position.x - b.mesh.position.x;
    var dy = a.mesh.position.y - b.mesh.position.y;
    var dz = a.mesh.position.z - b.mesh.position.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // ---- Vizinhança (grade espacial encapsulada) ----

  function forEachNear(e, mold, radius, fn) {
    if (!isEntity(e) || typeof fn !== 'function') return;
    var k = text(mold, '');
    var r = Math.max(0.1, num(radius, 10));
    var r2 = r * r;
    var pool = pools[k];
    if (!pool) return;
    var raw = gridQuery(e.mesh.position.x, e.mesh.position.z, r);
    // Os acertos vão para o buffer DESTE nível: o gancho pode chamar forEachNear
    // de novo (o nível de baixo usa outro buffer) e a lista externa não muda.
    var hits = _nearBufs[_nearDepth] || (_nearBufs[_nearDepth] = []);
    hits.length = 0;
    for (var i = 0; i < raw.length; i++) {
      var other = raw[i];
      if (other === e || !other._alive || other._mold !== k) continue;
      var dx = other.mesh.position.x - e.mesh.position.x;
      var dy = other.mesh.position.y - e.mesh.position.y;
      var dz = other.mesh.position.z - e.mesh.position.z;
      if (dx * dx + dy * dy + dz * dz <= r2) hits.push(other);
    }
    _nearDepth++;
    pool._sweeping++;
    try {
      for (var hI = 0; hI < hits.length; hI++) {
        if (!hits[hI]._alive) continue;
        try {
          fn(hits[hI]);
        } catch (err) {
          if (!fn.__szg3kWarned) {
            fn.__szg3kWarned = true;
            warn('erro no "Para cada … do molde … a até … de": ' + err);
          }
        }
      }
    } finally {
      _nearDepth--;
      // Solta as referências (o buffer fica para a próxima consulta deste nível).
      hits.length = 0;
      pool._sweeping--;
      if (pool._sweeping === 0) compact(pool);
    }
  }

  // O mais próximo desse molde. Menor distância dentro do buffer da grade.
  function nearestOfList(list, e, k) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var other = list[i];
      if (!other._alive || other === e || other._mold !== k) continue;
      var dx = other.mesh.position.x - e.mesh.position.x;
      var dy = other.mesh.position.y - e.mesh.position.y;
      var dz = other.mesh.position.z - e.mesh.position.z;
      var d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) { bestD = d; best = other; }
    }
    return best;
  }

  // Mais próximo do molde — USA A GRADE (a razão de ela existir). Raio dobrando:
  // acha rápido quando o alvo está por perto (o caso comum torre→inimigo); só cai
  // na varredura do pool inteiro quando não há ninguém por perto (raro).
  function nearest(mold, e) {
    if (!isEntity(e)) return null;
    var k = text(mold, '');
    var pool = pools[k];
    if (!pool) return null;
    var cellSize = config.world / GRID_DIM;
    var px = e.mesh.position.x;
    var pz = e.mesh.position.z;
    var ep = e.mesh.position;
    for (var mult = 2; mult <= GRID_DIM; mult += mult) {
      var r = cellSize * mult;
      // gridQuery devolve o buffer compartilhado; consumido AQUI antes de re-usar.
      var best = nearestOfList(gridQuery(px, pz, r), e, k);
      if (best) {
        // best saiu de uma CAIXA de meia-largura r; um vizinho logo fora da
        // borda pode estar mais perto na diagonal do que best no canto. Se best
        // está ALÉM do raio já varrido, reconfirma numa caixa que cubra a
        // distância dele — qualquer um mais perto tem |dx|,|dz| menores, então
        // cai dentro (uma única re-consulta basta).
        var bdx = best.mesh.position.x - ep.x;
        var bdy = best.mesh.position.y - ep.y;
        var bdz = best.mesh.position.z - ep.z;
        var dBest = Math.sqrt(bdx * bdx + bdy * bdy + bdz * bdz);
        if (dBest <= r) return best;
        return nearestOfList(gridQuery(px, pz, dBest), e, k);
      }
      if (r >= config.world) break;
    }
    // Fallback: nenhum vizinho na grade — varre o pool (raro, e correto).
    return nearestOfList(pool.active, e, k);
  }

  function touches(a, b, dist) {
    if (!isEntity(a) || !isEntity(b)) return false;
    var d = Math.max(0.01, num(dist, 1.5));
    return distanceBetween(a, b) < d;
  }

  // ---- Combate (dano com i-frames; a derrota roda os ganchos e recolhe) ----

  function runMoldHooks(hooks, e, label) {
    if (!hooks) return;
    for (var i = 0; i < hooks.length; i++) {
      var fn = hooks[i];
      try {
        fn(e);
      } catch (err) {
        if (!fn.__szg3kWarned) {
          fn.__szg3kWarned = true;
          warn('erro no "' + label + '": ' + err);
        }
      }
    }
  }

  function hurt(e, amount) {
    if (!isEntity(e)) return;
    if (e._iFrames > 0) return;
    e.health = Math.max(0, num(e.health, 0) - Math.max(0, num(amount, 10)));
    e._iFrames = 0.5;
    // "Quando levar dano" roda a cada golpe REAL (o guard de i-frames acima já
    // filtra os repetidos), ANTES da checagem de morte — o chefão troca de fase
    // lendo a própria vida aqui dentro. O gancho pode recolher a entidade; se
    // recolheu, paramos (não rodar o "quando for derrotado" nem recolher 2x).
    runMoldHooks(hurtHooks[e._mold], e, 'quando levar dano');
    if (!e._alive) return;
    if (e.health <= 0) {
      runMoldHooks(deathHooks[e._mold], e, 'quando for derrotado');
      recycle(e);
    }
  }

  function heal(e, amount) {
    if (!isEntity(e)) return;
    var next = num(e.health, 0) + Math.max(0, num(amount, 10));
    var max = num(e.maxHealth, 0);
    // não passa do máximo de nascença
    e.health = max > 0 ? Math.min(max, next) : next;
  }

  // ---- 💥 Faíscas 3D (partículas data-driven do curso, simplificadas) ----
  // Cada efeito tem o próprio THREE.Points com buffers pré-alocados (nascer
  // faíscas nunca aloca GPU no meio do jogo). As rampas de 2 chaves (cor/tamanho
  // início→fim) viram UNIFORMS interpolados no shader — sem DataTexture, sem
  // sampler2DArray (zero risco de formato). Aditivo = sem sort. Os shaders são
  // arrays de linhas unidas por espaço: GLSL não liga para whitespace e assim a
  // string não precisa de barra-n nem de diretivas.
  var MAX_PARTICLES_PER_EFFECT = 300;
  var MAX_BURST = 120;
  // Os tetos das faíscas avisam (lote 4 da missão, seção 8.4), uma vez por partida.
  function burstCount(value) {
    var asked = Math.floor(num(value, 24));
    if (asked > MAX_BURST) warnOnce('faiscas-120', 'um efeito 3D solta no máximo 120 faíscas de cada vez: usei 120.');
    return asked;
  }

  // particleData = (fração da vida 0→1, id aleatório do grão). O id + o tempo +
  // spinSpeed giram o sprite (o "Data-Driven Particles" do curso). O ramo aditivo
  // pré-multiplica (glow); o normal usa alfa reto (fumaça/névoa com sort por câmera).
  // A curva de vida vive numa TEXTURA assada (o toTexture() do curso): em vez de
  // interpolar 2 chaves num uniform, os shaders AMOSTRAM a rampa — dá N chaves
  // pelo mesmo custo (fogo: amarelo→laranja→vermelho→preto, com o tamanho
  // crescendo e sumindo). Linha de baixo (v=0.25) = COR; de cima (v=0.75) =
  // tamanho no R e opacidade no G. Ver bakeCurve.
  var PARTICLE_VSH = [
    'attribute vec2 particleData;',
    'varying float vLife;',
    'varying float vId;',
    'uniform float sizeFrom;',
    'uniform float sizeTo;',
    'uniform float scaleFactor;',
    'uniform sampler2D curve;',
    'void main() {',
    '  vLife = particleData.x;',
    '  vId = particleData.y;',
    '  vec3 mv = (modelViewMatrix * vec4(position, 1.0)).xyz;',
    '  gl_Position = projectionMatrix * vec4(mv, 1.0);',
    '  float shape = texture2D(curve, vec2(vLife, 0.75)).r;',
    '  float size = mix(sizeFrom, sizeTo, vLife) * shape * 2.0;',
    '  gl_PointSize = size * scaleFactor / max(0.1, -mv.z);',
    '}'
  ].join(' ');

  var PARTICLE_FSH = [
    'uniform sampler2D map;',
    'uniform vec3 colorFrom;',
    'uniform vec3 colorTo;',
    'uniform float spinSpeed;',
    'uniform float time;',
    'uniform float additive;',
    'uniform sampler2D curve;',
    'varying float vLife;',
    'varying float vId;',
    'void main() {',
    '  float ang = spinSpeed * time + vId * 6.2831853;',
    '  float c = cos(ang);',
    '  float s = sin(ang);',
    '  vec2 uv = gl_PointCoord.xy - 0.5;',
    '  uv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + 0.5;',
    '  vec4 texel = texture2D(map, uv);',
    // Cor e opacidade saem da rampa ASSADA (N chaves), moduladas pelo par
    // cor-de/cor-até que a criança escolheu nos campos do bloco.
    '  vec3 ramp = texture2D(curve, vec2(vLife, 0.25)).rgb;',
    '  float fade = texture2D(curve, vec2(vLife, 0.75)).g;',
    '  vec3 col = mix(colorFrom, colorTo, vLife) * ramp * 2.0;',
    '  float alpha = texel.a * fade;',
    // Saída SEMPRE premultiplicada (col*alpha) para casar com o CustomBlending
    // do curso (One / OneMinusSrcAlpha). O que separa fogo de fumaça é o ALPHA
    // de saída, não o material: alpha=0 -> src + dst (soma pura, o glow);
    // alpha>0 -> src + dst*(1-alpha) (cobre o que está atrás, a fumaça). O
    // canal B da curva faz o meio-termo AO LONGO DA VIDA (fogo nasce luz e
    // morre fumaça) — é o "a *= (1 - vAdditive)" do curso.
    '  float addLife = texture2D(curve, vec2(vLife, 0.75)).b;',
    '  float outA = alpha * (1.0 - additive * addLife);',
    '  gl_FragColor = vec4(col * alpha, outA);',
    '}'
  ].join(' ');

  // Curvas de vida PRONTAS. Cada uma é um par de rampas com N chaves em
  // [posição 0..1, valor]: shape = tamanho, fade = opacidade, tint =
  // multiplicador de cor. É o Interpolant do curso, com as chaves escolhidas
  // para os casos que a criança pede pelo NOME (ela não vai autorar curva).
  // O valor 0.5 é o neutro (o shader multiplica por 2).
  // A rampa "add" é o additiveOverLife do curso: quanto do grão é LUZ PURA
  // (soma, glow) em cada ponto da vida — o resto cobre como fumaça (alpha). Só
  // vale com o brilho LIGADO; constante 1 = o comportamento binário de antes.
  var CURVES = {
    // Linear: some devagar, tamanho constante. É a rampa de 2 chaves de antes.
    linear: { shape: [[0, 0.5], [1, 0.5]], fade: [[0, 1], [1, 0]], tint: [[0, 0.5], [1, 0.5]], add: [[0, 1], [1, 1]] },
    // Suave: nasce pequeno, incha e some — a faísca "respirando".
    suave: { shape: [[0, 0.15], [0.3, 0.5], [1, 0.05]], fade: [[0, 0], [0.15, 1], [1, 0]], tint: [[0, 0.5], [1, 0.5]], add: [[0, 1], [1, 1]] },
    // Pulso: estoura grande na hora e murcha rápido (impacto/explosão).
    pulso: { shape: [[0, 0.6], [0.12, 0.5], [1, 0]], fade: [[0, 1], [0.6, 0.7], [1, 0]], tint: [[0, 0.5], [1, 0.5]], add: [[0, 1], [1, 1]] },
    // Fogo: clarão no nascimento que MORRE EM FUMAÇA — cor apaga (tint) e a luz
    // vira alpha (add 1→0), o visual-assinatura do fogo do curso numa draw só.
    fogo: { shape: [[0, 0.35], [0.25, 0.5], [1, 0.1]], fade: [[0, 1], [0.7, 0.5], [1, 0]], tint: [[0, 0.95], [0.4, 0.55], [1, 0.1]], add: [[0, 1], [0.45, 0.85], [1, 0]] }
  };
  var CURVE_W = 32;
  var _curveCache = null;

  // A curva pelo nome, com fallback (o mesmo saneamento do bakeCurve).
  function curveOf(name) {
    var k = text(name, 'linear');
    return CURVES[k] || CURVES.linear;
  }

  // Lê a rampa de chaves na posição t (0..1), interpolando linearmente.
  function sampleKeys(keys, t) {
    var prev = keys[0];
    for (var i = 1; i < keys.length; i++) {
      var k = keys[i];
      if (t <= k[0]) {
        var span = k[0] - prev[0];
        var f = span > 0.00001 ? (t - prev[0]) / span : 0;
        return prev[1] + (k[1] - prev[1]) * f;
      }
      prev = k;
    }
    return prev[1];
  }

  // Assa a curva numa DataTexture 32×2 (o toTexture() do curso): a interpolação
  // sai da CPU e vira uma amostra de textura no shader — N chaves pelo preço de
  // uma. Linha 0 = cor (tint nos 3 canais), linha 1 = tamanho (R) e opacidade (G).
  function bakeCurve(name) {
    var k = text(name, 'linear');
    if (!CURVES[k]) k = 'linear';
    if (!_curveCache) _curveCache = {};
    if (_curveCache[k]) return _curveCache[k];
    if (!THREE.DataTexture) return null;
    try {
      var c = CURVES[k];
      var data = new Uint8Array(CURVE_W * 2 * 4);
      for (var x = 0; x < CURVE_W; x++) {
        var t = CURVE_W > 1 ? x / (CURVE_W - 1) : 0;
        var tint = Math.max(0, Math.min(1, sampleKeys(c.tint, t)));
        var shape = Math.max(0, Math.min(1, sampleKeys(c.shape, t)));
        var fade = Math.max(0, Math.min(1, sampleKeys(c.fade, t)));
        // linha 0: COR
        var row0 = x * 4;
        data[row0] = Math.round(tint * 255);
        data[row0 + 1] = Math.round(tint * 255);
        data[row0 + 2] = Math.round(tint * 255);
        data[row0 + 3] = 255;
        var add = Math.max(0, Math.min(1, sampleKeys(c.add, t)));
        // linha 1: TAMANHO (R) + OPACIDADE (G) + LUZ-PURA (B)
        var row1 = (CURVE_W + x) * 4;
        data[row1] = Math.round(shape * 255);
        data[row1 + 1] = Math.round(fade * 255);
        data[row1 + 2] = Math.round(add * 255);
        data[row1 + 3] = 255;
      }
      var tex = new THREE.DataTexture(data, CURVE_W, 2);
      if (THREE.RGBAFormat != null) tex.format = THREE.RGBAFormat;
      if (THREE.LinearFilter != null) { tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; }
      if (THREE.ClampToEdgeWrapping != null) { tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; }
      tex.needsUpdate = true;
      _curveCache[k] = tex;
      return tex;
    } catch (e) {
      return null;
    }
  }

  // Círculo suave gerado em canvas 2D (nenhum PNG no kit).
  function ensureSpriteTex() {
    if (spriteTex) return spriteTex;
    try {
      var cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      var g = cv.getContext('2d');
      if (!g) return null;
      var grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.55)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      spriteTex = new THREE.CanvasTexture(cv);
      return spriteTex;
    } catch (e) {
      return null;
    }
  }

  // Constrói o efeito (Points + buffers + material) a partir de uma config já
  // resolvida. É o coração comum de "efeito de explosão" (burst) e "emissor
  // contínuo": mudam só os números (taxa, cone, giro, brilho, variâncias).
  function buildEffect(cfg) {
    var geometry = new THREE.BufferGeometry();
    var positions = new Float32Array(MAX_PARTICLES_PER_EFFECT * 3);
    var dataArr = new Float32Array(MAX_PARTICLES_PER_EFFECT * 2);
    var posAttr = new THREE.BufferAttribute(positions, 3);
    var dataAttr = new THREE.BufferAttribute(dataArr, 2);
    if (THREE.DynamicDrawUsage != null) {
      posAttr.setUsage(THREE.DynamicDrawUsage);
      dataAttr.setUsage(THREE.DynamicDrawUsage);
    }
    geometry.setAttribute('position', posAttr);
    geometry.setAttribute('particleData', dataAttr);
    // Esfera de recorte fixa e generosa: nunca recalcular por quadro (curso).
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1000);
    geometry.setDrawRange(0, 0);
    var cf = new THREE.Color(cfg.colorFrom);
    var ct = new THREE.Color(cfg.colorTo);
    var material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: ensureSpriteTex() },
        colorFrom: { value: new THREE.Vector3(cf.r, cf.g, cf.b) },
        colorTo: { value: new THREE.Vector3(ct.r, ct.g, ct.b) },
        sizeFrom: { value: Math.max(0.01, cfg.sizeFrom) },
        sizeTo: { value: Math.max(0, cfg.sizeTo) },
        scaleFactor: { value: config.h * 0.42 * renderBudget.pixelRatio },
        spinSpeed: { value: cfg.spin },
        time: { value: 0 },
        additive: { value: cfg.glow ? 1 : 0 },
        curve: { value: bakeCurve(cfg.curve) }
      },
      vertexShader: PARTICLE_VSH,
      fragmentShader: PARTICLE_FSH,
      transparent: true,
      depthWrite: false,
      // Mistura PREMULTIPLICADA (o CustomBlending do curso: One /
      // OneMinusSrcAlpha) em vez de dois modos separados. O fragmento já sai
      // premultiplicado (col*alpha), então UM modo só serve para os dois casos:
      // com alpha=0 o grão só SOMA luz (glow do fogo) e com alpha>0 ele também
      // COBRE o que está atrás (fumaça) — a diferença passa a ser do dado, não
      // do material. Fallback para os modos antigos se o three não expuser os
      // fatores (o stub dos testes não expõe).
      blending:
        THREE.CustomBlending != null && THREE.OneFactor != null && THREE.OneMinusSrcAlphaFactor != null
          ? THREE.CustomBlending
          : (cfg.glow ? THREE.AdditiveBlending : THREE.NormalBlending),
      blendSrc: THREE.OneFactor != null ? THREE.OneFactor : undefined,
      blendDst: THREE.OneMinusSrcAlphaFactor != null ? THREE.OneMinusSrcAlphaFactor : undefined
    });
    var points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    var fx = {
      // Emissão em rajada (burst): quantas soltar por estouro.
      count: cfg.count,
      // Emissão contínua: grãos por segundo (0 = só burst).
      emissionRate: cfg.emissionRate,
      life: cfg.life,
      lifeVar: cfg.lifeVar,
      speed: cfg.speed,
      speedVar: cfg.speedVar,
      // meia-abertura do cone em radianos (π = esfera)
      cone: cfg.cone,
      // raio de nascimento (positionRadiusVariance)
      volume: cfg.volume,
      gravity: cfg.gravity,
      gravityStrength: cfg.gravityStrength,
      drag: cfg.drag,
      spin: cfg.spin,
      glow: cfg.glow,
      // Fumaça ordena por profundidade; e o glow cuja curva TERMINA em alpha
      // (cauda do fogo) também — o fim dele cobre o que está atrás.
      needsSort: !cfg.glow || sampleKeys(curveOf(cfg.curve).add, 1) < 0.999,
      attractors: [],
      geometry: geometry,
      material: material,
      points: points,
      positions: positions,
      dataArr: dataArr,
      particles: [],
      free: []
    };
    if (worldReady && scene) scene.add(points);
    return fx;
  }

  function defineEffect(name, opts) {
    var k = text(name, '');
    if (!k) { warn('"Criar o efeito 3D" precisa de um nome'); return; }
    var o = (opts && typeof opts === 'object') ? opts : {};
    var previousEffect = effects[k];
    if (!previousEffect && effectCount >= MAX_EFFECTS) {
      warnOnce('effect-limit', 'o mundo já tem ' + MAX_EFFECTS + ' efeitos — reutilize um efeito existente');
      return;
    }
    if (previousEffect) disposeEffect(previousEffect);
    try {
      // Explosão: esfera cheia, aditivo (glow), sem emissão contínua, sem giro.
      effects[k] = buildEffect({
        count: Math.max(1, Math.min(MAX_BURST, burstCount(o.count))),
        emissionRate: 0,
        colorFrom: text(o.colorFrom, '#fb923c'),
        colorTo: text(o.colorTo, '#451a03'),
        sizeFrom: num(o.sizeFrom, 0.5),
        sizeTo: num(o.sizeTo, 0),
        life: Math.max(0.05, num(o.life, 0.8)),
        lifeVar: 0.3,
        speed: Math.max(0.1, num(o.spread, 6)) * 0.7,
        speedVar: 0.43,
        cone: Math.PI,
        volume: 0,
        gravity: num(o.gravity, -9),
        gravityStrength: 1,
        drag: 0.5,
        spin: 0,
        glow: true,
        curve: 'pulso'
      });
      if (!previousEffect) effectCount++;
      // Redefinir a receita com um jorro JÁ ligado: re-aponta os jorros vivos do
      // efeito antigo para o NOVO. Sem isso o jorro seguia emitindo no efeito
      // morto (removido da cena) enquanto o novo ficava vazio → o emissor sumia
      // em silêncio. Retunar um emissor aceso agora o mantém aceso.
      repointJets(previousEffect, effects[k]);
    } catch (e) {
      warn('não consegui criar o efeito "' + k + '": ' + e);
    }
  }

  // Emissor CONTÍNUO (fogo/fumaça/rastro/magia): jorra grãos por segundo num
  // cone, com giro do sprite e brilho opcional. Reusa todo o motor de partículas
  // — só liga a emissão contínua (emissionRate) e o cone/giro. As variâncias
  // (vida/velocidade/volume) são derivadas para o efeito parecer vivo.
  function defineEmitter(name, opts) {
    var k = text(name, '');
    if (!k) { warn('"Criar o jorro de faíscas" precisa de um nome'); return; }
    var o = (opts && typeof opts === 'object') ? opts : {};
    var previousEffect = effects[k];
    if (!previousEffect && effectCount >= MAX_EFFECTS) {
      warnOnce('effect-limit', 'o mundo já tem ' + MAX_EFFECTS + ' efeitos — reutilize um efeito existente');
      return;
    }
    if (previousEffect) disposeEffect(previousEffect);
    try {
      var coneDeg = Math.max(0, Math.min(180, num(o.cone, 20)));
      var glow = o.glow == null ? true : (o.glow !== false && o.glow !== 'FALSE');
      effects[k] = buildEffect({
        count: 1,
        emissionRate: Math.max(1, num(o.rate, 30)),
        colorFrom: text(o.colorFrom, '#fde047'),
        colorTo: text(o.colorTo, '#7f1d1d'),
        sizeFrom: num(o.sizeFrom, 0.5),
        sizeTo: num(o.sizeTo, 0),
        life: Math.max(0.05, num(o.life, 1)),
        lifeVar: 0.4,
        speed: Math.max(0, num(o.speed, 3)),
        speedVar: 0.3,
        cone: coneDeg * Math.PI / 180,
        volume: Math.max(0, num(o.volume, 0.15)),
        gravity: num(o.gravity, 2),
        gravityStrength: 1,
        drag: 0.5,
        spin: num(o.spin, 1.5),
        glow: glow,
        curve: text(o.curve, 'suave')
      });
      if (!previousEffect) effectCount++;
      // Redefinir a receita com um jorro JÁ ligado: re-aponta os jorros vivos do
      // efeito antigo para o NOVO. Sem isso o jorro seguia emitindo no efeito
      // morto (removido da cena) enquanto o novo ficava vazio → o emissor sumia
      // em silêncio. Retunar um emissor aceso agora o mantém aceso.
      repointJets(previousEffect, effects[k]);
    } catch (e) {
      warn('não consegui criar o jorro "' + k + '": ' + e);
    }
  }

  function disposeEffect(fx) {
    try {
      if (fx.points && fx.points.parent) fx.points.parent.remove(fx.points);
      if (fx.geometry && fx.geometry.dispose) fx.geometry.dispose();
      if (fx.material && fx.material.dispose) fx.material.dispose();
    } catch (e) {}
  }

  // Re-aponta os jorros CONTÍNUOS de um efeito redefinido para a nova receita.
  function repointJets(oldFx, newFx) {
    if (!oldFx || oldFx === newFx) return;
    for (var i = 0; i < jets.length; i++) {
      if (jets[i].fx === oldFx) jets[i].fx = newFx;
    }
  }

  // No start: pendura na cena os efeitos definidos antes do mundo existir.
  function attachEffects() {
    for (var k in effects) {
      var fx = effects[k];
      if (fx.points && !fx.points.parent && scene) scene.add(fx.points);
    }
  }

  // Nasce UM grão no efeito, num cone em torno de +Y (fx.cone = meia-abertura;
  // π = esfera cheia do burst), com variâncias de vida/velocidade e volume de
  // nascimento. É o emitParticle do curso — compartilhado por burst e emissor.
  function emitOne(fx, ox, oy, oz) {
    if (fx.particles.length >= MAX_PARTICLES_PER_EFFECT) {
      warnOnce('faiscas-300', 'um efeito chegou a 300 faíscas ao mesmo tempo e as novas não apareceram. Diminua a quantidade ou a vida delas.');
      return;
    }
    var p = fx.free.pop() || { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, id: 0 };
    // Posição no volume (positionRadiusVariance) — grãos não saem de um ponto só.
    var pphi = rand() * Math.PI * 2;
    var ptheta = rand() * Math.PI;
    var prad = rand() * fx.volume;
    p.x = ox + Math.sin(ptheta) * Math.cos(pphi) * prad;
    p.y = oy + Math.cos(ptheta) * prad;
    p.z = oz + Math.sin(ptheta) * Math.sin(pphi) * prad;
    // Direção no cone: theta ∈ [0, cone] em volta de +Y.
    var dphi = rand() * Math.PI * 2;
    var dtheta = rand() * fx.cone;
    var speed = fx.speed * (1 + (rand() * 2 - 1) * fx.speedVar);
    p.vx = Math.sin(dtheta) * Math.cos(dphi) * speed;
    p.vy = Math.cos(dtheta) * speed;
    p.vz = Math.sin(dtheta) * Math.sin(dphi) * speed;
    p.life = 0;
    p.maxLife = fx.life * (1 + (rand() * 2 - 1) * fx.lifeVar);
    if (p.maxLife < 0.05) p.maxLife = 0.05;
    p.id = rand();
    fx.particles.push(p);
  }

  function burstAt(name, x, y, z) {
    var fx = effects[text(name, '')];
    if (!fx) {
      warn('o efeito "' + text(name, '') + '" não existe — crie com "Criar o efeito 3D"');
      return;
    }
    var bx = num(x, 0);
    var by = num(y, 1);
    var bz = num(z, 0);
    for (var i = 0; i < fx.count; i++) emitOne(fx, bx, by, bz);
  }

  function burstOn(name, e) {
    if (!isEntity(e)) return;
    burstAt(name, e.mesh.position.x, e.mesh.position.y + 0.5, e.mesh.position.z);
  }

  // Quantos jorros da MESMA receita podem viver juntos (teto de custo).
  var MAX_JETS_PER_EFFECT = 8;

  function addJet(fx, name, jet) {
    var alive = 0;
    for (var i = 0; i < jets.length; i++) {
      if (jets[i].active && jets[i].fx === fx) alive++;
    }
    if (alive >= MAX_JETS_PER_EFFECT) {
      // Estourar o teto AVISA (uma vez) — a doença antiga era sumir em silêncio.
      if (!fx._jetsWarned) {
        fx._jetsWarned = true;
        warn('o efeito "' + name + '" já tem ' + MAX_JETS_PER_EFFECT + ' jorros ligados — desligue algum antes de ligar outro');
      }
      return;
    }
    jets.push(jet);
  }

  // Liga um jorro CONTÍNUO do efeito num ponto fixo do mundo. Vários jorros da
  // MESMA receita convivem (duas tochas na parede!); religar no MESMO ponto não
  // duplica, então pode chamar de um gancho que repete. Para um jorro que ANDA,
  // prenda-o numa entidade ("Ligar o jorro em cima de …").
  function startEmitter(effect, x, y, z) {
    var k = text(effect, '');
    var fx = effects[k];
    if (!fx) {
      warn('o jorro "' + k + '" não existe — crie com "Criar o jorro de faíscas"');
      return;
    }
    var bx = num(x, 0);
    var by = num(y, 1);
    var bz = num(z, 0);
    for (var i = 0; i < jets.length; i++) {
      var j = jets[i];
      if (j.active && j.fx === fx && !j.entity && j.x === bx && j.y === by && j.z === bz) return;
    }
    addJet(fx, k, { fx: fx, entity: null, gen: 0, x: bx, y: by, z: bz, t: 0, active: true, epoch: levelEpoch });
  }

  // Liga um jorro CONTÍNUO seguindo uma entidade (um por entidade — rastro em N naves).
  function emitterOn(effect, e) {
    var k = text(effect, '');
    var fx = effects[k];
    if (!fx) {
      warn('o jorro "' + k + '" não existe — crie com "Criar o jorro de faíscas"');
      return;
    }
    if (!isEntity(e)) return;
    for (var i = 0; i < jets.length; i++) {
      var j = jets[i];
      if (j.active && j.fx === fx && j.entity === e && j.gen === e._gen) return;
    }
    addJet(fx, k, { fx: fx, entity: e, gen: e._gen, x: 0, y: 0, z: 0, t: 0, active: true, epoch: levelEpoch });
  }

  // Desliga TODOS os jorros dessa receita (os de ponto e os presos em entidade).
  function stopEmitter(effect) {
    var fx = effects[text(effect, '')];
    if (!fx) return;
    for (var i = 0; i < jets.length; i++) {
      if (jets[i].fx === fx) jets[i].active = false;
    }
  }

  // Puxa as faíscas do efeito para um ponto (inverso do quadrado, como o curso).
  function addAttractor(effect, x, y, z, intensity, radius) {
    var fx = effects[text(effect, '')];
    if (!fx) return;
    if (fx.attractors.length >= MAX_ATTRACTORS_PER_EFFECT) {
      warnOnce('attractor-limit:' + text(effect, ''), 'as faíscas de "' + text(effect, '') + '" já são puxadas para ' + MAX_ATTRACTORS_PER_EFFECT + ' pontos — reutilize um dos que já existem');
      return;
    }
    fx.attractors.push({
      x: num(x, 0), y: num(y, 0), z: num(z, 0),
      intensity: num(intensity, 20),
      radius: Math.max(0.1, num(radius, 5))
    });
  }

  // A cada quadro: cada jorro ativo solta grãos conforme a sua taxa.
  function stepEmitters(dt) {
    for (var i = jets.length - 1; i >= 0; i--) {
      var em = jets[i];
      var fx = em.fx;
      // Sai da lista: jorro desligado, receita sem taxa, entidade recolhida OU
      // slot RECICLADO (a marca de geração — sem ela o rastro grudava no
      // estranho que reusou o slot; o mesmo latch da câmera e da fala).
      if (!em.active || !fx || fx.emissionRate <= 0 ||
          (em.entity && (!em.entity._alive || em.entity._gen !== em.gen))) {
        jets.splice(i, 1);
        continue;
      }
      var ox, oy, oz;
      if (em.entity) {
        ox = em.entity.mesh.position.x;
        oy = em.entity.mesh.position.y + 0.5;
        oz = em.entity.mesh.position.z;
      } else {
        ox = em.x; oy = em.y; oz = em.z;
      }
      em.t += dt;
      var per = 1 / fx.emissionRate;
      var guard = 0;
      while (em.t >= per && guard < MAX_PARTICLES_PER_EFFECT) {
        em.t -= per;
        emitOne(fx, ox, oy, oz);
        guard++;
      }
    }
  }

  // Integra e reescreve os buffers (sem alocação por quadro; swap-pop O(1)).
  function stepParticles(dt) {
    for (var k in effects) {
      var fx = effects[k];
      var list = fx.particles;
      if (fx.material && fx.material.uniforms && fx.material.uniforms.time) {
        fx.material.uniforms.time.value = playTime;
        // gl_PointSize é em pixels do BUFFER: acompanha o pixel ratio do orçamento.
        fx.material.uniforms.scaleFactor.value = config.h * 0.42 * renderBudget.pixelRatio;
      }
      if (list.length === 0) {
        if (fx.geometry.drawRange && fx.geometry.drawRange.count !== 0) {
          try { fx.geometry.setDrawRange(0, 0); } catch (e) {}
        }
        continue;
      }
      var atts = fx.attractors;
      var dragF = Math.exp(-fx.drag * dt);
      for (var i = list.length - 1; i >= 0; i--) {
        var p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          var last = list.length - 1;
          list[i] = list[last];
          list.pop();
          fx.free.push(p);
          continue;
        }
        // Gravidade (× força) + arrasto exponencial.
        p.vy += fx.gravity * fx.gravityStrength * dt;
        p.vx *= dragF; p.vy *= dragF; p.vz *= dragF;
        // Atratores: puxão inverso-do-quadrado para cada ponto (curso).
        for (var a = 0; a < atts.length; a++) {
          var at = atts[a];
          var ax = at.x - p.x, ay = at.y - p.y, az = at.z - p.z;
          var d = Math.sqrt(ax * ax + ay * ay + az * az);
          if (d > 0.0001) {
            var rr = d / at.radius;
            var f = at.intensity / (1 + rr * rr);
            var inv = f * dt / d;
            p.vx += ax * inv; p.vy += ay * inv; p.vz += az * inv;
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      writeParticles(fx);
    }
  }

  function writeParticles(fx) {
    var list = fx.particles;
    // Fumaça/névoa (não-aditivo) precisa desenhar do fundo para a frente —
    // ordena por distância à câmera (o depth-sort do curso). Glow puro não;
    // glow com cauda alpha na curva (fogo) volta a precisar.
    if (fx.needsSort && camera && camera.position && list.length > 1) {
      var cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      for (var s = 0; s < list.length; s++) {
        var q = list[s];
        var ddx = q.x - cx, ddy = q.y - cy, ddz = q.z - cz;
        q._sf = ddx * ddx + ddy * ddy + ddz * ddz;
      }
      list.sort(sortByDepth);
    }
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      fx.positions[i * 3] = p.x;
      fx.positions[i * 3 + 1] = p.y;
      fx.positions[i * 3 + 2] = p.z;
      fx.dataArr[i * 2] = p.maxLife > 0 ? p.life / p.maxLife : 1;
      fx.dataArr[i * 2 + 1] = p.id;
    }
    try {
      fx.geometry.attributes.position.needsUpdate = true;
      fx.geometry.attributes.particleData.needsUpdate = true;
      fx.geometry.setDrawRange(0, list.length);
    } catch (e) {}
  }

  function sortByDepth(a, b) { return b._sf - a._sf; }

  // Apaga as faíscas no ar e os jorros ligados, mas NÃO os ímãs: o "Puxar as faíscas" é da
  // RECEITA (Ao iniciar, uma vez) e a troca de fase não roda o Ao iniciar de novo. Zerar os
  // ímãs aqui fazia o redemoinho virar jorro reto da fase 2 em diante. A partida nova refaz
  // as receitas inteiras (o Ao iniciar roda outra vez), então ali eles também não sobram.
  function resetParticles() {
    jets.length = 0;
    for (var k in effects) {
      var fx = effects[k];
      while (fx.particles.length > 0) fx.free.push(fx.particles.pop());
      try { fx.geometry.setDrawRange(0, 0); } catch (e) {}
    }
  }

  // ---- 🎬 Mini-composer compartilhado (bloom dual-filter + vinheta + ACES) ----
  // Por que não o EffectComposer dos addons: ele MEXE em estado interno do
  // renderer (autoClear/targets), difícil de casar com o nosso fallback
  // silencioso. (A velha justificativa "esm.sh duplica o three e o instanceof
  // quebra" foi REFUTADA por spike em browser real — addons com ?external=three
  // dedupam; é por isso que os LOADERS de addon podem ser usados.) O quad de
  // tela cheia e o ping-pong de render targets são nossos. Shaders do BloomPass
  // do curso (downsample Karis + upsample tent + composite) portados sem a
  // matriz de cor; o passe final faz vinheta + ACES (Narkowicz) + conversão
  // sRGB — com o composer ligado a cena renderiza LINEAR (NoToneMapping) em
  // HalfFloat.
  /*__SZ_THREE_POST_PROCESSING_RUNTIME__*/

  function renderFrame() {
    // Bloom/vinheta só no nível alta (o leve desenha direto).
    if ((config.bloom || config.vignette) && renderBudget.postFx() && !composerFailed) {
      if (!composer) initComposer();
      if (composer) {
        renderWithComposer();
        return;
      }
    }
    // Caminho direto (efeitos desligados ou indisponíveis): ACES do renderer.
    if (THREE.ACESFilmicToneMapping != null) renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  /*__SZ_GAME_KIT_3D_CAMERA_RUNTIME__*/
  // ---- Laço do jogo (delta-time clampado; a pausa congela o mundo) ----

  function runHooks(list, arg, label) {
    for (var i = 0; i < list.length; i++) {
      var fn = list[i];
      try {
        fn(arg);
      } catch (e) {
        if (!fn.__szg3kWarned) {
          fn.__szg3kWarned = true;
          warn('erro no "' + label + '": ' + e);
        }
      }
    }
  }

  var _lastT = 0;
  function gameLoop(t) {
    // Quadro novo: as matrizes do mouse valem de novo só depois de uma atualização.
    _frameNo++;
    var nowT = typeof t === 'number' ? t : 0;
    var dt = _lastT ? (nowT - _lastT) / 1000 : 0;
    _lastT = nowT;
    if (!(dt >= 0)) dt = 0;
    // Clamp do curso (1/30): aba em segundo plano não teleporta o jogo e a
    // colisão por distância não atravessa ninguém.
    if (dt > 1 / 30) dt = 1 / 30;
    currentDt = dt;
    // Sonda de FPS do orçamento (entre 1,5 s e 4 s; abaixo de 45 passa ao nível leve).
    renderBudget.sample(dt);
    /*__SZ_GAME_KIT_3D_MULTIPLAYER_FRAME__*/
    var waitingForScene = sceneRequest && sceneRequest.waitForRun;
    /*__SZ_3D_INVESTIGAR_QUADRO__*/
    var running = state === 'jogando' && !_hostPaused;
    if (running && !waitingForScene) {
      // "Ir para a próxima fase" pedido no quadro anterior: troca aqui, fora dos laços.
      if (levelPending) startPendingLevel();
      // stepSystems também dentro de try/catch (como o renderFrame): um erro
      // fora dos ganchos guardados não pode escapar do gameLoop e congelar o rAF.
      try {
        stepSystems(dt);
      } catch (e) {
        if (!_stepSystemsWarned) {
          _stepSystemsWarned = true;
          warn('erro nos sistemas do jogo: ' + e);
        }
      }
      // Um gancho pode ter terminado o jogo NESTE quadro — não rodar o update
      // da criança num jogo que acabou de acabar.
      if (state === 'jogando' && !(sceneRequest && sceneRequest.waitForRun)) runHooks(updateHooks, dt, 'A cada quadro');
    }
    waitingForScene = sceneRequest && sceneRequest.waitForRun;
    // A freshly rebuilt actor is not at its arrival yet. Keep the previous view
    // and sector focus until preparation commits; dt=0 alone still lerps follow.
    if (!waitingForScene) {
      updateCamera(running ? dt : 0);
      occludeImportedCamera();
      updateImportedScene(running ? dt : 0);
    }
    try { stepHost(_hostPaused ? 0 : dt); } catch (e) {
      warnOnce('host-step', 'erro ao mostrar os objetos de quem hospeda o jogo: ' + e);
    }
    // Depois da câmera (a projeção precisa dela já posicionada). Só a PAUSA
    // congela o balão (fica na tela sem gastar o tempo); no 'fim'/'menu' ele
    // segue contando e some — senão uma fala em andamento na hora da morte
    // ficava pendurada para sempre na tela de game over.
    stepSays(state === 'pausado' || _hostPaused ? 0 : dt);
    // As barras não têm relógio — só acompanham quem está vivo (a morte e o
    // reset as recolhem sozinhas via geração).
    stepBars();
    /*__SZ_3D_INVESTIGAR_VISTA__*/
    try {
      renderFrame();
      // O render atualizou a cena: um clique ENTRE quadros mira o que está na tela.
      _matrixFrame = _frameNo;
    } catch (e) {
      warn('erro ao desenhar o mundo: ' + e);
      renderer.setAnimationLoop(null);
    }
    // Zera no lugar (sem um objeto novo por quadro); quem lê pergunta por true.
    for (var jk in justPressed) justPressed[jk] = false;
    mouseJust = false;
  }

  function stepSystems(dt) {
    playTime += dt;
    rules.step(dt);
    for (var i = 0; i < spawners.length; i++) {
      var sp = spawners[i];
      sp.timer += dt;
      while (sp.timer >= sp.interval && sp.interval > 0) {
        sp.timer -= sp.interval;
        spawnFromSpawner(sp);
      }
    }
    // Sem plataforma móvel no jogo, UMA passada — a ordem dos ganchos entre
    // moldes fica exatamente a de antes. Com plataforma, as CARREGADORAS andam
    // primeiro (passo A) para o passageiro somar o deslocamento certo no mesmo
    // quadro; senão ele fica um quadro atrás e escorrega visivelmente.
    if (anyCarrier) {
      stepPools(dt, 1);
      stepPools(dt, 2);
    } else {
      stepPools(dt, 0);
    }
    stepTriggers();
    // As faíscas só andam em 'jogando' — a pausa congela tudo, como no curso.
    stepEmitters(dt);
    stepParticles(dt);
    // A pintura que se mexe congela junto: ela é do mundo, não da interface.
    models.stepFlipbooks(dt);
  }

    // phase: 0 = tudo · 1 = sólidos (plataformas potenciais) · 2 = o resto.
  function stepPools(dt, phase) {
    for (var pk in pools) {
      if (phase) {
        var m = molds[pk];
        var carrier = !!(m && m.solid);
        if (phase === 1 && !carrier) continue;
        if (phase === 2 && carrier) continue;
      }
      var pool = pools[pk];
      pool._sweeping++;
      for (var eI = pool.active.length - 1; eI >= 0; eI--) {
        var e = pool.active[eI];
        // Tolera encolhimento: uma varredura aninhada do gancho pôde compactar.
        if (!e || !e._alive) continue;
        stepEntity(e, dt);
      }
      pool._sweeping--;
      if (pool._sweeping === 0) compact(pool);
    }
  }

  // ---- 💬 Caixa de fala (o balão ancorado na entidade) ----

  // Fala presa a uma entidade. É a primeira coisa do kit que mistura DOM com o
  // mundo 3D: o balão é um div e a entidade é um ponto no espaço, então a posição
  // dela é PROJETADA na tela a cada quadro (senão o balão não acompanha a câmera).
  // Sem isso, um RPG/aventura 3D não conta história — só dava HUD nos cantos.
  var says = [];
  function say(e, textValue, seconds) {
    if (!isEntity(e) || !ensureShell()) return;
    // uma fala por entidade: a nova troca a antiga
    hideSay(e);
    var el = document.createElement('div');
    el.className = 'szg3k-say';
    el.textContent = text(textValue, '');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.setAttribute('aria-label', 'Fala de ' + text(e._mold, 'personagem'));
    hudLayer.appendChild(el);
    says.push({ e: e, gen: e._gen, el: el, left: Math.max(0.1, num(seconds, 2)) });
  }
  function hideSay(e) {
    for (var i = says.length - 1; i >= 0; i--) {
      if (says[i].e !== e) continue;
      if (says[i].el.parentNode) says[i].el.parentNode.removeChild(says[i].el);
      says.splice(i, 1);
    }
  }
  function clearSays() {
    for (var i = 0; i < says.length; i++) {
      if (says[i].el.parentNode) says[i].el.parentNode.removeChild(says[i].el);
    }
    says.length = 0;
  }
  // Projeta a cabeça da entidade na tela e move o balão para lá.
  function stepSays(dt) {
    if (!says.length || !camera || !canvasEl) return;
    var m = null;
    for (var i = says.length - 1; i >= 0; i--) {
      var s = says[i];
      s.left -= dt;
      // Entidade recolhida (ou recurso entregue a outra vida): o balão vai junto.
      if (s.left <= 0 || !s.e._alive || s.e._gen !== s.gen) {
        if (s.el.parentNode) s.el.parentNode.removeChild(s.el);
        says.splice(i, 1);
        continue;
      }
      m = molds[s.e._mold];
      _tv1.set(s.e.mesh.position.x, s.e.mesh.position.y + (m ? m.top : 1) + 0.4, s.e.mesh.position.z);
      _tv1.project(camera);
      // Atrás da câmera (z>1): esconde em vez de desenhar espelhado na frente.
      if (_tv1.z > 1) { s.el.style.display = 'none'; continue; }
      s.el.style.display = '';
      s.el.style.left = ((_tv1.x * 0.5 + 0.5) * 100) + '%';
      s.el.style.top = ((-_tv1.y * 0.5 + 0.5) * 100) + '%';
    }
  }

  // ---- ❤️ Barra de vida flutuante (por MOLDE, projetada como o balão) ----

  // Uma barrinha por entidade viva dos moldes marcados. Mesma técnica do say
  // (DOM projetado por quadro), mas SEM relógio: a barra vive enquanto a
  // entidade vive. A lista se cura sozinha — recurso reciclado (gen), molde
  // desmarcado ou morte tiram a barra no quadro seguinte.
  var bars = [];
  function showHealthBar(mold, on) {
    var m = molds[text(mold, '')];
    if (!m) return;
    m.healthBar = on !== false;
  }
  function clearBars() {
    for (var i = 0; i < bars.length; i++) {
      if (bars[i].el.parentNode) bars[i].el.parentNode.removeChild(bars[i].el);
    }
    bars.length = 0;
  }
  function makeBar(e) {
    var el = document.createElement('div');
    el.className = 'szg3k-bar';
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-label', 'Vida de ' + text(e._mold, 'personagem'));
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', String(Math.max(0, num(e.maxHealth, 0))));
    el.setAttribute('aria-valuenow', String(Math.max(0, num(e.health, 0))));
    var fill = document.createElement('i');
    el.appendChild(fill);
    hudLayer.appendChild(el);
    bars.push({ e: e, gen: e._gen, el: el, fill: fill, pct: -1 });
    e._barGen = e._gen;
  }
  function stepBars() {
    if (!shellReady || !camera) return;
    // Nascimentos: molde marcado + entidade viva sem barra desta geração.
    for (var pk in pools) {
      var m = molds[pk];
      if (!m || !m.healthBar) continue;
      var act = pools[pk].active;
      for (var ai = 0; ai < act.length; ai++) {
        var a = act[ai];
        if (a && a._alive && a._barGen !== a._gen) makeBar(a);
      }
    }
    if (!bars.length) return;
    for (var i = bars.length - 1; i >= 0; i--) {
      var b = bars[i];
      var bm = molds[b.e._mold];
      if (!b.e._alive || b.e._gen !== b.gen || !bm || !bm.healthBar) {
        if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
        bars.splice(i, 1);
        continue;
      }
      var pct = b.e.maxHealth > 0 ? b.e.health / b.e.maxHealth : 0;
      if (pct < 0) pct = 0;
      if (pct > 1) pct = 1;
      // Só reescreve o style quando a vida MUDA (50 barras × 60 fps é DOM demais).
      var step = Math.round(pct * 100);
      if (step !== b.pct) {
        b.pct = step;
        b.fill.style.width = step + '%';
        b.fill.style.background = pct > 0.5 ? '#4ade80' : (pct > 0.25 ? '#fbbf24' : '#f87171');
        b.el.setAttribute('aria-valuemax', String(Math.max(0, num(b.e.maxHealth, 0))));
        b.el.setAttribute('aria-valuenow', String(Math.max(0, num(b.e.health, 0))));
      }
      _tv1.set(b.e.mesh.position.x, b.e.mesh.position.y + (bm.top || 1) + 0.15, b.e.mesh.position.z);
      _tv1.project(camera);
      if (_tv1.z > 1) { b.el.style.display = 'none'; continue; }
      b.el.style.display = '';
      b.el.style.left = ((_tv1.x * 0.5 + 0.5) * 100) + '%';
      b.el.style.top = ((-_tv1.y * 0.5 + 0.5) * 100) + '%';
    }
  }

  // O sorteio e o cronômetro da criança moram nas regras comuns (o "rules" lá em cima): o
  // sorteio passa pelo rand() (o código do sorteio repetível vale) e a contagem só anda no
  // stepSystems, então a pausa CONGELA o relógio, como o resto do mundo.

  // ---- 📢 Event bus ----

  function onEvent(name, fn) {
    var k = text(name, '');
    if (!k || typeof fn !== 'function') return;
    (listeners[k] || (listeners[k] = [])).push(fn);
  }

  function emit(name) {
    var list = listeners[text(name, '')];
    if (!list) return;
    var extra = Array.prototype.slice.call(arguments, 1);
    for (var i = 0; i < list.length; i++) {
      try { list[i].apply(null, extra); } catch (e) { warn('erro no "quando chegar o aviso": ' + e); }
    }
  }

  // ---- 🔊 Som (importado via new Audio + sintetizado) ----

  function loadSound(name, asset) {
    var key = text(name, '') || text(asset, '');
    if (!key) { warn('"Carregar o som" precisa de um nome'); return; }
    var a = text(asset, '');
    var src = SOUNDS[a] || (a.indexOf('data:audio/') === 0 ? a : null);
    if (!src) { warn('o som "' + a + '" não está no projeto. Importe em "Sons", no menu ⋯'); return; }
    // A fábrica do projeto roda no preload E no começo de cada partida. Sons são
    // assets do documento, não recursos da arena: a mesma fonte deve ser carregada
    // uma vez e reutilizada em todos os restarts.
    if (sounds[key] && soundSources[key] === src) return;
    releaseSound(key, true);
    pending.push(new Promise(function (resolve) {
      var audio = null;
      var settled = false;
      var timer = null;
      var cleanup = function () {
        if (timer !== null) { clearTimeout(timer); timer = null; }
        if (audio) { audio.oncanplaythrough = null; audio.onerror = null; }
        if (soundLoadCleanups[key] === cleanup) delete soundLoadCleanups[key];
        if (!settled) { settled = true; resolve(); }
      };
      try {
        timer = setTimeout(cleanup, 3000);
        audio = new Audio();
        audio.preload = 'auto';
        audio.oncanplaythrough = cleanup;
        audio.onerror = function () { warn('o som "' + key + '" falhou ao carregar'); cleanup(); };
        audio.src = src;
        sounds[key] = audio;
        soundSources[key] = src;
        soundLoadCleanups[key] = cleanup;
      } catch (e) {
        cleanup();
        warnOnce('sound-load:' + key, 'não consegui preparar o som "' + key + '": ' + e);
      }
    }));
  }

  function stopSoundElement(audio) {
    if (!audio) return;
    try { audio.pause(); } catch (e) { warnOnce('sound-pause', 'não consegui pausar um efeito: ' + e); }
    try { audio.currentTime = 0; } catch (e) { warnOnce('sound-rewind', 'não consegui reiniciar um efeito: ' + e); }
  }

  function releaseSound(key, remove) {
    var cleanup = soundLoadCleanups[key];
    if (cleanup) {
      cleanup();
      delete soundLoadCleanups[key];
    }
    stopSoundElement(sounds[key]);
    if (!remove) return;
    delete sounds[key];
    delete soundSources[key];
  }

  function stopAllSounds(remove) {
    for (var key in sounds) releaseSound(key, remove);
  }

  function playSound(name) {
    var a = sounds[text(name, '')];
    if (!a) return;
    try { a.currentTime = 0; var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }

  // 🎵 Música de fundo. O motor não tinha UM .loop sequer — só efeito de
  // tiro-e-esquece —, então música de fundo era literalmente impossível. Toca UMA
  // de cada vez (pedir outra troca), que é o que a criança espera de "a música do
  // jogo".
  var _music = null;
  var _musicName = '';
  function playMusic(name) {
    var k = text(name, '');
    var src = sounds[k];
    if (!src) { warnOnce('mus:' + k, 'a música "' + k + '" não está no projeto. Importe em "Sons", no menu ⋯'); return; }
    // já é esta: não recomeça do zero
    if (_musicName === k && _music) return;
    stopMusic();
    // ⭐ Audio PRÓPRIO, não o do sounds[]. O mapa sounds[] é dividido com o
    // playSound (efeito): reusar o MESMO elemento fazia o efeito de moeda que
    // usa o mesmo arquivo REINICIAR a música do começo, e o loop=true da música
    // vazava para o efeito. Uma faixa só, separada dos efeitos.
    try {
      _music = new Audio(src.src);
      _musicName = k;
      _music.loop = true;
      var pr = _music.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) { _music = null; _musicName = ''; }
  }
  function stopMusic() {
    if (_music) {
      try { _music.pause(); } catch (e) {}
    }
    _music = null;
    _musicName = '';
  }

  var _audioCtx = null;
  var _toneVoices = [];
  function ensureAudioCtx() {
    if (_audioCtx) return _audioCtx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) _audioCtx = new AC();
    } catch (e) { _audioCtx = null; }
    return _audioCtx;
  }

  // Acorda o áudio no primeiro GESTO (Safari/iPad exigem resume no gesto).
  function resumeAudio() {
    try {
      if (_audioCtx && _audioCtx.state === 'suspended') _audioCtx.resume();
    } catch (e) {}
  }

  function releaseToneVoice(voice) {
    var index = _toneVoices.indexOf(voice);
    if (index > -1) _toneVoices.splice(index, 1);
    try { if (voice.osc.disconnect) voice.osc.disconnect(); }
    catch (e) { warnOnce('tone-disconnect', 'não consegui liberar uma voz do sintetizador: ' + e); }
    try { if (voice.gain.disconnect) voice.gain.disconnect(); }
    catch (e) { warnOnce('tone-disconnect', 'não consegui liberar uma voz do sintetizador: ' + e); }
  }

  function stopToneVoice(voice) {
    if (!voice || voice.stopped) return;
    voice.stopped = true;
    voice.osc.onended = null;
    try { voice.osc.stop(); }
    catch (e) { warnOnce('tone-stop', 'não consegui parar uma voz do sintetizador: ' + e); }
    releaseToneVoice(voice);
  }

  function stopAllToneVoices() {
    while (_toneVoices.length) stopToneVoice(_toneVoices[0]);
  }

  function closeAudioContext() {
    var ac = _audioCtx;
    stopAllToneVoices();
    _audioCtx = null;
    if (!ac || !ac.close) return;
    try {
      var closing = ac.close();
      if (closing && closing.catch) {
        closing.catch(function (e) {
          warnOnce('audio-close', 'não consegui encerrar o sintetizador: ' + e);
        });
      }
    } catch (e) {
      warnOnce('audio-close', 'não consegui encerrar o sintetizador: ' + e);
    }
  }

  function resetAudioForRun() {
    stopMusic();
    stopAllSounds(false);
    closeAudioContext();
  }

  function disposeAudio() {
    stopMusic();
    stopAllSounds(true);
    closeAudioContext();
  }

  function playTone(freq, ms) {
    var ac = ensureAudioCtx();
    if (!ac) return;
    try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    var voice = null;
    try {
      if (_toneVoices.length >= MAX_AUDIO_VOICES) stopToneVoice(_toneVoices[0]);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'square';
      osc.frequency.value = Math.max(MIN_TONE_FREQUENCY, Math.min(MAX_TONE_FREQUENCY, num(freq, 440)));
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ac.destination);
      var dur = Math.max(0.01, Math.min(MAX_TONE_SECONDS, num(ms, 200) / 1000));
      voice = { osc: osc, gain: gain, stopped: false };
      osc.onended = function () { releaseToneVoice(voice); };
      _toneVoices.push(voice);
      osc.start();
      gain.gain.setTargetAtTime(0, ac.currentTime + dur * 0.6, 0.05);
      osc.stop(ac.currentTime + dur);
    } catch (e) {
      if (voice) stopToneVoice(voice);
      warnOnce('tone-play', 'não consegui tocar uma nota do sintetizador: ' + e);
    }
  }

  var FX_TONES = {
    coin: [880, 90], hit: [180, 80], explosion: [90, 260], jump: [520, 120],
    laser: [1200, 90], hurt: [140, 160], powerup: [700, 200], win: [990, 300],
    gameover: [120, 400], click: [440, 50]
  };

  function playEffect(fx) {
    var t = FX_TONES[text(fx, '')] || FX_TONES.hit;
    playTone(t[0], t[1]);
  }

  // ---- Começar (carregar -> menu -> input -> resize -> loop) ----

  function start() {
    if (disposed) return;
    if (started) {
      warn('o jogo já começou automaticamente — o bloco antigo de início não é mais necessário');
      return;
    }
    if (!ensureShell()) {
      try {
        document.addEventListener('DOMContentLoaded', function () { start(); });
      } catch (e) {}
      return;
    }
    if (!initWorld()) return;
    attachEffects();
    started = true;
    bindInput();
    resizeCanvas();
    window.addEventListener('resize', function () { resizeCanvas(); });
    // O letterbox muda o CSS do canvas; o orçamento refaz a resolução por um caminho só.
    renderBudget.resize();
    renderBudget.observe();
    setState('carregando');
    var generation = lifecycleGeneration;
    Promise.all(pending.slice()).then(function completeStart() {
      // pagehide/beforeunload pode acontecer enquanto áudio/GLB ainda carrega.
      // A geração torna aquela continuação obsoleta antes de renderer/scene serem
      // anulados; ela não pode ressuscitar o loop de um iframe encerrado.
      if (disposed || generation !== lifecycleGeneration || !renderer) return;
      if (sceneRequest) return sceneRequest.promise.then(completeStart);
      setState('menu');
      _lastT = 0;
      renderer.setAnimationLoop(gameLoop);
    }, function (e) {
      if (!disposed && generation === lifecycleGeneration) {
        warn('não consegui concluir o carregamento do jogo: ' + e);
      }
    });
  }

  // ---- Dispose (higiene de GPU — o preview recria o iframe a cada Atualizar) ----

  var disposed = false;
  function disposeAll() {
    if (disposed) return;
    disposed = true;
    /*__SZ_GAME_KIT_3D_MULTIPLAYER_DISPOSED__*/
    stateQueue.length = 0;
    lifecycleGeneration++;
    if (renderer) renderer.setAnimationLoop(null);
    _hostPaused = false;
    try {
      retireHostScene();
      disposeImportedScene(true);
      models.cancelAll();
      try { renderBudget.dispose(); } catch (e) {}
      // Efeitos, música e AudioContext ficam fora da cena — o teardown do renderer
      // não os alcança. Sem isto poderiam continuar ativos na janela do bfcache.
      releaseFpsInput();
      disposeAudio();
      resetAccessibleHud();
      rules.dispose();
      var disposedModelResources = { geometries: new Set(), materials: new Set(), textures: new Set(), skeletons: new Set() };
      if (scene && scene.traverse) {
        scene.traverse(function (o) {
          if (o.geometry && o.geometry.dispose && !disposedModelResources.geometries.has(o.geometry)) {
            disposedModelResources.geometries.add(o.geometry);
            try { o.geometry.dispose(); } catch (e) {}
          }
          if (o.material) {
            var m = o.material;
            if (m.length) {
              for (var i = 0; i < m.length; i++) {
                if (m[i] && m[i].dispose && !disposedModelResources.materials.has(m[i])) {
                  disposedModelResources.materials.add(m[i]);
                  try { m[i].dispose(); } catch (e) {}
                }
              }
            } else if (m.dispose && !disposedModelResources.materials.has(m)) {
              disposedModelResources.materials.add(m);
              try { m.dispose(); } catch (e2) {}
            }
          }
        });
      }
      clearEnvironmentTexture();
      if (scene && scene.background && scene.background.isTexture) {
        disposeTexture(scene.background, 'dispose-sky');
        scene.background = null;
      }
      clearPendingEnvironmentTexture();
      disposeModelPools(disposedModelResources);
      // Cache de GLB/HDR do carregador compartilhado (fora da cena), deduplicado com ela.
      models.disposeAll(disposedModelResources);
      _skyPhotoRequest++;
      // Templates de molde vivem FORA da cena — descarta os materiais próprios
      // (as geometrias-unidade são compartilhadas e saem junto).
      var disposedMoldMaterials = disposedModelResources.materials;
      for (var mk in molds) {
        disposeMoldTemplate(molds[mk], disposedMoldMaterials);
      }
      if (UNIT_GEOS) {
        for (var gk in UNIT_GEOS) {
          var unitGeometry = UNIT_GEOS[gk];
          if (unitGeometry && unitGeometry.dispose && !disposedModelResources.geometries.has(unitGeometry)) {
            disposedModelResources.geometries.add(unitGeometry);
            try { unitGeometry.dispose(); } catch (e) {}
          }
        }
        UNIT_GEOS = null;
      }
      for (var fk in effects) disposeEffect(effects[fk]);
      if (spriteTex && spriteTex.dispose) { try { spriteTex.dispose(); } catch (e) {} }
      spriteTex = null;
      for (var li = 0; li < extraLights.length; li++) {
        if (extraLights[li] && extraLights[li].dispose) { try { extraLights[li].dispose(); } catch (e) {} }
      }
      extraLights.length = 0;
      if (_texCache) {
        for (var tk in _texCache) {
          if (_texCache[tk] && _texCache[tk].dispose) { try { _texCache[tk].dispose(); } catch (e) {} }
        }
        _texCache = null;
      }
      if (_curveCache) {
        for (var ck in _curveCache) {
          if (_curveCache[ck] && _curveCache[ck].dispose) { try { _curveCache[ck].dispose(); } catch (e) {} }
        }
        _curveCache = null;
      }
      disposeComposer();
      if (stageEl && stageEl.parentNode) { try { stageEl.parentNode.removeChild(stageEl); } catch (e) {} }
      if (styleEl && styleEl.parentNode) { try { styleEl.parentNode.removeChild(styleEl); } catch (e) {} }
    } catch (e) {
      warn('Não consegui liberar uma parte do jogo: ' + e);
    } finally {
      // Keep GL property listeners alive until scene, caches and targets release their resources.
      if (renderer) {
        try { renderer.dispose(); } catch (e) {}
        try { renderer.forceContextLoss(); } catch (e) {}
      }
    }
    renderer = null;
    scene = null;
    camera = null;
    _ray = null;
    jets.length = 0;
    gridCells = [];
    gridOutside = [];
    pickables.length = 0;
    _pickOwners.length = 0;
    _pickHits.length = 0;
    _matrixFrame = -1;
    bars.length = 0;
    for (var hk in _hostGeos) { try { _hostGeos[hk].geo.dispose(); } catch (e) {} }
    _hostGeos = Object.create(null);
    _hostScene = null;
    emitLifecycle('dispose');
  }

  window.addEventListener('pagehide', disposeAll);
  window.addEventListener('beforeunload', disposeAll);

  /*__SZ_GAME_KIT_3D_SCENE_RUNTIME__*/
  /*__SZ_GAME_KIT_3D_HOST_RUNTIME__*/

  // ---- API pública (1 método por bloco) ----

  function guard(name, fn) {
    return function () {
      try {
        return fn.apply(null, arguments);
      } catch (e) {
        warn('erro em "' + name + '": ' + e);
        return undefined;
      }
    };
  }

  var api = {
    loadScene: guard('loadScene', loadScene),
    sceneStart: guard('sceneStart', sceneStart),
    // 🧰 O jogo
    setup: guard('setup', function (opts) {
      var o = (opts && typeof opts === 'object') ? opts : {};
      if (started) {
        if (!runningProjectFactory) warn('"Criar o mundo 3D" depois de começar não muda o mundo — deixe-o no comecinho');
        return;
      }
      var fitted = fitRenderSize(
        Math.max(64, Math.min(4096, num(o.width, config.w))),
        Math.max(64, Math.min(4096, num(o.height, config.h))),
        4096
      );
      config.w = fitted.w;
      config.h = fitted.h;
      config.world = Math.max(20, Math.min(1000, num(o.world, config.world)));
      if (o.sky != null) config.sky = text(o.sky, config.sky);
      if (o.ground != null) config.ground = text(o.ground, config.ground);
      camMode.dist = Math.max(6, config.world * 0.35);
    }),
    start: guard('start', start),
    worldSize: guard('worldSize', function () { return config.world; }),
    scatterDecor: guard('scatterDecor', scatterDecor),
    setEffects: guard('setEffects', function (opts) {
      var o = (opts && typeof opts === 'object') ? opts : {};
      if (o.shadows != null) {
        config.shadows = o.shadows !== false;
        if (renderer && renderer.shadowMap) renderer.shadowMap.enabled = config.shadows;
      }
      if (o.bloom != null) config.bloom = o.bloom !== false;
      if (o.strength != null) config.bloomStrength = Math.max(0, Math.min(4, num(o.strength, 1.2)));
      if (o.vignette != null) config.vignette = o.vignette !== false;
      // Desligou TUDO depois do start: o composer fica órfão — libere os render
      // targets (senão ~20MB de GPU presos até o disposeAll).
      if (!config.bloom && !config.vignette && composer) disposeComposer();
    }),
    // 🧊 Moldes & peças
    defineMold: guard('defineMold', defineMold),
    part: guard('part', part),
    // 👾 Nascer & enxames
    spawn: guard('spawn', spawn),
    spawnFrom: guard('spawnFrom', spawnFrom),
    spawnRing: guard('spawnRing', spawnRing),
    startSpawner: guard('startSpawner', startSpawner),
    stopSpawner: guard('stopSpawner', stopSpawner),
    forEachAlive: guard('forEachAlive', forEachAlive),
    countAlive: guard('countAlive', countAlive),
    recycle: guard('recycle', recycle),
    recycleAll: guard('recycleAll', recycleAll),
    cullFar: guard('cullFar', cullFar),
    // 🕹️ Jogar & teclas
    onUpdate: guard('onUpdate', function (fn) {
      if (typeof fn === 'function') updateHooks.push(fn);
    }),
    moveWithKeys: guard('moveWithKeys', moveWithKeys),
    keyDown: guard('keyDown', function (k) { return keys[normKey(k)] === true; }),
    keyPressed: guard('keyPressed', function (k) { return justPressed[normKey(k)] === true; }),
    mouseDown: guard('mouseDown', function () { return mouseHeld; }),
    mousePressed: guard('mousePressed', function () { return mouseJust; }),
    setPauseKey: guard('setPauseKey', function (k) {
      var key = normKey(k);
      if (key) config.pauseKey = key;
    }),
    // 🎥 Câmera
    cameraFollow: guard('cameraFollow', function (e, dist, height) {
      if (!isEntity(e)) {
        warn('"Câmera: seguir" precisa de um objeto que está no jogo');
        return;
      }
      setCameraMode({ kind: 'follow', target: e, targetGen: e._gen, dist: Math.max(1, num(dist, 8)), height: num(height, 4), pivot: camMode.pivot, pivotGen: camMode.pivotGen });
    }),
    cameraOrbit: guard('cameraOrbit', function (dist) { setOrbit(dist); }),
    cameraAngle: guard('cameraAngle', cameraAngle),
    cameraDistance: guard('cameraDistance', cameraDistance),
    cameraShake: guard('cameraShake', function (strength, secs) { rules.cameraShake(strength, secs); }),
    cameraLens: guard('cameraLens', cameraLens),
    cameraLookAt: guard('cameraLookAt', cameraLookAt),
    cameraLookAtPoint: guard('cameraLookAtPoint', cameraLookAtPoint),
    cameraSmooth: guard('cameraSmooth', cameraSmooth),
    cameraTop: guard('cameraTop', function (height) {
      setCameraMode({ kind: 'top', target: null, targetGen: 0, dist: 0, height: Math.max(4, num(height, 40)), pivot: camMode.pivot, pivotGen: camMode.pivotGen });
    }),
    // 🤖 Entidades
    place: guard('place', function (e, x, y, z) {
      if (!isEntity(e)) return;
      importedArrivals.delete(e);
      if (importedScene) e.grounded = false;
      e.mesh.position.set(num(x, 0), num(y, 0), num(z, 0));
      touchStatic(e);
      gridSync(e);
      freshPickMatrix(e);
    }),
    setYaw: guard('setYaw', function (e, deg) {
      if (!isEntity(e)) return;
      e.mesh.rotation.set(0, num(deg, 0) * Math.PI / 180, 0);
      touchStatic(e);
    }),
    setVelocity: guard('setVelocity', function (e, x, y, z) {
      if (!isEntity(e)) return;
      e.vx = num(x, 0);
      e.vy = num(y, 0);
      e.vz = num(z, 0);
    }),
    setDrag: guard('setDrag', function (e, amount) {
      if (!isEntity(e)) return;
      e.drag = Math.max(0, num(amount, 3));
    }),
    lookAt: guard('lookAt', lookAt),
    moveForward: guard('moveForward', moveForward),
    // 🏃 Física
    fall: guard('fall', fall),
    jump: guard('jump', jump),
    onGround: guard('onGround', function (e) { return isEntity(e) && e.grounded === true; }),
    makeSolid: guard('makeSolid', makeSolid),
    platformerKeys: guard('platformerKeys', platformerKeys),
    setSeed: guard('setSeed', setSeed),
    randomBetween: guard('randomBetween', function (a, b) { return rules.randomBetween(a, b); }),
    randomChance: guard('randomChance', function (p) { return rules.randomChance(p); }),
    playMusic: guard('playMusic', playMusic),
    stopMusic: guard('stopMusic', stopMusic),
    startTimer: guard('startTimer', function (secs) { rules.startTimer(secs); }),
    timeLeft: guard('timeLeft', function () { return rules.timeLeft(); }),
    stopTimer: guard('stopTimer', function () { rules.stopTimer(); }),
    onTimerEnd: guard('onTimerEnd', function (fn) { rules.onTimerEnd(fn); }),
    onEnterRegion: rules.onEnterRegion,
    say: guard('say', say),
    hideSay: guard('hideSay', hideSay),
    playAnim: guard('playAnim', function (e, name, loop) { playAnim(e, name, loop !== false); }),
    stopAnim: guard('stopAnim', stopAnim),
    setStateAnim: guard('setStateAnim', setStateAnim),
    animSpeed: guard('animSpeed', animSpeed),
    onAnimEnd: guard('onAnimEnd', function (mold, clip, fn) {
      var k = text(mold, '');
      if (!k || typeof fn !== 'function') return;
      var perMold = animEndHooks[k] || (animEndHooks[k] = Object.create(null));
      var c = text(clip, '');
      (perMold[c] || (perMold[c] = [])).push(fn);
    }),
    setPhysics: guard('setPhysics', setPhysics),
    setCollider: guard('setCollider', setCollider),
    passThrough: guard('passThrough', passThrough),
    showHealthBar: guard('showHealthBar', showHealthBar),
    makeTrigger: guard('makeTrigger', makeTrigger),
    onOverlap: guard('onOverlap', onOverlap),
    setBounce: guard('setBounce', setBounce),
    setFriction: guard('setFriction', setFriction),
    // 💡 Luz & céu
    addLight: guard('addLight', addLight),
    setFog: guard('setFog', setFog),
    setSky: guard('setSky', setSkyRuntime),
    setSkyPhoto: guard('setSkyPhoto', setSkyPhoto),
    setAmbient: guard('setAmbient', setAmbient),
    // 🖱️ Mira & clique no mundo (raycast) + câmera 1ª pessoa
    pick: guard('pick', pickAtMouse),
    pointerOver: guard('pointerOver', pointerOverEntity),
    groundPoint: guard('groundPoint', groundPoint),
    cameraFps: guard('cameraFps', cameraFps),
    moveFps: guard('moveFps', moveFps),
    posOf: guard('posOf', function (e, axis) {
      var a = text(axis, 'x');
      if (a !== 'x' && a !== 'y' && a !== 'z') a = 'x';
      return posAxis(e, a);
    }),
    exists: guard('exists', function (e) { return isEntity(e); }),
    isMold: guard('isMold', isMold),
    // Valores que faltavam para a criança escrever a PRÓPRIA regra (o kit tinha
    // muito comando e pouco valor — sem eles, "se a velocidade for..." ou "se a
    // distância for..." não dava para montar).
    velocityOf: guard('velocityOf', function (e, axis) {
      if (!isEntity(e)) return 0;
      var a = text(axis, 'x');
      return a === 'y' ? e.vy : (a === 'z' ? e.vz : e.vx);
    }),
    distanceBetween: guard('distanceBetween', function (a, b) {
      if (!isEntity(a) || !isEntity(b)) return 0;
      return distanceBetween(a, b);
    }),
    maxHealthOf: guard('maxHealthOf', function (e) {
      return isEntity(e) ? e.maxHealth : 0;
    }),
    stateOf: guard('stateOf', function (e) {
      return isEntity(e) ? e.state : '';
    }),
    // Gaveta de dados POR ENTIDADE (cronômetro/alvo/contador próprio — como os
    // campos privados de State no curso). Zerada a cada nascimento (sem vazamento).
    setEntityValue: guard('setEntityValue', function (e, key, value) {
      if (!isEntity(e)) return;
      if (!e.data) e.data = {};
      e.data[text(key, '')] = value;
    }),
    entityValue: guard('entityValue', function (e, key) {
      if (!isEntity(e) || !e.data) return undefined;
      return e.data[text(key, '')];
    }),
    stateTime: guard('stateTime', function (e) {
      return isEntity(e) ? num(e.stateTime, 0) : 0;
    }),
    // 🧠 Cérebro da entidade (FSM)
    onEnterEntityState: guard('onEnterEntityState', function (mold, stateName, fn) {
      var bucket = fsmBucket(mold, stateName);
      if (bucket && typeof fn === 'function') bucket.enter.push(fn);
    }),
    onEntityStateUpdate: guard('onEntityStateUpdate', function (mold, stateName, fn) {
      var bucket = fsmBucket(mold, stateName);
      if (bucket && typeof fn === 'function') bucket.step.push(fn);
    }),
    onExitEntityState: guard('onExitEntityState', function (mold, stateName, fn) {
      var bucket = fsmBucket(mold, stateName);
      if (bucket && typeof fn === 'function') bucket.exit.push(fn);
    }),
    setEntityState: guard('setEntityState', setEntityState),
    entityStateIs: guard('entityStateIs', function (e, stateName) {
      return isEntity(e) && e.state === text(stateName, '');
    }),
    stateTimer: guard('stateTimer', stateTimer),
    // 🎯 Comportamentos
    seek: guard('seek', seek),
    seekPoint: guard('seekPoint', seekPoint),
    patrol: guard('patrol', patrol),
    aimAt: guard('aimAt', aimAt),
    faceVelocity: guard('faceVelocity', faceVelocity),
    isAimingAt: guard('isAimingAt', isAimingAt),
    // 🕸️ Vizinhança
    forEachNear: guard('forEachNear', forEachNear),
    nearest: guard('nearest', nearest),
    touches: guard('touches', touches),
    // ❤️ Combate
    hurt: guard('hurt', hurt),
    heal: guard('heal', heal),
    healthOf: guard('healthOf', function (e) {
      return isEntity(e) ? num(e.health, 0) : 0;
    }),
    onEntityDeath: guard('onEntityDeath', function (mold, fn) {
      var k = text(mold, '');
      if (!k || typeof fn !== 'function') return;
      (deathHooks[k] || (deathHooks[k] = [])).push(fn);
    }),
    onHurt: guard('onHurt', function (mold, fn) {
      var k = text(mold, '');
      if (!k || typeof fn !== 'function') return;
      (hurtHooks[k] || (hurtHooks[k] = [])).push(fn);
    }),
    // 🖼️ Telas & HUD. "Na tela de início/fim/vitória" (o bloco das regras comuns) escreve nas
    // telas PRONTAS daqui: a de início é o menu. Os nomes antigos continuam valendo.
    setScreenText: guard('setScreenText', function (screen, title, textBody, button) {
      if (!ensureShell()) return;
      var screenName = text(screen, '');
      if (screenName === 'inicio') screenName = 'menu';
      var entry = screens[screenName];
      if (!entry) {
        warn('tela pronta desconhecida: "' + text(screen, '') + '" (use inicio, fim ou vitoria)');
        return;
      }
      var t = text(title, '');
      var x = text(textBody, '');
      var b = text(button, '');
      if (t) entry.title.textContent = t;
      if (x) entry.text.textContent = x;
      if (b && entry.mainBtn) entry.mainBtn.textContent = b;
    }),
    createScreen: guard('createScreen', function (name, title, textBody) {
      if (!ensureShell()) return;
      var key = text(name, '');
      if (!key) {
        warn('"Criar a tela" precisa de um nome');
        return;
      }
      if (screens[key]) {
        var entry = screens[key];
        var btns = entry.el.querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) entry.el.removeChild(btns[i]);
        entry.mainBtn = null;
        entry.title.textContent = text(title, key);
        entry.text.textContent = text(textBody, '');
        return;
      }
      makeScreen(key, 'h2', text(title, key), text(textBody, ''));
    }),
    addButton: guard('addButton', function (screen, label, fn) {
      if (!ensureShell()) return;
      var entry = screens[text(screen, '')];
      if (!entry) {
        warn('a tela "' + text(screen, '') + '" não existe — crie-a antes de pôr o botão');
        return;
      }
      var button = makeButton(entry, text(label, 'Botão'), typeof fn === 'function' ? fn : function () {});
      projectButtons.push(button);
    }),
    showScreen: guard('showScreen', showScreen),
    hideScreens: guard('hideScreens', hideScreens),
    hudText: guard('hudText', hudText),
    addScore: guard('addScore', function (n) { rules.addScore(n); }),
    score: guard('score', function () { return rules.score(); }),
    // 🎒 Mochila
    putInBag: guard('putInBag', putInBag),
    takeFromBag: guard('takeFromBag', takeFromBag),
    bagCount: guard('bagCount', bagCount),
    bagHas: guard('bagHas', function (item) { return bagCount(item) > 0; }),
    clearBag: guard('clearBag', clearBag),
    // 💾 Guardar o progresso
    saveValue: guard('saveValue', saveValue),
    savedValue: guard('savedValue', savedValue),
    // 🚩 Fases
    nextLevel: guard('nextLevel', nextLevel),
    level: guard('level', function () { return level; }),
    onLevelStart: guard('onLevelStart', function (fn) {
      if (typeof fn === 'function') levelStartHooks.push(fn);
    }),
    // 🚦 Estados do jogo
    setState: guard('setState', setState),
    onEnterState: guard('onEnterState', function (name, fn) {
      var key = text(name, '');
      if (!key || typeof fn !== 'function') return;
      (enterStateHooks[key] || (enterStateHooks[key] = [])).push(fn);
    }),
    stateIs: guard('stateIs', function (name) { return state === text(name, ''); }),
    state: guard('state', function () { return state; }),
    returnToMenu: guard('returnToMenu', function () { setState('menu'); }),
    // "Fim de jogo: você perdeu / você ganhou" leva ao estado fim ou vitoria (as telas
    // prontas, com "Jogar de novo" e "Sair para o menu").
    endGame: guard('endGame', function (result) { setState(text(result, '') === 'ganhou' ? 'vitoria' : 'fim'); }),
    // 💥 Faíscas 3D
    defineEffect: guard('defineEffect', defineEffect),
    burstAt: guard('burstAt', burstAt),
    burstOn: guard('burstOn', burstOn),
    // 🌊 Emissores contínuos + atratores (partículas data-driven do curso)
    defineEmitter: guard('defineEmitter', defineEmitter),
    startEmitter: guard('startEmitter', startEmitter),
    emitterOn: guard('emitterOn', emitterOn),
    stopEmitter: guard('stopEmitter', stopEmitter),
    addAttractor: guard('addAttractor', addAttractor),
    // 📢 Avisos
    on: guard('on', onEvent),
    emit: guard('emit', emit),
    // 🔊 Som
    loadSound: guard('loadSound', loadSound),
    playSound: guard('playSound', playSound),
    playEffect: guard('playEffect', playEffect),
    playTone: guard('playTone', playTone)
  };

  Object.defineProperty(api, 'runProject', {
    value: guard('runProject', runProject), enumerable: false
  });
  Object.defineProperty(api, 'disposeAll', {
    value: guard('disposeAll', disposeAll), enumerable: false
  });
  // Quem hospeda o jogo (runtimeHost.ts): fora da lista de blocos da criança.
  var hostApi = {
    currentScene: currentScene,
    onLifecycle: onLifecycle,
    pause: hostPause,
    resume: hostResume,
    isPaused: function () { return _hostPaused; },
    restart: hostRestart,
    createPresentationLayer: createPresentationLayer,
    hostFollowCamera: hostFollowCamera,
    releaseHostCamera: releaseHostCamera
  };
  for (var hostKey in hostApi) {
    Object.defineProperty(api, hostKey, { value: guard(hostKey, hostApi[hostKey]), enumerable: false });
  }
  window.SZGameKit3D = api;
  /*__SZ_GAME_KIT_3D_MULTIPLAYER_HOST__*/
})();
`

/**
 * A aba Investigar e a medida no 3D Avançado (`../three3dInvestigation.ts`): a pausa é o estado
 * "pausado" do jogo (o mesmo da tecla de pausa), como no 2D Avançado.
 */
const GAME_KIT_3D_INVESTIGATION: ThreeInvestigationEngine = {
  inspector: 'game-3d-advanced:investigar',
  paused: "state === 'pausado'",
  playing: "state === 'jogando'",
  pause: "setState('pausado');",
  resume: "setState('jogando');",
  frameGuard: 'true',
  plays: "state === 'jogando' && !_hostPaused && !waitingForScene",
  frameRenderer: 'renderer',
  renderer: 'renderer',
  scene: 'scene',
  camera: 'camera',
}

/**
 * Os ganchos privados da variante Multiplayer (`multiplayerHost.ts`, Etapa 3.3): cada um entra no
 * lugar do seu marcador (`../nativeHostHooks.ts`). Sem eles (o jogo individual, a exportação, as
 * cópias Pro), a linha inteira de cada marcador sai e o texto é exatamente o de sempre. Este módulo
 * não importa os ganchos: quem os passa é a variante (`multiplayerRuntime.ts`).
 */
export interface GameKit3DNativeHostHooks {
  readonly declare: string
  readonly rendererTry: string
  readonly rendererCatch: string
  readonly created: string
  readonly removed: string
  readonly released: string
  readonly frame: string
  readonly disposed: string
  readonly host: string
  readonly reset: string
  readonly camera: string
}

export const GAME_KIT_3D_MULTIPLAYER_MARKERS: Readonly<
  Record<keyof GameKit3DNativeHostHooks, string>
> = Object.freeze({
  declare: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_DECLARE__*/',
  rendererTry: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_RENDERER_TRY__*/',
  rendererCatch: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_RENDERER_CATCH__*/',
  created: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_CREATED__*/',
  removed: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_REMOVED__*/',
  released: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_RELEASED__*/',
  frame: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_FRAME__*/',
  disposed: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_DISPOSED__*/',
  host: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_HOST__*/',
  reset: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_RESET__*/',
  camera: '/*__SZ_GAME_KIT_3D_MULTIPLAYER_CAMERA__*/',
})

function composeGameKit3DRuntime(
  sceneSource: string,
  investigate = false,
  multiplayer: GameKit3DNativeHostHooks | null = null,
): string {
  const assembled = withGameRules3DRuntime(
    withThreeInvestigation(
      gameKit3DRuntimeBeforeModelSource +
        gameKit3DModelAssetsRuntimeSource +
        gameKit3DRuntimeAfterModelSource,
      investigate ? GAME_KIT_3D_INVESTIGATION : null,
    ),
    sceneSource !== gameKit3DSceneAbsentRuntimeSource,
  )
    .replace('  /*__SZ_GAME_KIT_3D_PHYSICS_RUNTIME__*/', () => gameKit3DPhysicsRuntimeSource)
    .replace('  /*__SZ_GAME_KIT_3D_CAMERA_RUNTIME__*/', () => gameKit3DCameraRuntimeSource)
    .replace('  /*__SZ_GAME_KIT_3D_GAMEPLAY_RUNTIME__*/', () => gameKit3DGameplayRuntimeSource)
    .replace('  /*__SZ_GAME_KIT_3D_PROJECT_RUNTIME__*/', () => gameKit3DProjectRuntimeSource)
    .replace('  /*__SZ_GAME_KIT_3D_SCENE_RUNTIME__*/', () => sceneSource)
    .replace('  /*__SZ_GAME_KIT_3D_HOST_RUNTIME__*/', () => gameKit3DHostRuntimeSource)
  const source = withNativeHostHooks(
    assembled,
    GAME_KIT_3D_MULTIPLAYER_MARKERS,
    multiplayer,
    'Jogo 3D Avançado',
  )
  // Sem crase no runtime composto: a indentação sai do payload sem mudar texto nenhum. O
  // contexto da partida entra DEPOIS da compactação: ele é o `toString()` de uma função do
  // pacote, e no build minificado o esbuild escreve template literals ali.
  return compactOfficialRuntimeSource(
    withThreeRenderBudgetRuntime(withThreePostProcessingRuntime(withThreeModelsRuntime(source))),
    { trimIndent: true },
  ).replace(
    "import * as THREE from 'three';\n",
    (line) => `${line}${compactOfficialRuntimeSource(buildProjectRunContextRuntime())}\n`,
  )
}

/** O runtime COMPLETO, com o cenário do Molda: o que `loadBootstrapScript()` sem contexto injeta. */
export const gameKit3DRuntime = composeGameKit3DRuntime(gameKit3DSceneRuntimeSource)

const composedByVariant = new Map<string, string>()

/**
 * O runtime de uma variante, composto uma vez: `gameKit3DRuntimeVariant` (`sceneVariant.ts`) e,
 * com uma aba da gaveta ligada, a investigação (`investigar`), juntas por `+`.
 */
export function gameKit3DRuntimeForVariant(variant: string): string {
  const parts = new Set(variant.split('+'))
  const withoutScene = parts.has(GAME_KIT_3D_WITHOUT_SCENE_VARIANT)
  const investigate = parts.has(THREE_INVESTIGATION_VARIANT)
  if (!withoutScene && !investigate) return gameKit3DRuntime
  const key = `${withoutScene}+${investigate}`
  let composed = composedByVariant.get(key)
  if (composed === undefined) {
    composed = composeGameKit3DRuntimeForVariant(variant, null)
    composedByVariant.set(key, composed)
  }
  return composed
}

/**
 * A mesma variante com os ganchos da apresentação nativa do Multiplayer (`multiplayerRuntime.ts`,
 * que guarda o cache). Com `null`, é o runtime individual.
 */
export function composeGameKit3DRuntimeForVariant(
  variant: string,
  multiplayer: GameKit3DNativeHostHooks | null,
): string {
  const parts = new Set(variant.split('+'))
  return composeGameKit3DRuntime(
    parts.has(GAME_KIT_3D_WITHOUT_SCENE_VARIANT)
      ? gameKit3DSceneAbsentRuntimeSource
      : gameKit3DSceneRuntimeSource,
    parts.has(THREE_INVESTIGATION_VARIANT),
    multiplayer,
  )
}
