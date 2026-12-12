/**
 * A ponte das abas Investigar e Desempenho (proposta aprovada em 20/11/2026,
 * `docs/estudio-evolucao/paineis-proposta.md`). Só entra no documento da prévia quando a
 * criança liga a medida ou a investigação: a prévia a põe como mais um script confiável, depois
 * dos motores, com `runtimeInspection` ligado. O documento de sempre não ganha um byte (o do
 * Reino Zero está a ~57 bytes do teto de 790 000). Este módulo inteiro é baixado sob demanda.
 *
 * Desempenho: um relógio de `requestAnimationFrame` dentro do jogo conta os quadros que o
 * navegador conseguiu desenhar e o maior intervalo entre dois deles, em fatias de meio segundo.
 * Os motores que contam o que desenharam mandam junto quantos sprites entraram no último quadro:
 * o Jogo 2D (inspetor `game-2d:observation`, os sprites pintados entre duas "Limpar a tela") e o
 * Jogo 2D Avançado (inspetor `game-2d-advanced:investigar`, quem o `drawEntity` pôs no canvas);
 * os outros mandam `null` ("indisponível").
 *
 * Investigar: Pausar e Continuar chamam a pausa que o motor já tem. No Jogo 2D,
 * `SZGame2D.pauseGame` e `resumeGame`; Avançar 1 quadro continua e pausa no callback seguinte
 * (a pausa do motor zera o relógio dele, então ele roda exatamente UM quadro antes). No Jogo 2D
 * Avançado, o estado "pausado" dele, pelo inspetor `game-2d-advanced:investigar`, que também
 * conta os quadros em que o jogo andou e faz o Avançar (o motor pausa sozinho no passo seguinte,
 * exato também com o relógio fixo); só pausa com o jogo no estado "jogando". Os 3D ainda não têm
 * uma pausa que o Estúdio chame: a aba diz isso. Os valores vêm do leitor dos objetivos
 * (`instrumentCheckScript`, que a prévia aplica no script da criança só com a aba ligada), uma
 * vez a cada meio segundo com o jogo rodando, a cada comando e quando o jogo pausa sozinho (a
 * tecla de pausa do próprio jogo). Quando o jogo para com erro, a ponte manda as linhas do script
 * da criança que estavam no caminho (o mesmo `__SZ_USER_JS_TAIL` que o interceptor usa) e os
 * valores daquele momento.
 *
 * String pura (vai dentro de um `<script>`): sem imports, sem crase crua. O `postMessage` leva
 * SEMPRE a origem do pai (nunca `'*'`); o editor ainda confere `ev.source`. Os comandos do editor
 * só valem vindos do `parent` (na casca, a casca, que repassa o do editor).
 */

import {
  type ExtensionBootstrapContext,
  type ExtensionDefinition,
  loadExtensionBootstrapScripts,
} from '#extensions'
import { createCheckScope, instrumentCheckScript } from '../check/instrumentCheckScript'
import { investigationWindowFor, perfWindowFor } from '../state/devtools'
import {
  DEVTOOLS_COMMAND_MESSAGE,
  DEVTOOLS_MAX_COLS,
  DEVTOOLS_MAX_PATH,
  DEVTOOLS_MAX_ROWS,
  DEVTOOLS_MAX_VALUES,
  DEVTOOLS_PERF_MESSAGE,
  DEVTOOLS_PERF_SLICE_MS,
  DEVTOOLS_STATE_MESSAGE,
  type DevtoolsCommand,
  isDevtoolsPerfMessage,
  isDevtoolsStateMessage,
} from './devtoolsMessage'

export {
  forgetInvestigationWindow,
  forgetPerfWindow,
  investigationWindowFor,
  perfWindowFor,
  sendDevtoolsCommand,
  setDevtoolsSender,
} from '../state/devtools'
export {
  DEVTOOLS_COMMAND_MESSAGE,
  DEVTOOLS_PERF_MESSAGE,
  DEVTOOLS_PERF_SLICE_MS,
  DEVTOOLS_STATE_MESSAGE,
  type DevtoolsCommand,
  type DevtoolsPerfMessage,
  type DevtoolsStateMessage,
  isDevtoolsPerfMessage,
  isDevtoolsStateMessage,
} from './devtoolsMessage'

