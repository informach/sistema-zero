/**
 * Computação da Faísca (5 a 6 anos): guardar e achar, procurar pela figura, pintar e contar
 * histórias. A criança ouve o Zappy e toca nas figuras; nenhuma resposta depende de ler.
 */
import {
  type Arquivo,
  arquivo,
  folha,
  type Missao,
  type Pagina,
  type Parada,
  pagina,
  pasta,
  pintar,
  type Regra,
} from '../../../../aulas-interativas-tecnico/computador/missao'

const figura = (id: string, nome: string, art = id, folder = 'pc'): Arquivo =>
  arquivo('imagem', id, nome, '', { art, folder })
const som = (id: string, nome: string, art = id, folder = 'pc'): Arquivo =>
  arquivo('som', id, nome, '', { art, folder })
const naLixeira = (id: string, nome: string, art = id): Arquivo =>
  arquivo('imagem', id, nome, '', { art, folder: 'lixo', from: 'pc' })

/* ══ 1. Guarde o desenho ══ */

/** Cada desenho fora do lugar traz a própria frase; as duas primeiras regras são os enganos. */
const oPassarinho: Missao = {
  nome: 'O passarinho na caixa',
  fala: 'Vamos guardar o passarinho na caixa.',
  dica: 'Procure o bichinho que tem asas.',
  apps: 'Arquivos, Desenho, Ajustes',
  arquivos: [
    pasta('caixa', 'Caixa'),
    figura('passaro', 'Passarinho'),
    figura('peixe', 'Peixe'),
    figura('sapo', 'Sapo'),
    figura('gato', 'Gato'),
  ],
  passos: [
    [
      'Guardar o passarinho',
      'Arquivos',
      'Toque no passarinho. Depois, toque na caixa.',
      'Procure o bichinho que tem asas.',
      'em:passaro:caixa',
    ],
  ],
  faz: ['mover:caixa passaro'],
  confere: [
    ['em:peixe:pc', 'sim', 'Esse é o peixe. Vamos achar o passarinho?'],
    ['em:sapo:pc', 'sim', 'Esse é o sapo. Vamos achar o passarinho?'],
    ['em:gato:pc', 'sim', 'Esse é o gato. Vamos achar o passarinho?'],
    ['em:passaro:caixa', 'sim', 'O passarinho ainda está fora. Toque nele e depois na caixa.'],
  ],
  fim: 'O passarinho está guardado! Agora você sabe onde achar.',
}

const oPeixeNaLixeira: Missao = {
  nome: 'O peixe na lixeira',
  fala: 'Ops! O peixe foi para a lixeira. Vamos buscar e guardar na caixa.',
  dica: 'O que foi para a lixeira ainda dá para buscar.',
  apps: 'Lixeira, Arquivos',
  arquivos: [
    pasta('caixa', 'Caixa'),
    naLixeira('peixe', 'Peixe'),
    figura('sapo', 'Sapo'),
    figura('estrela', 'Estrela'),
  ],
  passos: [
    [
      'Buscar o peixe',
      'Lixeira',
      'Ops! O peixe foi para a lixeira. Toque nele para buscar.',
      'Toque no bichinho que nada.',
      'voltou:peixe',
    ],
    [
      'Guardar o peixe',
      'Arquivos',
      'O peixe voltou! Toque no peixe. Depois, toque na caixa.',
      'Procure o bichinho que nada e leve até a caixa.',
      'em:peixe:caixa',
    ],
  ],
  faz: ['restaurar peixe', 'mover:caixa peixe'],
  confere: [
    ['voltou:peixe', 'sim', 'O peixe está na lixeira. Toque nele para buscar.'],
    ['em:sapo:pc', 'sim', 'Esse é o sapo. Quem estava na lixeira?'],
    ['em:estrela:pc', 'sim', 'Essa é a estrela. Quem estava na lixeira?'],
    ['em:peixe:caixa', 'sim', 'O peixe ainda está fora. Toque nele e depois na caixa.'],
  ],
  fim: 'O peixe voltou e está guardado! Da lixeira ainda dá para buscar.',
}

const oCantoDoPassarinho: Missao = {
  nome: 'O canto do passarinho',
  fala: 'A turma toda quer ouvir o passarinho cantar.',
  dica: 'Primeiro, ache o passarinho. Depois, escolha de onde sai o som.',
  apps: 'Arquivos, Ajustes',
  arquivos: [
    pasta('caixa', 'Caixa'),
    som('passaro', 'Passarinho', 'passaro', 'caixa'),
    figura('peixe', 'Peixe', 'peixe', 'caixa'),
    figura('sapo', 'Sapo', 'sapo', 'caixa'),
    figura('gato', 'Gato', 'gato', 'caixa'),
    figura('foguete', 'Foguete', 'foguete', 'caixa'),
    figura('cachorro', 'Cachorro', 'cachorro', 'caixa'),
  ],
  passos: [
    [
      'Achar o passarinho',
      'Arquivos',
      'Toque na caixa para abrir. Depois, ache o passarinho.',
      'Com a caixa aberta, procure o bichinho que tem asas.',
      'abriu:passaro',
    ],
    [
      'Escolher o som',
      'Ajustes',
      'A turma toda quer ouvir o passarinho. De onde sai o som?',
      'Os fones ficam na orelha de uma criança só.',
      'saida',
    ],
  ],
  faz: ['abrir passaro', 'saida Caixas'],
  confere: [
    ['abriu:passaro', 'sim', 'Abra a caixa e toque no bichinho que tem asas.'],
    [
      'saida',
      'Caixas',
      'Falta escolher de onde sai o som.',
      { Fones: 'Com os fones, só uma criança ouve. A turma toda quer ouvir.' },
    ],
  ],
  fim: 'A turma toda ouviu! Da caixa de som, o som sai para todos.',
}

