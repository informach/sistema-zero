/**
 * Computação do Explorador (7 a 8 anos): achar e guardar arquivos, procurar no mural da vila e fazer
 * cartazes. A criança já lê frases curtas e faz uma ação por vez; do Zappy vem o próximo passo.
 */
import {
  type Arquivo,
  arquivo,
  folha,
  type Missao,
  type Parada,
  pagina,
  pasta,
  pintar,
} from '../../../../aulas-interativas-tecnico/computador/missao'

const imagem = (id: string, nome: string, art: string, resto: Partial<Arquivo> = {}) =>
  arquivo('imagem', id, nome, '', { art, ...resto })
const som = (id: string, nome: string, art: string, resto: Partial<Arquivo> = {}) =>
  arquivo('som', id, nome, '', { art, ...resto })
const texto = (id: string, nome: string, escrito: string, resto: Partial<Arquivo> = {}) =>
  arquivo('texto', id, nome, escrito, resto)

/* ══ 1. Onde está meu desenho? ══ */

const umNomeParaODesenho: Missao = {
  nome: 'Um nome para o desenho',
  fala: 'O seu desenho está em Arquivos. Abra e dê um nome que ajude a achar.',
  dica: 'Um bom nome conta o que está no desenho.',
  apps: 'Arquivos, Lixeira, Ajustes',
  arquivos: [
    imagem('desenho', 'Desenho 1', 'passaro'),
    imagem('robo', 'Robô', 'robo'),
    texto('convite', 'Convite', 'Venha para a festa na praça.'),
    som('canto', 'Canto', 'passaro'),
  ],
  nomes: ['Passarinho', 'Coisa', 'Azul'],
  passos: [
    [
      'Abrir o desenho',
      'Arquivos',
      'O seu desenho está em Arquivos. Abra para ver.',
      'Toque em Desenho 1 e depois em Abrir.',
      'abriu:desenho',
    ],
    [
      'Dar um nome',
      'Arquivos',
      'Desenho 1 é um nome sem pista. Que nome ajuda você a achar este desenho?',
      'Um bom nome conta o que está no desenho. O que você vê?',
      'nome:desenho=~passarinho|pássaro|ave',
    ],
  ],
  faz: ['abrir desenho', 'renomear:desenho Passarinho'],
  confere: [
    [
      'nome:desenho',
      '~passarinho|pássaro|ave',
      'Este nome ainda não ajuda. Conte o que está no desenho.',
      {
        Azul: 'Azul diz a cor. Falta contar o que é o desenho.',
        Coisa: 'Coisa pode ser qualquer desenho. O que é este?',
        'Desenho 1': 'Desenho 1 é um nome sem pista. O que você vê no desenho?',
      },
    ],
  ],
  fim: 'Agora ficou fácil de achar! Passarinho conta o que está no desenho.',
}

const aFestaVaiComecar: Missao = {
  nome: 'A festa vai começar',
  fala: 'Traga o convite de volta da Lixeira. Depois, escolha por onde o som vai sair.',
  dica: 'Primeiro a Lixeira. Depois, Ajustes.',
  apps: 'Arquivos, Lixeira, Ajustes',
  arquivos: [
    som('canto', 'Canto', 'passaro'),
    imagem('robo', 'Robô', 'robo'),
    texto('convite', 'Convite', 'Venha para a festa na praça.', { folder: 'lixo' }),
    imagem('rabisco', 'Rabisco', 'lapis', { folder: 'lixo' }),
  ],
  passos: [
    [
      'Trazer o convite',
      'Lixeira',
      'O convite foi para a Lixeira. Escolha o convite e traga de volta.',
      'Leia os nomes. Toque em Convite e depois em Trazer de volta.',
      'em:convite:pc',
    ],
    [
      'Escolher o som',
      'Ajustes',
      'A turma toda quer ouvir o canto do passarinho. Escolha por onde o som vai sair.',
      'Um deles toca só no seu ouvido. O outro toca para todo mundo.',
      'saida=Caixas',
    ],
  ],
  faz: ['restaurar convite', 'saida Caixas'],
  confere: [
    ['em:convite:pc', 'sim', 'O convite ainda está na Lixeira. Procure pelo nome dele.'],
    [
      'saida',
      'Caixas',
      'Falta escolher por onde o som vai sair.',
      { Fones: 'Com os fones, só você ouve. E a turma?' },
    ],
  ],
  fim: 'O convite voltou, e a turma toda ouviu o canto pela caixa de som.',
}

const comESemInternet: Missao = {
  nome: 'Com e sem internet',
  fala: 'A internet está desligada. Abra o passarinho assim mesmo e depois guarde uma cópia na Nuvem.',
  dica: 'A Nuvem precisa de internet. Olhe também em Este PC.',
  apps: 'Arquivos, Lixeira, Ajustes',
  semInternet: true,
  arquivos: [
    imagem('passarinho', 'Passarinho', 'passaro'),
    imagem('robo', 'Robô', 'robo'),
    imagem('mapa', 'Mapa da praça', 'mapa', { folder: 'nuvem' }),
  ],
  passos: [
    [
      'Abrir sem internet',
      'Arquivos',
      'A internet está desligada. Onde o desenho abre assim mesmo?',
      'Toque na Nuvem e em Este PC. Em qual deles você vê o passarinho?',
      'semRede:passarinho',
    ],
    [
      'Ligar a internet',
      'Ajustes',
      'O passarinho abriu! Agora ligue a internet para usar a Nuvem.',
      'Em Ajustes, toque no botão da Internet.',
      'net=on',
    ],
    [
      'Copiar o passarinho',
      'Arquivos',
      'Em Este PC, escolha o passarinho e toque em Copiar.',
      'Toque no desenho antes. O botão Copiar aparece no alto.',
      'pegou:passarinho',
    ],
    [
      'Colar na Nuvem',
      'Arquivos',
      'O passarinho está na sua mão. Toque na Nuvem para guardar uma cópia lá.',
      'Dentro da Nuvem, toque em Colar aqui.',
      'em:passarinho:nuvem',
    ],
  ],
  faz: ['abrir passarinho', 'net on', 'copiar passarinho', 'colar nuvem'],
  confere: [
    ['semRede:passarinho', 'sim', 'Falta abrir o passarinho com a internet desligada.'],
    ['net', 'on', 'A internet ainda está desligada. Ligue em Ajustes.'],
    ['em:passarinho:nuvem', 'sim', 'A Nuvem ainda não tem o passarinho. Copie e cole lá.'],
  ],
  fim: 'Em Este PC, o desenho abre até sem internet. Na Nuvem, ele abre em qualquer aparelho.',
}

const aListaDeMusicas: Missao = {
  nome: 'A lista de músicas',
  fala: 'Um dos três textos é a lista de músicas da festa. Ache o texto e dê um nome a ele.',
  dica: 'Abra um texto por vez e leia o que está escrito.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    texto('compras', 'Texto 1', 'Leite, pão e queijo.'),
    texto('turma', 'Texto 2', 'Dedé, Debinha e Zappy.'),
    texto('lista', 'Texto 3', 'A roda da vila. O sapo no lago. Boa noite, lua.'),
    som('violao', 'Violão', 'violao'),
  ],
  nomes: ['Músicas da festa', 'Texto novo', 'Compras'],
  passos: [
    [
      'Achar a lista de músicas',
      'Arquivos',
      'Um dos três textos é a lista de músicas da festa. Abra e leia até achar.',
      'Os nomes não ajudam. O que está escrito em cada um?',
      'abriu:lista',
    ],
    [
      'Dar um nome',
      'Arquivos',
      'Estas são as músicas! Que nome ajuda a turma a achar esta lista?',
      'Conte no nome o que está escrito na lista.',
      'nome:lista=~música|canção|canto|cantar',
    ],
  ],
  faz: ['abrir compras', 'abrir lista', 'renomear:lista Músicas da festa'],
  confere: [
    [
      'nome:lista',
      '~música|canção|canto|cantar',
      'O nome da lista ainda não fala de música. Abra os textos e leia de novo.',
      {
        'Texto novo': 'Texto novo não conta o que está escrito. A lista é de quê?',
        Compras: 'Leia a lista de novo. Ela fala de compras ou de músicas?',
        'Texto 3': 'As músicas continuam com o nome Texto 3. Dê um nome que ajude.',
      },
    ],
  ],
  fim: 'Os três se chamavam Texto. Agora a turma acha as músicas sem abrir um por um.',
}