/** Como os valores aparecem, no idioma do Estúdio (a ponte escreve o texto dentro do jogo). */
export interface DevtoolsValueLabels {
  empty: string
  yes: string
  no: string
  listOne: string
  listMany: string
  object: string
  decimal: string
}

export const PT_BR_VALUE_LABELS: DevtoolsValueLabels = {
  empty: 'vazio',
  yes: 'verdadeiro',
  no: 'falso',
  listOne: 'lista com 1 item',
  listMany: 'lista com {count} itens',
  object: 'objeto',
  decimal: ',',
}

export const EN_VALUE_LABELS: DevtoolsValueLabels = {
  empty: 'empty',
  yes: 'true',
  no: 'false',
  listOne: 'list with 1 item',
  listMany: 'list with {count} items',
  object: 'object',
  decimal: '.',
}

export interface DevtoolsBridgeOptions {
  /** A aba Desempenho ligou a medida. */
  measure?: boolean
  /** O nome do leitor de variáveis, quando a aba Investigar está ligada. */
  scope?: string
  labels?: DevtoolsValueLabels
}

/**
 * Quantos quadros da tela a ponte espera o "Avançar 1 quadro" terminar antes de contar o estado.
 * O Jogo 2D pausa no quadro seguinte; o Avançado com relógio fixo pode levar um quadro a mais
 * (o relógio roda zero passos num quadro curto). Passou disso (o jogo saiu do "jogando" no meio,
 * uma batalha), a ponte conta o estado como está e o meio segundo seguinte mostra a pausa.
 */
const STEP_WAIT_FRAMES = 30

/**
 * As portas da aba nos motores que não têm uma API de pausa pública, na ordem em que a ponte
 * procura (só um motor de jogo roda por projeto): o 2D Avançado e os três 3D.
 */
const ENGINE_PROBES = [
  'game-2d-advanced:investigar',
  'game-3d:investigar',
  'world-3d:investigar',
  'game-3d-advanced:investigar',
]

/** Cada documento montado ganha um número maior que o anterior (ver `doc` nas mensagens). */
let lastDocument = 0

/** Um nome de leitor novo (`__sz` + 24 hex), no formato que `instrumentCheckScript` aceita. */
export function createInvestigationScope(): string {
  return createCheckScope()
}

/**
 * Os motores 3D com a variante `investigar` (`official-extensions/three3dInvestigation.ts`): o
 * código das abas só entra no motor quando uma delas está ligada, então a escolha mora aqui,
 * neste módulo baixado sob demanda, e não na definição da extensão (que vai no pacote de
 * abertura do modo Blocos). Cada um compõe a variante de sempre do projeto mais `investigar`.
 */
/**
 * O nome da variante (`THREE_INVESTIGATION_VARIANT`, conferido em `devtoolsEngines.test.ts`).
 * Escrito aqui, e não importado: importar o módulo dos motores daria a ele um arquivo próprio no
 * build, e o nome desse arquivo entraria na lista de pré-carga do pacote de abertura do modo
 * Blocos, que está no teto. Só os três motores o importam, e ele fica no pedaço que já dividem.
 */
const INVESTIGATION_VARIANT = 'investigar'

const INVESTIGATED_ENGINES: Record<string, (variant: string) => Promise<string>> = {
  'game-3d': async (variant) =>
    (await import('../official-extensions/game-3d/runtime')).gameThreeDRuntimeForVariant(variant),
  'world-3d': async (variant) =>
    (await import('../official-extensions/world-3d/runtime')).world3DRuntimeForVariant(variant),
  'game-3d-advanced': async (variant) =>
    (await import('../official-extensions/game-3d-advanced/runtime')).gameKit3DRuntimeForVariant(
      variant,
    ),
}

