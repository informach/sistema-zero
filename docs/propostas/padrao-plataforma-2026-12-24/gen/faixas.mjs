/** A régua das sete faixas. Fonte única: daqui saem o design system, as pranchas e a tabela do PADRAO.md.
    toque, grande, ladrilho, raio, degrau e contorno são os de packages/community-kids/src/app/faixa-tokens.css
    (origin/staging, 24/12/2026). As outras medidas não tinham dono no app e passam a ter aqui. */
export const FAIXAS = [
  { id: 'faisca', nome: 'Faísca', idade: '5 e 6 anos' },
  { id: 'explorador', nome: 'Explorador', idade: '7 e 8 anos' },
  { id: 'construtor', nome: 'Construtor', idade: '9 e 10 anos' },
  { id: 'inventor', nome: 'Inventor', idade: '11 e 12 anos' },
  { id: 'arquiteto', nome: 'Arquiteto', idade: '13 e 14 anos' },
  { id: 'visionario', nome: 'Visionário', idade: '15 a 17 anos' },
  { id: 'realizador', nome: 'Realizador', idade: '18 anos ou mais' },
]
/** [variável no app, o que é, sete valores em px, já existe no app?] */
export const REGUA = {
  toque: ['--fx-toque', 'Botão, Voltar, Fechar e linha do menu', [68, 58, 52, 50, 44, 44, 44], 1],
  grande: ['--fx-toque-g', 'Botão principal da tela', [84, 70, 62, 58, 52, 52, 52], 1],
  ouvir: ['--fx-ouvir', 'Ouvir e abas', [56, 50, 46, 44, 44, 44, 44]],
  ladrilho: ['--fx-ladrilho', 'Quadrado colorido com ícone', [52, 44, 38, 36, 32, 32, 32], 1],
  icone: ['--fx-icone', 'Ícone dentro do botão', [28, 26, 24, 22, 20, 20, 20]],
  parada: ['--fx-parada', 'Parada do mapa e convite "Continuar"', [96, 84, 76, 72, 64, 62, 60]],
  selo: ['--fx-selo', 'Selo da etapa e baú, na trilha', [112, 96, 88, 84, 76, 74, 72]],
  seloAgora: ['--fx-selo-agora', 'Selo da etapa de agora', [144, 112, 104, 98, 90, 88, 86]],
  linhaTrilha: ['--fx-trilha', 'Distância de uma etapa à outra no caminho', [260, 228, 210, 198, 184, 180, 176]],
  zappy: ['--fx-zappy', 'Zappy ao lado do balão', [118, 100, 84, 72, 60, 56, 52]],
  espera: ['--fx-espera', 'Altura da cena de espera', [380, 340, 300, 270, 170, 170, 170]],
  raio: ['--fx-raio', 'Canto do botão (o botão grande soma 3)', [22, 18, 16, 15, 14, 14, 14], 1],
  raioCarta: ['--fx-raio-carta', 'Canto do cartão', [28, 26, 24, 22, 20, 20, 20]],
  raioJanela: ['--fx-raio-janela', 'Canto da janela', [36, 32, 28, 26, 22, 22, 22]],
  degrau: ['--fx-relevo', 'Altura do degrau', [5, 5, 4, 4, 4, 4, 4], 1],
  contorno: ['--fx-contorno', 'Espessura da linha', [2, 2, 2, 2, 1.5, 1.5, 1.5], 1],
  vao: ['--fx-vao', 'Espaço entre blocos da página', [30, 28, 26, 24, 22, 21, 20]],
  margem: ['--fx-margem', 'Margem da página no computador', [52, 48, 44, 40, 40, 38, 36]],
  menu: ['--fx-menu', 'Largura do menu', [276, 268, 260, 252, 240, 236, 232]],
  janela: ['--fx-janela', 'Largura da janela', [880, 736, 680, 640, 600, 600, 600]],
  janelaG: ['--fx-janela-g', 'Janela larga: duas colunas, comparar ou escolher', [1000, 960, 900, 860, 800, 800, 800]],
  janelaX: ['--fx-janela-x', 'Janela inteira: materiais e galerias', [1240, 1240, 1240, 1240, 1240, 1240, 1240]],
  titulo: ['--fx-titulo', 'Título da página', [56, 48, 44, 42, 38, 36, 34]],
  secao: ['--fx-secao', 'Título de parte da página', [36, 32, 28, 26, 24, 23, 22]],
  cartao: ['--fx-cartao', 'Nome no cartão', [24, 22, 21, 20, 19, 19, 18]],
  texto: ['--fx-texto', 'Texto', [20, 19, 18, 17, 16, 16, 16]],
  apoio: ['--fx-apoio', 'Texto de apoio', [18, 17, 16, 15, 15, 15, 15]],
  letra: ['--fx-letra', 'Letra do botão', [22, 20, 18, 17, 17, 17, 17]],
  letraG: ['--fx-letra-g', 'Letra do botão principal', [28, 24, 21, 19, 18, 18, 18]],
}
export const med = (k, f) => REGUA[k][2][typeof f === 'number' ? f : FAIXAS.findIndex((x) => x.id === f)]
/** Superfícies: as mesmas nas sete faixas. Visionário e Realizador usam o visual do Arquiteto (decisão da Helena, 24/12/2026). */
const S = (nome, uso, v) => ({ nome, uso, v })
export const SUPERFICIES = [
  S('sz-ground', 'Fundo de toda página.', '#e9eef6'),
  S('sz-ground-alt', 'Trilho das abas, botão desligado e fundo de pedaço.', '#dde5f0'),
  S('sz-surface', 'Cartão, janela, barra e botão branco.', '#ffffff'),
  S('sz-line', 'Linha em volta de cartão, botão branco e campo.', '#d6deea'),
  S('sz-card-step', 'Degrau embaixo de tudo o que é branco.', '#b9c6d9'),
  S('sz-ink', 'Texto e ícone sobre sz-surface e sz-ground.', '#0f1a33'),
  S('sz-ink-muted', 'Texto de apoio sobre sz-surface e sz-ground.', '#46536e'),
  S('menu', 'Fundo do menu e da barra do celular.', '#121a30'),
  S('menu-ativo', 'Fundo do item aberto no menu.', '#1b2540'),
  S('menu-marca', 'Contorno do item aberto no menu.', '#6e9bff'),
  S('menu-foto', 'Círculo da foto na conta do menu.', '#3a4a75'),
  S('menu-texto', 'Nome dos itens do menu.', '#cbd4e8'),
  S('menu-texto-ativo', 'Nome do item aberto no menu.', '#ffffff'),
]
/** Cores com função. O par é sempre base e degrau. */
export const CORES = {
  amarelo: ['#ffc02e', '#b98100', 'Seguir: Começar, Continuar, Jogar, Abrir. Letra sempre escura (sz-ink).'],
  verde: ['#0b7a54', '#005639', 'Terminar: Conferir, Pronto, Próxima, Guardar. Também é a cor de Aprender e de Educação financeira.'],
  azul: ['#1b5cf3', '#1343b8', 'Tentar de novo, link e o que está escolhido. Também é a cor de Início, Estúdio e Matemática.'],
  noite: ['#0f1a33', '#000000', 'Chamar um adulto e tudo o que é decisão de adulto.'],
  vermelho: ['#cf3f36', '#8f2620', 'Tirar e parar. Nunca para recomeçar nem para resposta errada.'],
  roxo: ['#6d3bf5', '#4a1fc4', 'Cor de Criar, do Pinta e de Computação.'],
  laranja: ['#b55a00', '#7a3b00', 'Cor de Meu espaço e do Pensa.'],
  teal: ['#0e7c86', '#095a61', 'Cor do Molda e das Oficinas.'],
  rosa: ['#c8246f', '#8f1a50', 'Cor do Mural e da Comunidade.'],
  cinza: ['#5b6785', '#3d4763', 'Recomeçar, Desfazer e Recados.'],
}
export const ESTADOS = {
  'certo-suave': ['#d7ffb8', 'Fundo da resposta certa.'], 'certo-texto': ['#2b7000', 'Texto sobre certo-suave.'],
  'quase-suave': ['#fff3c4', 'Fundo da resposta que ainda não deu certo. Nunca vermelho.'], 'quase-texto': ['#5c4400', 'Texto sobre quase-suave.'],
  'guardado-suave': ['#dff3ea', 'Fundo do selo Guardado e de Feita.'], 'guardado-texto': ['#005639', 'Texto sobre guardado-suave.'],
  progresso: ['#2fbf71', 'Barra das partes da aula, o que já foi feito.'], estrela: ['#ffc02e', 'Estrela cheia.'], 'estrela-vazia': ['#74829b', 'Contorno da estrela vazia.'],
  veu: ['#5d6880', 'Fundo atrás de janela aberta.'], 'acao-suave': ['#eef3ff', 'Fundo do que está escolhido.'],
}
export const REPO = 'packages/community-kids/src/'
/** Dedé e Debinha crescem com a faixa. Fonte: ../aulas-animadas-2026-12-21/DIRECAO-DE-ARTE.md; desenhos em art/aulas/flat-2d/prototipos. */
export const ELENCO = [
  { id: 'crianca', faixas: ['faisca', 'explorador', 'construtor'], quem: 'Dedé e Debinha crianças', dede: 'Camiseta azul-marinho com estrela', debinha: 'Vestido rosa de gola clara e legging', jeito: 'Gestos grandes e boca aberta de alegria. Brincam junto.' },
  { id: 'inventor', faixas: ['inventor'], quem: 'Dedé e Debinha com 11 anos', dede: 'Camisa vermelha aberta sobre a camiseta', debinha: 'Jaqueta jeans e saia rosa', jeito: 'Mais altos, sem cara de adulto. Montam e testam junto.' },
  { id: 'arquiteto', faixas: ['arquiteto'], quem: 'Dedé e Debinha com 13 anos', dede: 'Moletom azul-marinho com capuz', debinha: 'Cardigã rosa e jeans', jeito: 'Sorriso menor e gesto contido. Planejam e comparam.' },
  { id: 'visionario', faixas: ['visionario'], quem: 'Dedé e Debinha com 16 anos', dede: 'Jaqueta verde-oliva', debinha: 'Blazer rosa e calça escura', jeito: 'Postura de quem apresenta um projeto. Nunca voltam à miniatura de criança.' },
  { id: 'realizador', faixas: ['realizador'], quem: 'André e Débora, adultos', dede: 'Camisa azul-marinho por dentro da calça preta, com cinto', debinha: 'Camisa rosa por dentro da calça azul-marinho, com cinto fino', jeito: 'Adultos em situação de adulto: trabalho, decisão, dúvida prática. Aparecem pouco.' },
]
