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
  'lab.title': 'Testar com quatro jogadores',
  'lab.intro':
    'Abre quatro telas do jogo salvo, cada uma com um jogador. Tudo roda neste computador.',
  'lab.team': 'Só a equipe vê este teste enquanto o Multiplayer está em construção.',
  'lab.open': 'Abrir as quatro telas',
  'lab.preparing': 'Preparando as quatro telas…',
  'lab.restarting': 'Recomeçando a partida…',
  'lab.stopped': 'Partida encerrada.',
  'lab.details': 'Detalhes',
  'lab.screen': 'Tela do Jogador {n}',
  'lab.analysis': 'Leitura das regras do Python',
  'lab.problem.not-installed':
    'Adicione o Multiplayer ao projeto para testar com quatro jogadores.',
  'lab.problem.python':
    'Por enquanto, os jogos em Python abrem as quatro telas só com o Turtle. Seu projeto foi preservado.',
  'lab.problem.python-runtime':
    'O ambiente Python deste projeto ainda não abre o Multiplayer. Seu projeto foi preservado.',
  'lab.problem.python-pro':
    'No Python, as quatro telas abrem só no modo Blocos ou Ponte. Seu projeto foi preservado.',
  'lab.problem.python-editor':
    'Este editor não tem o ambiente Python para abrir as quatro telas. Seu projeto foi preservado.',
  'lab.problem.python-project': '{reason}',
  'lab.problem.python-syntax':
    'O arquivo {file} tem um erro de escrita do Python na linha {line}. Confira esse trecho; seu projeto foi preservado.',
  'lab.problem.python-analyzer':
    'Não deu para ler as regras do Python agora. Tente de novo em instantes; seu projeto foi preservado.',
  'lab.problem.python-screen':
    'Uma das quatro telas não conseguiu rodar o programa Python, e a partida de teste parou. Seu projeto foi preservado.',
  'lab.problem.engine':
    'Este tipo de jogo ainda não abre as quatro telas no editor. Por enquanto, só o Jogo 2D, o Jogo 2D Avançado, o Jogo 3D, o Jogo 3D Avançado e o Mundo 3D.',
  'lab.problem.kernel': 'Não deu para carregar o motor do Multiplayer. Seu projeto foi preservado.',
  'lab.problem.rules': 'As regras do Multiplayer têm um problema. Confira os blocos de regra.',
  'lab.problem.unsaved':
    'Não deu para salvar o projeto antes do teste. Seu projeto foi preservado.',
  'lab.problem.loading': 'O jogo ainda está carregando. Tente de novo em instantes.',
  'lab.problem.changed': 'O projeto mudou. Abra as quatro telas de novo para testar a versão nova.',
  'lab.problem.screen':
    'Uma das quatro telas não conseguiu abrir o jogo, e a partida de teste parou. Num jogo 3D, confira se o navegador está com o WebGL ligado. Seu projeto foi preservado.',
  'lab.problem.world':
    'O laboratório não conseguiu abrir o mundo do projeto para conferir o mapa da partida. Confira se o navegador está com o WebGL ligado. Seu projeto foi preservado.',
  'lab.problem.world-pending':
    'O mundo do projeto não terminou de se montar antes de a partida começar. O mundo precisa ficar pronto antes dos comandos da partida, e esses comandos ficam no arquivo principal (script.js). Seu projeto foi preservado.',
  'lab.problem.page':
    'Este projeto tem código na página (index.html), que ainda não abre a partida com quatro jogadores neste motor. Seu projeto foi preservado.',
  'lab.problem.failed': 'A partida de teste parou. Seu projeto foi preservado.',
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
  'lab.title': 'Test with four players',
  'lab.intro':
    'Opens four screens of the saved game, one per player. Everything runs on this computer.',
  'lab.team': 'Only the team sees this test while Multiplayer is being built.',
  'lab.open': 'Open the four screens',
  'lab.preparing': 'Getting the four screens ready…',
  'lab.restarting': 'Restarting the match…',
  'lab.stopped': 'Match closed.',
  'lab.details': 'Details',
  'lab.screen': 'Player {n} screen',
  'lab.analysis': 'Python rules reader',
  'lab.problem.not-installed': 'Add Multiplayer to the project to test with four players.',
  'lab.problem.python':
    'For now, Python games open the four screens only with Turtle. Your project was kept.',
  'lab.problem.python-runtime':
    'The Python environment of this project does not open Multiplayer yet. Your project was kept.',
  'lab.problem.python-pro':
    'In Python, the four screens open only in Blocks or Bridge mode. Your project was kept.',
  'lab.problem.python-editor':
    'This editor has no Python environment to open the four screens. Your project was kept.',
  'lab.problem.python-project': '{reason}',
  'lab.problem.python-syntax':
    'The file {file} has a Python writing error on line {line}. Check that part; your project was kept.',
  'lab.problem.python-analyzer':
    'Could not read the Python rules right now. Try again in a moment; your project was kept.',
  'lab.problem.python-screen':
    'One of the four screens could not run the Python program, and the test match stopped. Your project was kept.',
  'lab.problem.engine':
    'This kind of game does not open the four screens in the editor yet. For now, only 2D Game, Advanced 2D Game, 3D Game and Advanced 3D Game.',
  'lab.problem.kernel': 'Could not load the Multiplayer engine. Your project was kept.',
  'lab.problem.rules': 'The Multiplayer rules have a problem. Check the rule blocks.',
  'lab.problem.unsaved': 'Could not save the project before the test. Your project was kept.',
  'lab.problem.loading': 'The game is still loading. Try again in a moment.',
  'lab.problem.changed':
    'The project changed. Open the four screens again to test the new version.',
  'lab.problem.screen':
    'One of the four screens could not open the game, and the test match stopped. For a 3D game, check that WebGL is turned on in the browser. Your project was kept.',
  'lab.problem.world':
    'The lab could not open the project world to check the match map. Check that WebGL is turned on in the browser. Your project was kept.',
  'lab.problem.world-pending':
    'The project world did not finish building before the match started. The world must be ready before the match commands, and those commands belong in the main file (script.js). Your project was kept.',
  'lab.problem.page':
    'This project has code in the page (index.html), which does not open the four-player match in this engine yet. Your project was kept.',
  'lab.problem.failed': 'The test match stopped. Your project was kept.',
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