const bichosEBrinquedos: Missao = {
  nome: 'Bichos e brinquedos',
  fala: 'Vamos guardar os bichos numa caixa e os brinquedos na outra.',
  dica: 'Olhe a figura de cada caixa. Quem combina com ela?',
  apps: 'Arquivos',
  arquivos: [
    pasta('bichos', 'Bichos', { art: 'cachorro' }),
    pasta('brinquedos', 'Brinquedos', { art: 'bola' }),
    figura('sapo', 'Sapo'),
    figura('pipa', 'Pipa'),
    figura('gato', 'Gato'),
    figura('carro', 'Carrinho'),
  ],
  passos: [
    [
      'Guardar os bichos',
      'Arquivos',
      'Os bichos vão na caixa do cachorro. São dois!',
      'Procure quem tem olhos e respira. Toque nele e depois na caixa do cachorro.',
      'em:sapo:bichos + em:gato:bichos',
    ],
    [
      'Guardar os brinquedos',
      'Arquivos',
      'Agora, os brinquedos. Eles vão na caixa da bola.',
      'Toque num brinquedo e depois na caixa da bola.',
      'em:pipa:brinquedos + em:carro:brinquedos',
    ],
  ],
  faz: [
    'mover:bichos sapo',
    'mover:bichos gato',
    'mover:brinquedos pipa',
    'mover:brinquedos carro',
  ],
  confere: [
    ['em:sapo:bichos', 'sim', 'E o sapo? Ele é bicho ou brinquedo?'],
    ['em:gato:bichos', 'sim', 'E o gato? Ele é bicho ou brinquedo?'],
    ['em:pipa:brinquedos', 'sim', 'E a pipa? Ela é bicho ou brinquedo?'],
    ['em:carro:brinquedos', 'sim', 'E o carrinho? Ele é bicho ou brinquedo?'],
  ],
  fim: 'Bichos com bichos, brinquedos com brinquedos! Assim fica fácil achar.',
}

const aCaixaTrocada: Missao = {
  nome: 'Quem entrou na caixa errada?',
  fala: 'Um bicho entrou na caixa das frutas! Vamos levar o bicho para a caixa dele.',
  dica: 'Abra a caixa da maçã e procure quem não é fruta.',
  apps: 'Arquivos',
  arquivos: [
    pasta('frutas', 'Frutas', { art: 'maca' }),
    pasta('bichos', 'Bichos', { art: 'gato' }),
    figura('banana', 'Banana', 'banana', 'frutas'),
    figura('sapo', 'Sapo', 'sapo', 'frutas'),
    figura('uva', 'Uva', 'uva', 'frutas'),
    figura('melancia', 'Melancia', 'melancia', 'frutas'),
    figura('peixe', 'Peixe', 'peixe', 'bichos'),
  ],
  passos: [
    [
      'Achar o bicho',
      'Arquivos',
      'Toque na caixa da maçã para abrir. Quem não é fruta?',
      'Olhe uma figura de cada vez. Dá para comer?',
      'abriu:sapo',
    ],
    [
      'Tirar o sapo da caixa',
      'Arquivos',
      'Achou! Agora, toque em Tirar da caixa.',
      'O botão Tirar da caixa fica no alto.',
      'moveu:sapo',
    ],
    [
      'Guardar o sapo',
      'Arquivos',
      'Toque no sapo. Depois, toque na caixa do gato.',
      'O gato é um bicho. O sapo combina com ele.',
      'em:sapo:bichos',
    ],
  ],
  faz: ['abrir sapo', 'mover:pc sapo', 'mover:bichos sapo'],
  confere: [
    ['em:banana:frutas', 'sim', 'A banana é uma fruta. Ela mora na caixa da maçã.'],
    ['em:uva:frutas', 'sim', 'A uva é uma fruta. Ela mora na caixa da maçã.'],
    ['em:melancia:frutas', 'sim', 'A melancia é uma fruta. Ela mora na caixa da maçã.'],
    ['em:sapo:bichos', 'sim', 'O sapo ainda não chegou na caixa do gato.'],
  ],
  fim: 'O sapo está com os bichos, e as frutas, com as frutas. Tudo no lugar!',
}

const asFigurasDoCeu: Missao = {
  nome: 'As figuras do céu',
  fala: 'Debinha vai fazer um céu. Busque na lixeira só as figuras do céu.',
  dica: 'Pense no que você vê quando olha para cima, de noite.',
  apps: 'Lixeira',
  arquivos: [
    naLixeira('bola', 'Bola'),
    naLixeira('lua', 'Lua'),
    naLixeira('peixe', 'Peixe'),
    naLixeira('estrela', 'Estrela'),
    naLixeira('livro', 'Livro'),
  ],
  passos: [
    [
      'Buscar as figuras do céu',
      'Lixeira',
      'São duas figuras do céu. Toque nelas para buscar.',
      'Quais brilham lá no alto, de noite?',
      'voltou:lua + voltou:estrela',
    ],
  ],
  faz: ['restaurar lua', 'restaurar estrela'],
  confere: [
    ['em:peixe:lixo', 'sim', 'O peixe vive na água. Recomece e busque só as figuras do céu.'],
    ['em:bola:lixo', 'sim', 'A bola fica no chão. Recomece e busque só as figuras do céu.'],
    ['em:livro:lixo', 'sim', 'O livro fica na estante. Recomece e busque só as figuras do céu.'],
    ['voltou:lua', 'sim', 'Falta uma figura do céu. Ela brilha de noite e é bem grande.'],
    ['voltou:estrela', 'sim', 'Falta uma figura do céu. Ela tem pontas e brilha.'],
  ],
  fim: 'A lua e a estrela voltaram! Você escolheu só o que Debinha precisava.',
}

const quemVoaQuemNada: Missao = {
  nome: 'Quem voa, quem nada, quem anda',
  fala: 'Cada bicho tem um jeito de ir. Guarde cada um na caixa que combina.',
  dica: 'Olhe o corpo do bicho: ele tem asas, nadadeiras ou patas?',
  apps: 'Arquivos',
  arquivos: [
    pasta('ceu', 'Voa', { art: 'nuvem' }),
    pasta('agua', 'Nada', { art: 'barco' }),
    pasta('chao', 'Anda', { art: 'arvore' }),
    figura('ovelha', 'Ovelha'),
    figura('borboleta', 'Borboleta'),
    figura('peixe', 'Peixe'),
    figura('passaro', 'Passarinho'),
    figura('cachorro', 'Cachorro'),
  ],
  passos: [
    [
      'Guardar quem voa',
      'Arquivos',
      'Quem voa vai na caixa da nuvem. São dois bichos.',
      'Procure os bichos que têm asas.',
      'em:borboleta:ceu + em:passaro:ceu',
    ],
    [
      'Guardar quem nada',
      'Arquivos',
      'Quem nada vai na caixa do barco. É um bicho só.',
      'Procure o bicho que vive dentro da água.',
      'em:peixe:agua',
    ],
    [
      'Guardar quem anda',
      'Arquivos',
      'Quem anda no chão vai na caixa da árvore. São dois.',
      'Procure os bichos que têm quatro patas.',
      'em:ovelha:chao + em:cachorro:chao',
    ],
  ],
  faz: [
    'mover:ceu borboleta',
    'mover:ceu passaro',
    'mover:agua peixe',
    'mover:chao ovelha',
    'mover:chao cachorro',
  ],
  confere: [
    ['em:borboleta:ceu', 'sim', 'Olhe a borboleta. Para que servem as asas dela?'],
    ['em:passaro:ceu', 'sim', 'Olhe o passarinho. Para que servem as asas dele?'],
    ['em:peixe:agua', 'sim', 'Olhe o peixe. Onde ele vive?'],
    ['em:ovelha:chao', 'sim', 'Olhe a ovelha. Ela tem asas ou patas?'],
    ['em:cachorro:chao', 'sim', 'Olhe o cachorro. Ele tem asas ou patas?'],
  ],
  fim: 'Três caixas, três jeitos de ir. Você olhou o corpo de cada bicho!',
}

