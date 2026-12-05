/**
 * Textos do painel de teste do Multiplayer, carregados junto com ele (sem mexer nos dicionários
 * do Estúdio). Frases curtas, sem travessão. Detalhe técnico vai só para o console.
 */

export type SimulatorLocale = 'pt-BR' | 'en'

const ptBR = {
  title: 'Testar com amigos',
  banner:
    'Teste no seu computador: nada vai para a internet. Para jogar online é preciso publicar e ter autorização.',
  legend: 'Visão de teste do estado. Não é a tela do jogo.',
  opening: 'Preparando a sala de teste…',
  lobby: 'Escolha quem vai jogar',
  running: 'Jogando',
  paused: 'Pausado',
  failed: 'A sala de teste parou. Toque em Recomeçar.',
  closed: 'Sala de teste encerrada.',
  openAgain: 'Abrir de novo',
  start: 'Começar',
  pause: 'Pausar',
  resume: 'Continuar',
  restart: 'Recomeçar',
  close: 'Encerrar',
  players: 'Jogadores',
  player: 'Jogador {n}',
  join: 'Entrar',
  leave: 'Sair',
  out: 'Fora da sala',
  waiting: 'Esperando para entrar',
  playing: 'Na sala',
  you: 'Você está controlando este jogador',
  network: 'Internet de {name}',
  'net.ideal': 'Sem atraso',
  'net.good-wifi': 'Wi-Fi bom',
  'net.bad-wifi': 'Wi-Fi ruim',
  'net.unstable-mobile': 'Celular instável',
  controls: 'Controles do Jogador {n}',
  keysHint: 'Teclas 1 a 4 escolhem o jogador. Setas ou W A S D andam.',
  up: 'Andar para cima',
  down: 'Andar para baixo',
  left: 'Andar para a esquerda',
  right: 'Andar para a direita',
  actions: 'Ações',
  runAction: 'Fazer "{action}"',
  tick: 'Passo {n}',
  turnYou: 'É a sua vez',
  turnOther: 'Vez do Jogador {n}',
  score: 'Pontos da equipe: {n}',
  winner: 'Jogador {n} venceu',
  draw: 'Fim de jogo',
  syncing: 'Sincronizando…',
  noState: 'Ainda sem estado confirmado.',
  map: 'Mapa de teste com {total} objetos. {own} são seus.',
  private: 'Só você vê: {text}',
  lastAction: 'Última ação: {action} ({state})',
  'action.pending': 'esperando',
  'action.accepted': 'aceita',
  'action.refused': 'recusada',
  minimum: 'Precisa de pelo menos {n} jogadores.',
} as const

export type SimulatorCopyKey = keyof typeof ptBR

const en: Record<SimulatorCopyKey, string> = {
  title: 'Test with friends',
  banner:
    'Testing on your computer: nothing goes to the internet. Playing online needs publishing and permission.',
  legend: 'Test view of the state. Not the game screen.',
  opening: 'Getting the test room ready…',
  lobby: 'Choose who will play',
  running: 'Playing',
  paused: 'Paused',
  failed: 'The test room stopped. Tap Restart.',
  closed: 'Test room closed.',
  openAgain: 'Open again',
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  restart: 'Restart',
  close: 'Close',
  players: 'Players',
  player: 'Player {n}',
  join: 'Join',
  leave: 'Leave',
  out: 'Not in the room',
  waiting: 'Waiting to join',
  playing: 'In the room',
  you: 'You are controlling this player',
  network: 'Internet of {name}',
  'net.ideal': 'No delay',
  'net.good-wifi': 'Good Wi-Fi',
  'net.bad-wifi': 'Bad Wi-Fi',
  'net.unstable-mobile': 'Unstable mobile',
  controls: 'Player {n} controls',
  keysHint: 'Keys 1 to 4 pick the player. Arrows or W A S D move.',
  up: 'Move up',
  down: 'Move down',
  left: 'Move left',
  right: 'Move right',
  actions: 'Actions',
  runAction: 'Do "{action}"',
  tick: 'Step {n}',
  turnYou: 'Your turn',
  turnOther: 'Player {n} turn',
  score: 'Team points: {n}',
  winner: 'Player {n} won',
  draw: 'Game over',
  syncing: 'Syncing…',
  noState: 'No confirmed state yet.',
  map: 'Test map with {total} objects. {own} are yours.',
  private: 'Only you see: {text}',
  lastAction: 'Last action: {action} ({state})',
  'action.pending': 'waiting',
  'action.accepted': 'accepted',
  'action.refused': 'refused',
  minimum: 'Needs at least {n} players.',
}

const dictionaries: Record<SimulatorLocale, Record<SimulatorCopyKey, string>> = {
  'pt-BR': ptBR,
  en,
}

export function simulatorCopy(locale: SimulatorLocale = 'pt-BR') {
  const dictionary = dictionaries[locale] ?? ptBR
  return (key: SimulatorCopyKey, values: Record<string, string | number> = {}) =>
    dictionary[key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''))
}

export function simulatorCopyKeys(locale: SimulatorLocale): readonly string[] {
  return Object.keys(dictionaries[locale])
}