/**
 * Os motores do projeto como a prévia os injeta com uma aba ligada: os mesmos de
 * `loadExtensionBootstrapScripts`, na mesma ordem (o primeiro de cada id), com os 3D na
 * variante `investigar`.
 *
 * ⚠️ Só usa de `#extensions` o que a prévia já usa (`loadExtensionBootstrapScripts`): um nome
 * novo exportado do pedaço principal muda os apelidos curtos que o build dá aos outros, e os
 * pedaços do pacote de abertura do modo Blocos, que importam dele, crescem uns bytes (medido:
 * +23 com `loadExtensionBootstrapScript` e `extensionBootstrapVariant`). A variante de sempre
 * vem direto da definição do motor, que é o que `extensionBootstrapVariant` faz com os 3D.
 */
export async function loadDevtoolsExtensionScripts(
  extensions: readonly ExtensionDefinition[],
  context?: ExtensionBootstrapContext,
): Promise<string[]> {
  const seen = new Set<string>()
  const unique = extensions.filter((extension) => {
    const id = extension.manifest.id
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
  return Promise.all(
    unique.map(async (extension) => {
      const engine = INVESTIGATED_ENGINES[extension.manifest.id]
      const runtime = extension.runtime
      if (!engine || runtime.bootstrapScript !== undefined)
        return (await loadExtensionBootstrapScripts([extension], context))[0] ?? ''
      const base = context && runtime.bootstrapVariant ? runtime.bootstrapVariant(context) : ''
      return engine([base, INVESTIGATION_VARIANT].filter(Boolean).join('+'))
    }),
  )
}

/** O script da criança com o leitor das variáveis (as linhas não mudam de número). */
export function instrumentForInvestigation(source: string, scope: string): string {
  return instrumentCheckScript(source, scope)
}

export function buildDevtoolsBridgeRuntime(
  parentOrigin?: string,
  options: DevtoolsBridgeOptions = { measure: true },
): string {
  const origin = JSON.stringify(parentOrigin ?? '*')
  const doc = ++lastDocument
  const measure = options.measure === true
  const scope = options.scope ? JSON.stringify(options.scope) : 'null'
  const labels = JSON.stringify(options.labels ?? PT_BR_VALUE_LABELS)
  return `(function () {
  var host = window.parent;
  if (!host || host === window) return;
  var origin = ${origin};
  var raf = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame.bind(window) : null;
  var send = host.postMessage.bind(host);
  var inspectors = window.__SZSTUDIO_RUNTIME_INSPECTORS;
  function post(message) {
    message.doc = ${doc};
    try { send(message, origin); } catch (error) {}
  }
  function lifecycle() {
    var observe = inspectors && inspectors['game-2d:observation'];
    if (typeof observe === 'function') {
      try { return observe().lifecycle(); } catch (error) { return null; }
    }
    var probe = advanced();
    if (probe) {
      try { return probe(); } catch (error) { return null; }
    }
    return null;
  }
  function advanced() {
    var names = ${JSON.stringify(ENGINE_PROBES)};
    for (var i = 0; inspectors && i < names.length; i++) {
      var probe = inspectors[names[i]];
      if (typeof probe === 'function') return probe;
    }
    return null;
  }
  if (${measure} && raf) (function () {
    var started = false, start = 0, last = 0, frames = 0, sum = 0, slowest = 0;
    function count(value) {
      return typeof value === 'number' && value >= 0 && value % 1 === 0 ? value : null;
    }
    function frame(now) {
      if (started) {
        var gap = now - last;
        frames++;
        sum += gap;
        if (gap > slowest) slowest = gap;
      } else {
        started = true;
        start = now;
      }
      last = now;
      if (now - start >= ${DEVTOOLS_PERF_SLICE_MS} && frames > 0) {
        var state = lifecycle();
        post({ type: '${DEVTOOLS_PERF_MESSAGE}', ms: now - start, frames: frames,
          frameMsAvg: sum / frames, frameMsMax: slowest, sprites: count(state && state.drawn),
          objects: count(state && state.objects), draws: count(state && state.draws),
          canvas: !!document.querySelector('canvas') });
        start = now; frames = 0; sum = 0; slowest = 0;
      }
      raf(frame);
    }
    raf(frame);
  })();
  var scope = ${scope};
  if (!scope) return;
  var labels = ${labels};
  function number(value) {
    return String(Math.round(value * 100) / 100).split('.').join(labels.decimal);
  }
  function text(value) {
    if (value === null || value === undefined) return labels.empty;
    var kind = typeof value;
    if (kind === 'number') return number(value);
    if (kind === 'boolean') return value ? labels.yes : labels.no;
    if (kind === 'string') return JSON.stringify(value.length > 40 ? value.slice(0, 40) + '…' : value);
    if (kind === 'function' || kind === 'symbol') return null;
    if (Array.isArray(value)) return value.length === 1 ? labels.listOne : labels.listMany.split('{count}').join(String(value.length));
    if (kind === 'object') {
      try {
        // Um objeto 3D guarda a posição em position; o z entra quando existe (o Jogo 3D).
        var at = value.position && typeof value.position.x === 'number' ? value.position : value;
        if (typeof at.x === 'number' && typeof at.y === 'number') return 'x ' + number(at.x) + ' · y ' + number(at.y) + (typeof at.z === 'number' ? ' · z ' + number(at.z) : '');
      } catch (error) {}
      return labels.object;
    }
    return null;
  }
  // Uma lista de fichas vira tabela (o Inventor, prancha F2): até 6 itens e 4 campos simples.
  function rows(value) {
    if (!Array.isArray(value) || value.length === 0) return null;
    var cols = [], items = [], i, c;
    for (i = 0; i < value.length && i < ${DEVTOOLS_MAX_ROWS}; i++) {
      var item = value[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      var keys = Object.keys(item);
      for (c = 0; c < keys.length && cols.length < ${DEVTOOLS_MAX_COLS}; c++) {
        var kind = typeof item[keys[c]];
        if ((kind === 'number' || kind === 'string' || kind === 'boolean') && cols.indexOf(keys[c]) < 0) cols.push(keys[c]);
      }
    }
    if (cols.length === 0) return null;
    for (i = 0; i < value.length && i < ${DEVTOOLS_MAX_ROWS}; i++) {
      var row = [];
      for (c = 0; c < cols.length; c++) {
        var cell = null;
        try { cell = text(value[i][cols[c]]); } catch (error) {}
        row.push(String(cell === null ? '' : cell).slice(0, 24));
      }
      items.push(row);
    }
    return { cols: cols.map(function (col) { return String(col).slice(0, 30); }), items: items };
  }
  function values() {
    var reader = globalThis[scope], out = [];
    if (!reader || typeof reader.names !== 'function') return out;
    var names = reader.names();
    for (var i = 0; i < names.length && out.length < ${DEVTOOLS_MAX_VALUES}; i++) {
      var found = null;
      try { found = reader.get(names[i]); } catch (error) {}
      if (!found) continue;
      var shown = null;
      try { shown = text(found.v); } catch (error) {}
      if (!shown) continue;
      var reading = { name: String(names[i]).slice(0, 60), text: shown.slice(0, 80) };
      var table = null;
      try { table = rows(found.v); } catch (error) {}
      if (table) reading.rows = table;
      out.push(reading);
    }
    return out;
  }
  function control() {
    var probe = advanced();
    if (probe) return {
      can: function (state) { return !!(state && state.canPause); },
      pause: function () { probe().pause(); },
      resume: function () { probe().resume(); },
      step: function () { probe().step(); }
    };
    var api = window.SZGame2D;
    if (!api || typeof api.pauseGame !== 'function' || typeof api.resumeGame !== 'function') return null;
    return {
      can: function () { return true; },
      pause: function () { api.pauseGame(); },
      resume: function () { api.resumeGame(); },
      step: function () { api.resumeGame(); raf(function () { api.pauseGame(); }); }
    };
  }
  var lastPaused = false;
  function report(error) {
    var state = lifecycle(), api = control();
    lastPaused = !!(state && state.paused);
    post({ type: '${DEVTOOLS_STATE_MESSAGE}',
      frame: state && typeof state.frame === 'number' && state.frame >= 0 && state.frame % 1 === 0 ? state.frame : null,
      paused: lastPaused, canPause: !!api && api.can(state), pauseLater: !!api && !api.can(state),
      values: values(), topView: state && typeof state.topView === 'boolean' ? state.topView : null,
      error: error || null });
  }
  function afterStep(left) {
    raf(function () {
      var state = lifecycle();
      if (state && !state.paused && left > 0) afterStep(left - 1);
      else report();
    });
  }
  function userLines(error) {
    var tail = window.__SZ_USER_JS_TAIL, lines = [];
    if (!tail) return lines;
    var stack = String((error && error.stack) || '').split(String.fromCharCode(10));
    for (var i = 0; i < stack.length && lines.length < ${DEVTOOLS_MAX_PATH}; i++) {
      var at = stack[i].indexOf(tail + ':');
      if (at < 0) continue;
      var line = parseInt(stack[i].slice(at + tail.length + 1).split(':')[0], 10);
      if (line > 0) lines.push(line);
    }
    return lines;
  }
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (event.source !== host || !data || data.type !== '${DEVTOOLS_COMMAND_MESSAGE}') return;
    var api = control();
    if (data.cmd === 'top-view' || data.cmd === 'normal-view') {
      var vista = advanced(), porta = null;
      try { porta = vista ? vista() : null; } catch (error) { porta = null; }
      if (porta && typeof porta.setTopView === 'function') porta.setTopView(data.cmd === 'top-view');
      report();
      return;
    }
    if (data.cmd === 'pause' && api) api.pause();
    else if (data.cmd === 'resume' && api) api.resume();
    else if (data.cmd === 'step' && api && raf) {
      api.step();
      afterStep(${STEP_WAIT_FRAMES});
      return;
    }
    report();
  });
  var caught = window.__szReportCaughtError;
  if (typeof caught === 'function')
    window.__szReportCaughtError = function (error) {
      try { report({ lines: userLines(error) }); } catch (ignored) {}
      return caught.apply(this, arguments);
    };
  window.addEventListener('error', function (event) { report({ lines: userLines(event.error) }); });
  setInterval(function () {
    var state = lifecycle();
    if (!state || !state.paused || !lastPaused) report();
  }, 500);
})();`
}

/**
 * Escuta o que a ponte manda, só do iframe da prévia (a referência da janela, que um jogo em
 * sandbox sem `allow-same-origin` não consegue forjar), e guarda nas janelas da instância.
 * Número de documento novo = jogo novo (as janelas recomeçam); número velho = mensagem atrasada
 * do jogo anterior, ignorada. Devolve quem desliga.
 */
export function listenToDevtools(
  source: () => Window | null | undefined,
  instance: object,
): () => void {
  let current = 0
  const fresh = (doc: number) => {
    if (doc < current) return false
    if (doc > current) {
      current = doc
      perfWindowFor(instance).getState().clear()
      investigationWindowFor(instance).getState().clear()
    }
    return true
  }
  const onMessage = (event: MessageEvent) => {
    const frame = source()
    if (!frame || event.source !== frame) return
    const data = event.data
    if (isDevtoolsPerfMessage(data)) {
      if (!fresh(data.doc)) return
      perfWindowFor(instance)
        .getState()
        .push({
          fps: (data.frames * 1000) / data.ms,
          frameMsAvg: data.frameMsAvg,
          frameMsMax: data.frameMsMax,
          sprites: data.sprites,
          objects: data.objects,
          draws: data.draws,
          canvas: data.canvas,
        })
    } else if (isDevtoolsStateMessage(data)) {
      if (!fresh(data.doc)) return
      investigationWindowFor(instance).getState().receive(data)
    }
  }
  window.addEventListener('message', onMessage)
  return () => window.removeEventListener('message', onMessage)
}

/** O mesmo que `listenToDevtools`, com o nome do lote 1 (só a medida). */
export const listenToDevtoolsPerf = listenToDevtools

/** Manda um comando ao jogo da prévia (o iframe recebe com `'*'`: a origem dele é opaca). */
export function commandMessage(cmd: DevtoolsCommand): { type: string; cmd: DevtoolsCommand } {
  return { type: DEVTOOLS_COMMAND_MESSAGE, cmd }
}