const semAcordarOGato: Missao = {
  nome: 'Sem acordar o gato',
  fala: 'O gato está dormindo. Dedé quer ouvir o violão sem acordar o gato.',
  dica: 'Primeiro, guarde e toque o violão. Depois, pense em quem vai ouvir.',
  apps: 'Arquivos, Ajustes',
  arquivos: [
    pasta('musica', 'Música', { art: 'nota' }),
    pasta('bichos', 'Bichos', { art: 'cachorro' }),
    som('violao', 'Violão'),
    figura('gato', 'Gato'),
    som('tambor', 'Tambor', 'tambor', 'musica'),
  ],
  passos: [
    [
      'Guardar o violão',
      'Arquivos',
      'Toque no violão. Depois, toque na caixa da música.',
      'A caixa da música tem uma nota desenhada.',
      'moveu:violao',
    ],
    [
      'Tocar o violão',
      'Arquivos',
      'Abra a caixa da música e toque no violão para ouvir.',
      'Toque na caixa da nota. Lá dentro tem dois sons.',
      'abriu:violao',
    ],
    [
      'Escolher o som',
      'Ajustes',
      'O gato continua dormindo. De onde sai o som?',
      'A caixa de som faz barulho para todos, até para o gato.',
      'saida',
    ],
  ],
  faz: ['mover:musica violao', 'abrir violao', 'saida Fones'],
  confere: [
    ['em:violao:musica', 'sim', 'O violão faz música. Guarde na caixa que tem a nota.'],
    ['em:gato:pc', 'sim', 'O gato está dormindo. Deixe o gato quietinho no lugar dele.'],
    ['abriu:violao', 'sim', 'Abra a caixa da nota e toque no violão para ouvir.'],
    [
      'saida',
      'Fones',
      'Falta escolher de onde sai o som.',
      { Caixas: 'A caixa de som é para todos. O gato vai acordar!' },
    ],
  ],
  fim: 'O gato nem acordou! Com os fones, só Dedé ouviu.',
}

const aCaixaDaFesta: Missao = {
  nome: 'A caixa da festa',
  fala: 'A caixa da festa está uma bagunça! Vamos arrumar.',
  dica: 'Busque o que falta e tire quem não é da festa.',
  apps: 'Lixeira, Arquivos',
  arquivos: [
    pasta('festa', 'Festa', { art: 'bolo' }),
    pasta('escola', 'Escola', { art: 'mochila' }),
    naLixeira('presente', 'Presente'),
    figura('sorvete', 'Sorvete', 'sorvete', 'festa'),
    figura('lapis', 'Lápis', 'lapis', 'festa'),
    figura('pirulito', 'Pirulito', 'pirulito', 'festa'),
    figura('caderno', 'Caderno', 'caderno', 'escola'),
  ],
  passos: [
    [
      'Buscar o presente',
      'Lixeira',
      'O presente caiu na lixeira. Toque nele para buscar.',
      'Procure a figura que tem um laço.',
      'voltou:presente',
    ],
    [
      'Guardar o presente',
      'Arquivos',
      'Agora, guarde o presente na caixa da festa.',
      'A caixa da festa tem um bolo desenhado.',
      'moveu:presente',
    ],
    [
      'Tirar quem não é da festa',
      'Arquivos',
      'Abra a caixa da festa. Tire o que é da escola.',
      'Toque na figura que serve para escrever. Depois, toque em Tirar da caixa.',
      'moveu:lapis',
    ],
    [
      'Guardar na caixa da escola',
      'Arquivos',
      'Toque no lápis. Depois, toque na caixa da mochila.',
      'O lápis vai para a escola dentro da mochila.',
      'em:lapis:escola',
    ],
  ],
  faz: [
    'restaurar presente',
    'mover:festa presente',
    'abrir lapis',
    'mover:pc lapis',
    'mover:escola lapis',
  ],
  confere: [
    ['voltou:presente', 'sim', 'O presente está na lixeira. Vá buscar!'],
    ['em:presente:festa', 'sim', 'O presente é da festa. Guarde na caixa do bolo.'],
    ['em:sorvete:festa', 'sim', 'O sorvete é da festa. Ele fica na caixa do bolo.'],
    ['em:pirulito:festa', 'sim', 'O pirulito é da festa. Ele fica na caixa do bolo.'],
    ['em:lapis:escola', 'sim', 'Alguém da escola ficou no lugar errado. Serve para escrever!'],
  ],
  fim: 'Você buscou, guardou e arrumou. A caixa da festa ficou pronta!',
}

/* ══ 2. Ache a figura ══ */

/** Um resultado da busca: a figura que aparece e as palavras que o acham. */
const achado = (id: string, titulo: string, art: string, tags: string): Pagina =>
  pagina(id, titulo, ['Zappy', 'Hoje'], titulo, 'zappy', tags, { art })
const palavra = (nome: string, art: string) => ({ nome, art })

const procurar = (m: {
  nome: string
  fala: string
  dica: string
  palavras: { nome: string; art: string }[]
  paginas: Pagina[]
  /** O título e a fala de cada passo, a palavra certa, a figura certa e os enganos. */
  busca: { titulo: string; fala: string; dica: string; certa: string; erros: Regra[3] }
  escolha: { titulo: string; fala: string; dica: string; certa: string; erros: Regra[3] }
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Navegador',
  palavras: m.palavras,
  paginas: m.paginas,
  passos: [
    [m.busca.titulo, 'Navegador', m.busca.fala, m.busca.dica, `busca=${m.busca.certa}`],
    [m.escolha.titulo, 'Navegador', m.escolha.fala, m.escolha.dica, 'pagina'],
  ],
  faz: [`busca ${m.busca.certa}`, `pagina ${m.escolha.certa}`],
  confere: [
    ['busca', m.busca.certa, m.busca.dica, m.busca.erros],
    ['pagina', m.escolha.certa, m.escolha.dica, m.escolha.erros],
  ],
  fim: m.fim,
})

