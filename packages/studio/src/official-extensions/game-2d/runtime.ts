import { buildProjectRunContextRuntime } from '#extensions'
import { gameRuntimeDomains } from '../runtimeDomains'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { basicSceneAdapter } from '../scene-2d/runtime'
import { basicSpriteSceneAdapter } from '../scene-2d/spriteHosts'
import { gameTwoDArcadeKitsRuntime } from './runtime/arcadeKits'
import { gameTwoDAudioRuntime } from './runtime/audio'
import { gameTwoDCasualKitsRuntime } from './runtime/casualKits'
import { gameTwoDClassicPlatformerRuntime } from './runtime/classicPlatformer'
import { gameTwoDInputAndMotionRuntime } from './runtime/inputAndMotion'
import { composeGameTwoDInspectionRuntime, gameTwoDInspectionRuntime } from './runtime/inspection'
import { composeGameTwoDLifecycleRuntime, gameTwoDLifecycleRuntime } from './runtime/lifecycle'
import { gameTwoDPhysicsRuntime } from './runtime/physics'
import { composeGameTwoDSpritesRuntime, gameTwoDSpritesRuntime } from './runtime/sprites'
import { gameTwoDStageRuntime } from './runtime/stage'
import { gameTwoDTextSpritesRuntime } from './runtime/textSprites'
import { gameTwoDUtilitiesRuntime } from './runtime/utilities'
import { gameTwoDWorldRuntime } from './runtime/world'
import { buildGameTwoDRuntimeApiSource } from './runtimeContract'

/**
 * Runtime didático injetado no <head> do iframe quando a extensão "game-2d"
 * está instalada. Expõe `window.SZGame2D` com helpers simples.
 *
 * É intencionalmente legível — o aluno pode abrir a Ponte, ver
 * `SZGame2D.createSprite(...)` no script.js e seguir o link mental até esta
 * função.
 */