const oMapaDoPasseio: Missao = {
  nome: 'O mapa do passeio',
  fala: 'Na praça não tem internet. Leia a lista do passeio e guarde o mapa certo em Este PC.',
  dica: 'A lista diz qual mapa levar.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    texto('lista', 'Lista do passeio', 'Levar o mapa da praça.'),
    imagem('escola', 'Mapa da escola', 'mapa', { folder: 'nuvem' }),
    imagem('praca', 'Mapa da praça', 'mapa', { folder: 'nuvem' }),
    imagem('foto', 'Foto da praça', 'praca', { folder: 'nuvem' }),
  ],
  passos: [
    [
      'Ler a lista',
      'Arquivos',
      'A turma vai passear na praça. Abra a Lista do passeio.',
      'Ela está em Este PC. Toque nela e em Abrir.',
      'abriu:lista',
    ],
    [
      'Copiar o mapa',
      'Arquivos',
      'Na Nuvem, ache o mapa que a lista pede e toque em Copiar.',
      'São dois mapas. Compare o nome deles com a lista.',
      'pegou:praca',
    ],
    [
      'Colar em Este PC',
      'Arquivos',
      'O mapa está na sua mão. Guarde uma cópia em Este PC.',
      'Abra Este PC e toque em Colar aqui.',
      'em:praca:pc',
    ],
    [
      'Responder',
      '',
      'O mapa está pronto para o passeio. Responda embaixo.',
      'Na praça não tem internet. O que ainda abre?',
      'respondeu',
    ],
  ],
  faz: ['abrir lista', 'copiar praca', 'colar pc'],
  confere: [
    [
      'em:praca:pc',
      'sim',
      'O mapa da praça ainda não está em Este PC. Leia a lista e confira o nome do mapa.',
    ],
  ],
  perguntas: [
    {
      texto: 'Por que levar o mapa em Este PC?',
      opcoes: ['Porque abre sem internet', 'Porque fica maior', 'Porque sai da Nuvem'],
      certa: 0,
      dica: 'Na praça não tem internet. Qual dos dois lugares funciona sem ela?',
      enganos: {
        'Porque fica maior': 'A cópia é do mesmo tamanho. O que falta lá na praça?',
        'Porque sai da Nuvem': 'O mapa da Nuvem continua lá. O que falta na praça?',
      },
    },
  ],
  fim: 'Na praça, o mapa abriu sem internet. E o da Nuvem continua guardado.',
}

const doisConvites: Missao = {
  nome: 'Dois convites iguais',
  fala: 'Dois arquivos se chamam Convite. Traga de volta só o que morava na pasta Festa.',
  dica: 'Embaixo do nome está escrito onde cada um estava.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    pasta('festa', 'Festa'),
    pasta('treino', 'Treino'),
    texto('jogo', 'Convite', 'Treino na quadra, às 9 da manhã.', {
      folder: 'lixo',
      from: 'treino',
    }),
    texto('convite', 'Convite', 'Festa na praça, às 4 da tarde.', {
      folder: 'lixo',
      from: 'festa',
    }),
  ],
  passos: [
    [
      'Trazer o da festa',
      'Lixeira',
      'Os dois se chamam Convite. Traga de volta o que estava na pasta Festa.',
      'Embaixo do nome está escrito onde cada um estava.',
      'em:convite:festa',
    ],
    [
      'Abrir para conferir',
      'Arquivos',
      'O convite voltou para a pasta Festa. Abra a pasta e leia o convite.',
      'Toque na pasta Festa. Depois, toque no convite e em Abrir.',
      'abriu:convite',
    ],
    [
      'Responder',
      '',
      'Você leu o convite. Responda embaixo.',
      'A hora está escrita no convite.',
      'respondeu',
    ],
  ],
  faz: ['restaurar convite', 'abrir convite'],
  confere: [
    [
      'em:convite:festa',
      'sim',
      'O convite da festa ainda está na Lixeira. Leia onde cada um estava.',
    ],
    ['abriu:convite', 'sim', 'Falta abrir o convite da festa para ler.'],
  ],
  perguntas: [
    {
      texto: 'A que horas começa a festa?',
      opcoes: ['Às 9 da manhã', 'Às 4 da tarde', 'Às 6 da tarde'],
      certa: 1,
      dica: 'Abra o convite que está na pasta Festa e procure a hora.',
      enganos: { 'Às 9 da manhã': 'Às 9 é o treino. Qual é a hora da festa?' },
    },
  ],
  fim: 'O nome era igual, mas o lugar era outro. O convite voltou para a pasta Festa.',
}

const tresJeitosDeChuva: Missao = {
  nome: 'Três jeitos de guardar a chuva',
  fala: 'Os três arquivos são da chuva. Abra cada um e descubra o que ele guarda.',
  dica: 'Um é para ver, um é para ler e um é para ouvir.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    imagem('figura', 'Chuva 1', 'chuva'),
    som('barulho', 'Chuva 2', 'chuva'),
    texto('escrito', 'Chuva 3', 'A chuva cai da nuvem e molha a horta.'),
  ],
  nomes: ['Chuva na horta', 'Barulho da chuva', 'Chuva 4'],
  passos: [
    [
      'Abrir os três',
      'Arquivos',
      'Os três arquivos são da chuva. Abra um de cada vez.',
      'Volte para a lista e abra o próximo. Falta algum?',
      'abriu:figura + abriu:barulho + abriu:escrito',
    ],
    [
      'Dar um nome ao texto',
      'Arquivos',
      'O texto conta o que a chuva molha. Dê a ele um nome que diga isso.',
      'Leia o texto de novo. Onde a chuva cai?',
      'nome:escrito=~horta',
    ],
    [
      'Responder',
      '',
      'Uma figura, um som e um texto. Responda embaixo.',
      'Pense no que você fez para entender cada um.',
      'respondeu',
    ],
  ],
  faz: ['abrir figura', 'abrir barulho', 'abrir escrito', 'renomear:escrito Chuva na horta'],
  confere: [
    [
      'nome:escrito',
      '~horta',
      'O nome do texto ainda não conta onde a chuva cai.',
      {
        'Barulho da chuva': 'Barulho é o que se ouve. O texto fala de quê?',
        'Chuva 4': 'Chuva 4 não dá pista. O que a chuva molha?',
        'Chuva 3': 'O texto ainda se chama Chuva 3. O que a chuva molha?',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'Qual arquivo você só entende ouvindo?',
      opcoes: ['A figura', 'O som', 'O texto'],
      certa: 1,
      dica: 'Abra os três de novo. Qual deles não mostra letra nem desenho da chuva?',
      enganos: {
        'A figura': 'A figura é para olhar. Qual é para ouvir?',
        'O texto': 'O texto é para ler. Qual é para ouvir?',
      },
    },
  ],
  fim: 'A mesma chuva ficou guardada de três jeitos: para ver, para ouvir e para ler.',
}