const oPeixe = procurar({
  nome: 'Onde está o peixe?',
  fala: 'Vamos procurar o peixe.',
  dica: 'Toque na figura do que você quer achar.',
  palavras: [
    palavra('Passarinho', 'passaro'),
    palavra('Peixe', 'peixe'),
    palavra('Foguete', 'foguete'),
  ],
  paginas: [
    achado('barco', 'Barco de pescar peixe', 'barco', 'peixe agua'),
    achado('peixe', 'Peixe', 'peixe', 'peixe'),
    achado('tartaruga', 'Tartaruga, amiga do peixe', 'tartaruga', 'peixe mar'),
    achado('passaro', 'Passarinho', 'passaro', 'passarinho'),
    achado('ninho', 'Árvore do passarinho', 'arvore', 'passarinho'),
    achado('foguete', 'Foguete', 'foguete', 'foguete'),
    achado('lua', 'Lua, lugar do foguete', 'lua', 'foguete'),
  ],
  busca: {
    titulo: 'Procurar o peixe',
    fala: 'Vamos procurar o peixe. Toque na figura dele.',
    dica: 'Qual das três figuras nada?',
    certa: 'Peixe',
    erros: {
      Passarinho: 'Você procurou o passarinho. Vamos procurar o peixe?',
      Foguete: 'Você procurou o foguete. Vamos procurar o peixe?',
    },
  },
  escolha: {
    titulo: 'Escolher o peixe',
    fala: 'Apareceram três figuras. Em qual está o peixe?',
    dica: 'As três são da água. Só uma é o peixe.',
    certa: 'peixe',
    erros: {
      barco: 'Esse é o barco. Olhe as outras figuras.',
      tartaruga: 'Essa é a tartaruga. Olhe as outras figuras.',
    },
  },
  fim: 'Você achou o peixe! Quem procura vê muita coisa e escolhe a certa.',
})

const oGatoDaDebinha = procurar({
  nome: 'O bicho que mia',
  fala: 'Debinha quer ver um bicho que faz miau. Vamos procurar?',
  dica: 'Pense em quem faz miau.',
  palavras: [
    palavra('Cachorro', 'cachorro'),
    palavra('Sapo', 'sapo'),
    palavra('Gato', 'gato'),
    palavra('Ovelha', 'ovelha'),
  ],
  paginas: [
    achado('leite', 'Leite do gato', 'leite', 'gato'),
    achado('gato', 'Gato', 'gato', 'gato'),
    achado('casa', 'Casa do gato', 'casa', 'gato'),
    achado('cachorro', 'Cachorro', 'cachorro', 'cachorro'),
    achado('bola', 'Bola do cachorro', 'bola', 'cachorro'),
    achado('sapo', 'Sapo', 'sapo', 'sapo'),
    achado('ovelha', 'Ovelha', 'ovelha', 'ovelha'),
  ],
  busca: {
    titulo: 'Procurar quem mia',
    fala: 'Debinha quer ver um bicho que faz miau. Quem é?',
    dica: 'O cachorro faz au, au. E miau, quem faz?',
    certa: 'Gato',
    erros: {
      Cachorro: 'O cachorro faz au, au. Quem faz miau?',
      Sapo: 'O sapo faz croc, croc. Quem faz miau?',
      Ovelha: 'A ovelha faz mé, mé. Quem faz miau?',
    },
  },
  escolha: {
    titulo: 'Escolher o bicho',
    fala: 'Olhe o que apareceu. Em qual figura está o bicho?',
    dica: 'Procure a figura que tem olhos e bigode.',
    certa: 'gato',
    erros: {
      leite: 'Esse é o leite. Debinha quer ver o bicho.',
      casa: 'Essa é a casa. Debinha quer ver o bicho.',
    },
  },
  fim: 'Miau! Você pensou no som do bicho e achou a figura certa.',
})

const oQueAndaNaAgua = procurar({
  nome: 'O que anda na água?',
  fala: 'Dedé quer ir passear na água. O que leva Dedé?',
  dica: 'Pense no que anda por cima da água com gente dentro.',
  palavras: [
    palavra('Carro', 'carro'),
    palavra('Barco', 'barco'),
    palavra('Bicicleta', 'bicicleta'),
    palavra('Ônibus', 'onibus'),
  ],
  paginas: [
    achado('ponte', 'Ponte do barco', 'ponte', 'barco'),
    achado('peixe', 'Peixe perto do barco', 'peixe', 'barco'),
    achado('barco', 'Barco', 'barco', 'barco'),
    achado('carro', 'Carro', 'carro', 'carro'),
    achado('casa', 'Casa do carro', 'casa', 'carro'),
    achado('bicicleta', 'Bicicleta', 'bicicleta', 'bicicleta'),
    achado('capacete', 'Capacete da bicicleta', 'capacete', 'bicicleta'),
    achado('onibus', 'Ônibus', 'onibus', 'onibus'),
    achado('mochila', 'Mochila no ônibus', 'mochila', 'onibus'),
  ],
  busca: {
    titulo: 'Procurar o que anda na água',
    fala: 'Dedé quer passear na água. Que figura vamos procurar?',
    dica: 'Três delas têm rodas e andam na rua.',
    certa: 'Barco',
    erros: {
      Carro: 'O carro anda na rua. O que anda na água?',
      Bicicleta: 'A bicicleta anda na rua. O que anda na água?',
      Ônibus: 'O ônibus anda na rua. O que anda na água?',
    },
  },
  escolha: {
    titulo: 'Escolher o passeio',
    fala: 'As três figuras são da água. Qual delas leva Dedé?',
    dica: 'Qual delas tem lugar para uma pessoa sentar?',
    certa: 'barco',
    erros: {
      ponte: 'A ponte fica parada. Qual delas leva Dedé pela água?',
      peixe: 'O peixe nada, mas não leva gente. Qual delas leva Dedé?',
    },
  },
  fim: 'O barco leva Dedé! Você pensou no que ele queria antes de procurar.',
})

const quemBrincaComABola = procurar({
  nome: 'Quem brinca com a bola?',
  fala: 'A bola tem um amigo que brinca com ela. Vamos descobrir quem é?',
  dica: 'Procure a bola e olhe tudo o que apareceu.',
  palavras: [palavra('Bola', 'bola'), palavra('Livro', 'livro'), palavra('Flor', 'flor')],
  paginas: [
    achado('bola', 'Bola', 'bola', 'bola'),
    achado('caixa', 'Caixa da bola', 'caixa', 'bola'),
    achado('cachorro', 'Cachorro que brinca com a bola', 'cachorro', 'bola'),
    achado('livro', 'Livro', 'livro', 'livro'),
    achado('caderno', 'Caderno perto do livro', 'caderno', 'livro'),
    achado('flor', 'Flor', 'flor', 'flor'),
    achado('borboleta', 'Borboleta na flor', 'borboleta', 'flor'),
  ],
  busca: {
    titulo: 'Procurar a bola',
    fala: 'Quem brinca com a bola? Primeiro, procure a bola.',
    dica: 'Toque na figura redonda.',
    certa: 'Bola',
    erros: {
      Livro: 'Você procurou o livro. Queremos saber da bola.',
      Flor: 'Você procurou a flor. Queremos saber da bola.',
    },
  },
  escolha: {
    titulo: 'Descobrir o amigo',
    fala: 'Olhe o que apareceu. Quem corre atrás da bola?',
    dica: 'Procure quem tem patas para correr.',
    certa: 'cachorro',
    erros: {
      bola: 'Essa é a bola. Quem corre atrás dela?',
      caixa: 'A caixa só guarda a bola. Quem corre atrás dela?',
    },
  },
  fim: 'É o cachorro! Procurar a bola mostrou o amigo dela também.',
})

