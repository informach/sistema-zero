export const gameTwoDSpritesRuntime = composeGameTwoDSpritesRuntime(false)

/** Os hooks nativos só entram na variante do executor Multiplayer. */
export function composeGameTwoDSpritesRuntime(nativeHost: boolean): string {
  return (
    `  // ---- Imagens / assets ----
  // Manifesto semeado pelo assetsBridge (window.__SZGAME_ASSETS = { nome: dataUrl }).
  // Resolvemos nomes de asset OU URLs/dataUrls diretas. As imagens carregam de
  // forma ASSÍNCRONA, mas a API é SÍNCRONA e didática: loadImage devolve um handle
  // { img, loaded } na hora; drawSprite desenha quando loaded e preserva o cenário
  // enquanto carrega. Como o gameLoop roda todo frame, a imagem
  // aparece 1–2 frames depois. Sem await/callback.
  var ASSETS = (window.__SZGAME_ASSETS && typeof window.__SZGAME_ASSETS === 'object')
    ? window.__SZGAME_ASSETS
    : {};
  // Metadados de preview por asset (hoje: mapas de tiles do Pinta/fatiador),
  // semeados pelo mesmo assetsBridge em __SZGAME_ASSET_META.
  var ASSET_META = (window.__SZGAME_ASSET_META && typeof window.__SZGAME_ASSET_META === 'object')
    ? window.__SZGAME_ASSET_META
    : {};
  // Sons do projeto (nome -> dataUrl), do MESMO bridge. Fica aqui, com os outros
  // manifestos, porque "sprites" e o primeiro pedaco concatenado do runtime e o
  // dominio de audio vem depois. O mapa nao existe quando o projeto nao tem
  // nenhum arquivo de audio, por isso o teste de objeto.
  var SOUNDS = (window.__SZGAME_SOUNDS && typeof window.__SZGAME_SOUNDS === 'object')
    ? window.__SZGAME_SOUNDS
    : {};
  var imageCache = Object.create(null);
  var _pendingImageRedraws = new Set();

  // Aviso DEDUPADO por chave: um nome errado (de figura/imagem/som/mapa) chamado
  // DENTRO do "a cada quadro" afogaria o console 60×/s. warnOnce fala UMA vez por
  // chave e o jogo segue rodando — a criança vê a dica sem o console travar.
  var _warnedOnce = Object.create(null);
  function warnOnce(key, msg) {
    if (_warnedOnce[key]) return;
    _warnedOnce[key] = true;
    try { console.warn('SZGame2D: ' + msg); } catch (e) {}
  }

  /**
   * Escala física do ctx do palco: com fitScreen o backing store cresce além do
   * tamanho lógico (devicePixelRatio), então o upscale REAL é maior do que w/h
   * sugerem. Fora do palco (canvas do aluno) a escala é 1.
   */
  function _deviceScale(ctx) {
    if (ctx && ctx === _stageCtx && _logicalW && _stageCanvas && _stageCanvas.width) {
      return _stageCanvas.width / _logicalW;
    }
    return 1;
  }

  /**
   * Amplia pixel art com nearest e reduz imagens com suavização. Quem chama passa
   * srcW=0 para SVG: o vetor continua suave em qualquer tamanho.
   * Sempre restaura o smoothing: setupStage/_resizeBacking reatribuem c.width
   * (que reseta o estado do ctx), então o ajuste é POR DESENHO, nunca global.
   * Devolve false se o desenho lançou (o chamador cai no placeholder).
   */
  // ⭐ O estado do smoothing é LEMBRADO, e só escrito quando muda de verdade.
  //
  // Antes, cada desenho fazia 1 leitura + 2 escritas no contexto. Num mapa de
  // tiles isso é por CÉLULA: 375 células = 1.125 travessias de contexto para 375
  // desenhos úteis, quatro de sobrecarga para cada um. Com a memória, um mapa
  // homogêneo paga uma escrita no quadro inteiro.
  //
  // ⚠️ Reatribuir a largura do canvas RESETA o estado do contexto, e é por isso que o
  // ajuste sempre foi por desenho. O _stageSurfaceStamp é incrementado nos três
  // pontos que reatribuem (criar o palco, setupStage e _resizeBacking), e
  // invalida a memória. O _stageViewportRevision NÃO serviria: ele sai cedo
  // quando o tamanho lógico não muda, e o backing é reatribuído mesmo assim
  // quando só o DPR muda.
  var _stageSurfaceStamp = 0;
  var _smoothCtx = null, _smoothOn = true, _smoothStamp = -1;
  function _applySmoothing(ctx, on) {
    if (ctx === _smoothCtx && _smoothOn === on && _smoothStamp === _stageSurfaceStamp) return;
    try { ctx.imageSmoothingEnabled = on; } catch (e) {}
    _smoothCtx = ctx;
    _smoothOn = on;
    _smoothStamp = _stageSurfaceStamp;
  }
  /** Lê o estado REAL e sincroniza a memória: Canvas livre pode mudá-lo por fora. */
  function _readSmoothing(ctx) {
    var on = true;
    try { on = ctx.imageSmoothingEnabled !== false; } catch (e) {}
    _smoothCtx = ctx;
    _smoothOn = on;
    _smoothStamp = _stageSurfaceStamp;
    return on;
  }
  /**
   * O lote lê e guarda o estado anterior UMA vez. Restaurar o valor real importa:
   * os blocos de Canvas do núcleo desenham no MESMO contexto e podem ter escolhido
   * pixel art antes de chamar o Jogo 2D.
   *
   * Um LOTE (um mapa de tiles inteiro) fixa este valor no que as células querem:
   * aí as escritas de dentro do laço viram no-op e o mapa paga uma escrita só,
   * em vez de duas por célula.
   */
  var _smoothBatchCtx = null, _smoothBatchOn = true, _smoothBatchRestore = true;
  function _isVectorImage(image) {
    var source = image && (image.url || image.src || (image.img && image.img.src));
    if (typeof source !== 'string') return false;
    var lower = source.toLowerCase();
    return lower.slice(0, 18) === 'data:image/svg+xml' || lower.split(/[?#]/)[0].endsWith('.svg');
  }
  function _crispBatch(ctx, srcW, dw) {
    _smoothBatchRestore = _readSmoothing(ctx);
    _smoothBatchOn = !(_isFiniteNumber(srcW) && srcW > 0 && dw * _deviceScale(ctx) >= srcW);
    _smoothBatchCtx = ctx;
    _applySmoothing(ctx, _smoothBatchOn);
  }
  function _crispBatchEnd(ctx) {
    var restore = ctx === _smoothBatchCtx ? _smoothBatchRestore : _readSmoothing(ctx);
    _smoothBatchCtx = null;
    _smoothBatchOn = true;
    _smoothBatchRestore = true;
    _applySmoothing(ctx, restore);
  }
  function _crispDraw(ctx, srcW, dw, draw) {
    var ok = true;
    var ampliando = _isFiniteNumber(srcW) && srcW > 0 && dw * _deviceScale(ctx) >= srcW;
    var restore = ctx === _smoothBatchCtx ? _smoothBatchOn : _readSmoothing(ctx);
    _applySmoothing(ctx, !ampliando);
    try { draw(); } catch (e) { ok = false; }
    _applySmoothing(ctx, restore);
    return ok;
  }

  /**
   * Carrega uma imagem por NOME do asset (do manifesto) ou por URL/dataUrl direta.
   * O cache usa o nome ou a URL de entrada. Duas folhas com os mesmos pixels podem ter
   * carinhas diferentes. Defensivo: nunca lança
   * e nunca bloqueia — "loaded" vira true no onload.
   */
  function loadImage(source) {
    if (!source || typeof source !== 'string') return null;
    var known = Object.prototype.hasOwnProperty.call(ASSETS, source);
    var url = known ? ASSETS[source] : source;
    // Nome que não é asset do projeto NEM parece um endereço (sem "/" nem ":") =
    // provável erro de digitação. Avisa uma vez; segue tentando como URL.
    if (!known && source.indexOf('/') === -1 && source.indexOf(':') === -1) {
      warnOnce('img:' + source, 'a imagem "' + source + '" não está no projeto. Confira o nome em "Imagens" (maiúsculas e espaços contam).');
    }
    if (imageCache[source]) return imageCache[source];
    /** @type {{ img: HTMLImageElement | null, loaded: boolean, failed: boolean, url: string, assetName: string }} */
    var handle = { img: null, loaded: false, failed: false, url: url, assetName: known ? source : '' };
    try {
      var im = new Image();
      handle.img = im;
      im.onload = function () { handle.loaded = true; handle.failed = false; };
      im.onerror = function () { handle.loaded = false; handle.failed = true; warnOnce('imgerr:' + url, 'não consegui carregar a imagem "' + source + '".'); };
      im.src = url;
    } catch (e) {}
    imageCache[source] = handle;
    return handle;
  }

  /**
   * Prepara uma spritesheet: uma imagem com vários quadros em grade. fw/fh são o
   * tamanho de CADA quadro em pixels. drawFrame/animação indexam os quadros.
   */
  function loadSpriteSheet(name, frameWidth, frameHeight) {
    return {
      image: loadImage(name),
      frameW: _positiveFiniteNumber(frameWidth, 32),
      frameH: _positiveFiniteNumber(frameHeight, 32),
      // O NOME viaja junto para a animacao poder herdar a caixa do desenho.
      assetName: (typeof name === 'string') ? name : ''
    };
  }

  // ---- Caixa de colisao MEDIDA no desenho (v0.78.0) ----
  // O problema: uma nave de 128x32 desenhada num quadro 128x128 leva 96px de vazio
  // para o jogo, e o vazio encostava sem encostar. O Pinta mede onde de fato tem
  // pixel e manda a caixa em FRACAO do quadro; aqui ela so e aplicada.
  /** A caixa do desenho, se o Pinta mandou uma que caiba no quadro. */
  var _managedArtHitboxes = new WeakSet();
  var _markArtHitbox = _managedArtHitboxes.add.bind(_managedArtHitboxes);
  function _artHitboxOf(name) {
    if (!name || typeof name !== 'string') return null;
    var entry = ASSET_META[name];
    var box = entry && entry.hitbox;
    if (!box || typeof box !== 'object') return null;
    var x = _finiteNumber(box.x, -1), y = _finiteNumber(box.y, -1);
    var w = _finiteNumber(box.w, 0), h = _finiteNumber(box.h, 0);
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1 || y + h > 1) return null;
    var measured = { x: x, y: y, w: w, h: h };
    _markArtHitbox(measured);
    return measured;
  }
  /** Liga (ou desliga) a caixa do desenho no sprite. */
  function _applyArtHitbox(sprite, name) {
    if (!sprite || _isDestroyedSprite(sprite)) return;
    sprite._hitboxArt = _artHitboxOf(name);
  }
  /**
   * O desenho esta ESPELHADO? DONO UNICO da regra: o desenho (_drawSpriteRaw) e a
   * caixa de colisao (_artBoxOf) leem daqui.
   *
   * ⚠️ Nao e "facing === -1". Os inimigos que miram o heroi escrevem o facing
   * SOZINHO (enemies.ts), e quem ja andou para a direita carrega direction
   * "right": nesse caso o desenho NAO vira. Duplicar a regra deixava a caixa
   * espelhada por cima de um desenho parado.
   */
  function _spriteFlipped(s) {
    if (!s) return false;
    var direction = s.direction;
    return direction === 'left' || (!direction && s.facing === -1);
  }

  /**
   * Cria um sprite. Um sprite é só um objeto { x, y, w, h, color, vx, vy } — e,
   * opcionalmente, uma imagem (opts.image, nome do asset) e/ou uma animação.
   */
  // Private identity, not a mutable property on a student object. Capture add before source runs.
  var _managedSprites = new WeakSet();
` +
    (nativeHost
      ? '  var _addManagedSprite = _managedSprites.add.bind(_managedSprites);\n  function _markManagedSprite(sprite) {\n    _addManagedSprite(sprite);\n    if (_multiplayerSpriteCreated) _multiplayerSpriteCreated(sprite);\n  }\n'
      : '  var _markManagedSprite = _managedSprites.add.bind(_managedSprites);\n') +
    `  function createSprite(options) {
    options = options || {};
    var sprite = {
      x: _finiteNumber(options.x, 0),
      y: _finiteNumber(options.y, 0),
      w: (_isFiniteNumber(options.w) && options.w > 0) ? options.w : 32,
      h: (_isFiniteNumber(options.h) && options.h > 0) ? options.h : 32,
      color: options.color || '#22d3ee',
      vx: _finiteNumber(options.vx, 0),
      vy: _finiteNumber(options.vy, 0),
      image: options.image ? loadImage(options.image) : null,
      // O NOME da imagem atual (curto): é o que um objetivo confere ("a imagem do farol mudou").
      imageName: options.image || null,
      anim: null,
      _hitboxArt: options.image ? _artHitboxOf(options.image) : null
    };
    _markManagedSprite(sprite);
    return sprite;
  }

  /** Invalida qualquer redraw automático ligado ao modo visual atual. */
  function _cancelSpriteImageRedraw(sprite) {
    if (!sprite) return;
    var cancel = sprite._cancelImageRedraw;
    sprite._cancelImageRedraw = null;
    sprite._hookedHandle = null;
    if (typeof cancel === 'function') cancel();
  }

  /** Libera trabalho assíncrono de um sprite que deixou seu dono atual. */
  function _disposeSprite(sprite) {
    _cancelSpriteImageRedraw(sprite);
  }

  var _destroyedSprites = new WeakSet();
  /** @param {import('./runtimeContract').GameTwoDSprite} sprite */
  function _isDestroyedSprite(sprite) { return _destroyedSprites.has(sprite); }
  /** Destruição explícita é permanente; sair de um grupo apenas remove um vínculo.
   * @param {import('./runtimeContract').GameTwoDSprite} sprite */
  function destroySprite(sprite) {
    if (!sprite || typeof sprite !== 'object' || _isDestroyedSprite(sprite)) return;
` +
    (nativeHost
      ? '    if (_multiplayerSpriteDestroyed) _multiplayerSpriteDestroyed(sprite);\n'
      : '') +
    `    _spriteScene.release(sprite);
    _destroyedSprites.add(sprite);
    var owners = _spriteGroupOwners.get(sprite);
    if (owners) Array.from(owners).forEach(function (group) {
      for (var i = group.items.length - 1; i >= 0; i--) {
        if (group.items[i] === sprite) _removeGroupItemAt(group, i);
      }
    });
    _spriteGroupOwners.delete(sprite);
    _removeSpriteClickHandlers(sprite);
    _disposeSprite(sprite);
    delete sprite._cooldowns;
    sprite._paintEpoch = -1;
    sprite._paintOrder = 0;
    sprite.anim = null;
    sprite._animState = null;
    sprite.image = null;
    delete sprite.skin;
    delete sprite.textAppearance;
    sprite.vx = 0;
    sprite.vy = 0;
  }

  /** Troca a imagem fixa do sprite (e cancela a animação atual). */
  function setImage(sprite, name) {
    if (!sprite || _isDestroyedSprite(sprite)) return;
    _cancelSpriteImageRedraw(sprite);
    sprite.skin = null;
    sprite.image = name ? loadImage(name) : null;
    sprite.imageName = name || null;
    sprite.anim = null;
    sprite._animState = null;
    _applyArtHitbox(sprite, name);
  }

  // ---- Figuras: sprite desenhado por codigo (v0.23.0) ----
  // Uma FIGURA e uma funcao de desenho nomeada. O sprite guarda skin custom
  // apontando a figura; ao desenhar, o runtime translada o ctx para o canto do
  // sprite e chama a figura em coords LOCAIS (0,0 = canto). Ganha giro/flip/
  // piscar/transparencia do wrapper (drawSprite) de graca.
  var _shapes = Object.create(null);
  var _shapeW = 0, _shapeH = 0;

  /** Guarda a figura (funcao de desenho) sob um nome. */
  function defineShape(name, draw) {
    if (name && typeof name === 'string' && typeof draw === 'function') _shapes[name] = draw;
  }

  /** Faz o sprite usar uma figura (cancela imagem/animacao — uma coisa por vez). */
  function setShape(sprite, name) {
    if (!sprite || _isDestroyedSprite(sprite)) return;
    _cancelSpriteImageRedraw(sprite);
    sprite.skin = { kind: 'custom', shape: name };
    sprite.image = null;
    sprite.imageName = null;
    sprite.anim = null;
    sprite._animState = null;
    // Figura desenhada por codigo nao tem arte medida: volta ao quadro inteiro.
    sprite._hitboxArt = null;
  }

  /** Cria um sprite ja com uma figura (mesmo modelo fisico do createSprite). */
  function createShapeSprite(name, options) {
    var s = createSprite(options);
    setShape(s, name);
    return s;
  }

  /** A largura / altura do sprite que esta sendo desenhado (para centralizar/escalar). */
  function shapeW() { return _shapeW; }
  function shapeH() { return _shapeH; }

  /**
   * Desenha a figura do sprite: translada para o canto do sprite (coords locais)
   * e roda a funcao da crianca. Sem figura registrada -> retangulo da cor (fallback).
   *
   * ⚠️ O save/restore daqui parece caro (no Reino Zero sao ~245 peças por quadro,
   * 735 travessias de contexto) e JA FOI medido para virar translate/untranslate.
   * NAO faça: a figura é escrita pela CRIANÇA (o "Desenhar a figura assim"), e os
   * blocos de Canvas do núcleo funcionam dentro dela — ou seja, ela pode chamar
   * rotate/scale. Desfazer só a translação vazaria a rotação para o resto do
   * quadro. Quem quiser este ganho precisa antes de uma figura que o RUNTIME
   * autore (uma peça de tile que não passe por callback da criança).
   */
  function drawCustomShape(ctx, sprite) {
    var name = sprite.skin ? sprite.skin.shape : null;
    var fn = name ? _shapes[name] : null;
    if (typeof fn !== 'function') {
      if (name) warnOnce('shape:' + name, 'a figura "' + name + '" não existe. Crie-a com “Desenhar a figura … assim” (o nome tem que ser igualzinho: maiúsculas e espaços contam).');
      ctx.fillStyle = sprite.color;
      ctx.fillRect(sprite.x, sprite.y, sprite.w, sprite.h);
      return;
    }
    var previousShapeW = _shapeW;
    var previousShapeH = _shapeH;
    ctx.save();
    try {
      _shapeW = sprite.w;
      _shapeH = sprite.h;
      ctx.translate(sprite.x, sprite.y);
      _invokeProjectCallback(fn, undefined, [ctx]);
    } finally {
      _shapeW = previousShapeW;
      _shapeH = previousShapeH;
      ctx.restore();
    }
  }

  // Blocos SIMPLES de desenho (coords locais dentro da figura; recebem o ctx da
  // figura). Cada um e autossuficiente (begin/fill) para nao depender de estado.
  function paintRect(ctx, x, y, width, height, color) {
    ctx.fillStyle = color || '#000000';
    ctx.fillRect(_finiteNumber(x, 0), _finiteNumber(y, 0), _finiteNumber(width, 0), _finiteNumber(height, 0));
  }
  function paintCircle(ctx, x, y, radius, color) {
    ctx.fillStyle = color || '#000000';
    ctx.beginPath();
    ctx.arc(_finiteNumber(x, 0), _finiteNumber(y, 0), Math.max(0, _finiteNumber(radius, 0)), 0, Math.PI * 2);
    ctx.fill();
  }
  function paintEllipse(ctx, x, y, width, height, color) {
    var px = _finiteNumber(x, 0), py = _finiteNumber(y, 0);
    var rw = Math.max(0, _finiteNumber(width, 0) / 2), rh = Math.max(0, _finiteNumber(height, 0) / 2);
    ctx.fillStyle = color || '#000000';
    ctx.beginPath();
    ctx.ellipse(px + rw, py + rh, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function paintTriangle(ctx, x1, y1, x2, y2, x3, y3, color) {
    ctx.fillStyle = color || '#000000';
    ctx.beginPath();
    ctx.moveTo(_finiteNumber(x1, 0), _finiteNumber(y1, 0));
    ctx.lineTo(_finiteNumber(x2, 0), _finiteNumber(y2, 0));
    ctx.lineTo(_finiteNumber(x3, 0), _finiteNumber(y3, 0));
    ctx.closePath();
    ctx.fill();
  }
  function paintLine(ctx, x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color || '#000000';
    ctx.lineWidth = _positiveFiniteNumber(width, 2);
    ctx.beginPath();
    ctx.moveTo(_finiteNumber(x1, 0), _finiteNumber(y1, 0));
    ctx.lineTo(_finiteNumber(x2, 0), _finiteNumber(y2, 0));
    ctx.stroke();
  }
  /**
   * Receita compacta de figura: cada item é [tipo, coordenadas..., cor]. Ela
   * representa exatamente os mesmos retângulos/círculos dos blocos individuais,
   * mas sem criar quatro ou cinco sombras numéricas para cada traço fixo.
   */
  function paintShapeRecipe(ctx, recipeSource) {
    if (!ctx) return;
    var recipe;
    try { recipe = JSON.parse(String(recipeSource || '[]')); }
    catch (error) {
      warnOnce('receita-vetorial-invalida', 'a receita da Figura precisa ser um JSON válido.');
      return;
    }
    if (!Array.isArray(recipe) || recipe.length > 2000) {
      warnOnce('receita-vetorial-grande', 'a receita da Figura precisa ser uma lista com até 2000 traços.');
      return;
    }
    for (var i = 0; i < recipe.length; i++) {
      var command = recipe[i];
      if (!Array.isArray(command)) continue;
      if (command[0] === 'r' && command.length === 6) {
        paintRect(ctx, command[1], command[2], command[3], command[4], command[5]);
      } else if (command[0] === 'c' && command.length === 5) {
        paintCircle(ctx, command[1], command[2], command[3], command[4]);
      }
    }
  }

  /**
   * Anexa uma animação de spritesheet ao sprite: percorre os quadros [from..to] a
   * "fps" quadros por segundo. drawSprite avança o quadro pelo tempo e desenha.
   */
  function setAnimation(sprite, sheet, from, to, fps) {
    _startAnimation(sprite, sheet, from, to, fps, false);
  }
  /**
   * Anima UMA vez e CONGELA no ultimo quadro (estrela cadente, golpe, bau que
   * abre). Depois de terminar, "animacaoAcabou" responde sim.
   */
  function playAnimationOnce(sprite, sheet, from, to, fps) {
    _startAnimation(sprite, sheet, from, to, fps, true);
  }
  function _startAnimation(sprite, sheet, from, to, fps, once) {
    if (!sprite || _isDestroyedSprite(sprite) || !sheet) return;
    _applyArtHitbox(sprite, sheet.assetName);
    var f = Math.max(0, Math.floor(_finiteNumber(from, 0)));
    var t = Math.max(0, Math.floor(_finiteNumber(to, f)));
    var r = _positiveFiniteNumber(fps, 8);
    // ⚠️ GUARDA DE IDEMPOTENCIA. O bloco e um comando e vai acabar dentro do "a
    // cada quadro"; sem isto, "start" seria reescrito todo frame e a animacao
    // ficaria presa no 1o quadro para sempre. E o gotcha ja documentado do
    // v0.53.0 — o Jogo 2D Avancado ja guardava assim, e chamava isso de "padrao
    // g2d" num comentario, embora o g2d nao tivesse.
    //
    // Para a de UMA VEZ, cada handler de quadro guarda quando pediu a animacao.
    // Pedido no quadro imediatamente anterior e uma chamada CONTINUA: depois do
    // fim ela permanece congelada para "animar → acabou?" observar SIM. Evento
    // ou handler que ficou um quadro sem pedir e uma nova ACAO e pode reiniciar.
    var a = sprite.anim;
    if (a && a.sheet === sheet && a.from === f && a.to === t && a.fps === r && !!a.once === !!once) {
      if (!once) return;
      var ended = animationEnded(sprite);
      var loopId = _runningLoopId;
      if (!ended) {
        if (loopId) {
          if (!a.loopRequests) a.loopRequests = Object.create(null);
          a.loopRequests[loopId] = _frameStamp;
        }
        return;
      }
      if (loopId && a.loopRequests && a.loopRequests[loopId] === _frameStamp - 1) {
        a.loopRequests[loopId] = _frameStamp;
        return;
      }
    }
    _cancelSpriteImageRedraw(sprite);
    sprite.skin = null;
    sprite.image = null;
    sprite.imageName = null;
    var loopRequests = Object.create(null);
    if (_runningLoopId) loopRequests[_runningLoopId] = _frameStamp;
    sprite.anim = {
      sheet: sheet,
      from: f,
      to: t,
      fps: r,
      once: !!once,
      start: now(),
      loopRequests: loopRequests
    };
  }
  /**
   * A animacao de UMA VEZ ja tocou tudo? (a que repete nunca acaba, entao
   * responde nao.) Calculo PURO a partir do relogio da partida — sem estado
   * novo, sem contador.
   *
   * ⚠️ A UNICA excecao e o carimbo: quando o "Animar sozinho" retoma o sprite
   * no MESMO quadro em que a de uma vez acabou, ele TROCA a animacao e o
   * calculo puro passaria a responder NAO. Sem o carimbo, a resposta dependeria
   * da ORDEM em que a crianca empilhou os blocos.
   */
  function animationEnded(sprite) {
    var a = sprite && sprite.anim;
    if (!a || !a.once) return !!sprite && sprite._onceEndedStamp === _frameStamp;
    var frames = (a.to - a.from) + 1;
    if (frames < 1) frames = 1;
    return ((now() - a.start) / 1000) * a.fps >= frames;
  }

  // ---- Animação por ESTADO (troca sozinha conforme o sprite se move) ----
  // "Tomar dano" dura este tanto de quadros depois de perder vida (funciona
  // mesmo sem o piscar visual; o piscar também conta como dano).
  var HURT_FRAMES = 30;
  // Estado sem animação registrada cai para o parente mais próximo, numa ordem
  // FIXA e previsível (caindo parece pular; pular parece andar; etc.).
  var ANIM_FALLBACK = {
    caindo: ['pulando', 'andando', 'parado'],
    pulando: ['andando', 'parado'],
    vertical: ['andando', 'parado'],
    dano: ['andando', 'parado'],
    andando: ['parado'],
    parado: []
  };

  /**
   * Guarda no sprite a animação de UM estado (parado/andando/vertical/pulando/
   * caindo/dano). Quem troca sozinho é o autoAnimate, no "a cada quadro".
   */
  function setStateAnimation(sprite, state, sheet, from, to, fps) {
    if (!sprite || _isDestroyedSprite(sprite) || !sheet || !state) return;
    if (!sprite.animStates) sprite.animStates = {};
    var f = _finiteNumber(from, 0);
    var t = _finiteNumber(to, f);
    sprite.animStates[state] = {
      sheet: sheet,
      from: Math.max(0, Math.floor(f)),
      to: Math.max(0, Math.floor(t)),
      fps: _positiveFiniteNumber(fps, 8)
    };
  }

  // Decide o estado do sprite AGORA, por prioridade: dano > no ar (pulando/
  // caindo, só quando alguém marcou onGround === false) > andando > vertical >
  // parado. Jogo top-down (sem gravidade) nunca marca onGround, então nunca
  // entra em pulando/caindo.
  function _resolveAnimState(s) {
    if ((s.hurtFrames || 0) > 0 || (s.blinkFrames || 0) > 0) return 'dano';
    if (s.onGround === false) {
      return _isJumpingForGravity(s.vy, world.gravity) ? 'pulando' : 'caindo';
    }
    if (Math.abs(s.vx || 0) > 0.01 || s._sceneForward) return 'andando';
    if (Math.abs(s.vy || 0) > 0.01) return 'vertical';
    return 'parado';
  }

  /**
   * Troca a animação do sprite sozinho conforme o estado E vira o sprite para
   * onde ele anda (flip automático). Use DENTRO do "a cada quadro do jogo".
   * Só re-dispara setAnimation quando o estado RESOLVIDO muda — chamar
   * setAnimation todo quadro reiniciaria o tempo e congelaria no 1º quadro.
   */
  function autoAnimate(sprite) {
    if (!sprite || _isDestroyedSprite(sprite)) return;
    if ((sprite.hurtFrames || 0) > 0 && (_loopOrder.length === 0 || sprite._hurtStamp !== _frameStamp)) {
      sprite.hurtFrames--;
      sprite._hurtStamp = _frameStamp;
    }
    // Flip automático: andando p/ a esquerda vira o desenho; parado mantém o
    // último lado (o "Virar o sprite" manual vale enquanto está parado).
    var vx = sprite.vx || 0;
    if (vx > 0.01) { sprite.facing = 1; sprite.direction = 'right'; }
    else if (vx < -0.01) { sprite.facing = -1; sprite.direction = 'left'; }
    var states = sprite.animStates;
    if (!states) return;
    // ⚠️ Uma animacao de UMA VEZ em andamento tem prioridade: sem isto o
    // "Animar sozinho" a trocaria no quadro seguinte (basta o sprite comecar a
    // andar) e o golpe/estrela cadente nunca chegaria ao fim.
    var cedeuAgora = false;
    if (sprite.anim && sprite.anim.once) {
      if (!animationEnded(sprite)) return;
      // ⚠️ Acabou: ZERA o estado para o automatico reaplicar. Sem esta linha o
      // "_animState" velho bateria com o "key" logo abaixo, o return cortaria a
      // troca e o sprite ficaria congelado no ultimo quadro PARA SEMPRE.
      cedeuAgora = true;
      sprite._animState = null;
    }
    var want = _resolveAnimState(sprite);
    var key = states[want] ? want : null;
    if (!key) {
      var chain = ANIM_FALLBACK[want] || [];
      for (var i = 0; i < chain.length; i++) {
        if (states[chain[i]]) { key = chain[i]; break; }
      }
    }
    if (!key || sprite._animState === key) return;
    sprite._animState = key;
    var cfg = states[key];
    setAnimation(sprite, cfg.sheet, cfg.from, cfg.to, cfg.fps);
    // ⚠️ DEPOIS do setAnimation (que reescreve sprite.anim): carimba o quadro em
    // que a de uma vez acabou, para o "acabou?" responder SIM ate o fim deste
    // quadro mesmo com o "Animar sozinho" empilhado ANTES dele.
    if (cedeuAgora) sprite._onceEndedStamp = _frameStamp;
  }

  /**
   * Desenha UM quadro (índice) de uma spritesheet na posição/tamanho dados.
   * Placeholder cinza se a imagem ainda não carregou.
   * @param {string} [carinha] Expressão da folha do Pinta, quando houver.
   */
  function drawFrame(ctx, sheet, index, x, y, width, height, carinha) {
    if (!ctx) return;
    var dx = _finiteNumber(x, 0), dy = _finiteNumber(y, 0);
    var img = sheet && sheet.image && sheet.image.loaded ? sheet.image.img : null;
    if (!img) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(dx, dy, width || 32, height || 32);
      return;
    }
    var fw = _positiveFiniteNumber(sheet.frameW, 32), fh = _positiveFiniteNumber(sheet.frameH, 32);
    var sheetW = img.naturalWidth || img.width || fw;
    var cols = Math.max(1, Math.floor(sheetW / fw));
    var i = Math.max(0, Math.floor(_finiteNumber(index, 0)));
    var sx = (i % cols) * fw;
    var sy = Math.floor(i / cols) * fh;
    var q = window.SZCarinhas && window.SZCarinhas.quadro(ASSET_META[sheet.assetName], img, carinha, i);
    if (q) { sx = q.sx; sy = q.sy; fw = q.sw; fh = q.sh; }
    var dw = _finiteNumber(width, fw);
    var dh = _finiteNumber(height, fh);
    _crispDraw(ctx, _isVectorImage(sheet.image) ? 0 : fw, dw, function () { ctx.drawImage(img, sx, sy, fw, fh, dx, dy, dw, dh); });
  }

  /**
   * Desenha o sprite no contexto 2d. Prioridade: animação de spritesheet →
   * imagem fixa → retângulo da cor, se a carga falhar ou se não houver imagem.
   * Texto e formas usam seus renderizadores próprios em _drawSpriteRaw.
   */
  // Wrapper público: aplica o "piscar" (invencibilidade) e delega o desenho real.
  function drawSprite(ctx, sprite) { _drawSprite(ctx, sprite); }
  /**
   * O desenho de um sprite. "fora" (só os grupos passam): ele está longe do palco. O estado do
   * quadro (texto, ordem de pintura que o clique usa, piscar) continua igual; só o desenho fica
   * de fora (lote 8 da conclusão do plano do Estúdio, 22/11/2026).
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} sprite o mesmo de sempre do drawSprite (o corpo antigo lê campos internos)
   * @param {boolean} [fora]
   */
  function _drawSprite(ctx, sprite, fora) {
    if (!ctx || !sprite || _isDestroyedSprite(sprite)) return;
` +
    (nativeHost
      ? '    if (_multiplayerSpriteVisible && !_multiplayerSpriteVisible(sprite)) return;\n'
      : '') +
    `    if (_spriteScene && _spriteScene.owns(sprite) && !_spriteScenePainting) return;
    _layoutSpriteText(sprite);
    sprite._paintEpoch = _spritePaintEpoch;
    sprite._paintOrder = ++_spritePaintOrder;
    var op = _finiteNumber(sprite.opacity, 1);
    if (sprite.blinkFrames > 0) {
      // Decai 1× por quadro do jogo (carimbo) — não por desenho. Sem "a cada quadro
      // do jogo" ativo (aluno desenhando no rAF do núcleo), decai a cada desenho.
      if (_loopOrder.length === 0 || sprite._blinkStamp !== _frameStamp) {
        sprite.blinkFrames--;
        sprite._blinkStamp = _frameStamp;
      }
      // Fase "apagada" do piscar: meia transparência por cima da opacidade atual.
      if (Math.floor(sprite.blinkFrames / 6) % 2 === 0) op = op * 0.35;
    }
    if (fora) return;
    if (op >= 1) { _drawSpriteRaw(ctx, sprite); return; }
    var pa = ctx.globalAlpha;
    ctx.globalAlpha = Math.max(0, op);
    try { _drawSpriteRaw(ctx, sprite); }
    finally { ctx.globalAlpha = pa; }
  }
  function _drawSpriteRaw(ctx, sprite) {
    if (!ctx || !sprite || _isDestroyedSprite(sprite)) return;
    var direction = sprite.direction;
    var directionAngle = direction === 'up' ? -Math.PI / 2 : direction === 'down' ? Math.PI / 2 : 0;
    var ang = _finiteNumber(sprite.angle, 0) + directionAngle;
    var flip = _spriteFlipped(sprite);
    if (!ang && !flip) { _drawSpriteBody(ctx, sprite); return; }
    // Gira/espelha o desenho em torno do CENTRO do sprite (o corpo segue em
    // coordenadas absolutas — mesmo truque translate/rotate/translate da referência).
    var cx = sprite.x + (sprite.w || 0) / 2, cy = sprite.y + (sprite.h || 0) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (ang) ctx.rotate(ang);
    if (flip) ctx.scale(-1, 1);
    ctx.translate(-cx, -cy);
    try { _drawSpriteBody(ctx, sprite); }
    finally { ctx.restore(); }
  }
  function _drawSpriteBody(ctx, sprite) {
    if (!ctx || !sprite || _isDestroyedSprite(sprite)) return;
    if (sprite.skin && sprite.skin.kind === 'text') { _drawTextSprite(ctx, sprite); return; }
    // Desenhos prontos (skins): nave, asteroide e tiro têm forma própria.
    if (sprite.skin) {
      if (sprite.skin.kind === 'ship') { drawShip(ctx, sprite); return; }
      if (sprite.skin.kind === 'asteroid') { drawAsteroidSprite(ctx, sprite); return; }
      if (sprite.skin.kind === 'bullet') { drawBullet(ctx, sprite); return; }
      if (sprite.skin.kind === 'dino') { drawDino(ctx, sprite); return; }
      if (sprite.skin.kind === 'obstacle') { drawObstacleSprite(ctx, sprite); return; }
      if (sprite.skin.kind === 'egg') { drawEggSprite(ctx, sprite); return; }
      if (sprite.skin.kind === 'gorilla') { drawGorilla(ctx, sprite); return; }
      if (sprite.skin.kind === 'stickhero') { drawStickHeroSprite(ctx, sprite); return; }
      if (sprite.skin.kind === 'balloon') { drawBalloonSprite(ctx, sprite); return; }
      if (sprite.skin.kind === 'custom') { drawCustomShape(ctx, sprite); return; }
    }
    var a = sprite.anim;
    if (a && a.sheet && a.sheet.image && a.sheet.image.loaded) {
      var frames = (a.to - a.from) + 1;
      if (frames < 1) frames = 1;
      var elapsed = (now() - a.start) / 1000;
      var passo = Math.floor(elapsed * a.fps);
      // UMA VEZ trava no ultimo quadro; a normal da a volta (o "%" era a unica
      // coisa que existia aqui, e era o que tornava TODA animacao um loop).
      var idx = a.from + (a.once ? Math.min(frames - 1, passo) : passo % frames);
      drawFrame(ctx, a.sheet, idx, sprite.x, sprite.y, sprite.w, sprite.h, sprite.carinha);
      return;
    }
    if (sprite.image && sprite.image.loaded && sprite.image.img) {
      var fimg = sprite.image.img;
      var okDraw = _crispDraw(ctx, _isVectorImage(sprite.image) ? 0 : (fimg.naturalWidth || sprite.w), sprite.w, function () {
        if (!window.SZCarinhas || !window.SZCarinhas.desenhar(ctx, ASSET_META[sprite.image.assetName], fimg, sprite.carinha, sprite.x, sprite.y, sprite.w, sprite.h, 0))
          ctx.drawImage(fimg, sprite.x, sprite.y, sprite.w, sprite.h);
      });
      if (okDraw) return;
    }
    // Imagem ainda CARREGANDO: agenda UM redraw para quando ela chegar (ver
    // _scheduleSpriteImageRedraw, logo abaixo).
    var fixed = sprite.image;
    // ⚠️ A guarda fica AQUI, e não só dentro do agendador: o callback é uma closure
    // NOVA a cada chamada, e este caminho roda para todo sprite desenhado, 60× por
    // segundo. Lixo de GC é o custo que este runtime menos pode pagar; no caso
    // comum (sem imagem, ou já carregada) não se aloca nada.
    if (fixed && fixed.img && !fixed.loaded) {
      _scheduleSpriteImageRedraw(ctx, sprite, fixed, function () { return sprite.image === fixed; });
    }
    // Enquanto carrega, não pinta um retângulo por cima do cenário. Se a carga
    // falhar, o retângulo colorido continua sendo um fallback claro e seguro.
    if (fixed && !fixed.loaded && !fixed.failed) return;
    ctx.fillStyle = sprite.color;
    ctx.fillRect(sprite.x, sprite.y, sprite.w, sprite.h);
  }

  /**
   * Agenda UM redraw para quando a imagem chegar. Assim um desenho ÚNICO (fora do
   * "a cada quadro") também mostra a imagem assim que ela termina de carregar —
   * senão o aluno via só o retângulo (placeholder) para sempre. Num loop, isto
   * dispara uma vez e o loop segue desenhando normalmente.
   *
   * ⭐ Vale para os DOIS donos de imagem que um sprite pode ter: a imagem fixa
   * (sprite.image) e o fundo do sprite de TEXTO (textAppearance.imageHandle). Cada
   * um diz, pelo stillCurrent, se ainda é ele que manda quando a carga termina —
   * duplicar este bloco deixaria um dos dois para trás no próximo conserto.
   *
   * ⚠️⚠️ O que marca "já agendei" é o HANDLE, não um booleano do sprite. Com um
   * booleano só, dois donos dividem um estado: trocar de placa enquanto a primeira
   * carregava deixava a SEGUNDA sem agendamento nenhum (o booleano ainda estava
   * ligado pela primeira), e num jogo sem laço ela não aparecia nunca. Derivar a
   * função sem derivar o estado só muda o lugar do defeito.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./runtimeContract').GameTwoDSprite} sprite
   * @param {import('./runtimeContract').GameTwoDImageHandle | null} handle
   * @param {() => boolean} stillCurrent
   */
  function _scheduleSpriteImageRedraw(ctx, sprite, handle, stillCurrent) {
    if (!handle || !handle.img || handle.loaded) return;
    if (sprite._hookedHandle === handle) return;
    // Outro handle estava agendado: solta o dele antes de tomar a vez.
    _cancelSpriteImageRedraw(sprite);
    sprite._hookedHandle = handle;
    var generation = _driverGeneration;
    var redrawFinishedImage = null;
    var detachFinishedImage = function () {
      if (handle.img && typeof handle.img.removeEventListener === 'function' && redrawFinishedImage) {
        handle.img.removeEventListener('load', redrawFinishedImage);
        handle.img.removeEventListener('error', redrawFinishedImage);
      }
      _pendingImageRedraws.delete(detachFinishedImage);
      if (sprite._cancelImageRedraw === detachFinishedImage) sprite._cancelImageRedraw = null;
    };
    redrawFinishedImage = function () {
      detachFinishedImage();
      if (_runGenerationChanged(generation)) return;
      // O sprite pode ter trocado de imagem enquanto esta carga estava pendente.
      if (!stillCurrent()) return;
      try {
        _camWrap(function (redrawCtx, redrawSprite) {
          drawSprite(redrawCtx, redrawSprite);
        })(ctx, sprite);
      } catch (e) {
        warnOnce('imgredraw:' + handle.url, 'não consegui redesenhar a imagem que terminou de carregar.');
      }
    };
    sprite._cancelImageRedraw = detachFinishedImage;
    _pendingImageRedraws.add(detachFinishedImage);
    try {
      handle.img.addEventListener('load', redrawFinishedImage, { once: true });
      handle.img.addEventListener('error', redrawFinishedImage, { once: true });
    } catch (e) {
      detachFinishedImage();
      warnOnce('imghook:' + handle.url, 'não consegui acompanhar o carregamento da imagem.');
    }
  }

  /**
   * Dial da "colisão perdoadora": percentual do tamanho usado nas PERGUNTAS de
   * encostar (menor = mais justo para dano; maior = mais fácil de pegar).
   * A física de empurrar e apoiar (collideGroup/collideSprite/collidePlatform/
   * collidePlatformGroup/collideTileMap) ignora o
   * fator de propósito — hitbox menor afundaria o sprite em chão e paredes.
   */
  function setHitboxScale(sprite, percent) {
    if (!sprite || _isDestroyedSprite(sprite)) return;
    var p = _finiteNumber(percent, 100);
    sprite._hitboxScale = Math.min(3, Math.max(0.1, p / 100));
    // ⚠️ A MARCA, e nao o numero, e o que diz "a crianca escolheu". Com 100% o
    // fator vale 1, igualzinho a quem nunca pos o bloco — sem esta marca, "100%"
    // nao teria como desligar a caixa automatica, e ela e a UNICA saida de quem
    // discorda da medicao do Pinta.
    sprite._hitboxManual = true;
  }
  /**
   * A fracao do desenho virada em retangulo de tela.
   *
   * ⚠️ ESPELHA quando o sprite olha para a esquerda: o desenho inteiro e espelhado
   * na hora de pintar (drawSprite faz scale(-1,1)), entao uma caixa torta para um
   * lado tem que virar junto — senao a espada do heroi vira de lado e a colisao
   * fica para tras.
   */
  function _artBoxOf(s, box) {
    var w = _finiteNumber(s.w, 0), h = _finiteNumber(s.h, 0);
    var fx = _spriteFlipped(s) ? (1 - box.x - box.w) : box.x;
    return {
      x: _finiteNumber(s.x, 0) + fx * w,
      y: _finiteNumber(s.y, 0) + box.y * h,
      w: box.w * w,
      h: box.h * h
    };
  }
  /**
   * Caixa EFETIVA de colisão do sprite.
   *
   * Duas fontes, e a ORDEM importa:
   * 1. a caixa MEDIDA no desenho pelo Pinta (automatica, so aperta o vazio);
   * 2. o dial "usar area de colisao de N%", posto pela crianca.
   *
   * ⭐ O dial VENCE: quem escreveu o bloco quis aquele numero, e "100%" e a unica
   * saida para quem discordar da caixa automatica (compor os dois deixaria a
   * crianca sem jeito de voltar ao quadro inteiro).
   */
  function _hitboxOf(s) {
    _layoutSpriteText(s);
    var scale = _positiveFiniteNumber(s._hitboxScale, 1);
    if (!s._hitboxManual && s._hitboxArt) return _artBoxOf(s, s._hitboxArt);
    if (scale === 1) return s;
    var w = _finiteNumber(s.w, 0) * scale;
    var h = _finiteNumber(s.h, 0) * scale;
    return {
      x: _finiteNumber(s.x, 0) + (_finiteNumber(s.w, 0) - w) / 2,
      y: _finiteNumber(s.y, 0) + (_finiteNumber(s.h, 0) - h) / 2,
      w: w,
      h: h,
    };
  }
  /**
   * Colisão retangular simples (AABB) sobre a caixa EFETIVA (respeita o dial
   * de "usar área de colisão de N%").
   */
  function isColliding(a, b) {
    if (!a || !b || _isDestroyedSprite(a) || _isDestroyedSprite(b)) return false;
    var ea = _hitboxOf(a);
    var eb = _hitboxOf(b);
    return ea.x < eb.x + eb.w && ea.x + ea.w > eb.x && ea.y < eb.y + eb.h && ea.y + ea.h > eb.y;
  }

  _registerRuntimeDomain('sprites', {
    reset: function () {
      _pendingImageRedraws.forEach(function (detach) { detach(); });
      _pendingImageRedraws.clear();
      _warnedOnce = Object.create(null);
      _shapes = Object.create(null);
      _shapeW = 0;
      _shapeH = 0;
      _spritePaintEpoch++;
      _spritePaintOrder = 0;
      _paintOrderAtClear = 0;
    }
  });

`
  )
}
