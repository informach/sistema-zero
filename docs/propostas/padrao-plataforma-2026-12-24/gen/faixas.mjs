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
  toque: ['--fx-toque', 'Botão, Voltar, Fechar e linha do menu', [68, 58, 52, 50, 44, 44, 40], 1],
  grande: ['--fx-toque-g', 'Botão principal da tela', [84, 70, 62, 58, 52, 48, 44], 1],
  ouvir: ['--fx-ouvir', 'Ouvir e abas', [56, 50, 46, 44, 44, 40, 40]],
  ladrilho: ['--fx-ladrilho', 'Quadrado colorido com ícone', [52, 44, 38, 36, 32, 28, 24], 1],
  icone: ['--fx-icone', 'Ícone dentro do botão', [28, 26, 24, 22, 20, 20, 18]],
  parada: ['--fx-parada', 'Parada do mapa e convite "Continuar"', [96, 84, 76, 72, 64, 60, 56]],
  selo: ['--fx-selo', 'Selo da etapa e baú, na trilha', [112, 96, 88, 84, 76, 72, 68]],
  seloAgora: ['--fx-selo-agora', 'Selo da etapa de agora', [144, 112, 104, 98, 90, 84, 80]],
  linhaTrilha: ['--fx-trilha', 'Distância de uma etapa à outra no caminho', [260, 228, 210, 198, 184, 172, 164]],
  zappy: ['--fx-zappy', 'Zappy ao lado do balão', [118, 100, 84, 72, 60, 48, 0]],
  raio: ['--fx-raio', 'Canto do botão', [22, 18, 16, 15, 14, 12, 10], 1],
  raioCarta: ['--fx-raio-carta', 'Canto do cartão', [28, 26, 24, 22, 20, 16, 12]],
  raioJanela: ['--fx-raio-janela', 'Canto da janela', [36, 32, 28, 26, 22, 18, 14]],
  degrau: ['--fx-relevo', 'Altura do degrau', [5, 5, 4, 4, 4, 2, 0], 1],
  contorno: ['--fx-contorno', 'Espessura da linha', [2, 2, 2, 2, 1.5, 1, 1], 1],
  vao: ['--fx-vao', 'Espaço entre blocos da página', [30, 28, 26, 24, 22, 20, 18]],
  margem: ['--fx-margem', 'Margem da página no computador', [52, 48, 44, 40, 40, 36, 32]],
  menu: ['--fx-menu', 'Largura do menu', [276, 268, 260, 252, 240, 232, 232]],
  janela: ['--fx-janela', 'Largura da janela', [880, 736, 680, 640, 600, 560, 520]],
  titulo: ['--fx-titulo', 'Título da página', [56, 48, 44, 42, 38, 34, 30]],
  secao: ['--fx-secao', 'Título de parte da página', [36, 32, 28, 26, 24, 22, 20]],
  cartao: ['--fx-cartao', 'Nome no cartão', [24, 22, 21, 20, 19, 18, 17]],
  texto: ['--fx-texto', 'Texto', [20, 19, 18, 17, 16, 16, 16]],
  apoio: ['--fx-apoio', 'Texto de apoio', [18, 17, 16, 15, 15, 14, 14]],
  letra: ['--fx-letra', 'Letra do botão', [22, 20, 18, 17, 17, 16, 15]],
  letraG: ['--fx-letra-g', 'Letra do botão principal', [28, 24, 21, 19, 18, 17, 16]],
}
export const med = (k, f) => REGUA[k][2][typeof f === 'number' ? f : FAIXAS.findIndex((x) => x.id === f)]
/** Superfícies: iguais da Faísca ao Arquiteto; mais claras no Visionário; brancas no Realizador (visionario.css e realizador.css). */
const S = (nome, uso, a, v = a, r = v) => ({ nome, uso, v: [a, v, r] })
export const TEMAS = [['jovens', 'Faísca ao Arquiteto'], ['visionario', 'Visionário'], ['realizador', 'Realizador']]
export const SUPERFICIES = [
  S('sz-ground', 'Fundo de toda página.', '#e9eef6', '#f4f6fb', '#ffffff'),
  S('sz-ground-alt', 'Trilho das abas, botão desligado e fundo de pedaço.', '#dde5f0', '#eef1f8', '#f3f5f9'),
  S('sz-surface', 'Cartão, janela, barra e botão branco.', '#ffffff'),
  S('sz-line', 'Linha em volta de cartão, botão branco e campo.', '#d6deea', '#dce2ee', '#e3e7ef'),
  S('sz-card-step', 'Degrau embaixo de tudo o que é branco.', '#b9c6d9', '#c3ccdd', '#e3e7ef'),
  S('sz-ink', 'Texto e ícone sobre sz-surface e sz-ground.', '#0f1a33', '#141b2d', '#111827'),
  S('sz-ink-muted', 'Texto de apoio sobre sz-surface e sz-ground.', '#46536e', '#4a5470', '#4b5563'),
  S('menu', 'Fundo do menu e da barra do celular.', '#121a30', '#121a30', '#121a30'),
  S('menu-ativo', 'Fundo do item aberto no menu.', '#1b2540', '#1b2540', '#1b2540'),
  S('menu-marca', 'Contorno do item aberto no menu.', '#6e9bff', '#6e9bff', '#6e9bff'),
  S('menu-texto', 'Nome dos itens do menu.', '#cbd4e8', '#cbd4e8', '#cbd4e8'),
  S('menu-texto-ativo', 'Nome do item aberto no menu.', '#ffffff', '#ffffff', '#ffffff'),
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