const oQueNasceDaSemente = procurar({
  nome: 'O que nasce da semente?',
  fala: 'Dedé achou uma semente. O que vai nascer dela?',
  dica: 'Procure a semente e olhe o que apareceu.',
  palavras: [
    palavra('Tijolo', 'tijolo'),
    palavra('Semente', 'semente'),
    palavra('Bola', 'bola'),
    palavra('Livro', 'livro'),
  ],
  paginas: [
    achado('semente', 'Semente', 'semente', 'semente'),
    achado('agua', 'Água para a semente', 'torneira', 'semente'),
    achado('flor', 'Da semente nasce a flor', 'flor', 'semente'),
    achado('casa', 'Casa de tijolo', 'casa', 'tijolo'),
    achado('tijolo', 'Tijolo', 'tijolo', 'tijolo'),
    achado('bola', 'Bola', 'bola', 'bola'),
    achado('livro', 'Livro', 'livro', 'livro'),
  ],
  busca: {
    titulo: 'Procurar a semente',
    fala: 'Dedé achou uma semente na terra. Procure a figura dela.',
    dica: 'A semente fica dentro da terra, bem pequena.',
    certa: 'Semente',
    erros: {
      Tijolo: 'Esse é o tijolo. A semente é bem pequena.',
      Bola: 'Essa é a bola. A semente fica na terra.',
      Livro: 'Esse é o livro. A semente fica na terra.',
    },
  },
  escolha: {
    titulo: 'Descobrir o que nasce',
    fala: 'A semente bebe água e cresce. O que nasce dela?',
    dica: 'Procure a figura que tem folhas verdes.',
    certa: 'flor',
    erros: {
      semente: 'Essa é a semente. O que nasce dela?',
      agua: 'A água ajuda a semente. O que nasce dela?',
    },
  },
  fim: 'Da semente nasce a flor! Você procurou e descobriu uma coisa nova.',
})

const umDiaDeChuva = procurar({
  nome: 'Um dia de chuva',
  fala: 'Está chovendo, e Debinha precisa sair. O que protege a cabeça dela?',
  dica: 'Pense em como está o dia lá fora.',
  palavras: [
    palavra('Sol', 'sol'),
    palavra('Lua', 'lua'),
    palavra('Chuva', 'chuva'),
    palavra('Vento', 'vento'),
  ],
  paginas: [
    achado('bota', 'Bota para o dia de chuva', 'bota', 'chuva'),
    achado('nuvem-cinza', 'Nuvem de chuva', 'nuvem', 'chuva'),
    achado('guarda', 'Guarda-chuva', 'guardachuva', 'chuva'),
    achado('sorvete', 'Sorvete no dia de sol', 'sorvete', 'sol'),
    achado('sol', 'Sol', 'sol', 'sol'),
    achado('lua', 'Lua', 'lua', 'lua'),
    achado('estrela', 'Estrela perto da lua', 'estrela', 'lua'),
    achado('pipa', 'Pipa no vento', 'pipa', 'vento'),
    achado('folha', 'Árvore no vento', 'arvore', 'vento'),
  ],
  busca: {
    titulo: 'Procurar o tempo de hoje',
    fala: 'Está chovendo lá fora. Que figura mostra o dia de hoje?',
    dica: 'Procure a figura que tem gotas de água.',
    certa: 'Chuva',
    erros: {
      Sol: 'Esse é o dia de sol. Hoje tem água caindo do céu.',
      Lua: 'Essa é a lua, da noite. Hoje tem água caindo do céu.',
      Vento: 'Esse é o vento. Hoje tem água caindo do céu.',
    },
  },
  escolha: {
    titulo: 'Escolher o que protege',
    fala: 'O que Debinha abre em cima da cabeça?',
    dica: 'Uma das figuras protege os pés. Outra protege a cabeça.',
    certa: 'guarda',
    erros: {
      bota: 'A bota protege os pés. E a cabeça?',
      'nuvem-cinza': 'É da nuvem que cai a chuva. O que protege a cabeça?',
    },
  },
  fim: 'Debinha saiu com o guarda-chuva! Você olhou o dia antes de procurar.',
})

/** Duas buscas na mesma missão: a segunda depende do que a primeira mostrou. */
const duasBuscas = (m: {
  nome: string
  fala: string
  dica: string
  palavras: { nome: string; art: string }[]
  paginas: Pagina[]
  passos: { titulo: string; fala: string; dica: string; busca: string; figura: string }[]
  confere?: Regra[]
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Navegador',
  palavras: m.palavras,
  paginas: m.paginas,
  passos: m.passos.map((p) => [p.titulo, 'Navegador', p.fala, p.dica, `viu:${p.figura}`]),
  faz: m.passos.flatMap((p) => [`busca ${p.busca}`, `pagina ${p.figura}`]),
  confere: [
    ...m.passos.map((p): Regra => [`viu:${p.figura}`, 'sim', p.dica]),
    ...(m.confere ?? []),
  ],
  fim: m.fim,
})