const aCopiaEOOutro: Missao = {
  nome: 'A cópia muda de nome',
  fala: 'Na Nuvem mora uma cópia do passarinho. Mude o nome dela e veja o que acontece com o outro.',
  dica: 'São dois arquivos: um na Nuvem e um em Este PC.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    imagem('original', 'Passarinho', 'passaro'),
    imagem('gato', 'Gato', 'gato'),
    imagem('copia', 'Passarinho', 'passaro', { folder: 'nuvem' }),
  ],
  nomes: ['Passarinho do cartaz', 'Passarinho', 'Azul'],
  passos: [
    [
      'Mudar o nome da cópia',
      'Arquivos',
      'O passarinho da Nuvem vai para o cartaz. Dê a ele um nome que conte isso.',
      'Abra a Nuvem primeiro. Só o de lá muda de nome.',
      'nome:copia=~cartaz',
    ],
    [
      'Olhar o outro',
      'Arquivos',
      'Agora volte a Este PC e abra o passarinho que ficou lá.',
      'Leia o nome dele antes de abrir.',
      'abriu:original',
    ],
    [
      'Responder',
      '',
      'Você viu os dois. Responda embaixo.',
      'Qual é o nome do passarinho que está em Este PC?',
      'respondeu',
    ],
  ],
  faz: ['renomear:copia Passarinho do cartaz', 'abrir original'],
  confere: [
    [
      'nome:original',
      'Passarinho',
      'O de Este PC também mudou de nome. Chame de Passarinho de novo.',
    ],
    [
      'nome:copia',
      '~cartaz',
      'O passarinho da Nuvem ainda não tem um nome que fale do cartaz.',
      {
        Passarinho: 'Assim, os dois têm o mesmo nome. Qual deles vai para o cartaz?',
        Azul: 'Azul diz a cor. Para onde este passarinho vai?',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'E o passarinho de Este PC?',
      opcoes: ['Ficou com o mesmo nome', 'Mudou de nome também', 'Foi para a Lixeira'],
      certa: 0,
      dica: 'Abra Este PC e leia o nome que está embaixo do desenho.',
      enganos: {
        'Mudou de nome também': 'Leia o nome dele em Este PC. Ele mudou?',
        'Foi para a Lixeira': 'Olhe em Este PC. O passarinho ainda está lá?',
      },
    },
  ],
  fim: 'São dois arquivos separados. O que você muda na cópia não muda o outro.',
}

const oBarcoSumiu: Missao = {
  nome: 'O barco sumiu',
  fala: 'O desenho do barco sumiu. Ache, traga de volta e guarde uma cópia na Nuvem.',
  dica: 'Procure em um lugar de cada vez: Este PC, Nuvem e Lixeira.',
  apps: 'Arquivos, Lixeira',
  arquivos: [
    pasta('lago', 'Lago'),
    imagem('peixe', 'Peixe', 'peixe', { folder: 'lago' }),
    imagem('carro', 'Carro', 'carro'),
    imagem('ponte', 'Ponte', 'ponte', { folder: 'nuvem' }),
    imagem('barco', 'Barco', 'barco', { folder: 'lixo', from: 'lago' }),
    imagem('bola', 'Bola', 'bola', { folder: 'lixo' }),
  ],
  passos: [
    [
      'Achar o barco',
      '',
      'O desenho do barco sumiu. Procure em Este PC, na Nuvem e na Lixeira. Depois, traga de volta.',
      'Olhe um lugar de cada vez. O que foi jogado fora também tem lugar.',
      'em:barco:lago',
    ],
    [
      'Copiar o barco',
      'Arquivos',
      'O barco voltou para a pasta Lago. Abra a pasta, escolha o barco e toque em Copiar.',
      'A pasta Lago fica em Este PC.',
      'pegou:barco',
    ],
    [
      'Colar na Nuvem',
      'Arquivos',
      'O barco está na sua mão. Guarde uma cópia na Nuvem.',
      'Abra a Nuvem e toque em Colar aqui.',
      'em:barco:nuvem',
    ],
    [
      'Responder',
      '',
      'Agora existem dois barcos guardados. Responda embaixo.',
      'Em que lugar você colou a cópia?',
      'respondeu',
    ],
  ],
  faz: ['restaurar barco', 'copiar barco', 'colar nuvem'],
  confere: [
    ['em:barco:lago', 'sim', 'O barco ainda não voltou para a pasta Lago. Onde ele está?'],
    ['em:barco:nuvem', 'sim', 'A Nuvem ainda não tem o barco. Copie e cole lá.'],
  ],
  perguntas: [
    {
      texto: 'Se o barco da pasta Lago sumir, onde você acha outro?',
      opcoes: ['Na Nuvem', 'Na foto da ponte', 'Em lugar nenhum'],
      certa: 0,
      dica: 'Você guardou uma cópia. Em que lugar?',
      enganos: {
        'Em lugar nenhum': 'Você guardou uma cópia hoje. Onde ela ficou?',
        'Na foto da ponte': 'A ponte é outro desenho. Onde ficou a cópia do barco?',
      },
    },
  ],
  fim: 'Você achou o barco na Lixeira e guardou outro na Nuvem. Com dois lugares, fica difícil perder.',
}

/* ══ 2. Procure no mural ══ */

const festaDaVila = pagina(
  'festa',
  'Festa na praça da vila',
  ['Escola da vila', 'Dia 12'],
  'A festa começa às 3 da tarde. Vamos cantar juntos.',
  'escola',
  'festa praça vila cantar',
  { kind: 'noticia', art: 'bandeira' },
)
const baloes = pagina(
  'baloes',
  'Balões em oferta',
  ['Loja dos balões', 'Dia 12'],
  'Compre dez balões e leve doze!',
  'loja',
  'balão balões festa comprar',
  { kind: 'anuncio', ad: true, art: 'presente' },
)

const aFestaDaVila: Missao = {
  nome: 'A festa da vila',
  fala: 'Procure a festa da vila no mural e descubra a hora dela.',
  dica: 'Escolha uma palavra do pedido.',
  apps: 'Navegador',
  palavras: [{ nome: 'festa' }, { nome: 'praça' }, { nome: 'balão' }],
  paginas: [
    baloes,
    festaDaVila,
    pagina(
      'antiga',
      'A festa do ano passado',
      ['Diário do Robô', 'Dia 2'],
      'No ano passado, a festa teve pipoca e dança.',
      'diario',
      'festa ano passado pipoca',
      { kind: 'noticia', art: 'robo' },
    ),
  ],
  passos: [
    [
      'Procurar a festa',
      'Navegador',
      'Toque numa palavra para procurar a festa da vila.',
      'Que palavra do pedido fala do que você quer achar?',
      'busca',
    ],
    [
      'Abrir a página certa',
      'Navegador',
      'Abra a página que conta da festa na praça.',
      'Leia o nome de cada página. Uma vende e outra é do ano passado.',
      'viu:festa',
    ],
    [
      'Responder',
      '',
      'Esta página é da escola. Olhe quem escreveu e o dia. Depois, responda embaixo.',
      'A hora está no meio da frase.',
      'respondeu',
    ],
  ],
  faz: ['busca festa', 'pagina festa'],
  confere: [['viu:festa', 'sim', 'Falta abrir a página da festa na praça da vila.']],
  perguntas: [
    {
      texto: 'A que horas a festa começa?',
      opcoes: ['Às 2 da tarde', 'Às 3 da tarde', 'Às 12 horas'],
      certa: 1,
      dica: 'Abra a página da festa na praça e procure a hora.',
      enganos: {
        'Às 12 horas': '12 é o dia. Procure a hora na mesma página.',
        'Às 2 da tarde': '2 é o dia de outra página. Procure a hora da festa na praça.',
      },
    },
  ],
  fim: 'A festa começa às 3 da tarde. Você achou com uma palavra e leu quem escreveu.',
}

