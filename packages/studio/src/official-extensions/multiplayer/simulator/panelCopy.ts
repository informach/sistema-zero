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
  // MP-58: o laboratório roda, mas a sala online recusaria (a mesma conta do servidor).
  'lab.notice.output':
    'Aqui no teste o jogo roda, mas a sala online não abre: tem coisas demais se mexendo ao mesmo tempo. Tire algumas (a que mais pesa: {modelo}) e teste de novo.',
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
  'lab.problem.pro':
    'No modo Profissional, as quatro telas e a sala online só abrem com as cópias do motor e do Multiplayer que o Estúdio escreveu. Seu projeto foi preservado.',
  'lab.problem.pro-page':
    'No modo Profissional, o index.html tem código que roda antes do motor do jogo, e a partida não abre assim. Seu projeto foi preservado.',
  'lab.problem.pro-world':
    'No modo Profissional, o Mundo 3D ainda não abre as quatro telas nem a sala online: a foto do mundo da partida ainda sai só do modo Blocos ou Ponte. Seu projeto foi preservado.',
  'lab.problem.pro-host':
    'Este projeto Profissional precisa do compilador do Sistema Zero para abrir as quatro telas, e ele não está disponível neste editor. Seu projeto foi preservado.',
  'lab.problem.pro-build':
    'O jogo do modo Profissional não compilou para a partida. Confira o código e tente de novo. Seu projeto foi preservado.',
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
  'lab.problem.kernel-tampered':
    'O motor do Multiplayer que chegou não é o desta versão do Estúdio (o arquivo foi alterado) e não foi usado. Recarregue a página para buscar o motor certo. Seu projeto foi preservado.',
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
  'lab.problem.world-budget':
    'O mundo ficou grande demais para jogar junto. {sugestao} Seu projeto foi preservado.',
  'lab.problem.world-map': 'O mundo ainda não abre a partida com quatro jogadores. {sugestao}',
  'lab.problem.scene': '{sugestao}',
  'lab.problem.campaign':
    'A aventura ainda não cabe na partida com quatro jogadores. {sugestao} Seu projeto foi preservado.',
  'lab.problem.failed': 'A partida de teste parou. Seu projeto foi preservado.',
  'online.title': 'Sala online da equipe',
  'online.intro':
    'Abre uma sala de verdade, pela internet, com o projeto guardado na sua conta. As outras pessoas da equipe entram com o código da sala, cada uma no próprio computador. Salve e espere o projeto subir para a conta antes de abrir.',
  'online.open': 'Abrir a sala online',
  'online.joinLabel': 'Código de uma sala',
  'online.join': 'Entrar na sala',
  'online.code': 'Código da sala',
  'online.codeHint': 'Passe este código para quem vai jogar.',
  'online.opening': 'Abrindo a sala online…',
  'online.preparing': 'Preparando o mundo da partida… Isso pode levar até um minuto.',
  'online.reconnecting': 'A conexão caiu. Voltando para a sala…',
  'online.playing': 'Jogando online',
  'online.lobby': 'Na sala: {n} de 4. Prontos: {ready}. Quem abriu a sala começa a partida.',
  'online.closed': 'Você saiu da sala online.',
  'online.ready': 'Estou pronto',
  'online.start': 'Começar a partida',
  'online.leave': 'Sair da sala',
  'online.end': 'Encerrar a sala',
  'online.invite.title': 'Convite',
  'online.invite.intro':
    'Quem recebe o convite pede para entrar, e você aprova. Criança de outra família só aparece aqui depois que o responsável dela aprovar.',
  'online.invite.create': 'Gerar o convite',
  'online.invite.copy': 'Copiar o convite',
  'online.invite.copied': 'Copiado',
  'online.invite.again': 'Gerar outro',
  'online.invite.expires': 'Vale até {when}. Gerar outro cancela este.',
  'online.invite.today': 'hoje às {time}',
  'online.invite.tomorrow': 'amanhã às {time}',
  'online.invite.day': '{date} às {time}',
  'online.requests.title': 'Pedidos para entrar ({n})',
  'online.requests.empty': 'Nenhum pedido agora.',
  'online.requests.now': 'pediu agora',
  'online.requests.ago': 'pediu há {n} min',
  'online.requests.approve': 'Aprovar',
  'online.requests.deny': 'Recusar',
  'online.seated.title': 'Na sala',
  'online.seated.you': 'Você (abriu a sala)',
  'online.seated.slot': 'Jogador {n}',
  'online.seated.ready': 'Pronto',
  'online.seated.notReady': 'Ainda não está pronto',
  'online.seated.remove': 'Tirar da sala',
  'online.screen': 'Sua tela na sala online',
  'online.problem.changed':
    'O projeto aberto mudou, então você saiu da sala. Entre de novo com o código.',
  'online.problem.code': 'Esse código não é de uma sala. Confira e tente de novo.',
  'online.problem.ended': 'A sala foi encerrada.',
  'online.problem.ended-by-you': 'Você encerrou a sala. Já pode abrir outra.',
  'online.problem.SESSION_CHANGED':
    'Você entrou com outra conta nesta janela. Recarregue a página e tente de novo.',
  'online.problem.access-ended': 'Você não pode mais jogar nesta sala.',
  'online.problem.replaced': 'Você entrou nesta sala por outra janela, e esta saiu.',
  'online.problem.transport': 'A conexão com a sala caiu e não voltou. Entre de novo com o código.',
  'online.problem.protocol': 'A sala recusou uma mensagem desta tela. Entre de novo com o código.',
  'online.problem.failed': 'A sala online parou. Seu projeto foi preservado.',
  'online.problem.document': 'O jogo da sala não abriu neste editor. Seu projeto foi preservado.',
  'online.problem.engine': 'Este motor ainda não abre a sala online.',
  'online.problem.pro':
    'No modo Profissional, a sala online só abre com as cópias do motor e do Multiplayer que o Estúdio escreveu. Seu projeto foi preservado.',
  'online.problem.pro-page':
    'No modo Profissional, o index.html tem código que roda antes do motor do jogo, e a sala online não abre assim. Seu projeto foi preservado.',
  'online.problem.pro-world':
    'No modo Profissional, o Mundo 3D ainda não abre a sala online. Seu projeto foi preservado.',
  'online.problem.pro-host':
    'O jogo desta sala é do modo Profissional e precisa do compilador do Sistema Zero, que não está disponível aqui.',
  'online.problem.pro-build':
    'O jogo do modo Profissional desta sala não compilou. Tente de novo em instantes.',
  'online.problem.preparing':
    'O mundo da partida demorou demais para ficar pronto no servidor. Tente de novo daqui a pouco. Seu projeto foi preservado.',
  'online.problem.world-pending':
    'O mundo do projeto não terminou de se montar antes de a partida começar. O mundo precisa ficar pronto antes dos comandos da partida, e esses comandos ficam no arquivo principal (script.js). Seu projeto foi preservado.',
  'online.problem.world':
    'O servidor não conseguiu montar o mundo do projeto para conferir o mapa da partida. Tente de novo daqui a pouco. Seu projeto foi preservado.',
  'online.problem.page':
    'Este projeto tem código na página (index.html), que ainda não abre a sala online neste motor. Seu projeto foi preservado.',
  'online.problem.world-budget':
    'O mundo tem coisas demais para jogar junto. Tire algumas árvores, casas ou objetos da parte mais cheia do mundo, ou use um mundo menor. Depois salve e abra a sala de novo. Seu projeto foi preservado.',
  'online.problem.python-runtime':
    'O ambiente Python deste projeto ainda não abre a sala online. Seu projeto foi preservado.',
  'online.problem.loading': 'O editor ainda está carregando. Tente de novo em alguns segundos.',
  'online.problem.screen': 'A tela da sala não está aberta.',
  'online.problem.screen-closed':
    'A tela do jogo parou de responder e saiu da partida. Seu projeto foi preservado. Entre de novo com o código.',
  'online.problem.OWNERSHIP_UNRESOLVED':
    'Não foi possível conferir a cópia do projeto guardada na sua conta. Salve, espere subir e tente de novo.',
  // MP-63: o direito de quem fez o projeto acabou (era o texto da fase de construção).
  'online.problem.HOSTING_UNAVAILABLE':
    'O acesso ao Estúdio de quem fez este projeto acabou, por isso a sala não abre. O projeto continua guardado.',
  'online.problem.EXTENSION_LOCKED':
    'Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e vai abrir quando você ganhar essas ferramentas.',
  'online.problem.SPACE_FORBIDDEN': 'Só a equipe entra nesta sala.',
  'online.problem.PLAYER_LIMIT': 'A sala já tem quatro jogadores.',
  'online.problem.RULES_INVALID':
    'As regras do Multiplayer do projeto não compilaram no servidor. Confira os blocos de regra.',
  'online.problem.ROOM_OUTPUT_EXCEEDED':
    'A sala online não abre: o jogo tem coisas demais se mexendo ao mesmo tempo para mandar às quatro telas. Tire algumas e salve de novo. Seu projeto foi preservado.',
  'online.problem.ADAPTER_UNSUPPORTED':
    'Este projeto ainda não abre a sala online (o motor ou a extensão não são aceitos).',
  'online.problem.SERVICE_UNAVAILABLE':
    'A sala online está fora do ar agora. Tente de novo daqui a pouco.',
  'online.problem.STALE_GENERATION': 'Esta sala já foi encerrada.',
  'online.problem.PRO_BUILD_FAILED':
    'O jogo do modo Profissional desta sala não compilou agora. Tente de novo em instantes.',
  'online.problem.PRO_BUILD_REFUSED':
    'O jogo do modo Profissional desta sala passou do tamanho que o compilador aceita.',
  'online.problem.ROOM_GAME_NOT_PRO': 'O jogo desta sala não é do modo Profissional.',
  'online.problem.PRO_COPIES':
    'O jogo do modo Profissional desta sala não tem as cópias do motor e do Multiplayer que o Estúdio escreveu.',
  'online.problem.PRO_PAGE':
    'O jogo do modo Profissional desta sala tem código que roda antes do motor do jogo.',
  'online.problem.PRO_RUNTIME_UNAVAILABLE':
    'O compilador do modo Profissional não está disponível agora. Tente de novo mais tarde.',
  'online.problem.INVITE_INVALID': 'Essa sala não existe mais.',
  'online.problem.AUTHOR_ROOM_LIMIT':
    'Você já tem três salas abertas dos seus projetos. Encerre uma antes.',
  'online.problem.HOST_ROOM_LIMIT': 'Você já hospeda uma sala. Encerre a outra antes.',
  'online.problem.SAVED_PROJECT_UNSEALED':
    'Este projeto ainda está no formato antigo da nuvem. Salve de novo para abrir a sala.',
  'online.problem.SAVED_PROJECT_UNREADABLE':
    'A cópia guardada deste projeto não pôde ser lida. Salve de novo e tente outra vez.',
  'online.problem.NOT_FOUND':
    'Este projeto ainda não está guardado na sua conta. Salve e espere subir.',
  'online.problem.CREATION_NOT_FOUND':
    'Este projeto ainda não está guardado na sua conta. Salve e espere subir.',
  'online.problem.CREATION_SOURCE_MIGRATING':
    'Seus projetos estão mudando de lugar na conta. Tente de novo daqui a pouco.',
  'online.problem.TOO_MANY_REQUESTS':
    'Foram muitos pedidos seguidos. Espere um pouco e tente de novo.',
  'online.problem.UNAUTHORIZED': 'Sua sessão terminou. Entre de novo na conta e tente outra vez.',
  'online.problem.ACCESS_DENIED': 'Esta conta não pode abrir este projeto.',
  'online.problem.LEARNER_PROFILE_REMOVED':
    'Este perfil foi removido. Entre com outro perfil para abrir a sala.',
  'online.problem.STUDIO_STORAGE_PROTOCOL_REQUIRED':
    'Este editor não lê a cópia guardada do projeto. Recarregue a página e tente de novo.',
  'online.problem.FORBIDDEN': 'Só quem entrou com a própria conta abre a sala online.',
  'online.problem.INVALID_INPUT':
    'A sala não entendeu o pedido desta tela. Recarregue a página e tente de novo.',
  'online.problem.UPSTREAM_INCOMPATIBLE':
    'A sala online está sendo atualizada. Tente de novo daqui a pouco.',
  'online.problem.other': 'A sala online recusou ({code}). Seu projeto foi preservado.',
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
  'lab.notice.output':
    'The game runs here in the test, but the online room will not open: too many things move at the same time. Remove some (the heaviest: {modelo}) and test again.',
  'lab.screen': 'Player {n} screen',
  'lab.analysis': 'Python rules reader',
  'lab.problem.not-installed': 'Add Multiplayer to the project to test with four players.',
  'lab.problem.python':
    'For now, Python games open the four screens only with Turtle. Your project was kept.',
  'lab.problem.python-runtime':
    'The Python environment of this project does not open Multiplayer yet. Your project was kept.',
  'lab.problem.python-pro':
    'In Python, the four screens open only in Blocks or Bridge mode. Your project was kept.',
  'lab.problem.pro':
    'In Professional mode, the four screens and the online room open only with the engine and Multiplayer copies that the Studio wrote. Your project was kept.',
  'lab.problem.pro-page':
    'In Professional mode, index.html has code that runs before the game engine, and the match does not open like that. Your project was kept.',
  'lab.problem.pro-world':
    'In Professional mode, 3D World does not open the four screens or the online room yet: the world photo for the match still comes only from Blocks or Bridge mode. Your project was kept.',
  'lab.problem.pro-host':
    'This Professional project needs the Sistema Zero compiler to open the four screens, and it is not available in this editor. Your project was kept.',
  'lab.problem.pro-build':
    'The Professional mode game did not compile for the match. Check the code and try again. Your project was kept.',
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
  'lab.problem.kernel-tampered':
    'The Multiplayer engine that arrived is not the one for this version of the Studio (the file was changed), so it was not used. Reload the page to fetch the right engine. Your project was kept.',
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
  'lab.problem.world-budget':
    'The world got too big to play together. {sugestao} Your project was kept.',
  'lab.problem.world-map': 'The world does not open the four-player match yet. {sugestao}',
  'lab.problem.scene': '{sugestao}',
  'lab.problem.campaign':
    'The adventure does not fit the four-player match yet. {sugestao} Your project was kept.',
  'lab.problem.failed': 'The test match stopped. Your project was kept.',
  'online.title': 'Team online room',
  'online.intro':
    'Opens a real room over the internet with the project saved in your account. Other team members join with the room code, each on their own computer. Save and wait for the project to reach your account before opening.',
  'online.open': 'Open the online room',
  'online.joinLabel': 'Room code',
  'online.join': 'Join the room',
  'online.code': 'Room code',
  'online.codeHint': 'Give this code to the players.',
  'online.opening': 'Opening the online room…',
  'online.preparing': 'Preparing the match world… This can take up to a minute.',
  'online.reconnecting': 'The connection dropped. Getting back to the room…',
  'online.playing': 'Playing online',
  'online.lobby':
    'In the room: {n} of 4. Ready: {ready}. Whoever opened the room starts the match.',
  'online.closed': 'You left the online room.',
  'online.ready': 'I am ready',
  'online.start': 'Start the match',
  'online.leave': 'Leave the room',
  'online.end': 'Close the room',
  'online.invite.title': 'Invitation',
  'online.invite.intro':
    'Whoever gets the invitation asks to join, and you approve. A child from another family only shows up here after their guardian approves.',
  'online.invite.create': 'Create the invitation',
  'online.invite.copy': 'Copy the invitation',
  'online.invite.copied': 'Copied',
  'online.invite.again': 'Create another',
  'online.invite.expires': 'Valid until {when}. Creating another cancels this one.',
  'online.invite.today': 'today at {time}',
  'online.invite.tomorrow': 'tomorrow at {time}',
  'online.invite.day': '{date} at {time}',
  'online.requests.title': 'Requests to join ({n})',
  'online.requests.empty': 'No requests right now.',
  'online.requests.now': 'asked just now',
  'online.requests.ago': 'asked {n} min ago',
  'online.requests.approve': 'Approve',
  'online.requests.deny': 'Decline',
  'online.seated.title': 'In the room',
  'online.seated.you': 'You (opened the room)',
  'online.seated.slot': 'Player {n}',
  'online.seated.ready': 'Ready',
  'online.seated.notReady': 'Not ready yet',
  'online.seated.remove': 'Remove from the room',
  'online.screen': 'Your screen in the online room',
  'online.problem.changed':
    'The open project changed, so you left the room. Join again with the code.',
  'online.problem.code': 'That is not a room code. Check it and try again.',
  'online.problem.ended': 'The room was closed.',
  'online.problem.ended-by-you': 'You closed the room. You can open another one now.',
  'online.problem.SESSION_CHANGED':
    'You signed in with another account in this window. Reload the page and try again.',
  'online.problem.access-ended': 'You can no longer play in this room.',
  'online.problem.replaced': 'You joined this room from another window, and this one left.',
  'online.problem.transport':
    'The connection to the room dropped and did not come back. Join again with the code.',
  'online.problem.protocol':
    'The room refused a message from this screen. Join again with the code.',
  'online.problem.failed': 'The online room stopped. Your project was kept.',
  'online.problem.document': 'The room game did not open in this editor. Your project was kept.',
  'online.problem.engine': 'This engine does not open the online room yet.',
  'online.problem.pro':
    'In Professional mode, the online room opens only with the engine and Multiplayer copies that the Studio wrote. Your project was kept.',
  'online.problem.pro-page':
    'In Professional mode, index.html has code that runs before the game engine, and the online room does not open like that. Your project was kept.',
  'online.problem.pro-world':
    'In Professional mode, 3D World does not open the online room yet. Your project was kept.',
  'online.problem.pro-host':
    'The game of this room is in Professional mode and needs the Sistema Zero compiler, which is not available here.',
  'online.problem.pro-build':
    'The Professional mode game of this room did not compile. Try again in a moment.',
  'online.problem.preparing':
    'The match world took too long to get ready on the server. Try again in a little while. Your project was kept.',
  'online.problem.world-pending':
    'The project world did not finish building before the match started. The world must be ready before the match commands, and those commands belong in the main file (script.js). Your project was kept.',
  'online.problem.world':
    'The server could not build the project world to check the match map. Try again in a little while. Your project was kept.',
  'online.problem.page':
    'This project has code in the page (index.html), which does not open the online room in this engine yet. Your project was kept.',
  'online.problem.world-budget':
    'The world has too many things to play together. Remove some trees, houses or objects from the busiest part of the world, or use a smaller world. Then save and open the room again. Your project was kept.',
  'online.problem.python-runtime':
    'The Python environment of this project does not open the online room yet. Your project was kept.',
  'online.problem.loading': 'The editor is still loading. Try again in a few seconds.',
  'online.problem.screen': 'The room screen is not open.',
  'online.problem.screen-closed':
    'The game screen stopped responding and left the match. Your project was kept. Join again with the code.',
  'online.problem.OWNERSHIP_UNRESOLVED':
    'The copy of the project saved in your account could not be checked. Save, wait for it to upload and try again.',
  'online.problem.HOSTING_UNAVAILABLE':
    'The Studio access of the person who made this project has ended, so the room does not open. The project is still saved.',
  'online.problem.EXTENSION_LOCKED':
    'This game uses tools you will still earn in your adventures. It stays saved and will open once you earn them.',
  'online.problem.SPACE_FORBIDDEN': 'Only the team can join this room.',
  'online.problem.PLAYER_LIMIT': 'The room already has four players.',
  'online.problem.RULES_INVALID':
    'The project Multiplayer rules did not compile on the server. Check the rule blocks.',
  'online.problem.ROOM_OUTPUT_EXCEEDED':
    'The online room will not open: the game has too many things moving at the same time to send to the four screens. Remove some and save again. Your project was preserved.',
  'online.problem.ADAPTER_UNSUPPORTED':
    'This project does not open the online room yet (the engine or extension is not accepted).',
  'online.problem.SERVICE_UNAVAILABLE': 'The online room is down right now. Try again soon.',
  'online.problem.STALE_GENERATION': 'This room was already closed.',
  'online.problem.PRO_BUILD_FAILED':
    'The Professional mode game of this room did not compile now. Try again in a moment.',
  'online.problem.PRO_BUILD_REFUSED':
    'The Professional mode game of this room is larger than the compiler accepts.',
  'online.problem.ROOM_GAME_NOT_PRO': 'The game of this room is not in Professional mode.',
  'online.problem.PRO_COPIES':
    'The Professional mode game of this room does not have the engine and Multiplayer copies that the Studio wrote.',
  'online.problem.PRO_PAGE':
    'The Professional mode game of this room has code that runs before the game engine.',
  'online.problem.PRO_RUNTIME_UNAVAILABLE':
    'The Professional mode compiler is not available now. Try again later.',
  'online.problem.INVITE_INVALID': 'That room no longer exists.',
  'online.problem.AUTHOR_ROOM_LIMIT':
    'You already have three rooms open for your projects. Close one first.',
  'online.problem.HOST_ROOM_LIMIT': 'You already host a room. Close the other one first.',
  'online.problem.SAVED_PROJECT_UNSEALED':
    'This project is still in the old cloud format. Save again to open the room.',
  'online.problem.SAVED_PROJECT_UNREADABLE':
    'The saved copy of this project could not be read. Save again and try once more.',
  'online.problem.NOT_FOUND':
    'This project is not saved in your account yet. Save and wait for it to upload.',
  'online.problem.CREATION_NOT_FOUND':
    'This project is not saved in your account yet. Save and wait for it to upload.',
  'online.problem.CREATION_SOURCE_MIGRATING':
    'Your projects are moving to a new place in your account. Try again soon.',
  'online.problem.TOO_MANY_REQUESTS': 'Too many requests in a row. Wait a little and try again.',
  'online.problem.UNAUTHORIZED': 'Your session ended. Sign in again and try once more.',
  'online.problem.ACCESS_DENIED': 'This account cannot open this project.',
  'online.problem.LEARNER_PROFILE_REMOVED':
    'This profile was removed. Use another profile to open the room.',
  'online.problem.STUDIO_STORAGE_PROTOCOL_REQUIRED':
    'This editor cannot read the saved copy of the project. Reload the page and try again.',
  'online.problem.FORBIDDEN':
    'Only someone signed in with their own account can open the online room.',
  'online.problem.INVALID_INPUT':
    'The room did not understand the request from this screen. Reload the page and try again.',
  'online.problem.UPSTREAM_INCOMPATIBLE': 'The online room is being updated. Try again soon.',
  'online.problem.other': 'The online room refused ({code}). Your project was kept.',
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