const duasFigurasParaOCartaz = duasBuscas({
  nome: 'Duas figuras para o cartaz',
  fala: 'O cartaz da turma precisa de dois bichos: um que voa e um que nada.',
  dica: 'Procure um bicho de cada vez.',
  palavras: [
    palavra('Cachorro', 'cachorro'),
    palavra('Borboleta', 'borboleta'),
    palavra('Ovelha', 'ovelha'),
    palavra('Peixe', 'peixe'),
  ],
  paginas: [
    achado('jardim', 'Flor da borboleta', 'flor', 'borboleta'),
    achado('borboleta', 'Borboleta', 'borboleta', 'borboleta'),
    achado('barco', 'Barco perto do peixe', 'barco', 'peixe'),
    achado('peixe', 'Peixe', 'peixe', 'peixe'),
    achado('cachorro', 'Cachorro', 'cachorro', 'cachorro'),
    achado('ovelha', 'Ovelha', 'ovelha', 'ovelha'),
  ],
  passos: [
    {
      titulo: 'Achar quem voa',
      fala: 'Primeiro, o bicho que voa. Procure e toque nele.',
      dica: 'Falta o bicho que voa. Procure quem tem asas coloridas.',
      busca: 'Borboleta',
      figura: 'borboleta',
    },
    {
      titulo: 'Achar quem nada',
      fala: 'Agora, o bicho que nada. Procure e toque nele.',
      dica: 'Falta o bicho que nada. Procure quem vive na água.',
      busca: 'Peixe',
      figura: 'peixe',
    },
  ],
  fim: 'O cartaz ganhou a borboleta e o peixe! Foram duas procuras, uma de cada vez.',
})

const deOndeVemAPipoca = duasBuscas({
  nome: 'De onde vem a pipoca?',
  fala: 'De que é feita a pipoca? E onde isso nasce? Vamos descobrir.',
  dica: 'O que você achar primeiro ajuda a procurar de novo.',
  palavras: [
    palavra('Queijo', 'queijo'),
    palavra('Pipoca', 'pipoca'),
    palavra('Milho', 'milho'),
    palavra('Suco', 'suco'),
  ],
  paginas: [
    achado('pipoca', 'Pipoca quentinha', 'pipoca', 'pipoca'),
    achado('grao', 'A pipoca é feita de grão', 'milho', 'pipoca'),
    achado('festa', 'Festa com pipoca', 'presente', 'pipoca'),
    achado('espiga', 'Milho', 'milho', 'milho'),
    achado('horta', 'Horta de milho', 'horta', 'milho'),
    achado('mercado', 'Mercado de milho', 'mercado', 'milho'),
    achado('queijo', 'Queijo', 'queijo', 'queijo'),
    achado('leite', 'Leite do queijo', 'leite', 'queijo'),
    achado('suco', 'Suco', 'suco', 'suco'),
  ],
  passos: [
    {
      titulo: 'Achar de que ela é feita',
      fala: 'Procure a pipoca. Depois, toque no que vira pipoca na panela.',
      dica: 'Procure a pipoca e olhe a figura amarela, cheia de grãos.',
      busca: 'Pipoca',
      figura: 'grao',
    },
    {
      titulo: 'Achar onde ele nasce',
      fala: 'É o milho! Agora, procure o milho e veja onde ele nasce.',
      dica: 'Procure o milho. Ele nasce na terra, em filas.',
      busca: 'Milho',
      figura: 'horta',
    },
  ],
  confere: [
    [
      'pagina',
      'horta',
      'Toque na figura do lugar onde o milho nasce.',
      {
        mercado: 'No mercado, o milho já foi colhido. Onde ele nasce?',
        espiga: 'Esse é o milho. Onde ele nasce?',
      },
    ],
  ],
  fim: 'A pipoca vem do milho, e o milho nasce na horta. Uma procura levou à outra!',
})

const aAdivinhaDoCeu = duasBuscas({
  nome: 'A adivinha do céu',
  fala: 'É redonda, brilha de noite e muda de forma. O que é, o que é?',
  dica: 'Olhe para o céu da noite.',
  palavras: [
    palavra('Sol', 'sol'),
    palavra('Bola', 'bola'),
    palavra('Lua', 'lua'),
    palavra('Estrela', 'estrela'),
  ],
  paginas: [
    achado('lua', 'Lua', 'lua', 'lua'),
    achado('viagem', 'Viagem até a lua', 'foguete', 'lua'),
    achado('crateras', 'Buraco na lua', 'cratera', 'lua'),
    achado('sol', 'Sol', 'sol', 'sol'),
    achado('dia', 'Praça num dia de sol', 'praca', 'sol'),
    achado('bola', 'Bola', 'bola', 'bola'),
    achado('estrela', 'Estrela', 'estrela', 'estrela'),
  ],
  passos: [
    {
      titulo: 'Achar a resposta',
      fala: 'É redonda, brilha de noite e muda de forma. Procure e toque nela.',
      dica: 'O sol brilha de dia. Quem é redonda e brilha de noite?',
      busca: 'Lua',
      figura: 'lua',
    },
    {
      titulo: 'Achar quem viaja até lá',
      fala: 'É a lua! Agora, toque em quem viaja até lá.',
      dica: 'Procure o que sobe bem alto e sai soltando fogo.',
      busca: 'Lua',
      figura: 'viagem',
    },
  ],
  confere: [
    [
      'pagina',
      'viagem',
      'Toque em quem viaja até a lua.',
      {
        lua: 'Essa é a lua. Quem viaja até ela?',
        crateras: 'Esse é um buraco da lua. Quem viaja até lá?',
      },
    ],
  ],
  fim: 'É a lua, e o foguete viaja até lá! Você juntou as três pistas.',
})

/* ══ 3. Pinte e guarde ══ */

const FLOR = folha('010010', '111111', '112211', '112211', '011110', '003300')
const FLOR_SEM_PARTE = folha('010010', '111111', '112211', '112211', '000000', '003300')
const aFlor: Missao = {
  nome: 'A flor amarela',
  fala: 'Pinte igual à flor. Falta uma parte amarela.',
  dica: 'Compare as duas flores, uma fileira de cada vez.',
  apps: 'Desenho',
  desenho: {
    colors: ['amarelo', 'vermelho', 'verde'],
    size: 6,
    model: FLOR,
    start: FLOR_SEM_PARTE,
  },
  passos: [
    [
      'Pintar a flor',
      'Desenho',
      'Pinte igual à flor. Falta uma parte amarela.',
      'Olhe a fileira em cima do cabinho verde.',
      'igual',
    ],
  ],
  faz: pintar(FLOR_SEM_PARTE, FLOR),
  confere: [['igual', 'sim', 'As duas flores ainda são diferentes. Olhe fileira por fileira.']],
  fim: 'As duas flores estão iguais! Cada quadradinho faz uma parte do desenho.',
}

const CASA = folha('001100', '011110', '111111', '022220', '023320', '023320')
const CASA_SEM_PARTE = folha('000000', '011110', '111111', '022220', '020020', '020020')
const aCasa: Missao = {
  nome: 'A casa sem porta',
  fala: 'Pinte igual à casa. Falta a porta azul e a ponta do telhado.',
  dica: 'Escolha a cor antes de tocar no quadradinho.',
  apps: 'Desenho',
  desenho: {
    colors: ['vermelho', 'amarelo', 'azul'],
    size: 6,
    model: CASA,
    start: CASA_SEM_PARTE,
  },
  passos: [
    [
      'Pintar a casa',
      'Desenho',
      'Falta a porta azul e a ponta do telhado. Pinte igual à casa.',
      'A porta fica embaixo. A ponta do telhado fica bem no alto.',
      'igual',
    ],
  ],
  faz: pintar(CASA_SEM_PARTE, CASA),
  confere: [['igual', 'sim', 'As duas casas ainda são diferentes. Olhe a porta e o telhado.']],
  fim: 'A casa ganhou porta e telhado! Você trocou de cor na hora certa.',
}

