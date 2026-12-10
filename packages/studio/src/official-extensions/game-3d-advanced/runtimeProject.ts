/**
 * Ciclo de vida da execução gerada: estados do jogo, reinício e reconstrução da
 * receita do aluno. É inserido na IIFE do runtime, onde compartilha o estado do
 * motor sem criar outro global.
 */
export const gameKit3DProjectRuntimeSource = `  // ---- Ciclo de vida do projeto e estados do jogo ----

  function transitionGameState(n) {
    var prev = state;
    // Recomeço pedido por quem hospeda: partida nova mesmo no meio de uma (hostRestart).
    var forced = _forceNewRun && n === 'jogando';
    _forceNewRun = false;
    var resuming = n === 'jogando' && prev === 'pausado' && !forced;
    state = n;
    mouseHeld = false;
    mouseJust = false;
    if (n !== 'jogando') releaseFpsInput();
    applyStateScreens(n);
    var newRun = n === 'jogando' && (forced || (prev !== 'jogando' && prev !== 'pausado'));
    // Voltar ao menu também volta para a fase 1 (o "o número da fase" lido lá diz 1).
    if (n === 'menu') resetLevels();
    if (newRun) {
      /*__SZ_GAME_KIT_3D_MULTIPLAYER_RESET__*/
      retireHostScene();
      _hostRenewPending = true;
      resetLevels();
      playTime = 0;
      entityLimitWarned = false;
      delete _warned['faiscas-120'];
      delete _warned['faiscas-300'];
      delete _warned['enfeites-64'];
      for (var pk in pools) releaseAll(pools[pk]);
      for (var si = 0; si < spawners.length; si++) spawners[si].timer = 0;
      resetParticles();
      clearSays();
      clearBars();
      // Placar, contagem, texto nos cantos e tremor (as regras comuns) voltam do zero. Sem a
      // fábrica do projeto (código antigo), os "Quando a contagem acabar" ficam registrados.
      if (camera) rules.beforeFrame(camera);
      rules.reset(!projectFactory);
      models.resetFlipbooks();
      if (projectFactory) {
        resetProjectRuntime();
        executeProjectFactory();
      }
    }
    if (disposed) return;
    var hooks = resuming ? null : enterStateHooks[n];
    if (hooks) {
      for (var i = 0; i < hooks.length && !disposed; i++) {
        try { hooks[i](); } catch (e) { warn('erro no "quando o jogo entrar no estado ' + n + '": ' + e); }
      }
    }
    // Começar a partida é começar a fase 1 (depois do "Quando o jogo entrar no estado jogando").
    if (newRun && !disposed) runLevelStart();
    // Os moldes foram refeitos: a cena de quem hospeda é outra.
    if (newRun) renewHostScene('restart');
  }

  function setState(name) {
    if (disposed) return;
    var n = text(name, '');
    if (!n) return;
    stateQueue.push(n);
    if (changingState) return;

    changingState = true;
    var transitions = 0;
    try {
      while (stateQueue.length && !disposed) {
        var requested = stateQueue.shift();
        if (!requested || (requested === state && !_forceNewRun)) continue;
        if (transitions >= MAX_GAME_STATE_TRANSITIONS) {
          warnOnce('game-state-cycle', 'as mudanças de estado do jogo entraram em ciclo — revise os "Quando o jogo entrar no estado"');
          stateQueue.length = 0;
          break;
        }
        transitions++;
        transitionGameState(requested);
      }
    } finally {
      changingState = false;
      stateQueue.length = 0;
      // Uma partida nova que falhou no meio ainda devolve a cena a quem hospeda.
      if (_hostRenewPending) renewHostScene('restart');
    }
  }

  function resetProjectRuntime() {
    resetAudioForRun();
    resetAccessibleHud();
    _fpsTouchId = null;
    updateHooks.length = 0;
    enterStateHooks = Object.create(null);
    listeners = Object.create(null);
    fsmHooks = Object.create(null);
    deathHooks = Object.create(null);
    hurtHooks = Object.create(null);
    overlapHooks = Object.create(null);
    animEndHooks = Object.create(null);
    levelStartHooks.length = 0;
    stateTimers.length = 0;
    spawners.length = 0;
    clearDecor();
    for (var li = 0; li < extraLights.length; li++) removePointLight(extraLights[li]);
    extraLights.length = 0;
    for (var fk in effects) disposeEffect(effects[fk]);
    disposeModelPools();
    var disposedMaterials = new Set();
    for (var mk in molds) disposeMoldTemplate(molds[mk], disposedMaterials);
    for (var bi = 0; bi < projectButtons.length; bi++) {
      var button = projectButtons[bi];
      if (button && button.parentNode) button.parentNode.removeChild(button);
    }
    projectButtons.length = 0;
    molds = Object.create(null);
    moldCount = 0;
    pools = Object.create(null);
    totalAlive = 0;
    resetActiveModelCost();
    effects = Object.create(null);
    effectCount = 0;
    jets.length = 0;
    anySolid = false;
    anyTrigger = false;
    anyCarrier = false;
  }

  function executeProjectFactory() {
    if (typeof projectFactory !== 'function' || runningProjectFactory) return;
    runningProjectFactory = true;
    beginImportedSceneFactory();
    try { projectFactory(); }
    catch (e) { warn('erro em "Ao iniciar": ' + e); }
    finally { finishImportedSceneFactory(); runningProjectFactory = false; }
  }

  function runProject(fn) {
    if (disposed) return;
    if (typeof fn !== 'function') {
      warn('o projeto precisa de uma função de início');
      return;
    }
    projectFactory = fn;
    if (!worldReady) {
      executeProjectFactory();
      return;
    }
    // Uma receita nova com o mundo já pronto: os moldes mudaram, a cena de quem hospeda também.
    retireHostScene();
    try { executeProjectFactory(); } finally { renewHostScene('scene'); }
  }
`
