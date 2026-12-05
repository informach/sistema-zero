import { GAME_3D_PRESENTATION_MAX_OBJECTS } from './runtimeContract'

/**
 * Camada de apresentação do Jogo 3D (MP-36): objetos de quem HOSPEDA o jogo, não da criança.
 *
 * O Multiplayer mostra nela o que o kernel decidiu (as réplicas). Esses objetos:
 * - ficam fora do teto de 300 objetos do projeto, da mira e do clique da criança (`_pickSet`), da
 *   física local (`_objects`/`_solids`) e dos grupos; têm teto próprio, por cena, somando todas as
 *   camadas (`MAX_PRESENTATION_OBJECTS`), então os limites de recurso continuam valendo;
 * - usam os mesmos recursos que o resto da cena: a geometria primitiva compartilhada por cena (com
 *   contagem de usos), material próprio por peça, textura e GLB do cache do documento. Remover só
 *   descarta o que era do objeto removido;
 * - aceitam as funções de sempre (mover, girar por quaternion, escala por eixo, pintar, esconder,
 *   textura, câmera que segue), porque pertencem à cena;
 * - morrem com a cena (recomeço, troca de cena, fechamento): a camada de uma cena descartada não
 *   cria nem remove mais nada, e um GLB que chega depois de o objeto sair não é pendurado.
 *
 * O fragmento roda DENTRO da IIFE do runtime principal (mesmo mecanismo do Kit Plataforma e dos
 * modelos), então enxerga `THREE`, `makeMesh`, `primitiveSpec`, `sharedGeometry`,
 * `modelFileObject`, `disposeGroup` e os demais utilitários sem criar outro global.
 *
 * ⚠️ Sem crase e sem cifrão-chave dentro do literal.
 */
export const gameThreeDPresentationRuntimeSource = `
  // ====================================================================
  // CAMADA DE APRESENTAÇÃO — objetos de quem hospeda o jogo (o Multiplayer).
  // ====================================================================
  var MAX_PRESENTATION_OBJECTS = ${GAME_3D_PRESENTATION_MAX_OBJECTS};
  function presentationUsed(world) { return world._presentationUsed || 0; }
  function createPresentationLayer(world, opts) {
    if (!world || world._disposed || !world.scene || worlds.indexOf(world) === -1) {
      warnOnce('presentation-world', 'a camada de apresentação precisa de uma cena viva.');
      return null;
    }
    opts = opts || {};
    // Empty layers still own a scene group; cap them independently of their payload objects.
    if ((world._presentationLayers || 0) >= MAX_PRESENTATION_OBJECTS) {
      warnOnce('presentation-layers', 'a cena chegou ao limite de camadas de apresentação.');
      return null;
    }
    var budget = Math.floor(clamp(opts.budget, 1, MAX_PRESENTATION_OBJECTS, MAX_PRESENTATION_OBJECTS));
    var group = new THREE.Group();
    group.name = 'sz-apresentacao';
    world.scene.add(group);
    world._presentationLayers = (world._presentationLayers || 0) + 1;
    var count = 0;
    var closed = false;
    var layer = {};
    function live() { return !closed && !world._disposed; }
    function take() {
      if (!live()) return false;
      if (count >= budget || presentationUsed(world) >= MAX_PRESENTATION_OBJECTS) {
        warnOnce('presentation-budget', 'a camada de apresentação chegou ao limite de objetos desta cena.');
        return false;
      }
      count++;
      world._presentationUsed = presentationUsed(world) + 1;
      return true;
    }
    function give(n) {
      count -= n;
      world._presentationUsed = Math.max(0, presentationUsed(world) - n);
    }
    function own(obj) {
      obj._szLayer = layer;
      attachWorld(obj, world);
      group.add(obj);
      return obj;
    }
    function owns(obj) { return !!obj && obj._szLayer === layer && !obj._szRemoved; }
    function primitive(kind, o) {
      if (!take()) return null;
      var spec = primitiveSpec(kind, o, true);
      if (!spec) {
        give(1);
        warnOnce('presentation-size', 'as medidas da apresentação precisam ser positivas e válidas.');
        return null;
      }
      return own(makeMesh(world, sharedGeometry(world, spec.key, spec.make), o && o.color, spec.dims));
    }
    // Tira o objeto (e as peças penduradas nele) da cena e devolve as vagas da camada.
    function release(obj) {
      var nodes = objectTree(obj);
      var owned = 0;
      for (var i = 0; i < nodes.length; i++) if (nodes[i]._szLayer === layer && !nodes[i]._szRemoved) owned++;
      keepActiveCamera(world, obj);
      if (obj.parent && obj.parent.remove) obj.parent.remove(obj);
      releaseModelObjects(world, obj);
      markObjectTreeOnce(obj, '_szRemoved');
      disposeGroup(obj, false);
      for (var j = 0; j < nodes.length; j++) nodes[j]._szWorld = null;
      give(owned);
    }
    layer.createModel = function () {
      if (!take()) return null;
      return own(new THREE.Group());
    };
    layer.createBox = function (o) { return primitive('box', o); };
    layer.createSphere = function (o) { return primitive('sphere', o); };
    layer.createCylinder = function (o) { return primitive('cylinder', o); };
    layer.createCapsule = function (o) { return primitive('capsule', o); };
    layer.createModelFile = function (name, size) {
      if (!take()) return null;
      var mesh = modelFileObject(world, name, size, function (geometry, dims) {
        return makeMesh(world, geometry, '#9ca3af', dims);
      });
      if (!mesh) { give(1); return null; }
      return own(mesh);
    };
    // Pendura uma peça num modelo, os dois desta camada.
    layer.add = function (parent, part) {
      // Sem ciclo: o modelo não pode ir parar dentro da própria peça.
      if (!live() || !owns(parent) || !owns(part) || parent === part || objectContains(part, parent)) {
        warnOnce('presentation-add', 'só dá para juntar peças da mesma camada de apresentação.');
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
    layer.count = function () { return count; };
    layer.alive = live;
    layer.budget = budget;
    layer.dispose = function () {
      if (closed) return;
      closed = true;
      world._presentationLayers = Math.max(0, (world._presentationLayers || 0) - 1);
      if (!world._disposed) {
        var children = group.children.slice();
        for (var i = 0; i < children.length; i++) if (owns(children[i])) release(children[i]);
        if (group.parent) group.parent.remove(group);
      } else give(count);
    };
    return Object.freeze(layer);
  }
`