const historia = (m: {
  nome: string
  fala: string
  dica: string
  /** Na ordem em que as figuras aparecem embaixo. */
  quadros: { nome: string; art: string }[]
  /** Para cada quadro da história: a figura certa, a fala do passo e a dica de quem errou. */
  ordem: { figura: number; titulo: string; fala: string; dica: string; erro: string }[]
  /** Um passo só para montar tudo, quando a criança descobre a ordem inteira. */
  tudo?: { titulo: string; fala: string; dica: string }
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: m.dica,
  apps: 'Slides',
  painel: { tipo: 'historia', quadros: m.quadros },
  passos: [
    ...(m.tudo
      ? [
          [
            m.tudo.titulo,
            'Slides',
            m.tudo.fala,
            m.tudo.dica,
            m.ordem.map((_, n) => `quadro:${n}`).join(' + '),
          ] as const,
        ]
      : m.ordem.map((q, n) => [q.titulo, 'Slides', q.fala, q.dica, `quadro:${n}`] as const)),
    [
      'Ver a história',
      'Slides',
      'A história está montada. Toque em Ver a história.',
      'O botão Ver a história fica embaixo.',
      'apresentar',
    ] as const,
  ].map((p) => [...p]) as Missao['passos'],
  faz: [...m.ordem.map((q, n) => `quadro:${n} ${q.figura}`), 'apresentar historia'],
  confere: [
    ...m.ordem.map((q, n): Regra => [`quadro:${n}`, String(q.figura), q.erro]),
    ['apresentar', 'sim', 'Falta ver a história. Toque em Ver a história.'],
  ],
  fim: m.fim,
})

const daSementeAFlor = historia({
  nome: 'Da semente à flor',
  fala: 'Vamos contar a história da flor em dois quadros.',
  dica: 'Pense no que vem antes e no que vem depois.',
  quadros: [
    { nome: 'Flor', art: 'flor' },
    { nome: 'Semente', art: 'semente' },
  ],
  ordem: [
    {
      figura: 1,
      titulo: 'Começar a história',
      fala: 'O que aconteceu primeiro? Ponha a figura no quadro 1.',
      dica: 'Toque na figura. Depois, toque no quadro 1.',
      erro: 'Olhe o quadro 1. A flor já nasce grande assim?',
    },
    {
      figura: 0,
      titulo: 'Terminar a história',
      fala: 'E depois? Ponha a outra figura no quadro 2.',
      dica: 'Toque na figura que sobrou. Depois, toque no quadro 2.',
      erro: 'Olhe o quadro 2. O que nasce depois?',
    },
  ],
  fim: 'Primeiro, a semente. Depois, a flor!',
})

const BORBOLETA = folha('110011', '121121', '013310', '013310', '121121', '110011')
const BORBOLETA_COM_UMA_ASA = folha('110000', '121100', '013300', '013300', '121100', '110000')
const aAsaQueFalta: Missao = {
  nome: 'A asa que falta',
  fala: 'A borboleta tem duas asas iguais. Pinte a asa que falta.',
  dica: 'Olhe a asa pronta e faça a outra virada para o outro lado.',
  apps: 'Desenho',
  desenho: { colors: ['roxo', 'amarelo', 'azul'], size: 6, start: BORBOLETA_COM_UMA_ASA },
  passos: [
    [
      'Pintar a outra asa',
      'Desenho',
      'As duas asas são iguais. Pinte a asa que falta.',
      'Conte os quadradinhos da asa pronta, fileira por fileira.',
      `rascunho:Desenho=${BORBOLETA}`,
    ],
  ],
  faz: pintar(BORBOLETA_COM_UMA_ASA, BORBOLETA),
  confere: [
    [
      'rascunho:Desenho',
      BORBOLETA,
      'As asas ainda não estão iguais. Compare a primeira fileira de um lado e do outro.',
    ],
  ],
  fim: 'A borboleta pode voar! Um lado ficou igual ao outro, como no espelho.',
}

const FILAS = folha('000000', '121212', '000000', '000000', '112112', '000000')
const FILAS_NO_COMECO = folha('000000', '121000', '000000', '000000', '112000', '000000')
const aFilaDeCores: Missao = {
  nome: 'A fila de cores',
  fala: 'As cores seguem uma ordem que se repete. Continue as duas filas.',
  dica: 'Fale as cores em voz alta: a ordem aparece.',
  apps: 'Desenho',
  desenho: { colors: ['amarelo', 'azul'], size: 6, start: FILAS_NO_COMECO },
  passos: [
    [
      'Continuar as filas',
      'Desenho',
      'Fale as cores de cada fila. Que cor vem agora? Pinte até o fim.',
      'Na fila de cima: amarelo, azul, amarelo. E depois?',
      `rascunho:Desenho=${FILAS}`,
    ],
  ],
  faz: pintar(FILAS_NO_COMECO, FILAS),
  confere: [
    ['rascunho:Desenho', FILAS, 'Uma das filas saiu da ordem. Fale as cores dela, uma por uma.'],
  ],
  fim: 'Em cima, uma de cada cor. Embaixo, duas amarelas e uma azul. Você achou a ordem!',
}

const aHistoriaDaMaca = historia({
  nome: 'A história da maçã',
  fala: 'De onde vem a maçã? Conte em três quadros.',
  dica: 'Comece pelo que é menor.',
  quadros: [
    { nome: 'Maçã', art: 'maca' },
    { nome: 'Semente', art: 'semente' },
    { nome: 'Árvore', art: 'arvore' },
  ],
  ordem: [
    {
      figura: 1,
      titulo: 'Achar o começo',
      fala: 'O que foi para a terra primeiro? Ponha no quadro 1.',
      dica: 'Procure o que é bem pequeno e fica na terra.',
      erro: 'Olhe o quadro 1. O que a gente põe na terra para crescer?',
    },
    {
      figura: 2,
      titulo: 'Achar o meio',
      fala: 'O que cresceu depois? Ponha no quadro 2.',
      dica: 'Procure o que cresce e fica bem alto.',
      erro: 'Olhe o quadro 2. Onde a maçã fica pendurada?',
    },
    {
      figura: 0,
      titulo: 'Achar o fim',
      fala: 'E o que apareceu no fim? Ponha no quadro 3.',
      dica: 'Procure o que dá para comer.',
      erro: 'Olhe o quadro 3. O que a gente colhe no fim?',
    },
  ],
  fim: 'Primeiro, a semente. Depois, a árvore. No fim, a maçã!',
})