const aPalavraQueAjuda: Missao = {
  nome: 'A palavra que ajuda',
  fala: 'Dedé quer saber quem vai tocar música na festa. Procure no mural.',
  dica: 'Se nada aparecer, troque a palavra.',
  apps: 'Navegador',
  palavras: [{ nome: 'lua' }, { nome: 'vila' }, { nome: 'música' }],
  paginas: [
    pagina(
      'horta',
      'A horta da vila cresceu',
      ['Jornal da horta', 'Dia 8'],
      'Nasceram cenouras e alfaces.',
      'horta',
      'vila horta cenoura alface',
      { kind: 'noticia', art: 'horta' },
    ),
    pagina(
      'ponte',
      'Ponte nova na vila',
      ['Jornal da ponte', 'Dia 9'],
      'Agora dá para passar de bicicleta.',
      'ponte',
      'vila ponte bicicleta',
      { kind: 'noticia', art: 'ponte' },
    ),
    pagina(
      'banda',
      'A banda da festa',
      ['Clube da música', 'Dia 10'],
      'Debinha toca tambor. Dedé toca violão.',
      'clube',
      'música banda tocar tambor violão',
      { kind: 'noticia', art: 'tambor' },
    ),
  ],
  passos: [
    [
      'Achar a página da banda',
      'Navegador',
      'Quem vai tocar na festa? Procure e abra a página que conta.',
      'Nenhuma página fala disso? Que palavra do pedido ajuda a achar?',
      'viu:banda',
    ],
    [
      'Responder',
      '',
      'Você achou a banda! Leia a página e responda embaixo.',
      'A página diz o que cada um toca.',
      'respondeu',
    ],
  ],
  faz: ['busca lua', 'busca música', 'pagina banda'],
  confere: [['viu:banda', 'sim', 'Falta abrir a página da banda. Procure com outra palavra.']],
  perguntas: [
    {
      texto: 'Quem toca o tambor?',
      opcoes: ['Debinha', 'Dedé', 'Zappy'],
      certa: 0,
      dica: 'Leia a página da banda de novo.',
      enganos: {
        Dedé: 'Dedé toca outro instrumento. Leia a página de novo.',
        Zappy: 'A página da banda não fala de Zappy. Quem está nela?',
      },
    },
  ],
  fim: 'Com a palavra música, você achou a banda. A palavra certa vem do pedido.',
}

const noticiaOuAnuncio: Missao = {
  nome: 'Notícia ou anúncio?',
  fala: 'Leia as duas páginas e ache o anúncio.',
  dica: 'Uma conta o que acontece. A outra quer vender.',
  apps: 'Navegador',
  paginas: [festaDaVila, baloes],
  perguntas: [
    {
      texto: 'Qual delas é um anúncio?',
      opcoes: ['Festa na praça da vila', 'Balões em oferta'],
      certa: 1,
      dentro: true,
      dica: 'Leia as duas de novo. Qual pede para você comprar?',
      enganos: {
        'Festa na praça da vila': 'Esta conta a hora da festa. Qual das duas quer vender?',
      },
    },
  ],
  passos: [
    [
      'Achar o anúncio',
      'Navegador',
      'Uma página conta da festa. A outra quer vender. Qual delas é um anúncio?',
      'Procure a palavra que fala de comprar.',
      'respondeu',
    ],
  ],
  faz: [],
  fim: 'O anúncio quer vender balões. A notícia conta o que vai acontecer.',
}

const aFestaDaPipoca: Missao = {
  nome: 'A pipoca deste ano',
  fala: 'Descubra o dia da festa da pipoca deste ano.',
  dica: 'Olhe quando cada página foi escrita.',
  apps: 'Navegador',
  palavras: [{ nome: 'pipoca' }, { nome: 'quadra' }, { nome: 'milho' }],
  paginas: [
    pagina(
      'antiga',
      'Festa da pipoca',
      ['Escola da vila', 'Escrita no ano passado'],
      'A festa foi no dia 15, na praça.',
      'escola-antiga',
      'pipoca milho festa praça',
      { kind: 'noticia', art: 'pipoca' },
    ),
    pagina(
      'nova',
      'Festa da pipoca',
      ['Escola da vila', 'Escrita nesta semana'],
      'A festa vai ser no dia 20, na quadra.',
      'escola',
      'pipoca milho festa quadra',
      { kind: 'noticia', art: 'pipoca' },
    ),
    pagina(
      'panela',
      'Panela que estoura milho',
      ['Loja da cozinha', 'Escrita nesta semana'],
      'Compre hoje e ganhe um pote.',
      'loja',
      'pipoca milho panela comprar',
      { kind: 'anuncio', ad: true, art: 'milho' },
    ),
  ],
  passos: [
    [
      'Achar a página nova',
      'Navegador',
      'Duas páginas têm o mesmo nome. Procure e abra a que foi escrita nesta semana.',
      'Embaixo do nome está escrito quando a página foi feita.',
      'viu:nova',
    ],
    [
      'Responder',
      '',
      'Esta página fala da festa que ainda vai acontecer. Responda embaixo.',
      'Foi é do passado. Vai ser é do futuro.',
      'respondeu',
    ],
  ],
  faz: ['busca pipoca', 'pagina nova'],
  confere: [['viu:nova', 'sim', 'Falta abrir a página escrita nesta semana.']],
  perguntas: [
    {
      texto: 'Que dia é a festa deste ano?',
      opcoes: ['Dia 15', 'Dia 20', 'Dia 25'],
      certa: 1,
      dica: 'Compare quando as duas páginas foram escritas.',
      enganos: { 'Dia 15': 'Dia 15 foi no ano passado. Abra a página desta semana.' },
    },
  ],
  fim: 'As duas páginas eram da escola, mas só uma é deste ano. A data faz diferença.',
}