export function composeGameTwoDEngineSource(nativeHost: string): string {
  return (
    `(function () {
` +
    (nativeHost
      ? '  var _multiplayerSpriteCreated;\n  var _multiplayerSpriteDestroyed;\n  var _multiplayerReadOwnData;\n  var _multiplayerSpriteVisible;\n  var _multiplayerPresentationFrame;\n'
      : '') +
    `  var _szGameUIFont = (window.SZGameUIFont && window.SZGameUIFont.family) || 'sans-serif';
  // ⚠️ Defensivo de propósito: a família deixou de vir embutida no runtime e passou
  // a ser publicada por quem MONTA o documento. Se algum caminho de montagem
  // esquecer, o texto sai numa fonte do sistema — nunca com o jogo quebrado numa
  // leitura de propriedade de undefined.
  // Estado interno: lista de teclas pressionadas.
  var keys = { left: false, right: false, up: false, down: false };
  function _normalizeGameKey(value) {
    if (typeof value !== 'string') return '';
    if (value === ' ') return 'Space';
    if (/^Key[A-Z]$/.test(value)) return value.slice(3).toLowerCase();
    return value.length === 1 ? value.toLowerCase() : value;
  }
  function _eventGameKey(e) {
    var code = _normalizeGameKey(e && e.code);
    return code || _normalizeGameKey(e && e.key);
  }
  function _eventMatchesGameKey(e, wanted) {
    var normalized = _normalizeGameKey(wanted);
    return normalized === _normalizeGameKey(e && e.key) || normalized === _normalizeGameKey(e && e.code);
  }
  function _setDirectionalKey(e, down) {
    var key = _eventGameKey(e);
    if (key === 'ArrowLeft' || key === 'a') keys.left = down;
    if (key === 'ArrowRight' || key === 'd') keys.right = down;
    if (key === 'ArrowUp' || key === 'w') keys.up = down;
    if (key === 'ArrowDown' || key === 's') keys.down = down;
  }
  function _isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }
  function _finiteNumber(value, fallback) {
    return _isFiniteNumber(value) ? value : fallback;
  }
  function _positiveFiniteNumber(value, fallback) {
    return _isFiniteNumber(value) && value > 0 ? value : fallback;
  }
` +
    gameRuntimeDomains +
    `
  // O restart e a pausa apenas orquestram os domínios registrados; adicionar
  // um domínio novo não exige editar um reset central distante.
  function _resetRuntimeDomains() { _runRuntimeDomainHook('reset'); }
  function _pauseRuntimeDomains() { _runRuntimeDomainHook('pause'); }
  function _resumeRuntimeDomains() { _runRuntimeDomainHook('resume'); }

  // Relógio monotônico da PARTIDA: o tempo de parede continua andando, mas todo
  // período pausado é descontado. Animações e temporizadores em segundos usam
  // now(); cadências em quadros, como cooldownReady, usam _frameStamp.
  var _gameClockPausedAt = null;
  var _gameClockPausedDuration = 0;
  function _wallNow() {
    try {
      return (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    } catch (error) { return Date.now(); }
  }
  function now() {
    var wall = _wallNow();
    var currentPause = _gameClockPausedAt === null ? 0 : wall - _gameClockPausedAt;
    return wall - _gameClockPausedDuration - currentPause;
  }
  function _pauseGameClock() {
    if (_gameClockPausedAt === null) _gameClockPausedAt = _wallNow();
  }
  function _resumeGameClock() {
    if (_gameClockPausedAt === null) return;
    _gameClockPausedDuration += Math.max(0, _wallNow() - _gameClockPausedAt);
    _gameClockPausedAt = null;
  }
  function _resetGameClock() {
    _gameClockPausedAt = null;
    _gameClockPausedDuration = 0;
  }

` +
    (nativeHost ? composeGameTwoDSpritesRuntime(true) : gameTwoDSpritesRuntime) +
    gameTwoDTextSpritesRuntime +
    (nativeHost ? composeGameTwoDLifecycleRuntime(true) : gameTwoDLifecycleRuntime) +
    gameTwoDPhysicsRuntime +
    gameTwoDAudioRuntime +
    gameTwoDInputAndMotionRuntime +
    gameTwoDWorldRuntime +
    gameTwoDArcadeKitsRuntime +
    gameTwoDStageRuntime +
    gameTwoDCasualKitsRuntime +
    gameTwoDUtilitiesRuntime +
    gameTwoDClassicPlatformerRuntime +
    basicSceneAdapter +
    basicSpriteSceneAdapter +
    buildGameTwoDRuntimeApiSource() +
    (nativeHost ? composeGameTwoDInspectionRuntime(true) : gameTwoDInspectionRuntime) +
    nativeHost +
    `
})();`
  )
}

const gameTwoDEngineSource = composeGameTwoDEngineSource('')

// biome-ignore lint/style/useTemplate: o templateGuard.test.ts varre o TEXTO deste arquivo a partir da declaração do motor e conta crases e interpolações; aqui a concatenação é de propósito (sem crase nenhuma, nem neste comentário).
export const gameTwoDRuntimeSource = buildProjectRunContextRuntime() + '\n' + gameTwoDEngineSource

// O prefixo do projeto pode conter um template literal depois do build. Só
// compactamos o motor, incluindo os efeitos de quem o compõe quando informados.
export function buildGameTwoDRuntime(effects?: { helpers: string; cases: string }) {
  const source = effects
    ? gameTwoDEngineSource
        .replace('// GAME_2D_AUDIO_HELPERS_SLOT', () => effects.helpers)
        .replace('// GAME_2D_AUDIO_CASES_SLOT', () => effects.cases)
    : gameTwoDEngineSource
  return (
    buildProjectRunContextRuntime() +
    '\n' +
    compactOfficialRuntimeSource(source, { trimIndent: true, stripBlockComments: true })
  )
}

export const gameTwoDRuntime = buildGameTwoDRuntime()
