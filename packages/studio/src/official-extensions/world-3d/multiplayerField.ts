/**
 * A MEDIDA do chão, das fogueiras e das pontes para a foto do mundo (lote D do passo 3, MP-38).
 *
 * A foto do motor (`exportCollisionMap`, `runtimeHost.ts`) traz o terreno numa grade fixa de
 * 65 × 65, mas o motor anda sobre a grade VISUAL (`seg × seg` células, `seg` de 64 a 320, conforme o
 * tamanho do mundo e os morros), que a foto não traz. Mudar a foto mudaria os bytes do jogo
 * individual; por isso a medida fica no script confiável da foto (`multiplayer/world3dCapture.ts`),
 * que roda depois do motor e antes do código da criança, e lê só o que o motor já oferece:
 *
 * - CHÃO: `groundHeight(x, z)` (o bloco de altura, a mesma grade em que o motor anda) e
 *   `worldSize()`. A grade é achada pela menor `seg` que reproduz o chão: os vértices são lidos e,
 *   em cada célula, um ponto de cada triângulo tem de bater (a menos de 1 µm) com a conta do
 *   `sampledTerrainHeight` (a diagonal de (x0, z1) a (x1, z0)). Um múltiplo da grade verdadeira
 *   também bataria; a menor é a verdadeira (ou uma mais grossa onde o chão é plano, igualmente
 *   exata). Sem nenhuma `seg` até 512 que bata (um cenário do Molda), não há `field`.
 * - FOGUEIRAS: o resgate da água volta à última fogueira tocada. O script embrulha `campfire` antes
 *   do código da criança e anota as seis primeiras (o teto do motor), com a mesma leitura de número
 *   do motor (`num`).
 * - PONTES: no jogo individual a pessoa anda por cima da ponte; desde a MP-38 ela é uma malha do
 *   kernel. O script anota as pontes (`bridge`) e, no mesmo instante da chamada, o chão das duas
 *   pontas como o motor o lê ali (`groundHeight`, o `heightAt` do `buildBridge`): num mundo com o
 *   cenário do Molda é essa a altura do tabuleiro (a ponte pode ser montada antes de o cenário
 *   chegar).
 * - CENÁRIO DO MOLDA (MP-38, 29/12/2026): o script anota o nome de cada `loadScene` pedido. Com o
 *   cenário aberto não há grade (o chão é o do cenário, que o compilador lê dos arquivos dele): a
 *   foto leva, no lugar dela, o chão do motor no centro do mundo e em cada fogueira (os pontos de
 *   resgate da água do cenário).
 *
 * O texto abaixo é JavaScript sem dependências (vai dentro do script da foto); os testes e a foto
 * sem navegador usam a mesma função por `world3dPhotoMeasure`.
 */
import type { World3dCollisionMapExport } from './runtimeContract'

/** A maior grade procurada: o motor usa no máximo 320 células por lado. */
export const WORLD_3D_FIELD_MAX_SEG = 512
/** Teto de fogueiras do motor (`CAMP_MAX`). */
export const WORLD_3D_CAMPFIRE_MAX = 6
/** Pontes anotadas no máximo. */
export const WORLD_3D_BRIDGE_MAX = 64
/** Cenários pedidos anotados no máximo (a partida aceita um só). */
export const WORLD_3D_SCENE_CALLS_MAX = 4

/** A grade do motor: `(seg + 1)²` alturas em metros (ao milímetro); linha = z, coluna = x. */
export interface World3dFieldExport {
  readonly seg: number
  readonly heights: readonly number[]
}
export interface World3dCampfireExport {
  readonly x: number
  readonly z: number
  /** Só com o cenário do Molda: o chão do motor na fogueira, quando o mundo ficou pronto. */
  readonly ground?: number
}
export interface World3dBridgeExport {
  readonly x1: number
  readonly z1: number
  readonly x2: number
  readonly z2: number
  readonly w: number
  /** O chão do motor nas duas pontas no instante da chamada (o `heightAt` do `buildBridge`). */
  readonly ground1?: number
  readonly ground2?: number
}

/** O que a medida acrescenta à foto do motor. */
export interface World3dPhotoMeasures {
  readonly field?: World3dFieldExport
  readonly campfires?: readonly World3dCampfireExport[]
  readonly bridges?: readonly World3dBridgeExport[]
  /** Os nomes dos cenários do Molda pedidos (`loadScene`), na ordem. */
  readonly scenes?: readonly string[]
  /** Só com o cenário do Molda: o chão do motor no centro do mundo, quando ele ficou pronto. */
  readonly originGround?: number
}

/**
 * `szWorld3dMeasure(api)`: embrulha `campfire` e `bridge` agora (antes do código da criança) e
 * devolve `finish(map)`, que mede o chão e devolve a foto com `field`, `campfires` e `bridges`.
 */
