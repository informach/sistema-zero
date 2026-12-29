import { buildProjectRunContextRuntime } from '#extensions'
import { withGameRules3DRuntime } from '../game3dRules/runtime'
import { withNativeHostHooks } from '../nativeHostHooks'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import {
  PAUSED_FLAG_ENGINE,
  THREE_INVESTIGATION_VARIANT,
  type ThreeInvestigationEngine,
  withThreeInvestigation,
} from '../three3dInvestigation'
import { withThreeModelsRuntime } from '../three3dModelsRuntime'
import { withThreePostProcessingRuntime } from '../threePostProcessingRuntime'
import { withThreeRenderBudgetRuntime } from '../threeRenderBudgetRuntime'
import { world3DHostRuntimeSource } from './runtimeHost'
import { world3DSceneAbsentRuntime, world3DSceneRuntime } from './runtimeScene'
import { WORLD_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

/**
 * Runtime do "Mundo 3D" — injetado no <head> do iframe quando a extensão
 * "world-3d" está instalada. É um SCRIPT MODULE (importa `three` via importmap
 * — ver `runtime.esmImports`), então roda DEFERIDO e em ordem antes do código
 * do aluno.
 *
 * Expõe `window.SZWorld3D`: um MUNDO 3D aberto dirigível (inspirado no folio do
 * Bruno Simon), achatado num facade de alto nível — 1 bloco = 1 resultado. O
 * motor cuida do que nunca muda: terreno por ruído com altura consultável
 * (groundHeight analítico — a espinha dorsal de carro/natureza/água), carrinho
 * ARCADE na unha (sem lib de física: ponto sobre o heightfield + carroceria em
 * molas COSMÉTICAS de pitch/roll — o "molejo" do folio), câmera que segue com
 * zoom por velocidade, céu em degradê por estilo, sol com sombra que SEGUE o
 * carro (frustum pequeno + mundo grande), letterbox de resolução fixa e laço
 * com delta-time clampado. A MECÂNICA extra é da criança, no gancho onUpdate.
 *
 * Regras deste arquivo (mesmas do gameKit3DRuntime):
 * - A PRIMEIRA linha da string é exatamente `import * as THREE from 'three';`
 *   (os testes tiram essa linha e avaliam o resto com um stub de THREE).
 * - String pura de JS ES5-like, SEM backticks nem interpolação — texto
 *   dinâmico é concatenado com '+'.
 * - Zero `new THREE.*` e zero DOM no top-level: tudo lazy em ensureShell()/
 *   initWorld() (os testes avaliam com stub sem document e THREE vazio).
 * - Nunca quebrar o mundo do aluno: API pública embrulhada em try/catch com
 *   console.warn; avisos de gancho saem UMA vez (60×/s afogaria o console).
 * - Higiene de GPU: resolução pelo canvas real (orçamento compartilhado; a régua config.w/h fica fixa), terreno rebuild
 *   descarta o antigo, dispose + forceContextLoss no fechamento.
 */
const world3DRuntimeSource = `import * as THREE from 'three';
(function () {
  /*__SZ_WORLD_3D_MULTIPLAYER_DECLARE__*/
  var _szGameUIFont = (window.SZGameUIFont && window.SZGameUIFont.family) || 'sans-serif';
  // ⚠️ Defensivo de propósito: a família deixou de vir embutida no runtime e passou
  // a ser publicada por quem MONTA o documento. Se algum caminho de montagem
  // esquecer, o texto sai numa fonte do sistema — nunca com o jogo quebrado numa
  // leitura de propriedade de undefined.
  // ---- Config (dos blocos "Criar o mundo 3D" / "Deixar o chão com morros") ----
  var config = {
    w: 1280,
    h: 720,
    world: 160,
    style: 'floresta',
    // Efeitos de cinema (pós-processamento próprio, sem addons): ligados por
    // padrão — são a identidade do mundo. setEffects/turbo desligam.
    bloom: true,
    bloomStrength: 1.0,
    vignette: true
  };
  var terrainCfg = {
    // altura dos morros (m) — o default dá um mundo levemente ondulado
    hills: 2.5,
    smooth: 6     // "tamanho" de cada morro (maior = colinas largas)
  };

  // Paletas por estilo: céu (topo/horizonte), chão (baixo/alto), pedra, névoa e
  // o quanto o chão agarra (a neve escorrega DE PROPÓSITO).
  var STYLES = {
    floresta:  { skyTop: '#6db8f2', skyBot: '#e8f4d2', low: '#3e7c3a', high: '#7ca63f', rock: '#8a8f7e', fog: '#cfe4c8', grip: 1, grass: ['#2f6b2f', '#8fc24a'], grassK: 1 },
    praia:     { skyTop: '#5fc0ee', skyBot: '#fdeec9', low: '#e3cb8d', high: '#d2b268', rock: '#b3a284', fog: '#f2e4c2', grip: 1, grass: ['#7ea35a', '#c9d97a'], grassK: 0.5 },
    neve:      { skyTop: '#9dbcdd', skyBot: '#eef4fb', low: '#dfe8f2', high: '#ffffff', rock: '#9fb0c0', fog: '#e3ecf6', grip: 0.45, grass: ['#b9c8d8', '#eef4fb'], grassK: 0.25 },
    deserto:   { skyTop: '#74aee6', skyBot: '#f6d8a6', low: '#d3a05c', high: '#e6c079', rock: '#a3794c', fog: '#ecd8ae', grip: 1, grass: ['#8a8a4a', '#c9c96a'], grassK: 0.2 },
    primavera: { skyTop: '#85cbf4', skyBot: '#f8e2ef', low: '#579a49', high: '#8cc061', rock: '#96917f', fog: '#e1eed6', grip: 1, grass: ['#3f7a3a', '#9ed36a'], grassK: 1 },
    // 🌙 Lua: cinzas + gravidade fraca (pulos flutuantes) + noite default no start.
    lua:       { skyTop: '#0b0d1a', skyBot: '#2a2440', low: '#6b7080', high: '#9aa1b0', rock: '#565b68', fog: '#1a1c2a', grip: 1, grass: ['#6b7080', '#9aa1b0'], grassK: 0, gravity: 0.4, ground2: '#565b68' },
    // 🚜 Fazenda: campos verde-dourados (celeiro/moinho/plantação são blocos-receita).
    fazenda:   { skyTop: '#7cc4f0', skyBot: '#f6ecc0', low: '#5a8c3e', high: '#a8b84e', rock: '#8f8468', fog: '#e8ecc8', grip: 1, grass: ['#4a7a34', '#c2c85e'], grassK: 0.8, ground2: '#5a7a2e' }
  };

  // Estilos de carrinho: proporções + números de fábrica (car_stats sobrepõe).
  var CAR_STYLES = {
    passeio: { w: 1.7, h: 0.6, l: 3.0, wheel: 0.42, clear: 0.34, cab: 0.5, speed: 22, turn: 110, jump: 7 },
    jipe:    { w: 1.8, h: 0.7, l: 3.2, wheel: 0.56, clear: 0.52, cab: 0.56, speed: 20, turn: 100, jump: 8 },
    corrida: { w: 1.9, h: 0.42, l: 3.6, wheel: 0.44, clear: 0.24, cab: 0.34, speed: 30, turn: 120, jump: 6 }
  };

  // ---- Estado interno ----
  var started = false;
  var shellReady = false;
  var worldReady = false;
  var disposed = false;
  var keys = {};
  var justPressed = {};
  // promessas de carregamento (sons/modelos, futuro)
  var pending = [];
  __SZ_WORLD_SCENE_RUNTIME__
  // Todo listener do mundo passa pelo listen(): o disposeAll solta TODOS (antes eram 25
  // addEventListener e nenhum remove; remontar no mesmo documento empilhava teclados).
  var _listeners = [];
  // Terreno mexido DURANTE o jogo (aplainar/trilha/cratera): marca e reconstrói UMA vez
  // por quadro, e a criança tem no máximo TERRAIN_MODS_MAX desses pedidos.
  var terrainDirty = false;
  var userTerrainMods = 0;
  var TERRAIN_MODS_MAX = 64;
  // Tetos das coisas que podem nascer no MEIO do jogo (um evento repetido não afoga a cena).
  var EXPLOSIVES_MAX = 64;
  var MARKERS_MAX = 32;
  var QUESTS_MAX = 32;
  var updateHooks = [];
  var stageEl = null;
  var frameEl = null;
  var canvasEl = null;
  var styleEl = null;
  var splashEl = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var sunLight = null;
  var sunTarget = null;
  var ambientLight = null;
  var terrainMesh = null;
  // grade visual + física: uma única fonte após o build
  var terrainField = null;
  var gradientTex = null;
  var skyTex = null;
  var playTime = 0;
  var _lastT = 0;
  var currentDt = 0;
  // Água: um plano na altura Y com ondulação; o carro afunda/respinga/respawna.
  // { y, color }
  var waterCfg = null;
  var waterMesh = null;
  var waterMat = null;
  // Turbo (Shift) + som do motor sintetizado.
  // { force }
  var boostCfg = null;
  var boostActive = false;
  var engineOn = false;
  // O Chromium bloqueia WebAudio criado/iniciado antes do primeiro gesto. Além
  // do aviso no console, isso deixava o motor mudo mesmo depois de a criança
  // começar a dirigir. A intenção sonora fica configurada e o grafo nasce no
  // primeiro teclado/toque real.
  var audioUnlocked = false;
  var _audioCtx = null;
  var engineOsc = null;
  var engineGain = null;
  var engineFilter = null;
  // Sons do projeto (HTMLAudio, do __SZGAME_SOUNDS) + música.
  var sounds = Object.create(null);
  var music = null;
  var musicName = null;
  // Balão de fala que segue o jogador (o HUD por canto mora no fragmento de regras).
  var sayEl = null;
  var sayUntil = 0;
  // último ponto seco (para respawn)
  var lastSafe = { x: 0, z: 0, yaw: 0 };
  // Pontos interativos ("aperte E"), áreas de gatilho, totens e galeria.
  // { name, x, z, r, hooks:[], marker (mesh) }
  var points = [];
  // { name, x, z, r, hooks:[], inside }
  var zones = [];
  // name -> [fn]  (aperte E no ponto)
  var pointHooks = Object.create(null);
  // name -> [fn]  (entrou na área)
  var zoneHooks = Object.create(null);
  // badge "E" flutuante do ponto mais perto
  var promptEl = null;
  // overlay de zoom da galeria (imagem grande)
  var galleryEl = null;
  // { x, z, angle, count } — arco de quadros
  var galleries = [];
  // totens/placas/galeria (raiz)
  var _decorGroup = null;
  // Receitas de decoração (pontos/áreas/totens/galeria): gravadas antes do start,
  // construídas EM ORDEM no initWorld (a cena só existe lá). Depois do start,
  // constroem na hora.
  var decorRecipes = [];
  // 🏁 Corrida: máquina idle→correndo→fim, checkpoints EM ORDEM, recorde no shim.
  // { x, z, yaw, laps, checkpoints:[], state, time, lap, next, portal, hooks }
  var race = null;
  var raceHooks = { start: [], checkpoint: [], finish: [] };
  // 🎳 Boliche/derrubar: objetos TOMBÁVEIS (pinos/caixas) — física arcade sem solver.
  // { mesh, x, z, r, h, vx, vz, vy, y, tilt, down, home:{x,z} }
  var knockables = [];
  // { x, z, pins:[] }
  var bowling = null;
  // "Quando derrubar todos os pinos": FORA da pista, porque o gancho costuma vir no Ao iniciar,
  // antes de a pista nascer (o start a constrói), e reconstruir a pista não pode esquecê-lo.
  var strikeHooks = [];
  // Carrinho: config (dos blocos) + estado físico + peças visuais.
  // { style, color, speed, turn, jump }
  var carCfg = null;
  // { x, y, z, yaw, speed, vy, airborne, steerVis, pitch, pitchV, roll, rollV }
  var carState = null;
  // raiz (posição + yaw)
  var carGroup = null;
  // carroceria (molejo: pitch/roll)
  var carBody = null;
  // { mesh, pivot, front }
  var carWheels = [];
  var GRAV = 22;
  // Escala de gravidade do MUNDO (styles: lua = 0.4). Multiplica pessoa,
  // empurráveis e carrinho — knockables/festa têm queda própria (cosmética).
  var gravityScale = 1;
  // Câmera que segue (com zoom por velocidade) + órbita automática sem carro.
  var _look = null;
  var _autoAngle = 0;
  // 1º quadro / teleporte: cola sem lerp
  var camSnap = true;
  // 'seguir' | 'topo' | 'cinema'
  var camMode = 'seguir';
  // segundos restantes de tremor
  var _shakeT = 0;
  // força do tremor (m)
  var _shakeAmp = 0;
  // Natureza: RECEITAS (os blocos só anotam; o start constrói — ordem livre).
  // { kind, thing/name, n, s, x, z, deg, seed, model, built }
  var natureRecipes = [];
  // { x, z, r } — "Deixar limpo" (o centro já é implícito)
  var exclusions = [];
  // raiz de tudo que foi espalhado/posto
  var natureGroup = null;
  // teto TOTAL de instâncias espalhadas (higiene de GPU)
  var scatterBudget = 12000;
  var scatterCount = 0;
  // Orçamento por modelo (malhas/triângulos/ossos…) é do carregador compartilhado
  // (MAX_MODEL_*); aqui só o agregado das cópias espalhadas.
  var MODEL_SCATTER_TRIANGLE_BUDGET = 2000000;
  var placedCount = 0;
  // "Pôr 1" é para cantinhos especiais, não para florestas
  var MAX_PLACED = 200;
  var crashHooks = [];
  // segundos até a próxima batida poder disparar
  var _crashCd = 0;
  // ---- R11 "carrinho vivo": buzina, luzes, marcas, pintura, konami, lua ----
  // "Ligar a buzina" arma a tecla H
  var hornCfg = false;
  var hornHooks = [];
  // par de osciladores em quinta (fom-fom)
  var hornOsc1 = null;
  var hornOsc2 = null;
  var hornGain = null;
  // mola do "pulinho" da carroceria ao buzinar
  var hornSquash = 0;
  var hornSquashV = 0;
  var _hornHeld = false;
  // "Ligar as luzes": faróis/freio/ré/piscas
  var lightsOn = false;
  // { head:[], brake:[], rev:[], blinkL:[], blinkR:[] }
  var carLightParts = null;
  var blinkPhase = 0;
  // 0..1 (o mesmo fator das estrelas) — faróis/lua
  var nightAmount = 0;
  // "Marcas de pneu": anel de quads com fade
  var tireOn = false;
  var tireMesh = null;
  var tireGeo = null;
  var tireAges = null;
  var tireIdx = 0;
  var TIRE_N = 256;
  var _tireEmitCd = 0;
  var TIRE_LIFE = 6;
  // lisa | listras | chamas | arco-iris | estrelas
  var paintStyle = 'lisa';
  // material da carroceria (arco-íris muda a cor viva)
  var carBodyMat = null;
  // konami: o corpo vira foguete 🚀
  var rocketMode = false;
  var konamiBuf = [];
  var KONAMI = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,KeyB,KeyA';
  var moonMesh = null;
  var moonMat = null;
  // antena cosmética que "chicoteia" com o molejo
  var antennaGroup = null;
  // vinheta de velocidade do turbo (DOM)
  var speedLinesEl = null;
  // Bullet-time: <1 desacelera o MUNDO (o dt), NUNCA a sonda de FPS/turbo — a
  // sonda mede o quadro REAL; escalar antes dela mentiria o FPS (documentado).
  var timeScale = 1;
  // Árbitro ÚNICO do "aperte E": além dos pontos, sistemas novos (entrar no
  // veículo, falar com o amigo, escrever recado…) registram interagíveis aqui:
  // { x, z, r, label, prio, fire, promptY? } — maior prio ganha; empate = mais perto.
  var extraInteract = [];
  // ---- R12 "festa & céu dramático": pool de festa, tornado, estação, nuvens ----
  // Points ÚNICO compartilhado (confete + fogos)
  var partyPts = null;
  var partyGeo = null;
  // estados paralelos aos atributos (age/ttl/vel/g)
  var partyState = null;
  var partyIdx = 0;
  var PARTY_N = 400;
  var PARTY_COLORS = ['#f472b6', '#facc15', '#4ade80', '#22d3ee', '#a78bfa'];
  // foguetes subindo: { x, z, y, peak, cd }
  var fwRockets = [];
  // { group, cyls, mats, ttl, x, z, tx, tz, flingCd }
  var tornadoState = null;
  // primavera | verao | outono | inverno
  var seasonName = null;
  // cores originais p/ voltar ao verão
  var _seasonOrig = null;
  var cloudsPts = null;
  var cloudsAmount = 'nenhuma';
  // segundos até o próximo raio da tempestade
  var stormT = 0;
  // o raio (LineSegments reusado)
  var boltLine = null;
  var boltT = 0;
  // clarão (overlay DOM)
  var flashEl = null;
  // trovões agendados pela distância
  var thunderQueue = [];
  // ---- R13 "boliche & bagunça": empurráveis, letras físicas, explosivos ----
  // { mesh?, type, im?, idx?, x, z, y, vx, vz, vy, spin, yaw, home, sink }
  var pushables = [];
  // { tipo: { mesh, states:[] } } — 1 InstancedMesh por tipo
  var pushIM = null;
  var PUSH_MAX = 256;
  var lettersCount = 0;
  var LETTERS_MAX = 24;
  // caractere -> CanvasTexture (cache)
  var _letterTexCache = null;
  // { mesh, x, z, fuse, done, live }
  var explosives = [];
  // as caixas do COMEÇO da partida (o recomeçar refaz as que explodiram)
  var explosiveHome = [];
  var explosionHooks = [];
  // { mesh, t } — esfera emissiva que incha e some
  var boomSpheres = [];
  // ---- R14 "natureza acesa": cachoeira, postes, vaga-lumes, fogueira, espuma ----
  // { mesh, mat, foam, x, z }
  var waterfalls = [];
  // { x, z, globeMat }
  var lamps = [];
  // 🏙️ Cidade: config + geometria do grafo viário (anel + 4 raios). UMA por
  // mundo; o grafo é ANALÍTICO (círculo + retas) — o trânsito da R23 deriva
  // as lanes daqui sem guardar polilinha.
  // { x, z, r, size, mode }
  var cityCfg = null;
  // { cx, cz, ringR, plazaR, roadW, entries:[{ang,x,z}], crossings:[{ang,x,z}] }
  var cityGraph = null;
  // raiz de TUDO da cidade (uma por mundo)
  var cityGroup = null;
  // { bulbsMat } — varais (opacidade segue a noite)
  var stringLights = [];
  // 🚦 Trânsito: carrinhos autônomos no ANEL (1 InstancedMesh p/ todos) +
  // semáforos sincronizados nos 4 cruzamentos. Tudo em dt (bullet-time junto).
  // { n, sem }
  var trafficCfg = null;
  // { lane (0 fora/1 dentro), a (ângulo), speed, hornCd, blockT }
  var trafficCars = [];
  // IM único: n × TRAFFIC_PARTS.length instâncias
  var trafficMesh = null;
  // { t, phase: 'anda'|'amarelo'|'para', bulbMesh }
  var semState = null;
  var LAMP_MAX = 24;
  // pool de até 4 PointLights REAIS (os postes mais perto)
  var lampLights = null;
  // { mesh, mat, home:Float32Array, n }
  var firefliesPts = null;
  // { x, z, pts, mat, seeds }
  var campfires = [];
  var CAMP_MAX = 6;
  // última fogueira TOCADA — vence o lastSafe no resgate
  var _campRespawn = null;
  // altura do chão p/ a ESPUMA da costa (64×64)
  var waterFoamTex = null;
  // ---- R15 "personagem a pé": rig procedural, entrar/sair do veículo ----
  // { color, hat, walk, run, jump, acc }
  var personCfg = null;
  // { x, y, z, yaw, vy, airborne, vis (vel p/ anim), phase }
  var personState = null;
  // raiz do rig
  var personGroup = null;
  // { legL, legR, armL, armR, body, head }
  var personParts = null;
  // com carro e SEM pessoa: sempre true; com pessoa: nasce a pé
  var driving = true;
  var vehicleHooks = { entrar: [], sair: [] };
  // interagível "E: entrar" (segue o carro)
  var _enterInteract = null;
  // { kind, t }
  var personEmote = null;
  var _jetPuffCd = 0;
  // ---- R16 "ilha & barco": arquipélago, barco, ponte, farol, ambiente ----
  // { list: [{x,z,r,h}] } — muda o baseHeightAt
  var islandsCfg = null;
  // { color }
  var boatCfg = null;
  // { x, z, yaw, speed, roll }
  var boatState = null;
  var boatGroup = null;
  // 'car' | 'boat' — qual veículo o E encosta
  var activeVehicle = 'car';
  // O E que acabou de subir/descer de um veículo já foi USADO neste quadro: sem isto, descer do
  // barco religava o "E: barco" (stepBoat roda depois do stepPerson) e o mesmo aperto subia de novo.
  var _eSpent = false;
  var _boatInteract = null;
  // { x1,z1,x2,z2,w,y1,y2 } — entram no heightAtDrive
  var bridges = [];
  // { beam1, beam2, x, z }
  var lighthouses = [];
  var ambienceKind = 'desligado';
  // loop de "mar" (buffer de ruído + lowpass)
  var _ambNoise = null;
  // relógio dos chirps/grilos
  var _ambT = 0;
  // ---- R17 "amigos": NPCs com perambulação + conversa com fonemas ----
  // { name, group, parts, x, z, yaw, home, target, waitT, phase, vis, emote }
  var npcs = [];
  var NPC_MAX = 8;
  // name -> [fn]
  var npcTalkHooks = Object.create(null);
  // "Passear": nome -> raio, lido quando o amigo nasce (no Ao iniciar OU no meio do jogo).
  var npcWanderR = Object.create(null);
  // Fila de conversa por amigo (E avança). Itens-OBJETO desde a R24:
  // { kind:'say', text } | { kind:'ask', q, a, fa, b, fb } (pergunta c/ 2 escolhas).
  var npcSayQueues = Object.create(null);
  // do Ao iniciar, tirado no jogo: { k, a | o } (o recomeçar devolve)
  var _removedStart = [];
  // pergunta ABERTA: { name, fa, fb, el } — E engolido; 1/2 ou clique
  var npcChoice = null;
  // 🚪 Portas interativas: E abre um overlay LOCAL (título + texto + imagem do projeto).
  var doors = [];
  var doorOverlayEl = null;
  var doorOverlayOpen = false;
  // 🚜 Fazenda + 🌙 Lua (R25): moinhos girando, bichinhos, cercas, bandeiras, foguetes.
  // { blades (Group) }
  var windmills = [];
  // { body, head (IMs), kind, list:[{x,z,yaw,home,target,waitT,phase}] }
  var herds = [];
  var animalsCount = 0;
  var fencePosts = 0;
  var flagsCount = 0;
  var rocketsCount = 0;
  // { el, name, text, shown, t } — balão typewriter único
  var npcBubble = null;
  var _npcBlipCd = 0;
  // ---- R18 "moedas & missões" ----
  // InstancedMesh das moedas (1 draw)
  var coinsIM = null;
  // [{x, z, y, taken}]
  var coinStates = null;
  var COINS_MAX = 512;
  // Raio (ao quadrado) em volta da câmera em que as moedas giram: 70 m.
  var COIN_SPIN_R2 = 4900;
  var coinsTaken = 0;
  var collectHooks = [];
  // badge automático "🪙 N"
  var coinHudEl = null;
  // { name, desc, done }
  var quests = [];
  // name -> [fn]
  var questDoneHooks = Object.create(null);
  // painel "Missão: …"
  var questHudEl = null;
  // { sprite, x, z } — ícones flutuantes
  var markers = [];
  // { x, z } — seta-guia DOM
  var guideTarget = null;
  var guideEl = null;
  // ---- R19 "sistemas locais": conquistas, minimapa, pódio, recados ----
  // name -> [fn]
  var achievementHooks = Object.create(null);
  var achToastEl = null;
  // off | ver | teleporte
  var minimapMode = 'off';
  // canvas pequeno (canto)
  var minimapEl = null;
  // overlay do mapa grande (tecla M)
  var bigMapEl = null;
  var _mapT = 0;
  var podiumOn = false;
  // { el, slots:[..], idx } — digitar 3 iniciais
  var podiumEntry = null;
  var _lastRaceMs = 0;
  // { x, z }
  var whisperCornerAt = null;
  // { sprite, x, z, text } — recados-chama
  var flames = [];
  // overlay de escrever recado
  var whisperInput = null;
  // Object3D p/ compor matrizes de instância
  var _dummy = null;
  var _mat4 = null;
  // geometrias unitárias compartilhadas das espécies
  var UNIT_GEOS = null;
  // materiais toon compartilhados por cor
  var speciesMats = null;
  // Grade de colisores ESTÁTICOS (só insere no build; o carro consulta por raio).
  var COLL_GRID_DIM = 24;
  var collCells = Object.create(null);
  var collStamp = 0;
  var collResults = [];
  // Modelos .glb do projeto (data:URL semeada pelo assetsBridge) + cache de parse.
  var MODELS3D = (typeof window !== 'undefined' && window.__SZGAME_ASSETS_3D && typeof window.__SZGAME_ASSETS_3D === 'object')
    ? window.__SZGAME_ASSETS_3D
    : {};
  var SOUNDS = (typeof window !== 'undefined' && window.__SZGAME_SOUNDS && typeof window.__SZGAME_SOUNDS === 'object')
    ? window.__SZGAME_SOUNDS
    : {};
  var ASSETS = (typeof window !== 'undefined' && window.__SZGAME_ASSETS && typeof window.__SZGAME_ASSETS === 'object')
    ? window.__SZGAME_ASSETS
    : {};
  // cópias de "Pôr o modelo" (cada uma com os seus ossos)
  var placedModelRoots = [];
  var _environmentTexture = null;
  var _pendingEnvironmentTexture = null;
  var _skyPhotoRequest = 0;
  // Céu & clima: ciclo dia/noite por keyframes + tempo fixo + partículas de clima.
  var dayCfg = { on: false, minutes: 4 };
  // setTime/dayNight ligam a atmosfera por keyframes
  var atmoUsed = false;
  // hora do mundo (0..24); 10h = manhã clara default
  var timeOfDay = 10;
  // 'dia' | 'noite' (edge-trigger dos ganchos)
  var _lastDayPhase = null;
  var dayNightHooks = { dia: [], noite: [] };
  // última hora desenhada no degradê (redesenho barato)
  var _skyDrawnAt = -1;
  var _skyCanvas = null;
  var starsMesh = null;
  var starsMat = null;
  var weatherKind = 'limpo';
  // { mesh, mat, geo, pos (Float32Array), vel, n }
  var weatherPts = null;
  // círculo suave compartilhado (clima)
  var spriteTex = null;
  // Pós-processamento (mini-composer próprio) + grama + qualidade adaptativa.
  var composer = null;
  // WebGL/targets falharam -> render direto p/ sempre
  var composerFailed = false;
  // { amount: 'pouca'|'media'|'muita' }
  var grassCfg = null;
  var grassMesh = null;
  var grassMat = null;
  // DataTexture 8-bit da altura (a grama lê no vertex)
  var heightTex = null;
  // força do vento (o bloco de vento chega na R4)
  var wind = 1;
  // Qualidade: o orçamento de desenho COMPARTILHADO ('alta' | 'leve' = o modo turbo; no
  // automático mede o FPS nos primeiros segundos). Resolução pelo tamanho real do canvas.
  var renderBudget = null;
  /*__SZ_THREE_RENDER_BUDGET_RUNTIME__*/
  renderBudget = createSzRenderBudget({
    getRenderer: function () { return renderer; },
    getCanvas: function () { return canvasEl; },
    getScene: function () { return scene; },
    logical: function () { return { w: config.w, h: config.h }; },
    onTier: function (tier) { onQualityTier(tier); }
  });
  // Mundo v4: inventário pequeno, persistente e independente de assets.
  var inventoryData = Object.create(null);
  var inventoryLoaded = false;
  // ---- Lote 10: regras de jogo (recomeçar LEVE), coletáveis e Molda ----
  // Fim de jogo e tela de início PAUSAM o jogador e os laços; a cena continua desenhando.
  var _paused = false;
  /*__SZ_3D_INVESTIGAR__*/
  // onde o jogador estava ao começar (o recomeçar volta aqui)
  var spawnSnap = null;
  // Chamadas das regras feitas no "Ao iniciar" (vida, contagem, "depois de", texto): o
  // recomeçar leve NÃO roda o projeto de novo, então refaz só estas.
  var _rulesReplay = [];
  // { name, kind, x, z, y, mesh, taken, live, phase }
  var collectibles = [];
  var COLLECTIBLES_MAX = 256;
  var collectItemHooks = Object.create(null);
  // tipo -> { mat, parts } (geometria e material compartilhados)
  var _collectKinds = null;
  var _takenNow = [];
  // Modelos do Molda no personagem, nos amigos e no carro: { name, size, hit }.
  var modelCfg = { person: null, car: null, npc: Object.create(null) };
  var animMap = { personagem: Object.create(null), amigo: Object.create(null) };
  // "Pôr o modelo … tocando": { root, anim } (teto ANIMATED_MAX)
  var animatedModels = [];
  var ANIMATED_MAX = 24;
  // modelos postos durante a partida (o recomeçar tira)
  var liveModels = [];
  // { holder, root, anim } no personagem a pé
  var personModel = null;
  // { holder, root, anim } na carroceria
  var carModel = null;
  // cores do céu 360° (hdrAmbient) para os materiais toon
  var _hdrLight = null;

  function listen(target, type, fn, opts) {
    if (!target || !target.addEventListener) return;
    target.addEventListener(type, fn, opts);
    _listeners.push({ t: target, type: type, fn: fn, opts: opts });
  }
  // Solta os listeners de UM alvo (botões e telas que somem no meio da partida): sem isto a
  // lista crescia a cada pergunta respondida e a cada mapa grande aberto.
  function unlisten(target) {
    for (var i = _listeners.length - 1; i >= 0; i--) {
      var l = _listeners[i];
      if (l.t !== target) continue;
      try { target.removeEventListener(l.type, l.fn, l.opts); } catch (e) {}
      _listeners.splice(i, 1);
    }
  }
  function unlistenAll() {
    var list = _listeners;
    _listeners = [];
    for (var i = 0; i < list.length; i++) {
      try { list[i].t.removeEventListener(list[i].type, list[i].fn, list[i].opts); } catch (e) {}
    }
  }

  // A frase em português vai ao console do Estúdio (console.warn); o erro cru do JavaScript, em
  // inglês, fica só no console do navegador (console.debug, que o Estúdio não repassa à criança).
  function warn(msg, err) {
    try { console.warn('SZWorld3D: ' + msg); } catch (e) {}
    if (err !== undefined) { try { console.debug('SZWorld3D: ' + msg, err); } catch (e) {} }
  }

  // Aviso UMA vez por chave (coisa chamada a cada quadro entupiria o console).
  var _warned = {};
  function warnOnce(key, msg, err) {
    if (_warned[key]) return;
    _warned[key] = true;
    warn(msg, err);
  }

  function num(v, fallback) {
    if (v == null || v === '') return fallback;
    var n = Number(v);
    return (typeof n === 'number' && isFinite(n)) ? n : fallback;
  }

  function text(v, fallback) {
    if (v == null) return fallback;
    return String(v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Amortecimento independente de FPS (lerp exponencial).
  function damp(k, dt) {
    return 1 - Math.exp(-k * dt);
  }

  function styleOf() {
    return STYLES[config.style] || STYLES.floresta;
  }

  // ---- Ruído do terreno (value noise 2D determinístico, 3 oitavas) ----
  // Determinístico DE PROPÓSITO: o mundo da criança é sempre o MESMO mundo —
  // ela decora onde ficam os morros, como quem decora o próprio quintal.

  function hash2(ix, iz) {
    var n = (ix * 374761393 + iz * 668265263) | 0;
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177) | 0;
    n = (n ^ (n >>> 16)) >>> 0;
    return n / 4294967296;
  }

  function smooth01(t) {
    return t * t * (3 - 2 * t);
  }

  function vnoise(x, z) {
    var ix = Math.floor(x);
    var iz = Math.floor(z);
    var fx = x - ix;
    var fz = z - iz;
    var a = hash2(ix, iz);
    var b = hash2(ix + 1, iz);
    var c = hash2(ix, iz + 1);
    var d = hash2(ix + 1, iz + 1);
    var u = smooth01(fx);
    var v = smooth01(fz);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // Altura só do RUÍDO (+ centro aplainado), antes dos modificadores.
  function baseHeightAt(x, z) {
    var scale = 1 / Math.max(4, terrainCfg.smooth * 8);
    var h = 0;
    var amp = 1;
    var freq = scale;
    var tot = 0;
    for (var o = 0; o < 3; o++) {
      h += (vnoise(x * freq + 100, z * freq + 100) * 2 - 1) * amp;
      tot += amp;
      amp *= 0.5;
      freq *= 2.1;
    }
    h = (h / tot) * terrainCfg.hills;
    var d = Math.sqrt(x * x + z * z);
    if (islandsCfg) {
      // Arquipélago (R16): N domos determinísticos; fora deles o chão AFUNDA
      // (mar a -4). O ruído vira só detalhe (×0.3). A ilha 0 cobre o spawn.
      var best = 0;
      for (var ii = 0; ii < islandsCfg.list.length; ii++) {
        var isl = islandsCfg.list[ii];
        var ddx = x - isl.x;
        var ddz = z - isl.z;
        var dd = Math.sqrt(ddx * ddx + ddz * ddz);
        var k = 1 - smoothstep(isl.r * 0.5, isl.r, dd);
        var dome = k * isl.h;
        if (dome > best) best = dome;
      }
      return -4 + best + h * 0.3 * smoothstep(8, 20, d);
    }
    return h * smoothstep(8, 20, d);
  }

  // Modificadores de terreno (aplainar/trilha): cada um puxa a altura para um
  // alvo AMOSTRADO no registro (sem recursão) dentro do seu alcance. A trilha é
  // um segmento; o aplainar é um disco.
  var terrainMods = [];

  // Distância do ponto (px,pz) ao segmento (ax,az)-(bx,bz) + parâmetro t [0,1].
  // Devolve SEMPRE o mesmo objeto (o chão é amostrado milhares de vezes): leia na hora.
  var _segOut = { dist: 0, t: 0 };
  function segDist(px, pz, ax, az, bx, bz) {
    var dx = bx - ax;
    var dz = bz - az;
    var len2 = dx * dx + dz * dz;
    var t = len2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
    t = clamp(t, 0, 1);
    var cx = ax + dx * t;
    var cz = az + dz * t;
    var ex = px - cx;
    var ez = pz - cz;
    _segOut.dist = Math.sqrt(ex * ex + ez * ez);
    _segOut.t = t;
    return _segOut;
  }

  // Altura contínua usada para AMOSTRAR a malha do terreno.
  function analyticHeightAt(x, z) {
    var h = baseHeightAt(x, z);
    for (var i = 0; i < terrainMods.length; i++) {
      var m = terrainMods[i];
      if (m.kind === 'flatten') {
        var dx = x - m.x;
        var dz = z - m.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        // 1 no centro → 0 na borda (com uma orla suave de 30%).
        var k = 1 - smoothstep(m.r * 0.7, m.r, d);
        if (k > 0) h = h + (m.y - h) * k;
      } else if (m.kind === 'path') {
        var s = segDist(x, z, m.x1, m.z1, m.x2, m.z2);
        var k2 = 1 - smoothstep(m.w * 0.6, m.w, s.dist);
        if (k2 > 0) {
          var target = m.y1 + (m.y2 - m.y1) * s.t;
          h = h + (target - h) * k2;
        }
      } else if (m.kind === 'crater') {
        // Tigela no centro + borda ERGUIDA ao redor (o anel clássico). Aditivo
        // sobre o ruído — compõe com flatten/trilha e vale em qualquer estilo.
        var dx3 = x - m.x;
        var dz3 = z - m.z;
        var d3 = Math.sqrt(dx3 * dx3 + dz3 * dz3);
        if (d3 < m.r * 1.5) {
          var bowl = 1 - smoothstep(0, m.r * 0.75, d3);
          var rim = (1 - smoothstep(m.r * 0.75, m.r * 1.4, d3)) * smoothstep(m.r * 0.35, m.r * 0.8, d3);
          h = h - bowl * m.depth + rim * m.rim;
        }
      }
    }
    return h;
  }

  // Interpola exatamente os mesmos dois triângulos que PlaneGeometry cria em
  // cada célula. Depois do build, física, natureza e o bloco de altura leem a
  // grade VISUAL — não uma função mais detalhada escondida sob a malha.
  function sampledTerrainHeight(x, z) {
    var f = terrainField;
    if (!f) return analyticHeightAt(x, z);
    var gx = clamp((x / f.world + 0.5) * f.seg, 0, f.seg);
    var gz = clamp((z / f.world + 0.5) * f.seg, 0, f.seg);
    var ix = Math.min(f.seg - 1, Math.floor(gx));
    var iz = Math.min(f.seg - 1, Math.floor(gz));
    var u = gx - ix;
    var v = gz - iz;
    var stride = f.seg + 1;
    var a = f.values[iz * stride + ix];
    var b = f.values[(iz + 1) * stride + ix];
    var c = f.values[(iz + 1) * stride + ix + 1];
    var d = f.values[iz * stride + ix + 1];
    if (u + v <= 1) return a + (d - a) * u + (b - a) * v;
    return c + (b - c) * (1 - u) + (d - c) * (1 - v);
  }

  function heightAt(x, z) {
    if (importedScene) return importedTerrain(num(x, 0), num(z, 0));
    return sampledTerrainHeight(num(x, 0), num(z, 0));
  }

  // A altura DE DIRIGIR/ANDAR (R16): heightAt + o DECK das pontes. O heightAt
  // segue PURO (água/scatter/grama/espuma leem o terreno de verdade); a ponte
  // só conta quando o jogador está à altura dela (yRef > deck − 0.8) — assim o
  // barco passa POR BAIXO e o carro sobe POR CIMA pela rampa.
  function heightAtDrive(x, z, yRef, radius) {
    var imported = importedScene ? importedGround(x, z, yRef, radius) : null;
    var h = importedScene ? (imported == null ? sceneFloorLimit() : imported) : heightAt(x, z);
    for (var i = 0; i < bridges.length; i++) {
      var b = bridges[i];
      var s = segDist(x, z, b.x1, b.z1, b.x2, b.z2);
      if (s.dist > b.w / 2) continue;
      var deck = b.y1 + (b.y2 - b.y1) * s.t + Math.sin(s.t * Math.PI) * 1.2;
      if (yRef == null || yRef > deck - 0.8) {
        if (deck > h) h = deck;
      }
    }
    return h;
  }

  // Componentes da normal do chão por diferenças finitas (para o molejo).
  var _normScratch = { x: 0, y: 1, z: 0 };
  function groundNormalAt(x, z) {
    var e = 0.6;
    var hl = heightAt(x - e, z);
    var hr = heightAt(x + e, z);
    var hd = heightAt(x, z - e);
    var hu = heightAt(x, z + e);
    var nx = hl - hr;
    var nz = hd - hu;
    var ny = 2 * e;
    var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    _normScratch.x = nx / len;
    _normScratch.y = ny / len;
    _normScratch.z = nz / len;
    return _normScratch;
  }

  // RNG semeado (mulberry32): a natureza espalhada cai SEMPRE nos mesmos lugares.
  function mulberry(seed) {
    var s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Colisores estáticos (grade esparsa no plano XZ, só-insere) ----

  function collIndex(v) {
    var half = config.world / 2;
    var t = (v + half) / (config.world || 1);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var i = Math.floor(t * COLL_GRID_DIM);
    return i >= COLL_GRID_DIM ? COLL_GRID_DIM - 1 : i;
  }

  // Põe (ou, com drop, tira) um colisor de todas as células que o círculo cobre.
  function colliderCells(c, drop) {
    var x0 = collIndex(c.x - c.r);
    var z0 = collIndex(c.z - c.r);
    var x1 = collIndex(c.x + c.r);
    var z1 = collIndex(c.z + c.r);
    for (var gx = x0; gx <= x1; gx++) {
      for (var gz = z0; gz <= z1; gz++) {
        var k = gx + ',' + gz;
        if (!drop) { (collCells[k] || (collCells[k] = [])).push(c); continue; }
        var cell = collCells[k];
        var at = cell ? cell.indexOf(c) : -1;
        if (at >= 0) cell.splice(at, 1);
      }
    }
  }
  function colliderAdd(x, z, r) {
    var c = { x: x, z: z, r: r, _stamp: 0 };
    colliderCells(c, false);
    return c;
  }

  // Colisores num raio (broad-phase; dedup por carimbo, buffer reusado).
  function collidersNear(x, z, radius) {
    collStamp++;
    collResults.length = 0;
    var x0 = collIndex(x - radius);
    var z0 = collIndex(z - radius);
    var x1 = collIndex(x + radius);
    var z1 = collIndex(z + radius);
    for (var gx = x0; gx <= x1; gx++) {
      for (var gz = z0; gz <= z1; gz++) {
        var cell = collCells[gx + ',' + gz];
        if (!cell) continue;
        for (var i = 0; i < cell.length; i++) {
          var c = cell[i];
          if (c._stamp !== collStamp) {
            c._stamp = collStamp;
            collResults.push(c);
          }
        }
      }
    }
    return collResults;
  }

  // ---- 🌿 Natureza (espécies procedurais low-poly + instancing) ----

  // Cada espécie é uma lista de PEÇAS sobre geometrias unitárias compartilhadas
  // (1 InstancedMesh por peça → uma floresta de 300 árvores custa 3 draw calls).
  // color '' = a cor de pedra do ESTILO do mundo. collR 0 = passa por cima.
  var SPECIES = {
    arvores: {
      collR: 0.55, smin: 0.8, smax: 1.5,
      parts: [
        { g: 'cyl', color: '#7c4a2d', x: 0, y: 0.8, z: 0, sx: 0.36, sy: 1.6, sz: 0.36 },
        { g: 'ico', color: '#3e8f3e', x: 0, y: 2.3, z: 0, sx: 2.4, sy: 2.2, sz: 2.4 },
        { g: 'ico', color: '#57a344', x: 0.6, y: 1.7, z: 0.3, sx: 1.5, sy: 1.3, sz: 1.5 }
      ]
    },
    pinheiros: {
      collR: 0.5, smin: 0.9, smax: 1.7,
      parts: [
        { g: 'cyl', color: '#6b4226', x: 0, y: 0.5, z: 0, sx: 0.3, sy: 1, sz: 0.3 },
        { g: 'cone', color: '#2d6a34', x: 0, y: 1.7, z: 0, sx: 2.2, sy: 1.8, sz: 2.2 },
        { g: 'cone', color: '#357c3c', x: 0, y: 2.8, z: 0, sx: 1.7, sy: 1.5, sz: 1.7 },
        { g: 'cone', color: '#3f8f46', x: 0, y: 3.7, z: 0, sx: 1.2, sy: 1.2, sz: 1.2 }
      ]
    },
    pedras: {
      collR: 0.7, smin: 0.5, smax: 1.6,
      parts: [{ g: 'ico', color: '', x: 0, y: 0.4, z: 0, sx: 1.6, sy: 1.0, sz: 1.3 }]
    },
    flores: {
      collR: 0, smin: 0.7, smax: 1.2,
      parts: [
        { g: 'cyl', color: '#3f9142', x: 0, y: 0.25, z: 0, sx: 0.07, sy: 0.5, sz: 0.07 },
        { g: 'ico', color: '#f472b6', x: 0, y: 0.55, z: 0, sx: 0.3, sy: 0.3, sz: 0.3 }
      ]
    },
    cogumelos: {
      collR: 0, smin: 0.5, smax: 1.1,
      parts: [
        { g: 'cyl', color: '#f5e6cf', x: 0, y: 0.22, z: 0, sx: 0.22, sy: 0.44, sz: 0.22 },
        { g: 'sph', color: '#dc2626', x: 0, y: 0.5, z: 0, sx: 0.7, sy: 0.4, sz: 0.7 }
      ]
    },
    cactos: {
      collR: 0.4, smin: 0.8, smax: 1.4,
      parts: [
        { g: 'cyl', color: '#3f9142', x: 0, y: 0.9, z: 0, sx: 0.5, sy: 1.8, sz: 0.5 },
        { g: 'cyl', color: '#357c3c', x: 0.55, y: 1.1, z: 0, sx: 0.3, sy: 0.7, sz: 0.3 },
        { g: 'cyl', color: '#357c3c', x: -0.55, y: 0.85, z: 0, sx: 0.3, sy: 0.6, sz: 0.3 }
      ]
    },
    palmeiras: {
      collR: 0.45, smin: 0.9, smax: 1.6,
      parts: [
        { g: 'cyl', color: '#8a6a3f', x: 0, y: 1.6, z: 0, sx: 0.28, sy: 3.2, sz: 0.28 },
        { g: 'cone', color: '#2f9e44', x: 0.9, y: 3.3, z: 0, sx: 1.9, sy: 0.34, sz: 0.7 },
        { g: 'cone', color: '#2f9e44', x: -0.9, y: 3.3, z: 0, sx: 1.9, sy: 0.34, sz: 0.7 },
        { g: 'cone', color: '#37a34a', x: 0, y: 3.3, z: 0.9, sx: 0.7, sy: 0.34, sz: 1.9 },
        { g: 'cone', color: '#37a34a', x: 0, y: 3.3, z: -0.9, sx: 0.7, sy: 0.34, sz: 1.9 }
      ]
    }
  };

  function ensureUnitGeos() {
    if (UNIT_GEOS) return UNIT_GEOS;
    UNIT_GEOS = {
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
      cone: new THREE.ConeGeometry(0.5, 1, 9),
      ico: new THREE.IcosahedronGeometry(0.5, 0),
      sph: new THREE.SphereGeometry(0.5, 7, 6)
    };
    return UNIT_GEOS;
  }

  function speciesMat(color) {
    if (!speciesMats) speciesMats = {};
    if (!speciesMats[color]) speciesMats[color] = toon(color);
    return speciesMats[color];
  }

  // Matrizes locais das peças da espécie (compostas uma vez, cacheadas nela).
  function speciesLocals(spec) {
    if (spec._locals) return spec._locals;
    spec._locals = [];
    var q = new THREE.Quaternion();
    for (var i = 0; i < spec.parts.length; i++) {
      var p = spec.parts[i];
      var m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0),
        q,
        new THREE.Vector3(p.sx || 1, p.sy || 1, p.sz || 1)
      );
      spec._locals.push(m);
    }
    return spec._locals;
  }

  function inExclusion(x, z) {
    // o spawn nasce limpo
    if (Math.sqrt(x * x + z * z) < 10) return true;
    for (var i = 0; i < exclusions.length; i++) {
      var e = exclusions[i];
      var dx = x - e.x;
      var dz = z - e.z;
      if (dx * dx + dz * dz < e.r * e.r) return true;
    }
    return false;
  }

  function ensureNatureGroup() {
    if (!natureGroup) {
      natureGroup = new THREE.Group();
      scene.add(natureGroup);
    }
    return natureGroup;
  }

  function ensureDummies() {
    if (!_dummy) _dummy = new THREE.Object3D();
    if (!_mat4) _mat4 = new THREE.Matrix4();
  }

  function composeInstance(mesh, i, x, y, z, yaw, s, local) {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    _mat4.multiplyMatrices(_dummy.matrix, local);
    mesh.setMatrixAt(i, _mat4);
  }

  // Sorteia os lugares de uma receita (fora das áreas limpas), semeado.
  function samplePlacements(rec, want, smin, smax) {
    var rng = mulberry(4242 + rec.seed * 101);
    var lim = config.world / 2 - 3;
    var placements = [];
    var attempts = want * 10;
    while (placements.length < want && attempts-- > 0) {
      var x = (rng() * 2 - 1) * lim;
      var z = (rng() * 2 - 1) * lim;
      if (inExclusion(x, z)) continue;
      placements.push({
        x: x,
        z: z,
        yaw: rng() * Math.PI * 2,
        s: smin + rng() * (smax - smin)
      });
    }
    return placements;
  }

  // PEDAÇOS (espalhado e cidade): cada pedaço é um InstancedMesh/malha com a SUA
  // boundingSphere, e o frustum culling recorta o que está fora da câmera (uma peça do
  // mundo inteiro tinha a esfera do mundo e nunca saía da tela). A grade divide o quadrado
  // (centro cx,cz, lado side) em floor(side / cell) faixas iguais, no mínimo 1: o espalhado
  // usa o mundo com cell 80 (80 a 160 m; mundo de até 159 m fica num pedaço só, porque ali a
  // câmera vê quase tudo e pedaços só somariam draw calls). Mesmas peças, na mesma ordem
  // dentro de cada pedaço; chave numérica (sem string por peça).
  function chunkGrid(cx, cz, side, cell) {
    var n = Math.max(1, Math.floor(side / cell));
    return { n: n, x0: cx - side / 2, z0: cz - side / 2, size: side / n };
  }
  function chunkIndex(g, x, z) {
    return clamp(Math.floor((x - g.x0) / g.size), 0, g.n - 1) + g.n * clamp(Math.floor((z - g.z0) / g.size), 0, g.n - 1);
  }
  function chunkItems(g, items) {
    var cells = [];
    var list = [];
    for (var i = 0; i < items.length; i++) {
      var k = chunkIndex(g, items[i].x, items[i].z);
      if (!cells[k]) list.push(cells[k] = []);
      cells[k].push(items[i]);
    }
    return list;
  }
  function scatterChunks(placements) {
    return chunkItems(chunkGrid(0, 0, config.world, 80), placements);
  }
  function finishScatterChunk(mesh, group, noShadow) {
    if (!noShadow) mesh.castShadow = true;
    if (mesh.instanceMatrix) mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (mesh.computeBoundingSphere) mesh.computeBoundingSphere();
    group.add(mesh);
  }

  function takeScatterRoom(want, costPerPlacement) {
    var cost = Math.max(1, Math.floor(num(costPerPlacement, 1)));
    var room = scatterBudget - scatterCount;
    if (room <= 0) {
      warnOnce('scatter-budget', 'o mundo está cheio — teto de ' + scatterBudget + ' coisas espalhadas (para o passeio continuar liso)');
      return 0;
    }
    var placements = Math.floor(room / cost);
    if (want > placements) {
      warnOnce('scatter-budget', 'faltou espaço para tudo — espalhei só ' + placements + ' cópias (teto de ' + scatterBudget + ' partes instanciadas)');
      return placements;
    }
    return want;
  }

  function buildSpeciesRecipe(rec) {
    var spec = SPECIES[rec.thing];
    if (!spec || !scene) return;
    var want = takeScatterRoom(Math.floor(clamp(num(rec.n, 0), 1, 3000)), spec.parts.length);
    if (want <= 0) return;
    var placements = samplePlacements(rec, want, spec.smin, spec.smax);
    if (!placements.length) return;
    scatterCount += placements.length * spec.parts.length;
    ensureUnitGeos();
    ensureDummies();
    var locals = speciesLocals(spec);
    var group = ensureNatureGroup();
    var chunks = scatterChunks(placements);
    for (var p = 0; p < spec.parts.length; p++) {
      var part = spec.parts[p];
      var mat = speciesMat(part.color || styleOf().rock);
      for (var ci = 0; ci < chunks.length; ci++) {
        var chunk = chunks[ci];
        var mesh = new THREE.InstancedMesh(UNIT_GEOS[part.g], mat, chunk.length);
        for (var i = 0; i < chunk.length; i++) {
          var pl = chunk[i];
          composeInstance(mesh, i, pl.x, heightAt(pl.x, pl.z), pl.z, pl.yaw, pl.s, locals[p]);
        }
        finishScatterChunk(mesh, group);
      }
    }
    if (spec.collR > 0) {
      for (var c = 0; c < placements.length; c++) {
        colliderAdd(placements[c].x, placements[c].z, spec.collR * placements[c].s);
      }
    }
  }

  function buildPlaceSpecies(rec) {
    var spec = SPECIES[rec.thing];
    if (!spec || !scene) return;
    if (placedCount >= MAX_PLACED) {
      warnOnce('placed-max', 'muitos "Pôr 1" — o teto é ' + MAX_PLACED + ' (para florestas, use o Espalhar)');
      return;
    }
    placedCount++;
    ensureUnitGeos();
    var g = new THREE.Group();
    for (var i = 0; i < spec.parts.length; i++) {
      var part = spec.parts[i];
      var mesh = new THREE.Mesh(UNIT_GEOS[part.g], speciesMat(part.color || styleOf().rock));
      mesh.position.set(part.x || 0, part.y || 0, part.z || 0);
      mesh.scale.set(part.sx || 1, part.sy || 1, part.sz || 1);
      mesh.castShadow = true;
      g.add(mesh);
    }
    var s = clamp(num(rec.s, 1), 0.1, 10);
    g.scale.set(s, s, s);
    var lim = config.world / 2 - 1;
    var x = clamp(num(rec.x, 0), -lim, lim);
    var z = clamp(num(rec.z, 0), -lim, lim);
    g.position.set(x, heightAt(x, z), z);
    ensureNatureGroup().add(g);
    var coll = spec.collR > 0 ? colliderAdd(x, z, spec.collR * s) : null;
    // Posto DURANTE a partida: sai no recomeçar leve, como o "Pôr o modelo".
    if (rec.live) liveModels.push({ rec: rec, holder: g, root: null, anim: null, coll: coll });
  }

  // ---- Modelos .glb e céu .hdr do projeto (carregador compartilhado) ----
  // Leitura (parse de ArrayBuffer — a rede é morta), fila, orçamento, ossos e HDR moram
  // em three3dModelsRuntime.ts; aqui fica só o que é do MUNDO (céu, espalhar, pôr).

  /*__SZ_THREE_MODELS_RUNTIME__*/

  var models = createSzModels({
    THREE: THREE,
    warn: warn,
    warnOnce: warnOnce,
    assets: MODELS3D,
    isDisposed: function () { return disposed; },
    // O start() ESPERA modelos e céus: o passeio só começa com tudo remendado.
    trackPending: function (promise) { pending.push(promise); },
    waitForHdr: true,
    getRenderer: function () { return renderer; },
    getScene: function () { return scene; },
    getCamera: function () { return camera; }
  });

  function disposeTexture(texture, warningKey) {
    if (!texture || !texture.dispose) return;
    try { texture.dispose(); }
    catch (e) { warnOnce(warningKey, 'não consegui liberar uma textura antiga', e); }
  }

  function clearEnvironmentTexture() {
    var old = _environmentTexture;
    _environmentTexture = null;
    if (_hdrLight) {
      _hdrLight = null;
      try {
        if (ambientLight) ambientLight.color.set('#ffffff');
        if (sunLight) sunLight.color.set('#ffffff');
      } catch (e) {}
    }
    if (scene) {
      if (scene.background === old) scene.background = null;
      if (scene.environment === old) scene.environment = null;
    }
    disposeTexture(old, 'dispose-hdr');
  }

  function clearPendingEnvironmentTexture() {
    var old = _pendingEnvironmentTexture;
    _pendingEnvironmentTexture = null;
    disposeTexture(old, 'dispose-pending-hdr');
  }

  function useEnvironmentTexture(texture) {
    if (!texture) return;
    clearEnvironmentTexture();
    if (!scene) {
      clearPendingEnvironmentTexture();
      _pendingEnvironmentTexture = texture;
      return;
    }
    if (skyTex) {
      disposeTexture(skyTex, 'dispose-gradient-sky');
      skyTex = null;
    }
    scene.background = texture;
    scene.environment = texture;
    _environmentTexture = texture;
    _hdrLight = models.hdrAmbient(texture);
    applyHdrLights();
  }

  function setSkyPhoto(name) {
    var key = text(name, '');
    var entry = MODELS3D[key];
    if (!entry || entry.kind !== 'environment3d') {
      warn('o céu "' + key + '" não está no projeto — envie um arquivo .hdr');
      return;
    }
    var request = ++_skyPhotoRequest;
    models.loadHdr(key, function (texture) {
      if (!texture) return;
      if (disposed || request !== _skyPhotoRequest) {
        disposeTexture(texture, 'dispose-stale-hdr');
        return;
      }
      useEnvironmentTexture(texture);
    });
  }

  // Libera uma árvore procedural ou um asset que terminou de carregar tarde.
  function disposeObjectTree(root, disposeTextures) {
    if (!root || !root.traverse) return;
    var geometries = new Set();
    var materials = new Set();
    var textures = new Set();
    try {
      root.traverse(function (o) {
        if (o.isInstancedMesh && o.dispose) o.dispose();
        if (o.geometry) geometries.add(o.geometry);
        if (!o.material) return;
        var list = o.material.length ? o.material : [o.material];
        for (var mi = 0; mi < list.length; mi++) {
          var material = list[mi];
          if (!material) continue;
          materials.add(material);
          if (!disposeTextures) continue;
          for (var key in material) {
            var value = material[key];
            if (value && value.isTexture) textures.add(value);
          }
        }
      });
      textures.forEach(function (texture) { if (texture.dispose) texture.dispose(); });
      geometries.forEach(function (geometry) { if (geometry.dispose) geometry.dispose(); });
      materials.forEach(function (material) { if (material.dispose) material.dispose(); });
    } catch (e) {
      warnOnce('dispose-object-tree', 'não consegui liberar uma árvore 3D por completo', e);
    }
  }

  // Carrega um .glb do projeto pelo carregador compartilhado (cacheado; carga em voo
  // enfileira o callback; NUNCA rejeita: modelo quebrado avisa e segue).
  function loadModel(name, onReady) {
    if (disposed) return null;
    var k = text(name, '');
    if (!k) {
      warn('escreva o NOME do modelo (o nome dele em "Modelos 3D", no menu de três pontinhos)');
      return null;
    }
    return models.load(k, onReady);
  }

  function modelMeshList(root) {
    var list = [];
    try {
      if (root.updateWorldMatrix) root.updateWorldMatrix(true, true);
      root.traverse(function (o) {
        if (o.isMesh && o.geometry) list.push(o);
      });
    } catch (e) {}
    return list;
  }

  // Raio de colisão do modelo no plano XZ (metade da diagonal da caixa medida no parse).
  // A caixa de CONTATO: as peças szSemContato (a bandeira, a antena) não barram ninguém.
  function modelRadius(hit) {
    var b = hit && hit.bounds;
    if (!b) return 0;
    b = b.contact || b;
    return Math.sqrt(b.size.x * b.size.x + b.size.z * b.size.z) * 0.35;
  }

  function buildScatterModel(rec) {
    if (!rec.model || !rec.model.scene || !scene) return;
    var meshes = modelMeshList(rec.model.scene);
    if (!meshes.length) {
      warn('o modelo "' + rec.name + '" não tem malhas — nada para espalhar');
      return;
    }
    // Malhas/triângulos acima do teto por modelo já foram recusados na carga.
    var triangles = rec.model.metrics ? rec.model.metrics.triangles : 0;
    var requested = Math.floor(clamp(num(rec.n, 0), 1, 500));
    var triangleRoom = triangles > 0 ? Math.max(1, Math.floor(MODEL_SCATTER_TRIANGLE_BUDGET / triangles)) : requested;
    var want = takeScatterRoom(Math.min(requested, triangleRoom), meshes.length);
    if (requested > triangleRoom) {
      warnOnce('model-triangle-budget-' + rec.name, 'o modelo "' + rec.name + '" é detalhado — espalhei só ' + triangleRoom + ' cópias para manter o desempenho');
    }
    if (want <= 0) return;
    var s = clamp(num(rec.s, 1), 0.05, 20);
    var placements = samplePlacements(rec, want, s * 0.9, s * 1.15);
    if (!placements.length) return;
    scatterCount += placements.length * meshes.length;
    ensureDummies();
    var group = ensureNatureGroup();
    // Instanciado e PARADO: um modelo com ossos/animação aparece na pose de descanso.
    if ((rec.model.clips && rec.model.clips.length) || rec.model.skinned) {
      warnOnce('scatter-anim-' + rec.name, 'Espalhar deixa o modelo "' + rec.name + '" parado; para mexer, use Pôr');
    }
    var chunks = scatterChunks(placements);
    for (var m = 0; m < meshes.length; m++) {
      var src = meshes[m];
      for (var ci = 0; ci < chunks.length; ci++) {
        var chunk = chunks[ci];
        var inst = new THREE.InstancedMesh(src.geometry, src.material, chunk.length);
        for (var i = 0; i < chunk.length; i++) {
          var pl = chunk[i];
          _dummy.position.set(pl.x, heightAt(pl.x, pl.z), pl.z);
          _dummy.rotation.set(0, pl.yaw, 0);
          _dummy.scale.set(pl.s, pl.s, pl.s);
          _dummy.updateMatrix();
          _mat4.multiplyMatrices(_dummy.matrix, src.matrixWorld);
          inst.setMatrixAt(i, _mat4);
        }
        finishScatterChunk(inst, group);
      }
    }
    var r = modelRadius(rec.model);
    if (r > 0.35) {
      for (var c = 0; c < placements.length; c++) {
        colliderAdd(placements[c].x, placements[c].z, r * placements[c].s);
      }
    }
  }

  function buildPlaceModel(rec) {
    if (!rec.model || !rec.model.scene || !scene) return;
    if (placedCount >= MAX_PLACED) {
      warnOnce('placed-max', 'muitos "Pôr" — o teto é ' + MAX_PLACED);
      return;
    }
    var root;
    // Clone com ossos PRÓPRIOS (SkeletonUtils): um modelo do Molda com ossos não fica
    // preso ao esqueleto do original.
    try { root = models.instantiate(rec.model, { shadows: 'cast' }); } catch (e) {
      warnOnce('place-model-clone-' + rec.name, 'não consegui pôr o modelo "' + rec.name + '"', e);
      return;
    }
    if (!root) return;
    placedCount++;
    placedModelRoots.push(root);
    // Tamanho = o LADO MAIOR, em metros; o pé fica no chão do ponto (heightAt).
    var holder = new THREE.Group();
    holder.add(root);
    var fitted = models.fit(root, rec.model, { mode: 'longest', anchor: 'floor', size: clamp(num(rec.s, 3), 0.05, 200) });
    var lim = config.world / 2 - 1;
    var x = clamp(num(rec.x, 0), -lim, lim);
    var z = clamp(num(rec.z, 0), -lim, lim);
    holder.position.set(x, heightAt(x, z), z);
    holder.rotation.y = num(rec.deg, 0) * Math.PI / 180;
    ensureNatureGroup().add(holder);
    var r = Math.max(fitted.contact.hw, fitted.contact.hd) * 0.8;
    var placed = { rec: rec, holder: holder, root: root, anim: null, coll: r > 0.35 ? colliderAdd(x, z, r) : null };
    // Posto DURANTE a partida: o recomeçar leve o tira (com ossos e animador).
    if (rec.live) liveModels.push(placed);
    var clip = text(rec.clip, '');
    if (!clip) return;
    if (animatedModels.length >= ANIMATED_MAX) {
      warnOnce('animated-max', 'muitos modelos se mexendo (teto ' + ANIMATED_MAX + '); este fica parado');
      return;
    }
    var anim = models.animator(root, rec.model, { owner: 'o modelo "' + rec.name + '"' });
    if (!anim) {
      warnOnce('place-no-clips-' + rec.name, 'o modelo "' + rec.name + '" não tem animações; ele fica parado');
      return;
    }
    if (!anim.play(clip)) { anim.dispose(); return; }
    placed.anim = anim;
    animatedModels.push(placed);
  }
  function dropLiveModels() {
    for (var i = 0; i < liveModels.length; i++) {
      var m = liveModels[i];
      if (m.holder.parent) m.holder.parent.remove(m.holder);
      // O colisor sai junto (senão fica uma parede invisível onde o modelo estava).
      if (m.coll) colliderCells(m.coll, true);
      // Espécie posta: geometria e material são compartilhados, só o grupo sai.
      if (m.root) models.disposeClone(m.root, m.anim, new Set());
      var a = animatedModels.indexOf(m);
      if (a >= 0) animatedModels.splice(a, 1);
      var p = placedModelRoots.indexOf(m.root);
      if (p >= 0) placedModelRoots.splice(p, 1);
      var n = natureRecipes.indexOf(m.rec);
      if (n >= 0) natureRecipes.splice(n, 1);
      placedCount = Math.max(0, placedCount - 1);
    }
    liveModels.length = 0;
  }

  function buildRecipe(rec) {
    if (rec.built) return;
    if (rec.kind === 'species') {
      rec.built = true;
      buildSpeciesRecipe(rec);
    } else if (rec.kind === 'placeSpecies') {
      rec.built = true;
      buildPlaceSpecies(rec);
    } else if (rec.kind === 'model' || rec.kind === 'placeModel') {
      // constrói quando o parse do .glb chegar
      if (!rec.model) return;
      rec.built = true;
      if (rec.kind === 'model') buildScatterModel(rec);
      else buildPlaceModel(rec);
    }
  }

  function buildNature() {
    for (var i = 0; i < natureRecipes.length; i++) buildRecipe(natureRecipes[i]);
  }

  function fireCrash() {
    if (_crashCd > 0) return;
    _crashCd = 0.4;
    for (var i = 0; i < crashHooks.length; i++) {
      try { crashHooks[i](); } catch (e) {
        warnOnce('hook-crash-' + i, 'erro no "Quando o carrinho bater forte"', e);
      }
    }
  }

  // ---- 🎬 Mini-composer compartilhado com o Jogo 3D Avançado ----
  // Bloom dual-filter (downsample Karis + upsample tent) + vinheta + ACES
  // (curva EXATA do three) + conversão sRGB no passe final. Com o composer
  // ligado a cena renderiza LINEAR (NoToneMapping) em HalfFloat; qualquer
  // falha cai no render direto para sempre (composerFailed).
  /*__SZ_THREE_POST_PROCESSING_RUNTIME__*/

  function renderFrame() {
    var wantFx = (config.bloom || config.vignette) && renderBudget.postFx();
    if (wantFx && !composerFailed) {
      if (!composer) initComposer();
      if (composer) {
        if (grassMat) grassMat.uniforms.uGamma.value = 1.0;
        renderWithComposer();
        return;
      }
    }
    // Caminho direto (efeitos desligados/indisponíveis/turbo): ACES do renderer.
    // A grama (ShaderMaterial cru, fora do tone mapping) compensa o sRGB no uGamma.
    if (grassMat) grassMat.uniforms.uGamma.value = 0.4545;
    if (THREE.ACESFilmicToneMapping != null) renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  // ---- 🌱 Grama ao vento (o show-piece do folio, na versão instanciada) ----
  // Um ÚNICO draw call: InstancedBufferGeometry de lâminas com offsets fixos
  // num quadrado de 2R×2R que SEGUE o carro por mod-wrap no vertex shader
  // (grama "infinita"), altura lida de uma DataTexture 8-bit da MESMA
  // heightAt(), vento por soma de senos, gradiente raiz→ponta e fade por
  // distância ESCALANDO a lâmina a zero (sem transparência).

  var GRASS_VSH = [
    'uniform float uTime;',
    'uniform float uWind;',
    'uniform vec2 uCenter;',
    'uniform float uRadius;',
    'uniform sampler2D uHeight;',
    'uniform float uHMin;',
    'uniform float uHRange;',
    'uniform float uWorld;',
    'attribute vec2 aOffset;',
    'attribute float aRand;',
    'varying float vY;',
    'varying float vRand;',
    'varying float vFade;',
    'void main() {',
    '  float span = uRadius * 2.0;',
    '  vec2 wp = uCenter + mod(aOffset - uCenter, vec2(span)) - vec2(uRadius);',
    '  vec2 dc = wp - uCenter;',
    '  float dist = length(dc);',
    '  float fade = 1.0 - smoothstep(uRadius * 0.72, uRadius * 0.98, dist);',
    '  float half2 = uWorld * 0.5 - 1.5;',
    '  if (abs(wp.x) > half2 || abs(wp.y) > half2) fade = 0.0;',
    '  vec2 huv = (wp + vec2(uWorld * 0.5)) / uWorld;',
    '  float gh = uHMin + texture2D(uHeight, huv).r * uHRange;',
    '  float ang = aRand * 6.2831853;',
    '  float ca = cos(ang);',
    '  float sa = sin(ang);',
    '  vec3 pos = position;',
    // Altura de CANELA (o look do folio): grama alta demais engolia o carrinho.
    '  float h = 0.42 + aRand * 0.35;',
    '  pos.y *= h;',
    '  pos = vec3(pos.x * ca, pos.y, pos.x * sa);',
    '  float sway = sin(uTime * 1.6 + wp.x * 0.35 + wp.y * 0.27 + aRand * 6.28) * (0.1 + uWind * 0.22);',
    '  float bend = (pos.y * pos.y) / max(h * h, 0.0001);',
    '  pos.x += sway * bend;',
    '  pos.z += sway * bend * 0.6;',
    '  pos *= fade;',
    '  vec3 world = vec3(wp.x, gh, wp.y) + pos;',
    '  vY = position.y;',
    '  vRand = aRand;',
    '  vFade = dist / max(uRadius, 0.001);',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);',
    '}'
  ].join(' ');

  var GRASS_FSH = [
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform vec3 uFog;',
    'uniform float uGamma;',
    'uniform float uNight;',
    'varying float vY;',
    'varying float vRand;',
    'varying float vFade;',
    'void main() {',
    '  vec3 col = mix(uColorA, uColorB, clamp(vY, 0.0, 1.0));',
    '  col *= 0.92 + vRand * 0.16;',
    '  col = mix(col, col * vec3(0.5, 0.55, 0.75), uNight);',
    '  col = mix(col, uFog, smoothstep(0.7, 1.0, vFade) * 0.6);',
    '  col = pow(col, vec3(uGamma));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join(' ');

  // Textura 8-bit da altura do chão (a MESMA heightAt) — 8 bits chegam: com
  // morros de 4 m o degrau é ~4 cm, invisível numa lâmina de 1 m. Reconstruída
  // quando o terreno muda (o bloco de morros).
  function buildGrassHeightTex() {
    var HG = 128;
    var data = new Uint8Array(HG * HG);
    var heights = new Float32Array(HG * HG);
    var hMin = Infinity;
    var hMax = -Infinity;
    for (var iz = 0; iz < HG; iz++) {
      for (var ix = 0; ix < HG; ix++) {
        var x = (ix / (HG - 1) - 0.5) * config.world;
        var z = (iz / (HG - 1) - 0.5) * config.world;
        var h = heightAt(x, z);
        heights[iz * HG + ix] = h;
        if (h < hMin) hMin = h;
        if (h > hMax) hMax = h;
      }
    }
    // Margem pequena evita cortar a interpolação linear nas extremidades.
    hMin -= 0.25;
    hMax += 0.25;
    var hRange = Math.max(0.5, hMax - hMin);
    for (var hi = 0; hi < heights.length; hi++) {
        var v = (heights[hi] - hMin) / hRange;
        if (v < 0) v = 0;
        if (v > 1) v = 1;
        data[hi] = Math.round(v * 255);
    }
    tryDispose(heightTex);
    heightTex = new THREE.DataTexture(data, HG, HG, THREE.RedFormat);
    if (THREE.LinearFilter) {
      heightTex.minFilter = THREE.LinearFilter;
      heightTex.magFilter = THREE.LinearFilter;
    }
    heightTex.needsUpdate = true;
    if (grassMat) {
      grassMat.uniforms.uHeight.value = heightTex;
      grassMat.uniforms.uHMin.value = hMin;
      grassMat.uniforms.uHRange.value = hRange;
    }
  }

  var GRASS_COUNTS = { pouca: 8000, media: 16000, muita: 24000 };

  function buildGrass() {
    if (importedScene) return;
    if (!scene || !grassCfg) return;
    if (grassMesh) {
      try {
        scene.remove(grassMesh);
        if (grassMesh.geometry && grassMesh.geometry.dispose) grassMesh.geometry.dispose();
      } catch (e) {}
      grassMesh = null;
    }
    if (!THREE.InstancedBufferGeometry || !THREE.InstancedBufferAttribute || !THREE.ShaderMaterial) return;
    var st = styleOf();
    var n = Math.round((GRASS_COUNTS[grassCfg.amount] || GRASS_COUNTS.media) * (st.grassK != null ? st.grassK : 1));
    var radius = 55;
    if (renderBudget.isLight()) {
      n = Math.round(n / 3);
      radius = 35;
    }
    if (n <= 0) return;
    var base = new THREE.PlaneGeometry(0.14, 1, 1, 2);
    base.translate(0, 0.5, 0);
    var geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.attributes.position);
    geo.setAttribute('uv', base.attributes.uv);
    var rng = mulberry(777);
    var span = radius * 2;
    var offsets = new Float32Array(n * 2);
    var rands = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      offsets[i * 2] = rng() * span;
      offsets[i * 2 + 1] = rng() * span;
      rands[i] = rng();
    }
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 2));
    geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rands, 1));
    geo.instanceCount = n;
    if (!grassMat) {
      var ca = new THREE.Color(st.grass[0]);
      var cb = new THREE.Color(st.grass[1]);
      var cf = new THREE.Color(st.fog);
      grassMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uWind: { value: wind },
          uCenter: { value: new THREE.Vector2(0, 0) },
          uRadius: { value: radius },
          uHeight: { value: null },
          uHMin: { value: 0 },
          uHRange: { value: 1 },
          uWorld: { value: config.world },
          uColorA: { value: new THREE.Vector3(ca.r, ca.g, ca.b) },
          uColorB: { value: new THREE.Vector3(cb.r, cb.g, cb.b) },
          uFog: { value: new THREE.Vector3(cf.r, cf.g, cf.b) },
          uGamma: { value: 1.0 },
          uNight: { value: 0 }
        },
        vertexShader: GRASS_VSH,
        fragmentShader: GRASS_FSH,
        side: THREE.DoubleSide != null ? THREE.DoubleSide : 2
      });
    } else {
      grassMat.uniforms.uRadius.value = radius;
      grassMat.uniforms.uWorld.value = config.world;
    }
    buildGrassHeightTex();
    grassMesh = new THREE.Mesh(geo, grassMat);
    // As lâminas dão a volta ao redor do carro no shader — a esfera de recorte
    // da geometria mentiria. Nunca recortar.
    grassMesh.frustumCulled = false;
    scene.add(grassMesh);
  }

  // ---- 🌦️ Céu & clima (ciclo dia/noite por keyframes + partículas) ----

  // Keyframes da atmosfera por HORA (0..24, circular): cada um tinge o céu do
  // ESTILO (mix) e manda no sol/ambiente/névoa/estrelas. Interpolação por
  // segmento — a mesma ideia dos presets de DayCycles do folio.
  var DAY_KEYS = [
    { t: 0,  top: '#0b1230', bot: '#1a2342', mix: 0.92, sun: '#8fa8ff', sunI: 0.12, amb: 0.22, stars: 1 },
    { t: 6,  top: '#f4b46a', bot: '#ffe4b8', mix: 0.55, sun: '#ffd9a8', sunI: 0.75, amb: 0.5,  stars: 0 },
    { t: 12, top: '',        bot: '',        mix: 0,    sun: '#ffffff', sunI: 1.05, amb: 0.6,  stars: 0 },
    { t: 18, top: '#f4844d', bot: '#ffd2a0', mix: 0.6,  sun: '#ffb066', sunI: 0.6,  amb: 0.45, stars: 0 },
    { t: 24, top: '#0b1230', bot: '#1a2342', mix: 0.92, sun: '#8fa8ff', sunI: 0.12, amb: 0.22, stars: 1 }
  ];

  var _colScratchA = null;
  var _colScratchB = null;
  var _colScratchC = null;
  function ensureColScratch() {
    if (!_colScratchA) {
      _colScratchA = new THREE.Color();
      _colScratchB = new THREE.Color();
      _colScratchC = new THREE.Color();
    }
  }

  // Interpola os keyframes na hora t e devolve o preset misturado (objeto reusado).
  var _atmo = { top: '', bot: '', sunI: 1, amb: 0.6, stars: 0, sun: '#ffffff', fog: '' };
  function atmosphereAt(t) {
    var st = styleOf();
    var a = DAY_KEYS[0];
    var b = DAY_KEYS[DAY_KEYS.length - 1];
    for (var i = 0; i < DAY_KEYS.length - 1; i++) {
      if (t >= DAY_KEYS[i].t && t <= DAY_KEYS[i + 1].t) {
        a = DAY_KEYS[i];
        b = DAY_KEYS[i + 1];
        break;
      }
    }
    var k = (t - a.t) / Math.max(0.001, b.t - a.t);
    ensureColScratch();
    // Céu: cor do ESTILO puxada para o tint do keyframe (mix interpola junto).
    var mixA = a.mix;
    var mixB = b.mix;
    var mix = mixA + (mixB - mixA) * k;
    _colScratchA.set(st.skyTop);
    _colScratchB.set(a.top || st.skyTop);
    _colScratchC.set(b.top || st.skyTop);
    _colScratchB.lerp(_colScratchC, k);
    _colScratchA.lerp(_colScratchB, mix);
    _atmo.top = '#' + _colScratchA.getHexString();
    _colScratchA.set(st.skyBot);
    _colScratchB.set(a.bot || st.skyBot);
    _colScratchC.set(b.bot || st.skyBot);
    _colScratchB.lerp(_colScratchC, k);
    _colScratchA.lerp(_colScratchB, mix);
    _atmo.bot = '#' + _colScratchA.getHexString();
    // Névoa acompanha o horizonte (o mundo escurece junto).
    _colScratchA.set(st.fog);
    _colScratchB.set(a.top || st.fog);
    _colScratchC.set(b.top || st.fog);
    _colScratchB.lerp(_colScratchC, k);
    _colScratchA.lerp(_colScratchB, mix * 0.8);
    _atmo.fog = '#' + _colScratchA.getHexString();
    _colScratchB.set(a.sun);
    _colScratchC.set(b.sun);
    _colScratchB.lerp(_colScratchC, k);
    _atmo.sun = '#' + _colScratchB.getHexString();
    _atmo.sunI = a.sunI + (b.sunI - a.sunI) * k;
    _atmo.amb = a.amb + (b.amb - a.amb) * k;
    _atmo.stars = a.stars + (b.stars - a.stars) * k;
    return _atmo;
  }

  // Redesenha o degradê do céu NA MESMA textura (barato: canvas 2×256).
  function drawSky(top, bot) {
    if (!scene) return;
    if (_environmentTexture || _pendingEnvironmentTexture) return;
    try {
      if (!_skyCanvas) {
        _skyCanvas = document.createElement('canvas');
        _skyCanvas.width = 2;
        _skyCanvas.height = 256;
      }
      var g = _skyCanvas.getContext('2d');
      if (!g) return;
      var grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bot);
      g.fillStyle = grad;
      g.fillRect(0, 0, 2, 256);
      if (skyTex && skyTex.image === _skyCanvas) {
        skyTex.needsUpdate = true;
      } else {
        tryDispose(skyTex);
        skyTex = new THREE.CanvasTexture(_skyCanvas);
        scene.background = skyTex;
      }
    } catch (e) {}
  }

  function ensureStars() {
    if (starsMesh || !scene) return;
    try {
      var N = 350;
      var rng = mulberry(99);
      var posArr = new Float32Array(N * 3);
      var R = Math.max(300, config.world * 2);
      for (var i = 0; i < N; i++) {
        var az = rng() * Math.PI * 2;
        var el = 0.12 + rng() * 1.35;
        posArr[i * 3] = Math.cos(az) * Math.cos(el) * R;
        posArr[i * 3 + 1] = Math.sin(el) * R;
        posArr[i * 3 + 2] = Math.sin(az) * Math.cos(el) * R;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      starsMat = new THREE.PointsMaterial({
        color: '#ffffff',
        size: 2.2,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      starsMesh = new THREE.Points(geo, starsMat);
      starsMesh.frustumCulled = false;
      scene.add(starsMesh);
    } catch (e) {}
  }

  // Aplica a atmosfera da hora atual (céu/sol/ambiente/névoa/estrelas).
  function applyAtmosphere() {
    if (importedScene) return;
    if (!worldReady) return;
    var a = atmosphereAt(timeOfDay);
    // O degradê só redesenha quando a hora andou o bastante (barato mesmo assim).
    if (Math.abs(timeOfDay - _skyDrawnAt) > 0.05) {
      _skyDrawnAt = timeOfDay;
      drawSky(a.top, a.bot);
      if (scene.fog && scene.fog.color) { try { scene.fog.color.set(a.fog); } catch (e) {} }
      if (sunLight) {
        sunLight.intensity = a.sunI;
        // Com céu 360°, a cor do sol vem do céu (applyHdrLights).
        if (!_hdrLight) { try { sunLight.color.set(a.sun); } catch (e) {} }
      }
      if (ambientLight) ambientLight.intensity = a.amb;
    }
    if (a.stars > 0.01) {
      ensureStars();
      if (starsMat) starsMat.opacity = a.stars;
      if (starsMesh) {
        var sp = playerXZ();
        starsMesh.position.set(sp.x, 0, sp.z);
      }
    } else if (starsMat) {
      starsMat.opacity = 0;
    }
    // Fator noturno compartilhado (faróis acendem, a lua aparece).
    nightAmount = a.stars;
    // Ganchos dia/noite (dia = 6h..18h), disparo só na TRANSIÇÃO.
    var phase = timeOfDay >= 6 && timeOfDay < 18 ? 'dia' : 'noite';
    if (_lastDayPhase && phase !== _lastDayPhase) {
      var hooks = dayNightHooks[phase] || [];
      for (var i = 0; i < hooks.length; i++) {
        try { hooks[i](); } catch (e) {
          warnOnce('hook-day-' + phase + '-' + i, 'erro no "Quando virar ' + phase + '"', e);
        }
      }
    }
    _lastDayPhase = phase;
  }

  function stepDayNight(dt) {
    if (!dayCfg.on) return;
    var daySecs = Math.max(10, dayCfg.minutes * 60);
    timeOfDay = (timeOfDay + (dt / daySecs) * 24) % 24;
    applyAtmosphere();
  }

  // ---- Clima (chuva/neve/folhas: UM Points num cilindro ao redor do carro) ----

  function ensureSpriteTex() {
    if (spriteTex) return spriteTex;
    try {
      var cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      var g = cv.getContext('2d');
      if (!g) return null;
      var grad = g.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      spriteTex = new THREE.CanvasTexture(cv);
    } catch (e) {
      spriteTex = null;
    }
    return spriteTex;
  }

  var WEATHER_KINDS = {
    chuva:  { color: '#9fb4cc', size: 1.1, vy: -24, drift: 2, n: 900 },
    neve:   { color: '#ffffff', size: 1.6, vy: -2.4, drift: 1.6, n: 700 },
    folhas: { color: '#d9822b', size: 1.8, vy: -1.4, drift: 3.2, n: 350 },
    // R12: chuva PESADA + raios/trovões (o stepStorm cuida do espetáculo).
    tempestade: { color: '#8aa3c4', size: 1.1, vy: -34, drift: 3.4, n: 1200 }
  };
  // raio do cilindro que segue o carro
  var WEATHER_R = 42;
  // altura de reciclagem
  var WEATHER_H = 26;

  function disposeWeather() {
    if (!weatherPts) return;
    try {
      if (scene) scene.remove(weatherPts.mesh);
      if (weatherPts.geo && weatherPts.geo.dispose) weatherPts.geo.dispose();
      if (weatherPts.mat && weatherPts.mat.dispose) weatherPts.mat.dispose();
    } catch (e) {}
    weatherPts = null;
  }

  function buildWeather() {
    disposeWeather();
    if (!scene || weatherKind === 'limpo') return;
    var spec = WEATHER_KINDS[weatherKind];
    if (!spec) return;
    var n = renderBudget.isLight() ? Math.round(spec.n / 3) : spec.n;
    var rng = mulberry(555);
    var posArr = new Float32Array(n * 3);
    // fase de deriva + velocidade própria
    var vel = new Float32Array(n * 2);
    var _wc = playerXZ();
    var cx = _wc.x;
    var cz = _wc.z;
    for (var i = 0; i < n; i++) {
      posArr[i * 3] = cx + (rng() * 2 - 1) * WEATHER_R;
      posArr[i * 3 + 1] = rng() * WEATHER_H;
      posArr[i * 3 + 2] = cz + (rng() * 2 - 1) * WEATHER_R;
      // fase
      vel[i * 2] = rng() * Math.PI * 2;
      // multiplicador de queda
      vel[i * 2 + 1] = 0.6 + rng() * 0.8;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    var mat = new THREE.PointsMaterial({
      color: spec.color,
      size: spec.size,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    var tex = ensureSpriteTex();
    if (tex) mat.map = tex;
    var mesh = new THREE.Points(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    weatherPts = { mesh: mesh, mat: mat, geo: geo, pos: posArr, vel: vel, n: n, spec: spec, rng: rng };
  }

  function stepWeather(dt) {
    if (!weatherPts) return;
    var p = weatherPts;
    var _wc = playerXZ();
    var cx = _wc.x;
    var cz = _wc.z;
    var t = playTime;
    for (var i = 0; i < p.n; i++) {
      var ix = i * 3;
      p.pos[ix + 1] += p.spec.vy * p.vel[i * 2 + 1] * dt;
      var phase = p.vel[i * 2];
      p.pos[ix] += Math.sin(t * 1.3 + phase) * p.spec.drift * wind * dt;
      p.pos[ix + 2] += Math.cos(t * 1.1 + phase) * p.spec.drift * wind * 0.7 * dt;
      // Recicla: caiu no chão OU saiu do cilindro → volta pelo topo, perto do carro.
      var gy = 0;
      if (p.pos[ix + 1] < (gy = heightAt(p.pos[ix], p.pos[ix + 2]))) {
        p.pos[ix] = cx + (p.rng() * 2 - 1) * WEATHER_R;
        p.pos[ix + 1] = gy + WEATHER_H * (0.7 + p.rng() * 0.3);
        p.pos[ix + 2] = cz + (p.rng() * 2 - 1) * WEATHER_R;
      } else {
        if (p.pos[ix] < cx - WEATHER_R) p.pos[ix] += WEATHER_R * 2;
        else if (p.pos[ix] > cx + WEATHER_R) p.pos[ix] -= WEATHER_R * 2;
        if (p.pos[ix + 2] < cz - WEATHER_R) p.pos[ix + 2] += WEATHER_R * 2;
        else if (p.pos[ix + 2] > cz + WEATHER_R) p.pos[ix + 2] -= WEATHER_R * 2;
      }
    }
    if (p.geo.attributes.position) p.geo.attributes.position.needsUpdate = true;
  }

  // O orçamento trocou de nível (sonda de FPS ou bloco "Qualidade"); a resolução ele já refez.
  // Modo turbo (leve): menos grama/clima, sombra menor e sem composer.
  function onQualityTier(tier) {
    if (tier === 'leve') {
      warn('modo turbo ligado: este computador pediu um mundo mais leve (menos grama, sombra menor, sem efeitos de cinema)');
      if (composer) disposeComposer();
    }
    if (sunLight) {
      try { renderBudget.applyShadow(sunLight); } catch (e) { warnOnce('quality-shadow', 'não consegui reajustar a sombra', e); }
    }
    if (grassMesh) buildGrass();
    if (weatherPts) buildWeather();
  }

  // ---- 💧 Água (plano ondulado; o carro afunda/respinga/respawna) ----

  var WATER_VSH = [
    'uniform float uTime;',
    'varying vec2 vWorld;',
    'void main() {',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  float wave = sin(wp.x * 0.25 + uTime * 1.2) * 0.12 + cos(wp.z * 0.3 + uTime) * 0.1;',
    '  wp.y += wave;',
    '  vWorld = wp.xz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join(' ');

  var WATER_FSH = [
    'uniform vec3 uColor;',
    'uniform float uTime;',
    'uniform sampler2D uFoamTex;',
    'uniform float uHalf;',
    'uniform float uWaterY;',
    'uniform float uHasFoam;',
    'varying vec2 vWorld;',
    'void main() {',
    '  float spark = 0.5 + 0.5 * sin(vWorld.x * 0.8 + uTime * 2.0) * cos(vWorld.y * 0.7 - uTime * 1.5);',
    '  vec3 col = uColor + spark * 0.08;',
    '  if (uHasFoam > 0.5) {',
    '    float h = texture2D(uFoamTex, vWorld / (uHalf * 2.0) + 0.5).r * 40.0 - 10.0;',
    '    float depth = uWaterY - h;',
    '    float band = 0.55 + 0.14 * sin(vWorld.x * 1.7 + uTime * 1.8) + 0.1 * cos(vWorld.y * 2.3 - uTime * 1.3);',
    '    float foam = (1.0 - smoothstep(0.03, band, depth)) * step(0.0, depth);',
    '    col = mix(col, vec3(0.96, 0.98, 1.0), foam * 0.75);',
    '  }',
    '  gl_FragColor = vec4(col, 0.82);',
    '}'
  ].join(' ');

  // Altura do chão em 64×64 (faixa -10..30 m) — a ESPUMA da costa lê daqui.
  function buildWaterFoamTex() {
    if (!waterMat) return;
    var N = 64;
    var data = new Uint8Array(N * N);
    var half = config.world / 2;
    for (var j = 0; j < N; j++) {
      for (var i = 0; i < N; i++) {
        var wx = (i / (N - 1)) * config.world - half;
        var wz = (j / (N - 1)) * config.world - half;
        var h = heightAt(wx, wz);
        data[j * N + i] = Math.round(clamp((h + 10) / 40, 0, 1) * 255);
      }
    }
    if (waterFoamTex) { try { waterFoamTex.dispose(); } catch (e) {} }
    waterFoamTex = new THREE.DataTexture(data, N, N, THREE.RedFormat ? THREE.RedFormat : undefined);
    waterFoamTex.needsUpdate = true;
    waterMat.uniforms.uFoamTex.value = waterFoamTex;
    waterMat.uniforms.uHalf.value = half;
    waterMat.uniforms.uWaterY.value = waterCfg ? waterCfg.y : 0;
    waterMat.uniforms.uHasFoam.value = 1;
  }

  function buildWater() {
    if (importedScene) return;
    if (!scene || !waterCfg) return;
    if (waterMesh) {
      try {
        scene.remove(waterMesh);
        if (waterMesh.geometry && waterMesh.geometry.dispose) waterMesh.geometry.dispose();
      } catch (e) {}
      waterMesh = null;
    }
    if (!THREE.ShaderMaterial) return;
    var geo = new THREE.PlaneGeometry(config.world * 1.4, config.world * 1.4, 40, 40);
    geo.rotateX(-Math.PI / 2);
    if (!waterMat) {
      var c = new THREE.Color(waterCfg.color);
      waterMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Vector3(c.r, c.g, c.b) },
          uFoamTex: { value: null },
          uHalf: { value: config.world / 2 },
          uWaterY: { value: waterCfg.y },
          uHasFoam: { value: 0 }
        },
        vertexShader: WATER_VSH,
        fragmentShader: WATER_FSH,
        transparent: true
      });
    }
    waterMesh = new THREE.Mesh(geo, waterMat);
    waterMesh.position.y = waterCfg.y;
    waterMesh.frustumCulled = false;
    scene.add(waterMesh);
    // Espuma da costa: a água lê a altura do chão e pinta a faixa rasa de branco.
    try { buildWaterFoamTex(); } catch (e) { waterMat.uniforms.uHasFoam.value = 0; }
  }

  // ---- 🔊 Áudio (motor sintetizado + sons/música do projeto) ----

  function ensureAudioCtx() {
    if (_audioCtx) return _audioCtx;
    if (!audioUnlocked) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) _audioCtx = new AC();
    } catch (e) { _audioCtx = null; }
    return _audioCtx;
  }

  function resumeAudio() {
    audioUnlocked = true;
    try {
      if (_audioCtx && _audioCtx.state === 'suspended') _audioCtx.resume();
    } catch (e) {}
    if (engineOn && !engineOsc) startEngine();
    if (ambienceKind === 'mar' && !_ambNoise) startSeaNoise();
  }

  // Liga o oscilador do motor (grave, com lowpass) — o pitch segue a velocidade.
  function newCarState() {
    return {
      x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, airborne: false,
      steerVis: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, spin: 0
    };
  }

  function startEngine() {
    var ac = ensureAudioCtx();
    if (!ac || engineOsc) return;
    try {
      engineOsc = ac.createOscillator();
      engineGain = ac.createGain();
      engineFilter = ac.createBiquadFilter();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 500;
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ac.destination);
      engineOsc.start();
    } catch (e) { engineOsc = null; }
  }

  function updateEngine() {
    if (!engineOn || !engineOsc || !carState) return;
    var ac = _audioCtx;
    if (!ac) return;
    var top = carCfg ? num(carCfg.speed, 22) : 22;
    var frac = Math.min(1, Math.abs(carState.speed) / Math.max(1, top));
    try {
      engineOsc.frequency.setTargetAtTime(55 + frac * 130, ac.currentTime, 0.08);
      engineFilter.frequency.setTargetAtTime(400 + frac * 1800, ac.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.04 + frac * 0.06, ac.currentTime, 0.1);
    } catch (e) {}
  }

  function ensureSound(name) {
    var key = text(name, '');
    if (sounds[key]) return sounds[key];
    var url = SOUNDS[key];
    if (!url) return null;
    try {
      var a = new Audio(url);
      a.preload = 'auto';
      sounds[key] = a;
      return a;
    } catch (e) { return null; }
  }

  // ---- 🖥️ HUD + 💬 balão de fala (DOM sobre o canvas) ----

  // Os cantos da tela moram no fragmento COMPARTILHADO das regras de jogo 3D
  // (game3dRules/runtime.ts): uma pilha por canto, onde o texto da criança (ordem 10) é
  // sempre o primeiro e os painéis automáticos (moedas, missão, conquista, corrida,
  // minimapa) entram DEPOIS dele. Antes cada painel era absoluto e cobria o texto.
  /*__SZ_GAME_RULES_3D_RUNTIME__*/
  var rules = createSzGameRules({
    canvas: function () { ensureShell(); return canvasEl; },
    // Abaixo dos cartazes/mapa grande/pódio do mundo (8 a 11), acima do jogo.
    layerZ: 7,
    // Fim de jogo e tela de início: o jogador e os laços param; a cena continua desenhada.
    pause: function () {
      _paused = true;
      if (carState) carState.speed = 0;
      if (boatState) boatState.speed = 0;
    },
    resume: function () { _paused = false; },
    // Na pausa de quem hospeda, o "Jogar de novo" espera a retomada (sem perder o pedido).
    restart: function () { if (_hostPaused) _hostRestartQueued = true; else restartLight(); },
    warn: function (key, msg) { warnOnce('regras-' + key, msg); }
  });
  // A vida é SEMPRE do jogador (a pé, de carro ou de barco): um objeto só guarda a vida, e o
  // "piscar" de quem se machucou acende/apaga o jogador ATIVO.
  var lifeToken = {};
  try {
    Object.defineProperty(lifeToken, 'visible', {
      get: function () { var g = activePlayerGroup(); return g ? g.visible !== false : true; },
      set: function (v) { var g = activePlayerGroup(); if (g) g.visible = !!v && !_hostPlayer; }
    });
  } catch (e) {}
  function activePlayerGroup() {
    if (personCfg && !driving) return personGroup;
    if (driving && activeVehicle === 'boat') return boatGroup;
    return carGroup;
  }
  // Regras pedidas no "Ao iniciar" ficam gravadas para o recomeçar leve refazer.
  function replayable(name, fn) {
    return guard(name, function () {
      if (!started) _rulesReplay.push({ fn: fn, args: Array.prototype.slice.call(arguments) });
      return fn.apply(null, arguments);
    });
  }
  function lifeValue(a, b) { return b === undefined ? a : b; }

  // ---- Recomeçar LEVE: o mundo fica, a partida volta ----
  // O jogador volta ao começo; moedas e coletáveis voltam; pontos, vida, contagem e o estado
  // das regras zeram (o "Ao iniciar" das regras é refeito). Terreno, cidade e natureza NÃO são
  // reconstruídos, e a mochila NÃO zera (ela é guardada entre partidas de propósito).
  function restoreBody(dst, src) {
    if (!dst || !src) return;
    dst.x = src.x; dst.y = src.y; dst.z = src.z; dst.yaw = src.yaw;
    dst.speed = 0; dst.vy = 0; dst.airborne = false;
    if ('pitch' in dst) { dst.pitch = 0; dst.pitchV = 0; dst.roll = 0; dst.rollV = 0; }
  }
  function snapBody(src) { return src ? { x: src.x, y: src.y, z: src.z, yaw: src.yaw } : null; }
  function takeSpawnSnap() {
    spawnSnap = {
      car: snapBody(carState), person: snapBody(personState), boat: snapBody(boatState),
      driving: driving, vehicle: activeVehicle
    };
  }
  function restartLight() {
    // Um "Jogar de novo" a caminho (o recomeço das regras é adiado) não refaz um mundo descartado.
    if (disposed) return;
    rules.reset(true);
    if (spawnSnap) {
      restoreBody(carState, spawnSnap.car);
      restoreBody(personState, spawnSnap.person);
      restoreBody(boatState, spawnSnap.boat);
      driving = spawnSnap.driving;
      activeVehicle = spawnSnap.vehicle;
      if (personGroup) personGroup.visible = !driving;
    }
    camSnap = true;
    timeScale = 1;
    // Moedas do começo voltam; as nascidas durante a partida saem (a lista é compactada no lugar e
    // todas as poses são reescritas, porque os índices da malha mudam).
    if (coinStates) {
      var keep = 0;
      for (var c = 0; c < coinStates.length; c++) {
        var cs = coinStates[c];
        if (cs.live) continue;
        cs.taken = false;
        cs.shown = 0;
        coinStates[keep++] = cs;
      }
      coinStates.length = keep;
      if (coinsIM) coinsIM.count = keep;
    }
    coinsTaken = 0;
    if (coinHudEl) coinHudEl.textContent = '🪙 0';
    // Coletáveis do começo voltam; os que nasceram durante a partida saem.
    for (var k = collectibles.length - 1; k >= 0; k--) {
      var it = collectibles[k];
      if (it.live) { dropCollectible(k); continue; }
      it.taken = false;
      if (it.mesh) it.mesh.visible = true;
    }
    dropLiveModels();
    models.resetFlipbooks();
    // Corrida de volta à largada, missões por fazer (as nascidas no jogo saem), pinos em pé e as
    // caixas explosivas do começo no lugar (as nascidas durante o jogo saem).
    if (race) {
      race.state = 'idle';
      race.armed = false;
      race.time = 0;
      race.lap = 1;
      race.next = 0;
      pulseRings();
      rules.dropPanel('top-left', 'corrida');
    }
    for (var q = quests.length - 1; q >= 0; q--) {
      if (quests[q].live) quests.splice(q, 1);
      else quests[q].done = false;
    }
    if (questHudEl) refreshQuestHud();
    resetKnockables();
    for (var xi = explosives.length - 1; xi >= 0; xi--) {
      var ex = explosives[xi];
      ex.fuse = -1;
      if (!ex.live) continue;
      ex.done = true;
      if (ex.mesh.parent) ex.mesh.parent.remove(ex.mesh);
      disposeObjectTree(ex.mesh, true);
      explosives.splice(xi, 1);
    }
    for (var hi = 0; hi < explosiveHome.length; hi++) {
      var home = explosiveHome[hi];
      if (!home.done) continue;
      var again = addExplosive(home.x, home.z);
      if (again) { again.live = false; explosiveHome[hi] = again; }
    }
    closeNpcChoice();
    restartThings();
    _paused = false;
    var list = _rulesReplay.slice();
    for (var r = 0; r < list.length; r++) {
      try { list[r].fn.apply(null, list[r].args); } catch (e) { warnOnce('replay-' + r, 'erro ao recomeçar', e); }
    }
    hostKeepPlayerHidden();
    if (_hostScene) emitLifecycle('restart');
  }
  // Amigos, ícones, empurráveis, pontos e áreas: o que nasceu no jogo sai, o do Ao iniciar volta
  // para casa, e o do Ao iniciar tirado no jogo ("Tirar … do mundo") volta a existir.
  function restartThings() {
    for (var a = npcs.length - 1; a >= 0; a--) {
      var n = npcs[a];
      if (n.live) { removeNpcAt(a); continue; }
      n.x = n.home.x;
      n.z = n.home.z;
      n.going = false;
      n.emote = null;
      n.group.position.set(n.x, heightAtDrive(n.x, n.z, null), n.z);
    }
    if (npcBubble) npcBubble.el.style.display = 'none';
    for (var m = markers.length - 1; m >= 0; m--) if (markers[m].live) dropMarker(m);
    resetPushables();
    var back = _removedStart;
    _removedStart = [];
    for (var i = 0; i < back.length; i++) {
      var r = back[i];
      var made = null;
      if (r.k === 'npc') made = addNpc(r.a[0], r.a[1], r.a[2], r.a[3], r.a[4]);
      else if (r.k === 'point') addPoint(r.a[0], r.a[1], r.a[2]);
      else if (r.k === 'zone') zones.push(r.o);
      else if (r.k === 'marker') made = addMarker(r.a[0], r.a[1], r.a[2]);
      if (made) made.live = false;
    }
    // Ninguém começa "dentro" de uma área: entrar de novo dispara de novo, como no começo.
    for (var z = 0; z < zones.length; z++) zones[z].inside = false;
  }
  // Empurráveis: os nascidos no jogo saem (a malha de cada tipo é compactada) e os do começo
  // voltam para casa, parados e na pose em que nasceram.
  function resetPushables() {
    var keep = 0;
    for (var i = 0; i < pushables.length; i++) {
      var p = pushables[i];
      if (p.live) {
        if (p.mesh) {
          if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
          disposeObjectTree(p.mesh, false);
        }
        continue;
      }
      p.x = p.home.x;
      p.z = p.home.z;
      p.yaw = p.home.yaw;
      p.vx = p.vz = p.vy = 0;
      p.spin = 0;
      p.sink = 0;
      p.y = heightAt(p.x, p.z) + (p.im ? p.im.spec.sy : p.scale) / 2;
      pushables[keep++] = p;
    }
    pushables.length = keep;
    if (pushIM) for (var t in pushIM) pushIM[t].mesh.count = 0;
    for (var j = 0; j < pushables.length; j++) {
      var q = pushables[j];
      if (q.im) {
        q.idx = q.im.mesh.count++;
        writePushable(q);
      } else {
        q.mesh.position.set(q.x, q.y, q.z);
        q.mesh.rotation.set(0, q.yaw, 0);
      }
    }
  }
  // Os nomes antigos dos cantos (antes da lista única) continuam valendo.
  var HUD_OLD_CORNERS = {
    'topo-esquerda': 'top-left', 'topo-direita': 'top-right',
    'baixo-esquerda': 'bottom-left', 'baixo-direita': 'bottom-right'
  };
  var HUD_PANEL_ORDER = { moedas: 25, missao: 30, corrida: 35, conquista: 40, minimapa: 50 };
  function setHud(slot, value) {
    if (!ensureShell()) return;
    var key = text(slot, 'top-left');
    rules.hudText(HUD_OLD_CORNERS[key] || key, text(value, ''));
  }
  // Painel automático num canto (o mesmo para sempre: chamar de novo devolve o mesmo).
  function hudPanel(corner, key) {
    if (!ensureShell()) return null;
    return rules.panel(corner, key, HUD_PANEL_ORDER[key] || 60);
  }

  function showSay(msgTxt, secs) {
    if (!ensureShell()) return;
    if (!sayEl) {
      sayEl = document.createElement('div');
      sayEl.setAttribute('style', 'position:absolute;padding:6px 12px;border-radius:14px;background:rgba(255,255,255,.92);color:#123;font:600 15px var(--sz-game-ui-font);transform:translate(-50%,-100%);white-space:nowrap;pointer-events:none;z-index:7;box-shadow:0 4px 12px rgba(0,0,0,.3)');
      frameEl.appendChild(sayEl);
    }
    sayEl.textContent = text(msgTxt, '');
    sayEl.style.display = 'block';
    sayUntil = playTime + Math.max(0.5, num(secs, 2));
  }

  // DOM por quadro (balões, aviso do E, seta-guia, HUD da corrida): só escreve quando o
  // valor MUDA. Escrever o mesmo texto/estilo invalida o estilo da página a cada quadro.
  function domText(el, v) {
    if (el && el.textContent !== v) el.textContent = v;
  }
  function domStyle(el, k, v) {
    if (el && el.style[k] !== v) el.style[k] = v;
  }
  // Posição de tela em décimos de pixel: a mesma string quando nada andou.
  function cssPx(v) {
    return Math.round(v * 10) / 10 + 'px';
  }
  // A caixa do canvas, medida UMA vez por quadro (ler depois de escrever estilo força
  // layout); o gameLoop a esquece no começo de cada quadro.
  var _rectBox = null;
  function canvasRect() {
    return _rectBox || (_rectBox = canvasEl.getBoundingClientRect());
  }

  function stepSay() {
    if (!sayEl) return;
    if (playTime > sayUntil) {
      domStyle(sayEl, 'display', 'none');
      return;
    }
    if (!camera || !renderer || !_proj) return;
    // Projeta a cabeça do JOGADOR ATIVO (a pé/barco/carro) para a tela — sem
    // carrinho o balão ficava preso no canto (media só o carState ausente).
    var _sayP = playerXZ();
    _proj.set(_sayP.x, _sayP.y + 2.2, _sayP.z);
    _proj.project(camera);
    var rect = canvasRect();
    domStyle(sayEl, 'left', cssPx((_proj.x * 0.5 + 0.5) * rect.width));
    domStyle(sayEl, 'top', cssPx((-_proj.y * 0.5 + 0.5) * rect.height));
    domStyle(sayEl, 'display', _proj.z < 1 ? 'block' : 'none');
  }
  var _proj = null;

  // ---- 📍 Pontos interativos, áreas, totens e galeria ----

  function ensureDecorGroup() {
    if (!_decorGroup && scene) {
      _decorGroup = new THREE.Group();
      scene.add(_decorGroup);
    }
    return _decorGroup;
  }

  // CanvasTexture de um cartaz (título + linhas de texto), fundo claro.
  function makeSignTexture(title, body) {
    try {
      var cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 256;
      var g = cv.getContext('2d');
      if (!g) return null;
      g.fillStyle = '#fdf6e3';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#8a6d3b';
      g.fillRect(0, 0, 256, 10);
      g.fillRect(0, 246, 256, 10);
      g.fillStyle = '#3a2f1b';
      g.font = 'bold 26px ' + _szGameUIFont;
      g.textAlign = 'center';
      g.fillText(text(title, ''), 128, 48, 240);
      g.font = '18px ' + _szGameUIFont;
      var words = text(body, '').split(' ');
      var line = '';
      var y = 92;
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (g.measureText(test).width > 224 && line) {
          g.fillText(line, 128, y, 240);
          line = words[i];
          y += 26;
          if (y > 232) break;
        } else {
          line = test;
        }
      }
      if (line && y <= 232) g.fillText(line, 128, y, 240);
      return new THREE.CanvasTexture(cv);
    } catch (e) {
      return null;
    }
  }

  function buildTotemText(x, z, title, body) {
    if (!scene) return;
    var group = ensureDecorGroup();
    var gy = heightAt(x, z);
    // Poste.
    var post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 2.4, 6),
      toon('#6b4226')
    );
    post.position.set(x, gy + 1.2, z);
    post.castShadow = true;
    group.add(post);
    // Placa (dois lados com a mesma textura).
    var tex = makeSignTexture(title, body);
    var mat = tex ? new THREE.MeshBasicMaterial({ map: tex }) : toon('#fdf6e3');
    var sign = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.12), mat);
    sign.position.set(x, gy + 3.1, z);
    sign.castShadow = true;
    group.add(sign);
  }

  function buildTotemImage(x, z, imageName, w) {
    if (!scene) return;
    var group = ensureDecorGroup();
    var gy = heightAt(x, z);
    var width = clamp(num(w, 3), 0.5, 20);
    var height = width * 0.7;
    var post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, gy > -100 ? 2 : 2, 6),
      toon('#5a4632')
    );
    post.position.set(x, gy + 1, z);
    post.castShadow = true;
    group.add(post);
    var frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, height + 0.3, 0.16),
      toon('#3a2f1b')
    );
    frame.position.set(x, gy + 2 + height / 2, z);
    frame.castShadow = true;
    group.add(frame);
    var tex = imageTexture(imageName);
    var mat = tex
      ? new THREE.MeshBasicMaterial({ map: tex })
      : toon('#8892a0');
    var pic = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    pic.position.set(x, gy + 2 + height / 2, z + 0.1);
    group.add(pic);
    return { x: x, z: z, image: imageName };
  }

  // Textura de imagem do projeto (data:URL), via <img>. Rede morta ⇒ img.src.
  var _imgTexCache = null;
  function imageTexture(name) {
    var key = text(name, '');
    if (!key) return null;
    if (!_imgTexCache) _imgTexCache = {};
    if (_imgTexCache[key]) return _imgTexCache[key];
    var url = ASSETS[key];
    if (!url) {
      warnOnce('img:' + key, 'a imagem "' + key + '" não está no projeto');
      return null;
    }
    try {
      var tex = new THREE.Texture();
      var img = new Image();
      img.onload = function () {
        tex.image = img;
        tex.needsUpdate = true;
      };
      img.src = url;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      _imgTexCache[key] = tex;
      return tex;
    } catch (e) {
      return null;
    }
  }

  function addPoint(name, x, z) {
    var p = { name: text(name, ''), x: num(x, 0), z: num(z, 0), r: 4 };
    points.push(p);
    if (!scene) return;
    // Pilar-marcador brilhante (bloom pega nele).
    var group = ensureDecorGroup();
    var gy = heightAt(p.x, p.z);
    var mat = toon('#22d3ee');
    if (mat.emissive) { try { mat.emissive.set('#0891b2'); } catch (e) {} }
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 7), mat);
    pole.position.set(p.x, gy + 0.8, z);
    group.add(pole);
    p.marker = pole;
  }

  function addZone(name, x, z, r) {
    zones.push({ name: text(name, ''), x: num(x, 0), z: num(z, 0), r: clamp(num(r, 6), 0.5, 200), inside: false });
  }

  function firePoint(name) {
    var hooks = pointHooks[name] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-point-' + name + '-' + i, 'erro no "Quando apertar E no ponto ' + name + '"', e);
      }
    }
  }

  function fireZone(name) {
    var hooks = zoneHooks[name] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-zone-' + name + '-' + i, 'erro no "Quando o jogador entrar na área ' + name + '"', e);
      }
    }
  }

  // A cada quadro: badge "E" no ponto mais perto, gatilho de E e de zona.
  function stepInteractions() {
    if (!worldReady) return;
    // Overlay da porta aberto: o E fecha (e NÃO re-dispara a porta no mesmo aperto).
    if (doorOverlayOpen) {
      if (isJust('e')) closeDoorOverlay();
      updatePrompt(null);
      return;
    }
    // ⭐ R21: a distância é do JOGADOR ATIVO (a pé/carro/barco), não do carro —
    // medir do carro fazia o "E: entrar" vencer de longe com o carro estacionado
    // e pontos/NPCs só dispararem se o CARRO estivesse perto deles.
    var p0 = playerXZ();
    var cx = p0.x;
    var cz = p0.z;
    // Árbitro ÚNICO do "aperte E" (R11): pontos + interagíveis extras (entrar no
    // veículo, falar com o amigo, escrever recado… registram em extraInteract).
    // Maior prioridade ganha; no empate, o mais perto. O badge mostra o rótulo.
    var best = null;
    var bestD = Infinity;
    var bestPrio = -Infinity;
    var bestLabel = 'E';
    var bestFire = null;
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      var dx = cx - p.x;
      var dz = cz - p.z;
      var d = dx * dx + dz * dz;
      if (d < p.r * p.r && (bestPrio < 0 || d < bestD)) {
        bestD = d;
        best = p;
        bestPrio = 0;
        bestLabel = 'E';
        bestFire = null;
      }
      if (p.marker) p.marker.rotation.y += currentDt * 1.5;
    }
    for (var xi = 0; xi < extraInteract.length; xi++) {
      var ex = extraInteract[xi];
      var edx = cx - ex.x;
      var edz = cz - ex.z;
      var ed = edx * edx + edz * edz;
      var eprio = ex.prio || 0;
      if (ed < ex.r * ex.r && (eprio > bestPrio || (eprio === bestPrio && ed < bestD))) {
        bestD = ed;
        best = ex;
        bestPrio = eprio;
        bestLabel = ex.label || 'E';
        bestFire = ex.fire || null;
      }
    }
    updatePrompt(best, bestLabel);
    if (best && isJust('e') && !_eSpent) {
      if (bestFire) {
        try { bestFire(); } catch (e) { warnOnce('interact-fire', 'erro no interagir', e); }
      } else {
        firePoint(best.name);
      }
    }
    // Zonas: dispara na ENTRADA (estava fora, agora dentro).
    for (var z = 0; z < zones.length; z++) {
      var zn = zones[z];
      var zdx = cx - zn.x;
      var zdz = cz - zn.z;
      var now = zdx * zdx + zdz * zdz < zn.r * zn.r;
      if (now && !zn.inside) fireZone(zn.name);
      zn.inside = now;
    }
  }

  function updatePrompt(p, label) {
    if (!p) {
      domStyle(promptEl, 'display', 'none');
      return;
    }
    if (!ensureShell()) return;
    if (!promptEl) {
      promptEl = document.createElement('div');
      promptEl.setAttribute('style', 'position:absolute;padding:4px 10px;border-radius:10px;background:#22d3ee;color:#04252b;font:800 15px var(--sz-game-ui-font);transform:translate(-50%,-100%);pointer-events:none;z-index:7;box-shadow:0 3px 10px rgba(0,0,0,.35)');
      promptEl.textContent = 'E';
      frameEl.appendChild(promptEl);
    }
    domText(promptEl, label || 'E');
    if (!camera || !renderer || !_proj) return;
    _proj.set(p.x, typeof p.promptY === 'number' ? p.promptY : heightAt(p.x, p.z) + 2.4, p.z);
    _proj.project(camera);
    if (_proj.z >= 1) { domStyle(promptEl, 'display', 'none'); return; }
    var rect = canvasRect();
    domStyle(promptEl, 'left', cssPx((_proj.x * 0.5 + 0.5) * rect.width));
    domStyle(promptEl, 'top', cssPx((-_proj.y * 0.5 + 0.5) * rect.height));
    domStyle(promptEl, 'display', 'block');
  }

  // Reserva o terreno da praça (SÓ dados — seguro antes do start).
  function reserveGallery(x, z) {
    terrainMods.push({ kind: 'flatten', x: num(x, 0), z: num(z, 0), r: 14, y: baseHeightAt(num(x, 0), num(z, 0)) });
    exclusions.push({ x: num(x, 0), z: num(z, 0), r: 16 });
  }

  // Galeria: praça + arco de quadros. Cada quadro é um totem-imagem + um ponto
  // "E: ver" que abre o overlay de zoom. (O terreno já foi reservado no record.)
  function buildGalleryBase(x, z, title) {
    if (!scene) return;
    if (worldReady) {
      // Chamada AO VIVO (depois do start): reserva + reconstrói o terreno agora.
      reserveGallery(x, z);
      buildTerrain();
      if (grassMat) buildGrassHeightTex();
      if (waterMat) buildWaterFoamTex();
    }
    galleries.push({ x: num(x, 0), z: num(z, 0), count: 0 });
    buildTotemText(num(x, 0), num(z, 0) - 10, text(title, 'Galeria'), '');
  }

  function galleryAdd(imageName, caption) {
    if (!galleries.length) {
      warn('crie a galeria antes com "Criar a galeria de projetos"');
      return;
    }
    var gal = galleries[galleries.length - 1];
    // Arco de até 8 quadros ao redor do centro (raio 11).
    var idx = gal.count;
    gal.count++;
    var ang = -Math.PI / 2 + (idx - 3.5) * 0.32;
    var px = gal.x + Math.cos(ang) * 11;
    var pz = gal.z + Math.sin(ang) * 11;
    buildTotemImage(px, pz, imageName, 3.4);
    // Ponto "E: ver" que abre o zoom.
    var pname = '__galeria_' + galleries.length + '_' + idx;
    addPoint(pname, px, pz + 2);
    pointHooks[pname] = [function () { openGallery(imageName, caption); }];
  }

  function openGallery(imageName, caption) {
    if (!ensureShell()) return;
    if (!galleryEl) {
      galleryEl = document.createElement('div');
      galleryEl.setAttribute('style', 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(6,10,16,.82);z-index:9;cursor:pointer');
      listen(galleryEl, 'click', function () { galleryEl.style.display = 'none'; });
      frameEl.appendChild(galleryEl);
    }
    var url = ASSETS[text(imageName, '')];
    galleryEl.innerHTML = '';
    if (url) {
      var im = document.createElement('img');
      im.src = url;
      im.setAttribute('style', 'max-width:80%;max-height:70%;border-radius:10px;box-shadow:0 8px 40px rgba(0,0,0,.6)');
      galleryEl.appendChild(im);
    }
    var cap = document.createElement('div');
    cap.setAttribute('style', 'color:#fff;font:600 20px var(--sz-game-ui-font);text-align:center');
    cap.textContent = text(caption, '');
    galleryEl.appendChild(cap);
    var hint = document.createElement('div');
    hint.setAttribute('style', 'color:#9fb;opacity:.7;font:400 13px var(--sz-game-ui-font)');
    hint.textContent = 'clique para fechar';
    galleryEl.appendChild(hint);
    galleryEl.style.display = 'flex';
  }

  // ---- 🏁 Kit Corrida (largada + checkpoints em ordem + cronômetro + recorde) ----

  function raceKey() {
    return 'w3d-recorde-' + (config.style || 'x');
  }

  function loadBest() {
    try {
      var v = window.localStorage ? window.localStorage.getItem(raceKey()) : null;
      var n = v == null ? 0 : Number(v);
      return isFinite(n) && n > 0 ? n : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveBest(t) {
    try {
      if (window.localStorage) window.localStorage.setItem(raceKey(), String(t));
    } catch (e) {}
  }

  // Portal-arco na largada + faixa (só visual).
  function buildRacePortal(x, z, yaw) {
    if (!scene) return null;
    var group = new THREE.Group();
    var mat = toon('#f59e0b');
    var gy = heightAt(x, z);
    var left = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 8), mat);
    left.position.set(-4, 2.5, 0);
    left.castShadow = true;
    var right = left.clone();
    right.position.set(4, 2.5, 0);
    var top = new THREE.Mesh(new THREE.BoxGeometry(9, 0.8, 0.8), mat);
    top.position.set(0, 5, 0);
    group.add(left);
    group.add(right);
    group.add(top);
    group.position.set(x, gy, z);
    group.rotation.y = yaw * Math.PI / 180;
    ensureDecorGroup().add(group);
    return group;
  }

  // Anel de checkpoint (torus em pé) que pulsa quando é o PRÓXIMO.
  function buildCheckpointRing(x, z, yaw) {
    if (!scene) return null;
    var gy = heightAt(x, z);
    var mat = toon('#22d3ee');
    if (mat.emissive) { try { mat.emissive.set('#0e7490'); } catch (e) {} }
    var geo = THREE.TorusGeometry ? new THREE.TorusGeometry(3, 0.35, 8, 20) : new THREE.CylinderGeometry(3, 3, 0.4, 16);
    var ring = new THREE.Mesh(geo, mat);
    ring.position.set(x, gy + 3, z);
    ring.rotation.y = yaw * Math.PI / 180;
    ensureDecorGroup().add(ring);
    return { x: x, z: z, mesh: ring, mat: mat };
  }

  function fireRace(kind) {
    var hooks = raceHooks[kind] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-race-' + kind + '-' + i, 'erro no gancho da corrida "' + kind + '"', e);
      }
    }
  }

  function createRace(x, z, yaw, laps) {
    race = {
      x: num(x, 0), z: num(z, 0), yaw: num(yaw, 0),
      laps: Math.max(1, Math.floor(num(laps, 1))),
      checkpoints: [], state: 'idle', time: 0, lap: 1, next: 0,
      best: loadBest(), armed: false
    };
    if (worldReady) race.portal = buildRacePortal(race.x, race.z, race.yaw);
  }

  // Constrói o visual da corrida (portal + anéis) no start, se ainda faltarem.
  function buildRace() {
    if (!race || !scene) return;
    if (!race.portal) race.portal = buildRacePortal(race.x, race.z, race.yaw);
    for (var i = 0; i < race.checkpoints.length; i++) {
      var cp = race.checkpoints[i];
      if (!cp.mesh) {
        var built = buildCheckpointRing(cp.x, cp.z, 0);
        if (built) { cp.mesh = built.mesh; cp.mat = built.mat; }
      }
    }
    pulseRings();
  }

  function addCheckpoint(x, z, yaw) {
    if (!race) {
      warn('crie a corrida antes com "Criar a corrida"');
      return;
    }
    var cp = worldReady ? buildCheckpointRing(num(x, 0), num(z, 0), num(yaw, 0)) : { x: num(x, 0), z: num(z, 0), mesh: null, mat: null };
    race.checkpoints.push(cp);
  }

  function stepRace(dt) {
    // Lote 9 do review 3D: a corrida vale para o JOGADOR ATIVO (a pé também), não só o carro.
    var me = focusState();
    if (!race || !me) return;
    var cx = me.x;
    var cz = me.z;
    // Largada: cruzar perto do portal ARMA e inicia (idle→correndo).
    var ddx = cx - race.x;
    var ddz = cz - race.z;
    // raio 6
    var nearStart = ddx * ddx + ddz * ddz < 36;
    if (race.state === 'idle') {
      // Só começa quando o carro se AFASTA e volta (evita começar parado nele).
      if (!nearStart) race.armed = true;
      if (race.armed && nearStart && race.checkpoints.length > 0) {
        race.state = 'correndo';
        race.time = 0;
        race.lap = 1;
        race.next = 0;
        pulseRings();
        fireRace('start');
      }
    } else if (race.state === 'correndo') {
      race.time += dt;
      // Checkpoint atual: passou perto do anel na ORDEM?
      var cp = race.checkpoints[race.next];
      if (cp) {
        var cdx = cx - cp.x;
        var cdz = cz - cp.z;
        // raio 4
        if (cdx * cdx + cdz * cdz < 16) {
          race.next++;
          fireRace('checkpoint');
          if (race.next >= race.checkpoints.length) {
            // Volta completa: cruzar a largada de novo fecha a volta.
            race.next = 0;
            if (race.lap >= race.laps) {
              race.state = 'fim';
              if (!race.best || race.time < race.best) {
                race.best = race.time;
                saveBest(race.time);
              }
              fireRace('finish');
              // Pódio local (R19): terminou → digite as 3 iniciais.
              if (podiumOn) openPodiumEntry(Math.round(race.time * 1000));
            } else {
              race.lap++;
            }
          }
          pulseRings();
        }
      }
      // Pulso do próximo anel.
      var glow = race.checkpoints[race.next];
      for (var i = 0; i < race.checkpoints.length; i++) {
        var r = race.checkpoints[i];
        if (r.mesh) r.mesh.scale.setScalar(r === glow ? 1 + Math.sin(playTime * 4) * 0.08 : 1);
      }
      // HUD automático.
      var raceEl = hudPanel('top-left', 'corrida');
      domText(raceEl, 'Tempo ' + race.time.toFixed(1) + 's  \\u00b7  ponto ' + Math.min(race.next + 1, race.checkpoints.length) + '/' + race.checkpoints.length + '  \\u00b7  volta ' + race.lap + '/' + race.laps);
    }
  }

  function pulseRings() {
    if (!race) return;
    for (var i = 0; i < race.checkpoints.length; i++) {
      var r = race.checkpoints[i];
      if (r.mat) {
        try { r.mat.color.set(i === race.next ? '#22d3ee' : '#0891b2'); } catch (e) {}
      }
    }
  }

  // ---- 🎳 Kit Boliche / derrubar (knockdown arcade, sem solver de física) ----

  // Cria um corpo tombável (pino/caixa/lata) na cena, guardando o "home".
  function makeKnockable(x, z, kind, s) {
    if (!scene) return null;
    var gy = heightAt(x, z);
    var mesh, r, h;
    if (kind === 'caixa') {
      var sz = 0.8 * s;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), toon('#b7791f'));
      r = sz * 0.6; h = sz;
      mesh.position.set(x, gy + sz / 2, z);
    } else if (kind === 'lata') {
      r = 0.28 * s; h = 0.7 * s;
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), toon('#a0aec0'));
      mesh.position.set(x, gy + h / 2, z);
    } else {
      // pino (boliche): cilindro branco afunilado.
      r = 0.22 * s; h = 0.9 * s;
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r, h, 10), toon('#fefefe'));
      mesh.position.set(x, gy + h / 2, z);
    }
    mesh.castShadow = true;
    ensureDecorGroup().add(mesh);
    var k = {
      mesh: mesh, x: x, z: z, y: gy, baseY: gy, r: r, h: h,
      vx: 0, vz: 0, vy: 0, tilt: 0, tiltAxis: 0, down: false, home: { x: x, z: z, kind: kind, s: s }
    };
    knockables.push(k);
    return k;
  }

  function knockableHit(k, fromX, fromZ, power) {
    if (k.down) return;
    var dx = k.x - fromX;
    var dz = k.z - fromZ;
    var d = Math.sqrt(dx * dx + dz * dz) || 0.001;
    var push = Math.min(14, power);
    k.vx += (dx / d) * push;
    k.vz += (dz / d) * push;
    k.vy += Math.min(4, push * 0.3);
    k.tiltAxis = Math.atan2(dz, dx);
  }

  // Quem encosta nas coisas: o JOGADOR ATIVO e o "raio" dele (o carrinho é mais largo).
  function playerSpeed(me) {
    return me ? Math.abs(num(me.speed, 0)) : 0;
  }
  function playerReach(me) {
    return me === carState ? 1.2 : 0.6;
  }

  function stepKnockables(dt) {
    if (!knockables.length) return;
    var me = focusState();
    var cx = me ? me.x : 0;
    var cz = me ? me.z : 0;
    var cspd = playerSpeed(me);
    for (var i = 0; i < knockables.length; i++) {
      var k = knockables[i];
      // O jogador encosta (a pé ou dirigindo)? Impulso proporcional à velocidade.
      if (!k.down && me) {
        var ddx = k.x - cx;
        var ddz = k.z - cz;
        var rr = k.r + playerReach(me);
        if (ddx * ddx + ddz * ddz < rr * rr && cspd > 2) {
          knockableHit(k, cx, cz, cspd);
        }
      }
      var moving = Math.abs(k.vx) + Math.abs(k.vz) + Math.abs(k.vy) > 0.05 || k.y > k.baseY + 0.01;
      if (!moving && !k.down) continue;
      // Integra velocidade + gravidade + quique no chão.
      k.vy -= 22 * dt;
      k.x += k.vx * dt;
      k.z += k.vz * dt;
      k.y += k.vy * dt;
      var gy = heightAt(k.x, k.z);
      if (k.y < gy) {
        k.y = gy;
        k.vy = k.down ? 0 : -k.vy * 0.3;
        k.vx *= 0.6;
        k.vz *= 0.6;
      }
      // Atrito no chão.
      k.vx *= (1 - Math.min(1, 2 * dt));
      k.vz *= (1 - Math.min(1, 2 * dt));
      var speed = Math.sqrt(k.vx * k.vx + k.vz * k.vz);
      // Tomba quando levou pancada (velocidade alta) — lerp do 0 (em pé) a PI/2.
      if (!k.down && (speed > 2.5 || k.tilt > 0.02)) {
        k.tilt += (Math.PI / 2 - k.tilt) * Math.min(1, 4 * dt);
        if (k.tilt > 1.3) {
          k.down = true;
          onKnockDown();
        }
      }
      // Propaga para vizinhos próximos (pino bate em pino).
      if (speed > 1.5) {
        for (var j = 0; j < knockables.length; j++) {
          if (j === i) continue;
          var o = knockables[j];
          if (o.down) continue;
          var nx = o.x - k.x;
          var nz = o.z - k.z;
          if (nx * nx + nz * nz < (k.r + o.r + 0.15) * (k.r + o.r + 0.15)) {
            knockableHit(o, k.x, k.z, speed * 0.8);
          }
        }
      }
      // Aplica no visual.
      if (k.mesh) {
        k.mesh.position.set(k.x, k.y + k.h / 2, k.z);
        k.mesh.rotation.set(Math.sin(k.tiltAxis) * k.tilt, 0, -Math.cos(k.tiltAxis) * k.tilt);
      }
    }
  }

  function onKnockDown() {
    if (!bowling) return;
    var allDown = true;
    for (var i = 0; i < bowling.pins.length; i++) {
      if (!bowling.pins[i].down) { allDown = false; break; }
    }
    if (allDown && bowling.pins.length > 0) {
      for (var h = 0; h < strikeHooks.length; h++) {
        try { strikeHooks[h](); } catch (e) {
          warnOnce('hook-strike-' + h, 'erro no "Quando derrubar todos os pinos"', e);
        }
      }
    }
  }

  function knockedCount() {
    var n = 0;
    for (var i = 0; i < knockables.length; i++) if (knockables[i].down) n++;
    return n;
  }

  function resetKnockables() {
    for (var i = 0; i < knockables.length; i++) {
      var k = knockables[i];
      k.x = k.home.x;
      k.z = k.home.z;
      k.y = k.baseY;
      k.vx = k.vz = k.vy = 0;
      k.tilt = 0;
      k.down = false;
      if (k.mesh) {
        k.mesh.position.set(k.x, k.baseY + k.h / 2, k.z);
        k.mesh.rotation.set(0, 0, 0);
      }
    }
  }

  // Pista de boliche: 10 pinos em triângulo na frente da posição dada.
  function buildBowling(x, z, yaw) {
    if (!scene) return;
    bowling = { x: num(x, 0), z: num(z, 0), pins: [] };
    var a = num(yaw, 0) * Math.PI / 180;
    var fx = Math.sin(a);
    var fz = Math.cos(a);
    var rx = Math.cos(a);
    var rz = -Math.sin(a);
    var spacing = 0.8;
    var idx = 0;
    for (var row = 0; row < 4; row++) {
      for (var col = 0; col <= row; col++) {
        var off = (col - row / 2) * spacing;
        var px = bowling.x + fx * row * spacing + rx * off;
        var pz = bowling.z + fz * row * spacing + rz * off;
        var pin = makeKnockable(px, pz, 'pino', 1);
        if (pin) bowling.pins.push(pin);
        idx++;
      }
    }
  }

  // Constrói TODAS as receitas de decoração em ordem (chamado no initWorld).
  // Antes do mundo pronto, a receita espera na fila do buildDecor (true = guardou).
  function later(rec) {
    if (worldReady) return false;
    decorRecipes.push(rec);
    return true;
  }
  function buildDecor() {
    for (var i = 0; i < decorRecipes.length; i++) {
      var r = decorRecipes[i];
      if (r.kind === 'point') addPoint(r.name, r.x, r.z);
      else if (r.kind === 'zone') addZone(r.name, r.x, r.z, r.r);
      else if (r.kind === 'totemText') buildTotemText(r.x, r.z, r.title, r.body);
      else if (r.kind === 'totemImage') buildTotemImage(r.x, r.z, r.image, r.w);
      else if (r.kind === 'galleryCreate') buildGalleryBase(r.x, r.z, r.title);
      else if (r.kind === 'galleryAdd') galleryAdd(r.image, r.caption);
      else if (r.kind === 'bowling') buildBowling(r.x, r.z, r.yaw);
      else if (r.kind === 'stack') buildStack(r.n, r.thing, r.x, r.z);
      else if (r.kind === 'pushPlace') addPushable(r.thing, r.x, r.z);
      else if (r.kind === 'pushScatter') buildPushScatter(r.n, r.x, r.z, r.r);
      else if (r.kind === 'letters') addLetters(r.word, r.x, r.z, r.s);
      else if (r.kind === 'explosive') addExplosive(r.x, r.z);
      else if (r.kind === 'waterfall') buildWaterfall(r.x, r.z, r.h, r.deg);
      else if (r.kind === 'lamp') addLamp(r.x, r.z);
      else if (r.kind === 'fireflies') buildFireflies(r.amount);
      else if (r.kind === 'campfire') addCampfire(r.x, r.z);
      else if (r.kind === 'bridge') buildBridge(r.x1, r.z1, r.x2, r.z2, r.w);
      else if (r.kind === 'lighthouse') buildLighthouse(r.x, r.z);
      else if (r.kind === 'npc') addNpc(r.name, r.x, r.z, r.color, r.hat);
      else if (r.kind === 'coinsScatter') coinsScatterBuild(r.n);
      else if (r.kind === 'coinsRing') coinsRingBuild(r.n, r.x, r.z, r.r);
      else if (r.kind === 'coinsLine') coinsLineBuild(r.n, r.x1, r.z1, r.x2, r.z2);
      else if (r.kind === 'marker') addMarker(r.icon, r.x, r.z);
      else if (r.kind === 'questHud') refreshQuestHud();
      else if (r.kind === 'whisperCorner') buildWhisperCorner(r.x, r.z);
      else if (r.kind === 'flameNote') addFlame(r.x, r.z, r.text, false);
      else if (r.kind === 'city') buildCity();
      else if (r.kind === 'district') buildDistrict(r);
      else if (r.kind === 'roadGrid') buildRoadGrid(r);
      else if (r.kind === 'houseRow') buildHouseRow(r);
      else if (r.kind === 'stringLights') buildStringSpan(r.x1, r.z1, r.x2, r.z2);
      else if (r.kind === 'door') buildDoor(r);
      else if (r.kind === 'crops') buildCrops(r);
      else if (r.kind === 'barn') buildBarn(r);
      else if (r.kind === 'windmill') buildWindmill(r);
      else if (r.kind === 'fence') buildFence(r);
      else if (r.kind === 'animals') buildAnimals(r);
      else if (r.kind === 'flag') buildFlag(r);
      else if (r.kind === 'rocket') buildRocket(r);
      else if (r.kind === 'collectible') addCollectibles(r, false);
    }
    // 2ª passada: o "passear" precisa do amigo já criado, e o trânsito precisa
    // da cidade já construída (ordem livre dos blocos).
    for (var j = 0; j < decorRecipes.length; j++) {
      var r2 = decorRecipes[j];
      if (r2.kind === 'traffic') {
        buildTraffic();
      } else if (r2.kind === 'removeNamed') {
        removeNamed(r2.name);
      }
    }
  }

  // Espalha N empurráveis variados num raio (determinístico pela posição).
  function buildPushScatter(n, x, z, r) {
    var kinds = ['tijolo', 'banco', 'cerca', 'lanterna', 'cone'];
    var count = clamp(num(n, 8), 1, 60);
    var rng = mulberry(Math.round(num(x, 0) * 13 + num(z, 0) * 7) + 99);
    for (var i = 0; i < count; i++) {
      var ang = rng() * Math.PI * 2;
      var rad = Math.sqrt(rng()) * clamp(num(r, 10), 2, 80);
      addPushable(kinds[Math.floor(rng() * kinds.length)], num(x, 0) + Math.cos(ang) * rad, num(z, 0) + Math.sin(ang) * rad);
    }
  }

  // Empilha N caixas/latas numa coluna que o carro derruba.
  function buildStack(n, thing, x, z) {
    if (!scene) return;
    var kind = thing === 'latas' ? 'lata' : 'caixa';
    var count = Math.floor(clamp(num(n, 3), 1, 30));
    var step = kind === 'lata' ? 0.72 : 0.82;
    var baseGy = heightAt(num(x, 0), num(z, 0));
    for (var i = 0; i < count; i++) {
      var k = makeKnockable(num(x, 0), num(z, 0), kind, 1);
      if (k) {
        // Empilha acima do chão (a base guarda a altura da pilha).
        k.baseY = baseGy + i * step;
        k.y = k.baseY;
        if (k.mesh) k.mesh.position.y = k.baseY + k.h / 2;
      }
    }
  }

  // ---- Teclas (com apelidos em português) ----

  var KEY_ALIASES = {
    'cima': 'arrowup', 'baixo': 'arrowdown', 'esquerda': 'arrowleft', 'direita': 'arrowright',
    'espaco': ' ', 'espaço': ' ', 'space': ' ', 'seta cima': 'arrowup', 'seta baixo': 'arrowdown',
    'seta esquerda': 'arrowleft', 'seta direita': 'arrowright'
  };
  // O dropdown COMUM das extensões 3D manda o KeyboardEvent.code (KeyE, Space, ShiftLeft,
  // ArrowUp, Digit1); o mapa de teclas guarda o e.key em minúsculas.
  function keyName(k) {
    var s = text(k, '').toLowerCase();
    if (/^key[a-z]$/.test(s) || /^digit[0-9]$/.test(s)) return s.charAt(s.length - 1);
    if (s === 'shiftleft' || s === 'shiftright') return 'shift';
    return KEY_ALIASES[s] || s;
  }
  function isDown(k) {
    return !!keys[k];
  }
  function isJust(k) {
    return !!justPressed[k];
  }

  function bindInput() {
    listen(window, 'keydown', function (e) {
      var k = String(e.key).toLowerCase();
      if (_hostPaused) {
        if (k === ' ' || k.indexOf('arrow') === 0) {
          try { e.preventDefault(); } catch (err) {}
        }
        return;
      }
      var firstDown = !keys[k] && !e.repeat;
      keys[k] = true;
      if (firstDown) justPressed[k] = true;
      hideSplash();
      resumeAudio();
      // Konami (↑↑↓↓←→←→BA): o carrinho vira FOGUETE. Segredo de quem sabe.
      if (!e.repeat && !_hostPlayer) {
        konamiBuf.push(String(e.code));
        if (konamiBuf.length > 10) konamiBuf.shift();
        if (!rocketMode && konamiBuf.join(',') === KONAMI) {
          rocketMode = true;
          if (carGroup) buildCar();
          beep(660, 0.09);
          beep(880, 0.12);
        }
      }
      // As teclas do passeio rolam a página do iframe (setas/espaço) — segura.
      if (k === ' ' || k.indexOf('arrow') === 0) {
        try { e.preventDefault(); } catch (err) {}
      }
    });
    listen(window, 'pointerdown', function () {
      resumeAudio();
    });
    listen(window, 'keyup', function (e) {
      keys[String(e.key).toLowerCase()] = false;
    });
    listen(window, 'contextmenu', function () { keys = {}; });
    listen(window, 'blur', function () { keys = {}; });
    ensureJoystick();
  }

  // Na partida compartilhada (o jogador da criança suspenso), o toque é o de quem hospeda a
  // partida: o joystick daqui some para a tela não ter dois direcionais, e volta quando a
  // suspensão acaba.
  var _localTouchParts = [];
  function setLocalTouchVisible(visible) {
    for (var i = 0; i < _localTouchParts.length; i++) {
      _localTouchParts[i].style.display = visible ? '' : 'none';
    }
  }

  // Joystick virtual (só em toque): direção + paridade das ações do teclado.
  function ensureJoystick() {
    try {
      var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (!coarse || !frameEl) return;
    } catch (e) { return; }
    var stick = document.createElement('div');
    stick.setAttribute('role', 'application');
    stick.setAttribute('aria-label', 'Controle de direção');
    stick.setAttribute('style', 'position:absolute;left:20px;bottom:20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.15);border:2px solid rgba(255,255,255,.35);z-index:8;touch-action:none');
    var nub = document.createElement('div');
    nub.setAttribute('style', 'position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.55)');
    stick.appendChild(nub);
    frameEl.appendChild(stick);
    var active = false;
    function setDir(dx, dy) {
      keys['w'] = dy < -0.3;
      keys['s'] = dy > 0.3;
      keys['a'] = dx < -0.3;
      keys['d'] = dx > 0.3;
      nub.style.left = (35 + dx * 35) + 'px';
      nub.style.top = (35 + dy * 35) + 'px';
    }
    function clearDir() {
      keys['w'] = keys['s'] = keys['a'] = keys['d'] = false;
      nub.style.left = '35px';
      nub.style.top = '35px';
    }
    listen(stick, 'pointerdown', function (e) { if (_hostPaused) return; active = true; hideSplash(); resumeAudio(); try { stick.setPointerCapture(e.pointerId); } catch (err) {} });
    listen(stick, 'pointermove', function (e) {
      if (!active) return;
      var rect = stick.getBoundingClientRect();
      var dx = (e.clientX - rect.left - 60) / 45;
      var dy = (e.clientY - rect.top - 60) / 45;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > 1) { dx /= len; dy /= len; }
      setDir(dx, dy);
    });
    listen(stick, 'pointerup', function () { active = false; clearDir(); });
    listen(stick, 'pointercancel', function () { active = false; clearDir(); });
    listen(stick, 'lostpointercapture', function () { active = false; clearDir(); });

    function touchKeyButton(parent, label, key, aria, background) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-label', aria);
      button.title = aria;
      button.setAttribute('style', 'width:54px;height:54px;border-radius:50%;border:0;background:' + background + ';color:#fff;font-weight:800;font-size:18px;z-index:8;touch-action:none;user-select:none');
      var release = function () { keys[key] = false; };
      listen(button, 'pointerdown', function (e) {
        try { e.preventDefault(); } catch (err) {}
        if (_hostPaused) return;
        try { button.setPointerCapture(e.pointerId); } catch (err) {}
        hideSplash();
        resumeAudio();
        if (!keys[key]) justPressed[key] = true;
        keys[key] = true;
      });
      listen(button, 'pointerup', release);
      listen(button, 'pointercancel', release);
      listen(button, 'lostpointercapture', release);
      parent.appendChild(button);
    }

    var actions = document.createElement('div');
    actions.setAttribute('style', 'position:absolute;right:16px;bottom:16px;display:grid;grid-template-columns:repeat(2,54px);gap:10px;z-index:8');
    frameEl.appendChild(actions);
    touchKeyButton(actions, '⤒', ' ', 'Pular', 'rgba(16,185,129,.78)');
    touchKeyButton(actions, '⇧', 'shift', 'Turbo ou correr', 'rgba(249,115,22,.78)');
    touchKeyButton(actions, 'E', 'e', 'Interagir', 'rgba(34,211,238,.78)');
    touchKeyButton(actions, 'H', 'h', 'Buzinar', 'rgba(168,85,247,.78)');

    var utilities = document.createElement('div');
    utilities.setAttribute('style', 'position:absolute;right:16px;top:16px;display:flex;gap:8px;z-index:8');
    frameEl.appendChild(utilities);
    touchKeyButton(utilities, 'M', 'm', 'Abrir mapa', 'rgba(15,23,42,.72)');
    touchKeyButton(utilities, 'P', 'p', 'Abrir pódio', 'rgba(15,23,42,.72)');
    _localTouchParts.push(stick, actions, utilities);
    if (_hostPlayer) setLocalTouchVisible(false);
  }

  // ---- Tela (stage + letterbox + splash "clique para começar") ----

  function buildCss() {
    return '#szw3d-stage{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#0b0f14;z-index:0;font-family:var(--sz-game-ui-font)}' +
      '#szw3d-frame{position:relative}' +
      '#szw3d-canvas{display:block;background:#0b0f14}' +
      '.szw3d-splash{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(8,12,18,0.5);color:#fff;text-align:center;z-index:5;transition:opacity .3s}' +
      '.szw3d-splash h1{margin:0;font-size:34px;text-shadow:0 2px 12px rgba(0,0,0,.5)}' +
      '.szw3d-splash p{margin:0;font-size:15px;opacity:.85}' +
      '.szw3d-splash button{font:inherit;font-size:17px;font-weight:700;padding:10px 26px;border-radius:999px;border:0;cursor:pointer;background:#10b981;color:#04281d}' +
      '.szw3d-splash button:hover{background:#34d399}' +
      '.szw3d-hidden{opacity:0;pointer-events:none}';
  }

  function ensureShell() {
    if (shellReady) return true;
    try {
      if (typeof document === 'undefined' || !document || !document.body) return false;

      styleEl = document.createElement('style');
      styleEl.id = 'szw3d-style';
      styleEl.textContent = buildCss();
      document.head.appendChild(styleEl);

      stageEl = document.createElement('div');
      stageEl.id = 'szw3d-stage';
      frameEl = document.createElement('div');
      frameEl.id = 'szw3d-frame';
      canvasEl = document.createElement('canvas');
      canvasEl.id = 'szw3d-canvas';
      canvasEl.width = config.w;
      canvasEl.height = config.h;
      frameEl.appendChild(canvasEl);
      stageEl.appendChild(frameEl);
      document.body.appendChild(stageEl);

      splashEl = document.createElement('div');
      splashEl.className = 'szw3d-splash';
      var h1 = document.createElement('h1');
      h1.textContent = 'Meu Mundo 3D';
      var p = document.createElement('p');
      p.textContent = 'WASD ou setas dirigem · espaço pula';
      var btn = document.createElement('button');
      btn.textContent = 'Começar o passeio';
      listen(btn, 'click', function () { hideSplash(); });
      splashEl.appendChild(h1);
      splashEl.appendChild(p);
      splashEl.appendChild(btn);
      frameEl.appendChild(splashEl);

      shellReady = true;
      return true;
    } catch (e) {
      warn('não consegui montar a tela do mundo', e);
      return false;
    }
  }

  function hideSplash() {
    if (splashEl) splashEl.classList.add('szw3d-hidden');
  }

  // Canvas responsivo: régua fixa (config.w/h) + letterbox por CSS; a resolução do desenho é do orçamento.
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

  // ---- Mundo three (renderer/céu/luz/terreno) — só no start ----

  function initWorld() {
    if (worldReady) return true;
    try {
      var st = styleOf();

      /*__SZ_WORLD_3D_MULTIPLAYER_RENDERER_TRY__*/
      renderer = new THREE.WebGLRenderer({ antialias: true, canvas: canvasEl });
      /*__SZ_WORLD_3D_MULTIPLAYER_RENDERER_CATCH__*/
      // A régua (config.w/h) não muda com a janela; o orçamento põe o pixel ratio que leva
      // a régua ao tamanho REAL do canvas na tela (nítido em tela grande, leve no celular).
      renderBudget.resize();
      if (renderer.shadowMap) renderer.shadowMap.enabled = true;
      if (THREE.ACESFilmicToneMapping) renderer.toneMapping = THREE.ACESFilmicToneMapping;

      scene = new THREE.Scene();
      applySky();
      if (_pendingEnvironmentTexture) {
        var pendingSky = _pendingEnvironmentTexture;
        _pendingEnvironmentTexture = null;
        useEnvironmentTexture(pendingSky);
      }
      if (THREE.Fog) {
        scene.fog = new THREE.Fog(st.fog, config.world * 0.45, config.world * 1.5);
      }

      camera = new THREE.PerspectiveCamera(60, config.w / config.h, 0.1, Math.max(600, config.world * 4));
      _look = new THREE.Vector3(0, 0, 0);

      ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambientLight);
      var sun = new THREE.DirectionalLight(0xffffff, 1.05);
      sunLight = sun;
      sun.position.set(config.world * 0.25, config.world * 0.4, config.world * 0.18);
      sun.castShadow = true;
      if (sun.shadow && sun.shadow.camera) {
        // Frustum PEQUENO que SEGUE o carro (updateSun): sombra nítida num mundo
        // grande — o segredo do folio. O ortho cobre só ~45 m ao redor.
        var half = 45;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = config.world * 1.6;
        sun.shadow.camera.left = -half;
        sun.shadow.camera.right = half;
        sun.shadow.camera.top = half;
        sun.shadow.camera.bottom = -half;
        // Anti-acne: sem o bias, superfícies rasantes ficam listradas.
        sun.shadow.normalBias = 0.05;
      }
      // Mapa (2048/1024) e filtro (PCFSoft/PCF) pelo nível.
      renderBudget.applyShadow(sun);
      scene.add(sun);
      if (sun.target) {
        sunTarget = sun.target;
        scene.add(sunTarget);
      }
      applyHdrLights();

      _proj = new THREE.Vector3();
      if (importedScene) attachImportedScene();
      buildTerrain();
      if (waterCfg) buildWater();
      if (carCfg) buildCar();
      if (personCfg) buildPerson();
      if (boatCfg) buildBoat();
      // Barco SEM carrinho e SEM personagem: pilota o barco direto.
      if (boatCfg && !carCfg && !personCfg) {
        activeVehicle = 'boat';
        driving = true;
      }
      buildNature();
      buildDecor();
      buildRace();
      if (grassCfg) buildGrass();

      worldReady = true;
      // 🌙 Na lua a noite é o DEFAULT (estrelas + postes + faróis acendem) —
      // só quando a criança não pediu hora/ciclo próprios.
      if (config.style === 'lua' && !atmoUsed) {
        timeOfDay = 0;
        atmoUsed = true;
      }
      // 🌃 Cidade neon: noite + chuva leve por default (só se a criança não
      // pediu a própria hora/clima).
      if (cityCfg && cityCfg.mode === 'neon') {
        if (!atmoUsed) {
          timeOfDay = 0;
          atmoUsed = true;
        }
        if (weatherKind === 'limpo') weatherKind = 'chuva';
      }
      if (atmoUsed) {
        _skyDrawnAt = -1;
        applyAtmosphere();
      }
      if (weatherKind !== 'limpo') buildWeather();
      if (cloudsAmount !== 'nenhuma') buildClouds();
      if (seasonName) applySeason();
      return true;
    } catch (e) {
      warn('não consegui montar o mundo 3D', e);
      return false;
    }
  }

  // Céu = degradê vertical do estilo (canvas 2D → textura de fundo).
  function applySky() {
    if (importedScene) return;
    if (!scene) return;
    var st = styleOf();
    try {
      var cv = document.createElement('canvas');
      cv.width = 2;
      cv.height = 256;
      var g = cv.getContext('2d');
      if (!g) {
        scene.background = new THREE.Color(st.skyTop);
        return;
      }
      var grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, st.skyTop);
      grad.addColorStop(1, st.skyBot);
      g.fillStyle = grad;
      g.fillRect(0, 0, 2, 256);
      tryDispose(skyTex);
      skyTex = new THREE.CanvasTexture(cv);
      scene.background = skyTex;
    } catch (e) {
      try { scene.background = new THREE.Color(st.skyTop); } catch (e2) {}
    }
  }

  // 3 degraus de luz = o look toon/chapado (compartilhado pelos materiais).
  function ensureGradientMap() {
    if (gradientTex) return gradientTex;
    try {
      var data = new Uint8Array([96, 176, 255]);
      var fmt = THREE.RedFormat || THREE.LuminanceFormat;
      gradientTex = new THREE.DataTexture(data, 3, 1, fmt);
      if (THREE.NearestFilter) {
        gradientTex.minFilter = THREE.NearestFilter;
        gradientTex.magFilter = THREE.NearestFilter;
      }
      gradientTex.needsUpdate = true;
    } catch (e) {
      gradientTex = null;
    }
    return gradientTex;
  }

  // Material toon de uma cor só (o caso de quase todo o mundo).
  function toon(color) {
    return toonMaterial({ color: color });
  }
  // Libera sem reclamar (texturas/geometrias que podem já ter sido liberadas).
  function tryDispose(o) {
    if (o && o.dispose) { try { o.dispose(); } catch (e) {} }
  }
  function toonMaterial(opts) {
    var grad = ensureGradientMap();
    if (THREE.MeshToonMaterial && grad) {
      var o = {};
      for (var k in opts) o[k] = opts[k];
      o.gradientMap = grad;
      return new THREE.MeshToonMaterial(o);
    }
    if (THREE.MeshLambertMaterial) return new THREE.MeshLambertMaterial(opts);
    return new THREE.MeshStandardMaterial(opts);
  }

  // O terreno: um PlaneGeometry deformado pela MESMA heightAt() que todo mundo
  // consulta, colorido por VÉRTICE (baixo→alto + encosta vira pedra) e com o
  // material toon. Rebuild descarta o antigo (higiene de GPU).
  // Pedido de mexer no chão (aplainar, trilha, cratera). Teto: um "A cada quadro" com
  // "Aplainar" dentro empilharia milhares de pedidos (e reconstruções) por minuto.
  // O teto conta só os pedidos feitos DURANTE o jogo (o Ao iniciar monta o chão uma vez só).
  function pushTerrainMod(mod) {
    if (worldReady) {
      if (userTerrainMods >= TERRAIN_MODS_MAX) {
        warnOnce('terrain-mods-max', 'o chão já foi mexido ' + TERRAIN_MODS_MAX + ' vezes durante o jogo (o teto) — mexa no chão no Ao iniciar, que não tem esse teto');
        return false;
      }
      userTerrainMods++;
    }
    terrainMods.push(mod);
    // Depois do mundo pronto: só MARCA; o laço reconstrói uma vez no fim do quadro.
    if (worldReady) terrainDirty = true;
    return true;
  }

  function rebuildDirtyTerrain() {
    if (!terrainDirty || !scene) return;
    terrainDirty = false;
    buildTerrain();
    if (grassMat) buildGrassHeightTex();
    if (waterMat) buildWaterFoamTex();
  }

  function buildTerrain() {
    if (importedScene) return;
    if (!scene) return;
    terrainDirty = false;
    if (terrainMesh) {
      try {
        scene.remove(terrainMesh);
        if (terrainMesh.geometry && terrainMesh.geometry.dispose) terrainMesh.geometry.dispose();
        if (terrainMesh.material && terrainMesh.material.dispose) terrainMesh.material.dispose();
      } catch (e) {}
      terrainMesh = null;
    }
    var st = styleOf();
    var spacing = Math.max(0.75, Math.min(2, terrainCfg.smooth * 0.25));
    var detail = 0.75 + Math.sqrt(Math.max(0, terrainCfg.hills) / 10);
    var maxSeg = renderBudget.isLight() ? 160 : 320;
    var SEG = Math.max(64, Math.min(maxSeg, Math.ceil((config.world / spacing) * detail)));
    var geo = new THREE.PlaneGeometry(config.world, config.world, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    var values = new Float32Array(pos.count);
    var i;
    for (i = 0; i < pos.count; i++) {
      var sampled = analyticHeightAt(pos.getX(i), pos.getZ(i));
      values[i] = sampled;
      pos.setY(i, sampled);
    }
    terrainField = { seg: SEG, world: config.world, values: values };
    geo.computeVertexNormals();
    // Cores por vértice: mistura baixo→alto pela altura; encosta puxa p/ pedra.
    var low = new THREE.Color(st.low);
    var high = new THREE.Color(st.high);
    var rock = new THREE.Color(st.rock);
    var tmp = new THREE.Color();
    var norm = geo.attributes.normal;
    var colors = new Float32Array(pos.count * 3);
    var span = Math.max(1, terrainCfg.hills * 1.15);
    for (i = 0; i < pos.count; i++) {
      var t = clamp((pos.getY(i) / span + 1) / 2, 0, 1);
      tmp.copy(low).lerp(high, t);
      var ny = norm.getY(i);
      var rockK = smoothstep(0.86, 0.62, ny);
      if (rockK > 0) tmp.lerp(rock, rockK);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    var mat = toonMaterial({ vertexColors: true });
    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
  }

  // ---- Carrinho (visual + física arcade na unha) ----

  function carStyleOf() {
    return CAR_STYLES[(carCfg && carCfg.style) || 'passeio'] || CAR_STYLES.passeio;
  }

  // ---- R12: pool de festa (confete/fogos), tornado, estação, nuvens, raio ----

  function ensureParty() {
    if (partyPts || !scene) return;
    partyGeo = new THREE.BufferGeometry();
    var pos = new Float32Array(PARTY_N * 3);
    var col = new Float32Array(PARTY_N * 3);
    for (var i = 0; i < PARTY_N; i++) pos[i * 3 + 1] = -9999;
    partyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    partyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var mat = new THREE.PointsMaterial({
      size: 0.5, vertexColors: true, sizeAttenuation: true,
      transparent: true, opacity: 0.95, depthWrite: false
    });
    var tex = ensureSpriteTex();
    if (tex) mat.map = tex;
    partyPts = new THREE.Points(partyGeo, mat);
    partyPts.frustumCulled = false;
    scene.add(partyPts);
    partyState = [];
    for (var j = 0; j < PARTY_N; j++) {
      partyState.push({ x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0, age: 0, ttl: 0, g: 6, flut: 0 });
    }
  }

  var _partyColor = null;
  function spawnParty(x, y, z, vx, vy, vz, ttl, g, flut, colorHex) {
    if (!partyState) return;
    var i = partyIdx;
    partyIdx = (partyIdx + 1) % PARTY_N;
    var p = partyState[i];
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.age = 0; p.ttl = ttl; p.g = g; p.flut = flut;
    var col = partyGeo.getAttribute('color');
    var c = _partyColor || (_partyColor = new THREE.Color());
    c.set(colorHex);
    col.setXYZ(i, c.r, c.g, c.b);
    col.needsUpdate = true;
  }

  // Onde está o jogador ATIVO. Devolve SEMPRE o mesmo objeto (zero alocação por quadro):
  // quem chama lê x/y/z na hora ou copia para variáveis locais; ninguém guarda a referência.
  var _pxz = { x: 0, y: 0, z: 0 };
  function playerXZ() {
    var s = personCfg && !driving && personState ? personState
      : driving && activeVehicle === 'boat' && boatState ? boatState
      : carState || boatState;
    if (s) {
      _pxz.x = s.x;
      _pxz.y = s.y;
      _pxz.z = s.z;
    } else {
      _pxz.x = 0;
      _pxz.y = heightAt(0, 0);
      _pxz.z = 0;
    }
    return _pxz;
  }

  // O "jogador ativo" que a câmera segue: a pé, no barco OU no carrinho.
  function focusState() {
    if (personCfg && !driving && personState) return personState;
    if (driving && activeVehicle === 'boat' && boatState) return boatState;
    return carState;
  }

  function confettiBurst() {
    ensureParty();
    if (!partyState) return;
    var p = playerXZ();
    for (var i = 0; i < 90; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 1 + Math.random() * 3;
      spawnParty(
        p.x + (Math.random() - 0.5) * 2, p.y + 5 + Math.random() * 2, p.z + (Math.random() - 0.5) * 2,
        Math.cos(a) * sp, 1 + Math.random() * 2.5, Math.sin(a) * sp,
        2.4, 4.5, 1, PARTY_COLORS[i % PARTY_COLORS.length]
      );
    }
  }

  function fireworksLaunch() {
    ensureParty();
    if (!partyState) return;
    var p = playerXZ();
    var fx = p.x + (Math.random() - 0.5) * 26;
    var fz = p.z - 14 - Math.random() * 14;
    fwRockets.push({ x: fx, z: fz, y: heightAt(fx, fz) + 1, peak: 20 + Math.random() * 10, cd: 0 });
    beep(988, 0.12);
  }

  function burstAt(x, y, z) {
    var colorHex = PARTY_COLORS[Math.floor(Math.random() * PARTY_COLORS.length)];
    for (var i = 0; i < 80; i++) {
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      var sp = 6 + Math.random() * 4;
      spawnParty(
        x, y, z,
        Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp,
        1.6, 5, 0, colorHex
      );
    }
    beep(65, 0.35);
    _shakeT = Math.max(_shakeT, 0.15);
    _shakeAmp = Math.max(_shakeAmp, 0.08);
  }

  function stepParty(dt) {
    // Foguetes dos fogos sobem soltando um rastro; no pico, explodem em esfera.
    for (var r = fwRockets.length - 1; r >= 0; r--) {
      var rk = fwRockets[r];
      rk.y += 26 * dt;
      rk.cd -= dt;
      if (rk.cd <= 0 && partyState) {
        rk.cd = 0.03;
        spawnParty(rk.x, rk.y, rk.z, 0, -1, 0, 0.5, 2, 0, '#fde68a');
      }
      if (rk.y >= rk.peak) {
        burstAt(rk.x, rk.y, rk.z);
        fwRockets.splice(r, 1);
      }
    }
    if (!partyState) return;
    var pos = partyGeo.getAttribute('position');
    var any = false;
    for (var i = 0; i < PARTY_N; i++) {
      var p = partyState[i];
      if (p.ttl <= 0) continue;
      p.age += dt;
      if (p.age >= p.ttl) {
        p.ttl = 0;
        pos.setXYZ(i, 0, -9999, 0);
        any = true;
        continue;
      }
      p.vy -= p.g * dt;
      p.x += p.vx * dt + (p.flut ? Math.sin((p.age + i) * 7) * 0.8 * dt : 0);
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      pos.setXYZ(i, p.x, p.y, p.z);
      any = true;
    }
    if (any) pos.needsUpdate = true;
  }

  // Tornado: 3 cilindros girando que passeiam por waypoints e SUGAM o carrinho.
  function startTornado(secs) {
    if (!scene) {
      warn('use "Soltar um tornado" depois do "Começar o passeio"');
      return;
    }
    var ttl = clamp(num(secs, 15), 3, 60);
    if (tornadoState) {
      tornadoState.ttl = ttl;
      return;
    }
    var group = new THREE.Group();
    var cyls = [];
    var mats = [];
    var spec = [
      { r1: 0.9, r2: 1.8, h: 5, y: 2.5 },
      { r1: 1.8, r2: 3.0, h: 6, y: 8 },
      { r1: 3.0, r2: 4.4, h: 7, y: 14.5 }
    ];
    for (var i = 0; i < spec.length; i++) {
      var s = spec[i];
      var m = new THREE.MeshBasicMaterial({ color: '#64748b', transparent: true, opacity: 0.34, depthWrite: false });
      var cyl = new THREE.Mesh(new THREE.CylinderGeometry(s.r1, s.r2, s.h, 10, 1, true), m);
      cyl.position.y = s.y;
      group.add(cyl);
      cyls.push(cyl);
      mats.push(m);
    }
    var p = playerXZ();
    var tx = p.x + 24;
    var tz = p.z + 10;
    group.position.set(tx, heightAt(tx, tz), tz);
    scene.add(group);
    tornadoState = { group: group, cyls: cyls, mats: mats, ttl: ttl, x: tx, z: tz, tx: tx, tz: tz, flingCd: 0 };
  }

  function stepTornado(dt) {
    if (!tornadoState) return;
    var t = tornadoState;
    t.ttl -= dt;
    for (var i = 0; i < t.cyls.length; i++) {
      t.cyls[i].rotation.y += (3.4 - i * 0.8) * dt;
    }
    // Passeia por waypoints dentro do mundo.
    var ddx = t.tx - t.x;
    var ddz = t.tz - t.z;
    var d = Math.sqrt(ddx * ddx + ddz * ddz);
    if (d < 3) {
      var lim = config.world / 2 - 12;
      t.tx = (Math.random() * 2 - 1) * lim;
      t.tz = (Math.random() * 2 - 1) * lim;
    } else {
      t.x += (ddx / d) * 7 * dt;
      t.z += (ddz / d) * 7 * dt;
    }
    t.group.position.set(t.x, heightAt(t.x, t.z), t.z);
    // Sucção: perto puxa o JOGADOR ATIVO; MUITO perto arremessa pro alto (uma vez).
    t.flingCd -= dt;
    var tp = focusState();
    if (tp) {
      var cdx = t.x - tp.x;
      var cdz = t.z - tp.z;
      var cd = Math.sqrt(cdx * cdx + cdz * cdz);
      if (cd < 9 && cd > 0.01) {
        tp.x += (cdx / cd) * 8 * dt;
        tp.z += (cdz / cd) * 8 * dt;
      }
      if (cd < 3 && t.flingCd <= 0) {
        t.flingCd = 1.5;
        // O barco só balança (não voa); a pé e de carrinho, pro alto!
        if (tp !== boatState) {
          tp.vy = 15;
          tp.airborne = true;
        }
        if (tp === carState) carState.pitchV += 2.5;
        _shakeT = Math.max(_shakeT, 0.5);
        _shakeAmp = Math.max(_shakeAmp, 0.35);
      }
    }
    // Última hora: esmaece e vai embora.
    if (t.ttl < 1) {
      for (var mi = 0; mi < t.mats.length; mi++) t.mats[mi].opacity = 0.34 * Math.max(0, t.ttl);
    }
    if (t.ttl <= 0) {
      try {
        scene.remove(t.group);
        for (var ci = 0; ci < t.cyls.length; ci++) {
          t.cyls[ci].geometry.dispose();
          t.mats[ci].dispose();
        }
      } catch (e) {}
      tornadoState = null;
    }
  }

  // Estações: recolorem as COPAS (materiais compartilhados) e a grama (uniforms).
  var LEAF_KEYS = ['#3e8f3e', '#57a344', '#2d6a34', '#357c3c', '#3f8f46'];
  var SEASONS = {
    primavera: { leaves: ['#55b055', '#74c463', '#3f8d4b', '#4da457', '#58b862'], grass: ['#3f7c2f', '#68b04a'], weather: null },
    verao: { leaves: null, grass: null, weather: null },
    outono: { leaves: ['#d97706', '#ea9a3c', '#b45309', '#c2620e', '#a16207'], grass: ['#8a5a1f', '#c98a2e'], weather: 'folhas' },
    inverno: { leaves: ['#e5e7eb', '#f3f4f6', '#cbd5e1', '#dbe3ec', '#eef1f5'], grass: ['#9fb2c4', '#dbe4ee'], weather: 'neve' }
  };

  function applySeason() {
    if (!seasonName || !worldReady) return;
    var sz = SEASONS[seasonName];
    if (!sz) return;
    // Guarda os originais UMA vez (p/ o verão restaurar).
    if (!_seasonOrig) {
      _seasonOrig = { leaves: {}, grass: null };
      for (var k = 0; k < LEAF_KEYS.length; k++) {
        var key = LEAF_KEYS[k];
        if (speciesMats && speciesMats[key]) _seasonOrig.leaves[key] = '#' + speciesMats[key].color.getHexString();
      }
      if (grassMat && grassMat.uniforms.uColorA) {
        _seasonOrig.grass = [
          grassMat.uniforms.uColorA.value.clone(),
          grassMat.uniforms.uColorB.value.clone()
        ];
      }
    }
    for (var i = 0; i < LEAF_KEYS.length; i++) {
      var lk = LEAF_KEYS[i];
      if (!speciesMats || !speciesMats[lk]) continue;
      var target = sz.leaves ? sz.leaves[i] : (_seasonOrig.leaves[lk] || lk);
      try { speciesMats[lk].color.set(target); } catch (e) {}
    }
    if (grassMat && grassMat.uniforms.uColorA) {
      if (sz.grass) {
        var ga = new THREE.Color(sz.grass[0]);
        var gb = new THREE.Color(sz.grass[1]);
        grassMat.uniforms.uColorA.value.set(ga.r, ga.g, ga.b);
        grassMat.uniforms.uColorB.value.set(gb.r, gb.g, gb.b);
      } else if (_seasonOrig.grass) {
        grassMat.uniforms.uColorA.value.copy(_seasonOrig.grass[0]);
        grassMat.uniforms.uColorB.value.copy(_seasonOrig.grass[1]);
      }
    }
    // Outono chove folhas, inverno neva — só se a criança não pediu outro clima.
    if (sz.weather && weatherKind === 'limpo') {
      weatherKind = sz.weather;
      buildWeather();
    }
  }

  // Nuvens: pontos GRANDES e moles lá no alto, derivando com o vento.
  var CLOUD_AMOUNTS = { nenhuma: 0, poucas: 10, muitas: 26 };

  function buildClouds() {
    if (cloudsPts) {
      try {
        scene.remove(cloudsPts.mesh);
        cloudsPts.geo.dispose();
        cloudsPts.mat.dispose();
      } catch (e) {}
      cloudsPts = null;
    }
    var n = CLOUD_AMOUNTS[cloudsAmount] || 0;
    if (!scene || n <= 0) return;
    var rng = mulberry(777);
    var pos = new Float32Array(n * 3);
    var lim = config.world * 0.9;
    for (var i = 0; i < n; i++) {
      pos[i * 3] = (rng() * 2 - 1) * lim;
      pos[i * 3 + 1] = 55 + rng() * 30;
      pos[i * 3 + 2] = (rng() * 2 - 1) * lim;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      color: '#ffffff', size: 34, sizeAttenuation: true,
      transparent: true, opacity: 0.5, depthWrite: false
    });
    var tex = ensureSpriteTex();
    if (tex) mat.map = tex;
    var mesh = new THREE.Points(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    cloudsPts = { mesh: mesh, geo: geo, mat: mat, pos: pos, n: n };
  }

  function stepClouds(dt) {
    if (!cloudsPts) return;
    // As nuvens seguem o JOGADOR ATIVO (a pé ou de barco também), não o carro parado.
    var cx = playerXZ().x;
    var lim = config.world * 0.95;
    for (var i = 0; i < cloudsPts.n; i++) {
      var ix = i * 3;
      cloudsPts.pos[ix] += (1.2 + wind * 2.4) * dt;
      if (cloudsPts.pos[ix] > cx + lim) cloudsPts.pos[ix] -= lim * 2;
    }
    cloudsPts.geo.attributes.position.needsUpdate = true;
  }

  // Tempestade: raio em zigue-zague + clarão + trovão atrasado pela distância.
  function ensureBolt() {
    if (boltLine || !scene) return;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 2 * 3), 3));
    var mat = new THREE.LineBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.95 });
    boltLine = new THREE.LineSegments(geo, mat);
    boltLine.frustumCulled = false;
    boltLine.visible = false;
    scene.add(boltLine);
  }

  function strikeBolt() {
    ensureBolt();
    if (!boltLine) return;
    var p = playerXZ();
    var sx = p.x + (Math.random() * 2 - 1) * 46;
    var sz2 = p.z + (Math.random() * 2 - 1) * 46;
    var pos = boltLine.geometry.getAttribute('position');
    var x = sx;
    var y = 44;
    var z = sz2;
    for (var i = 0; i < 9; i++) {
      var nx = x + (Math.random() - 0.5) * 4;
      var ny = y - (44 - heightAt(sx, sz2)) / 9;
      var nz = z + (Math.random() - 0.5) * 4;
      pos.setXYZ(i * 2, x, y, z);
      pos.setXYZ(i * 2 + 1, nx, ny, nz);
      x = nx; y = ny; z = nz;
    }
    pos.needsUpdate = true;
    boltLine.visible = true;
    boltT = 0.22;
    // Clarão (DOM) + trovão atrasado pela distância (som viaja ~340 m/s; aqui
    // dividimos por menos p/ a criança LIGAR o raio ao barulho).
    if (frameEl) {
      if (!flashEl) {
        flashEl = document.createElement('div');
        flashEl.setAttribute('style', 'position:absolute;inset:0;background:#ffffff;opacity:0;pointer-events:none;z-index:6;');
        frameEl.appendChild(flashEl);
      }
      flashEl.style.opacity = '0.7';
    }
    var dx = sx - p.x;
    var dz = sz2 - p.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    thunderQueue.push({ t: 0.15 + dist / 90 });
    // Raio EM CIMA do carrinho: chacoalha e liga a câmera lenta um instante.
    if (dist < 7 && carState) {
      carState.pitchV += 2.2;
      _shakeT = Math.max(_shakeT, 0.6);
      _shakeAmp = Math.max(_shakeAmp, 0.4);
      timeScale = 0.35;
    }
  }

  function stepStorm(dt) {
    if (boltT > 0) {
      boltT -= dt;
      if (boltT <= 0 && boltLine) boltLine.visible = false;
    }
    if (flashEl) {
      var op = parseFloat(flashEl.style.opacity || '0');
      if (op > 0) flashEl.style.opacity = String(Math.max(0, op - dt * 3));
    }
    for (var i = thunderQueue.length - 1; i >= 0; i--) {
      thunderQueue[i].t -= dt;
      if (thunderQueue[i].t <= 0) {
        beep(52, 0.5);
        beep(38, 0.7);
        thunderQueue.splice(i, 1);
      }
    }
    if (weatherKind !== 'tempestade' || !worldReady) return;
    stormT -= dt;
    if (stormT <= 0) {
      stormT = 4 + Math.random() * 5;
      strikeBolt();
    }
  }

  // ---- R19: conquistas (shim), minimapa/teleporte, pódio, recados-chama ----

  function shimGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function shimSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) {}
  }

  function giveAchievement(name) {
    var nm = text(name, '');
    if (!nm) return;
    var key = 'szw3d:ach:' + nm;
    // já tem — conquista é para sempre
    if (shimGet(key)) return;
    shimSet(key, '1');
    if (frameEl) {
      if (!achToastEl) {
        achToastEl = hudPanel('top-right', 'conquista');
        if (achToastEl) achToastEl.setAttribute('style', 'background:#fbbf24;color:#3b2900;font-size:16px;text-shadow:none;box-shadow:0 4px 14px rgba(0,0,0,.35);display:none');
      }
    }
    if (achToastEl) {
      achToastEl.textContent = '🏆 Conquista: ' + nm;
      achToastEl.style.display = 'block';
      _achToastUntil = playTime + 3;
    }
    confettiBurst();
    beep(988, 0.1);
    beep(1319, 0.16);
    var hooks = achievementHooks[nm] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-ach-' + nm, 'erro no "Quando ganhar a conquista"', e);
      }
    }
  }
  var _achToastUntil = 0;

  function stepAchToast() {
    if (achToastEl && achToastEl.style.display === 'block' && playTime > _achToastUntil) {
      achToastEl.style.display = 'none';
    }
  }

  // Minimapa: canvas pequeno sempre + mapa GRANDE no M (dots; clique teleporta).
  function ensureMinimap() {
    if (minimapEl || !frameEl) return;
    var holder = hudPanel('bottom-right', 'minimapa');
    if (!holder) return;
    holder.setAttribute('style', 'padding:0;background:none;line-height:0');
    minimapEl = document.createElement('canvas');
    minimapEl.width = 140;
    minimapEl.height = 140;
    minimapEl.setAttribute('style', 'width:140px;height:140px;border-radius:10px;pointer-events:none;opacity:.92;');
    holder.appendChild(minimapEl);
  }

  function drawMapDots(g, size) {
    var st = styleOf();
    g.fillStyle = st.ground2 || '#3f6212';
    g.fillRect(0, 0, size, size);
    var half = config.world / 2;
    var toPx = function (wx) { return ((wx + half) / config.world) * size; };
    var dot = function (wx, wz, color, r) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(toPx(wx), toPx(wz), r, 0, Math.PI * 2);
      g.fill();
    };
    var i;
    if (waterCfg) {
      // Água aproximada: pinta células fundas (amostra 24×24 — barato).
      g.fillStyle = '#2b6cb0';
      var n2 = 24;
      var cell = size / n2;
      for (var gy = 0; gy < n2; gy++) {
        for (var gx = 0; gx < n2; gx++) {
          var wx2 = (gx / (n2 - 1)) * config.world - half;
          var wz2 = (gy / (n2 - 1)) * config.world - half;
          if (heightAt(wx2, wz2) < waterCfg.y - 0.2) g.fillRect(gx * cell, gy * cell, cell + 1, cell + 1);
        }
      }
    }
    if (cityGraph) {
      // As ruas da cidadezinha: anel + 4 raios em traço cinza.
      g.strokeStyle = '#6b7280';
      g.lineWidth = Math.max(2, size * 0.022);
      g.beginPath();
      g.arc(toPx(cityGraph.cx), toPx(cityGraph.cz), (cityGraph.ringR / config.world) * size, 0, Math.PI * 2);
      g.stroke();
      for (i = 0; i < cityGraph.entries.length; i++) {
        var en = cityGraph.entries[i];
        g.beginPath();
        g.moveTo(toPx(cityGraph.cx + Math.cos(en.ang) * cityGraph.plazaR), toPx(cityGraph.cz + Math.sin(en.ang) * cityGraph.plazaR));
        g.lineTo(toPx(cityGraph.cx + Math.cos(en.ang) * cityGraph.ringR), toPx(cityGraph.cz + Math.sin(en.ang) * cityGraph.ringR));
        g.stroke();
      }
      dot(cityGraph.cx, cityGraph.cz, '#d9c9a3', 3);
    }
    for (i = 0; i < points.length; i++) dot(points[i].x, points[i].z, '#22d3ee', 3);
    for (i = 0; i < npcs.length; i++) dot(npcs[i].x, npcs[i].z, '#f97316', 3);
    for (i = 0; i < lighthouses.length; i++) dot(lighthouses[i].x, lighthouses[i].z, '#f8fafc', 4);
    if (race) {
      for (i = 0; i < race.checkpoints.length; i++) {
        dot(race.checkpoints[i].x, race.checkpoints[i].z, '#4ade80', 3);
      }
    }
    // O jogador: seta triangular apontando o rumo.
    var p = playerXZ();
    var fsY = focusState() ? focusState().yaw : 0;
    var px = toPx(p.x);
    var pz = toPx(p.z);
    g.fillStyle = '#fde68a';
    g.save();
    g.translate(px, pz);
    g.rotate(Math.atan2(Math.sin(fsY), Math.cos(fsY)) * 0 + -fsY);
    g.beginPath();
    g.moveTo(0, -7);
    g.lineTo(5, 6);
    g.lineTo(-5, 6);
    g.closePath();
    g.fill();
    g.restore();
  }

  function stepMinimap(dt) {
    stepAchToast();
    if (minimapMode === 'off') return;
    ensureMinimap();
    if (!minimapEl) return;
    // Tecla M: abre/fecha o mapa GRANDE. Lida a TODO quadro: depois do respiro do desenho abaixo,
    // só valia o aperto que caísse no quadro do redesenho (1 em cada ~5).
    if (isJust('m')) toggleBigMap();
    _mapT -= dt;
    if (_mapT > 0) return;
    _mapT = 0.15;
    var g = minimapEl.getContext('2d');
    if (g) drawMapDots(g, 140);
  }

  function toggleBigMap() {
    if (bigMapEl) {
      if (bigMapEl.firstChild) unlisten(bigMapEl.firstChild);
      try { frameEl.removeChild(bigMapEl); } catch (e) {}
      bigMapEl = null;
      return;
    }
    if (!frameEl) return;
    bigMapEl = document.createElement('div');
    bigMapEl.setAttribute('style', 'position:absolute;inset:0;background:rgba(2,6,23,.66);display:flex;align-items:center;justify-content:center;z-index:10;');
    var cv = document.createElement('canvas');
    cv.width = 420;
    cv.height = 420;
    cv.setAttribute('style', 'width:min(78%,420px);height:auto;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.5);cursor:' + (minimapMode === 'teleporte' ? 'crosshair' : 'default') + ';');
    bigMapEl.appendChild(cv);
    var hint = document.createElement('div');
    hint.setAttribute('style', 'position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#e2e8f0;font:700 14px var(--sz-game-ui-font);');
    hint.textContent = minimapMode === 'teleporte' ? 'Clique para TELEPORTAR · M fecha' : 'M fecha';
    bigMapEl.appendChild(hint);
    frameEl.appendChild(bigMapEl);
    var g = cv.getContext('2d');
    if (g) drawMapDots(g, 420);
    if (minimapMode === 'teleporte') {
      listen(cv, 'pointerdown', function (ev) {
        if (_hostPaused || _hostPlayer) return;
        var rect = cv.getBoundingClientRect();
        var half = config.world / 2;
        var wx = ((ev.clientX - rect.left) / rect.width) * config.world - half;
        var wz = ((ev.clientY - rect.top) / rect.height) * config.world - half;
        // Leva o JOGADOR ATIVO (a pé, de carro ou de barco). O barco só vai para a água.
        var me = focusState();
        if (!me) return;
        if (me === boatState && !(waterCfg && heightAt(wx, wz) < waterCfg.y - 0.35)) {
          hint.textContent = 'O barco só vai para a água · M fecha';
          return;
        }
        me.x = wx;
        me.z = wz;
        if (me !== boatState) me.y = heightAtDrive(wx, wz, null);
        me.speed = 0;
        camSnap = true;
        toggleBigMap();
      });
    }
  }

  // Pódio local: 3 iniciais no fim da corrida; top-5 no shim; P reabre a tabela.
  function podiumList() {
    var raw = shimGet('szw3d:podium');
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      return arr && arr.length ? arr : [];
    } catch (e) { return []; }
  }

  function openPodiumEntry(ms) {
    if (!frameEl || podiumEntry) return;
    _lastRaceMs = ms;
    var el = document.createElement('div');
    el.setAttribute('style', 'position:absolute;inset:0;background:rgba(2,6,23,.7);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:11;color:#f8fafc;font:800 20px var(--sz-game-ui-font);');
    el.innerHTML = '';
    var title = document.createElement('div');
    title.textContent = '🏁 Suas iniciais (setas mudam, E confirma)';
    title.style.font = '800 17px var(--sz-game-ui-font)';
    el.appendChild(title);
    var row = document.createElement('div');
    row.setAttribute('style', 'display:flex;gap:12px;font:900 44px var(--sz-game-ui-font);');
    el.appendChild(row);
    frameEl.appendChild(el);
    podiumEntry = { el: el, row: row, slots: [0, 0, 0], idx: 0 };
    renderPodiumSlots();
    keys = {};
  }

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function renderPodiumSlots() {
    if (!podiumEntry) return;
    var html = '';
    for (var i = 0; i < 3; i++) {
      var ch = LETTERS.charAt(podiumEntry.slots[i]);
      html += '<span style="padding:4px 12px;border-radius:10px;background:' + (i === podiumEntry.idx ? '#22d3ee' : 'rgba(255,255,255,.12)') + ';color:' + (i === podiumEntry.idx ? '#04252b' : '#f8fafc') + ';">' + ch + '</span>';
    }
    podiumEntry.row.innerHTML = html;
  }

  function stepPodium() {
    if (!podiumEntry) return;
    if (isJust('arrowleft') || isJust('a')) podiumEntry.idx = (podiumEntry.idx + 2) % 3;
    if (isJust('arrowright') || isJust('d')) podiumEntry.idx = (podiumEntry.idx + 1) % 3;
    if (isJust('arrowup') || isJust('w')) podiumEntry.slots[podiumEntry.idx] = (podiumEntry.slots[podiumEntry.idx] + 1) % 26;
    if (isJust('arrowdown') || isJust('s')) podiumEntry.slots[podiumEntry.idx] = (podiumEntry.slots[podiumEntry.idx] + 25) % 26;
    renderPodiumSlots();
    if (isJust('e') || isJust('enter')) {
      var ini = LETTERS.charAt(podiumEntry.slots[0]) + LETTERS.charAt(podiumEntry.slots[1]) + LETTERS.charAt(podiumEntry.slots[2]);
      var list = podiumList();
      list.push({ ini: ini, ms: _lastRaceMs });
      list.sort(function (a, b) { return a.ms - b.ms; });
      list = list.slice(0, 5);
      shimSet('szw3d:podium', JSON.stringify(list));
      try { frameEl.removeChild(podiumEntry.el); } catch (e) {}
      podiumEntry = null;
      showPodiumTable();
    }
    // Engole o teclado enquanto digita (o carrinho não anda).
    keys = {};
    justPressed = {};
  }

  function fmtMs(ms) {
    var s = Math.floor(ms / 1000);
    var mm = Math.floor(s / 60);
    var ss = s % 60;
    var mmm = Math.floor(ms % 1000);
    return mm + ':' + (ss < 10 ? '0' : '') + ss + '.' + (mmm < 100 ? (mmm < 10 ? '00' : '0') : '') + mmm;
  }

  function showPodiumTable() {
    if (!frameEl) return;
    var list = podiumList();
    var el = document.createElement('div');
    el.setAttribute('style', 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);min-width:230px;padding:14px 20px;border-radius:16px;background:rgba(2,6,23,.85);color:#f8fafc;font:700 16px var(--sz-game-ui-font);z-index:11;text-align:center;');
    var html = '<div style="font-size:19px;margin-bottom:8px;">🏆 Pódio</div>';
    if (!list.length) html += '<div>Ninguém correu ainda!</div>';
    for (var i = 0; i < list.length; i++) {
      html += '<div>' + (i + 1) + 'º ' + list[i].ini + ' — ' + fmtMs(list[i].ms) + '</div>';
    }
    el.innerHTML = html;
    frameEl.appendChild(el);
    setTimeout(function () {
      try { frameEl.removeChild(el); } catch (e) {}
    }, 3200);
  }

  // Recados-chama: uma chaminha 🔥 com um texto; E lê (balão do say).
  function addFlame(x, z, textStr, persist) {
    if (!scene) return;
    var cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    var g = cv.getContext('2d');
    if (g) {
      g.font = '46px ' + _szGameUIFont;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('🔥', 32, 36);
    }
    var tex = new THREE.CanvasTexture(cv);
    if (!THREE.Sprite || !THREE.SpriteMaterial) return;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
    sp.scale.set(1.4, 1.4, 1);
    var fx = num(x, 0);
    var fz = num(z, 0);
    sp.position.set(fx, heightAtDrive(fx, fz, null) + 1, fz);
    scene.add(sp);
    var msg = text(textStr, '...');
    flames.push({ sprite: sp, x: fx, z: fz, text: msg });
    extraInteract.push({
      x: fx, z: fz, r: 2.4, label: 'E: ler', prio: 0,
      promptY: heightAtDrive(fx, fz, null) + 2.2,
      fire: function () { showSay(msg, 4); }
    });
    if (persist) {
      var raw = shimGet('szw3d:whispers');
      var list = [];
      try { list = raw ? JSON.parse(raw) : []; } catch (e) { list = []; }
      list.push({ x: fx, z: fz, text: msg });
      if (list.length > 20) list = list.slice(list.length - 20);
      shimSet('szw3d:whispers', JSON.stringify(list));
    }
  }

  function openWhisperInput() {
    if (!frameEl || whisperInput) return;
    var el = document.createElement('div');
    el.setAttribute('style', 'position:absolute;inset:0;background:rgba(2,6,23,.7);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;z-index:11;');
    var lbl = document.createElement('div');
    lbl.textContent = '🔥 Deixe seu recado (Enter salva, Esc cancela)';
    lbl.setAttribute('style', 'color:#f8fafc;font:800 16px var(--sz-game-ui-font);');
    el.appendChild(lbl);
    var input = document.createElement('input');
    input.setAttribute('maxlength', '80');
    input.setAttribute('style', 'width:min(70%,340px);padding:10px 14px;border-radius:12px;border:none;font:700 16px var(--sz-game-ui-font);');
    el.appendChild(input);
    frameEl.appendChild(el);
    whisperInput = { el: el, input: input };
    keys = {};
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
    listen(input, 'keydown', function (ev) {
      ev.stopPropagation();
      if (_hostPaused) return;
      if (ev.key === 'Enter') {
        var msg = String(input.value || '').trim();
        closeWhisperInput();
        if (msg && whisperCornerAt) {
          addFlame(
            whisperCornerAt.x + (Math.random() * 2 - 1) * 4,
            whisperCornerAt.z + 2 + Math.random() * 3,
            msg,
            true
          );
        }
      } else if (ev.key === 'Escape') {
        closeWhisperInput();
      }
    });
  }

  function closeWhisperInput() {
    if (!whisperInput) return;
    try { frameEl.removeChild(whisperInput.el); } catch (e) {}
    whisperInput = null;
    keys = {};
  }

  function buildWhisperCorner(x, z) {
    whisperCornerAt = { x: num(x, 0), z: num(z, 0) };
    buildTotemText(whisperCornerAt.x, whisperCornerAt.z, 'Recados', 'aperte E e escreva');
    extraInteract.push({
      x: whisperCornerAt.x, z: whisperCornerAt.z, r: 3, label: 'E: escrever', prio: 1,
      promptY: heightAtDrive(whisperCornerAt.x, whisperCornerAt.z, null) + 2.6,
      fire: openWhisperInput
    });
    // Reconstrói as chamas salvas neste projeto.
    var raw = shimGet('szw3d:whispers');
    if (raw) {
      try {
        var list = JSON.parse(raw);
        for (var i = 0; i < list.length; i++) addFlame(list[i].x, list[i].z, list[i].text, false);
      } catch (e) {}
    }
  }

  function stepFlames() {
    for (var i = 0; i < flames.length; i++) {
      var f2 = flames[i];
      f2.sprite.position.y = heightAtDrive(f2.x, f2.z, null) + 1 + Math.sin(playTime * 3 + i) * 0.12;
    }
  }


  // ---- 🏆 Lote 10: coletáveis (procedurais, sem arquivo) ----
  var COLLECT_COLORS = { estrela: '#facc15', cristal: '#38bdf8', fruta: '#ef4444', chave: '#f59e0b', presente: '#a855f7' };
  function collectKind(kind) {
    if (!_collectKinds) _collectKinds = Object.create(null);
    var k = COLLECT_COLORS[kind] ? kind : 'estrela';
    if (_collectKinds[k]) return _collectKinds[k];
    var mat = toon(COLLECT_COLORS[k]);
    if (mat.emissive) { try { mat.emissive.set(COLLECT_COLORS[k]); mat.emissiveIntensity = 0.35; } catch (e) {} }
    var white = toon('#f8fafc');
    var green = toon('#22c55e');
    var parts = [];
    var add = function (geo, m, x, y, z) { parts.push({ geo: geo, mat: m, x: x, y: y, z: z }); };
    if (k === 'estrela' && THREE.Shape && THREE.ExtrudeGeometry) {
      var sh = new THREE.Shape();
      for (var i = 0; i < 10; i++) {
        var a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        var r = i % 2 ? 0.22 : 0.5;
        if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      var star = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
      star.translate(0, 0, -0.08);
      add(star, mat, 0, 0, 0);
    } else if (k === 'cristal') {
      var oc = new THREE.OctahedronGeometry(0.42);
      oc.scale(0.7, 1.3, 0.7);
      add(oc, mat, 0, 0, 0);
    } else if (k === 'fruta') {
      add(new THREE.SphereGeometry(0.36, 12, 10), mat, 0, 0, 0);
      add(new THREE.BoxGeometry(0.06, 0.2, 0.06), green, 0, 0.42, 0);
    } else if (k === 'chave') {
      add(new THREE.TorusGeometry(0.2, 0.07, 8, 16), mat, 0, 0.28, 0);
      add(new THREE.BoxGeometry(0.1, 0.55, 0.08), mat, 0, -0.15, 0);
      add(new THREE.BoxGeometry(0.18, 0.08, 0.08), mat, 0.12, -0.36, 0);
    } else {
      add(new THREE.BoxGeometry(0.6, 0.5, 0.6), mat, 0, 0, 0);
      add(new THREE.BoxGeometry(0.64, 0.54, 0.12), white, 0, 0, 0);
      add(new THREE.BoxGeometry(0.12, 0.54, 0.64), white, 0, 0, 0);
    }
    _collectKinds[k] = { parts: parts };
    return _collectKinds[k];
  }
  function makeCollectibleMesh(kind) {
    var spec = collectKind(kind);
    var g = new THREE.Group();
    for (var i = 0; i < spec.parts.length; i++) {
      var pt = spec.parts[i];
      var m = new THREE.Mesh(pt.geo, pt.mat);
      m.position.set(pt.x, pt.y, pt.z);
      m.castShadow = true;
      g.add(m);
    }
    return g;
  }
  function addCollectibles(rec, live) {
    if (!scene) return;
    var count = clamp(Math.floor(num(rec.n, 5)), 1, 64);
    var cx = num(rec.x, 0);
    var cz = num(rec.z, 0);
    var R = clamp(num(rec.r, 20), 0, 200);
    var lim = config.world / 2 - 2;
    var rng = mulberry(4242 + collectibles.length * 7 + count);
    for (var i = 0; i < count; i++) {
      if (collectibles.length >= COLLECTIBLES_MAX) {
        warnOnce('collectibles-max', 'muitos coletáveis (teto ' + COLLECTIBLES_MAX + ')');
        return;
      }
      var ang = (i / count) * Math.PI * 2 + rng() * 0.6;
      var rad = count === 1 ? 0 : (0.3 + rng() * 0.7) * R;
      var x = clamp(cx + Math.cos(ang) * rad, -lim, lim);
      var z = clamp(cz + Math.sin(ang) * rad, -lim, lim);
      var gy = heightAtDrive(x, z, null);
      if (waterCfg && gy < waterCfg.y) gy = waterCfg.y;
      var mesh = makeCollectibleMesh(rec.item);
      mesh.position.set(x, gy + 1.1, z);
      ensureDecorGroup().add(mesh);
      collectibles.push({ name: text(rec.name, 'estrela'), kind: rec.item, x: x, z: z, y: gy + 1.1, mesh: mesh, taken: false, live: !!live, phase: rng() * 6 });
    }
  }
  // A geometria e o material são do TIPO (compartilhados): tirar um só solta a cópia.
  function dropCollectible(index) {
    var it = collectibles[index];
    if (it && it.mesh && it.mesh.parent) it.mesh.parent.remove(it.mesh);
    collectibles.splice(index, 1);
  }
  function stepCollectibles() {
    if (!collectibles.length) return;
    var p = playerXZ();
    _takenNow.length = 0;
    for (var i = 0; i < collectibles.length; i++) {
      var c = collectibles[i];
      if (c.taken) continue;
      c.mesh.position.y = c.y + Math.sin(playTime * 2.2 + c.phase) * 0.15;
      c.mesh.rotation.y = playTime * 2 + c.phase;
      var dx = p.x - c.x;
      var dz = p.z - c.z;
      var dy = p.y + 1 - c.y;
      if (dx * dx + dz * dz + dy * dy < 2.6) {
        c.taken = true;
        c.mesh.visible = false;
        _takenNow.push(c.name);
      }
    }
    for (var t = 0; t < _takenNow.length; t++) {
      beep(1175, 0.06);
      beep(1568, 0.09);
      var hooks = collectItemHooks[_takenNow[t]] || [];
      for (var h = 0; h < hooks.length; h++) {
        try { hooks[h](); } catch (e) {
          warnOnce('hook-item-' + _takenNow[t], 'erro no "Quando o jogador pegar um ' + _takenNow[t] + '"', e);
        }
      }
    }
  }

  // "Tirar … do mundo": amigo, ponto, área, coletáveis ou os ícones de um tipo.
  function removeNamed(name) {
    var nm = text(name, '');
    if (!nm) return;
    var found = 0;
    // O que é do Ao iniciar e sai DURANTE a partida fica anotado em _removedStart: o recomeçar
    // leve o traz de volta (o que nasceu no jogo, live, só sai).
    for (var a = npcs.length - 1; a >= 0; a--) {
      var na = npcs[a];
      if (na.name !== nm) continue;
      if (started && !na.live) _removedStart.push({ k: 'npc', a: [na.name, na.home.x, na.home.z, na.color, na.hat] });
      removeNpcAt(a);
      found++;
    }
    for (var b = points.length - 1; b >= 0; b--) {
      var pb = points[b];
      if (pb.name !== nm) continue;
      if (started) _removedStart.push({ k: 'point', a: [pb.name, pb.x, pb.z] });
      var pm = pb.marker;
      if (pm && pm.parent) pm.parent.remove(pm);
      disposeObjectTree(pm, false);
      points.splice(b, 1);
      found++;
    }
    for (var c = zones.length - 1; c >= 0; c--) {
      if (zones[c].name !== nm) continue;
      if (started) _removedStart.push({ k: 'zone', o: zones[c] });
      zones.splice(c, 1);
      found++;
    }
    for (var d = collectibles.length - 1; d >= 0; d--) {
      var cd = collectibles[d];
      if (cd.name !== nm) continue;
      // O do começo, tirado DURANTE a partida, só se esconde: o recomeçar o traz de volta.
      if (started && !cd.live) {
        cd.taken = true;
        if (cd.mesh) cd.mesh.visible = false;
      } else dropCollectible(d);
      found++;
    }
    for (var e = markers.length - 1; e >= 0; e--) {
      var me = markers[e];
      if (me.icon !== nm) continue;
      if (started && !me.live) _removedStart.push({ k: 'marker', a: [me.icon, me.x, me.z] });
      dropMarker(e);
      found++;
    }
    if (!found) warnOnce('remove-named-' + nm, 'não achei nada chamado "' + nm + '" no mundo');
  }
  function dropMarker(index) {
    var sp = markers[index].sprite;
    if (sp && sp.parent) sp.parent.remove(sp);
    disposeObjectTree(sp, true);
    markers.splice(index, 1);
  }
  function removeNpcAt(index) {
    var n = npcs[index];
    if (!n) return;
    disposeNpcBody(n);
    npcs.splice(index, 1);
    var at = extraInteract.indexOf(n.talk);
    if (at >= 0) extraInteract.splice(at, 1);
    if (npcBubble && npcBubble.name === n.name) npcBubble.el.style.display = 'none';
    // A pergunta dele fica sem dono: fecha (senão os botões 1/2 boiavam sem responder).
    if (npcChoice && npcChoice.name === n.name) closeNpcChoice();
  }

  // ---- 🧊 Lote 10: Molda no personagem, nos amigos, no carro e no "Pôr" ----
  // O modelo vai dentro de um "suporte" (holder): o fit põe o pé no chão (âncora floor) e o
  // tamanho em metros; o suporte é quem anda, gira e balança. Frente do Molda = +z, a mesma
  // do boneco montado e do carrinho.
  function modelBody(hit, mode, size) {
    var root = null;
    try { root = models.instantiate(hit, { shadows: 'cast' }); } catch (e) {
      warnOnce('model-body-' + hit.name, 'não consegui usar o modelo "' + hit.name + '"', e);
      return null;
    }
    if (!root) return null;
    var holder = new THREE.Group();
    holder.add(root);
    var fitted = mode === 'height'
      ? models.fit(root, hit, { mode: 'height', anchor: 'floor', height: size })
      : models.fit(root, hit, { mode: 'longest', anchor: 'floor', size: size });
    var anim = hit.clips && hit.clips.length ? models.animator(root, hit, { owner: 'o modelo "' + hit.name + '"' }) : null;
    return { holder: holder, root: root, anim: anim, fitted: fitted };
  }
  function disposeModelBody(m, seen) {
    if (!m) return;
    if (m.root && m.root.parent) m.root.parent.remove(m.root);
    models.disposeClone(m.root, m.anim, seen || new Set());
  }
  // Estado do corpo → clipe do "No … quando estiver …"; sem clipe, o balanço procedural.
  // Constantes do laço: o mapa vazio e as opções do play (o play só lê).
  var NO_ANIM_MAP = {};
  var ANIM_FADE = { fade: 0.25 };
  function stepModelAnim(m, map, state, dt, phase, vis) {
    if (!m) return;
    var clip = map[state] || (state === 'correndo' ? map.andando : '') || '';
    if (m.anim && clip && m.anim.play(clip, ANIM_FADE)) {
      m.anim.update(dt);
      m.holder.position.y = 0;
      m.holder.rotation.z = 0;
      return;
    }
    if (m.anim && m.anim.current()) m.anim.stop();
    m.holder.position.y = Math.abs(Math.sin(phase * 4)) * Math.min(0.08, vis * 0.025);
    m.holder.rotation.z = Math.sin(phase * 4) * Math.min(0.08, vis * 0.02);
  }
  function stepAnimatedModels(dt) {
    for (var i = 0; i < animatedModels.length; i++) animatedModels[i].anim.update(dt);
    models.stepFlipbooks(dt);
  }
  function loadBodyModel(cfg, onReady) {
    var hit = loadModel(cfg.name, function (m) {
      cfg.hit = m;
      if (m && worldReady && !disposed) onReady();
    });
    if (hit) cfg.hit = hit;
  }
  // Corpo de um amigo: o modelo do Molda (se pedido e já lido) ou o boneco montado.
  function npcBody(name, color, hat) {
    var cfg = modelCfg.npc[name];
    var built = cfg && cfg.hit ? modelBody(cfg.hit, 'height', cfg.size) : null;
    if (built) {
      var group = new THREE.Group();
      group.add(built.holder);
      return { group: group, parts: null, model: built };
    }
    var rig = makeRig(color, hat);
    return { group: rig.group, parts: rig.parts, model: null };
  }
  function disposeNpcBody(n) {
    if (n.group && n.group.parent) n.group.parent.remove(n.group);
    disposeModelBody(n.model);
    disposeObjectTree(n.group, true);
    n.model = null;
  }
  function rebuildNpcBody(n) {
    disposeNpcBody(n);
    var body = npcBody(n.name, n.color, n.hat);
    n.group = body.group;
    n.parts = body.parts;
    n.model = body.model;
    n.group.position.set(n.x, heightAtDrive(n.x, n.z, null), n.z);
    if (scene) scene.add(n.group);
  }
  // Céu 360°: os materiais toon/lambert não refletem o environment, então as LUZES pegam as
  // cores do céu (média de cima no ambiente, o ponto mais forte no sol).
  function applyHdrLights() {
    if (!_hdrLight) return;
    try {
      if (ambientLight) ambientLight.color.setRGB(_hdrLight.sky.r, _hdrLight.sky.g, _hdrLight.sky.b);
      if (sunLight) sunLight.color.setRGB(_hdrLight.sun.r, _hdrLight.sun.g, _hdrLight.sun.b);
    } catch (e) {}
  }

  // ---- R18: moedas colecionáveis, missões, marcadores e seta-guia ----

  function ensureCoins() {
    if (coinsIM || !scene) return;
    var geo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12);
    geo.rotateX(Math.PI / 2);
    coinsIM = new THREE.InstancedMesh(geo, toon('#fbbf24'), COINS_MAX);
    coinsIM.count = 0;
    coinsIM.frustumCulled = false;
    scene.add(coinsIM);
    coinStates = [];
  }

  function addCoin(x, z) {
    ensureCoins();
    if (!coinStates || coinStates.length >= COINS_MAX) {
      warnOnce('coins-max', 'muitas moedas (teto ' + COINS_MAX + ')');
      return;
    }
    var cy = heightAtDrive(num(x, 0), num(z, 0), null) + 1;
    coinStates.push({ x: num(x, 0), z: num(z, 0), y: cy, taken: false, live: started });
    coinsIM.count = coinStates.length;
  }

  function coinsScatterBuild(n) {
    var count = clamp(num(n, 20), 1, 200);
    var rng = mulberry(1234 + count);
    var lim = config.world / 2 - 6;
    for (var i = 0; i < count; i++) {
      var x = (rng() * 2 - 1) * lim;
      var z = (rng() * 2 - 1) * lim;
      // Nunca embaixo d'água (moeda afogada não dá pra pegar).
      if (waterCfg && heightAt(x, z) < waterCfg.y - 0.4) continue;
      addCoin(x, z);
    }
  }

  function coinsRingBuild(n, x, z, r) {
    var count = clamp(num(n, 8), 1, 64);
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2;
      addCoin(num(x, 0) + Math.cos(a) * num(r, 6), num(z, 0) + Math.sin(a) * num(r, 6));
    }
  }

  function coinsLineBuild(n, x1, z1, x2, z2) {
    var count = clamp(num(n, 10), 2, 64);
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1);
      addCoin(num(x1, 0) + (num(x2, 0) - num(x1, 0)) * t, num(z1, 0) + (num(z2, 0) - num(z1, 0)) * t);
    }
  }

  function ensureCoinHud() {
    if (coinHudEl || !frameEl) return;
    coinHudEl = hudPanel('top-right', 'moedas');
    if (!coinHudEl) return;
    coinHudEl.style.color = '#fde68a';
    coinHudEl.style.fontSize = '18px';
    coinHudEl.textContent = '🪙 ' + coinsTaken;
  }

  function stepCoins(dt) {
    if (!coinsIM || !coinStates || !coinStates.length) return;
    if (!_dummy) _dummy = new THREE.Object3D();
    // Cópia local: um gancho da criança pode mexer no jogador no meio do laço.
    var p = playerXZ();
    var ppx = p.x;
    var ppy = p.y;
    var ppz = p.z;
    var spin = playTime * 2.4;
    // Só GIRAM as moedas no raio da câmera; as distantes ficam paradas na última pose
    // (shown 1 = visível, 2 = escondida) e só são reescritas quando mudam de estado.
    var camX = camera ? camera.position.x : ppx;
    var camZ = camera ? camera.position.z : ppz;
    var dirty = false;
    for (var i = 0; i < coinStates.length; i++) {
      var c = coinStates[i];
      if (!c.taken) {
        var dx = ppx - c.x;
        var dz = ppz - c.z;
        var dy = ppy + 1 - c.y;
        if (dx * dx + dz * dz + dy * dy < 2.6) {
          c.taken = true;
          coinsTaken++;
          ensureCoinHud();
          if (coinHudEl) coinHudEl.textContent = '🪙 ' + coinsTaken;
          beep(1320, 0.07);
          beep(1760, 0.09);
          for (var hi = 0; hi < collectHooks.length; hi++) {
            try { collectHooks[hi](); } catch (e) {
              warnOnce('hook-coin-' + hi, 'erro no "Quando pegar uma moeda"', e);
            }
          }
        }
      }
      if (c.taken) {
        if (c.shown === 2) continue;
        c.shown = 2;
        _dummy.position.set(0, -9999, 0);
        _dummy.rotation.set(0, 0, 0);
      } else {
        var cdx = camX - c.x;
        var cdz = camZ - c.z;
        if (c.shown === 1 && cdx * cdx + cdz * cdz > COIN_SPIN_R2) continue;
        c.shown = 1;
        _dummy.position.set(c.x, c.y + Math.sin(spin + i) * 0.12, c.z);
        _dummy.rotation.set(0, spin + i * 0.7, 0);
      }
      _dummy.updateMatrix();
      coinsIM.setMatrixAt(i, _dummy.matrix);
      dirty = true;
    }
    if (dirty) coinsIM.instanceMatrix.needsUpdate = true;
  }

  function ensureQuestHud() {
    if (questHudEl || !frameEl) return;
    questHudEl = hudPanel('top-left', 'missao');
    if (questHudEl) questHudEl.setAttribute('style', 'max-width:300px;color:#e2e8f0;font-size:15px;display:none');
  }

  function refreshQuestHud() {
    ensureQuestHud();
    if (!questHudEl) return;
    var active = null;
    for (var i = 0; i < quests.length; i++) {
      if (!quests[i].done) { active = quests[i]; break; }
    }
    if (active) {
      questHudEl.textContent = '⭐ Missão: ' + active.desc;
      questHudEl.style.display = 'block';
    } else if (quests.length) {
      questHudEl.textContent = '🏆 Todas as missões completas!';
      questHudEl.style.display = 'block';
    } else {
      questHudEl.style.display = 'none';
    }
  }

  function findQuest(name) {
    for (var i = 0; i < quests.length; i++) if (quests[i].name === name) return quests[i];
    return null;
  }

  function completeQuest(name) {
    var q = findQuest(text(name, ''));
    if (!q) {
      warn('não achei a missão "' + text(name, '') + '" — crie com "Criar a missão"');
      return;
    }
    if (q.done) return;
    q.done = true;
    refreshQuestHud();
    confettiBurst();
    beep(880, 0.12);
    beep(1175, 0.16);
    var hooks = questDoneHooks[q.name] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-quest-' + q.name, 'erro no "Quando completar a missão"', e);
      }
    }
  }

  var MARKER_ICONS = { alerta: '❗', estrela: '⭐', alvo: '🎯', moeda: '💰' };

  function addMarker(icon, x, z) {
    if (!scene) return;
    if (markers.length >= MARKERS_MAX) {
      warnOnce('markers-max', 'muitos ícones flutuando (teto ' + MARKERS_MAX + ')');
      return;
    }
    var emoji = MARKER_ICONS[icon];
    if (!emoji) return;
    var cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    var g = cv.getContext('2d');
    if (!g) return;
    g.font = '48px ' + _szGameUIFont;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(emoji, 32, 36);
    var tex = new THREE.CanvasTexture(cv);
    var mat = new THREE.SpriteMaterial ? new THREE.SpriteMaterial({ map: tex, depthWrite: false }) : null;
    if (!mat || !THREE.Sprite) return;
    var sp = new THREE.Sprite(mat);
    sp.scale.set(2.2, 2.2, 1);
    scene.add(sp);
    var mk = { sprite: sp, x: num(x, 0), z: num(z, 0), icon: icon, live: started };
    markers.push(mk);
    return mk;
  }

  function stepMarkers() {
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      m.sprite.position.set(m.x, heightAtDrive(m.x, m.z, null) + 3.4 + Math.sin(playTime * 2 + i) * 0.3, m.z);
    }
  }

  function ensureGuide() {
    if (guideEl || !frameEl) return;
    guideEl = document.createElement('div');
    guideEl.setAttribute('style', 'position:absolute;bottom:70px;left:50%;transform:translateX(-50%) rotate(0deg);font:900 30px var(--sz-game-ui-font);color:#fde68a;text-shadow:0 2px 6px rgba(0,0,0,.5);z-index:7;pointer-events:none;display:none;');
    guideEl.textContent = '⬆';
    frameEl.appendChild(guideEl);
  }

  function stepGuide() {
    if (!guideTarget) {
      domStyle(guideEl, 'display', 'none');
      return;
    }
    ensureGuide();
    if (!guideEl || !camera) return;
    var p = playerXZ();
    var ang = Math.atan2(guideTarget.x - p.x, guideTarget.z - p.z);
    // Ângulo relativo ao rumo da CÂMERA (a seta aponta na tela).
    var camYaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + Math.PI;
    var rel = ((ang - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    domStyle(guideEl, 'transform', 'translateX(-50%) rotate(' + Math.round((rel * 180) / Math.PI) + 'deg)');
    domStyle(guideEl, 'display', 'block');
    // Chegou perto: a seta comemora e some.
    var ddx = guideTarget.x - p.x;
    var ddz = guideTarget.z - p.z;
    if (ddx * ddx + ddz * ddz < 16) {
      guideTarget = null;
      guideEl.style.display = 'none';
    }
  }

  // ---- R17: amigos (NPCs) — perambulação, conversa em fila, fonemas ----

  function addNpc(name, x, z, color, hat) {
    if (!scene) return;
    if (npcs.length >= NPC_MAX) {
      warnOnce('npc-max', 'muitos amigos (teto ' + NPC_MAX + ')');
      return;
    }
    var nm = text(name, 'amigo');
    var rig = npcBody(nm, color, hat);
    var npc = {
      name: nm, group: rig.group, parts: rig.parts, model: rig.model, color: color, hat: hat,
      x: num(x, 0), z: num(z, 0), yaw: Math.random() * Math.PI * 2,
      home: { x: num(x, 0), z: num(z, 0), r: npcWanderR[nm] || 0 },
      target: { x: 0, z: 0 }, going: false, waitT: 1 + Math.random() * 2,
      phase: 0, vis: 0, emote: null, live: started
    };
    rig.group.position.set(npc.x, heightAtDrive(npc.x, npc.z, null), npc.z);
    scene.add(rig.group);
    npcs.push(npc);
    // Interagível "E: falar" (prio 1 — abaixo do entrar-no-veículo). Guardado no amigo: tirar um
    // amigo não pode levar junto o "E: falar" de outro com o mesmo nome.
    npc.talk = {
      x: npc.x, z: npc.z, r: 2.6, label: 'E: falar', prio: 1, npcName: nm,
      fire: function () { npcInteract(nm); }
    };
    extraInteract.push(npc.talk);
    return npc;
  }

  function findNpc(name) {
    for (var i = 0; i < npcs.length; i++) if (npcs[i].name === name) return npcs[i];
    return null;
  }

  function ensureNpcBubble() {
    if (npcBubble || !frameEl) return;
    var el = document.createElement('div');
    el.setAttribute('style', 'position:absolute;max-width:280px;padding:8px 12px;border-radius:14px;background:#ffffff;color:#0f172a;font:700 14px var(--sz-game-ui-font);transform:translate(-50%,-100%);pointer-events:none;z-index:8;box-shadow:0 4px 14px rgba(0,0,0,.3);display:none;');
    frameEl.appendChild(el);
    npcBubble = { el: el, name: '', text: '', shown: 0, t: 0 };
  }

  function npcShowSay(name, textStr) {
    ensureNpcBubble();
    if (!npcBubble) return;
    npcBubble.name = name;
    npcBubble.text = String(textStr);
    npcBubble.shown = 0;
    npcBubble.t = 0;
    npcBubble.el.style.display = 'block';
    npcBubble.el.textContent = '';
  }

  // Avança a fila do amigo: fala vira balão, pergunta vira balão + botões.
  function npcQueueNext(name) {
    var q = npcSayQueues[name] || [];
    if (!q.length) return false;
    var item = q.shift();
    if (item && item.kind === 'ask') npcShowAsk(name, item);
    else npcShowSay(name, item && item.text != null ? item.text : String(item));
    return true;
  }

  // Pergunta com 2 escolhas: balão (typewriter) + botões 1/2 clicáveis.
  function npcShowAsk(name, item) {
    npcShowSay(name, item.q);
    if (!frameEl) return;
    if (!npcChoice) {
      var holder = document.createElement('div');
      holder.setAttribute('style', 'position:absolute;display:flex;gap:8px;transform:translate(-50%,0);z-index:9;');
      frameEl.appendChild(holder);
      npcChoice = { name: name, fa: null, fb: null, el: holder };
    }
    npcChoice.name = name;
    npcChoice.fa = item.fa;
    npcChoice.fb = item.fb;
    dropChoiceButtons();
    var labels = ['1· ' + item.a, '2· ' + item.b];
    for (var i = 0; i < 2; i++) {
      (function (idx) {
        var b = document.createElement('button');
        b.textContent = labels[idx];
        b.setAttribute('style', 'padding:6px 12px;border-radius:12px;border:0;background:#22d3ee;color:#04252b;font:800 13px var(--sz-game-ui-font);cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.35)');
        listen(b, 'pointerdown', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (_hostPaused) return;
          npcChoosePick(idx);
        });
        npcChoice.el.appendChild(b);
      })(i);
    }
    npcChoice.el.style.display = 'flex';
  }

  // Tira os botões da pergunta (com os listeners deles).
  function dropChoiceButtons() {
    var kids = npcChoice.el.children;
    for (var i = 0; i < kids.length; i++) unlisten(kids[i]);
    npcChoice.el.innerHTML = '';
  }
  // Fecha a pergunta aberta: some da tela e as teclas 1/2 voltam a ser só teclas.
  function closeNpcChoice() {
    if (!npcChoice) return;
    dropChoiceButtons();
    if (npcChoice.el.parentNode) npcChoice.el.parentNode.removeChild(npcChoice.el);
    npcChoice = null;
  }
  function npcChoosePick(idx) {
    if (!npcChoice) return;
    var name = npcChoice.name;
    var fn = idx === 0 ? npcChoice.fa : npcChoice.fb;
    closeNpcChoice();
    if (typeof fn === 'function') {
      try { fn(); } catch (e) {
        warnOnce('npc-ask-' + name, 'erro na resposta de ' + name, e);
      }
    }
    // A resposta normalmente ENFILEIRA falas novas: mostra a próxima; se não
    // veio nada, fecha o balão da pergunta.
    if (!npcQueueNext(name)) {
      if (npcBubble && npcBubble.name === name) npcBubble.el.style.display = 'none';
    }
  }

  // E no amigo: avança a fila; vazia → roda os ganchos (que enfileiram).
  function npcInteract(name) {
    // pergunta aberta: responda com 1/2 (ou clique)
    if (npcChoice) return;
    var q = npcSayQueues[name] || [];
    if (q.length) {
      npcQueueNext(name);
      return;
    }
    if (npcBubble && npcBubble.name === name && npcBubble.el.style.display === 'block') {
      // Fila acabou e o balão está aberto: E fecha.
      npcBubble.el.style.display = 'none';
      return;
    }
    var hooks = npcTalkHooks[name] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-npc-' + name, 'erro no "Quando conversar com ' + name + '"', e);
      }
    }
    // Se o gancho já ABRIU o balão (npcSay mostra a 1ª fala na hora), NÃO
    // engolir a próxima da fila — senão a 2ª fala atropela a 1ª.
    var q2 = npcSayQueues[name] || [];
    if (q2.length && (!npcBubble || npcBubble.el.style.display !== 'block') && !npcChoice) {
      npcQueueNext(name);
    }
  }

  function stepNpcs(dt) {
    if (!npcs.length) return;
    // Pergunta aberta: teclas 1/2 respondem (além do clique nos botões).
    if (npcChoice && !_hostPlayer) {
      if (isJust('1')) npcChoosePick(0);
      else if (isJust('2')) npcChoosePick(1);
    }
    var p = playerXZ();
    for (var i = 0; i < npcs.length; i++) {
      var n = npcs[i];
      var talkingToMe = npcBubble && npcBubble.name === n.name && npcBubble.el && npcBubble.el.style.display === 'block';
      var pdx = p.x - n.x;
      var pdz = p.z - n.z;
      var pd = Math.sqrt(pdx * pdx + pdz * pdz);
      var spd = 0;
      if (talkingToMe || pd < 2.2) {
        // Perto do jogador: para e OLHA para ele (educação de NPC).
        n.yaw = Math.atan2(pdx, pdz);
      } else if (n.home.r > 0.5) {
        // O alvo do passeio é o MESMO objeto do amigo, reescrito (sem objeto novo a cada troca).
        if (!n.going) {
          n.waitT -= dt;
          if (n.waitT <= 0) {
            var a = Math.random() * Math.PI * 2;
            var r = Math.sqrt(Math.random()) * n.home.r;
            n.target.x = n.home.x + Math.cos(a) * r;
            n.target.z = n.home.z + Math.sin(a) * r;
            n.going = true;
          }
        } else {
          var tdx = n.target.x - n.x;
          var tdz = n.target.z - n.z;
          var td = Math.sqrt(tdx * tdx + tdz * tdz);
          if (td < 0.5) {
            n.going = false;
            n.waitT = 1 + Math.random() * 2.5;
          } else {
            n.yaw = Math.atan2(tdx, tdz);
            spd = 1.2;
            n.x += (tdx / td) * spd * dt;
            n.z += (tdz / td) * spd * dt;
          }
        }
      }
      // Anim (mesma linguagem do personagem).
      n.vis += (spd - n.vis) * Math.min(1, 8 * dt);
      n.phase += (2.2 + n.vis * 1.4) * dt * (n.vis > 0.1 ? 1 : 0);
      var swing = Math.sin(n.phase * 4) * Math.min(0.6, n.vis * 0.4);
      var armL = -swing * 0.8;
      var spin = 0;
      var jumpY = 0;
      if (n.emote) {
        n.emote.t -= dt;
        if (n.emote.kind === 'acenar') armL = -(2.4 + Math.sin(playTime * 10) * 0.4);
        else if (n.emote.kind === 'girar') spin = 10 * dt;
        else if (n.emote.kind === 'dancar') {
          armL = -(1.2 + Math.sin(playTime * 8));
          spin = Math.sin(playTime * 6) * 4 * dt;
        } else if (n.emote.kind === 'pular') {
          jumpY = Math.abs(Math.sin((1.2 - Math.max(0, n.emote.t)) * 6)) * 0.5;
        }
        if (n.emote.t <= 0) n.emote = null;
      }
      n.yaw += spin;
      n.group.position.set(n.x, heightAtDrive(n.x, n.z, null) + jumpY, n.z);
      n.group.rotation.y = n.yaw;
      if (n.parts) {
        n.parts.legL.rotation.x = swing;
        n.parts.legR.rotation.x = -swing;
        n.parts.armL.rotation.x = armL;
        n.parts.armR.rotation.x = swing * 0.8;
      } else if (n.model) {
        stepModelAnim(n.model, animMap.amigo[n.name] || NO_ANIM_MAP, jumpY > 0.02 ? 'pulando' : n.vis > 0.3 ? 'andando' : 'parado', dt, n.phase, n.vis);
      }
    }
    // Interagíveis dos NPCs acompanham (registrados com npcName).
    for (var xi = 0; xi < extraInteract.length; xi++) {
      var ex = extraInteract[xi];
      if (!ex.npcName) continue;
      var nn = findNpc(ex.npcName);
      if (nn) {
        ex.x = nn.x;
        ex.z = nn.z;
        ex.promptY = heightAtDrive(nn.x, nn.z, null) + 2.2;
      }
    }
    // Balão: segue a cabeça do dono + typewriter com blip por letra (fonemas).
    if (npcBubble && npcBubble.el.style.display === 'block') {
      var owner = findNpc(npcBubble.name);
      if (owner && camera && _proj && canvasEl) {
        _proj.set(owner.x, heightAtDrive(owner.x, owner.z, null) + 2.1, owner.z);
        _proj.project(camera);
        if (_proj.z < 1) {
          var rect = canvasRect();
          domStyle(npcBubble.el, 'left', cssPx((_proj.x * 0.5 + 0.5) * rect.width));
          domStyle(npcBubble.el, 'top', cssPx((-_proj.y * 0.5 + 0.5) * rect.height));
          // Os botões da pergunta seguem logo ABAIXO do balão.
          if (npcChoice && npcChoice.el.style.display !== 'none') {
            domStyle(npcChoice.el, 'left', npcBubble.el.style.left);
            domStyle(npcChoice.el, 'top', cssPx((-_proj.y * 0.5 + 0.5) * rect.height + 10));
          }
        }
      }
      if (npcBubble.shown < npcBubble.text.length) {
        npcBubble.t += dt;
        _npcBlipCd -= dt;
        var want = Math.min(npcBubble.text.length, Math.floor(npcBubble.t / 0.03));
        if (want > npcBubble.shown) {
          var ch = npcBubble.text.charAt(npcBubble.shown);
          npcBubble.shown = want;
          npcBubble.el.textContent = npcBubble.text.slice(0, npcBubble.shown);
          // "Fonemas" à la Animal Crossing: um blip por letra (pitch pelo caractere).
          if (_npcBlipCd <= 0 && ch !== ' ') {
            _npcBlipCd = 0.055;
            var code = ch.charCodeAt(0) || 97;
            beep(380 + (code % 23) * 22, 0.045);
          }
        }
      }
    }
  }

  // ---- R16: barco, ponte, farol, ambiente ----

  function buildBoat() {
    if (!scene || !boatCfg) return;
    if (boatGroup) {
      try { scene.remove(boatGroup); } catch (e) { warnOnce('remove-boat', 'não consegui remover o barco antigo', e); }
      disposeObjectTree(boatGroup, true);
      boatGroup = null;
    }
    boatGroup = new THREE.Group();
    var hullMat = toonMaterial({ color: text(boatCfg.color, '#f8fafc') });
    var hull = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 4.4), hullMat);
    hull.position.y = 0.35;
    hull.castShadow = true;
    boatGroup.add(hull);
    var bow = new THREE.Mesh(new THREE.ConeGeometry(1, 1.4, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.35, 2.8);
    boatGroup.add(bow);
    var cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.2), toon('#94a3b8'));
    cab.position.set(0, 1.05, -0.8);
    boatGroup.add(cab);
    if (!boatState) {
      // Nasce na água mais perto do spawn: procura raio crescente.
      var bx = 12;
      var bz = 0;
      if (waterCfg) {
        var found = false;
        for (var r = 8; r <= config.world / 2 - 4 && !found; r += 4) {
          for (var a = 0; a < 12 && !found; a++) {
            var ax = Math.cos((a / 12) * Math.PI * 2) * r;
            var az = Math.sin((a / 12) * Math.PI * 2) * r;
            if (heightAt(ax, az) < waterCfg.y - 0.6) {
              bx = ax;
              bz = az;
              found = true;
            }
          }
        }
      }
      boatState = { x: bx, z: bz, yaw: 0, speed: 0, roll: 0 };
    }
    scene.add(boatGroup);
    hostKeepPlayerHidden();
  }

  function stepBoat(dt) {
    if (!boatState || !boatGroup) return;
    var s = boatState;
    var piloting = driving && activeVehicle === 'boat';
    if (piloting) {
      var fwd = ((isDown('w') || isDown('arrowup')) ? 1 : 0) - ((isDown('s') || isDown('arrowdown')) ? 1 : 0);
      var turn = ((isDown('a') || isDown('arrowleft')) ? 1 : 0) - ((isDown('d') || isDown('arrowright')) ? 1 : 0);
      s.speed += fwd * 9 * dt;
      s.speed = clamp(s.speed, -4, 12);
      s.speed *= 1 - Math.min(1, 0.5 * dt);
      var spdK = Math.min(1, Math.abs(s.speed) / 3);
      s.yaw += turn * 1.4 * spdK * (s.speed >= 0 ? 1 : -1) * dt;
      var nx = s.x + Math.sin(s.yaw) * s.speed * dt;
      var nz = s.z + Math.cos(s.yaw) * s.speed * dt;
      // Barco SÓ anda na água: encalha na praia (empurra de volta e freia).
      var nextWaterLevel = importedWaterLevel(nx, nz);
      if (nextWaterLevel != null && heightAt(nx, nz) < nextWaterLevel - 0.35) {
        s.x = nx;
        s.z = nz;
      } else {
        s.speed *= 0.6;
      }
      if (!importedScene) {
        var lim = config.world / 2 - 2;
        s.x = clamp(s.x, -lim, lim);
        s.z = clamp(s.z, -lim, lim);
      }
      s.roll += (turn * spdK * 0.14 - s.roll) * Math.min(1, 5 * dt);
    } else {
      s.speed *= 1 - Math.min(1, 1.2 * dt);
      s.roll *= 1 - Math.min(1, 2 * dt);
    }
    var localWaterLevel = importedWaterLevel(s.x, s.z);
    var wy = localWaterLevel == null ? heightAt(s.x, s.z) : localWaterLevel;
    s.y = wy + 0.05 + Math.sin(playTime * 1.7 + s.x * 0.2) * 0.1;
    boatGroup.position.set(s.x, s.y, s.z);
    boatGroup.rotation.set(Math.sin(playTime * 1.3) * 0.02, s.yaw, s.roll);
    // Interagível "entrar no barco" (só com personagem, a pé, e barco perto da margem).
    if (personCfg) {
      if (!_boatInteract) {
        _boatInteract = { x: 0, z: 0, r: 3.4, label: 'E: barco', prio: 2, fire: function () { enterVehicle('boat'); } };
        extraInteract.push(_boatInteract);
      }
      _boatInteract.x = s.x;
      _boatInteract.z = s.z;
      _boatInteract.r = driving ? 0 : 3.4;
      _boatInteract.promptY = wy + 2.2;
    }
  }

  function buildBridge(x1, z1, x2, z2, w) {
    if (!scene) return;
    var b = {
      x1: num(x1, 0), z1: num(z1, 0), x2: num(x2, 20), z2: num(z2, 20),
      w: clamp(num(w, 4), 2, 12), y1: 0, y2: 0
    };
    b.y1 = heightAt(b.x1, b.z1) + 0.2;
    b.y2 = heightAt(b.x2, b.z2) + 0.2;
    var dx = b.x2 - b.x1;
    var dz = b.z2 - b.z1;
    var len = Math.sqrt(dx * dx + dz * dz) || 1;
    var n = Math.max(6, Math.round(len / 0.9));
    var plankGeo = new THREE.BoxGeometry(b.w, 0.12, 0.7);
    var im = new THREE.InstancedMesh(plankGeo, toon('#9a7b4f'), n);
    im.castShadow = true;
    im.frustumCulled = false;
    if (!_dummy) _dummy = new THREE.Object3D();
    var yaw = Math.atan2(dx, dz);
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var deck = b.y1 + (b.y2 - b.y1) * t + Math.sin(t * Math.PI) * 1.2;
      _dummy.position.set(b.x1 + dx * t, deck, b.z1 + dz * t);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      im.setMatrixAt(i, _dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    scene.add(im);
    bridges.push(b);
  }

  function buildLighthouse(x, z) {
    if (!scene) return;
    var lx = num(x, 0);
    var lz = num(z, 0);
    var gy = heightAt(lx, lz);
    var g = new THREE.Group();
    for (var i = 0; i < 4; i++) {
      var seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9 - i * 0.12, 1.05 - i * 0.12, 2.2, 10),
        toon(i % 2 ? '#f8fafc' : '#ef4444')
      );
      seg.position.y = 1.1 + i * 2.2;
      seg.castShadow = true;
      g.add(seg);
    }
    var lamp2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 8), new THREE.MeshBasicMaterial({ color: '#fff7c2' }));
    lamp2.position.y = 9.4;
    g.add(lamp2);
    var beamMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false });
    var beamGeo = new THREE.PlaneGeometry(16, 1.6);
    var beam1 = new THREE.Mesh(beamGeo, beamMat);
    beam1.position.set(8, 9.4, 0);
    var beamPivot = new THREE.Group();
    beamPivot.position.y = 0;
    beamPivot.add(beam1);
    var beam2 = beam1.clone();
    beam2.position.set(-8, 9.4, 0);
    beam2.rotation.y = Math.PI;
    beamPivot.add(beam2);
    g.add(beamPivot);
    g.position.set(lx, gy, lz);
    scene.add(g);
    lighthouses.push({ pivot: beamPivot, mat: beamMat, x: lx, z: lz });
    exclusions.push({ x: lx, z: lz, r: 4 });
  }

  function stepLighthouses(dt) {
    for (var i = 0; i < lighthouses.length; i++) {
      var lh = lighthouses[i];
      lh.pivot.rotation.y += dt * 0.9;
      lh.mat.opacity = nightAmount * 0.5;
    }
  }

  // Ambiente sonoro: mar (ruído em loop), pássaros (dia) e grilos (noite).
  function startSeaNoise() {
    var ac = ensureAudioCtx();
    if (!ac || _ambNoise) return;
    try {
      var len = ac.sampleRate * 2;
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      var src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 320;
      var g = ac.createGain();
      g.gain.value = 0.035;
      src.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      src.start();
      _ambNoise = { src: src, gain: g, filt: filt };
    } catch (e) {}
  }

  function stopSeaNoise() {
    try { if (_ambNoise) _ambNoise.src.stop(); } catch (e) {}
    _ambNoise = null;
  }

  function stepAmbience(dt) {
    if (ambienceKind === 'desligado') return;
    if (ambienceKind === 'mar') {
      startSeaNoise();
      if (_ambNoise) {
        // A maré "respira" devagar.
        _ambNoise.filt.frequency.value = 280 + Math.sin(playTime * 0.5) * 120;
      }
      return;
    }
    _ambT -= dt;
    if (_ambT > 0) return;
    if (ambienceKind === 'passaros') {
      _ambT = 2.5 + Math.random() * 4;
      if (nightAmount < 0.4) {
        beep(1800 + Math.random() * 900, 0.07);
        beep(2300 + Math.random() * 700, 0.05);
      }
    } else if (ambienceKind === 'grilos') {
      _ambT = 0.4 + Math.random() * 0.4;
      if (nightAmount > 0.3) beep(4200, 0.03);
    }
  }

  // ---- R15: personagem a pé (rig procedural + entrar/sair do veículo) ----

  var HAT_COLORS = { bone: '#ef4444', palha: '#eab308', coroa: '#facc15', capacete: '#3b82f6' };

  // Rig humano procedural COMPARTILHADO (personagem E amigos): 4 pivôs + chapéu.
  function makeRig(color, hat) {
    var group = new THREE.Group();
    var parts = {};
    var pele = toon('#f5c99b');
    var roupa = toonMaterial({ color: text(color, '#3b82f6') });
    var calca = toon('#1f2937');
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.3), roupa);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);
    parts.body = body;
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.32), pele);
    head.position.y = 1.42;
    head.castShadow = true;
    group.add(head);
    parts.head = head;
    var h2 = text(hat, 'nenhum');
    if (h2 !== 'nenhum' && HAT_COLORS[h2]) {
      var hm = toon(HAT_COLORS[h2]);
      var hatMesh = h2 === 'palha'
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 10), hm)
        : h2 === 'coroa'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 8), hm)
          : new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.36), hm);
      hatMesh.position.y = 1.64;
      group.add(hatMesh);
    }
    var mk = function (w, h, x, y, mat) {
      var pivot = new THREE.Group();
      pivot.position.set(x, y, 0);
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
      m.position.y = -h / 2;
      m.castShadow = true;
      pivot.add(m);
      group.add(pivot);
      return pivot;
    };
    parts.armL = mk(0.14, 0.5, -0.34, 1.18, roupa);
    parts.armR = mk(0.14, 0.5, 0.34, 1.18, roupa);
    parts.legL = mk(0.16, 0.62, -0.14, 0.66, calca);
    parts.legR = mk(0.16, 0.62, 0.14, 0.66, calca);
    return { group: group, parts: parts };
  }

  function buildPerson() {
    if (!scene || !personCfg) return;
    disposePerson();
    var pm = modelCfg.person;
    var built = pm && pm.hit ? modelBody(pm.hit, 'height', pm.size) : null;
    if (built) {
      // O modelo do Molda no lugar do boneco: a colisão e a física (personState) não mudam.
      personGroup = new THREE.Group();
      personGroup.add(built.holder);
      personParts = null;
      personModel = built;
    } else {
      var rig = makeRig(personCfg.color, personCfg.hat);
      personGroup = rig.group;
      personParts = rig.parts;
    }
    if (text(personCfg.acc, 'nenhum') === 'jetpack') {
      var jp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.16), toon('#64748b'));
      jp.position.set(0, 1.0, -0.24);
      personGroup.add(jp);
    }
    if (!personState) {
      var sx = carState ? carState.x + 3 : 2;
      var sz2 = carState ? carState.z : 2;
      var arrival = importedArrival(sx, sz2, Math.min(0.45, (pm ? pm.size : 1.7) * 0.25));
      personState = { x: arrival.x, y: arrival.y, z: arrival.z, yaw: arrival.yaw, vy: 0, airborne: false, vis: 0, phase: 0, speed: 0 };
    }
    personGroup.position.set(personState.x, personState.y, personState.z);
    personGroup.visible = !driving;
    scene.add(personGroup);
    hostKeepPlayerHidden();
  }

  function disposePerson() {
    if (!personGroup) return;
    try {
      scene.remove(personGroup);
    } catch (e) { warnOnce('remove-person', 'não consegui remover o personagem antigo', e); }
    // O modelo do Molda é do cache: solta só a cópia (ossos e animador), nunca a geometria.
    disposeModelBody(personModel);
    personModel = null;
    disposeObjectTree(personGroup, true);
    personGroup = null;
    personParts = null;
  }

  function fireVehicleHooks(kind) {
    var hooks = vehicleHooks[kind] || [];
    for (var i = 0; i < hooks.length; i++) {
      try { hooks[i](); } catch (e) {
        warnOnce('hook-veh-' + kind + '-' + i, 'erro no "Quando ' + kind + ' do veículo"', e);
      }
    }
  }

  function enterVehicle(kind) {
    if (!personCfg || driving) return;
    var k = kind || 'car';
    if (k === 'car' && !carState) return;
    if (k === 'boat' && !boatState) return;
    activeVehicle = k;
    driving = true;
    _eSpent = true;
    if (personGroup) personGroup.visible = false;
    camSnap = true;
    fireVehicleHooks('entrar');
  }

  function exitVehicle() {
    if (!personCfg || !driving) return;
    var src = activeVehicle === 'boat' && boatState ? boatState : carState;
    if (!src) return;
    driving = false;
    _eSpent = true;
    // O veículo deixado fica à vista: se ele piscava (machucado), o piscar passa para o
    // personagem e o fim dele só restaura quem está ativo; sem isto o carro sumia para sempre.
    var left = src === boatState ? boatGroup : carGroup;
    if (left) left.visible = true;
    if (!personState) {
      personState = { x: 0, y: 0, z: 0, yaw: 0, vy: 0, airborne: false, vis: 0, phase: 0, speed: 0 };
    }
    personState.x = src.x + Math.cos(src.yaw) * 2.4;
    personState.z = src.z - Math.sin(src.yaw) * 2.4;
    personState.y = heightAtDrive(personState.x, personState.z, null);
    personState.yaw = src.yaw;
    personState.vy = 0;
    personState.airborne = false;
    if (personGroup) {
      personGroup.visible = true;
      personGroup.position.set(personState.x, personState.y, personState.z);
    }
    camSnap = true;
    fireVehicleHooks('sair');
  }

  function stepPerson(dt) {
    if (!personCfg || !personState) return;
    var s = personState;
    var beforeX = s.x, beforeZ = s.z;
    // Interagível "entrar no carrinho" segue o carro (prio alta perto dele).
    if (carState) {
      if (!_enterInteract) {
        _enterInteract = { x: 0, z: 0, r: 3, label: 'E: entrar', prio: 2, fire: function () { enterVehicle('car'); } };
        extraInteract.push(_enterInteract);
      }
      _enterInteract.x = carState.x;
      _enterInteract.z = carState.z;
      // dirigindo, o "entrar" some
      _enterInteract.r = driving ? 0 : 3;
      _enterInteract.promptY = carState.y + 2.6;
    }
    if (driving) {
      // Dentro do veículo: E desce (sem brigar com pontos — só quando nada mais pegou).
      var vsrc = activeVehicle === 'boat' && boatState ? boatState : carState;
      if (isJust('e') && vsrc) {
        var near = false;
        for (var i = 0; i < points.length; i++) {
          var dx0 = vsrc.x - points[i].x;
          var dz0 = vsrc.z - points[i].z;
          if (dx0 * dx0 + dz0 * dz0 < points[i].r * points[i].r) { near = true; break; }
        }
        // O árbitro do E (stepInteractions) também resolve NPCs/portas/etc.
        // registrados em extraInteract — se algum está perto, ele trata o E e o
        // "descer" NÃO deve roubar o mesmo aperto (senão desce E dispara junto).
        for (var xe = 0; !near && xe < extraInteract.length; xe++) {
          var ex0 = extraInteract[xe];
          if (!ex0 || ex0.r <= 0) continue;
          var edx0 = vsrc.x - ex0.x;
          var edz0 = vsrc.z - ex0.z;
          if (edx0 * edx0 + edz0 * edz0 < ex0.r * ex0.r) near = true;
        }
        if (!near) exitVehicle();
      }
      return;
    }
    // ---- A pé ----
    var walk = num(personCfg.walk, 4);
    var run = num(personCfg.run, 8);
    var jumpF = num(personCfg.jump, 7);
    var acc = text(personCfg.acc, 'nenhum');
    if (acc === 'botas') run *= 1.8;
    var fwd = ((isDown('w') || isDown('arrowup')) ? 1 : 0) - ((isDown('s') || isDown('arrowdown')) ? 1 : 0);
    var turn = ((isDown('a') || isDown('arrowleft')) ? 1 : 0) - ((isDown('d') || isDown('arrowright')) ? 1 : 0);
    var running = isDown('shift') || isDown('shiftleft') || isDown('shiftright');
    var spd = fwd * (running ? run : walk);
    s.yaw += turn * 2.6 * dt;
    s.x += Math.sin(s.yaw) * spd * dt;
    s.z += Math.cos(s.yaw) * spd * dt;
    s.speed = spd;
    // Colisão com a natureza sólida (círculo menor que o do carro).
    var near2 = collidersNear(s.x, s.z, 2.5);
    for (var ci = 0; ci < near2.length; ci++) {
      var col = near2[ci];
      var ddx = s.x - col.x;
      var ddz = s.z - col.z;
      var rr = col.r + 0.45;
      var d2c = ddx * ddx + ddz * ddz;
      if (d2c >= rr * rr) continue;
      var dc = Math.sqrt(d2c) || 0.001;
      s.x += (ddx / dc) * (rr - dc);
      s.z += (ddz / dc) * (rr - dc);
    }
    if (!importedScene) {
      var lim = config.world / 2 - 1.5;
      s.x = clamp(s.x, -lim, lim);
      s.z = clamp(s.z, -lim, lim);
    }
    var importedBodyHeight = modelCfg.person ? modelCfg.person.size : 1.7;
    var importedContact = resolveImportedMove(s, beforeX, beforeZ, importedBodyHeight, Math.min(0.45, importedBodyHeight * 0.25));
    var beforeVertical = s.y;
    // Chão/pulo/jetpack (com o DECK das pontes).
    var gy = heightAtDrive(s.x, s.z, s.y, Math.min(0.45, importedBodyHeight * 0.25));
    if (importedContact && importedContact.support != null) gy = Math.max(gy, importedContact.support);
    if (importedScene && gy <= sceneFloorLimit() && !s.airborne) {
      s.airborne = true;
      s.vy = 0;
    }
    if (s.airborne) {
      if (acc === 'jetpack' && isDown(' ')) {
        s.vy = Math.min(7, s.vy + 26 * dt);
        _jetPuffCd -= dt;
        if (_jetPuffCd <= 0 && partyState) {
          _jetPuffCd = 0.05;
          spawnParty(s.x, s.y + 0.4, s.z, (Math.random() - 0.5) * 1.5, -2.5, (Math.random() - 0.5) * 1.5, 0.5, 2, 0, '#fde68a');
        }
      }
      s.vy -= GRAV * gravityScale * dt;
      s.y += s.vy * dt;
      if (s.y <= gy && (!importedScene || gy > sceneFloorLimit())) {
        s.y = gy;
        s.vy = 0;
        s.airborne = false;
      }
    } else {
      s.y = gy;
      if (isJust(' ')) {
        s.vy = jumpF;
        s.airborne = true;
        if (acc === 'jetpack') ensureParty();
      }
    }
    resolveImportedVertical(s, beforeVertical, importedBodyHeight, Math.min(0.45, importedBodyHeight * 0.25));
    // Água: a pé afundar dá o mesmo resgate do carrinho.
    var waterLevel = importedWaterLevel(s.x, s.z);
    if (!importedScene && waterLevel != null && waterLevel - s.y > 1.1) {
      var back = _campRespawn || lastSafe;
      s.x = back.x + 1.5;
      s.z = back.z + 1.5;
      s.y = heightAt(s.x, s.z);
      s.vy = 0;
      camSnap = true;
    }
    importedSafety(s, dt);
    // ---- Anim procedural ----
    s.vis += (Math.abs(spd) - s.vis) * Math.min(1, 8 * dt);
    s.phase += (2.2 + s.vis * 1.4) * dt * (s.vis > 0.15 ? 1 : 0);
    var swing = Math.sin(s.phase * 4) * Math.min(0.7, s.vis * 0.16);
    var emoteArmL = 0;
    var emoteSpin = 0;
    if (personEmote) {
      personEmote.t -= dt;
      if (personEmote.kind === 'acenar') emoteArmL = 2.4 + Math.sin(playTime * 10) * 0.4;
      else if (personEmote.kind === 'girar') emoteSpin = 10 * dt;
      else if (personEmote.kind === 'dancar') {
        emoteArmL = 1.2 + Math.sin(playTime * 8) * 1.0;
        emoteSpin = Math.sin(playTime * 6) * 4 * dt;
      }
      if (personEmote.t <= 0) personEmote = null;
    }
    s.yaw += emoteSpin;
    if (personGroup && !personParts) {
      personGroup.position.set(s.x, s.y, s.z);
      personGroup.rotation.y = s.yaw;
      var moving = Math.abs(spd) > 0.2;
      stepModelAnim(personModel, animMap.personagem, s.airborne ? 'pulando' : !moving ? 'parado' : running ? 'correndo' : 'andando', dt, s.phase, s.vis);
    }
    if (personGroup && personParts) {
      personGroup.position.set(s.x, s.y, s.z);
      personGroup.rotation.y = s.yaw;
      personParts.legL.rotation.x = swing;
      personParts.legR.rotation.x = -swing;
      personParts.armL.rotation.x = emoteArmL ? -emoteArmL : -swing * 0.8;
      personParts.armR.rotation.x = swing * 0.8;
      var bob = Math.abs(Math.sin(s.phase * 4)) * Math.min(0.06, s.vis * 0.02);
      personParts.body.position.y = 0.95 + bob;
      personParts.head.position.y = 1.42 + bob;
    }
  }

  // ---- R14: cachoeira, postes de luz, vaga-lumes, fogueira (respawn) ----

  var WFALL_VSH = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join(' ');

  var WFALL_FSH = [
    'uniform float uTime;',
    'varying vec2 vUv;',
    'void main() {',
    '  float s = fract(vUv.y * 3.0 + uTime * 1.4 + sin(vUv.x * 9.0) * 0.08);',
    '  vec3 agua = vec3(0.55, 0.75, 0.9);',
    '  vec3 col = mix(agua, vec3(1.0), smoothstep(0.62, 0.95, s) * 0.8);',
    '  gl_FragColor = vec4(col, 0.85);',
    '}'
  ].join(' ');

  function buildWaterfall(x, z, h, deg) {
    if (!scene) return;
    var wx = num(x, 0);
    var wz = num(z, 0);
    var wh = clamp(num(h, 8), 3, 30);
    var mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: WFALL_VSH,
      fragmentShader: WFALL_FSH,
      transparent: true,
      side: THREE.DoubleSide ? THREE.DoubleSide : undefined
    });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(6, wh), mat);
    var gy = heightAt(wx, wz);
    mesh.position.set(wx, gy + wh / 2, wz);
    mesh.rotation.y = (num(deg, 0) * Math.PI) / 180;
    scene.add(mesh);
    // Espuma na base: pontinhos brancos chacoalhando.
    var n = 26;
    var pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      pos[i * 3] = wx + (Math.random() - 0.5) * 5;
      pos[i * 3 + 1] = gy + 0.3 + Math.random() * 0.5;
      pos[i * 3 + 2] = wz + (Math.random() - 0.5) * 2.4;
    }
    var fgeo = new THREE.BufferGeometry();
    fgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var fmat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.7, transparent: true, opacity: 0.85, depthWrite: false });
    var ftex = ensureSpriteTex();
    if (ftex) fmat.map = ftex;
    var foam = new THREE.Points(fgeo, fmat);
    foam.frustumCulled = false;
    scene.add(foam);
    waterfalls.push({ mesh: mesh, mat: mat, foam: foam, x: wx, z: wz });
  }

  function stepWaterfalls() {
    for (var i = 0; i < waterfalls.length; i++) {
      waterfalls[i].mat.uniforms.uTime.value = playTime;
    }
  }

  function addLamp(x, z) {
    if (!scene) return;
    if (lamps.length >= LAMP_MAX) {
      warnOnce('lamp-max', 'muitos postes (teto ' + LAMP_MAX + ')');
      return;
    }
    var lx = num(x, 0);
    var lz = num(z, 0);
    var gy = heightAt(lx, lz);
    var g = new THREE.Group();
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 8), toon('#1f2937'));
    pole.position.y = 1.7;
    pole.castShadow = true;
    g.add(pole);
    var globeMat = new THREE.MeshBasicMaterial({ color: '#6b7280' });
    var globe = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), globeMat);
    globe.position.y = 3.6;
    g.add(globe);
    g.position.set(lx, gy, lz);
    scene.add(g);
    lamps.push({ x: lx, z: lz, globeMat: globeMat });
  }

  // Ordem dos postes pela distância ao jogador: refeita só quando ele anda mais de 4 m
  // desde a última ordenação, a cada 0,5 s, ou quando nasce um poste (sem alocar).
  var _lampOrder = [];
  var _lampSortX = 0;
  var _lampSortZ = 0;
  var _lampSortT = -1;
  var _lampNight = null;
  var _lampColored = 0;
  function lampByDistance(a, b) {
    var da = (a.x - _lampSortX) * (a.x - _lampSortX) + (a.z - _lampSortZ) * (a.z - _lampSortZ);
    var db = (b.x - _lampSortX) * (b.x - _lampSortX) + (b.z - _lampSortZ) * (b.z - _lampSortZ);
    return da - db;
  }
  function stepLamps() {
    if (!lamps.length) return;
    var night = nightAmount > 0.2;
    if (night !== _lampNight || _lampColored !== lamps.length) {
      _lampNight = night;
      _lampColored = lamps.length;
      for (var i = 0; i < lamps.length; i++) {
        lamps[i].globeMat.color.set(night ? '#ffe9a3' : '#6b7280');
      }
    }
    // Orçamento de LUZ REAL: só os 4 postes mais perto do jogador iluminam de
    // verdade (PointLight é cara); o resto fica só com o globo aceso.
    if (!night) {
      if (lampLights) for (var li = 0; li < lampLights.length; li++) lampLights[li].intensity = 0;
      return;
    }
    if (!lampLights) {
      lampLights = [];
      for (var c = 0; c < 4; c++) {
        var pl = new THREE.PointLight(0xffe9a3, 0, 16);
        scene.add(pl);
        lampLights.push(pl);
      }
      _lampSortT = -1;
    }
    var p = playerXZ();
    var mx = p.x - _lampSortX;
    var mz = p.z - _lampSortZ;
    var resort = _lampSortT < 0 || _lampOrder.length !== lamps.length ||
      mx * mx + mz * mz > 16 || Math.abs(playTime - _lampSortT) >= 0.5;
    if (resort) {
      _lampSortX = p.x;
      _lampSortZ = p.z;
      _lampSortT = playTime;
      _lampOrder.length = lamps.length;
      for (var o = 0; o < lamps.length; o++) _lampOrder[o] = lamps[o];
      _lampOrder.sort(lampByDistance);
    }
    for (var k = 0; k < lampLights.length; k++) {
      var lamp = _lampOrder[k];
      if (lamp) {
        if (resort) lampLights[k].position.set(lamp.x, heightAt(lamp.x, lamp.z) + 3.6, lamp.z);
        lampLights[k].intensity = 1.4 * nightAmount;
      } else {
        lampLights[k].intensity = 0;
      }
    }
  }

  // ---- 🏙️ Cidade: praça + anel viário + 4 ruas radiais + casas instanciadas ----
  // Estilo Vocation Vista: cidadezinha circular. TODO o pesado é instanciado
  // (casas e cercas: 1 InstancedMesh por FORMA, cor por instância) e a malha viária
  // é uma geometria mesclada com cor por vértice, tudo pela grade de pedaços do espalhado.

  var CITY_SIZES = { pequena: 28, media: 38, grande: 48 };
  var CITY_WALL_COLORS = ['#f9c0c0', '#fcd9a8', '#fde68a', '#bbf7d0', '#bfdbfe', '#ddd6fe', '#f5d0fe', '#fecdd3'];
  var CITY_NEON_COLORS = ['#22d3ee', '#f472b6', '#a3e635', '#fb923c', '#c084fc'];
  // Arquétipos: a PAREDE é branca e ganha cor pastel POR INSTÂNCIA; as demais
  // peças têm cor fixa (telhado/porta/janelas/toldo).
  var CITY_ARCH = {
    casinha: {
      coll: 2.3,
      wall: { g: 'box', x: 0, y: 1.1, z: 0, sx: 3.4, sy: 2.2, sz: 3.0 },
      parts: [
        { g: 'pyr', color: '#c2553f', x: 0, y: 2.95, z: 0, sx: 4.4, sy: 1.5, sz: 4.0 },
        { g: 'box', color: '#3b2f26', x: 0, y: 0.85, z: 1.53, sx: 0.9, sy: 1.7, sz: 0.1 },
        { g: 'box', color: '#9cc3e8', x: -1.05, y: 1.35, z: 1.53, sx: 0.8, sy: 0.7, sz: 0.08 },
        { g: 'box', color: '#9cc3e8', x: 1.05, y: 1.35, z: 1.53, sx: 0.8, sy: 0.7, sz: 0.08 }
      ]
    },
    sobrado: {
      coll: 2.5,
      wall: { g: 'box', x: 0, y: 2.0, z: 0, sx: 3.2, sy: 4.0, sz: 3.2 },
      parts: [
        { g: 'pyr', color: '#7c5cbf', x: 0, y: 4.55, z: 0, sx: 4.2, sy: 1.2, sz: 4.2 },
        { g: 'box', color: '#3b2f26', x: 0, y: 0.85, z: 1.63, sx: 0.9, sy: 1.7, sz: 0.1 },
        { g: 'box', color: '#9cc3e8', x: -0.9, y: 3.0, z: 1.63, sx: 0.7, sy: 0.8, sz: 0.08 },
        { g: 'box', color: '#9cc3e8', x: 0.9, y: 3.0, z: 1.63, sx: 0.7, sy: 0.8, sz: 0.08 }
      ]
    },
    loja: {
      coll: 2.6,
      wall: { g: 'box', x: 0, y: 1.25, z: 0, sx: 4.2, sy: 2.5, sz: 3.2 },
      parts: [
        { g: 'box', color: '#4b5563', x: 0, y: 2.62, z: 0, sx: 4.4, sy: 0.24, sz: 3.4 },
        { g: 'box', color: '#ef6a6a', x: 0, y: 2.15, z: 1.75, sx: 3.6, sy: 0.32, sz: 0.9 },
        { g: 'box', color: '#dbeafe', x: 0, y: 1.05, z: 1.63, sx: 2.6, sy: 1.5, sz: 0.1 },
        { g: 'box', color: '#3b2f26', x: 1.6, y: 0.9, z: 1.63, sx: 0.8, sy: 1.8, sz: 0.1 }
      ]
    },
    predinho: {
      coll: 2.6,
      wall: { g: 'box', x: 0, y: 3.0, z: 0, sx: 3.6, sy: 6.0, sz: 3.6 },
      parts: [
        { g: 'box', color: '#4b5563', x: 0, y: 6.12, z: 0, sx: 3.8, sy: 0.24, sz: 3.8 },
        { g: 'box', color: '#9cc3e8', x: -0.95, y: 2.0, z: 1.83, sx: 0.85, sy: 3.4, sz: 0.08 },
        { g: 'box', color: '#9cc3e8', x: 0.95, y: 2.0, z: 1.83, sx: 0.85, sy: 3.4, sz: 0.08 },
        { g: 'box', color: '#3b2f26', x: 0, y: 0.95, z: 1.83, sx: 1.0, sy: 1.9, sz: 0.1 }
      ]
    }
  };

  function ensureCityGeos() {
    ensureUnitGeos();
    if (!UNIT_GEOS.box) UNIT_GEOS.box = new THREE.BoxGeometry(1, 1, 1);
    if (!UNIT_GEOS.pyr) {
      // Telhado piramidal ALINHADO (cone de 4 lados girado 45°, assado na geo).
      var pyr = new THREE.ConeGeometry(0.5, 1, 4);
      pyr.rotateY(Math.PI / 4);
      UNIT_GEOS.pyr = pyr;
    }
  }

  // Yaw que leva o eixo X local do quad deitado à direção mundial (dx,dz).
  function yawForDir(dx, dz) {
    return Math.atan2(-dz, dx);
  }

  function cityLakePos() {
    return {
      x: cityCfg.x + Math.cos(3.93) * cityCfg.r * 0.42,
      z: cityCfg.z + Math.sin(3.93) * cityCfg.r * 0.42
    };
  }

  // Reserva do terreno + grafo (SÓ dados — padrão reserveGallery).
  function reserveCity() {
    var c = cityCfg;
    var y0 = baseHeightAt(c.x, c.z);
    terrainMods.push({ kind: 'flatten', x: c.x, z: c.z, r: c.r + 8, y: y0 });
    exclusions.push({ x: c.x, z: c.z, r: c.r + 6 });
    var ringR = c.r * 0.62;
    var plazaR = Math.max(6, c.r * 0.22);
    var entries = [];
    var crossings = [];
    for (var i = 0; i < 4; i++) {
      var ang = (i * Math.PI) / 2;
      entries.push({ ang: ang, x: c.x + Math.cos(ang) * plazaR, z: c.z + Math.sin(ang) * plazaR });
      crossings.push({ ang: ang, x: c.x + Math.cos(ang) * ringR, z: c.z + Math.sin(ang) * ringR });
    }
    cityGraph = { cx: c.x, cz: c.z, ringR: ringR, plazaR: plazaR, roadW: 5, entries: entries, crossings: crossings };
    if (!waterCfg) {
      var lag = cityLakePos();
      terrainMods.push({ kind: 'flatten', x: lag.x, z: lag.z, r: 6, y: y0 - 1.4 });
    }
  }

  // A cidade usa a MESMA regra do espalhado (faixas de 80 m) sobre o quadrado que ela
  // reserva (lado 2(r+6): 68, 88 e 108 m), então as três ficam num pedaço só por forma.
  // Medido (performance.test.ts): 2x2 de 40 m somava draw calls em toda vista; as peças
  // são caixas baratas e o que custa é a chamada, não a instância.
  function cityChunkGrid() {
    return chunkGrid(cityCfg.x, cityCfg.z, (cityCfg.r + 6) * 2, 80);
  }

  // Malha viária (asfalto/calçada/praça) = UMA geometria por pedaço, cor por vértice; cada
  // triângulo vai para o pedaço do seu centro.
  function buildCityRoads(cy) {
    var G = cityGraph;
    var grid = cityChunkGrid();
    var parts = [];
    var asphalt = new THREE.Color('#3f4854');
    var walk = new THREE.Color('#a8adb8');
    var plaza = new THREE.Color('#d9c9a3');
    function tri(ax, az, bx, bz, cx2, cz2, y, c) {
      var k = chunkIndex(grid, (ax + bx + cx2) / 3, (az + bz + cz2) / 3);
      var b = parts[k] || (parts[k] = { pos: [], col: [] });
      b.pos.push(ax, y, az, bx, y, bz, cx2, y, cz2);
      for (var t = 0; t < 3; t++) b.col.push(c.r, c.g, c.b);
    }
    function quad(ax, az, bx, bz, cx2, cz2, dx2, dz2, y, c) {
      tri(ax, az, bx, bz, cx2, cz2, y, c);
      tri(ax, az, cx2, cz2, dx2, dz2, y, c);
    }
    function annulusBand(r0, r1, y, c) {
      var SEG = 48;
      for (var i = 0; i < SEG; i++) {
        var a0 = (i / SEG) * Math.PI * 2;
        var a1 = ((i + 1) / SEG) * Math.PI * 2;
        quad(
          G.cx + Math.cos(a0) * r0, G.cz + Math.sin(a0) * r0,
          G.cx + Math.cos(a0) * r1, G.cz + Math.sin(a0) * r1,
          G.cx + Math.cos(a1) * r1, G.cz + Math.sin(a1) * r1,
          G.cx + Math.cos(a1) * r0, G.cz + Math.sin(a1) * r0,
          y, c
        );
      }
    }
    function radialBand(ang, off, w, y, c) {
      // faixa da praça ao anel, deslocada 'off' pro lado (perpendicular).
      var px = -Math.sin(ang);
      var pz = Math.cos(ang);
      var r0 = G.plazaR - 0.5;
      var r1 = G.ringR + G.roadW / 2 + 1.4;
      quad(
        G.cx + Math.cos(ang) * r0 + px * (off - w / 2), G.cz + Math.sin(ang) * r0 + pz * (off - w / 2),
        G.cx + Math.cos(ang) * r0 + px * (off + w / 2), G.cz + Math.sin(ang) * r0 + pz * (off + w / 2),
        G.cx + Math.cos(ang) * r1 + px * (off + w / 2), G.cz + Math.sin(ang) * r1 + pz * (off + w / 2),
        G.cx + Math.cos(ang) * r1 + px * (off - w / 2), G.cz + Math.sin(ang) * r1 + pz * (off - w / 2),
        y, c
      );
    }
    // Praça (leque) + orla da praça.
    var SEGP = 32;
    for (var p = 0; p < SEGP; p++) {
      var b0 = (p / SEGP) * Math.PI * 2;
      var b1 = ((p + 1) / SEGP) * Math.PI * 2;
      tri(
        G.cx, G.cz,
        G.cx + Math.cos(b0) * G.plazaR, G.cz + Math.sin(b0) * G.plazaR,
        G.cx + Math.cos(b1) * G.plazaR, G.cz + Math.sin(b1) * G.plazaR,
        cy + 0.03, plaza
      );
    }
    // Anel: calçada interna, asfalto, calçada externa.
    annulusBand(G.ringR - G.roadW / 2 - 1.4, G.ringR - G.roadW / 2, cy + 0.035, walk);
    annulusBand(G.ringR - G.roadW / 2, G.ringR + G.roadW / 2, cy + 0.045, asphalt);
    annulusBand(G.ringR + G.roadW / 2, G.ringR + G.roadW / 2 + 1.4, cy + 0.035, walk);
    // Raios: asfalto + calçadas dos dois lados.
    for (var rr = 0; rr < 4; rr++) {
      var ang2 = G.entries[rr].ang;
      radialBand(ang2, 0, G.roadW, cy + 0.044, asphalt);
      radialBand(ang2, -(G.roadW / 2 + 0.7), 1.4, cy + 0.034, walk);
      radialBand(ang2, G.roadW / 2 + 0.7, 1.4, cy + 0.034, walk);
    }
    var mat = toonMaterial({ color: '#ffffff', vertexColors: true });
    for (var k = 0; k < parts.length; k++) {
      if (!parts[k]) continue;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(parts[k].pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(parts[k].col, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      var mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      cityGroup.add(mesh);
    }
  }

  // Um quad deitado por instância (tracejado + faixas de pedestre).
  function setFlatInstance(mesh, i, x, y, z, yaw, sx, sz) {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.set(sx, 1, sz);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  }

  function buildCityMarkings(cy) {
    var G = cityGraph;
    ensureDummies();
    var items = [];
    // Tracejado do anel (a cada ~5 m, tangente).
    var SEG = Math.floor((Math.PI * 2 * G.ringR) / 5);
    for (var i = 0; i < SEG; i++) {
      var a = (i / SEG) * Math.PI * 2;
      items.push({
        x: G.cx + Math.cos(a) * G.ringR, z: G.cz + Math.sin(a) * G.ringR,
        yaw: yawForDir(-Math.sin(a), Math.cos(a)), sx: 1.5, sz: 0.26
      });
    }
    // Tracejado dos raios + FAIXAS DE PEDESTRE (na entrada da praça e antes do anel).
    for (var r2 = 0; r2 < 4; r2++) {
      var ang = G.entries[r2].ang;
      var dx = Math.cos(ang);
      var dz = Math.sin(ang);
      for (var d = G.plazaR + 4.5; d < G.ringR - G.roadW / 2 - 2.5; d += 4) {
        items.push({ x: G.cx + dx * d, z: G.cz + dz * d, yaw: yawForDir(dx, dz), sx: 1.5, sz: 0.26 });
      }
      for (var s = 0; s < 5; s++) {
        var dd = G.plazaR + 1.2 + s * 0.85;
        items.push({ x: G.cx + dx * dd, z: G.cz + dz * dd, yaw: yawForDir(-dz, dx), sx: 3.8, sz: 0.42 });
        var dd2 = G.ringR - G.roadW / 2 - 1.4 - s * 0.85;
        items.push({ x: G.cx + dx * dd2, z: G.cz + dz * dd2, yaw: yawForDir(-dz, dx), sx: 3.8, sz: 0.42 });
      }
    }
    var quadGeo = new THREE.PlaneGeometry(1, 1);
    quadGeo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({ color: '#e5e7eb' });
    var chunks = chunkItems(cityChunkGrid(), items);
    for (var c = 0; c < chunks.length; c++) {
      var list = chunks[c];
      var mesh = new THREE.InstancedMesh(quadGeo, mat, list.length);
      for (var k = 0; k < list.length; k++) {
        setFlatInstance(mesh, k, list[k].x, cy + 0.06, list[k].z, list[k].yaw, list[k].sx, list[k].sz);
      }
      finishScatterChunk(mesh, cityGroup, true);
    }
  }

  // Lotes das casas: na orla EXTERNA do anel, de frente pra praça.
  function cityLots() {
    var G = cityGraph;
    var n = cityCfg.size === 'pequena' ? 10 : cityCfg.size === 'grande' ? 18 : 14;
    var rng = mulberry(808 + Math.round(cityCfg.x * 7 + cityCfg.z * 13));
    var lots = [];
    var lotR = G.ringR + G.roadW / 2 + 4.6;
    for (var i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2 + 0.14;
      var nearEntry = false;
      for (var e = 0; e < 4; e++) {
        var da = Math.abs(Math.atan2(Math.sin(ang - G.entries[e].ang), Math.cos(ang - G.entries[e].ang)));
        if (da < 0.3) nearEntry = true;
      }
      if (nearEntry) continue;
      var x = G.cx + Math.cos(ang) * lotR;
      var z = G.cz + Math.sin(ang) * lotR;
      // frente (+z local) apontando pro CENTRO da praça.
      var yaw = Math.atan2(G.cx - x, G.cz - z);
      lots.push({ x: x, z: z, yaw: yaw, color: CITY_WALL_COLORS[Math.floor(rng() * CITY_WALL_COLORS.length)] });
    }
    return lots;
  }

  // Matriz local da peça do arquétipo (composta uma vez, cacheada na peça).
  function cityLocalOf(p) {
    if (!p._m) {
      p._m = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0),
        new THREE.Quaternion(),
        new THREE.Vector3(p.sx || 1, p.sy || 1, p.sz || 1)
      );
    }
    return p._m;
  }

  // Casas e cercas-vivas viram PEÇAS { g, x, z, color, m } (matriz pronta) e saem juntas em
  // flushCityPieces: um InstancedMesh por FORMA (caixa, telhado) em cada pedaço, material
  // toon branco e a cor de cada peça por instância (a mesma conta do toon da cor). Eram
  // ~22 InstancedMesh (5 por arquétipo + a cerca), todos com a esfera da cidade inteira.
  function cityPiece(list, g, x, z, color, m) {
    list.push({ g: g, x: x, z: z, color: color, m: m.clone() });
  }

  function buildCityBuildings(lots, pieces) {
    ensureCityGeos();
    ensureDummies();
    var archOrder = ['casinha', 'loja', 'sobrado', 'casinha', 'predinho', 'loja'];
    for (var i = 0; i < lots.length; i++) {
      var lot = lots[i];
      var spec = CITY_ARCH[lot.arch = archOrder[i % archOrder.length]];
      colliderAdd(lot.x, lot.z, spec.coll);
      _dummy.position.set(lot.x, heightAt(lot.x, lot.z), lot.z);
      _dummy.rotation.set(0, lot.yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      // O prédio inteiro fica no pedaço do LOTE (nada de meia casa em cada pedaço).
      for (var p = -1; p < spec.parts.length; p++) {
        var part = p < 0 ? spec.wall : spec.parts[p];
        cityPiece(pieces, part.g, lot.x, lot.z, p < 0 ? lot.color : part.color, _mat4.multiplyMatrices(_dummy.matrix, cityLocalOf(part)));
      }
    }
  }

  // Cercas-vivas ao redor da praça (com vãos nas 4 entradas).
  function buildCityHedges(cy, pieces) {
    var G = cityGraph;
    ensureCityGeos();
    ensureDummies();
    var hr = G.plazaR + 1.6;
    var SEG = Math.floor((Math.PI * 2 * hr) / 1.9);
    for (var i = 0; i < SEG; i++) {
      var a = (i / SEG) * Math.PI * 2;
      var skip = false;
      for (var e = 0; e < 4; e++) {
        var da = Math.abs(Math.atan2(Math.sin(a - G.entries[e].ang), Math.cos(a - G.entries[e].ang)));
        if (da < 0.42) skip = true;
      }
      if (skip) continue;
      var x = G.cx + Math.cos(a) * hr;
      var z = G.cz + Math.sin(a) * hr;
      _dummy.position.set(x, cy + 0.45, z);
      _dummy.rotation.set(0, yawForDir(-Math.sin(a), Math.cos(a)), 0);
      _dummy.scale.set(1.7, 0.9, 0.7);
      _dummy.updateMatrix();
      cityPiece(pieces, 'box', x, z, '#2f7a3a', _dummy.matrix);
    }
  }

  function flushCityPieces(pieces) {
    var mat = toon('#ffffff');
    var tint = new THREE.Color();
    var chunks = chunkItems(cityChunkGrid(), pieces);
    for (var c = 0; c < chunks.length; c++) {
      var byGeo = Object.create(null);
      var order = [];
      for (var i = 0; i < chunks[c].length; i++) {
        var pc = chunks[c][i];
        if (!byGeo[pc.g]) order.push(byGeo[pc.g] = []);
        byGeo[pc.g].push(pc);
      }
      for (var o = 0; o < order.length; o++) {
        var list = order[o];
        var im = new THREE.InstancedMesh(UNIT_GEOS[list[0].g], mat, list.length);
        for (var j = 0; j < list.length; j++) {
          im.setMatrixAt(j, list[j].m);
          im.setColorAt(j, tint.set(list[j].color));
        }
        finishScatterChunk(im, cityGroup);
      }
    }
  }

  // Coreto central da praça (base + 4 postes + telhado).
  function buildCityCoreto(cy) {
    var G = cityGraph;
    var base = new THREE.Mesh(new THREE.CylinderGeometry(G.plazaR * 0.34, G.plazaR * 0.38, 0.5, 12), toon('#c9a06a'));
    base.position.set(G.cx, cy + 0.25, G.cz);
    base.castShadow = true;
    cityGroup.add(base);
    var postGeo = new THREE.CylinderGeometry(0.09, 0.09, 2.6, 6);
    var postMat = toon('#7a5a38');
    for (var i = 0; i < 4; i++) {
      var a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      var post = new THREE.Mesh(postGeo, postMat);
      post.position.set(G.cx + Math.cos(a) * G.plazaR * 0.26, cy + 1.7, G.cz + Math.sin(a) * G.plazaR * 0.26);
      cityGroup.add(post);
    }
    var roof = new THREE.Mesh(new THREE.ConeGeometry(G.plazaR * 0.4, 1.4, 8), toon('#b8543f'));
    roof.position.set(G.cx, cy + 3.6, G.cz);
    roof.castShadow = true;
    cityGroup.add(roof);
    colliderAdd(G.cx, G.cz, G.plazaR * 0.4);
  }

  // Varal de luzinhas entre 2 postes (catenária + bolbos que acendem à noite).
  function buildStringSpan(x1, z1, x2, z2) {
    if (!scene) return;
    var parent = cityGroup || scene;
    var y1 = heightAt(x1, z1);
    var y2 = heightAt(x2, z2);
    var poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.1, 6);
    var poleMat = toon('#334155');
    var p1 = new THREE.Mesh(poleGeo, poleMat);
    p1.position.set(x1, y1 + 1.55, z1);
    parent.add(p1);
    var p2 = new THREE.Mesh(poleGeo, poleMat);
    p2.position.set(x2, y2 + 1.55, z2);
    parent.add(p2);
    var top1 = y1 + 3.0;
    var top2 = y2 + 3.0;
    var len = Math.sqrt((x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1));
    var sag = Math.min(1.1, 0.35 + len * 0.05);
    var SEG = 14;
    var linePos = [];
    var bulbPos = [];
    for (var i = 0; i < SEG; i++) {
      var t0 = i / SEG;
      var t1 = (i + 1) / SEG;
      var ax = x1 + (x2 - x1) * t0;
      var az = z1 + (z2 - z1) * t0;
      var ay = top1 + (top2 - top1) * t0 - sag * 4 * t0 * (1 - t0);
      var bx = x1 + (x2 - x1) * t1;
      var bz = z1 + (z2 - z1) * t1;
      var by = top1 + (top2 - top1) * t1 - sag * 4 * t1 * (1 - t1);
      linePos.push(ax, ay, az, bx, by, bz);
      if (i > 0) bulbPos.push(ax, ay - 0.12, az);
    }
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    parent.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#1f2937' })));
    var bulbGeo = new THREE.BufferGeometry();
    bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbPos, 3));
    var bulbMat = new THREE.PointsMaterial({
      map: ensureSpriteTex(), color: '#ffe9a3', size: 0.55,
      transparent: true, opacity: 0.25, depthWrite: false, sizeAttenuation: true
    });
    // Esfera da própria catenária, com folga do tamanho do bolbo: o varal sai do desenho
    // quando está fora da câmera (era frustumCulled = false, 4 draw calls sempre).
    bulbGeo.computeBoundingSphere();
    bulbGeo.boundingSphere.radius += 0.6;
    var pts = new THREE.Points(bulbGeo, bulbMat);
    parent.add(pts);
    stringLights.push({ bulbsMat: bulbMat });
  }

  function stepStringLights() {
    if (!stringLights.length) return;
    var o = 0.22 + nightAmount * 0.78;
    for (var i = 0; i < stringLights.length; i++) stringLights[i].bulbsMat.opacity = o;
  }

  // Laguinho decorativo (a depressão foi reservada; aqui só o espelho d'água).
  function buildCityLake(cy) {
    var lag = cityLakePos();
    var geo = new THREE.CircleGeometry(5.2, 20);
    geo.rotateX(-Math.PI / 2);
    var mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#2b6cb0', transparent: true, opacity: 0.9 }));
    mesh.position.set(lag.x, cy - 0.55, lag.z);
    cityGroup.add(mesh);
  }

  // Letreiros neon (quads emissivos sobre a frente das lojas/predinhos).
  function buildCityNeon(lots, cy) {
    ensureDummies();
    var alvo = [];
    for (var i = 0; i < lots.length; i++) {
      if (lots[i].arch === 'loja' || lots[i].arch === 'predinho') alvo.push(lots[i]);
    }
    if (!alvo.length) return;
    for (var n = 0; n < alvo.length; n++) alvo[n].neon = CITY_NEON_COLORS[n % CITY_NEON_COLORS.length];
    var geo = new THREE.PlaneGeometry(1, 1);
    var mat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    var tint = new THREE.Color();
    var chunks = chunkItems(cityChunkGrid(), alvo);
    for (var c = 0; c < chunks.length; c++) {
      var list = chunks[c];
      var mesh = new THREE.InstancedMesh(geo, mat, list.length);
      for (var k = 0; k < list.length; k++) {
        var lot = list[k];
        var off = lot.arch === 'predinho' ? 1.95 : 1.75;
        var fx = lot.x + Math.sin(lot.yaw) * off;
        var fz = lot.z + Math.cos(lot.yaw) * off;
        _dummy.position.set(fx, heightAt(lot.x, lot.z) + (lot.arch === 'predinho' ? 5.4 : 2.95), fz);
        _dummy.rotation.set(0, lot.yaw, 0);
        _dummy.scale.set(2.3, 0.62, 1);
        _dummy.updateMatrix();
        mesh.setMatrixAt(k, _dummy.matrix);
        mesh.setColorAt(k, tint.set(lot.neon));
      }
      finishScatterChunk(mesh, cityGroup, true);
    }
  }

  // ---- 🚪 Porta interativa: E abre um overlay LOCAL (o "conteúdo do prédio") ----

  function closeDoorOverlay() {
    if (doorOverlayEl) doorOverlayEl.style.display = 'none';
    doorOverlayOpen = false;
  }

  function openDoorOverlay(rec) {
    if (!ensureShell()) return;
    if (!doorOverlayEl) {
      doorOverlayEl = document.createElement('div');
      doorOverlayEl.setAttribute('style', 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,10,16,.82);z-index:9;cursor:pointer');
      listen(doorOverlayEl, 'click', function () { closeDoorOverlay(); });
      frameEl.appendChild(doorOverlayEl);
    }
    doorOverlayEl.innerHTML = '';
    var card = document.createElement('div');
    card.setAttribute('style', 'max-width:420px;width:86%;background:#fffef8;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 44px rgba(0,0,0,.5)');
    var h = document.createElement('div');
    h.setAttribute('style', 'font:800 22px var(--sz-game-ui-font);color:#0f172a');
    h.textContent = rec.title || 'Porta';
    card.appendChild(h);
    var url = ASSETS[text(rec.image, '')];
    if (url) {
      var im = document.createElement('img');
      im.src = url;
      im.setAttribute('style', 'width:100%;max-height:200px;object-fit:contain;border-radius:10px');
      card.appendChild(im);
    }
    var p = document.createElement('div');
    p.setAttribute('style', 'font:500 15px var(--sz-game-ui-font);color:#334155;white-space:pre-wrap');
    p.textContent = rec.body || '';
    card.appendChild(p);
    var hint = document.createElement('div');
    hint.setAttribute('style', 'font:400 12px var(--sz-game-ui-font);color:#94a3b8');
    hint.textContent = 'E ou clique para fechar';
    card.appendChild(hint);
    doorOverlayEl.appendChild(card);
    doorOverlayEl.style.display = 'flex';
    doorOverlayOpen = true;
    // padrão splash/pódio: o overlay engole o teclado do passeio
    keys = {};
  }

  function buildDoor(rec) {
    if (!scene) return;
    if (doors.length >= 16) {
      warnOnce('door-max', 'muitas portas (teto 16)');
      return;
    }
    var x = num(rec.x, 0);
    var z = num(rec.z, 0);
    var yaw = (num(rec.deg, 0) * Math.PI) / 180;
    var gy = heightAtDrive(x, z, null);
    var g = new THREE.Group();
    var jambMat = toon('#7a5a38');
    var jambGeo = new THREE.BoxGeometry(0.18, 2.3, 0.22);
    var j1 = new THREE.Mesh(jambGeo, jambMat);
    j1.position.set(-0.62, 1.15, 0);
    g.add(j1);
    var j2 = new THREE.Mesh(jambGeo, jambMat);
    j2.position.set(0.62, 1.15, 0);
    g.add(j2);
    var lintel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 0.22), jambMat);
    lintel.position.set(0, 2.35, 0);
    g.add(lintel);
    var slab = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.2, 0.1), toon('#b8543f'));
    slab.position.set(0, 1.1, 0);
    slab.castShadow = true;
    g.add(slab);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#fbbf24' }));
    knob.position.set(0.38, 1.05, 0.09);
    g.add(knob);
    if (rec.title) {
      var tex = makeSignTexture(rec.title, '');
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.55), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      sign.position.set(0, 2.85, 0.02);
      g.add(sign);
    }
    g.position.set(x, gy, z);
    g.rotation.y = yaw;
    scene.add(g);
    colliderAdd(x, z, 0.7);
    doors.push(rec);
    extraInteract.push({
      x: x, z: z, r: 2.6, label: 'E: abrir', prio: 1, promptY: gy + 2.6,
      fire: function () { openDoorOverlay(rec); }
    });
  }

  // ---- 🚜 Fazenda: plantação, celeiro, moinho, cerquinha e bichinhos ----

  var CROP_KINDS = {
    milho:   { plant: '#d9c24a', tall: 1.1, ball: false },
    alface:  { plant: '#5fbf5a', tall: 0.4, ball: true },
    abobora: { plant: '#e8842f', tall: 0.42, ball: true }
  };

  function buildCrops(rec) {
    if (!scene) return;
    ensureCityGeos();
    ensureDummies();
    var kind = CROP_KINDS[rec.kindName] || CROP_KINDS.milho;
    var rows = clamp(num(rec.n, 4), 1, 10);
    var perRow = 8;
    var x0 = num(rec.x, 0);
    var z0 = num(rec.z, 20);
    var mounds = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#6b4a2f'), rows * perRow);
    var plantGeo = kind.ball ? UNIT_GEOS.sph : UNIT_GEOS.cone;
    var plants = new THREE.InstancedMesh(plantGeo, speciesMat(kind.plant), rows * perRow);
    plants.castShadow = true;
    var i = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < perRow; c++) {
        var px = x0 + (c - perRow / 2) * 1.2;
        var pz = z0 + r * 1.6;
        var gy = heightAt(px, pz);
        _dummy.position.set(px, gy + 0.12, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.9, 0.24, 0.9);
        _dummy.updateMatrix();
        mounds.setMatrixAt(i, _dummy.matrix);
        _dummy.position.set(px, gy + 0.24 + kind.tall / 2, pz);
        _dummy.scale.set(kind.ball ? 0.55 : 0.3, kind.tall, kind.ball ? 0.55 : 0.3);
        _dummy.updateMatrix();
        plants.setMatrixAt(i, _dummy.matrix);
        i++;
      }
    }
    mounds.instanceMatrix.needsUpdate = true;
    plants.instanceMatrix.needsUpdate = true;
    scene.add(mounds);
    scene.add(plants);
    exclusions.push({ x: x0, z: z0 + rows * 0.8, r: Math.max(perRow * 0.7, rows * 0.9) + 2 });
  }

  function buildBarn(rec) {
    if (!scene) return;
    var x = num(rec.x, 0);
    var z = num(rec.z, 0);
    var yaw = (num(rec.deg, 0) * Math.PI) / 180;
    var gy = heightAt(x, z);
    ensureCityGeos();
    var g = new THREE.Group();
    var body = new THREE.Mesh(UNIT_GEOS.box, toon('#b4432f'));
    body.scale.set(6, 3.4, 4.6);
    body.position.y = 1.7;
    body.castShadow = true;
    g.add(body);
    var roof = new THREE.Mesh(UNIT_GEOS.pyr, toon('#7a4a30'));
    roof.scale.set(7, 2, 5.4);
    roof.position.y = 4.4;
    roof.castShadow = true;
    g.add(roof);
    var doorMesh = new THREE.Mesh(UNIT_GEOS.box, toon('#f5efe0'));
    doorMesh.scale.set(1.8, 2.2, 0.12);
    doorMesh.position.set(0, 1.1, 2.32);
    g.add(doorMesh);
    var trim = new THREE.Mesh(UNIT_GEOS.box, toon('#f5efe0'));
    trim.scale.set(6.2, 0.3, 4.8);
    trim.position.y = 3.35;
    g.add(trim);
    g.position.set(x, gy, z);
    g.rotation.y = yaw;
    scene.add(g);
    colliderAdd(x, z, 3.4);
  }

  function buildWindmill(rec) {
    if (!scene) return;
    var x = num(rec.x, 0);
    var z = num(rec.z, 0);
    var gy = heightAt(x, z);
    var g = new THREE.Group();
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 7, 8), toon('#e8e0cc'));
    tower.position.y = 3.5;
    tower.castShadow = true;
    g.add(tower);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1, 8), toon('#b4432f'));
    cap.position.y = 7.4;
    g.add(cap);
    var blades = new THREE.Group();
    var bladeMat = toon('#f5efe0');
    ensureCityGeos();
    for (var i = 0; i < 4; i++) {
      var b = new THREE.Mesh(UNIT_GEOS.box, bladeMat);
      b.scale.set(0.5, 3.2, 0.08);
      b.position.y = 1.7;
      var pivot = new THREE.Group();
      pivot.rotation.z = (i / 4) * Math.PI * 2;
      pivot.add(b);
      blades.add(pivot);
    }
    blades.position.set(0, 6.6, 1.15);
    g.add(blades);
    g.position.set(x, gy, z);
    scene.add(g);
    colliderAdd(x, z, 1.2);
    windmills.push({ blades: blades });
  }

  function stepWindmills(dt) {
    if (!windmills.length) return;
    var spin = (0.5 + wind * 0.5) * dt;
    for (var i = 0; i < windmills.length; i++) {
      windmills[i].blades.rotation.z += spin;
    }
  }

  function buildFence(rec) {
    if (!scene) return;
    ensureCityGeos();
    ensureDummies();
    var x1 = num(rec.x1, -8);
    var z1 = num(rec.z1, 0);
    var x2 = num(rec.x2, 8);
    var z2 = num(rec.z2, 0);
    var len = Math.sqrt((x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1));
    var posts = Math.min(48, Math.max(2, Math.floor(len / 1.6) + 1));
    if (fencePosts + posts > 256) {
      warnOnce('fence-max', 'muita cerquinha (teto 256 postes)');
      return;
    }
    fencePosts += posts;
    var yaw = yawForDir(x2 - x1, z2 - z1);
    var postIM = new THREE.InstancedMesh(UNIT_GEOS.cyl, speciesMat('#8a6a3f'), posts);
    var railIM = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#a8814f'), (posts - 1) * 2);
    postIM.castShadow = true;
    var ri = 0;
    for (var i = 0; i < posts; i++) {
      var t = posts === 1 ? 0 : i / (posts - 1);
      var px = x1 + (x2 - x1) * t;
      var pz = z1 + (z2 - z1) * t;
      var gy = heightAt(px, pz);
      _dummy.position.set(px, gy + 0.55, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.16, 1.1, 0.16);
      _dummy.updateMatrix();
      postIM.setMatrixAt(i, _dummy.matrix);
      colliderAdd(px, pz, 0.25);
      if (i < posts - 1) {
        var t2 = posts === 1 ? 0 : (i + 0.5) / (posts - 1);
        var mx = x1 + (x2 - x1) * t2;
        var mz = z1 + (z2 - z1) * t2;
        var my = (gy + heightAt(x1 + (x2 - x1) * ((i + 1) / (posts - 1)), z1 + (z2 - z1) * ((i + 1) / (posts - 1)))) / 2;
        for (var rr = 0; rr < 2; rr++) {
          _dummy.position.set(mx, my + 0.45 + rr * 0.35, mz);
          _dummy.rotation.set(0, yaw, 0);
          _dummy.scale.set(len / (posts - 1) + 0.1, 0.09, 0.07);
          _dummy.updateMatrix();
          railIM.setMatrixAt(ri++, _dummy.matrix);
        }
      }
    }
    postIM.instanceMatrix.needsUpdate = true;
    railIM.instanceMatrix.needsUpdate = true;
    scene.add(postIM);
    scene.add(railIM);
  }

  // Bichinhos instanciados (galinhas/vacas): 2 IMs por chamada (corpo+cabeça),
  // matrizes recompostas por quadro (bicar/balançar) + perambulação NPC-lite.
  var ANIMAL_KINDS = {
    galinhas: { body: '#f5efe0', head: '#e04f3f', s: 0.45, speed: 1.4 },
    vacas:    { body: '#f5efe0', head: '#3b2f26', s: 1.0, speed: 0.9 }
  };

  function buildAnimals(rec) {
    if (!scene) return;
    var kind = ANIMAL_KINDS[rec.kindName] || ANIMAL_KINDS.galinhas;
    var room = Math.max(0, 16 - animalsCount);
    var n = Math.min(room, clamp(num(rec.n, 4), 1, 16));
    if (n <= 0) {
      warnOnce('animal-max', 'muitos bichinhos (teto 16)');
      return;
    }
    animalsCount += n;
    ensureCityGeos();
    ensureDummies();
    var body = new THREE.InstancedMesh(UNIT_GEOS.sph, speciesMat(kind.body), n);
    var head = new THREE.InstancedMesh(UNIT_GEOS.sph, speciesMat(kind.head), n);
    body.castShadow = true;
    scene.add(body);
    scene.add(head);
    var rng = mulberry(Math.round(num(rec.x, 0) * 3 + num(rec.z, 0) * 5) + 77);
    var herd = { body: body, head: head, kind: kind, list: [] };
    for (var i = 0; i < n; i++) {
      herd.list.push({
        x: num(rec.x, 0) + (rng() * 2 - 1) * num(rec.r, 8),
        z: num(rec.z, 0) + (rng() * 2 - 1) * num(rec.r, 8),
        yaw: rng() * Math.PI * 2,
        home: { x: num(rec.x, 0), z: num(rec.z, 0), r: clamp(num(rec.r, 8), 2, 40) },
        target: { x: 0, z: 0 },
        going: false,
        waitT: rng() * 2,
        phase: rng() * 6
      });
    }
    // O rebanho anda: a esfera cobre a área inteira do passeio (nascem num quadrado de lado
    // 2r em volta de casa e andam até alvos no raio de casa), não as posições do 1º quadro.
    var hx = num(rec.x, 0);
    var hz = num(rec.z, 0);
    var reach = Math.max(Math.abs(num(rec.r, 8)), herd.list[0].home.r) * 1.42 + 4;
    body.boundingSphere = new THREE.Sphere(new THREE.Vector3(hx, heightAt(hx, hz), hz), reach);
    head.boundingSphere = body.boundingSphere.clone();
    herds.push(herd);
  }

  function stepAnimals(dt) {
    if (!herds.length) return;
    ensureDummies();
    for (var h = 0; h < herds.length; h++) {
      var herd = herds[h];
      for (var i = 0; i < herd.list.length; i++) {
        var an = herd.list[i];
        an.phase += dt * 4;
        var spd = 0;
        // Alvo reaproveitado (o mesmo objeto do bicho, reescrito a cada troca).
        if (an.going) {
          var dx = an.target.x - an.x;
          var dz = an.target.z - an.z;
          var d = Math.sqrt(dx * dx + dz * dz);
          if (d < 0.4) {
            an.going = false;
            an.waitT = 1 + Math.random() * 3;
          } else {
            an.yaw = Math.atan2(dx, dz);
            spd = herd.kind.speed;
            an.x += (dx / d) * spd * dt;
            an.z += (dz / d) * spd * dt;
          }
        } else {
          an.waitT -= dt;
          if (an.waitT <= 0) {
            var ang = Math.random() * Math.PI * 2;
            var rad = Math.sqrt(Math.random()) * an.home.r;
            an.target.x = an.home.x + Math.cos(ang) * rad;
            an.target.z = an.home.z + Math.sin(ang) * rad;
            an.going = true;
          }
        }
        var gy = heightAt(an.x, an.z);
        var s = herd.kind.s;
        var peck = spd > 0 ? 0 : Math.max(0, Math.sin(an.phase)) * 0.12 * s;
        _dummy.position.set(an.x, gy + 0.42 * s, an.z);
        _dummy.rotation.set(0, an.yaw, 0);
        _dummy.scale.set(0.8 * s, 0.7 * s, 1.1 * s);
        _dummy.updateMatrix();
        herd.body.setMatrixAt(i, _dummy.matrix);
        _dummy.position.set(
          an.x + Math.sin(an.yaw) * 0.5 * s,
          gy + 0.78 * s - peck,
          an.z + Math.cos(an.yaw) * 0.5 * s
        );
        _dummy.scale.set(0.34 * s, 0.34 * s, 0.34 * s);
        _dummy.updateMatrix();
        herd.head.setMatrixAt(i, _dummy.matrix);
      }
      herd.body.instanceMatrix.needsUpdate = true;
      herd.head.instanceMatrix.needsUpdate = true;
    }
  }

  // ---- 🌙 Lua: bandeira e foguete (as crateras vivem no heightAt) ----

  function buildFlag(rec) {
    if (!scene) return;
    if (flagsCount >= 8) {
      warnOnce('flag-max', 'muitas bandeiras (teto 8)');
      return;
    }
    flagsCount++;
    var x = num(rec.x, 0);
    var z = num(rec.z, 0);
    var gy = heightAt(x, z);
    var g = new THREE.Group();
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), toon('#d8dde6'));
    mast.position.y = 1.3;
    g.add(mast);
    var cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), new THREE.MeshBasicMaterial({ color: rec.color || '#ef4444', side: THREE.DoubleSide }));
    cloth.position.set(0.6, 2.2, 0);
    g.add(cloth);
    g.position.set(x, gy, z);
    scene.add(g);
  }

  function buildRocket(rec) {
    if (!scene) return;
    if (rocketsCount >= 8) {
      warnOnce('rocket-max', 'muitos foguetes (teto 8)');
      return;
    }
    rocketsCount++;
    var x = num(rec.x, 0);
    var z = num(rec.z, 0);
    var gy = heightAt(x, z);
    var g = new THREE.Group();
    var bodyMat = toon('#e8e8f0');
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 4.2, 12), bodyMat);
    body.position.y = 3.1;
    body.castShadow = true;
    g.add(body);
    var nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 12), toon('#e04f3f'));
    nose.position.y = 6;
    g.add(nose);
    var winMat = new THREE.MeshBasicMaterial({ color: '#9cc3e8' });
    var win = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), winMat);
    win.position.set(0, 3.8, 0.82);
    g.add(win);
    ensureCityGeos();
    var finMat = toon('#e04f3f');
    for (var i = 0; i < 4; i++) {
      var a = (i / 4) * Math.PI * 2;
      var fin = new THREE.Mesh(UNIT_GEOS.box, finMat);
      fin.scale.set(0.16, 1.6, 1.0);
      fin.position.set(Math.cos(a) * 1.1, 1.2, Math.sin(a) * 1.1);
      fin.rotation.y = -a;
      g.add(fin);
    }
    g.position.set(x, gy, z);
    scene.add(g);
    colliderAdd(x, z, 1.4);
  }

  // ---- 🚦 Trânsito: carrinhos educados que seguem o anel + semáforos ----

  var TRAFFIC_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#a855f7', '#f97316'];
  // Peças por carrinho (a 1ª — chassi — leva a COR do carro por instância).
  var TRAFFIC_PARTS = [
    { g: 'box', x: 0, y: 0.34, z: 0, sx: 1.3, sy: 0.42, sz: 2.3, tint: true },
    { g: 'box', color: '#dbeafe', x: 0, y: 0.66, z: -0.15, sx: 1.05, sy: 0.34, sz: 1.2 },
    { g: 'box', color: '#111827', x: 0, y: 0.16, z: 0.75, sx: 1.36, sy: 0.3, sz: 0.34 },
    { g: 'box', color: '#111827', x: 0, y: 0.16, z: -0.75, sx: 1.36, sy: 0.3, sz: 0.34 }
  ];

  function trafficLaneRadius(lane) {
    return cityGraph.ringR + (lane === 0 ? 1.25 : -1.25);
  }

  function buildTraffic() {
    if (!cityGraph) {
      warn('o trânsito precisa da cidadezinha — use "Construir a cidadezinha" antes');
      trafficCfg = null;
      return;
    }
    ensureCityGeos();
    ensureDummies();
    var n = trafficCfg.n;
    trafficCars = [];
    for (var i = 0; i < n; i++) {
      trafficCars.push({
        lane: i % 2,
        a: (i / n) * Math.PI * 2,
        speed: 0,
        hornCd: 0,
        blockT: 0
      });
    }
    trafficMesh = new THREE.InstancedMesh(
      UNIT_GEOS.box,
      toon('#ffffff'),
      n * TRAFFIC_PARTS.length
    );
    trafficMesh.castShadow = true;
    // Os carros andam pelo anel: a esfera é a do anel inteiro, fixa (a calculada sozinha
    // seria a das posições do 1º quadro e ficaria velha quando eles andassem).
    trafficMesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(cityGraph.cx, heightAt(cityGraph.cx, cityGraph.cz), cityGraph.cz),
      cityGraph.ringR + 4
    );
    for (var c = 0; c < n; c++) {
      var tint = new THREE.Color(TRAFFIC_COLORS[c % TRAFFIC_COLORS.length]);
      for (var p = 0; p < TRAFFIC_PARTS.length; p++) {
        trafficMesh.setColorAt(c * TRAFFIC_PARTS.length + p, TRAFFIC_PARTS[p].tint ? tint : new THREE.Color(TRAFFIC_PARTS[p].color));
      }
    }
    if (trafficMesh.instanceColor) trafficMesh.instanceColor.needsUpdate = true;
    (cityGroup || scene).add(trafficMesh);
    if (trafficCfg.sem) buildSemaphores();
    stepTrafficVisual();
  }

  // Semáforos SINCRONIZADOS nos 4 cruzamentos: anda (8s) → amarelo (1,5s) → para (5s).
  function buildSemaphores() {
    var G = cityGraph;
    ensureDummies();
    var postGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6);
    var postMat = toon('#374151');
    var bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.18), new THREE.MeshBasicMaterial({ color: '#ffffff' }), G.crossings.length * 3);
    for (var i = 0; i < G.crossings.length; i++) {
      var cr = G.crossings[i];
      // O poste fica no canto do cruzamento (fora da pista).
      var px = cr.x + Math.cos(cr.ang) * 3.4 - Math.sin(cr.ang) * 3.4;
      var pz = cr.z + Math.sin(cr.ang) * 3.4 + Math.cos(cr.ang) * 3.4;
      var post = new THREE.Mesh(postGeo, postMat);
      var gy = heightAt(px, pz);
      post.position.set(px, gy + 1.6, pz);
      (cityGroup || scene).add(post);
      for (var b = 0; b < 3; b++) {
        _dummy.position.set(px, gy + 3.0 - b * 0.36, pz);
        _dummy.rotation.set(0, cr.ang + Math.PI / 2, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        bulbs.setMatrixAt(i * 3 + b, _dummy.matrix);
      }
    }
    bulbs.instanceMatrix.needsUpdate = true;
    (cityGroup || scene).add(bulbs);
    semState = { t: 0, phase: 'anda', bulbMesh: bulbs, cols: [new THREE.Color(), new THREE.Color(), new THREE.Color()] };
    paintSemaphores();
  }

  function paintSemaphores() {
    if (!semState || !semState.bulbMesh) return;
    var on = semState.phase;
    // As 3 cores vivem no semáforo: a troca de fase (no laço) não cria THREE.Color.
    var red = semState.cols[0].set(on === 'para' ? '#ef4444' : '#3f1d1d');
    var amber = semState.cols[1].set(on === 'amarelo' ? '#fbbf24' : '#3f351d');
    var green = semState.cols[2].set(on === 'anda' ? '#22c55e' : '#1d3f28');
    var count = semState.bulbMesh.count / 3;
    for (var i = 0; i < count; i++) {
      semState.bulbMesh.setColorAt(i * 3 + 0, red);
      semState.bulbMesh.setColorAt(i * 3 + 1, amber);
      semState.bulbMesh.setColorAt(i * 3 + 2, green);
    }
    if (semState.bulbMesh.instanceColor) semState.bulbMesh.instanceColor.needsUpdate = true;
  }

  // Distância ANGULAR à frente (respeitando o sentido da lane).
  function trafficGapAhead(fromA, toA, dir) {
    var d = (toA - fromA) * dir;
    d = d % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    return d;
  }

  function stepTraffic(dt) {
    if (!trafficCfg || !trafficCars.length || !cityGraph) return;
    var G = cityGraph;
    // Fase do semáforo (soma dt → o bullet-time desacelera o ciclo junto).
    if (semState) {
      semState.t += dt;
      var dur = semState.phase === 'anda' ? 8 : semState.phase === 'amarelo' ? 1.5 : 5;
      if (semState.t >= dur) {
        semState.t = 0;
        semState.phase = semState.phase === 'anda' ? 'amarelo' : semState.phase === 'amarelo' ? 'para' : 'anda';
        paintSemaphores();
      }
    }
    var pj = playerXZ();
    for (var i = 0; i < trafficCars.length; i++) {
      var car = trafficCars[i];
      var R = trafficLaneRadius(car.lane);
      var dir = car.lane === 0 ? 1 : -1;
      // Obstáculo mais perto À FRENTE (em metros ao longo da lane).
      var gap = 999;
      for (var j = 0; j < trafficCars.length; j++) {
        if (j === i || trafficCars[j].lane !== car.lane) continue;
        var ga = trafficGapAhead(car.a, trafficCars[j].a, dir) * R;
        if (ga > 0.5 && ga < gap) gap = ga;
      }
      // O jogador parado na pista (perto do raio da lane) também segura.
      var pr = Math.sqrt((pj.x - G.cx) * (pj.x - G.cx) + (pj.z - G.cz) * (pj.z - G.cz));
      if (Math.abs(pr - R) < 2.2) {
        var pa = Math.atan2(pj.z - G.cz, pj.x - G.cx);
        var gp = trafficGapAhead(car.a, pa, dir) * R;
        if (gp > 0.2 && gp < gap) {
          gap = gp;
          if (gp < 6) {
            car.blockT += dt;
            if (car.blockT > 2 && car.hornCd <= 0) {
              beep(240, 0.12);
              car.hornCd = 3;
            }
          }
        }
      } else if (car.blockT > 0) {
        car.blockT = 0;
      }
      car.hornCd = Math.max(0, car.hornCd - dt);
      // Semáforo vermelho/amarelo: segura ANTES do próximo cruzamento.
      if (semState && semState.phase !== 'anda') {
        for (var k = 0; k < G.crossings.length; k++) {
          var ca = G.crossings[k].ang;
          var gs = trafficGapAhead(car.a, ca - dir * (2.8 / R), dir) * R;
          if (gs > 0.2 && gs < gap) gap = gs;
        }
      }
      // Freio 1-D: longe acelera até ~5 m/s; perto freia; colado para.
      var want = gap > 10 ? 5 : gap > 2.4 ? Math.max(0, (gap - 2.4) * 0.7) : 0;
      car.speed += (want - car.speed) * damp(6, dt);
      car.a += (car.speed * dt * dir) / R;
    }
    stepTrafficVisual();
  }

  function stepTrafficVisual() {
    if (!trafficMesh || !cityGraph) return;
    ensureDummies();
    var G = cityGraph;
    var cy = heightAt(G.cx, G.cz);
    for (var i = 0; i < trafficCars.length; i++) {
      var car = trafficCars[i];
      var R = trafficLaneRadius(car.lane);
      var dir = car.lane === 0 ? 1 : -1;
      var x = G.cx + Math.cos(car.a) * R;
      var z = G.cz + Math.sin(car.a) * R;
      // Frente (+z local) apontando o sentido de andar (tangente).
      var tx = -Math.sin(car.a) * dir;
      var tz = Math.cos(car.a) * dir;
      var yaw = Math.atan2(tx, tz);
      for (var p = 0; p < TRAFFIC_PARTS.length; p++) {
        var part = TRAFFIC_PARTS[p];
        _dummy.position.set(
          x + Math.sin(yaw) * (part.z || 0) + Math.cos(yaw) * (part.x || 0),
          cy + 0.06 + (part.y || 0),
          z + Math.cos(yaw) * (part.z || 0) - Math.sin(yaw) * (part.x || 0)
        );
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(part.sx || 1, part.sy || 1, part.sz || 1);
        _dummy.updateMatrix();
        trafficMesh.setMatrixAt(i * TRAFFIC_PARTS.length + p, _dummy.matrix);
      }
    }
    trafficMesh.instanceMatrix.needsUpdate = true;
  }

  function buildCity() {
    if (!scene || !cityCfg || !cityGraph) return;
    // Roda no máximo 1x por mundo: o city() recusa a 2ª cidade e o disposeAll zera tudo.
    cityGroup = new THREE.Group();
    scene.add(cityGroup);
    var G = cityGraph;
    var cy = heightAt(G.cx, G.cz);
    buildCityRoads(cy);
    buildCityMarkings(cy);
    var lots = cityLots();
    var pieces = [];
    buildCityBuildings(lots, pieces);
    buildCityHedges(cy, pieces);
    flushCityPieces(pieces);
    buildCityCoreto(cy);
    // Postes nos 4 cruzamentos do anel (entram no orçamento normal de luz).
    for (var i = 0; i < G.crossings.length; i++) {
      addLamp(G.crossings[i].x + 3.4, G.crossings[i].z + 3.4);
    }
    // Varais da praça: quadrado entre os 4 postes diagonais.
    var vp = [];
    for (var v = 0; v < 4; v++) {
      var a = (v / 4) * Math.PI * 2 + Math.PI / 4;
      vp.push({ x: G.cx + Math.cos(a) * (G.plazaR - 0.8), z: G.cz + Math.sin(a) * (G.plazaR - 0.8) });
    }
    for (var sImp = 0; sImp < 4; sImp++) {
      var q1 = vp[sImp];
      var q2 = vp[(sImp + 1) % 4];
      buildStringSpan(q1.x, q1.z, q2.x, q2.z);
    }
    if (!waterCfg) buildCityLake(cy);
    if (cityCfg.mode === 'neon') buildCityNeon(lots, cy);
  }

  // ---- Mundo v4: composição urbana procedural de alto nível ----

  var DISTRICT_PALETTES = {
    residencial: ['#f7c9b5', '#f6d7a7', '#bfe3d0', '#bdd7ee'],
    comercial: ['#f59e0b', '#22c55e', '#38bdf8', '#f472b6'],
    educacao: ['#f4c95d', '#e07a5f', '#81b29a', '#3d5a80'],
    saude: ['#f8fafc', '#dbeafe', '#bfdbfe', '#fecaca'],
    industrial: ['#64748b', '#94a3b8', '#78716c', '#a8a29e'],
    turistico: ['#fb7185', '#fbbf24', '#2dd4bf', '#60a5fa']
  };
  var HOUSE_PALETTES = {
    coloridas: ['#fb7185', '#fbbf24', '#34d399', '#60a5fa', '#c084fc'],
    praia: ['#fef3c7', '#bae6fd', '#fecdd3', '#ccfbf1'],
    modernas: ['#f8fafc', '#cbd5e1', '#64748b', '#1e293b'],
    campo: ['#f5deb3', '#d6b98c', '#b7c99d', '#e8c07d']
  };

  function roadSegments(rec) {
    var cx = num(rec.x, 0);
    var cz = num(rec.z, 0);
    var size = clamp(num(rec.size, 80), 20, 240);
    var halfSize = size * 0.5;
    var layout = text(rec.layout, 'grade');
    var segments = [];
    if (layout === 'radial') {
      for (var ray = 0; ray < 6; ray++) {
        var angle = ray * Math.PI / 3;
        segments.push({ x1: cx, z1: cz, x2: cx + Math.cos(angle) * halfSize, z2: cz + Math.sin(angle) * halfSize });
      }
      return segments;
    }
    if (layout === 'organica') {
      segments.push({ x1: cx - halfSize, z1: cz - size * 0.18, x2: cx + halfSize, z2: cz + size * 0.12 });
      segments.push({ x1: cx - halfSize, z1: cz + size * 0.28, x2: cx + halfSize, z2: cz + size * 0.18 });
      segments.push({ x1: cx - size * 0.22, z1: cz - halfSize, x2: cx + size * 0.08, z2: cz + halfSize });
      segments.push({ x1: cx + size * 0.3, z1: cz - halfSize, x2: cx + size * 0.18, z2: cz + halfSize });
      return segments;
    }
    for (var line = -1; line <= 1; line++) {
      var offset = line * size / 3;
      segments.push({ x1: cx - halfSize, z1: cz + offset, x2: cx + halfSize, z2: cz + offset });
      segments.push({ x1: cx + offset, z1: cz - halfSize, x2: cx + offset, z2: cz + halfSize });
    }
    return segments;
  }

  function reserveRoadGrid(rec) {
    var segments = roadSegments(rec);
    var width = clamp(num(rec.width, 6), 2, 18);
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      terrainMods.push({
        kind: 'path', x1: seg.x1, z1: seg.z1, x2: seg.x2, z2: seg.z2,
        w: width, y1: baseHeightAt(seg.x1, seg.z1), y2: baseHeightAt(seg.x2, seg.z2)
      });
    }
  }

  function buildRoadGrid(rec) {
    if (!scene) return;
    ensureCityGeos();
    ensureDummies();
    var segments = roadSegments(rec);
    var width = clamp(num(rec.width, 6), 2, 18);
    var pieces = [];
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      var dx = seg.x2 - seg.x1;
      var dz = seg.z2 - seg.z1;
      var distance = Math.sqrt(dx * dx + dz * dz);
      var steps = Math.max(1, Math.ceil(distance / 8));
      for (var step = 0; step < steps; step++) {
        var t0 = step / steps;
        var t1 = (step + 1) / steps;
        var px = seg.x1 + dx * (t0 + t1) * 0.5;
        var pz = seg.z1 + dz * (t0 + t1) * 0.5;
        pieces.push({ x: px, z: pz, len: distance / steps, yaw: Math.atan2(dx, dz) });
      }
    }
    var road = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#3f4854'), pieces.length);
    var stripe = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#f8fafc'), pieces.length);
    road.receiveShadow = true;
    for (var p = 0; p < pieces.length; p++) {
      var item = pieces[p];
      var gy = heightAt(item.x, item.z);
      _dummy.position.set(item.x, gy + 0.045, item.z);
      _dummy.rotation.set(0, item.yaw, 0);
      _dummy.scale.set(width, 0.08, item.len + 0.15);
      _dummy.updateMatrix();
      road.setMatrixAt(p, _dummy.matrix);
      _dummy.position.y = gy + 0.09;
      _dummy.scale.set(0.13, 0.03, Math.min(2.4, item.len * 0.55));
      _dummy.updateMatrix();
      stripe.setMatrixAt(p, _dummy.matrix);
    }
    road.instanceMatrix.needsUpdate = true;
    stripe.instanceMatrix.needsUpdate = true;
    scene.add(road);
    scene.add(stripe);
  }

  function buildDistrict(rec) {
    if (!scene) return;
    ensureCityGeos();
    ensureDummies();
    var kind = text(rec.districtKind || rec.kind, 'residencial');
    var palette = DISTRICT_PALETTES[kind] || DISTRICT_PALETTES.residencial;
    var cx = num(rec.x, 0);
    var cz = num(rec.z, 0);
    var size = clamp(num(rec.size, 48), 20, 120);
    var count = renderBudget.isLight() ? 9 : 16;
    var side = Math.round(Math.sqrt(count));
    var gap = size / side;
    var buildings = [];
    var rng = mulberry(1701 + Math.round(cx * 17 + cz * 29 + size));
    for (var row = 0; row < side; row++) {
      for (var col = 0; col < side; col++) {
        var x = cx + (col - (side - 1) * 0.5) * gap;
        var z = cz + (row - (side - 1) * 0.5) * gap;
        var tall = kind === 'comercial' || kind === 'industrial';
        var h = (tall ? 5 : 3) + rng() * (tall ? 9 : 4);
        if (kind === 'educacao') h = 3.5 + rng() * 2;
        if (kind === 'saude') h = 4 + rng() * 3;
        var w = gap * (0.48 + rng() * 0.16);
        var d = gap * (0.48 + rng() * 0.16);
        buildings.push({ x: x, z: z, y: heightAt(x, z), w: w, d: d, h: h, color: palette[(row * side + col) % palette.length] });
        colliderAdd(x, z, Math.max(w, d) * 0.48);
      }
    }
    var walls = new THREE.InstancedMesh(UNIT_GEOS.box, toon('#ffffff'), buildings.length);
    var roofs = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat(kind === 'industrial' ? '#334155' : '#7c4a3b'), buildings.length);
    var windows = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#bde3ff'), buildings.length);
    walls.castShadow = true;
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      _dummy.position.set(b.x, b.y + b.h * 0.5, b.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(b.w, b.h, b.d);
      _dummy.updateMatrix();
      walls.setMatrixAt(i, _dummy.matrix);
      walls.setColorAt(i, new THREE.Color(b.color));
      _dummy.position.y = b.y + b.h + 0.15;
      _dummy.scale.set(b.w + 0.35, 0.3, b.d + 0.35);
      _dummy.updateMatrix();
      roofs.setMatrixAt(i, _dummy.matrix);
      _dummy.position.set(b.x, b.y + b.h * 0.58, b.z + b.d * 0.505);
      _dummy.scale.set(b.w * 0.6, Math.max(0.7, b.h * 0.36), 0.08);
      _dummy.updateMatrix();
      windows.setMatrixAt(i, _dummy.matrix);
    }
    walls.instanceMatrix.needsUpdate = true;
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    windows.instanceMatrix.needsUpdate = true;
    scene.add(walls);
    scene.add(roofs);
    scene.add(windows);
  }

  function buildHouseRow(rec) {
    if (!scene) return;
    ensureCityGeos();
    ensureDummies();
    var count = Math.round(clamp(num(rec.n, 8), 1, 40));
    var x1 = num(rec.x1, -30);
    var z1 = num(rec.z1, 15);
    var x2 = num(rec.x2, 30);
    var z2 = num(rec.z2, 15);
    var dx = x2 - x1;
    var dz = z2 - z1;
    var distance = Math.sqrt(dx * dx + dz * dz);
    var houseW = clamp(distance / Math.max(1, count) * 0.72, 2.6, 6);
    var style = text(rec.style, 'coloridas');
    var palette = HOUSE_PALETTES[style] || HOUSE_PALETTES.coloridas;
    var yaw = Math.atan2(dx, dz) + Math.PI * 0.5;
    var walls = new THREE.InstancedMesh(UNIT_GEOS.box, toon('#ffffff'), count);
    var roofs = new THREE.InstancedMesh(UNIT_GEOS.pyr, speciesMat(style === 'modernas' ? '#334155' : '#8b4a3b'), count);
    var doors = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#5b3a29'), count);
    var windows = new THREE.InstancedMesh(UNIT_GEOS.box, speciesMat('#bde3ff'), count * 2);
    walls.castShadow = true;
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0.5 : i / (count - 1);
      var x = x1 + dx * t;
      var z = z1 + dz * t;
      var gy = heightAt(x, z);
      var h = style === 'modernas' ? 4.2 : 3.2;
      _dummy.position.set(x, gy + h * 0.5, z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(houseW, h, 4.2);
      _dummy.updateMatrix();
      walls.setMatrixAt(i, _dummy.matrix);
      walls.setColorAt(i, new THREE.Color(palette[i % palette.length]));
      _dummy.position.y = gy + h + 1.0;
      _dummy.scale.set(houseW + 0.7, 2, 5);
      _dummy.updateMatrix();
      roofs.setMatrixAt(i, _dummy.matrix);
      var forwardX = Math.sin(yaw);
      var forwardZ = Math.cos(yaw);
      var rightX = Math.cos(yaw);
      var rightZ = -Math.sin(yaw);
      _dummy.position.set(x + forwardX * 2.12, gy + 0.95, z + forwardZ * 2.12);
      _dummy.scale.set(0.85, 1.9, 0.1);
      _dummy.updateMatrix();
      doors.setMatrixAt(i, _dummy.matrix);
      for (var wi = 0; wi < 2; wi++) {
        var sideOffset = wi === 0 ? -houseW * 0.27 : houseW * 0.27;
        _dummy.position.set(
          x + forwardX * 2.13 + rightX * sideOffset,
          gy + 1.85,
          z + forwardZ * 2.13 + rightZ * sideOffset
        );
        _dummy.scale.set(0.72, 0.82, 0.08);
        _dummy.updateMatrix();
        windows.setMatrixAt(i * 2 + wi, _dummy.matrix);
      }
      colliderAdd(x, z, Math.max(houseW, 4.2) * 0.48);
    }
    walls.instanceMatrix.needsUpdate = true;
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    doors.instanceMatrix.needsUpdate = true;
    windows.instanceMatrix.needsUpdate = true;
    scene.add(walls);
    scene.add(roofs);
    scene.add(doors);
    scene.add(windows);
  }

  function applyQualitySelection(mode) {
    var selected = text(mode, 'automatica');
    if (selected !== 'automatica' && selected !== 'alta' && selected !== 'desempenho') selected = 'automatica';
    renderBudget.setMode(selected === 'desempenho' ? 'leve' : selected);
  }

  function inventoryStorageKey() {
    var project = 'projeto';
    if (typeof document !== 'undefined' && document.title) project = document.title;
    return 'sz:w3d:inventario:' + project.slice(0, 80);
  }

  function inventoryLoad() {
    if (inventoryLoaded) return;
    inventoryLoaded = true;
    var raw = shimGet(inventoryStorageKey());
    if (!raw) return;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') return;
    var keys = Object.keys(parsed);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var amount = num(parsed[key], 0);
      if (amount > 0) inventoryData[key] = Math.floor(amount);
    }
  }

  function inventoryItem(value) {
    var key = text(value, 'item').trim().slice(0, 60);
    if (!key) key = 'item';
    return key;
  }

  function inventorySave() {
    shimSet(inventoryStorageKey(), JSON.stringify(inventoryData));
  }

  function inventoryAmount(item) {
    inventoryLoad();
    var key = inventoryItem(item);
    return Math.max(0, Math.floor(num(inventoryData[key], 0)));
  }

  function inventoryChange(item, delta) {
    inventoryLoad();
    var key = inventoryItem(item);
    var next = Math.max(0, inventoryAmount(key) + Math.floor(num(delta, 0)));
    inventoryData[key] = next;
    inventorySave();
    return next;
  }

  var FIREFLY_AMOUNTS = { pouca: 30, media: 80, muita: 150 };

  function buildFireflies(amount) {
    if (firefliesPts) {
      try {
        scene.remove(firefliesPts.mesh);
        firefliesPts.mesh.geometry.dispose();
        firefliesPts.mat.dispose();
      } catch (e) {}
      firefliesPts = null;
    }
    var n = FIREFLY_AMOUNTS[amount] || 0;
    if (!scene || n <= 0) return;
    var rng = mulberry(4242);
    var home = new Float32Array(n * 3);
    var lim = config.world / 2 - 4;
    for (var i = 0; i < n; i++) {
      home[i * 3] = (rng() * 2 - 1) * lim;
      home[i * 3 + 2] = (rng() * 2 - 1) * lim;
      home[i * 3 + 1] = heightAt(home[i * 3], home[i * 3 + 2]) + 0.8 + rng() * 1.6;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(home.slice(), 3));
    var mat = new THREE.PointsMaterial({ color: '#fef08a', size: 0.35, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
    var tex = ensureSpriteTex();
    if (tex) mat.map = tex;
    var mesh = new THREE.Points(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    firefliesPts = { mesh: mesh, mat: mat, home: home, n: n };
  }

  function stepFireflies() {
    if (!firefliesPts) return;
    firefliesPts.mat.opacity = nightAmount * 0.9;
    if (nightAmount < 0.02) return;
    var pos = firefliesPts.mesh.geometry.getAttribute('position');
    var t = playTime;
    for (var i = 0; i < firefliesPts.n; i++) {
      var hx = firefliesPts.home[i * 3];
      var hy = firefliesPts.home[i * 3 + 1];
      var hz = firefliesPts.home[i * 3 + 2];
      pos.setXYZ(
        i,
        hx + Math.sin(t * 0.9 + i * 1.7) * 1.2,
        hy + Math.sin(t * 1.3 + i * 0.9) * 0.5,
        hz + Math.cos(t * 0.7 + i * 2.3) * 1.2
      );
    }
    pos.needsUpdate = true;
  }

  function addCampfire(x, z) {
    if (!scene) return;
    if (campfires.length >= CAMP_MAX) {
      warnOnce('camp-max', 'muitas fogueiras (teto ' + CAMP_MAX + ')');
      return;
    }
    var cx = num(x, 0);
    var cz = num(z, 0);
    var gy = heightAt(cx, cz);
    var g = new THREE.Group();
    var logMat = toon('#7c4a2d');
    var log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), logMat);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.6;
    log1.position.y = 0.14;
    g.add(log1);
    var log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), logMat);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.6;
    log2.position.y = 0.16;
    g.add(log2);
    g.position.set(cx, gy, cz);
    scene.add(g);
    var n = 18;
    var pos = new Float32Array(n * 3);
    var seeds = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      seeds[i] = Math.random();
      pos[i * 3] = cx + (Math.random() - 0.5) * 0.5;
      pos[i * 3 + 1] = gy + Math.random() * 1.2;
      pos[i * 3 + 2] = cz + (Math.random() - 0.5) * 0.5;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ color: '#fb923c', size: 0.5, transparent: true, opacity: 0.95, depthWrite: false });
    var tex = ensureSpriteTex();
    if (tex) mat.map = tex;
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    campfires.push({ x: cx, z: cz, gy: gy, pts: pts, seeds: seeds, n: n });
  }

  function stepCampfires(dt) {
    for (var c = 0; c < campfires.length; c++) {
      var cf = campfires[c];
      var pos = cf.pts.geometry.getAttribute('position');
      for (var i = 0; i < cf.n; i++) {
        var y = pos.getY(i) + (0.8 + cf.seeds[i]) * dt;
        if (y > cf.gy + 1.3) y = cf.gy + 0.1;
        pos.setXYZ(
          i,
          cf.x + Math.sin(playTime * 6 + i * 2.1) * 0.14 * cf.seeds[i],
          y,
          cf.z + Math.cos(playTime * 5 + i * 1.3) * 0.14 * cf.seeds[i]
        );
      }
      pos.needsUpdate = true;
      // Tocar na fogueira (a pé ou dirigindo) grava o CHECKPOINT do resgate da água.
      var me = focusState();
      if (me) {
        var dx = me.x - cf.x;
        var dz = me.z - cf.z;
        if (dx * dx + dz * dz < 25) {
          if (!_campRespawn) _campRespawn = { x: 0, z: 0 };
          _campRespawn.x = cf.x;
          _campRespawn.z = cf.z;
        }
      }
    }
  }

  // ---- R13: empurráveis (bagunça física), letras, caixas explosivas ----

  var PUSH_TYPES = {
    tijolo:   { g: 'box', sx: 0.55, sy: 0.3, sz: 0.28, color: '#b45309', r: 0.4 },
    banco:    { g: 'box', sx: 1.3, sy: 0.42, sz: 0.45, color: '#8b5a2b', r: 0.7 },
    cerca:    { g: 'box', sx: 1.5, sy: 0.95, sz: 0.09, color: '#9a7b4f', r: 0.8 },
    lanterna: { g: 'cyl', sx: 0.3, sy: 0.55, sz: 0.3, color: '#fbbf24', r: 0.3 },
    cone:     { g: 'cone', sx: 0.5, sy: 0.7, sz: 0.5, color: '#f97316', r: 0.35 }
  };

  function ensurePushIM(type) {
    if (!pushIM) pushIM = {};
    if (pushIM[type]) return pushIM[type];
    var spec = PUSH_TYPES[type];
    var geos = ensureUnitGeos();
    var geo = spec.g === 'cyl' ? geos.cyl : spec.g === 'cone' ? geos.cone : new THREE.BoxGeometry(1, 1, 1);
    var im = new THREE.InstancedMesh(geo, toon(spec.color), 80);
    im.count = 0;
    im.castShadow = true;
    im.frustumCulled = false;
    scene.add(im);
    pushIM[type] = { mesh: im, spec: spec };
    return pushIM[type];
  }

  function addPushable(type, x, z) {
    if (!scene || !PUSH_TYPES[type]) return;
    if (pushables.length >= PUSH_MAX) {
      warnOnce('push-max', 'muitos objetos empurráveis (teto ' + PUSH_MAX + ') — os novos foram ignorados');
      return;
    }
    var slot = ensurePushIM(type);
    var idx = slot.mesh.count;
    if (idx >= 80) {
      warnOnce('push-type-max-' + type, 'muitos "' + type + '" (teto 80 por tipo)');
      return;
    }
    slot.mesh.count = idx + 1;
    var p = {
      type: type, im: slot, idx: idx,
      x: num(x, 0), z: num(z, 0), y: 0, vx: 0, vz: 0, vy: 0,
      spin: 0, yaw: Math.random() * Math.PI * 2,
      home: { x: num(x, 0), z: num(z, 0), yaw: 0 }, sink: 0, live: started
    };
    p.home.yaw = p.yaw;
    p.y = heightAt(p.x, p.z) + slot.spec.sy / 2;
    pushables.push(p);
    writePushable(p);
  }

  function writePushable(p) {
    if (!_dummy) _dummy = new THREE.Object3D();
    var spec = p.im.spec;
    _dummy.position.set(p.x, p.y, p.z);
    _dummy.rotation.set(0, p.yaw, 0);
    _dummy.scale.set(spec.sx, spec.sy, spec.sz);
    _dummy.updateMatrix();
    p.im.mesh.setMatrixAt(p.idx, _dummy.matrix);
    p.im.mesh.instanceMatrix.needsUpdate = true;
  }

  // Letras físicas: caixas com a LETRA pintada (CanvasTexture cacheada por char).
  function letterTexture(ch) {
    if (!_letterTexCache) _letterTexCache = {};
    if (_letterTexCache[ch]) return _letterTexCache[ch];
    var cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    var g = cv.getContext('2d');
    if (!g) return null;
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#0f172a';
    g.font = '900 96px ' + _szGameUIFont;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ch, 64, 70);
    var tex = new THREE.CanvasTexture(cv);
    _letterTexCache[ch] = tex;
    return tex;
  }

  function addLetters(word, x, z, s) {
    if (!scene) return;
    var w = text(word, 'OI').toUpperCase();
    var size = clamp(num(s, 1), 0.4, 3);
    var bx = num(x, 0);
    var bz = num(z, 0);
    for (var i = 0; i < w.length; i++) {
      var ch = w.charAt(i);
      if (ch === ' ') continue;
      if (lettersCount >= LETTERS_MAX) {
        warnOnce('letters-max', 'muitas letras (teto ' + LETTERS_MAX + ') — o resto da palavra ficou de fora');
        return;
      }
      lettersCount++;
      var tex = letterTexture(ch);
      var mat = tex
        ? new THREE.MeshBasicMaterial({ map: tex })
        : new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      var box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat);
      box.castShadow = true;
      var lx = bx + (i - (w.length - 1) / 2) * size;
      var p = {
        type: 'letra', mesh: box, x: lx, z: bz, y: 0, vx: 0, vz: 0, vy: 0,
        spin: 0, yaw: 0, home: { x: lx, z: bz, yaw: 0 }, sink: 0, scale: size * 0.9, live: started
      };
      p.y = heightAt(lx, bz) + size * 0.45;
      box.scale.setScalar(size * 0.9 / 0.9);
      box.position.set(p.x, p.y, p.z);
      scene.add(box);
      pushables.push(p);
    }
  }

  function pushImpulse(p, ix, iz, force) {
    p.vx += ix * force;
    p.vz += iz * force;
    p.vy += force * 0.35;
    p.spin += (Math.random() - 0.5) * force * 2;
  }

  function stepPushables(dt) {
    if (!pushables.length) return;
    var s = focusState();
    var sReach = playerReach(s);
    var sSpeed = playerSpeed(s);
    for (var i = 0; i < pushables.length; i++) {
      var p = pushables[i];
      var spec = p.im ? p.im.spec : { sy: p.scale || 0.9, r: (p.scale || 0.9) * 0.55 };
      // Afundou na água: espera 2 s e renasce em casa.
      if (p.sink > 0) {
        p.sink -= dt;
        if (p.sink <= 0) {
          p.x = p.home.x;
          p.z = p.home.z;
          p.vx = p.vz = p.vy = 0;
          p.y = heightAt(p.x, p.z) + spec.sy / 2;
        } else {
          continue;
        }
      }
      // Encostão do jogador (a pé ou dirigindo): impulso proporcional à velocidade.
      if (s) {
        var dx = p.x - s.x;
        var dz = p.z - s.z;
        var rr = spec.r + sReach;
        var d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && sSpeed > 0.8) {
          var d = Math.sqrt(d2) || 0.01;
          pushImpulse(p, dx / d, dz / d, Math.min(10, sSpeed * 0.55));
          if (s === carState) s.speed *= 0.92;
          if (sSpeed > 6) beep(160, 0.05);
        }
      }
      var moving = Math.abs(p.vx) + Math.abs(p.vz) + Math.abs(p.vy) > 0.02;
      if (moving) {
        p.vy -= GRAV * 0.8 * gravityScale * dt;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.y += p.vy * dt;
        var gy = heightAt(p.x, p.z) + spec.sy / 2;
        if (p.y <= gy) {
          p.y = gy;
          p.vy = p.vy < -3 ? -p.vy * 0.3 : 0;
          p.vx *= 0.86;
          p.vz *= 0.86;
        }
        p.yaw += p.spin * dt;
        p.spin *= 0.94;
        // Caiu na água funda: afunda e agenda o renascimento.
        if (waterCfg && waterCfg.y - p.y > 0.6) {
          p.sink = 2;
          p.y = -9999;
        }
        if (p.im) writePushable(p);
        if (p.mesh) {
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.rotation.y = p.yaw;
        }
      }
    }
  }

  // Caixa explosiva: detona no encostão forte; explosão em CADEIA com atraso.
  function addExplosive(x, z) {
    if (!scene) return;
    // Teto das caixas VIVAS (as que já explodiram saem da lista no próximo quadro).
    var live = 0;
    for (var li = 0; li < explosives.length; li++) if (!explosives[li].done) live++;
    if (live >= EXPLOSIVES_MAX) {
      warnOnce('explosives-max', 'muitas caixas explosivas (teto ' + EXPLOSIVES_MAX + ')');
      return;
    }
    var mat = toon('#dc2626');
    var box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat);
    var bx = num(x, 0);
    var bz = num(z, 0);
    box.position.set(bx, heightAt(bx, bz) + 0.45, bz);
    box.castShadow = true;
    scene.add(box);
    var tampa = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 0.94), toon('#7f1d1d'));
    tampa.position.y = 0.4;
    box.add(tampa);
    var ex = { mesh: box, x: bx, z: bz, fuse: -1, done: false, live: started };
    explosives.push(ex);
    if (!started) explosiveHome.push(ex);
    return ex;
  }

  function detonate(ex) {
    if (ex.done) return;
    ex.done = true;
    try { scene.remove(ex.mesh); } catch (e) { warnOnce('remove-explosive', 'não consegui remover a caixa explosiva', e); }
    disposeObjectTree(ex.mesh, true);
    // Bola de fogo que incha e some + faíscas do pool de festa.
    var bm = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.9 });
    var ball = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), bm);
    ball.position.set(ex.x, heightAt(ex.x, ex.z) + 1, ex.z);
    scene.add(ball);
    boomSpheres.push({ mesh: ball, t: 0 });
    ensureParty();
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 3 + Math.random() * 6;
      spawnParty(ex.x, heightAt(ex.x, ex.z) + 1, ex.z, Math.cos(a) * sp, 2 + Math.random() * 5, Math.sin(a) * sp, 1.1, 8, 0, i % 2 ? '#f97316' : '#fde68a');
    }
    beep(52, 0.4);
    beep(90, 0.2);
    // Impulso radial: empurráveis, pinos/caixas do boliche e o carrinho.
    var R = 8;
    for (var pi = 0; pi < pushables.length; pi++) {
      var p = pushables[pi];
      var dx = p.x - ex.x;
      var dz = p.z - ex.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < R) pushImpulse(p, dx / (d || 0.01), dz / (d || 0.01), (1 - d / R) * 14);
    }
    for (var ki = 0; ki < knockables.length; ki++) {
      var k = knockables[ki];
      var kdx = k.x - ex.x;
      var kdz = k.z - ex.z;
      var kd = Math.sqrt(kdx * kdx + kdz * kdz);
      if (kd < R) {
        k.vx += (kdx / (kd || 0.01)) * (1 - kd / R) * 10;
        k.vz += (kdz / (kd || 0.01)) * (1 - kd / R) * 10;
        k.vy += (1 - kd / R) * 6;
      }
    }
    if (carState) {
      var cdx = carState.x - ex.x;
      var cdz = carState.z - ex.z;
      var cd = Math.sqrt(cdx * cdx + cdz * cdz);
      if (cd < R) {
        carState.vy = Math.max(carState.vy, (1 - cd / R) * 9);
        carState.airborne = true;
        carState.pitchV += 2;
        _shakeT = Math.max(_shakeT, 0.5);
        _shakeAmp = Math.max(_shakeAmp, 0.4);
        // Bullet-time: explosão que te pega liga a câmera lenta.
        timeScale = 0.3;
      }
    }
    // A pé, a explosão também te joga pro alto.
    if (personState && personCfg && !driving) {
      var pdx = personState.x - ex.x;
      var pdz = personState.z - ex.z;
      var pd = Math.sqrt(pdx * pdx + pdz * pdz);
      if (pd < R) {
        personState.vy = Math.max(personState.vy, (1 - pd / R) * 9);
        personState.airborne = true;
        _shakeT = Math.max(_shakeT, 0.5);
        _shakeAmp = Math.max(_shakeAmp, 0.4);
        timeScale = 0.3;
      }
    }
    // Cadeia: vizinhos explodem com um respiro (fica CINEMA).
    for (var ei = 0; ei < explosives.length; ei++) {
      var other = explosives[ei];
      if (other.done || other.fuse >= 0) continue;
      var odx = other.x - ex.x;
      var odz = other.z - ex.z;
      if (Math.sqrt(odx * odx + odz * odz) < 6) other.fuse = 0.15;
    }
    for (var hi = 0; hi < explosionHooks.length; hi++) {
      try { explosionHooks[hi](); } catch (e2) {
        warnOnce('hook-boom-' + hi, 'erro no "Quando algo explodir"', e2);
      }
    }
  }

  function stepExplosives(dt) {
    // As que já explodiram saem do registro (caixas nascem e explodem a jogo inteiro).
    var alive = 0;
    for (var a = 0; a < explosives.length; a++) if (!explosives[a].done) explosives[alive++] = explosives[a];
    explosives.length = alive;
    for (var i = 0; i < explosives.length; i++) {
      var ex = explosives[i];
      if (ex.done) continue;
      if (ex.fuse >= 0) {
        ex.fuse -= dt;
        if (ex.fuse <= 0) detonate(ex);
        continue;
      }
      // Encostar andando/correndo a pé ou dirigindo detona (parado não).
      var me = focusState();
      if (me) {
        var dx = ex.x - me.x;
        var dz = ex.z - me.z;
        var touch = me === carState ? 2.6 : 1.5;
        if (dx * dx + dz * dz < touch && playerSpeed(me) > 3) detonate(ex);
      }
    }
    for (var b = boomSpheres.length - 1; b >= 0; b--) {
      var bs = boomSpheres[b];
      bs.t += dt;
      var k = bs.t / 0.45;
      if (k >= 1) {
        try {
          scene.remove(bs.mesh);
          bs.mesh.geometry.dispose();
          bs.mesh.material.dispose();
        } catch (e) {}
        boomSpheres.splice(b, 1);
      } else {
        bs.mesh.scale.setScalar(1 + k * 5);
        bs.mesh.material.opacity = 0.9 * (1 - k);
      }
    }
  }

  // ---- R11: buzina / luzes / marcas de pneu / lua / vinheta de turbo ----

  // Bip curto de UI (konami, celebrações) — oscilador descartável.
  function beep(freq, dur) {
    var ac = ensureAudioCtx();
    if (!ac) return;
    try {
      var o = ac.createOscillator();
      var g = ac.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      g.gain.setTargetAtTime(0.0001, ac.currentTime + dur, 0.03);
      o.stop(ac.currentTime + dur + 0.2);
    } catch (e) {}
  }

  function startHorn() {
    var ac = ensureAudioCtx();
    if (ac && !hornOsc1) {
      try {
        hornGain = ac.createGain();
        hornGain.gain.value = 0.0001;
        hornGain.connect(ac.destination);
        hornOsc1 = ac.createOscillator();
        hornOsc1.type = 'square';
        hornOsc1.frequency.value = 392;
        hornOsc2 = ac.createOscillator();
        hornOsc2.type = 'square';
        hornOsc2.frequency.value = 494;
        hornOsc1.connect(hornGain);
        hornOsc2.connect(hornGain);
        hornOsc1.start();
        hornOsc2.start();
        hornGain.gain.setTargetAtTime(0.06, ac.currentTime, 0.02);
      } catch (e) {}
    }
    // O "pulinho" do folio: a carroceria dá uma amassadinha ao buzinar.
    hornSquashV -= 3.2;
    for (var i = 0; i < hornHooks.length; i++) {
      try { hornHooks[i](); } catch (e2) {
        warnOnce('hook-horn-' + i, 'erro no "Quando buzinar"', e2);
      }
    }
  }

  function stopHorn() {
    try {
      if (hornGain && _audioCtx) hornGain.gain.setTargetAtTime(0.0001, _audioCtx.currentTime, 0.03);
    } catch (e) {}
    try { if (hornOsc1) hornOsc1.stop(_audioCtx ? _audioCtx.currentTime + 0.2 : 0); } catch (e) {}
    try { if (hornOsc2) hornOsc2.stop(_audioCtx ? _audioCtx.currentTime + 0.2 : 0); } catch (e) {}
    hornOsc1 = null;
    hornOsc2 = null;
    hornGain = null;
  }

  function stepHorn(dt) {
    if (carBody) {
      hornSquashV += ((0 - hornSquash) * 60 - hornSquashV * 10) * dt;
      hornSquash += hornSquashV * dt;
      carBody.scale.y = 1 + clamp(hornSquash, -0.35, 0.2) * 0.4;
    }
    if (!hornCfg || !carState) return;
    // buzina só DENTRO do carrinho
    if (personCfg && !driving) return;
    var held = isDown('h');
    if (held && !hornOsc1 && !_hornHeld) startHorn();
    if (!held && hornOsc1) stopHorn();
    _hornHeld = held;
  }

  // Anel de quads das marcas de pneu (1 draw call; alpha por vértice com fade).
  function ensureTireMesh() {
    if (tireMesh || !scene) return;
    tireGeo = new THREE.BufferGeometry();
    var pos = new Float32Array(TIRE_N * 4 * 3);
    var alp = new Float32Array(TIRE_N * 4);
    var idx = [];
    for (var i = 0; i < TIRE_N; i++) {
      var b = i * 4;
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    tireGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    tireGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alp, 1));
    tireGeo.setIndex(idx);
    tireAges = new Float32Array(TIRE_N);
    for (var j = 0; j < TIRE_N; j++) tireAges[j] = 1e9;
    var vsh = [
      'attribute float aAlpha;',
      'varying float vA;',
      'void main() {',
      '  vA = aAlpha;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join(' ');
    var fsh = [
      'varying float vA;',
      'void main() {',
      '  if (vA <= 0.01) discard;',
      '  gl_FragColor = vec4(0.12, 0.14, 0.16, vA * 0.55);',
      '}'
    ].join(' ');
    var mat = new THREE.ShaderMaterial({
      vertexShader: vsh,
      fragmentShader: fsh,
      transparent: true,
      depthWrite: false
    });
    tireMesh = new THREE.Mesh(tireGeo, mat);
    tireMesh.frustumCulled = false;
    tireMesh.renderOrder = 1;
    scene.add(tireMesh);
  }

  // Grava um quadzinho de marca no anel (sob uma roda traseira).
  function stampTire(wx, wz, yaw) {
    var i = tireIdx;
    tireIdx = (tireIdx + 1) % TIRE_N;
    tireAges[i] = 0;
    var hw = 0.14;
    var hl = 0.3;
    var sy = Math.sin(yaw);
    var cy = Math.cos(yaw);
    var y = heightAt(wx, wz) + 0.03;
    var pos = tireGeo.getAttribute('position');
    var b = i * 4;
    pos.setXYZ(b, wx - cy * hw - sy * hl, y, wz + sy * hw - cy * hl);
    pos.setXYZ(b + 1, wx + cy * hw - sy * hl, y, wz - sy * hw - cy * hl);
    pos.setXYZ(b + 2, wx + cy * hw + sy * hl, y, wz - sy * hw + cy * hl);
    pos.setXYZ(b + 3, wx - cy * hw + sy * hl, y, wz + sy * hw + cy * hl);
    pos.needsUpdate = true;
  }

  function stepTires(dt) {
    if (!tireOn || !carState || !carCfg) return;
    ensureTireMesh();
    if (!tireMesh) return;
    var s = carState;
    var cs = carStyleOf();
    var top = num(carCfg.speed, cs.speed);
    var grip = styleOf().grip;
    var drifting = Math.abs(s.steerIn || 0) > 0.5 && Math.abs(s.speed) > top * 0.45;
    var marking = !s.airborne && (boostActive || drifting || (grip < 0.6 && Math.abs(s.speed) > 2));
    _tireEmitCd -= dt;
    if (marking && _tireEmitCd <= 0) {
      _tireEmitCd = 0.035;
      var xw = cs.w / 2 + 0.04;
      var zw = cs.l * 0.34;
      var sy = Math.sin(s.yaw);
      var cy = Math.cos(s.yaw);
      // Rodas TRASEIRAS (local -zw), levadas ao mundo pelo yaw.
      stampTire(s.x + (-xw) * cy + (-zw) * sy, s.z - (-xw) * sy + (-zw) * cy, s.yaw);
      stampTire(s.x + xw * cy + (-zw) * sy, s.z - xw * sy + (-zw) * cy, s.yaw);
    }
    // Fade: envelhece TODAS e reescreve o alpha (1k floats, barato).
    var alp = tireGeo.getAttribute('aAlpha');
    for (var i = 0; i < TIRE_N; i++) {
      tireAges[i] += dt;
      var a = 1 - tireAges[i] / TIRE_LIFE;
      if (a < 0) a = 0;
      var b = i * 4;
      alp.setX(b, a);
      alp.setX(b + 1, a);
      alp.setX(b + 2, a);
      alp.setX(b + 3, a);
    }
    alp.needsUpdate = true;
  }

  // Luzes do carrinho: estados AUTOMÁTICOS (freio/ré/piscas/faróis à noite).
  function stepCarLights(dt) {
    if (!lightsOn || !carLightParts || !carState) return;
    var s = carState;
    blinkPhase += dt * 8;
    var blinkOn = Math.sin(blinkPhase) > 0;
    var braking = (s.accelIn || 0) < 0 && s.speed > 0.5;
    var reversing = s.speed < -0.2;
    var steering = s.steerIn || 0;
    var i;
    for (i = 0; i < carLightParts.brake.length; i++) {
      carLightParts.brake[i].material.color.set(braking ? '#ff2d2d' : '#5f1414');
    }
    for (i = 0; i < carLightParts.rev.length; i++) {
      carLightParts.rev[i].material.color.set(reversing ? '#ffffff' : '#6b7280');
    }
    for (i = 0; i < carLightParts.blinkL.length; i++) {
      carLightParts.blinkL[i].material.color.set(steering > 0.3 && blinkOn ? '#ffb020' : '#7c5a10');
    }
    for (i = 0; i < carLightParts.blinkR.length; i++) {
      carLightParts.blinkR[i].material.color.set(steering < -0.3 && blinkOn ? '#ffb020' : '#7c5a10');
    }
    var headBright = nightAmount > 0.25;
    for (i = 0; i < carLightParts.head.length; i++) {
      carLightParts.head[i].material.color.set(headBright ? '#fff7c2' : '#8a8672');
    }
  }

  // Lua: um disco que aparece junto das estrelas e olha para a câmera.
  function stepMoon() {
    if (!scene) return;
    if (!moonMesh && nightAmount > 0.01) {
      moonMat = new THREE.MeshBasicMaterial({ color: '#f5f3ce', transparent: true, opacity: 0, fog: false, depthWrite: false });
      moonMesh = new THREE.Mesh(new THREE.CircleGeometry(7, 24), moonMat);
      moonMesh.renderOrder = -1;
      scene.add(moonMesh);
    }
    if (!moonMesh) return;
    moonMat.opacity = nightAmount * 0.9;
    var mp = playerXZ();
    moonMesh.position.set(mp.x - 90, 85, mp.z - 130);
    if (camera) moonMesh.lookAt(camera.position);
  }

  // Vinheta de velocidade do turbo (DOM — zero draw calls 3D).
  function stepSpeedLines() {
    if (!frameEl) return;
    var show = false;
    if (boostActive && carState && carCfg) {
      var top = num(carCfg.speed, carStyleOf().speed);
      show = Math.abs(carState.speed) > top * 0.75;
    }
    if (show && !speedLinesEl) {
      speedLinesEl = document.createElement('div');
      speedLinesEl.setAttribute('style', 'position:absolute;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at center, rgba(255,255,255,0) 55%, rgba(255,255,255,0.16) 100%);');
      frameEl.appendChild(speedLinesEl);
    }
    domStyle(speedLinesEl, 'display', show ? 'block' : 'none');
  }

  // Antena cosmética: chicoteia contra o molejo (a alma do carrinho do folio).
  function stepAntenna() {
    if (!antennaGroup || !carState) return;
    antennaGroup.rotation.x = clamp(-carState.pitch * 1.6, -0.7, 0.7);
    antennaGroup.rotation.z = clamp(-carState.roll * 1.6, -0.7, 0.7);
  }

  function stepCarExtras(dt) {
    stepHorn(dt);
    stepCarLights(dt);
    stepTires(dt);
    stepMoon();
    stepSpeedLines();
    stepAntenna();
    // Pintura arco-íris: a cor da carroceria passeia pelo círculo cromático.
    if (paintStyle === 'arco-iris' && carBodyMat && carBodyMat.color && carBodyMat.color.setHSL) {
      carBodyMat.color.setHSL((playTime * 0.12) % 1, 0.75, 0.55);
    }
  }

  function disposeCar() {
    if (!carGroup) return;
    disposeModelBody(carModel);
    carModel = null;
    try {
      if (scene) scene.remove(carGroup);
      carGroup.traverse(function (o) {
        tryDispose(o.geometry);
        tryDispose(o.material);
      });
    } catch (e) {}
    carGroup = null;
    carBody = null;
    carWheels = [];
  }

  function buildCar() {
    if (!scene || !carCfg) return;
    disposeCar();
    var cs = carStyleOf();
    var color = text(carCfg.color, '#ef4444');

    carGroup = new THREE.Group();
    carBody = new THREE.Group();
    carGroup.add(carBody);

    // Pintura (R11): cada esquema decide a cor-base e uma listra opcional.
    var bodyColor = color;
    var stripeColor = null;
    if (paintStyle === 'chamas') { bodyColor = '#ea580c'; stripeColor = '#facc15'; }
    else if (paintStyle === 'listras') { stripeColor = '#ffffff'; }
    else if (paintStyle === 'estrelas') { bodyColor = '#1e2a5a'; stripeColor = '#ffffff'; }
    carBodyMat = toon(bodyColor);
    var bodyMat = carBodyMat;
    var darkMat = toon('#1f2937');
    var glassMat = toon('#bfdbfe');

    if (rocketMode) {
      // Konami: FOGUETE sobre rodas — corpo cilíndrico + nariz + 3 aletas.
      var rocketBody = new THREE.Mesh(new THREE.CylinderGeometry(cs.w * 0.34, cs.w * 0.42, cs.l * 0.72, 12), bodyMat);
      rocketBody.rotation.x = Math.PI / 2;
      rocketBody.position.y = cs.clear + cs.h * 0.9;
      rocketBody.castShadow = true;
      carBody.add(rocketBody);
      var nose = new THREE.Mesh(new THREE.ConeGeometry(cs.w * 0.34, cs.l * 0.3, 12), toon('#ef4444'));
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, cs.clear + cs.h * 0.9, cs.l * 0.51);
      nose.castShadow = true;
      carBody.add(nose);
      for (var fi = 0; fi < 3; fi++) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, cs.h * 0.9, cs.l * 0.22), toon('#ef4444'));
        var fa = (fi / 3) * Math.PI * 2;
        fin.position.set(Math.cos(fa) * cs.w * 0.4, cs.clear + cs.h * 0.9 + Math.sin(fa) * cs.w * 0.4, -cs.l * 0.3);
        fin.rotation.z = fa;
        carBody.add(fin);
      }
    } else if (modelCfg.car && modelCfg.car.hit && (carModel = modelBody(modelCfg.car.hit, 'longest', modelCfg.car.size))) {
      // Carroceria do Molda sobre o vão livre; as rodas abaixo continuam as procedurais.
      carModel.holder.position.y = cs.clear;
      carBody.add(carModel.holder);
    } else {
      // Carroceria (senta sobre o vão livre; as peças são autoradas do chão p/ cima).
      var body = new THREE.Mesh(new THREE.BoxGeometry(cs.w, cs.h, cs.l), bodyMat);
      body.position.y = cs.clear + cs.h / 2;
      body.castShadow = true;
      carBody.add(body);

      // Cabine (um degrau em cima, puxada para trás).
      var cab = new THREE.Mesh(new THREE.BoxGeometry(cs.w * 0.78, cs.cab, cs.l * 0.42), glassMat);
      cab.position.set(0, cs.clear + cs.h + cs.cab / 2, -cs.l * 0.06);
      cab.castShadow = true;
      carBody.add(cab);

      if (stripeColor) {
        // Listra de corrida no capô/teto (fina, ao longo do carro).
        var stripe = new THREE.Mesh(new THREE.BoxGeometry(cs.w * 0.28, 0.03, cs.l * 0.98), toon(stripeColor));
        stripe.position.y = cs.clear + cs.h + 0.02;
        carBody.add(stripe);
      }
    }

    // 4 rodas: as da FRENTE ficam num pivô próprio (esterço visual).
    var wheelGeo = new THREE.CylinderGeometry(cs.wheel, cs.wheel, 0.3, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    var xw = cs.w / 2 + 0.04;
    var zw = cs.l * 0.34;
    var corners = [
      { x: -xw, z: zw, front: true },
      { x: xw, z: zw, front: true },
      { x: -xw, z: -zw, front: false },
      { x: xw, z: -zw, front: false }
    ];
    carWheels = [];
    for (var i = 0; i < corners.length; i++) {
      var c = corners[i];
      var pivot = new THREE.Group();
      pivot.position.set(c.x, cs.wheel, c.z);
      var wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.castShadow = true;
      pivot.add(wheel);
      carGroup.add(pivot);
      carWheels.push({ mesh: wheel, pivot: pivot, front: c.front });
    }

    // Antena cosmética (traseira) — chicoteia contra o molejo no stepAntenna.
    antennaGroup = new THREE.Group();
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.7, 6), darkMat);
    mast.position.y = 0.35;
    antennaGroup.add(mast);
    var tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), toon('#ef4444'));
    tip.position.y = 0.72;
    antennaGroup.add(tip);
    antennaGroup.position.set(-cs.w * 0.32, cs.clear + cs.h, -cs.l * 0.42);
    carBody.add(antennaGroup);

    // Luzes (R11): meshes UNLIT (MeshBasicMaterial) — o stepCarLights troca as
    // cores conforme freio/ré/piscas/noite. Só nascem com "Ligar as luzes".
    carLightParts = null;
    if (lightsOn && !rocketMode) {
      carLightParts = { head: [], brake: [], rev: [], blinkL: [], blinkR: [] };
      var mk = function (w2, h2, x2, y2, z2, colr, arr) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 0.05), new THREE.MeshBasicMaterial({ color: colr }));
        m.position.set(x2, y2, z2);
        carBody.add(m);
        arr.push(m);
      };
      var fy = cs.clear + cs.h * 0.62;
      var fz = cs.l / 2 + 0.026;
      var bx = cs.w * 0.32;
      mk(0.22, 0.12, -bx, fy, fz, '#8a8672', carLightParts.head);
      mk(0.22, 0.12, bx, fy, fz, '#8a8672', carLightParts.head);
      mk(0.2, 0.1, -bx, fy, -fz, '#5f1414', carLightParts.brake);
      mk(0.2, 0.1, bx, fy, -fz, '#5f1414', carLightParts.brake);
      mk(0.1, 0.08, 0, fy - 0.02, -fz, '#6b7280', carLightParts.rev);
      var by = cs.clear + cs.h * 0.4;
      mk(0.09, 0.09, -(cs.w / 2 + 0.026), by, cs.l * 0.38, '#7c5a10', carLightParts.blinkL);
      mk(0.09, 0.09, -(cs.w / 2 + 0.026), by, -cs.l * 0.38, '#7c5a10', carLightParts.blinkL);
      mk(0.09, 0.09, cs.w / 2 + 0.026, by, cs.l * 0.38, '#7c5a10', carLightParts.blinkR);
      mk(0.09, 0.09, cs.w / 2 + 0.026, by, -cs.l * 0.38, '#7c5a10', carLightParts.blinkR);
    }

    if (!carState) {
      carState = newCarState();
      var arrival = importedArrival(0, 0, 1.1);
      carState.x = arrival.x; carState.y = arrival.y; carState.z = arrival.z; carState.yaw = arrival.yaw;
    }
    camSnap = true;
    scene.add(carGroup);
    hostKeepPlayerHidden();
  }

  function stepCar(dt) {
    if (!carState || !carCfg) return;
    var s = carState;
    var beforeX = s.x, beforeZ = s.z;
    var cs = carStyleOf();
    var top = num(carCfg.speed, cs.speed);
    var turnDeg = num(carCfg.turn, cs.turn);
    var jump = num(carCfg.jump, cs.jump);
    var grip = styleOf().grip;

    var accelIn = ((isDown('w') || isDown('arrowup')) ? 1 : 0) - ((isDown('s') || isDown('arrowdown')) ? 1 : 0);
    var steerIn = ((isDown('a') || isDown('arrowleft')) ? 1 : 0) - ((isDown('d') || isDown('arrowright')) ? 1 : 0);
    // A pé (R15) ou no BARCO (R16): o carrinho fica ESTACIONADO.
    var walking = (personCfg && !driving) || (driving && activeVehicle === 'boat');
    if (walking) {
      accelIn = 0;
      steerIn = 0;
    }
    // Guardados p/ os extras (luzes de freio/piscas, marcas de pneu).
    s.accelIn = accelIn;
    s.steerIn = steerIn;

    // Turbo (Shift): mais aceleração e um teto de velocidade maior enquanto segura.
    boostActive = boostCfg != null && !walking && (isDown('shift') || isDown('shiftleft') || isDown('shiftright'));
    var boostMul = boostActive ? 1 + num(boostCfg.force, 1) : 1;

    // Aceleração/freio + arrasto natural. Na neve tudo responde mais devagar.
    var acc = 16 * (0.5 + 0.5 * grip) * boostMul;
    if (accelIn > 0) s.speed += acc * dt;
    else if (accelIn < 0) s.speed -= acc * 0.95 * dt;
    else s.speed -= s.speed * Math.min(1, (0.9 + 0.7 * grip) * dt);
    s.speed = clamp(s.speed, -top * 0.45, top * boostMul);

    // Curva: parado não vira; muito rápido vira menos (estabilidade arcade).
    var spdK = Math.min(1, Math.abs(s.speed) / (top * 0.22));
    var hiK = Math.max(0.35, 1 - Math.abs(s.speed) / (top * 1.7));
    var turnRate = (turnDeg * Math.PI / 180) * spdK * hiK * (0.55 + 0.45 * grip);
    var rev = s.speed >= 0 ? 1 : -1;
    s.yaw += steerIn * turnRate * rev * dt;

    // Avanço ao longo da frente (+Z do grupo, yaw 0 olha para +Z).
    s.x += Math.sin(s.yaw) * s.speed * dt;
    s.z += Math.cos(s.yaw) * s.speed * dt;

    // Colisão com a natureza SÓLIDA (círculo × círculo, broad-phase na grade):
    // empurra para fora, perde velocidade e, se a trombada foi forte, dispara
    // o "Quando o carrinho bater forte" (com um respiro de 0.4 s).
    if (_crashCd > 0) _crashCd -= dt;
    var near = collidersNear(s.x, s.z, 3.5);
    for (var ci = 0; ci < near.length; ci++) {
      var col = near[ci];
      var ddx = s.x - col.x;
      var ddz = s.z - col.z;
      var rr = col.r + 1.1;
      var d2c = ddx * ddx + ddz * ddz;
      if (d2c >= rr * rr) continue;
      var dc = Math.sqrt(d2c) || 0.001;
      s.x += (ddx / dc) * (rr - dc);
      s.z += (ddz / dc) * (rr - dc);
      var impact = Math.abs(s.speed);
      s.speed *= 0.3;
      if (impact > Math.max(4, top * 0.35)) {
        s.pitchV -= 1.4;
        fireCrash();
      }
    }

    // Bordas do mundo: para com um empurrãozinho de volta (queda vem depois).
    if (!importedScene) {
      var lim = config.world / 2 - 2;
      if (s.x > lim) { s.x = lim; s.speed *= 0.35; }
      if (s.x < -lim) { s.x = -lim; s.speed *= 0.35; }
      if (s.z > lim) { s.z = lim; s.speed *= 0.35; }
      if (s.z < -lim) { s.z = -lim; s.speed *= 0.35; }
    }
    var importedContact = resolveImportedMove(s, beforeX, beforeZ, 2.4, 1.1);
    if (importedContact && importedContact.blocked) {
      var impactImported = Math.abs(s.speed);
      s.speed *= 0.3;
      if (impactImported > Math.max(4, top * 0.35)) fireCrash();
    }

    // Chão + pulo: no chão a altura SEGUE o terreno (com o DECK das pontes).
    var gy = heightAtDrive(s.x, s.z, s.y, 1.1);
    if (importedContact && importedContact.support != null) gy = Math.max(gy, importedContact.support);
    var beforeVertical = s.y;
    var landed = false;
    if (importedScene && gy <= sceneFloorLimit() && !s.airborne) {
      s.airborne = true;
      s.vy = 0;
    }
    if (s.airborne) {
      s.vy -= GRAV * gravityScale * dt;
      s.y += s.vy * dt;
      if (s.y <= gy && (!importedScene || gy > sceneFloorLimit())) {
        s.y = gy;
        s.airborne = false;
        landed = true;
        // Aterrissagem "afunda" o molejo proporcional à queda.
        s.pitchV += Math.min(2.5, Math.abs(s.vy) * 0.12);
        s.vy = 0;
      }
    } else {
      // Rampa para baixo em alta velocidade = decola de leve (o pulo do folio).
      var dy = gy - s.y;
      if (dy < -0.5 && Math.abs(s.speed) > top * 0.55) {
        s.airborne = true;
        s.vy = 0;
      } else {
        s.y = gy;
      }
      if (isJust(' ') && !walking) {
        s.vy = jump;
        s.airborne = true;
      }
    }

    resolveImportedVertical(s, beforeVertical, 2.4, 1.1);
    // Água: rasa = arrasta e respinga; funda (> 1.2 m abaixo do nível) = respawn
    // no último ponto seco. Sem água, guarda o ponto atual como seguro.
    var waterLevel = importedWaterLevel(s.x, s.z);
    if (!importedScene && waterLevel != null && !s.airborne) {
      var prof = waterLevel - s.y;
      if (prof > 1.2) {
        // Resgate: a última FOGUEIRA tocada vence o último ponto seco (R14).
        if (_campRespawn) {
          s.x = _campRespawn.x + 2;
          s.z = _campRespawn.z + 2;
          s.yaw = lastSafe.yaw;
        } else {
          s.x = lastSafe.x;
          s.z = lastSafe.z;
          s.yaw = lastSafe.yaw;
        }
        s.y = heightAt(s.x, s.z);
        s.speed = 0;
        s.vy = 0;
        camSnap = true;
      } else if (prof > 0) {
        // Arrasto da água rasa: proporcional à profundidade, mas dt-escalado e
        // com teto — atola sem CONGELAR (o *0.7 por quadro travava tudo).
        var drag = Math.min(0.7, prof * 0.35);
        s.speed *= Math.max(0, 1 - drag * dt * 4);
      } else {
        lastSafe.x = s.x;
        lastSafe.z = s.z;
        lastSafe.yaw = s.yaw;
      }
    } else if (!importedScene && !s.airborne) {
      lastSafe.x = s.x;
      lastSafe.z = s.z;
      lastSafe.yaw = s.yaw;
    }
    importedSafety(s, dt);

    // ---- Molejo COSMÉTICO (mola-amortecedor de pitch/roll na carroceria) ----
    var n = s.airborne ? null : groundNormalAt(s.x, s.z);
    // Alvos: inclinação do terreno (projetada nos eixos do carro) + reação de
    // acelerar (levanta o nariz) e de curvar (deita para fora da curva).
    var sinY = Math.sin(s.yaw);
    var cosY = Math.cos(s.yaw);
    var slopePitch = 0;
    var slopeRoll = 0;
    if (n) {
      slopePitch = (n.x * sinY + n.z * cosY) * 1.4;
      slopeRoll = (n.x * cosY - n.z * sinY) * 1.4;
    }
    var pitchTarget = slopePitch - accelIn * Math.min(1, Math.abs(s.speed) / top + 0.3) * 0.06;
    var rollTarget = slopeRoll + steerIn * rev * Math.min(1, Math.abs(s.speed) / top) * 0.1;
    var K = 42;
    var D = 9;
    s.pitchV += ((pitchTarget - s.pitch) * K - s.pitchV * D) * dt;
    s.pitch += s.pitchV * dt;
    s.rollV += ((rollTarget - s.roll) * K - s.rollV * D) * dt;
    s.roll += s.rollV * dt;

    // ---- Aplica no visual ----
    if (carGroup) {
      carGroup.position.set(s.x, s.y, s.z);
      carGroup.rotation.y = s.yaw;
      if (carBody) {
        carBody.rotation.x = clamp(s.pitch, -0.5, 0.5);
        carBody.rotation.z = clamp(s.roll, -0.5, 0.5);
      }
      s.steerVis += (steerIn - s.steerVis) * Math.min(1, 10 * dt);
      var cs2 = carStyleOf();
      s.spin += (s.speed / Math.max(0.05, cs2.wheel)) * dt;
      for (var i = 0; i < carWheels.length; i++) {
        var w = carWheels[i];
        w.mesh.rotation.x = s.spin;
        if (w.front) w.pivot.rotation.y = s.steerVis * 0.42;
      }
    }
    if (landed && carBody) carBody.position.y = -0.03;
    else if (carBody && carBody.position.y !== 0) {
      carBody.position.y += (0 - carBody.position.y) * Math.min(1, 8 * dt);
    }
  }

  // ---- Câmera (segue o carro com zoom por velocidade; sem carro, orbita) ----

  function updateCamera(dt) {
    if (!camera) return;
    if (hostCameraFrame(dt)) return;
    var fs = focusState();
    if (fs && camMode !== 'cinema-sem-carro') {
      var s = fs;
      var walking = personCfg && !driving;
      var bx, by, bz;
      if (camMode === 'topo') {
        // De cima: acompanha o carro olhando para baixo (um pouco atrás).
        bx = s.x;
        bz = s.z + 0.01;
        by = s.y + 22 + Math.abs(s.speed) * 0.2;
      } else if (camMode === 'cinema') {
        // Cinema: órbita lenta ao redor do carro (mostra o mundo).
        _autoAngle += dt * 0.25;
        var cr = 12 + Math.abs(s.speed) * 0.15;
        bx = s.x + Math.cos(_autoAngle) * cr;
        bz = s.z + Math.sin(_autoAngle) * cr;
        by = s.y + 5;
      } else {
        // Seguir (padrão): atrás do jogador, com zoom por velocidade. A pé a
        // câmera chega mais perto e mais baixa (escala humana).
        var dist = (walking ? 5 : 7.5) + Math.abs(s.speed) * 0.12;
        var h = (walking ? 2.3 : 3.1) + Math.abs(s.speed) * 0.03;
        bx = s.x - Math.sin(s.yaw) * dist;
        bz = s.z - Math.cos(s.yaw) * dist;
        by = s.y + h;
      }
      // A câmera nunca entra no morro: respeita o chão dela + 1.2 m.
      var minY = heightAt(bx, bz) + 1.2;
      if (by < minY) by = minY;
      if (camSnap) {
        camera.position.set(bx, by, bz);
        _look.set(s.x, s.y + 1.1, s.z);
        camSnap = false;
      } else {
        var k = damp(camMode === 'topo' ? 6 : 4.5, dt);
        camera.position.x += (bx - camera.position.x) * k;
        camera.position.y += (by - camera.position.y) * k;
        camera.position.z += (bz - camera.position.z) * k;
        var k2 = damp(8, dt);
        _look.x += (s.x - _look.x) * k2;
        _look.y += (s.y + 1.1 - _look.y) * k2;
        _look.z += (s.z - _look.z) * k2;
      }
      // Tremor: desloca a posição por um pouco de ruído que decai.
      if (_shakeT > 0) {
        _shakeT -= dt;
        var amp = _shakeAmp * Math.max(0, _shakeT);
        camera.position.x += (Math.random() * 2 - 1) * amp;
        camera.position.y += (Math.random() * 2 - 1) * amp;
        camera.position.z += (Math.random() * 2 - 1) * amp;
      }
      camera.lookAt(_look);
    } else {
      // Sem carrinho: sobrevoo lento do mundo (projetos "só cenário" ficam vivos).
      _autoAngle += dt * 0.12;
      var r = config.world * 0.32;
      camera.position.set(Math.cos(_autoAngle) * r, config.world * 0.16, Math.sin(_autoAngle) * r);
      _look.set(0, 0, 0);
      camera.lookAt(_look);
    }
  }

  // O sol acompanha o carro: frustum de sombra pequeno + mundo grande.
  function updateSun() {
    // Segue o JOGADOR ATIVO (a pé/barco/carro), não só o carrinho — senão a
    // sombra some quando a criança sai do carro ou navega de barco.
    var s = hostFocus() || focusState();
    if (!sunLight || !s) return;
    sunLight.position.set(s.x + config.world * 0.22, config.world * 0.35, s.z + config.world * 0.16);
    if (sunTarget) {
      sunTarget.position.set(s.x, 0, s.z);
      if (sunTarget.updateMatrixWorld) sunTarget.updateMatrixWorld();
    }
  }

  // ---- Laço principal ----

  function gameLoop(t) {
    var nowT = typeof t === 'number' ? t : 0;
    var dt = _lastT ? (nowT - _lastT) / 1000 : 0;
    _lastT = nowT;
    if (!(dt >= 0)) dt = 0;
    renderBudget.sample(dt);
    // Clamp (1/30): aba em segundo plano não teleporta o mundo.
    if (dt > 1 / 30) dt = 1 / 30;
    currentDt = dt;
    _rectBox = null;
    /*__SZ_WORLD_3D_MULTIPLAYER_FRAME__*/
    /*__SZ_3D_INVESTIGAR_QUADRO__*/
    var hostRun = !_paused && !_hostPaused;
    if (hostRun) playTime += dt;

    // Bullet-time: escala o dt DEPOIS da sonda (a sonda mede o quadro REAL —
    // escalar antes mentiria o FPS e o turbo nunca ligaria). Volta em ~1,2 s.
    if (timeScale < 1) {
      var rawDt = dt;
      dt *= timeScale;
      currentDt = dt;
      timeScale = Math.min(1, timeScale + rawDt / 1.2);
    }

    if (hostRun) {
    // Jogador suspenso (partida compartilhada): a pessoa, o carro e o barco da criança param, e
    // o que eles disparam no mundo também.
    if (!_hostPlayer) {
    stepCar(dt);
    stepPerson(dt);
    stepCarExtras(dt);
    }
    stepDayNight(dt);
    stepWeather(dt);
    stepStorm(dt);
    stepParty(dt);
    stepTornado(dt);
    stepClouds(dt);
    if (!_hostPlayer) stepPushables(dt);
    if (!_hostPlayer) stepExplosives(dt);
    stepWaterfalls();
    stepLamps();
    stepStringLights();
    stepTraffic(currentDt);
    stepWindmills(currentDt);
    stepAnimals(currentDt);
    stepFireflies();
    stepCampfires(dt);
    if (!_hostPlayer) stepBoat(dt);
    stepLighthouses(dt);
    stepAmbience(dt);
    stepNpcs(dt);
    if (!_hostPlayer) stepCoins(dt);
    stepMarkers();
    stepGuide();
    stepPodium();
    stepMinimap(dt);
    stepFlames();
    if (isJust('p') && podiumOn && !podiumEntry) showPodiumTable();
    if (!_hostPlayer) updateEngine();
    for (var i = 0; i < updateHooks.length; i++) {
      try { updateHooks[i](dt); } catch (e) {
        warnOnce('hook-update-' + i, 'erro no "A cada quadro"', e);
      }
    }
    }
    stepHost(hostRun ? dt : 0);
    rules.beforeFrame(camera);
    updateCamera(dt);
    occludeImportedCamera();
    rules.afterFrame(camera, hostRun ? dt : 0);
    updateSun();
    if (hostRun) {
      rules.step(dt);
      if (!_hostPlayer) {
        stepInteractions();
        stepRace(dt);
        stepKnockables(dt);
        stepCollectibles();
      }
      stepAnimatedModels(dt);
    }
    stepSay();
    if (waterMat) waterMat.uniforms.uTime.value = playTime;
    if (grassMat) {
      grassMat.uniforms.uTime.value = playTime;
      grassMat.uniforms.uWind.value = wind;
      var gp = hostFocus() || focusState();
      var gcx = gp ? gp.x : (camera ? camera.position.x : 0);
      var gcz = gp ? gp.z : (camera ? camera.position.z : 0);
      grassMat.uniforms.uCenter.value.set(gcx, gcz);
      // Tinta noturna: o gramado escurece/azula junto das estrelas (a grama é
      // ShaderMaterial cru — o sol não a alcança; este uniform é o "sol" dela).
      if (grassMat.uniforms.uNight) grassMat.uniforms.uNight.value = nightAmount;
    }

    // Zera o "acabou de apertar" no MESMO objeto (sem um objeto novo por quadro).
    for (var jk in justPressed) justPressed[jk] = false;
    _eSpent = false;
    // Chão mexido neste quadro (eventos/laços): UMA reconstrução, antes de desenhar.
    rebuildDirtyTerrain();
    /*__SZ_3D_INVESTIGAR_VISTA__*/
    if (importedScene) {
      importedScene.atualizar(hostRun ? dt : 0);
      importedScene.quadro(camera, _look);
    }
    if (renderer && scene && camera) renderFrame();
  }

  // ---- Começar (shell -> mundo -> input -> resize -> loop) ----

  function start() {
    if (disposed) return;
    if (started) {
      warn('o passeio já começou automaticamente — o bloco antigo de início não é mais necessário');
      return;
    }
    if (sceneLoading) {
      sceneLoading.then(function () { if (!disposed && !started) start(); });
      return;
    }
    if (!ensureShell()) {
      try {
        listen(document, 'DOMContentLoaded', function () { start(); });
      } catch (e) {}
      return;
    }
    if (!initWorld()) return;
    started = true;
    takeSpawnSnap();
    bindInput();
    renewHostScene('scene');
    resizeCanvas();
    listen(window, 'resize', function () { resizeCanvas(); });
    // O letterbox muda o CSS do canvas; o orçamento refaz a resolução por um caminho só.
    renderBudget.resize();
    renderBudget.observe();
    Promise.all(pending.slice()).then(function () {
      if (disposed || !renderer) return;
      hostSettled();
      _lastT = 0;
      renderer.setAnimationLoop(gameLoop);
    });
  }

  // ---- Dispose (higiene de GPU — o preview recria o iframe a cada Atualizar) ----

  function disposeAll() {
    if (disposed) return;
    disposed = true;
    /*__SZ_WORLD_3D_MULTIPLAYER_DISPOSED__*/
    // A execução gerenciada do projeto acaba PRIMEIRO: nenhum timer, quadro ou evento do
    // código gerado dispara enquanto o mundo é desmontado (nova carga = documento novo).
    try {
      var projectLifecycle = window.__SZProjectLifecycle;
      if (projectLifecycle && typeof projectLifecycle.dispose === 'function') projectLifecycle.dispose();
    } catch (e) {}
    try { disposeHost(); } catch (e) {}
    disposeImportedScene();
    try { renderBudget.dispose(); } catch (e) {}
    try {
      if (renderer) {
        renderer.setAnimationLoop(null);
      }
      if (scene && scene.traverse) {
        scene.traverse(function (o) {
          // InstancedMesh.dispose() libera os buffers de instância (o dispose de
          // geometria/material abaixo não os alcança).
          if (o.isInstancedMesh && o.dispose) { try { o.dispose(); } catch (e) {} }
          tryDispose(o.geometry);
          if (o.material) {
            var m = o.material;
            if (m.length) { for (var i = 0; i < m.length; i++) { if (m[i] && m[i].dispose) { try { m[i].dispose(); } catch (e) {} } } }
            else if (m.dispose) { try { m.dispose(); } catch (e2) {} }
          }
        });
      }
      if (UNIT_GEOS) {
        for (var gk in UNIT_GEOS) {
          if (UNIT_GEOS[gk] && UNIT_GEOS[gk].dispose) { try { UNIT_GEOS[gk].dispose(); } catch (e) {} }
        }
      }
      tryDispose(skyTex);
      tryDispose(gradientTex);
      tryDispose(heightTex);
      tryDispose(spriteTex);
      tryDispose(waterMat);
      clearEnvironmentTexture();
      clearPendingEnvironmentTexture();
      _skyPhotoRequest++;
      // Ossos das cópias "Pôr" (a cena acima já soltou geometria/material) e o cache
      // inteiro do carregador (modelos fora da cena, céus 360°, esperas em voo).
      var seenSkeletons = new Set();
      for (var am = 0; am < animatedModels.length; am++) models.disposeClone(animatedModels[am].root, animatedModels[am].anim, seenSkeletons);
      animatedModels.length = 0;
      liveModels.length = 0;
      disposeModelBody(personModel, seenSkeletons);
      disposeModelBody(carModel, seenSkeletons);
      for (var nm2 = 0; nm2 < npcs.length; nm2++) disposeModelBody(npcs[nm2].model, seenSkeletons);
      personModel = null;
      carModel = null;
      for (var pr = 0; pr < placedModelRoots.length; pr++) models.disposeClone(placedModelRoots[pr], null, seenSkeletons);
      placedModelRoots.length = 0;
      models.disposeAll();
      // O motor e a música vivem no WebAudio/Audio (fora da cena) — o teardown
      // do renderer não os alcança; parar aqui evita som na janela do bfcache.
      try { if (engineOsc) engineOsc.stop(); } catch (e) {}
      try { if (hornOsc1) hornOsc1.stop(); } catch (e) {}
      try { if (hornOsc2) hornOsc2.stop(); } catch (e) {}
      try { if (music) music.pause(); } catch (e) {}
      try { if (_audioCtx && _audioCtx.close) _audioCtx.close(); } catch (e) {}
      disposeWeather();
      disposeComposer();
      // Os cantos da tela (fragmento de regras) e TODOS os listeners do mundo.
      rules.dispose();
      unlistenAll();
      if (stageEl && stageEl.parentNode) { try { stageEl.parentNode.removeChild(stageEl); } catch (e) {} }
      if (styleEl && styleEl.parentNode) { try { styleEl.parentNode.removeChild(styleEl); } catch (e) {} }
    } catch (e) {}
    // Texturas e render targets saem antes do renderer: dispose() apaga o registro
    // que o Three precisa para desalocar seus recursos. O contexto é liberado por último.
    if (renderer) {
      try { renderer.dispose(); } catch (e) {}
      try { renderer.forceContextLoss(); } catch (e) {}
    }
    renderer = null;
    scene = null;
    camera = null;
    terrainMesh = null;
    terrainField = null;
    carGroup = null;
    carBody = null;
    carWheels = [];
    skyTex = null;
    gradientTex = null;
    natureGroup = null;
    UNIT_GEOS = null;
    speciesMats = null;
    collCells = Object.create(null);
    grassMesh = null;
    grassMat = null;
    heightTex = null;
    starsMesh = null;
    starsMat = null;
    spriteTex = null;
    weatherPts = null;
    waterMesh = null;
    waterMat = null;
    engineOsc = null;
    engineGain = null;
    engineFilter = null;
    _audioCtx = null;
    music = null;
    musicName = null;
    points = [];
    zones = [];
    galleries = [];
    _decorGroup = null;
    _imgTexCache = null;
    race = null;
    knockables = [];
    bowling = null;
    strikeHooks = [];
    hornOsc1 = null;
    hornOsc2 = null;
    hornGain = null;
    carLightParts = null;
    tireMesh = null;
    tireGeo = null;
    tireAges = null;
    moonMesh = null;
    moonMat = null;
    antennaGroup = null;
    speedLinesEl = null;
    extraInteract = [];
    partyPts = null;
    partyGeo = null;
    partyState = null;
    fwRockets = [];
    tornadoState = null;
    cloudsPts = null;
    boltLine = null;
    flashEl = null;
    thunderQueue = [];
    _seasonOrig = null;
    pushables = [];
    pushIM = null;
    lettersCount = 0;
    _letterTexCache = null;
    explosives = [];
    explosiveHome = [];
    explosionHooks = [];
    boomSpheres = [];
    waterfalls = [];
    lamps = [];
    lampLights = null;
    _lampOrder.length = 0;
    _lampNight = null;
    _lampColored = 0;
    _lampSortT = -1;
    cityCfg = null;
    cityGraph = null;
    cityGroup = null;
    stringLights = [];
    trafficCfg = null;
    trafficCars = [];
    trafficMesh = null;
    semState = null;
    npcChoice = null;
    _removedStart = [];
    doors = [];
    doorOverlayEl = null;
    doorOverlayOpen = false;
    windmills = [];
    herds = [];
    animalsCount = 0;
    fencePosts = 0;
    flagsCount = 0;
    rocketsCount = 0;
    firefliesPts = null;
    campfires = [];
    _campRespawn = null;
    if (waterFoamTex) { try { waterFoamTex.dispose(); } catch (e) {} }
    waterFoamTex = null;
    personGroup = null;
    personParts = null;
    personState = null;
    _enterInteract = null;
    personEmote = null;
    stopSeaNoise();
    boatGroup = null;
    boatState = null;
    _boatInteract = null;
    bridges = [];
    lighthouses = [];
    islandsCfg = null;
    ambienceKind = 'desligado';
    npcs = [];
    npcTalkHooks = Object.create(null);
    npcWanderR = Object.create(null);
    npcSayQueues = Object.create(null);
    npcBubble = null;
    coinsIM = null;
    coinStates = null;
    coinsTaken = 0;
    collectHooks = [];
    collectibles = [];
    collectItemHooks = Object.create(null);
    _collectKinds = null;
    _rulesReplay = [];
    _paused = false;
    coinHudEl = null;
    quests = [];
    questDoneHooks = Object.create(null);
    questHudEl = null;
    markers = [];
    guideTarget = null;
    guideEl = null;
    achievementHooks = Object.create(null);
    achToastEl = null;
    minimapEl = null;
    bigMapEl = null;
    podiumEntry = null;
    whisperCornerAt = null;
    flames = [];
    whisperInput = null;
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    listen(window, 'pagehide', disposeAll);
    listen(window, 'beforeunload', disposeAll);
  }

  /*__SZ_WORLD_3D_HOST_RUNTIME__*/

  // ---- API pública (1 método por bloco) ----

  function guard(name, fn) {
    return function () {
      try {
        if (_hostPlayer && _hostWorldWrites[name]) {
          warnOnce('host-world-readonly', 'para mudar o mundo durante a partida, use as regras de jogar junto.');
          return undefined;
        }
        return fn.apply(null, arguments);
      } catch (e) {
        warn('o bloco "' + name + '" deu erro e foi pulado', e);
        return undefined;
      }
    };
  }

  function runProject(fn) {
    // Um mundo descartado não roda o projeto de novo (uma nova carga é um documento novo).
    if (disposed) return;
    if (typeof fn !== 'function') {
      warn('o projeto precisa de uma função de início');
      return;
    }
    try { fn(); } catch (e) { warn('erro em "Ao iniciar"', e); }
  }

  var api = {
    // 🌍 Mundo
    loadScene: guard('loadScene', loadScene),
    setup: guard('setup', function (opts) {
      var o = (opts && typeof opts === 'object') ? opts : {};
      if (started) {
        warn('"Criar o mundo 3D" depois de começar não muda o mundo — deixe-o no comecinho');
        return;
      }
      var st = text(o.style, config.style);
      if (!STYLES[st]) {
        warn('não conheço o estilo "' + st + '" — usando floresta (tem: floresta, praia, neve, deserto, primavera, lua, fazenda)');
        st = 'floresta';
      }
      config.style = st;
      config.world = clamp(num(o.world, config.world), 40, 600);
      gravityScale = STYLES[st].gravity || 1;
      // 🌙 Lua: crateras automáticas determinísticas (longe do spawn). Refeitas
      // a cada setup — trocar de estilo antes do start remove as anteriores.
      var keep = [];
      for (var tm = 0; tm < terrainMods.length; tm++) {
        if (!terrainMods[tm].autoLua) keep.push(terrainMods[tm]);
      }
      terrainMods = keep;
      if (st === 'lua') {
        var crng = mulberry(4040);
        for (var ci = 0; ci < 12; ci++) {
          var ang = crng() * Math.PI * 2;
          var spread = Math.max(10, config.world * 0.5 - 30);
          var dist = 24 + crng() * spread;
          var cr = 5 + crng() * 9;
          terrainMods.push({
            kind: 'crater',
            x: Math.cos(ang) * dist,
            z: Math.sin(ang) * dist,
            r: cr,
            depth: 1 + cr * 0.16,
            rim: 0.4 + cr * 0.06,
            autoLua: true
          });
        }
      }
    }),
    terrain: guard('terrain', function (hills, smooth) {
      terrainCfg.hills = clamp(num(hills, terrainCfg.hills), 0, 30);
      terrainCfg.smooth = clamp(num(smooth, terrainCfg.smooth), 1, 30);
      // Depois do start, reconstrói na hora (ordem dos blocos nunca prende
      // ninguém) — e a grama relê a altura nova pela textura.
      if (worldReady) {
        buildTerrain();
        if (grassMat) buildGrassHeightTex();
      if (waterMat) buildWaterFoamTex();
      }
    }),
    start: guard('start', start),
    worldSize: guard('worldSize', function () {
      return config.world;
    }),
    groundHeight: guard('groundHeight', function (x, z) {
      return heightAt(num(x, 0), num(z, 0));
    }),
    flatten: guard('flatten', function (x, z, r) {
      var cx = num(x, 0);
      var cz = num(z, 0);
      // Alvo = a altura do RUÍDO no centro (sem outros mods → sem recursão).
      pushTerrainMod({ kind: 'flatten', x: cx, z: cz, r: clamp(num(r, 15), 1, 200), y: baseHeightAt(cx, cz) });
    }),
    path: guard('path', function (x1, z1, x2, z2, w) {
      var ax = num(x1, 0);
      var az = num(z1, 0);
      var bx = num(x2, 0);
      var bz = num(z2, 0);
      pushTerrainMod({
        kind: 'path', x1: ax, z1: az, x2: bx, z2: bz,
        w: clamp(num(w, 5), 1, 40),
        y1: baseHeightAt(ax, az), y2: baseHeightAt(bx, bz)
      });
    }),
    water: guard('water', function (y, color) {
      waterCfg = { y: num(y, 0), color: text(color, '#2b6cb0') };
      if (worldReady) buildWater();
    }),
    skyPhoto: guard('skyPhoto', setSkyPhoto),

    // 🚗 Carrinho
    car: guard('car', function (opts) {
      var o = (opts && typeof opts === 'object') ? opts : {};
      var st = text(o.style, 'passeio');
      if (!CAR_STYLES[st]) {
        warn('não conheço o carrinho "' + st + '" — usando passeio (tem: passeio, jipe, corrida)');
        st = 'passeio';
      }
      var cs = CAR_STYLES[st];
      carCfg = {
        style: st,
        color: text(o.color, '#ef4444'),
        speed: cs.speed,
        turn: cs.turn,
        jump: cs.jump
      };
      if (worldReady) buildCar();
    }),
    carStats: guard('carStats', function (speed, turn, jump) {
      if (!carCfg) {
        warn('ajuste DEPOIS de "Criar o carrinho dirigível"');
        return;
      }
      carCfg.speed = clamp(num(speed, carCfg.speed), 1, 80);
      carCfg.turn = clamp(num(turn, carCfg.turn), 10, 360);
      carCfg.jump = clamp(num(jump, carCfg.jump), 0, 30);
    }),
    carPlace: guard('carPlace', function (x, z, deg) {
      if (!carCfg) {
        warn('leve o carrinho DEPOIS de "Criar o carrinho dirigível"');
        return;
      }
      // No Ao iniciar o carro ainda não foi montado (o start o monta): o estado nasce aqui, e o
      // buildCar o reaproveita no lugar pedido (era ignorado em silêncio).
      if (!carState) carState = newCarState();
      var lim = config.world / 2 - 2;
      carState.x = importedScene || sceneLoading ? num(x, 0) : clamp(num(x, 0), -lim, lim);
      carState.z = importedScene || sceneLoading ? num(z, 0) : clamp(num(z, 0), -lim, lim);
      carState.yaw = num(deg, 0) * Math.PI / 180;
      carState.y = importedScene ? heightAtDrive(carState.x, carState.z, null, 1.1) : heightAt(carState.x, carState.z);
      carState.speed = 0;
      carState.vy = 0;
      carState.airborne = false;
      camSnap = true;
    }),
    carSpeed: guard('carSpeed', function () {
      return carState ? Math.abs(carState.speed) : 0;
    }),
    carBoost: guard('carBoost', function (force) {
      boostCfg = { force: clamp(num(force, 1), 0, 4) };
    }),
    // 🚗 R11 "carrinho vivo"
    horn: guard('horn', function () {
      hornCfg = true;
    }),
    onHorn: guard('onHorn', function (fn) {
      if (typeof fn !== 'function') {
        warn('"Quando buzinar" precisa de blocos de fazer dentro');
        return;
      }
      hornHooks.push(fn);
    }),
    carLights: guard('carLights', function () {
      lightsOn = true;
      if (carGroup) buildCar();
    }),
    tireMarks: guard('tireMarks', function (on) {
      tireOn = !(on === false || on === 'desligadas' || on === 'desligado');
      if (!tireOn && tireAges) {
        for (var i = 0; i < TIRE_N; i++) tireAges[i] = 1e9;
      }
    }),
    carPaint: guard('carPaint', function (paint) {
      var p = text(paint, 'lisa');
      if (p !== 'lisa' && p !== 'listras' && p !== 'chamas' && p !== 'arco-iris' && p !== 'estrelas') {
        warn('não conheço a pintura "' + p + '" — tem: lisa, listras, chamas, arco-iris, estrelas');
        return;
      }
      paintStyle = p;
      if (carGroup) buildCar();
    }),
    engineSound: guard('engineSound', function (on) {
      var ligado = on === true || on === 'ligado' || on === 'ligados' || on === 'true';
      engineOn = ligado;
      if (ligado) {
        startEngine();
      } else if (engineGain && _audioCtx) {
        try { engineGain.gain.setTargetAtTime(0, _audioCtx.currentTime, 0.1); } catch (e) {}
      }
    }),

    // 🌿 Natureza
    scatter: guard('scatter', function (n, thing) {
      var t = text(thing, '');
      if (!SPECIES[t]) {
        warn('não conheço "' + t + '" — tem: arvores, pinheiros, pedras, flores, cogumelos, cactos, palmeiras');
        return;
      }
      var rec = { kind: 'species', thing: t, n: num(n, 100), seed: natureRecipes.length, built: false };
      natureRecipes.push(rec);
      if (worldReady) buildRecipe(rec);
    }),
    scatterModel: guard('scatterModel', function (n, name, s) {
      var rec = {
        kind: 'model', name: text(name, ''), n: num(n, 20), s: num(s, 1),
        seed: natureRecipes.length, model: null, built: false
      };
      natureRecipes.push(rec);
      var hit = loadModel(rec.name, function (m) {
        rec.model = m;
        if (worldReady) buildRecipe(rec);
      });
      if (hit) {
        rec.model = hit;
        if (worldReady) buildRecipe(rec);
      }
    }),
    placeThing: guard('placeThing', function (thing, x, z, s) {
      var t = text(thing, '');
      if (!SPECIES[t]) {
        warn('não conheço "' + t + '" — tem: arvores, pinheiros, pedras, flores, cogumelos, cactos, palmeiras');
        return;
      }
      // No meio do jogo, o teto do "Pôr" vale ANTES de guardar a receita.
      if (worldReady && placedCount >= MAX_PLACED) {
        warnOnce('placed-max', 'muitos "Pôr 1" — o teto é ' + MAX_PLACED + ' (para florestas, use o Espalhar)');
        return;
      }
      var rec = {
        kind: 'placeSpecies', thing: t, x: num(x, 0), z: num(z, 0), s: num(s, 1), live: started,
        seed: natureRecipes.length, built: false
      };
      natureRecipes.push(rec);
      if (worldReady) buildRecipe(rec);
    }),
    placeModel: guard('placeModel', function (name, x, z, s, deg, clip) {
      if (worldReady && placedCount >= MAX_PLACED) {
        warnOnce('placed-max', 'muitos "Pôr" — o teto é ' + MAX_PLACED);
        return;
      }
      var rec = {
        kind: 'placeModel', name: text(name, ''), x: num(x, 0), z: num(z, 0),
        s: num(s, 3), deg: num(deg, 0), clip: text(clip, ''), live: started,
        seed: natureRecipes.length, model: null, built: false
      };
      natureRecipes.push(rec);
      var hit = loadModel(rec.name, function (m) {
        rec.model = m;
        if (worldReady) buildRecipe(rec);
      });
      if (hit) {
        rec.model = hit;
        if (worldReady) buildRecipe(rec);
      }
    }),
    clearArea: guard('clearArea', function (x, z, r) {
      exclusions.push({ x: num(x, 0), z: num(z, 0), r: clamp(num(r, 10), 1, 200) });
    }),
    // 🌦️ Céu & clima
    dayNight: guard('dayNight', function (minutes) {
      dayCfg.on = true;
      dayCfg.minutes = clamp(num(minutes, 4), 0.5, 60);
      atmoUsed = true;
      if (worldReady) {
        _skyDrawnAt = -1;
        applyAtmosphere();
      }
    }),
    setTime: guard('setTime', function (name) {
      var map = { manha: 9, meiodia: 12, entardecer: 17.5, noite: 0 };
      var t = map[text(name, '')];
      if (t == null) {
        warn('não conheço a hora "' + text(name, '') + '" — tem: manha, meiodia, entardecer, noite');
        return;
      }
      timeOfDay = t;
      atmoUsed = true;
      if (worldReady) {
        _skyDrawnAt = -1;
        applyAtmosphere();
      }
    }),
    weather: guard('weather', function (kind) {
      var k = text(kind, 'limpo');
      if (k !== 'limpo' && !WEATHER_KINDS[k]) {
        warn('não conheço o clima "' + k + '" — tem: limpo, chuva, neve, folhas, tempestade');
        return;
      }
      weatherKind = k;
      if (worldReady) buildWeather();
    }),
    // 🎉 R12 festa & céu dramático
    confetti: guard('confetti', function () {
      confettiBurst();
    }),
    fireworks: guard('fireworks', function () {
      fireworksLaunch();
    }),
    tornado: guard('tornado', function (secs) {
      startTornado(secs);
    }),
    season: guard('season', function (name) {
      var n2 = text(name, 'verao');
      if (!SEASONS[n2]) {
        warn('não conheço a estação "' + n2 + '" — tem: primavera, verao, outono, inverno');
        return;
      }
      seasonName = n2;
      if (worldReady) applySeason();
    }),
    // 🏆 R19 sistemas locais
    achievement: guard('achievement', function (name) {
      giveAchievement(name);
    }),
    onAchievement: guard('onAchievement', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando ganhar a conquista" precisa de blocos de fazer dentro');
        return;
      }
      var an = text(name, 'conquista');
      if (!achievementHooks[an]) achievementHooks[an] = [];
      achievementHooks[an].push(fn);
    }),
    hasAchievement: guard('hasAchievement', function (name) {
      return !!shimGet('szw3d:ach:' + text(name, ''));
    }),
    minimap: guard('minimap', function (mode) {
      var mm = text(mode, 'ver');
      if (mm !== 'ver' && mm !== 'teleporte') {
        warn('não conheço "' + mm + '" — tem: ver, teleporte');
        return;
      }
      minimapMode = mm;
    }),
    racePodium: guard('racePodium', function () {
      podiumOn = true;
    }),
    whisperCorner: guard('whisperCorner', function (x, z) {
      if (later({ kind: 'whisperCorner', x: num(x, 0), z: num(z, 0) })) return;
      buildWhisperCorner(x, z);
    }),
    flameNote: guard('flameNote', function (x, z, textStr) {
      if (later({ kind: 'flameNote', x: num(x, 0), z: num(z, 0), text: text(textStr, '...') })) return;
      addFlame(x, z, textStr, false);
    }),
    // ⭐ R18 moedas & missões
    coinsScatter: guard('coinsScatter', function (n) {
      if (later({ kind: 'coinsScatter', n: num(n, 20) })) return;
      coinsScatterBuild(n);
    }),
    coinsRing: guard('coinsRing', function (n, x, z, r) {
      if (later({ kind: 'coinsRing', n: num(n, 8), x: num(x, 0), z: num(z, 0), r: num(r, 6) })) return;
      coinsRingBuild(n, x, z, r);
    }),
    coinsLine: guard('coinsLine', function (n, x1, z1, x2, z2) {
      if (later({ kind: 'coinsLine', n: num(n, 10), x1: num(x1, 0), z1: num(z1, 0), x2: num(x2, 0), z2: num(z2, 30) })) return;
      coinsLineBuild(n, x1, z1, x2, z2);
    }),
    onCollect: guard('onCollect', function (fn) {
      if (typeof fn !== 'function') {
        warn('"Quando pegar uma moeda" precisa de blocos de fazer dentro');
        return;
      }
      collectHooks.push(fn);
    }),
    coinCount: guard('coinCount', function () {
      return coinsTaken;
    }),
    quest: guard('quest', function (name, desc) {
      var qn = text(name, 'missao');
      if (findQuest(qn)) return;
      if (quests.length >= QUESTS_MAX) {
        warnOnce('quests-max', 'muitas missões (teto ' + QUESTS_MAX + ')');
        return;
      }
      quests.push({ name: qn, desc: text(desc, qn), done: false, live: started });
      if (worldReady) refreshQuestHud();
      else decorRecipes.push({ kind: 'questHud' });
    }),
    questDone: guard('questDone', function (name) {
      completeQuest(name);
    }),
    onQuestDone: guard('onQuestDone', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando completar a missão" precisa de blocos de fazer dentro');
        return;
      }
      var qn2 = text(name, 'missao');
      if (!questDoneHooks[qn2]) questDoneHooks[qn2] = [];
      questDoneHooks[qn2].push(fn);
    }),
    marker: guard('marker', function (icon, x, z) {
      var ic = text(icon, 'estrela');
      if (ic === 'nenhum') return;
      if (!MARKER_ICONS[ic]) {
        warn('não conheço o ícone "' + ic + '" — tem: alerta, estrela, alvo, moeda, nenhum');
        return;
      }
      if (later({ kind: 'marker', icon: ic, x: num(x, 0), z: num(z, 0) })) return;
      addMarker(ic, x, z);
    }),
    guideArrow: guard('guideArrow', function (x, z, on) {
      var ligada = !(on === false || on === 'desligada' || on === 'desligado');
      guideTarget = ligada ? { x: num(x, 0), z: num(z, 0) } : null;
    }),
    // 🧑‍🤝‍🧑 R17 amigos
    npc: guard('npc', function (name, x, z, color, hat) {
      var h6 = text(hat, 'nenhum');
      if (h6 !== 'nenhum' && !HAT_COLORS[h6]) h6 = 'nenhum';
      if (later({ kind: 'npc', name: text(name, 'amigo'), x: num(x, 0), z: num(z, 0), color: text(color, '#f97316'), hat: h6 })) return;
      addNpc(name, x, z, color, h6);
    }),
    npcWander: guard('npcWander', function (name, r) {
      var nm = text(name, 'amigo');
      var rr = clamp(num(r, 10), 0, 60);
      // Vale para quem já existe e para quem nascer depois com esse nome.
      npcWanderR[nm] = rr;
      var npc = findNpc(nm);
      if (npc) npc.home.r = rr;
    }),
    npcTalk: guard('npcTalk', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando conversar com o amigo" precisa de blocos de fazer dentro');
        return;
      }
      var nm = text(name, 'amigo');
      if (!npcTalkHooks[nm]) npcTalkHooks[nm] = [];
      npcTalkHooks[nm].push(fn);
    }),
    npcSay: guard('npcSay', function (name, textStr) {
      var nm = text(name, 'amigo');
      if (!npcSayQueues[nm]) npcSayQueues[nm] = [];
      npcSayQueues[nm].push({ kind: 'say', text: text(textStr, '...') });
      // Fora de conversa (chamado solto): mostra na hora.
      if (worldReady && !npcChoice && (!npcBubble || npcBubble.el.style.display !== 'block')) {
        if (npcSayQueues[nm].length === 1) npcQueueNext(nm);
      }
    }),
    npcAsk: guard('npcAsk', function (name, q, a, fa, b, fb) {
      var nm = text(name, 'amigo');
      if (!npcSayQueues[nm]) npcSayQueues[nm] = [];
      npcSayQueues[nm].push({
        kind: 'ask',
        q: text(q, '...'),
        a: text(a, 'Sim'),
        fa: typeof fa === 'function' ? fa : null,
        b: text(b, 'Não'),
        fb: typeof fb === 'function' ? fb : null
      });
      if (worldReady && !npcChoice && (!npcBubble || npcBubble.el.style.display !== 'block')) {
        if (npcSayQueues[nm].length === 1) npcQueueNext(nm);
      }
    }),
    npcEmote: guard('npcEmote', function (name, kind) {
      var k7 = text(kind, 'acenar');
      if (k7 !== 'acenar' && k7 !== 'pular' && k7 !== 'girar' && k7 !== 'dancar') {
        warn('não conheço "' + k7 + '" — tem: acenar, pular, girar, dancar');
        return;
      }
      var npc = findNpc(text(name, 'amigo'));
      if (npc) npc.emote = { kind: k7, t: k7 === 'dancar' ? 2 : 1.2 };
    }),
    // 🏝️ R16 ilha & barco
    islands: guard('islands', function (n, y) {
      var count = clamp(num(n, 4), 2, 8);
      var seaY = num(y, 0);
      var list = [{ x: 0, z: 0, r: Math.max(18, config.world * 0.16), h: 5.5 }];
      var rng = mulberry(count * 31 + 7);
      for (var i = 1; i < count; i++) {
        var ang = (i / count) * Math.PI * 2 + rng() * 0.8;
        var rad = config.world * (0.24 + rng() * 0.14);
        list.push({
          x: Math.cos(ang) * rad,
          z: Math.sin(ang) * rad,
          r: 12 + rng() * 12,
          h: 3.5 + rng() * 3
        });
      }
      islandsCfg = { list: list };
      if (!waterCfg) waterCfg = { y: seaY, color: '#2b6cb0' };
      else waterCfg.y = seaY;
      if (worldReady) {
        buildTerrain();
        buildWater();
        if (grassMat) buildGrassHeightTex();
        if (waterMat) buildWaterFoamTex();
      }
    }),
    boat: guard('boat', function (color) {
      boatCfg = { color: text(color, '#f8fafc') };
      if (worldReady) buildBoat();
    }),
    bridge: guard('bridge', function (x1, z1, x2, z2, w) {
      if (later({ kind: 'bridge', x1: num(x1, 0), z1: num(z1, 0), x2: num(x2, 20), z2: num(z2, 20), w: num(w, 4) })) return;
      buildBridge(x1, z1, x2, z2, w);
    }),
    lighthouse: guard('lighthouse', function (x, z) {
      if (later({ kind: 'lighthouse', x: num(x, 0), z: num(z, 0) })) return;
      buildLighthouse(x, z);
    }),
    ambience: guard('ambience', function (kind) {
      var k5 = text(kind, 'desligado');
      if (k5 !== 'desligado' && k5 !== 'mar' && k5 !== 'passaros' && k5 !== 'grilos') {
        warn('não conheço "' + k5 + '" — tem: mar, passaros, grilos, desligado');
        return;
      }
      if (ambienceKind === k5) return;
      if (k5 !== 'mar') stopSeaNoise();
      ambienceKind = k5;
      _ambT = 0;
    }),
    // 🧍 R15 personagem a pé
    person: guard('person', function (color, hat) {
      var h2 = text(hat, 'nenhum');
      if (h2 !== 'nenhum' && !HAT_COLORS[h2]) {
        warn('não conheço o chapéu "' + h2 + '" — tem: nenhum, bone, palha, coroa, capacete');
        h2 = 'nenhum';
      }
      personCfg = personCfg || {};
      personCfg.color = text(color, '#3b82f6');
      personCfg.hat = h2;
      if (personCfg.walk == null) personCfg.walk = 4;
      if (personCfg.run == null) personCfg.run = 8;
      if (personCfg.jump == null) personCfg.jump = 7;
      if (personCfg.acc == null) personCfg.acc = 'nenhum';
      // com personagem, o passeio COMEÇA a pé
      driving = false;
      if (worldReady) buildPerson();
      /*__SZ_WORLD_3D_MULTIPLAYER_PERSON__*/
    }),
    personStats: guard('personStats', function (walk, run, jump) {
      if (!personCfg) {
        warn('ajuste DEPOIS de "Criar o personagem a pé"');
        return;
      }
      personCfg.walk = clamp(num(walk, 4), 1, 20);
      personCfg.run = clamp(num(run, 8), 1, 40);
      personCfg.jump = clamp(num(jump, 7), 0, 20);
    }),
    personPlace: guard('personPlace', function (x, z, deg) {
      /*__SZ_WORLD_3D_MULTIPLAYER_PERSON_PLACE__*/
      if (!personCfg) {
        warn('leve o personagem DEPOIS de "Criar o personagem a pé"');
        return;
      }
      if (!personState) {
        personState = { x: 0, y: 0, z: 0, yaw: 0, vy: 0, airborne: false, vis: 0, phase: 0, speed: 0 };
      }
      personState.x = num(x, 0);
      personState.z = num(z, 0);
      personState.y = importedScene ? heightAtDrive(personState.x, personState.z, null, Math.min(0.45, (modelCfg.person ? modelCfg.person.size : 1.7) * 0.25)) : heightAt(personState.x, personState.z);
      personState.yaw = (num(deg, 0) * Math.PI) / 180;
      personState.vy = 0;
      personState.airborne = false;
      camSnap = true;
      if (personGroup) personGroup.position.set(personState.x, personState.y, personState.z);
    }),
    personAccessory: guard('personAccessory', function (acc) {
      var a3 = text(acc, 'nenhum');
      if (a3 !== 'nenhum' && a3 !== 'jetpack' && a3 !== 'botas') {
        warn('não conheço o acessório "' + a3 + '" — tem: nenhum, jetpack, botas');
        return;
      }
      if (!personCfg) {
        warn('dê o acessório DEPOIS de "Criar o personagem a pé"');
        return;
      }
      personCfg.acc = a3;
      if (worldReady && personGroup) buildPerson();
    }),
    personEmote: guard('personEmote', function (kind) {
      var k3 = text(kind, 'acenar');
      if (k3 === 'pular') {
        if (personState && !personState.airborne && !driving) {
          personState.vy = num(personCfg && personCfg.jump, 7);
          personState.airborne = true;
        }
        return;
      }
      if (k3 !== 'acenar' && k3 !== 'girar' && k3 !== 'dancar') {
        warn('não conheço "' + k3 + '" — tem: acenar, pular, girar, dancar');
        return;
      }
      personEmote = { kind: k3, t: k3 === 'dancar' ? 2 : 1.2 };
    }),
    onVehicle: guard('onVehicle', function (when, fn) {
      var w3 = text(when, 'entrar');
      if (w3 !== 'entrar' && w3 !== 'sair') {
        warn('"Quando … do veículo" só conhece entrar e sair');
        return;
      }
      if (typeof fn !== 'function') {
        warn('"Quando ' + w3 + ' do veículo" precisa de blocos de fazer dentro');
        return;
      }
      vehicleHooks[w3].push(fn);
    }),
    // Onde está QUEM a criança controla agora: a pé, no carrinho ou no barco.
    playerPos: guard('playerPos', function (axis) {
      var src = playerXZ();
      var a4 = text(axis, 'x');
      return a4 === 'y' ? src.y : a4 === 'z' ? src.z : src.x;
    }),
    isDriving: guard('isDriving', function () {
      return !!(driving && (carState || boatState));
    }),
    // 🌿 R14 natureza acesa
    waterfall: guard('waterfall', function (x, z, h, deg) {
      if (later({ kind: 'waterfall', x: num(x, 0), z: num(z, 0), h: num(h, 8), deg: num(deg, 0) })) return;
      buildWaterfall(x, z, h, deg);
    }),
    lamp: guard('lamp', function (x, z) {
      if (later({ kind: 'lamp', x: num(x, 0), z: num(z, 0) })) return;
      addLamp(x, z);
    }),
    // 🏙️ Cidade & trânsito
    city: guard('city', function (x, z, size, mode) {
      if (cityCfg) {
        warn('já tem uma cidadezinha — só cabe UMA por mundo (mude o tamanho nela)');
        return;
      }
      var sz = text(size, 'media');
      if (!CITY_SIZES[sz]) {
        warn('não conheço o tamanho "' + sz + '" — usando media (tem: pequena, media, grande)');
        sz = 'media';
      }
      var md = text(mode, 'dia');
      if (md !== 'dia' && md !== 'neon') {
        warn('não conheço o modo "' + md + '" — usando dia (tem: dia, neon)');
        md = 'dia';
      }
      cityCfg = { x: num(x, 0), z: num(z, 0), r: CITY_SIZES[sz], size: sz, mode: md };
      reserveCity();
      if (later({ kind: 'city' })) return;
      // Ao vivo: o terreno re-aplaina agora e a cidade nasce na hora.
      buildTerrain();
      if (grassMat) buildGrassHeightTex();
      if (waterMat) buildWaterFoamTex();
      buildCity();
    }),
    district: guard('district', function (kind, x, z, size) {
      var districtKind = text(kind, 'residencial');
      if (!DISTRICT_PALETTES[districtKind]) {
        warn('não conheço o distrito "' + districtKind + '" — usando residencial');
        districtKind = 'residencial';
      }
      var cx = num(x, 0);
      var cz = num(z, 0);
      var districtSize = clamp(num(size, 48), 20, 120);
      terrainMods.push({ kind: 'flatten', x: cx, z: cz, r: districtSize * 0.72, y: baseHeightAt(cx, cz) });
      exclusions.push({ x: cx, z: cz, r: districtSize * 0.72 });
      var recipe = { kind: 'district', districtKind: districtKind, x: cx, z: cz, size: districtSize };
      if (later(recipe)) return;
      buildTerrain();
      if (grassMat) buildGrassHeightTex();
      if (waterMat) buildWaterFoamTex();
      buildDistrict({ kind: 'district', districtKind: districtKind, x: cx, z: cz, size: districtSize });
    }),
    roadGrid: guard('roadGrid', function (layout, x, z, size, width) {
      var roadLayout = text(layout, 'grade');
      if (roadLayout !== 'grade' && roadLayout !== 'radial' && roadLayout !== 'organica') roadLayout = 'grade';
      var rec = {
        kind: 'roadGrid', layout: roadLayout,
        x: num(x, 0), z: num(z, 0),
        size: clamp(num(size, 80), 20, 240), width: clamp(num(width, 6), 2, 18)
      };
      reserveRoadGrid(rec);
      if (later(rec)) return;
      buildTerrain();
      if (grassMat) buildGrassHeightTex();
      if (waterMat) buildWaterFoamTex();
      buildRoadGrid(rec);
    }),
    houseRow: guard('houseRow', function (n, x1, z1, x2, z2, style) {
      var houseStyle = text(style, 'coloridas');
      if (!HOUSE_PALETTES[houseStyle]) houseStyle = 'coloridas';
      var rec = {
        kind: 'houseRow', n: num(n, 8),
        x1: num(x1, -30), z1: num(z1, 15), x2: num(x2, 30), z2: num(z2, 15),
        style: houseStyle
      };
      if (later(rec)) return;
      buildHouseRow(rec);
    }),
    quality: guard('quality', function (mode) {
      applyQualitySelection(mode);
    }),
    inventoryGive: guard('inventoryGive', function (item, amount) {
      return inventoryChange(item, Math.max(0, Math.floor(num(amount, 1))));
    }),
    inventoryRemove: guard('inventoryRemove', function (item, amount) {
      return inventoryChange(item, -Math.max(0, Math.floor(num(amount, 1))));
    }),
    inventoryCount: guard('inventoryCount', function (item) {
      return inventoryAmount(item);
    }),
    inventoryHas: guard('inventoryHas', function (item, amount) {
      return inventoryAmount(item) >= Math.max(0, Math.floor(num(amount, 1)));
    }),
    // 🚜 Fazenda + 🌙 Lua
    crops: guard('crops', function (n, kindName, x, z) {
      var k = text(kindName, 'milho');
      if (!CROP_KINDS[k]) {
        warn('não conheço a plantação "' + k + '" — usando milho (tem: milho, alface, abobora)');
        k = 'milho';
      }
      var rec = { kind: 'crops', n: num(n, 4), kindName: k, x: num(x, 0), z: num(z, 20) };
      if (later(rec)) return;
      buildCrops(rec);
    }),
    barn: guard('barn', function (x, z, deg) {
      var rec = { kind: 'barn', x: num(x, 0), z: num(z, 0), deg: num(deg, 0) };
      if (later(rec)) return;
      buildBarn(rec);
    }),
    windmill: guard('windmill', function (x, z) {
      var rec = { kind: 'windmill', x: num(x, 0), z: num(z, 0) };
      if (later(rec)) return;
      buildWindmill(rec);
    }),
    fence: guard('fence', function (x1, z1, x2, z2) {
      var rec = { kind: 'fence', x1: num(x1, -8), z1: num(z1, 0), x2: num(x2, 8), z2: num(z2, 0) };
      if (later(rec)) return;
      buildFence(rec);
    }),
    animals: guard('animals', function (n, kindName, x, z, r) {
      var k = text(kindName, 'galinhas');
      if (!ANIMAL_KINDS[k]) {
        warn('não conheço o bichinho "' + k + '" — usando galinhas (tem: galinhas, vacas)');
        k = 'galinhas';
      }
      var rec = { kind: 'animals', n: num(n, 4), kindName: k, x: num(x, 0), z: num(z, 0), r: num(r, 8) };
      if (later(rec)) return;
      buildAnimals(rec);
    }),
    crater: guard('crater', function (x, z, r) {
      var cr = clamp(num(r, 6), 2, 30);
      pushTerrainMod({
        kind: 'crater',
        x: num(x, 10), z: num(z, 10), r: cr,
        depth: 1 + cr * 0.16, rim: 0.4 + cr * 0.06
      });
    }),
    flag: guard('flag', function (x, z, color) {
      var rec = { kind: 'flag', x: num(x, 0), z: num(z, 0), color: text(color, '#ef4444') };
      if (later(rec)) return;
      buildFlag(rec);
    }),
    rocket: guard('rocket', function (x, z) {
      var rec = { kind: 'rocket', x: num(x, 0), z: num(z, 0) };
      if (later(rec)) return;
      buildRocket(rec);
    }),
    door: guard('door', function (x, z, deg, title, body, image) {
      var rec = {
        kind: 'door',
        x: num(x, 0), z: num(z, 8), deg: num(deg, 0),
        title: text(title, ''), body: text(body, ''), image: text(image, '')
      };
      if (later(rec)) return;
      buildDoor(rec);
    }),
    traffic: guard('traffic', function (n, mode) {
      if (trafficCfg) {
        warn('o trânsito já está ligado');
        return;
      }
      var md = text(mode, 'semaforos');
      if (md !== 'semaforos' && md !== 'livre') {
        warn('não conheço o modo "' + md + '" — usando semaforos (tem: semaforos, livre)');
        md = 'semaforos';
      }
      trafficCfg = { n: Math.round(clamp(num(n, 6), 1, 12)), sem: md === 'semaforos' };
      if (later({ kind: 'traffic' })) return;
      buildTraffic();
    }),
    stringLights: guard('stringLights', function (x1, z1, x2, z2) {
      if (!worldReady) {
        decorRecipes.push({
          kind: 'stringLights',
          x1: num(x1, -8), z1: num(z1, 0), x2: num(x2, 8), z2: num(z2, 0)
        });
        return;
      }
      buildStringSpan(num(x1, -8), num(z1, 0), num(x2, 8), num(z2, 0));
    }),
    fireflies: guard('fireflies', function (amount) {
      var fa = text(amount, 'media');
      if (!(fa in FIREFLY_AMOUNTS)) {
        warn('não conheço "' + fa + '" — tem: pouca, media, muita');
        return;
      }
      if (later({ kind: 'fireflies', amount: fa })) return;
      buildFireflies(fa);
    }),
    campfire: guard('campfire', function (x, z) {
      if (later({ kind: 'campfire', x: num(x, 0), z: num(z, 0) })) return;
      addCampfire(x, z);
    }),
    // 🎳 R13 bagunça física
    pushPlace: guard('pushPlace', function (thing, x, z) {
      var t2 = text(thing, 'tijolo');
      if (!PUSH_TYPES[t2]) {
        warn('não conheço "' + t2 + '" — tem: tijolo, banco, cerca, lanterna, cone');
        return;
      }
      if (later({ kind: 'pushPlace', thing: t2, x: num(x, 0), z: num(z, 0) })) return;
      addPushable(t2, x, z);
    }),
    pushScatter: guard('pushScatter', function (n, x, z, r) {
      if (later({ kind: 'pushScatter', n: num(n, 8), x: num(x, 0), z: num(z, 0), r: num(r, 10) })) return;
      buildPushScatter(num(n, 8), num(x, 0), num(z, 0), num(r, 10));
    }),
    letters: guard('letters', function (word, x, z, s) {
      if (later({ kind: 'letters', word: text(word, 'OI'), x: num(x, 0), z: num(z, 0), s: num(s, 1) })) return;
      addLetters(word, x, z, s);
    }),
    explosive: guard('explosive', function (x, z) {
      if (later({ kind: 'explosive', x: num(x, 0), z: num(z, 0) })) return;
      addExplosive(x, z);
    }),
    onExplosion: guard('onExplosion', function (fn) {
      if (typeof fn !== 'function') {
        warn('"Quando algo explodir" precisa de blocos de fazer dentro');
        return;
      }
      explosionHooks.push(fn);
    }),
    clouds: guard('clouds', function (amount) {
      var a2 = text(amount, 'nenhuma');
      if (!(a2 in CLOUD_AMOUNTS)) {
        warn('não conheço "' + a2 + '" — tem: nenhuma, poucas, muitas');
        return;
      }
      cloudsAmount = a2;
      if (worldReady) buildClouds();
    }),
    setWind: guard('setWind', function (force) {
      wind = clamp(num(force, 1), 0, 5);
    }),
    onDayNight: guard('onDayNight', function (when, fn) {
      var w = text(when, 'noite');
      if (w !== 'dia' && w !== 'noite') w = 'noite';
      if (typeof fn !== 'function') {
        warn('"Quando virar ' + w + '" precisa de blocos de fazer dentro');
        return;
      }
      dayNightHooks[w].push(fn);
    }),
    timeOfDay: guard('timeOfDay', function () {
      return timeOfDay;
    }),

    grass: guard('grass', function (amount) {
      var a = text(amount, 'media');
      if (!GRASS_COUNTS[a]) a = 'media';
      grassCfg = { amount: a };
      if (worldReady) buildGrass();
    }),
    setEffects: guard('setEffects', function (on, strength) {
      var ligado = on === true || on === 'ligados' || on === 'ligado' || on === 'true';
      config.bloom = ligado;
      config.vignette = ligado;
      config.bloomStrength = clamp(num(strength, config.bloomStrength), 0, 3);
      // Efeitos desligados: o compositor que já existia sai junto (as texturas dele na placa de
      // vídeo), como o modo leve faz; ligar de novo o recria no próximo quadro.
      if (!config.bloom && !config.vignette && composer) disposeComposer();
    }),
    onCrash: guard('onCrash', function (fn) {
      if (typeof fn !== 'function') {
        warn('"Quando o carrinho bater forte" precisa de blocos de fazer dentro');
        return;
      }
      crashHooks.push(fn);
    }),

    // 🔊 Sons
    loadSound: guard('loadSound', function (name, asset) {
      var key = text(name, '');
      var url = SOUNDS[text(asset, '')];
      if (!url) {
        warn('o som "' + text(asset, '') + '" não está no projeto. Envie em "Sons", no menu ⋯');
        return;
      }
      // Aponta o apelido para o arquivo e pré-carrega.
      SOUNDS[key] = url;
      ensureSound(key);
    }),
    playSound: guard('playSound', function (name) {
      var a = ensureSound(name);
      if (!a) {
        warnOnce('sound:' + text(name, ''), 'o som "' + text(name, '') + '" não foi carregado — use "Carregar o som"');
        return;
      }
      try {
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }),
    playMusic: guard('playMusic', function (name) {
      var key = text(name, '');
      var url = SOUNDS[key];
      if (!url) {
        warn('a música "' + key + '" não está no projeto');
        return;
      }
      try {
        if (music && musicName === key) {
          if (music.paused === true) {
            var retry = music.play();
            if (retry && retry.catch) retry.catch(function () {});
          }
          return;
        }
        if (music) music.pause();
        music = new Audio(url);
        musicName = key;
        music.loop = true;
        music.volume = 0.5;
        var p = music.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }),
    stopMusic: guard('stopMusic', function () {
      try { if (music) { music.pause(); music.currentTime = 0; } } catch (e) {}
      music = null;
      musicName = null;
    }),

    // 🏆 Na tela

    // 🏆 Lote 10: coletáveis, tirar do mundo e mochila
    collectible: guard('collectible', function (n, kind, name, x, z, r) {
      var item = COLLECT_COLORS[text(kind, '')] ? text(kind, '') : 'estrela';
      var rec = { kind: 'collectible', item: item, n: num(n, 5), name: text(name, 'estrela'), x: num(x, 0), z: num(z, 0), r: num(r, 20) };
      if (later(rec)) return;
      addCollectibles(rec, started);
    }),
    onCollectItem: guard('onCollectItem', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando o jogador pegar um …" precisa de blocos de fazer dentro');
        return;
      }
      var key = text(name, 'estrela');
      (collectItemHooks[key] || (collectItemHooks[key] = [])).push(fn);
    }),
    removeNamed: guard('removeNamed', function (name) {
      if (later({ kind: 'removeNamed', name: text(name, '') })) return;
      removeNamed(name);
    }),
    inventoryClear: guard('inventoryClear', function () {
      inventoryLoad();
      inventoryData = Object.create(null);
      inventorySave();
    }),
    // 🧊 Lote 10: Molda no personagem, nos amigos e no carro
    personModel: guard('personModel', function (name, height) {
      var cfg = { name: text(name, ''), size: clamp(num(height, 1.7), 0.2, 20), hit: null };
      modelCfg.person = cfg;
      loadBodyModel(cfg, function () { if (modelCfg.person === cfg && personCfg) buildPerson(); });
    }),
    npcModel: guard('npcModel', function (name, npcName, height) {
      var who = text(npcName, 'amigo');
      var cfg = { name: text(name, ''), size: clamp(num(height, 1.7), 0.2, 20), hit: null };
      modelCfg.npc[who] = cfg;
      loadBodyModel(cfg, function () {
        var npc = findNpc(who);
        if (npc && modelCfg.npc[who] === cfg) rebuildNpcBody(npc);
      });
    }),
    carModel: guard('carModel', function (name, length) {
      var cfg = { name: text(name, ''), size: clamp(num(length, 4), 0.5, 30), hit: null };
      modelCfg.car = cfg;
      loadBodyModel(cfg, function () { if (modelCfg.car === cfg && carCfg) buildCar(); });
    }),
    modelAnim: guard('modelAnim', function (who, name, state, clip) {
      var st = text(state, 'parado');
      if (st !== 'parado' && st !== 'andando' && st !== 'correndo' && st !== 'pulando') {
        warn('não conheço o momento "' + st + '" — tem: parado, andando, correndo, pulando');
        return;
      }
      if (text(who, 'personagem') === 'amigo') {
        var nm = text(name, 'amigo');
        (animMap.amigo[nm] || (animMap.amigo[nm] = Object.create(null)))[st] = text(clip, '');
      } else {
        animMap.personagem[st] = text(clip, '');
      }
    }),

    // 🏆 Regras de jogo (fragmento compartilhado game3dRules): a vida é do jogador.
    hudText: replayable('hudText', function (corner, value) { setHud(corner, value); }),
    addScore: replayable('addScore', function (n) { rules.addScore(n); }),
    score: guard('score', function () { return rules.score(); }),
    setLife: replayable('setLife', function (a, b) { rules.setLife(lifeToken, lifeValue(a, b)); }),
    hurt: replayable('hurt', function (a, b) { rules.hurt(lifeToken, lifeValue(a, b)); }),
    heal: replayable('heal', function (a, b) { rules.heal(lifeToken, lifeValue(a, b)); }),
    lifeOf: guard('lifeOf', function () { return rules.lifeOf(lifeToken); }),
    onLifeOver: guard('onLifeOver', function (a, b) {
      rules.onLifeOver(lifeToken, typeof a === 'function' ? a : b);
    }),
    setScreenText: guard('setScreenText', function (kind, title, body, button) {
      rules.setScreenText(kind, title, body, button);
    }),
    endGame: guard('endGame', function (result) { rules.endGame(result); }),
    restart: guard('restart', function () { rules.restart(); }),
    afterSeconds: replayable('afterSeconds', function (secs, fn) { rules.afterSeconds(secs, fn); }),
    startTimer: replayable('startTimer', function (secs) { rules.startTimer(secs); }),
    stopTimer: replayable('stopTimer', function () { rules.stopTimer(); }),
    timeLeft: guard('timeLeft', function () { return rules.timeLeft(); }),
    onTimerEnd: guard('onTimerEnd', function (fn) { rules.onTimerEnd(fn); }),
    onEnterRegion: guard('onEnterRegion', function (n, f) { rules.onEnterRegion(null, n, f); }),
    randomBetween: guard('randomBetween', function (a, b) { return rules.randomBetween(a, b); }),
    randomChance: guard('randomChance', function (p) { return rules.randomChance(p); }),
    cameraShake: guard('cameraShake', function (strength, secs) { rules.cameraShake(strength, secs); }),
    say: guard('say', function (txt, secs) {
      showSay(txt, secs);
    }),

    // 📍 Pontos & placas
    point: guard('point', function (name, x, z) {
      if (worldReady) addPoint(name, x, z);
      else decorRecipes.push({ kind: 'point', name: text(name, ''), x: num(x, 0), z: num(z, 0) });
    }),
    onPoint: guard('onPoint', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando apertar E no ponto" precisa de blocos de fazer dentro');
        return;
      }
      var key = text(name, '');
      (pointHooks[key] || (pointHooks[key] = [])).push(fn);
    }),
    zone: guard('zone', function (name, x, z, r) {
      if (worldReady) addZone(name, x, z, r);
      else decorRecipes.push({ kind: 'zone', name: text(name, ''), x: num(x, 0), z: num(z, 0), r: num(r, 6) });
    }),
    onZone: guard('onZone', function (name, fn) {
      if (typeof fn !== 'function') {
        warn('"Quando o jogador entrar na área" precisa de blocos de fazer dentro');
        return;
      }
      var key = text(name, '');
      (zoneHooks[key] || (zoneHooks[key] = [])).push(fn);
    }),
    totemText: guard('totemText', function (x, z, title, body) {
      if (worldReady) buildTotemText(num(x, 0), num(z, 0), title, body);
      else decorRecipes.push({ kind: 'totemText', x: num(x, 0), z: num(z, 0), title: text(title, ''), body: text(body, '') });
    }),
    totemImage: guard('totemImage', function (x, z, image, w) {
      if (worldReady) buildTotemImage(num(x, 0), num(z, 0), image, w);
      else decorRecipes.push({ kind: 'totemImage', x: num(x, 0), z: num(z, 0), image: text(image, ''), w: num(w, 3) });
    }),
    galleryCreate: guard('galleryCreate', function (x, z, title) {
      if (worldReady) {
        buildGalleryBase(x, z, title);
      } else {
        // Reserva o terreno JÁ (dados) para o buildTerrain do start enxergar.
        reserveGallery(x, z);
        decorRecipes.push({ kind: 'galleryCreate', x: num(x, 0), z: num(z, 0), title: text(title, 'Galeria') });
      }
    }),
    galleryAdd: guard('galleryAdd', function (image, caption) {
      if (worldReady) galleryAdd(image, caption);
      else decorRecipes.push({ kind: 'galleryAdd', image: text(image, ''), caption: text(caption, '') });
    }),

    // 🏁 Kit Corrida
    raceCreate: guard('raceCreate', function (x, z, yaw, laps) {
      createRace(x, z, yaw, laps);
    }),
    raceCheckpoint: guard('raceCheckpoint', function (x, z, yaw) {
      addCheckpoint(x, z, yaw);
    }),
    raceOnStart: guard('raceOnStart', function (fn) {
      if (typeof fn === 'function') raceHooks.start.push(fn);
    }),
    raceOnCheckpoint: guard('raceOnCheckpoint', function (fn) {
      if (typeof fn === 'function') raceHooks.checkpoint.push(fn);
    }),
    raceOnFinish: guard('raceOnFinish', function (fn) {
      if (typeof fn === 'function') raceHooks.finish.push(fn);
    }),
    raceTime: guard('raceTime', function () {
      return race ? race.time : 0;
    }),
    raceBest: guard('raceBest', function () {
      return race ? race.best || 0 : 0;
    }),

    // 🎳 Kit Boliche
    bowlingCreate: guard('bowlingCreate', function (x, z, yaw) {
      if (worldReady) buildBowling(x, z, yaw);
      else decorRecipes.push({ kind: 'bowling', x: num(x, 0), z: num(z, 0), yaw: num(yaw, 0) });
    }),
    bowlingReset: guard('bowlingReset', function () {
      resetKnockables();
    }),
    bowlingOnStrike: guard('bowlingOnStrike', function (fn) {
      if (typeof fn !== 'function') {
        warn('"Quando derrubar todos os pinos" precisa de blocos de fazer dentro');
        return;
      }
      strikeHooks.push(fn);
    }),
    pinsDown: guard('pinsDown', function () {
      if (!bowling) return 0;
      var n = 0;
      for (var i = 0; i < bowling.pins.length; i++) if (bowling.pins[i].down) n++;
      return n;
    }),
    stack: guard('stack', function (n, thing, x, z) {
      if (worldReady) buildStack(n, thing, x, z);
      else decorRecipes.push({ kind: 'stack', n: num(n, 3), thing: text(thing, 'caixas'), x: num(x, 0), z: num(z, 0) });
    }),
    knockedCount: guard('knockedCount', function () {
      return knockedCount();
    }),

    // 🎥 Câmera & efeitos
    cameraMode: guard('cameraMode', function (mode) {
      var m = text(mode, 'seguir');
      if (m !== 'seguir' && m !== 'topo' && m !== 'cinema') {
        warn('não conheço a câmera "' + m + '" — tem: seguir, topo, cinema');
        return;
      }
      camMode = m;
      camSnap = true;
    }),

    onUpdate: guard('onUpdate', function (fn) {
      if (typeof fn !== 'function') {
        warn('"A cada quadro" precisa de um bloco de fazer dentro');
        return;
      }
      updateHooks.push(fn);
    }),
    keyDown: guard('keyDown', function (k) {
      return isDown(keyName(k));
    }),
    keyPressed: guard('keyPressed', function (k) {
      return isJust(keyName(k));
    })
  };

  Object.defineProperty(api, 'runProject', {
    value: guard('runProject', runProject), enumerable: false
  });
  Object.defineProperty(api, 'disposeAll', {
    value: guard('disposeAll', disposeAll), enumerable: false
  });
  // Quem hospeda (a prévia e o Multiplayer): fora do inventário de blocos.
  for (var hostKey in hostApi) {
    Object.defineProperty(api, hostKey, { value: guard(hostKey, hostApi[hostKey]), enumerable: false });
  }
  if (typeof window !== 'undefined') {
    window.SZWorld3D = api;
  } else if (typeof globalThis !== 'undefined') {
    globalThis.SZWorld3D = api;
  }
  /*__SZ_WORLD_3D_MULTIPLAYER_HOST__*/
})();
`

/**
 * A aba Investigar e a medida no Mundo 3D (`../three3dInvestigation.ts`): a pausa é a `_paused`
 * das regras; o laço é um só. Os desenhos somam todas as passadas do pós-processamento.
 */
const WORLD_3D_INVESTIGATION: ThreeInvestigationEngine = {
  inspector: 'world-3d:investigar',
  ...PAUSED_FLAG_ENGINE,
  frameGuard: 'true',
  plays: '!_paused && !_hostPaused',
  frameRenderer: 'renderer',
  renderer: 'renderer',
  scene: 'scene',
  camera: 'camera',
}

/**
 * Os ganchos privados da variante Multiplayer (`multiplayerHost.ts`, Etapa 3.4): cada um entra no
 * lugar do seu marcador (`../nativeHostHooks.ts`). Sem eles (o jogo individual, a exportação, as
 * cópias Pro), a linha inteira de cada marcador sai e o texto é exatamente o de sempre. Este módulo
 * não importa os ganchos: quem os passa é a variante (`multiplayerRuntime.ts`).
 */
export interface World3DNativeHostHooks {
  readonly declare: string
  readonly rendererTry: string
  readonly rendererCatch: string
  readonly frame: string
  readonly disposed: string
  readonly person: string
  readonly personPlace: string
  readonly shown: string
  readonly host: string
}

export const WORLD_3D_MULTIPLAYER_MARKERS: Readonly<Record<keyof World3DNativeHostHooks, string>> =
  Object.freeze({
    declare: '/*__SZ_WORLD_3D_MULTIPLAYER_DECLARE__*/',
    rendererTry: '/*__SZ_WORLD_3D_MULTIPLAYER_RENDERER_TRY__*/',
    rendererCatch: '/*__SZ_WORLD_3D_MULTIPLAYER_RENDERER_CATCH__*/',
    frame: '/*__SZ_WORLD_3D_MULTIPLAYER_FRAME__*/',
    disposed: '/*__SZ_WORLD_3D_MULTIPLAYER_DISPOSED__*/',
    person: '/*__SZ_WORLD_3D_MULTIPLAYER_PERSON__*/',
    personPlace: '/*__SZ_WORLD_3D_MULTIPLAYER_PERSON_PLACE__*/',
    shown: '/*__SZ_WORLD_3D_MULTIPLAYER_SHOWN__*/',
    host: '/*__SZ_WORLD_3D_MULTIPLAYER_HOST__*/',
  })

function composeWorld3DRuntime(
  sceneSource: string,
  investigate = false,
  multiplayer: World3DNativeHostHooks | null = null,
): string {
  const source = withNativeHostHooks(
    withThreeInvestigation(world3DRuntimeSource, investigate ? WORLD_3D_INVESTIGATION : null)
      .replace('__SZ_WORLD_SCENE_RUNTIME__', () => sceneSource)
      .replace('  /*__SZ_WORLD_3D_HOST_RUNTIME__*/', () => world3DHostRuntimeSource),
    WORLD_3D_MULTIPLAYER_MARKERS,
    multiplayer,
    'Mundo 3D',
  )
  return compactOfficialRuntimeSource(
    withThreeRenderBudgetRuntime(
      withThreePostProcessingRuntime(
        withThreeModelsRuntime(
          withGameRules3DRuntime(source, sceneSource !== world3DSceneAbsentRuntime),
        ),
      ),
    ),
    // Sem crase no runtime composto: a indentação sai do payload sem mudar texto nenhum.
    { trimIndent: true },
  ).replace(
    // O contexto descartável da execução entra DEPOIS da compactação, como no Jogo 3D
    // Avançado: ele é o `toString()` de uma função do pacote (o build minificado escreve
    // template literals ali).
    "import * as THREE from 'three';\n",
    (line) => `${line}${compactOfficialRuntimeSource(buildProjectRunContextRuntime())}\n`,
  )
}

/** O runtime COMPLETO, com o cenário do Molda: o que `loadBootstrapScript()` sem contexto injeta. */
export const world3DRuntime = composeWorld3DRuntime(world3DSceneRuntime)

const composedByVariant = new Map<string, string>()

/**
 * O runtime de uma variante, composto uma vez: `world3DRuntimeVariant` (`sceneVariant.ts`) e,
 * com uma aba da gaveta ligada, a investigação (`investigar`), juntas por `+`.
 */
export function world3DRuntimeForVariant(variant: string): string {
  const parts = new Set(variant.split('+'))
  const withoutScene = parts.has(WORLD_3D_WITHOUT_SCENE_VARIANT)
  const investigate = parts.has(THREE_INVESTIGATION_VARIANT)
  if (!withoutScene && !investigate) return world3DRuntime
  const key = `${withoutScene}+${investigate}`
  let composed = composedByVariant.get(key)
  if (composed === undefined) {
    composed = composeWorld3DRuntimeForVariant(variant, null)
    composedByVariant.set(key, composed)
  }
  return composed
}

/**
 * A mesma variante com os ganchos da apresentação nativa do Multiplayer (`multiplayerRuntime.ts`,
 * que guarda o cache). Com `null`, é o runtime individual.
 */
export function composeWorld3DRuntimeForVariant(
  variant: string,
  multiplayer: World3DNativeHostHooks | null,
): string {
  const parts = new Set(variant.split('+'))
  return composeWorld3DRuntime(
    parts.has(WORLD_3D_WITHOUT_SCENE_VARIANT) ? world3DSceneAbsentRuntime : world3DSceneRuntime,
    parts.has(THREE_INVESTIGATION_VARIANT),
    multiplayer,
  )
}
