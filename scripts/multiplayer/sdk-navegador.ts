/**
 * MP-53: a entrada do SDK do navegador do Multiplayer (artefato `navegador` do lançamento).
 *
 * É o mesmo código que os apps embutem pelo `@sistemazero/multiplayer-client`: o anfitrião da sala
 * online, o transporte pela borda, a ponte com o jogo, a previsão local e a leitura do estado
 * confirmado da autoria. O lançador da cópia exportada (MP-50) fica fora: ele é da cópia, não do SDK.
 */
export * as authoring from '../../packages/multiplayer-client/src/authoring/index'
export * as bridge from '../../packages/multiplayer-client/src/bridge/index'
export * as host from '../../packages/multiplayer-client/src/host'
export * as effects from '../../packages/multiplayer-client/src/prediction/effects'
export * as prediction from '../../packages/multiplayer-client/src/prediction/session'
export * as roomProtocol from '../../packages/multiplayer-client/src/room-protocol'
export * as transport from '../../packages/multiplayer-client/src/transport'
