import { validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../tests/multiplayer/fixtures'

/** Executable author programs, not a list of calls or a replacement SDK. */
export function semanticSource(mode: 'cooperative' | 'turn-based') {
  const checked = validateRules(familyRules(mode))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  const { actions, globals, objectives, ...configuration } = checked.value
  const json = JSON.stringify
  const literal = (value: unknown) => json({ kind: 'literal', value })
  const actor = 'mp.rules.myPlayer()'
  const hero = json({ kind: 'actor', definitionId: 'hero' })
  const action = (id: string, effects: string[], when = literal(true)) =>
    `mp.rules.defineActionRule({id:${json(id)},trigger:'input',allowedRoles:['player'],phaseIds:[],arguments:[],when:${when},effects:[${effects.join(',')}]});`
  return [
    `mp.rules.configure(${json({
      ...configuration,
      // Give the turn test time to observe confirmations without racing an automatic timeout.
      phases: configuration.phases.map((phase) => ({
        ...phase,
        turnDurationTicks: mode === 'turn-based' ? 1800 : null,
      })),
      teams: [
        { id: 'family', players: [1], initialScore: 0 },
        { id: 'visitors', players: [2, 3, 4], initialScore: 0 },
      ],
    })});`,
    ...globals.map((field) => `mp.rules.defineShared(${json(field)});`),
    `mp.rules.defineShared(${json({ id: 'counter', scope: 'public', valueType: { kind: 'number', minimum: 0, maximum: 1000 }, initialValue: 0 })});`,
    `mp.rules.defineObjective(${json({ ...objectives[0], target: 1 })});`,
    // Keep actual movement and the private owner-only field in the same compiled program.
    ...actions
      .filter((item) => ['move', 'private-refresh'].includes(item.id))
      .map(
        ({ condition, ...item }) =>
          `mp.rules.defineActionRule(${json({ ...item, when: condition })});`,
      ),
    action('prepare', [
      `mp.rules.forEachPlayer({iteratorId:'seat',body:[mp.rules.setShared({fieldId:'counter',value:mp.rules.playerCount()})]})`,
      `mp.rules.setTeam({player:mp.rules.myPlayer(),teamId:'family'})`,
      `mp.rules.setTeamScore({teamId:'family',value:{kind:'binary',op:'add',left:mp.rules.teamScore({teamId:'family'}),right:${literal(5)}}})`,
      `mp.rules.bindPlayer({target:${hero},player:${actor},ownerPolicy:'reset'})`,
      `mp.rules.spawnShared({definitionId:'spark',owner:${actor},position:[${literal(15)},${literal(15)},${literal(0)}],fields:[],bindPlayer:false})`,
    ]),
    action('award', [
      `mp.rules.setShared({fieldId:'counter',value:{kind:'binary',op:'add',left:mp.rules.sharedValue({fieldId:'counter'}),right:${literal(1)}}})`,
      `mp.rules.confirmPoint({teamId:'family',value:${literal(2)}})`,
      json({ kind: 'objective', objectiveId: 'coins', value: { kind: 'literal', value: 1 } }),
    ]),
    ...(mode === 'turn-based'
      ? [
          action(
            'pass',
            [`mp.rules.passTurn({player:${literal({ kind: 'player-ref', slot: 2 })}})`],
            `{kind:'binary',op:'and',left:mp.rules.isMyTurn(),right:mp.rules.isConnected({player:mp.rules.currentPlayer()})}`,
          ),
        ]
      : []),
    action('end', ['mp.rules.endRound()']),
    action('restart', ['mp.rules.startRound()']),
    action('win', ['mp.rules.declareWinner({winner:mp.rules.myPlayer()})']),
    `
var eventosDaPartida = {started:0, joined:0, left:0, changed:[], completed:0};
mp.whenStarted(function () { eventosDaPartida.started++; });
mp.whenPlayerJoined(function () { eventosDaPartida.joined++; });
mp.whenPlayerLeft(function () { eventosDaPartida.left++; });
mp.whenSharedChanged('counter', function () { eventosDaPartida.changed.push(mp.sharedValue('counter')); });
mp.whenObjectiveCompleted('coins', function () { eventosDaPartida.completed++; });
function fatosDasOperacoes() {
  var jogadores = [];
  mp.forEachPlayer(function (jogador) { jogadores.push({slot:jogador, connected:mp.isConnected(jogador)}); });
  var segredoRecusado = false;
  try { mp.sharedValue('secret-clock'); } catch (erro) { segredoRecusado = true; }
  return {slot:mp.myPlayer(), count:mp.playerCount(), players:jogadores,
    counter:mp.sharedValue('counter'), score:mp.teamScore('family'),
    current:mp.currentPlayer(), mine:mp.isMyTurn(), result:mp.roundResult(),
    secretDenied:segredoRecusado, events:JSON.parse(JSON.stringify(eventosDaPartida))};
}
function pedirOperacao(nome) {
  if (nome === 'pass') return mp.submitTurn('pass', []);
  return mp.requestAction(nome, []);
}
function tentarMoverLocalmente() {
  var antes = window.heroi.x;
  window.heroi.x += 100000;
  return {before:antes, after:window.heroi.x};
}`,
  ].join('\n')
}