export const WORLD_3D_MEASURE_SOURCE = `function szWorld3dMeasure(api) {
  var own = Object.getOwnPropertyDescriptor;
  function bound(name) {
    var found = api ? own(api, name) : undefined;
    return found && typeof found.value === 'function' ? found.value.bind(api) : null;
  }
  var groundHeight = bound('groundHeight');
  var worldSize = bound('worldSize');
  var campfires = [];
  var bridges = [];
  var scenes = [];
  var open = true;
  function num(v, fallback) {
    if (v == null || v === '') return fallback;
    var n = Number(v);
    return (typeof n === 'number' && isFinite(n)) ? n : fallback;
  }
  function wrap(name, record) {
    var found = api ? own(api, name) : undefined;
    if (!found || typeof found.value !== 'function' || !found.writable) return;
    var original = found.value;
    api[name] = function () {
      if (open) { try { record.apply(null, arguments); } catch (error) {} }
      return original.apply(this, arguments);
    };
  }
  wrap('campfire', function (x, z) {
    if (campfires.length < ${WORLD_3D_CAMPFIRE_MAX}) campfires.push({ x: num(x, 0), z: num(z, 0) });
  });
  function ground(x, z) {
    if (!groundHeight) return null;
    var h = groundHeight(x, z);
    return typeof h === 'number' && isFinite(h) ? h : null;
  }
  wrap('bridge', function (x1, z1, x2, z2, w) {
    if (bridges.length >= ${WORLD_3D_BRIDGE_MAX}) return;
    var b = { x1: num(x1, 0), z1: num(z1, 0), x2: num(x2, 20), z2: num(z2, 20), w: num(w, 4) };
    // O chão das pontas AGORA, antes do motor montar a ponte: o que o buildBridge lê.
    var g1 = ground(b.x1, b.z1);
    var g2 = ground(b.x2, b.z2);
    if (g1 !== null) b.ground1 = g1;
    if (g2 !== null) b.ground2 = g2;
    bridges.push(b);
  });
  wrap('loadScene', function (id) {
    if (scenes.length < ${WORLD_3D_SCENE_CALLS_MAX}) scenes.push(typeof id === 'string' ? id : '');
  });
  function measure(world) {
    var half = world / 2;
    function at(seg, index) { return -half + (world * index) / seg; }
    function fits(seg, row, col, u, v, a, b, c, d) {
      var expected = u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
      var seen = groundHeight(-half + (world * (col + u)) / seg, -half + (world * (row + v)) / seg);
      return typeof seen === 'number' && isFinite(seen) && Math.abs(seen - expected) <= 0.000001;
    }
    function cell(seg, row, col, a, b, c, d) {
      return fits(seg, row, col, 0.25, 0.3, a, b, c, d) && fits(seg, row, col, 0.7, 0.65, a, b, c, d);
    }
    function line(seg, row) {
      for (var col = 0; col < seg; col++) {
        var a = groundHeight(at(seg, col), at(seg, row));
        var b = groundHeight(at(seg, col), at(seg, row + 1));
        var c = groundHeight(at(seg, col + 1), at(seg, row + 1));
        var d = groundHeight(at(seg, col + 1), at(seg, row));
        if (!cell(seg, row, col, a, b, c, d)) return false;
      }
      return true;
    }
    for (var seg = 1; seg <= ${WORLD_3D_FIELD_MAX_SEG}; seg++) {
      if (!line(seg, Math.floor(seg / 3)) || !line(seg, Math.floor((2 * seg) / 3))) continue;
      var n = seg + 1;
      var values = new Array(n * n);
      for (var row = 0; row < n; row++)
        for (var col = 0; col < n; col++) values[row * n + col] = groundHeight(at(seg, col), at(seg, row));
      var ok = true;
      for (var r = 0; r < seg && ok; r++)
        for (var k = 0; k < seg && ok; k++)
          ok = cell(seg, r, k, values[r * n + k], values[(r + 1) * n + k], values[(r + 1) * n + k + 1], values[r * n + k + 1]);
      if (!ok) continue;
      for (var i = 0; i < values.length; i++) {
        var mm = Math.round(values[i] * 1000);
        values[i] = (mm === 0 ? 0 : mm) / 1000;
      }
      return { seg: seg, heights: values };
    }
    return null;
  }
  return {
    finish: function (map) {
      open = false;
      var out = {};
      for (var key in map) out[key] = map[key];
      var world = worldSize ? worldSize() : NaN;
      var molda = map && map.scene === 'molda';
      // Com o cenário do Molda o chão não é uma grade: o compilador lê o do cenário.
      var field = !molda && groundHeight && typeof world === 'number' && isFinite(world) && world > 0 ? measure(world) : null;
      if (field) out.field = field;
      out.campfires = campfires.map(function (fire) {
        var copy = { x: fire.x, z: fire.z };
        if (molda) { var g = ground(fire.x, fire.z); if (g !== null) copy.ground = g; }
        return copy;
      });
      out.bridges = bridges.slice();
      out.scenes = scenes.slice();
      if (molda) { var o = ground(0, 0); if (o !== null) out.originGround = o; }
      return out;
    }
  };
}`

export interface World3dPhotoMeasure {
  finish(map: World3dCollisionMapExport): World3dCollisionMapExport & World3dPhotoMeasures
}

/** A mesma medida do script da foto, para os testes e a foto sem navegador. */
export function world3dPhotoMeasure(api: object): World3dPhotoMeasure {
  const create = new Function(`return (${WORLD_3D_MEASURE_SOURCE})`)() as (
    api: object,
  ) => World3dPhotoMeasure
  return create(api)
}