const quemViuOParquinho: Missao = {
  nome: 'Quem viu o parquinho?',
  fala: 'Descubra se o parquinho está aberto. Marque a página de quem esteve lá.',
  dica: 'Leia quem escreveu e se essa pessoa foi até o parquinho.',
  apps: 'Navegador',
  palavras: [{ nome: 'parquinho' }, { nome: 'escorregador' }, { nome: 'aberto' }],
  paginas: [
    pagina(
      'vizinho',
      'Acho que o parquinho abriu',
      ['Um vizinho', 'Hoje'],
      'Eu não fui lá hoje, mas acho que está aberto.',
      'vizinho',
      'parquinho aberto',
      { kind: 'opiniao', art: 'casa' },
    ),
    pagina(
      'guarda',
      'O parquinho hoje',
      ['Guarda do parquinho', 'Hoje'],
      'Estou aqui. O escorregador está com tinta fresca, e o portão está fechado.',
      'guarda',
      'parquinho escorregador portão aberto fechado',
      { kind: 'noticia', art: 'cadeado' },
    ),
    pagina(
      'balanco',
      'Balanço para o seu quintal',
      ['Loja do quintal', 'Hoje'],
      'Monte um parquinho em casa. Compre já!',
      'loja',
      'parquinho balanço comprar',
      { kind: 'anuncio', ad: true, art: 'arvore' },
    ),
  ],
  passos: [
    [
      'Procurar o parquinho',
      'Navegador',
      'O parquinho está aberto hoje? Escolha uma palavra e procure.',
      'Use a palavra do lugar que você quer conhecer.',
      'busca',
    ],
    [
      'Marcar a página que ajuda',
      'Navegador',
      'Abra as páginas e leia. Na de quem esteve lá, toque em Esta página ajuda.',
      'Quem escreveu foi até o parquinho hoje?',
      'citar',
    ],
    [
      'Responder',
      '',
      'Use a página que você marcou e responda embaixo.',
      'O que essa pessoa conta do portão?',
      'respondeu',
    ],
  ],
  faz: ['busca parquinho', 'pagina guarda', 'citar guarda'],
  confere: [
    [
      'citar',
      'guarda',
      'Marque só a página de quem esteve no parquinho hoje.',
      {
        vizinho: 'O vizinho diz que não foi lá. Quem estava no parquinho?',
        balanco: 'Esta quer vender um balanço. Quem conta do parquinho?',
        'guarda,vizinho': 'Só uma dessas pessoas foi até lá. Tire a marca da outra.',
        'balanco,guarda': 'Uma delas quer vender. Tire a marca dela.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'O parquinho está aberto hoje?',
      opcoes: ['Está aberto', 'Está fechado', 'A página não conta'],
      certa: 1,
      dica: 'Leia de novo o que o guarda conta do portão.',
      enganos: {
        'Está aberto': 'Quem disse isso não foi lá. O que o guarda viu?',
        'A página não conta': 'Leia até o fim. O guarda fala do portão.',
      },
    },
  ],
  fim: 'O guarda estava lá e viu o portão fechado. Quem viu ajuda mais do que quem acha.',
}

const oQueNaoCombina: Missao = {
  nome: 'O que não combina?',
  fala: 'Duas páginas falam da mesma excursão. Leia as duas e ache a diferença.',
  dica: 'Compare a hora, o lanche e o lugar.',
  apps: 'Navegador',
  palavras: [{ nome: 'excursão' }, { nome: 'lanche' }, { nome: 'lago' }],
  paginas: [
    pagina(
      'colega',
      'Recado da excursão',
      ['Um colega', 'Ontem'],
      'Vamos ao lago. Saída às 9 horas. Leve água e maçã.',
      'colega',
      'excursão lago lanche',
      { kind: 'encaminhada', art: 'mochila' },
    ),
    pagina(
      'helena',
      'Excursão ao lago',
      ['Helena, a professora', 'Hoje'],
      'Saída às 8 horas, no portão da escola. Leve água e maçã.',
      'helena',
      'excursão lago lanche',
      { kind: 'noticia', art: 'onibus' },
    ),
  ],
  passos: [
    [
      'Ler as duas páginas',
      'Navegador',
      'Duas páginas falam da excursão. Procure e abra as duas.',
      'Leia uma, volte para a lista e abra a outra.',
      'viu:colega + viu:helena',
    ],
    [
      'Responder',
      '',
      'Compare o que você leu e responda embaixo.',
      'Uma coisa está diferente. Quem escreveu cada página?',
      'respondeu',
    ],
  ],
  faz: ['busca excursão', 'pagina colega', 'pagina helena'],
  confere: [['viu:helena', 'sim', 'Falta ler a página de Helena.']],
  perguntas: [
    {
      id: 'diferenca',
      texto: 'O que está diferente?',
      opcoes: ['O lanche', 'A hora', 'O passeio'],
      certa: 1,
      dica: 'Leia as duas de novo e compare os números.',
      enganos: {
        'O lanche': 'As duas pedem água e maçã. Compare os números.',
        'O passeio': 'As duas falam do lago. Compare os números.',
      },
    },
    {
      texto: 'Qual hora vale?',
      opcoes: ['8 horas, a de Helena', '9 horas, a do colega'],
      certa: 0,
      dica: 'Quem organiza a excursão? E qual página é de hoje?',
      enganos: {
        '9 horas, a do colega': 'O recado do colega é de ontem. Quem organiza a excursão?',
      },
    },
  ],
  fim: 'A hora não combinava. Vale a de Helena, que organiza a excursão e escreveu hoje.',
}

const aTartarugaDoLago: Missao = {
  nome: 'Duas palavras juntas',
  fala: 'Descubra onde a tartaruga do lago dorme. Há muitas páginas no mural.',
  dica: 'Uma palavra só traz páginas de outras coisas. Tente com duas.',
  apps: 'Navegador',
  palavras: [{ nome: 'lago' }, { nome: 'tartaruga' }, { nome: 'tartaruga do lago' }],
  paginas: [
    pagina(
      'mar',
      'A tartaruga do mar',
      ['Museu do mar', 'Dia 3'],
      'Ela sobe na areia para pôr os ovos.',
      'museu',
      'tartaruga mar areia',
      { kind: 'noticia', art: 'tartaruga' },
    ),
    pagina(
      'peixes',
      'Os peixes do lago',
      ['Clube da pesca', 'Dia 5'],
      'Eles dormem perto das pedras.',
      'pesca',
      'peixe lago pedra',
      { kind: 'noticia', art: 'peixe' },
    ),
    pagina(
      'barco',
      'O barco do lago',
      ['Guia do parque', 'Dia 6'],
      'O passeio sai embaixo da ponte.',
      'guia',
      'barco lago ponte',
      { kind: 'noticia', art: 'barco' },
    ),
    pagina(
      'lago',
      'A tartaruga do lago',
      ['Guarda do parque', 'Dia 7'],
      'Ela dorme em cima do tronco, bem na beira.',
      'guarda',
      'tartaruga lago tronco',
      { kind: 'noticia', art: 'tartaruga' },
    ),
  ],
  passos: [
    [
      'Achar a tartaruga do lago',
      'Navegador',
      'Procure e abra a página da tartaruga do lago.',
      'Com duas palavras, a página que fala das duas coisas vem primeiro.',
      'viu:lago',
    ],
    [
      'Responder',
      '',
      'Achou! Leia a página e responda embaixo.',
      'A frase diz em cima de que ela dorme.',
      'respondeu',
    ],
  ],
  faz: ['busca tartaruga do lago', 'pagina lago'],
  confere: [['viu:lago', 'sim', 'Falta abrir a página da tartaruga do lago.']],
  perguntas: [
    {
      texto: 'Onde a tartaruga do lago dorme?',
      opcoes: ['Na areia', 'Perto das pedras', 'Em cima do tronco'],
      certa: 2,
      dica: 'Abra a página da tartaruga do lago e leia de novo.',
      enganos: {
        'Na areia': 'Na areia é a tartaruga do mar. Onde dorme a do lago?',
        'Perto das pedras': 'Perto das pedras dormem os peixes. E a tartaruga?',
      },
    },
  ],
  fim: 'Tartaruga e lago, juntas, trouxeram a página certa para o alto da lista.',
}

const oQueESoSeu: Missao = {
  nome: 'O que é só da sua família',
  fala: 'Uma destas páginas pede o que não se conta na internet. Ache qual é.',
  dica: 'Nome inteiro, rua e escola são só da sua família.',
  apps: 'Navegador',
  paginas: [
    pagina(
      'memoria',
      'Jogo da memória',
      ['Clube dos jogos', 'Dia 4'],
      'Toque nas cartas e ache os pares.',
      'clube',
      'jogo memória',
      { kind: 'noticia', art: 'estrela' },
    ),
    pagina(
      'brinquedo',
      'Ganhe um brinquedo!',
      ['Quem escreveu não diz o nome', 'Hoje'],
      'Escreva seu nome inteiro, sua rua e sua escola.',
      'ninguem',
      'brinquedo ganhar',
      { kind: 'anuncio', ad: true, art: 'presente' },
    ),
    pagina(
      'receita',
      'Suco de uva',
      ['Cozinha da vila', 'Dia 6'],
      'Amasse as uvas e misture com água.',
      'cozinha',
      'suco uva',
      { kind: 'noticia', art: 'uva' },
    ),
  ],
  perguntas: [
    {
      id: 'pede',
      texto: 'Qual página pede coisas da sua família?',
      opcoes: ['Jogo da memória', 'Ganhe um brinquedo!', 'Suco de uva'],
      certa: 1,
      dentro: true,
      dica: 'Leia o que cada página pede para você fazer.',
      enganos: {
        'Jogo da memória': 'Esta só pede para jogar. Qual pede a sua rua?',
        'Suco de uva': 'Esta ensina um suco. Qual pede a sua rua?',
      },
    },
    {
      texto: 'O que você faz com essa página?',
      opcoes: ['Escrevo só a rua', 'Fecho e conto em casa', 'Mando para os amigos'],
      certa: 1,
      dica: 'Quem não diz o próprio nome precisa saber onde você mora?',
      enganos: {
        'Escrevo só a rua': 'A rua mostra onde você mora. Ela é só da sua família.',
        'Mando para os amigos': 'Assim, os amigos também contam onde moram. E agora?',
      },
    },
  ],
  passos: [
    [
      'Achar a página',
      'Navegador',
      'Leia as três páginas. Qual delas pede coisas que são só da sua família?',
      'Uma pede para jogar, uma ensina uma receita. E a outra?',
      'campo:pede',
    ],
    [
      'Responder',
      '',
      'Pense no que fazer com essa página e responda embaixo.',
      'Rua e escola mostram onde você está todos os dias.',
      'respondeu',
    ],
  ],
  faz: [],
  fim: 'Nome inteiro, rua e escola ficam com a sua família. Página que pede isso, você fecha e conta em casa.',
}

const duasPistas: Missao = {
  nome: 'Uma pista leva à outra',
  fala: 'Descubra o dia da feira de livros. Você vai precisar de duas páginas.',
  dica: 'A página da feira fala de outra festa. Procure essa também.',
  apps: 'Navegador',
  palavras: [{ nome: 'livro' }, { nome: 'festa' }, { nome: 'feira' }],
  paginas: [
    pagina(
      'feira',
      'Feira de livros',
      ['Biblioteca da vila', 'Nesta semana'],
      'A feira é dois dias depois da festa da colheita.',
      'biblioteca',
      'feira livro troca',
      { kind: 'noticia', art: 'livro' },
    ),
    pagina(
      'colheita',
      'Festa da colheita',
      ['Horta da vila', 'Nesta semana'],
      'A festa é no dia 18. Vai ter milho e melancia.',
      'horta',
      'festa colheita milho melancia',
      { kind: 'noticia', art: 'milho' },
    ),
    pagina(
      'usados',
      'Livros usados',
      ['Loja da esquina', 'Nesta semana'],
      'Compre 3 e leve 4.',
      'loja',
      'livro comprar',
      { kind: 'anuncio', ad: true, art: 'caderno' },
    ),
  ],
  passos: [
    [
      'Ler a página da feira',
      'Navegador',
      'Procure a feira de livros e abra a página dela.',
      'Uma das páginas só quer vender. A outra conta da feira.',
      'viu:feira',
    ],
    [
      'Achar a outra pista',
      'Navegador',
      'A feira é dois dias depois da festa da colheita. Que dia é a festa? Procure.',
      'Troque a palavra da busca.',
      'viu:colheita',
    ],
    [
      'Responder',
      '',
      'Agora junte as duas pistas e responda embaixo.',
      'Comece no dia da festa e conte mais dois dias.',
      'respondeu',
    ],
  ],
  faz: ['busca feira', 'pagina feira', 'busca festa', 'pagina colheita'],
  confere: [
    ['viu:feira', 'sim', 'Falta ler a página da feira de livros.'],
    ['viu:colheita', 'sim', 'Falta ler a página da festa da colheita.'],
  ],
  perguntas: [
    {
      texto: 'Que dia é a feira de livros?',
      opcoes: ['Dia 16', 'Dia 18', 'Dia 20'],
      certa: 2,
      dica: 'Comece no dia da festa e conte mais dois dias.',
      enganos: {
        'Dia 18': 'Dia 18 é a festa. A feira é dois dias depois.',
        'Dia 16': 'Dia 16 é antes da festa. A feira é depois.',
      },
    },
  ],
  fim: 'A festa é no dia 18. Dois dias depois é o dia 20. Uma página completou a outra.',
}

/* ══ 3. Dois cartazes ══ */

const ESTRELA = folha(
  '00011000',
  '00011000',
  '11111111',
  '01111110',
  '00111100',
  '01111110',
  '01100110',
  '11000011',
)
/** O lado esquerdo do desenho; o direito fica em branco para a criança espelhar. */
const metade = (desenho: string) => desenho.replace(/(.{4}).{4}/g, '$10000')

const umaEstrela: Missao = {
  nome: 'Uma estrela para o cartaz',
  fala: 'Desenhe uma estrela para o cartaz da festa. Depois, guarde o desenho.',
  dica: 'Um lado da estrela já está pronto. O outro é igual, virado.',
  apps: 'Desenho',
  desenho: {
    colors: ['amarelo', 'verde', 'azul', 'vermelho'],
    size: 8,
    model: ESTRELA,
    start: metade(ESTRELA),
  },
  nomes: ['Estrela', 'Cartaz'],
  passos: [
    [
      'Pintar a estrela',
      'Desenho',
      'Desenhe uma estrela para o cartaz da festa. Escolha a cor e toque nos quadradinhos.',
      'Um lado já está pronto. Olhe a estrela pequena e pinte o outro.',
      'igual',
    ],
    [
      'Guardar o desenho',
      'Desenho',
      'A estrela ficou pronta! Escolha um nome e toque em Guardar.',
      'Os nomes ficam embaixo do desenho.',
      'criou:projeto',
    ],
  ],
  faz: [
    ...pintar(metade(ESTRELA), ESTRELA),
    `rascunho:Desenho ${ESTRELA}`,
    `salvar:pc projeto|Estrela|${ESTRELA}`,
  ],
  confere: [
    ['igual', 'sim', 'A sua estrela ainda é diferente da pequena. Olhe fileira por fileira.'],
    ['criou:projeto', 'sim', 'Falta guardar a estrela com um nome.'],
  ],
  fim: 'A estrela está guardada. Os dois lados dela são iguais, como no espelho.',
}

const osDoisCartazes: Missao = {
  nome: 'Os cartazes da festa',
  fala: 'Dois cartazes contam a festa. Escolha a frase do segundo e veja os dois passando.',
  dica: 'A frase precisa chamar a turma.',
  apps: 'Slides',
  slides: {
    asks: ['Onde é a festa', 'O que levar'],
    ready: ['A festa é na praça!', ''],
    choices: ['Traga um brinquedo.', 'Fique em casa.'],
    art: ['bandeira', 'bola'],
  },
  passos: [
    [
      'Escolher a frase',
      'Slides',
      'Dois cartazes contam a festa. Escolha a frase do segundo.',
      'Leia as duas frases. Qual combina com uma festa na praça?',
      'slide:1',
    ],
    [
      'Ver os cartazes',
      'Slides',
      'Veja os seus dois cartazes passando.',
      'Toque em Ver os cartazes.',
      'apresentar',
    ],
  ],
  faz: [
    'rascunho:Slides A festa é na praça!~Traga um brinquedo.',
    'apresentar A festa é na praça!~Traga um brinquedo.',
  ],
  confere: [
    [
      'rascunho:Slides',
      'A festa é na praça!~Traga um brinquedo.',
      'Falta escolher a frase do segundo cartaz.',
      {
        'A festa é na praça!~Fique em casa.':
          'Quem fica em casa não vai à festa. Que frase chama a turma?',
      },
    ],
    ['apresentar', 'sim', 'Falta tocar em Ver os cartazes.'],
  ],
  fim: 'O primeiro cartaz diz onde é. O segundo diz o que levar. A turma entendeu tudo!',
}

const oConviteDaTurma: Missao = {
  nome: 'O convite da turma',
  fala: 'Monte o convite, guarde e mande para a turma da vila.',
  dica: 'Primeiro o Texto. Depois, Mensagens.',
  apps: 'Texto, Mensagens, Arquivos',
  arquivos: [imagem('passarinho', 'Passarinho', 'passaro')],
  escrever: { title: 'Convite', blocks: ['na praça.', 'Venha', 'para a festa'] },
  nomes: ['Convite', 'Convite da festa'],
  recado: {
    to: 'Turma da vila',
    notes: ['Vamos fazer uma festa na praça!', 'Não venha à praça.'],
  },
  passos: [
    [
      'Montar o convite',
      'Texto',
      'Monte o convite. Toque nas palavras na ordem certa.',
      'A primeira começa com letra grande. A última tem um ponto.',
      'frase=Venha para a festa na praça.',
    ],
    [
      'Guardar o convite',
      'Texto',
      'O convite ficou pronto! Escolha um nome e toque em Guardar.',
      'Os nomes ficam embaixo do convite.',
      'criou:texto',
    ],
    [
      'Mandar para a turma',
      'Mensagens',
      'Mande o convite para a turma da vila. Escolha o recado e o anexo.',
      'O anexo é o arquivo que vai junto. Qual deles é o convite?',
      'enviado',
    ],
  ],
  faz: [
    'bloco 1',
    'bloco 2',
    'bloco 0',
    'rascunho:Texto Venha para a festa na praça.',
    'salvar:pc texto|Convite|Venha para a festa na praça.',
    'rascunho:Mensagens Vamos fazer uma festa na praça!',
    'anexo novo-1',
    'enviar Vamos fazer uma festa na praça!',
  ],
  confere: [
    ['frase', 'Venha para a festa na praça.', 'As palavras do convite ainda não estão na ordem.'],
    ['criou:texto', 'sim', 'Falta guardar o convite com um nome.'],
    [
      'enviado',
      'Vamos fazer uma festa na praça!',
      'Falta mandar o convite para a turma.',
      { 'Não venha à praça.': 'Este recado diz para não vir. Qual recado chama a turma?' },
    ],
    [
      'enviadoDe',
      ['novo-1', 'novo-2', 'novo-3', 'novo-4'],
      'O anexo precisa ser o convite que você montou.',
      { passarinho: 'O passarinho foi no lugar do convite. Troque o anexo e envie de novo.' },
    ],
  ],
  fim: 'Você montou, guardou e mandou. O convite chegou à turma da vila!',
}

const BORBOLETA = folha(
  '10000001',
  '11000011',
  '12133121',
  '11133111',
  '01133110',
  '12133121',
  '11033011',
  '00000000',
)
const aBorboleta: Missao = {
  nome: 'A borboleta no espelho',
  fala: 'Falta metade da borboleta. Pinte o outro lado e guarde o desenho.',
  dica: 'Os dois lados são iguais, como no espelho.',
  apps: 'Desenho',
  desenho: { colors: ['roxo', 'laranja', 'escuro'], size: 8, start: metade(BORBOLETA) },
  nomes: ['Borboleta', 'Asas'],
  passos: [
    [
      'Pintar o outro lado',
      'Desenho',
      'Falta metade da borboleta. Os dois lados são iguais, como no espelho.',
      'Comece pelo corpo, no meio. Depois, siga uma fileira por vez até a ponta.',
      `rascunho:Desenho=${BORBOLETA}`,
    ],
    [
      'Guardar o desenho',
      'Desenho',
      'A borboleta tem as duas asas! Escolha um nome e toque em Guardar.',
      'Os nomes ficam embaixo do desenho.',
      'criou:projeto',
    ],
  ],
  faz: [
    ...pintar(metade(BORBOLETA), BORBOLETA),
    `rascunho:Desenho ${BORBOLETA}`,
    `salvar:pc projeto|Borboleta|${BORBOLETA}`,
  ],
  confere: [
    [
      'rascunho:Desenho',
      BORBOLETA,
      'Os dois lados ainda não são iguais. Compare as cores, fileira por fileira.',
    ],
    ['criou:projeto', 'sim', 'Falta guardar a borboleta com um nome.'],
  ],
  fim: 'As duas asas têm as mesmas cores, nos mesmos lugares. Isso se chama simetria.',
}

const comoPlantar: Missao = {
  nome: 'Como plantar uma flor',
  fala: 'Ponha os passos do plantio na ordem e guarde o texto.',
  dica: 'O que se faz primeiro? E por último?',
  apps: 'Texto',
  escrever: {
    title: 'Como plantar uma flor',
    blocks: ['e espere', 'a flor nascer.', 'Plante a semente,', 'regue todo dia'],
  },
  nomes: ['Como plantar', 'Receita da flor'],
  passos: [
    [
      'Pôr os passos na ordem',
      'Texto',
      'Como se planta uma flor? Toque nos pedaços na ordem certa.',
      'Sem semente, não dá para regar. O que vem antes?',
      'frase=Plante a semente, regue todo dia e espere a flor nascer.',
    ],
    [
      'Guardar o texto',
      'Texto',
      'Agora qualquer um consegue plantar! Escolha um nome e toque em Guardar.',
      'Os nomes ficam embaixo do texto.',
      'criou:texto',
    ],
  ],
  faz: [
    'bloco 2',
    'bloco 3',
    'bloco 0',
    'bloco 1',
    'rascunho:Texto Plante a semente, regue todo dia e espere a flor nascer.',
    'salvar:pc texto|Como plantar|Plante a semente, regue todo dia e espere a flor nascer.',
  ],
  confere: [
    [
      'frase',
      'Plante a semente, regue todo dia e espere a flor nascer.',
      'A ordem ainda não dá certo. Leia do começo e imagine cada passo.',
    ],
    ['criou:texto', 'sim', 'Falta guardar o texto com um nome.'],
  ],
  fim: 'Plantar, regar e esperar. Na ordem certa, a receita funciona.',
}

const FEIRA = ['Feira de livros!', 'Sábado, às 10 horas.', 'Leve um livro para trocar.'] as const
const tresCartazes: Missao = {
  nome: 'Três cartazes da feira',
  fala: 'O primeiro cartaz está pronto. Escolha as frases dos outros dois.',
  dica: 'Um conta quando é. O outro conta o que levar.',
  apps: 'Slides',
  slides: {
    asks: ['O que é', 'Quando é', 'O que levar'],
    ready: [FEIRA[0], '', ''],
    choices: [FEIRA[2], 'Ontem choveu muito.', FEIRA[1], 'Eu gosto de pipoca.'],
    art: ['livro', 'relogio', 'mochila'],
  },
  passos: [
    [
      'Contar quando é',
      'Slides',
      'Toque no cartaz 2 e escolha a frase que conta quando é a feira.',
      'Procure a frase que tem dia e hora.',
      'slide:1',
    ],
    [
      'Contar o que levar',
      'Slides',
      'Agora o cartaz 3. Escolha a frase que conta o que levar.',
      'O que se troca numa feira de livros?',
      'slide:2',
    ],
    [
      'Ver os cartazes',
      'Slides',
      'Veja os seus três cartazes passando.',
      'Toque em Ver os cartazes.',
      'apresentar',
    ],
  ],
  faz: [`rascunho:Slides ${FEIRA.join('~')}`, `apresentar ${FEIRA.join('~')}`],
  confere: [
    [
      'rascunho:Slides',
      FEIRA.join('~'),
      'Leia os três cartazes. Eles contam o que é, quando é e o que levar?',
      {
        [`${FEIRA[0]}~${FEIRA[2]}~${FEIRA[1]}`]:
          'As frases são boas, mas trocaram de lugar. O cartaz 2 conta quando é.',
      },
    ],
    ['apresentar', 'sim', 'Falta tocar em Ver os cartazes.'],
  ],
  fim: 'O que é, quando é e o que levar. Cada cartaz conta uma coisa só.',
}

const TAPETE = folha(
  '11211211',
  '00000000',
  '12212212',
  '00000000',
  '12312312',
  '00000000',
  '00000000',
  '00000000',
)
const TAPETE_NO_COMECO = folha(
  '11211000',
  '00000000',
  '12212000',
  '00000000',
  '12312000',
  '00000000',
  '00000000',
  '00000000',
)
const oTapete: Missao = {
  nome: 'O tapete que se repete',
  fala: 'Cada fileira do tapete repete um pedaço. Continue as três até o fim.',
  dica: 'Descubra o pedaço que se repete em cada fileira.',
  apps: 'Desenho',
  desenho: { colors: ['azul', 'amarelo', 'vermelho'], size: 8, start: TAPETE_NO_COMECO },
  nomes: ['Tapete', 'Cores que se repetem'],
  passos: [
    [
      'Continuar as fileiras',
      'Desenho',
      'Cada fileira repete um pedaço de três cores. Descubra qual é e pinte até o fim.',
      'Diga as cores em voz alta, uma por uma. Quando elas começam de novo?',
      `rascunho:Desenho=${TAPETE}`,
    ],
    [
      'Guardar o tapete',
      'Desenho',
      'As três fileiras chegaram ao fim! Escolha um nome e toque em Guardar.',
      'Os nomes ficam embaixo do desenho.',
      'criou:projeto',
    ],
  ],
  faz: [
    ...pintar(TAPETE_NO_COMECO, TAPETE),
    `rascunho:Desenho ${TAPETE}`,
    `salvar:pc projeto|Tapete|${TAPETE}`,
  ],
  confere: [
    [
      'rascunho:Desenho',
      TAPETE,
      'Alguma fileira saiu do pedaço que se repete. Leia as cores desde o começo.',
    ],
    ['criou:projeto', 'sim', 'Falta guardar o tapete com um nome.'],
  ],
  fim: 'Cada fileira tinha o seu pedaço. Quem acha o que se repete sabe o que vem depois.',
}

const oRecadoCuidadoso: Missao = {
  nome: 'Um recado para muita gente',
  fala: 'Leia o convite e mande para a vila inteira, sem contar onde você mora.',
  dica: 'Rua, número e senha são só da sua família.',
  apps: 'Arquivos, Mensagens',
  arquivos: [
    texto('convite', 'Convite', 'Festa do sorvete na praça, às 5 da tarde.'),
    imagem('casa', 'Foto da minha casa', 'casa'),
    imagem('gato', 'Gato', 'gato'),
  ],
  recado: {
    to: 'A vila inteira',
    notes: [
      'Festa na praça! Passe antes na rua das Flores, 20.',
      'Festa na praça! Minha senha é gato.',
      'Festa do sorvete na praça, às 5 da tarde!',
    ],
  },
  passos: [
    [
      'Ler o convite',
      'Arquivos',
      'Abra o convite e leia o que a vila precisa saber.',
      'Toque em Convite e depois em Abrir.',
      'abriu:convite',
    ],
    [
      'Mandar o recado',
      'Mensagens',
      'Muita gente vai ler. Escolha o recado e o anexo que falam só da festa.',
      'Algum recado conta onde você mora ou a sua senha?',
      'enviado',
    ],
    [
      'Responder',
      '',
      'O recado foi para a vila. Responda embaixo.',
      'O que os outros recados contavam a mais?',
      'respondeu',
    ],
  ],
  faz: [
    'abrir convite',
    'rascunho:Mensagens Festa do sorvete na praça, às 5 da tarde!',
    'anexo convite',
    'enviar Festa do sorvete na praça, às 5 da tarde!',
  ],
  confere: [
    [
      'enviado',
      'Festa do sorvete na praça, às 5 da tarde!',
      'Falta mandar o recado para a vila.',
      {
        'Festa na praça! Passe antes na rua das Flores, 20.':
          'Este recado conta onde você mora. Escolha outro e envie de novo.',
        'Festa na praça! Minha senha é gato.':
          'Este recado conta a sua senha. Escolha outro e envie de novo.',
      },
    ],
    [
      'enviadoDe',
      'convite',
      'O anexo precisa ser o convite.',
      {
        casa: 'A foto mostra onde você mora. Troque o anexo e envie de novo.',
        gato: 'O gato não fala da festa. Troque o anexo e envie de novo.',
      },
    ],
  ],
  perguntas: [
    {
      texto: 'O que fica só com a sua família?',
      opcoes: ['A hora da festa', 'A rua e a senha', 'O nome da praça'],
      certa: 1,
      dica: 'Pense no que os outros dois recados contavam.',
      enganos: {
        'A hora da festa': 'A hora todo mundo precisa saber. O que é só seu?',
        'O nome da praça': 'A praça é de todos. O que é só seu?',
      },
    },
  ],
  fim: 'A vila soube da festa, e a sua rua e a sua senha ficaram com a sua família.',
}

const PASSEIO = ['Passeio ao lago na sexta.', 'Leve uma garrafa de água.'] as const
const doBilheteAoCartaz: Missao = {
  nome: 'Do bilhete ao cartaz',
  fala: 'Leia o bilhete de Helena e conte o passeio em dois cartazes.',
  dica: 'Os cartazes precisam dizer a mesma coisa que o bilhete.',
  apps: 'Arquivos, Slides',
  arquivos: [
    texto(
      'bilhete',
      'Bilhete de Helena',
      'Na sexta, vamos ao lago. Cada um leva uma garrafa de água. A bola fica na escola.',
    ),
    imagem('lago', 'Barco', 'barco'),
  ],
  slides: {
    asks: ['O passeio', 'O que levar'],
    choices: ['Passeio ao lago no sábado.', PASSEIO[0], 'Leve uma bola.', PASSEIO[1]],
    art: ['barco', 'mochila'],
  },
  passos: [
    [
      'Ler o bilhete',
      'Arquivos',
      'Abra o bilhete de Helena e leia com atenção.',
      'Guarde na cabeça o dia e o que levar.',
      'abriu:bilhete',
    ],
    [
      'Contar o passeio',
      'Slides',
      'No cartaz 1, escolha a frase que conta o passeio.',
      'Confira o dia que está no bilhete.',
      'slide:0',
    ],
    [
      'Contar o que levar',
      'Slides',
      'No cartaz 2, escolha a frase que conta o que levar.',
      'O bilhete diz o que fica na escola. O que vai com você?',
      'slide:1',
    ],
    [
      'Ver os cartazes',
      'Slides',
      'Veja os seus dois cartazes passando.',
      'Toque em Ver os cartazes.',
      'apresentar',
    ],
  ],
  faz: ['abrir bilhete', `rascunho:Slides ${PASSEIO.join('~')}`, `apresentar ${PASSEIO.join('~')}`],
  confere: [
    ['abriu:bilhete', 'sim', 'Falta ler o bilhete de Helena.'],
    [
      'rascunho:Slides',
      PASSEIO.join('~'),
      'Os cartazes ainda não combinam com o bilhete. Leia de novo o dia e o que levar.',
      {
        [`Passeio ao lago no sábado.~${PASSEIO[1]}`]:
          'Confira o dia no bilhete. O passeio é no sábado?',
        [`${PASSEIO[0]}~Leve uma bola.`]: 'O bilhete diz que a bola fica na escola. O que levar?',
        [`${PASSEIO[1]}~${PASSEIO[0]}`]:
          'As frases são certas, mas trocaram de lugar. O cartaz 1 conta o passeio.',
      },
    ],
    ['apresentar', 'sim', 'Falta tocar em Ver os cartazes.'],
  ],
  fim: 'Os cartazes contam o mesmo que o bilhete: lago, na sexta, com água.',
}

export const COMPUTACAO: [Parada, Parada, Parada] = [
  {
    nome: 'Onde está meu desenho?',
    sobre:
      'Dar nomes que ajudam, copiar entre o computador e a Nuvem e trazer de volta da Lixeira.',
    aprende: 'Achar um arquivo pelo nome e pelo lugar e guardar uma cópia para não perder.',
    casa: 'Olhem juntos as fotos do celular: que nome ajudaria a achar cada uma?',
    bncc: ['EF03CO06', 'EF02CO05', 'EF03CO05'],
    niveis: [
      [umNomeParaODesenho, aFestaVaiComecar, comESemInternet],
      [aListaDeMusicas, oMapaDoPasseio, doisConvites],
      [tresJeitosDeChuva, aCopiaEOOutro, oBarcoSumiu],
    ],
  },
  {
    nome: 'Procure no mural',
    sobre: 'Escolher a palavra da busca, ver quem escreveu e quando, e separar notícia de anúncio.',
    aprende: 'Procurar com uma palavra do pedido e escolher a página que responde.',
    casa: 'Antes de procurar algo na internet, perguntem: que palavra ajuda mais?',
    bncc: ['EF03CO07', 'EF03CO07', 'EF03CO09'],
    niveis: [
      [aFestaDaVila, aPalavraQueAjuda, noticiaOuAnuncio],
      [aFestaDaPipoca, quemViuOParquinho, oQueNaoCombina],
      [aTartarugaDoLago, oQueESoSeu, duasPistas],
    ],
  },
  {
    nome: 'Dois cartazes',
    sobre: 'Contar uma ideia com desenho, texto e cartazes, e mandar para a turma.',
    aprende: 'Escolher o que contar, pôr na ordem e guardar o que fez.',
    casa: 'Façam um cartaz para a porta da geladeira: o que a casa precisa saber hoje?',
    bncc: 'EF03CO08',
    niveis: [
      [umaEstrela, osDoisCartazes, oConviteDaTurma],
      [aBorboleta, comoPlantar, tresCartazes],
      [oTapete, oRecadoCuidadoso, doBilheteAoCartaz],
    ],
  },
]