const BARCO = folha('001000', '001200', '001220', '001000', '333333', '033330')
const oBarcoInteiro: Missao = {
  nome: 'O barco inteiro',
  fala: 'A folha está em branco. Pinte o barco inteiro, igual ao desenho.',
  dica: 'Faça uma fileira de cada vez, de baixo para cima.',
  apps: 'Desenho',
  desenho: { colors: ['vermelho', 'amarelo', 'azul'], size: 6, model: BARCO },
  passos: [
    [
      'Pintar o barco',
      'Desenho',
      'A folha está em branco. Pinte o barco igual ao desenho.',
      'Comece pela parte azul, embaixo. Conte os quadradinhos.',
      'igual',
    ],
  ],
  faz: pintar(folha('0'.repeat(36)), BARCO),
  confere: [['igual', 'sim', 'Os dois barcos ainda são diferentes. Conte fileira por fileira.']],
  fim: 'O barco está pronto! Você pintou tudo, quadradinho por quadradinho.',
}

const ESCADA_NO_COMECO = folha('100000', '110000', '111000', '000000', '000000', '000000')
const ESCADA = folha('100000', '110000', '111000', '111100', '111110', '000000')
const ESCADA_COM_MAIS_UM = folha('100000', '110000', '111000', '111100', '111110', '111111')
const aEscadinha: Missao = {
  nome: 'A escadinha',
  fala: 'A escada cresce do mesmo jeito em cada degrau. Faça mais dois degraus.',
  dica: 'Conte os quadradinhos de cada fileira: um, dois, três.',
  apps: 'Desenho',
  desenho: { colors: ['laranja', 'azul'], size: 6, start: ESCADA_NO_COMECO },
  passos: [
    [
      'Continuar a escada',
      'Desenho',
      'Conte cada degrau: um, dois, três. Faça mais dois, com a cor laranja.',
      'Cada degrau tem um quadradinho a mais que o de cima.',
      `rascunho:Desenho=${ESCADA}`,
    ],
  ],
  faz: pintar(ESCADA_NO_COMECO, ESCADA),
  confere: [
    [
      'rascunho:Desenho',
      [ESCADA, ESCADA_COM_MAIS_UM],
      'Falta acertar um degrau. O de cima tem três. Quantos tem o próximo?',
    ],
  ],
  fim: 'Um, dois, três, quatro, cinco! Cada degrau ganhou um quadradinho a mais.',
}

const oDiaDoDede = historia({
  nome: 'O dia de Dedé',
  fala: 'Dedé tomou banho depois da escola e antes de dormir. Monte o dia dele.',
  dica: 'Comece pela manhã e termine à noite.',
  quadros: [
    { nome: 'Banho', art: 'chuveiro' },
    { nome: 'Noite', art: 'lua' },
    { nome: 'Escola', art: 'mochila' },
    { nome: 'Manhã', art: 'sol' },
  ],
  ordem: [
    {
      figura: 3,
      titulo: 'Achar a manhã',
      fala: 'Ponha a manhã no quadro 1.',
      dica: 'De manhã, quem aparece no céu?',
      erro: 'Olhe o quadro 1. O que aparece no céu quando Dedé acorda?',
    },
    {
      figura: 2,
      titulo: 'Achar a escola',
      fala: 'Ponha a escola no quadro 2.',
      dica: 'O que Dedé leva para a escola?',
      erro: 'Olhe o quadro 2. O banho foi antes ou depois da escola?',
    },
    {
      figura: 0,
      titulo: 'Achar o banho',
      fala: 'Ponha o banho no quadro 3.',
      dica: 'Onde Dedé toma banho?',
      erro: 'Olhe o quadro 3. O que Dedé fez antes de dormir?',
    },
    {
      figura: 1,
      titulo: 'Achar a noite',
      fala: 'Ponha a noite no quadro 4.',
      dica: 'De noite, quem aparece no céu?',
      erro: 'Olhe o quadro 4. O que aparece no céu quando Dedé dorme?',
    },
  ],
  tudo: {
    titulo: 'Montar o dia de Dedé',
    fala: 'O dia começa com o sol. O banho foi depois da escola e antes de dormir.',
    dica: 'Ponha primeiro a manhã e a noite. Depois, pense no que ficou no meio.',
  },
  fim: 'Sol, escola, banho e lua. O dia de Dedé ficou na ordem!',
})

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'Guarde o desenho',
    sobre: 'Guardar, separar e buscar figuras no computador, e escolher de onde sai o som.',
    aprende: 'Separar figuras pelo que elas têm em comum e achar de novo o que guardou.',
    casa: 'Na hora de arrumar os brinquedos, pergunte: quem fica junto? Por quê?',
    bncc: 'EF01CO01',
    niveis: [
      [oPassarinho, oPeixeNaLixeira, oCantoDoPassarinho],
      [bichosEBrinquedos, aCaixaTrocada, asFigurasDoCeu],
      [quemVoaQuemNada, semAcordarOGato, aCaixaDaFesta],
    ],
  },
  {
    nome: 'Ache a figura',
    sobre: 'Procurar por uma figura, olhar o que apareceu e escolher a que responde ao pedido.',
    aprende: 'Escolher o que procurar e reconhecer, no que apareceu, a figura certa.',
    casa: 'Abram um livro juntos e brinquem de achar: quem faz miau? O que anda na água?',
    bncc: 'EF01CO04',
    niveis: [
      [oPeixe, oGatoDaDebinha, oQueAndaNaAgua],
      [quemBrincaComABola, oQueNasceDaSemente, umDiaDeChuva],
      [duasFigurasParaOCartaz, deOndeVemAPipoca, aAdivinhaDoCeu],
    ],
  },
  {
    nome: 'Pinte e guarde',
    sobre: 'Pintar quadradinho por quadradinho, continuar uma ordem de cores e contar histórias.',
    aprende: 'Seguir uma sequência e pôr os acontecimentos na ordem.',
    casa: 'Peça que a criança conte o dia dela na ordem: o que veio primeiro? E depois?',
    bncc: ['EF01CO02', 'EF01CO03', 'EF01CO03'],
    niveis: [
      [aFlor, aCasa, daSementeAFlor],
      [aAsaQueFalta, aFilaDeCores, aHistoriaDaMaca],
      [oBarcoInteiro, aEscadinha, oDiaDoDede],
    ],
  },
]
