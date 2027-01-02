export type Child = { nome: string; ela?: boolean }
export type Stop = { rotulo: string; aviso: string; fim: string }
export type Figure = {
  dia: string
  depois: string
  fez: string
  em: string
  paradas: Stop[]
  boas: { desenho: string; texto: string; pequeno: boolean }[]
}

export const MOMENTOS = (
  [
    ['Higiene e roupa', 'banho dentes maos banheiro pentear unha cabelo trocar tenis casaco'],
    ['Comida', 'cafe lanche comer jantar agua'],
    [
      'Brincar',
      'blocos carrinhos boneca massinha desenhar bola quebra cabaninha bici pular parque musica cachorro',
    ],
    ['Telas', 'video jogar celular computador desligar'],
    ['Escola', 'escola van mochila licao ler'],
    ['Passeio', 'carro onibus mercado loja restaurante piscina festa cinema avo casa'],
    ['Saúde', 'medico dentista remedio vacina sangue terapia'],
    ['Em casa', 'visita guardar esperar quieto'],
    ['Hora de dormir', 'pijama historia dormir acordar'],
  ] satisfies [string, string][]
).map(([t, l]) => [t, l.split(' ')] as const)

export const FIGURAS: Record<string, Figure> = {
  banho: {
    dia: 'Banho',
    depois: 'é o banho',
    fez: 'foi pro banho',
    em: 'no banho',
    paradas: [
      {
        rotulo: 'Enxaguar o cabelo',
        aviso: 'Você enxágua o cabelo',
        fim: 'Você enxaguou o cabelo',
      },
    ],
    boas: [
      { desenho: 'barco', texto: 'Levar o barquinho', pequeno: true },
      { desenho: 'toalha', texto: 'Escolher a toalha', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  dentes: {
    dia: 'Dentes',
    depois: 'é escovar os dentes',
    fez: 'foi escovar os dentes',
    em: 'na hora dos dentes',
    paradas: [
      {
        rotulo: 'Escovar os de trás',
        aviso: 'Você escova os de trás',
        fim: 'Você escovou os de trás',
      },
    ],
    boas: [
      { desenho: 'escova', texto: 'Escolher a escova', pequeno: false },
      { desenho: 'companhia', texto: 'Escovar junto com você', pequeno: false },
    ],
  },
  maos: {
    dia: 'Lavar as mãos',
    depois: 'é lavar as mãos',
    fez: 'foi lavar as mãos',
    em: 'na hora das mãos',
    paradas: [
      {
        rotulo: 'Tirar todo o sabão',
        aviso: 'Você tira todo o sabão',
        fim: 'Você tirou todo o sabão',
      },
    ],
    boas: [
      { desenho: 'espuma', texto: 'Fazer bastante espuma', pequeno: true },
      { desenho: 'toalha', texto: 'Escolher a toalha', pequeno: false },
    ],
  },
  banheiro: {
    dia: 'Banheiro',
    depois: 'é o banheiro',
    fez: 'foi ao banheiro',
    em: 'no banheiro',
    paradas: [],
    boas: [
      { desenho: 'livro', texto: 'Levar um livrinho', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  pentear: {
    dia: 'Cabelo',
    depois: 'é pentear o cabelo',
    fez: 'foi pentear o cabelo',
    em: 'na hora do cabelo',
    paradas: [],
    boas: [
      { desenho: 'espelho', texto: 'Segurar o espelho', pequeno: false },
      { desenho: 'escolher', texto: 'Escolher o pente', pequeno: false },
    ],
  },
  unha: {
    dia: 'Unha',
    depois: 'é cortar a unha',
    fez: 'foi cortar a unha',
    em: 'na hora da unha',
    paradas: [
      {
        rotulo: 'Terminar esta mão',
        aviso: 'A gente termina esta mão',
        fim: 'Você terminou esta mão',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher o primeiro dedo', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  cabelo: {
    dia: 'Cortar o cabelo',
    depois: 'é cortar o cabelo',
    fez: 'foi cortar o cabelo',
    em: 'no corte do cabelo',
    paradas: [],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  trocar: {
    dia: 'Trocar de roupa',
    depois: 'é trocar de roupa',
    fez: 'foi trocar de roupa',
    em: 'na hora da roupa',
    paradas: [],
    boas: [{ desenho: 'camiseta', texto: 'Escolher a camiseta', pequeno: false }],
  },
  tenis: {
    dia: 'Tênis',
    depois: 'é calçar o tênis',
    fez: 'foi calçar o tênis',
    em: 'na hora do tênis',
    paradas: [],
    boas: [{ desenho: 'escolher', texto: 'Escolher o primeiro pé', pequeno: false }],
  },
  casaco: {
    dia: 'Casaco',
    depois: 'é colocar o casaco',
    fez: 'foi colocar o casaco',
    em: 'na hora do casaco',
    paradas: [],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um brinquedo no bolso', pequeno: true },
      { desenho: 'escolher', texto: 'Escolher o casaco', pequeno: false },
    ],
  },
  cafe: {
    dia: 'Café da manhã',
    depois: 'é o café da manhã',
    fez: 'foi tomar o café da manhã',
    em: 'no café da manhã',
    paradas: [
      {
        rotulo: 'Dar a última mordida',
        aviso: 'Você dá a última mordida',
        fim: 'Você deu a última mordida',
      },
    ],
    boas: [
      { desenho: 'copo', texto: 'Usar o copo preferido', pequeno: false },
      { desenho: 'escolher', texto: 'Ajudar a servir', pequeno: false },
    ],
  },
  lanche: {
    dia: 'Lanche',
    depois: 'tem o lanche',
    fez: 'foi lanchar',
    em: 'no lanche',
    paradas: [
      {
        rotulo: 'Dar a última mordida',
        aviso: 'Você dá a última mordida',
        fim: 'Você deu a última mordida',
      },
    ],
    boas: [
      { desenho: 'copo', texto: 'Usar o copo preferido', pequeno: false },
      { desenho: 'escolher', texto: 'Ajudar a servir', pequeno: false },
    ],
  },
  comer: {
    dia: 'Comer',
    depois: 'é hora de comer',
    fez: 'foi comer',
    em: 'na hora de comer',
    paradas: [
      {
        rotulo: 'Dar a última garfada',
        aviso: 'Você dá a última garfada',
        fim: 'Você deu a última garfada',
      },
    ],
    boas: [
      { desenho: 'copo', texto: 'Usar o copo preferido', pequeno: false },
      { desenho: 'brinquedo', texto: 'Levar um carrinho pra mesa', pequeno: true },
    ],
  },
  jantar: {
    dia: 'Jantar',
    depois: 'é o jantar',
    fez: 'foi jantar',
    em: 'no jantar',
    paradas: [
      {
        rotulo: 'Dar a última garfada',
        aviso: 'Você dá a última garfada',
        fim: 'Você deu a última garfada',
      },
    ],
    boas: [
      { desenho: 'copo', texto: 'Usar o copo preferido', pequeno: false },
      { desenho: 'brinquedo', texto: 'Levar um carrinho pra mesa', pequeno: true },
      { desenho: 'escolher', texto: 'Ajudar a servir', pequeno: false },
    ],
  },
  agua: {
    dia: 'Água',
    depois: 'é beber água',
    fez: 'foi beber água',
    em: 'na hora da água',
    paradas: [],
    boas: [{ desenho: 'copo', texto: 'Usar o copo preferido', pequeno: false }],
  },
  blocos: {
    dia: 'Blocos',
    depois: 'tem os blocos',
    fez: 'foi brincar de blocos',
    em: 'nos blocos',
    paradas: [
      { rotulo: 'Terminar a torre', aviso: 'Você termina a torre', fim: 'Você terminou a torre' },
      {
        rotulo: 'Colocar mais três peças',
        aviso: 'Você coloca mais três peças',
        fim: 'Você colocou as três peças',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher a primeira peça', pequeno: false }],
  },
  carrinhos: {
    dia: 'Carrinhos',
    depois: 'tem os carrinhos',
    fez: 'foi brincar de carrinho',
    em: 'nos carrinhos',
    paradas: [
      {
        rotulo: 'Colocar mais três na fila',
        aviso: 'Você coloca mais três na fila',
        fim: 'Você colocou os três na fila',
      },
      {
        rotulo: 'Estacionar os carrinhos',
        aviso: 'Você estaciona os carrinhos',
        fim: 'Você estacionou os carrinhos',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o primeiro carrinho', pequeno: false }],
  },
  boneca: {
    dia: 'Boneca',
    depois: 'tem a boneca',
    fez: 'foi brincar de boneca',
    em: 'na boneca',
    paradas: [
      {
        rotulo: 'Pôr a boneca pra dormir',
        aviso: 'Você põe a boneca pra dormir',
        fim: 'Você pôs a boneca pra dormir',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher a roupa da boneca', pequeno: false }],
  },
  massinha: {
    dia: 'Massinha',
    depois: 'tem a massinha',
    fez: 'foi brincar de massinha',
    em: 'na massinha',
    paradas: [
      {
        rotulo: 'Terminar este bichinho',
        aviso: 'Você termina este bichinho',
        fim: 'Você terminou o bichinho',
      },
      { rotulo: 'Fechar os potes', aviso: 'Você fecha os potes', fim: 'Você fechou os potes' },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher a cor', pequeno: false }],
  },
  desenhar: {
    dia: 'Desenho',
    depois: 'é desenhar',
    fez: 'foi desenhar',
    em: 'no desenho',
    paradas: [
      {
        rotulo: 'Terminar este desenho',
        aviso: 'Você termina este desenho',
        fim: 'Você terminou o desenho',
      },
      {
        rotulo: 'Pintar só mais uma parte',
        aviso: 'Você pinta só mais uma parte',
        fim: 'Você pintou a última parte',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher a cor', pequeno: false }],
  },
  bola: {
    dia: 'Bola',
    depois: 'tem a bola',
    fez: 'foi jogar bola',
    em: 'na bola',
    paradas: [
      {
        rotulo: 'Dar mais três chutes',
        aviso: 'Você dá mais três chutes',
        fim: 'Você deu os três chutes',
      },
    ],
    boas: [
      { desenho: 'companhia', texto: 'Jogar junto com você', pequeno: true },
      { desenho: 'escolher', texto: 'Dar o primeiro chute', pequeno: false },
    ],
  },
  quebra: {
    dia: 'Quebra-cabeça',
    depois: 'tem o quebra-cabeça',
    fez: 'foi montar o quebra-cabeça',
    em: 'no quebra-cabeça',
    paradas: [
      {
        rotulo: 'Encaixar mais três peças',
        aviso: 'Você encaixa mais três peças',
        fim: 'Você encaixou as três peças',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher a primeira peça', pequeno: false },
      { desenho: 'companhia', texto: 'Montar junto com você', pequeno: false },
    ],
  },
  cabaninha: {
    dia: 'Cabaninha',
    depois: 'é cabaninha',
    fez: 'foi brincar de cabaninha',
    em: 'na cabaninha',
    paradas: [
      {
        rotulo: 'Contar mais uma história',
        aviso: 'A gente conta mais uma história',
        fim: 'Você ouviu a última história',
      },
    ],
    boas: [
      { desenho: 'almofada', texto: 'Levar a almofada', pequeno: false },
      { desenho: 'pelucia', texto: 'Levar o bichinho de pelúcia', pequeno: true },
    ],
  },
  bici: {
    dia: 'Bicicleta',
    depois: 'tem a bicicleta',
    fez: 'foi andar de bicicleta',
    em: 'na bicicleta',
    paradas: [
      {
        rotulo: 'Dar a última volta',
        aviso: 'Você dá a última volta',
        fim: 'Você deu a última volta',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o caminho', pequeno: false }],
  },
  pular: {
    dia: 'Cama elástica',
    depois: 'tem a cama elástica',
    fez: 'foi pular na cama elástica',
    em: 'na cama elástica',
    paradas: [
      {
        rotulo: 'Dar mais dez pulos',
        aviso: 'Você dá mais dez pulos',
        fim: 'Você deu os dez pulos',
      },
    ],
    boas: [{ desenho: 'companhia', texto: 'Contar os pulos com você', pequeno: false }],
  },
  parque: {
    dia: 'Parquinho',
    depois: 'tem o parquinho',
    fez: 'foi ao parquinho',
    em: 'no parquinho',
    paradas: [
      {
        rotulo: 'Descer mais duas vezes',
        aviso: 'Você desce mais duas vezes no escorregador',
        fim: 'Você desceu as duas vezes',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher o primeiro brinquedo', pequeno: false },
      { desenho: 'brinquedo', texto: 'Levar o baldinho', pequeno: true },
    ],
  },
  musica: {
    dia: 'Música',
    depois: 'é ouvir música',
    fez: 'foi ouvir música',
    em: 'na música',
    paradas: [
      {
        rotulo: 'Ouvir esta até o fim',
        aviso: 'Você ouve esta música até o fim',
        fim: 'Você ouviu a música até o fim',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher a música', pequeno: false }],
  },
  cachorro: {
    dia: 'Passear com o cachorro',
    depois: 'é passear com o cachorro',
    fez: 'foi passear com o cachorro',
    em: 'no passeio',
    paradas: [
      {
        rotulo: 'Chegar até a esquina',
        aviso: 'A gente chega até a esquina',
        fim: 'Você foi até a esquina',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Segurar a guia', pequeno: false }],
  },
  video: {
    dia: 'Vídeo',
    depois: 'tem o vídeo',
    fez: 'foi ver o vídeo',
    em: 'no vídeo',
    paradas: [
      {
        rotulo: 'Ver este até o fim',
        aviso: 'Você vê este vídeo até o fim',
        fim: 'Você viu o vídeo até o fim',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o vídeo', pequeno: false }],
  },
  jogar: {
    dia: 'Videogame',
    depois: 'tem o videogame',
    fez: 'foi jogar videogame',
    em: 'no videogame',
    paradas: [
      {
        rotulo: 'Terminar esta partida',
        aviso: 'Você termina esta partida',
        fim: 'Você terminou a partida',
      },
      {
        rotulo: 'Terminar esta fase',
        aviso: 'Você termina esta fase',
        fim: 'Você terminou a fase',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o jogo', pequeno: false }],
  },
  celular: {
    dia: 'Jogo no celular',
    depois: 'tem o jogo no celular',
    fez: 'foi jogar no celular',
    em: 'no jogo',
    paradas: [
      {
        rotulo: 'Terminar esta partida',
        aviso: 'Você termina esta partida',
        fim: 'Você terminou a partida',
      },
      {
        rotulo: 'Terminar esta fase',
        aviso: 'Você termina esta fase',
        fim: 'Você terminou a fase',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o jogo', pequeno: false }],
  },
  computador: {
    dia: 'Computador',
    depois: 'tem o computador',
    fez: 'foi usar o computador',
    em: 'no computador',
    paradas: [
      { rotulo: 'Salvar e fechar', aviso: 'Você salva e fecha', fim: 'Você salvou e fechou' },
      {
        rotulo: 'Terminar esta parte',
        aviso: 'Você termina esta parte',
        fim: 'Você terminou a parte',
      },
    ],
    boas: [{ desenho: 'escolher', texto: 'Escolher o que abrir', pequeno: false }],
  },
  desligar: {
    dia: 'Desligar a tela',
    depois: 'é desligar a tela',
    fez: 'desligou a tela',
    em: 'na hora de desligar',
    paradas: [],
    boas: [{ desenho: 'escolher', texto: 'Apertar o botão', pequeno: false }],
  },
  escola: {
    dia: 'Escola',
    depois: 'é a escola',
    fez: 'foi pra escola',
    em: 'na escola',
    paradas: [],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um chaveiro preferido', pequeno: true },
      { desenho: 'musica', texto: 'Ouvir uma música no caminho', pequeno: false },
    ],
  },
  van: {
    dia: 'Van',
    depois: 'é a van',
    fez: 'foi pra van',
    em: 'na van',
    paradas: [],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'janela', texto: 'Ir na janela', pequeno: false },
    ],
  },
  mochila: {
    dia: 'Mochila',
    depois: 'é arrumar a mochila',
    fez: 'foi arrumar a mochila',
    em: 'na hora da mochila',
    paradas: [
      {
        rotulo: 'Guardar o último caderno',
        aviso: 'Você guarda o último caderno',
        fim: 'Você guardou o último caderno',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher o estojo', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  licao: {
    dia: 'Lição',
    depois: 'é a lição',
    fez: 'foi fazer a lição',
    em: 'na lição',
    paradas: [
      {
        rotulo: 'Terminar esta linha',
        aviso: 'Você termina esta linha',
        fim: 'Você terminou a linha',
      },
      {
        rotulo: 'Terminar esta conta',
        aviso: 'Você termina esta conta',
        fim: 'Você terminou a conta',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher por onde começar', pequeno: false },
      { desenho: 'lapis', texto: 'Usar o lápis preferido', pequeno: false },
    ],
  },
  ler: {
    dia: 'Livro',
    depois: 'tem o livro',
    fez: 'foi ler',
    em: 'no livro',
    paradas: [
      {
        rotulo: 'Ler até o fim da página',
        aviso: 'Você lê até o fim da página',
        fim: 'Você leu até o fim da página',
      },
    ],
    boas: [
      { desenho: 'livro', texto: 'Escolher o livro', pequeno: false },
      { desenho: 'almofada', texto: 'Ler na almofada', pequeno: false },
    ],
  },
  carro: {
    dia: 'Carro',
    depois: 'é o carro',
    fez: 'foi pro carro',
    em: 'no carro',
    paradas: [],
    boas: [
      { desenho: 'musica', texto: 'Escolher a música', pequeno: false },
      { desenho: 'janela', texto: 'Ir na janela', pequeno: false },
    ],
  },
  onibus: {
    dia: 'Ônibus',
    depois: 'é o ônibus',
    fez: 'foi pro ônibus',
    em: 'no ônibus',
    paradas: [],
    boas: [
      { desenho: 'janela', texto: 'Ir na janela', pequeno: false },
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
    ],
  },
  mercado: {
    dia: 'Mercado',
    depois: 'é o mercado',
    fez: 'foi ao mercado',
    em: 'no mercado',
    paradas: [
      {
        rotulo: 'Pegar a última coisa',
        aviso: 'A gente pega a última coisa',
        fim: 'Você pegou a última coisa',
      },
    ],
    boas: [
      { desenho: 'escolher', texto: 'Escolher uma fruta', pequeno: false },
      { desenho: 'lista', texto: 'Riscar a lista', pequeno: false },
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
    ],
  },
  loja: {
    dia: 'Loja',
    depois: 'é a loja',
    fez: 'foi à loja',
    em: 'na loja',
    paradas: [],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
    ],
  },
  restaurante: {
    dia: 'Restaurante',
    depois: 'é o restaurante',
    fez: 'foi ao restaurante',
    em: 'no restaurante',
    paradas: [
      {
        rotulo: 'Dar a última garfada',
        aviso: 'Você dá a última garfada',
        fim: 'Você deu a última garfada',
      },
    ],
    boas: [
      { desenho: 'lapis', texto: 'Levar coisas de desenhar', pequeno: false },
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
    ],
  },
  piscina: {
    dia: 'Piscina',
    depois: 'tem a piscina',
    fez: 'foi à piscina',
    em: 'na piscina',
    paradas: [
      {
        rotulo: 'Dar o último mergulho',
        aviso: 'Você dá o último mergulho',
        fim: 'Você deu o último mergulho',
      },
    ],
    boas: [
      { desenho: 'boia', texto: 'Levar a boia', pequeno: true },
      { desenho: 'toalha', texto: 'Escolher a toalha', pequeno: false },
    ],
  },
  festa: {
    dia: 'Festa',
    depois: 'tem a festa',
    fez: 'foi à festa',
    em: 'na festa',
    paradas: [{ rotulo: 'Comer o bolo', aviso: 'Você come o bolo', fim: 'Você comeu o bolo' }],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'quieto', texto: 'Combinar um canto quieto', pequeno: false },
    ],
  },
  cinema: {
    dia: 'Cinema',
    depois: 'é o cinema',
    fez: 'foi ao cinema',
    em: 'no cinema',
    paradas: [
      {
        rotulo: 'Ver o filme até o fim',
        aviso: 'Você vê o filme até o fim',
        fim: 'Você viu o filme até o fim',
      },
    ],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'escolher', texto: 'Escolher o lugar', pequeno: false },
    ],
  },
  avo: {
    dia: 'Vovó',
    depois: 'é a casa da vó',
    fez: 'foi pra casa da vó',
    em: 'na casa da vó',
    paradas: [
      { rotulo: 'Dar tchau pra vó', aviso: 'Você dá tchau pra vó', fim: 'Você deu tchau pra vó' },
    ],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
      { desenho: 'livro', texto: 'Levar um livro', pequeno: false },
    ],
  },
  casa: {
    dia: 'Casa',
    depois: 'é a nossa casa',
    fez: 'foi pra casa',
    em: 'em casa',
    paradas: [],
    boas: [
      { desenho: 'almofada', texto: 'Descansar na almofada', pequeno: false },
      { desenho: 'brinquedo', texto: 'Voltar pro brinquedo que ficou', pequeno: true },
    ],
  },
  medico: {
    dia: 'Médico',
    depois: 'é o médico',
    fez: 'foi ao médico',
    em: 'no médico',
    paradas: [],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'companhia', texto: 'Segurar a sua mão', pequeno: false },
    ],
  },
  dentista: {
    dia: 'Dentista',
    depois: 'é o dentista',
    fez: 'foi ao dentista',
    em: 'no dentista',
    paradas: [],
    boas: [
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
      { desenho: 'companhia', texto: 'Segurar a sua mão', pequeno: false },
    ],
  },
  remedio: {
    dia: 'Remédio',
    depois: 'é o remédio',
    fez: 'tomou o remédio',
    em: 'na hora do remédio',
    paradas: [],
    boas: [{ desenho: 'copo', texto: 'Beber água depois', pequeno: false }],
  },
  vacina: {
    dia: 'Vacina',
    depois: 'é a vacina',
    fez: 'tomou a vacina',
    em: 'na vacina',
    paradas: [],
    boas: [
      { desenho: 'companhia', texto: 'Segurar a sua mão', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  sangue: {
    dia: 'Tirar sangue',
    depois: 'é tirar sangue',
    fez: 'tirou sangue',
    em: 'na hora de tirar sangue',
    paradas: [],
    boas: [
      { desenho: 'companhia', texto: 'Segurar a sua mão', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  terapia: {
    dia: 'Terapia',
    depois: 'é a terapia',
    fez: 'foi à terapia',
    em: 'na terapia',
    paradas: [
      {
        rotulo: 'Guardar a última peça',
        aviso: 'Você guarda a última peça',
        fim: 'Você guardou a última peça',
      },
    ],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
      { desenho: 'escolher', texto: 'Escolher por onde começar', pequeno: false },
    ],
  },
  visita: {
    dia: 'Visita',
    depois: 'tem visita',
    fez: 'foi receber a visita',
    em: 'com a visita',
    paradas: [{ rotulo: 'Dar tchau', aviso: 'Você dá tchau', fim: 'Você deu tchau' }],
    boas: [
      { desenho: 'quieto', texto: 'Ir pro quarto quando quiser', pequeno: false },
      { desenho: 'brinquedo', texto: 'Mostrar um brinquedo', pequeno: true },
    ],
  },
  guardar: {
    dia: 'Guardar os brinquedos',
    depois: 'é guardar os brinquedos',
    fez: 'foi guardar os brinquedos',
    em: 'na hora de guardar',
    paradas: [
      {
        rotulo: 'Guardar os três últimos',
        aviso: 'Você guarda os três últimos',
        fim: 'Você guardou os três últimos',
      },
    ],
    boas: [
      { desenho: 'companhia', texto: 'Guardar junto com você', pequeno: false },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
    ],
  },
  esperar: {
    dia: 'Esperar',
    depois: 'é esperar um pouquinho',
    fez: 'esperou um pouquinho',
    em: 'na espera',
    paradas: [],
    boas: [
      { desenho: 'brinquedo', texto: 'Levar um brinquedo', pequeno: true },
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
      { desenho: 'lapis', texto: 'Levar coisas de desenhar', pequeno: false },
    ],
  },
  quieto: {
    dia: 'Canto quieto',
    depois: 'é o canto quieto',
    fez: 'foi pro canto quieto',
    em: 'no canto quieto',
    paradas: [],
    boas: [
      { desenho: 'almofada', texto: 'Levar a almofada', pequeno: false },
      { desenho: 'fone', texto: 'Levar o fone', pequeno: false },
    ],
  },
  pijama: {
    dia: 'Pijama',
    depois: 'é pôr o pijama',
    fez: 'foi pôr o pijama',
    em: 'na hora do pijama',
    paradas: [],
    boas: [{ desenho: 'escolher', texto: 'Escolher o pijama', pequeno: false }],
  },
  historia: {
    dia: 'História',
    depois: 'tem a história',
    fez: 'foi ouvir a história',
    em: 'na história',
    paradas: [
      {
        rotulo: 'Ler até o fim da página',
        aviso: 'A gente lê até o fim da página',
        fim: 'Você ouviu até o fim da página',
      },
    ],
    boas: [
      { desenho: 'livro', texto: 'Escolher o livro', pequeno: false },
      { desenho: 'pelucia', texto: 'Levar o bichinho de pelúcia', pequeno: true },
    ],
  },
  dormir: {
    dia: 'Dormir',
    depois: 'é dormir',
    fez: 'foi dormir',
    em: 'na hora de dormir',
    paradas: [],
    boas: [
      { desenho: 'pelucia', texto: 'Levar o bichinho de pelúcia', pequeno: true },
      { desenho: 'musica', texto: 'Ouvir uma música baixinha', pequeno: false },
    ],
  },
  acordar: {
    dia: 'Acordar',
    depois: 'é acordar',
    fez: 'acordou',
    em: 'na hora de acordar',
    paradas: [],
    boas: [
      { desenho: 'musica', texto: 'Ouvir uma música', pequeno: false },
      { desenho: 'janela', texto: 'Abrir a janela', pequeno: false },
    ],
  },
}
/** Troca {ele/ela} e {nome}. */
export const fala = (t: string, filho: Child) =>
  t
    .replaceAll('{nome}', filho.nome)
    .replace(/\{([^{}/]*)\/([^{}/]*)\}/g, (_, m, f) => (filho.ela ? f : m))
const DEZ = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez']
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/* ── Agora e depois ── */
/** Serve para figura sem ponto de parada e para foto de casa. */
export const PARADA_LIVRE = {
  rotulo: 'Terminar o que tá fazendo',
  aviso: 'Você termina isso',
  fim: 'Você parou na hora combinada',
}
export const aviso = (min: number, parada: Stop, depois: string) =>
  `“Mais ${DEZ[min] ?? min} ${min === 1 ? 'minuto' : 'minutos'}. ${parada.aviso}, e depois ${depois}.”`
export const conseguiu = (parada: Stop, fez: string) => `“${parada.fim} e ${fez}!”`
export const oDia = (figuras: Figure[]) => `“${figuras.map((f) => `${f.dia}.`).join(' ')}”`
export const MOTIVOS = {
  Choveu: 'Choveu.',
  Fechou: 'Tá fechado.',
  'Ficou tarde': 'Ficou tarde.',
  Outro: 'O plano mudou.',
}
export const mudou = (
  motivo: keyof typeof MOTIVOS,
  sai: Figure,
  entra: Figure,
  continua?: Figure,
) =>
  `“${MOTIVOS[motivo]} ${sai.dia}, não. Hoje ${entra.depois}.${continua ? ` Depois ${continua.depois}, igualzinho.` : ''}”`
/** Foto de casa: o nome que a família escreveu entra no lugar das palavras da figura. */
export const daFoto = (nome: string): Figure => ({
  dia: nome,
  depois: `é ${nome}`,
  fez: 'conseguiu parar',
  em: 'nessa hora',
  paradas: [],
  boas: [],
})
/** As figuras que dá pra receber numa espera, com o nome do objeto. */
export const ESPERA = {
  carrinhos: ['o carrinho', 'É seu!'],
  agua: ['a água', 'É sua!'],
  lanche: ['o lanche', 'É seu!'],
  blocos: ['os blocos', 'São seus!'],
  boneca: ['a boneca', 'É sua!'],
  massinha: ['a massinha', 'É sua!'],
  desenhar: ['os lápis', 'São seus!'],
  bola: ['a bola', 'É sua!'],
  quebra: ['a peça', 'É sua!'],
  ler: ['o livro', 'É seu!'],
  jogar: ['o controle', 'É seu!'],
  celular: ['o celular', 'É sua vez!'],
}
/** Os tamanhos da espera, em segundos. "Ficou fácil" sobe um, "Ficou difícil" desce um. */
export const TAMANHOS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60]
/** O que a pessoa marcou na atividade da aula 4. */
export const COMECO = { 'Quase nada': 1, 'Uns segundos': 3, 'Um minutinho': 30 }
export const espera = (id: keyof typeof ESPERA, s: number) => ({
  mostre: `Mostre ${ESPERA[id][0]} e fale`,
  frase:
    s === 1
      ? `“${ESPERA[id][1]} Vamos contar um?”`
      : s <= 10
        ? `“${ESPERA[id][1]} Vamos contar até ${DEZ[s]}?”`
        : `“${ESPERA[id][1]} Quando as bolas encherem, eu te dou.”`,
  fim:
    s <= 10
      ? '“Você esperou eu contar! Agora é a sua vez.”'
      : '“Você esperou as bolas encherem! Agora é a sua vez.”',
  parou: 'Entregue agora, com calma. A espera é que tava grande.',
})
export const DIFICIL = {
  agora:
    'Fique perto e fale pouco. O combinado continua valendo, sem sermão e sem mais dez minutos.',
  mudar: [
    ['Avisar mais cedo', 'Dez minutos, em vez de cinco.'],
    ['Escolher outro ponto de parada', 'Um que chegue mais rápido.'],
  ],
}

/* ── Diário das crises ── */
/** id: nome, pista que aparece no ajuste, o ajuste e a ferramenta que ele abre. */
export const CORPO = {
  bem: ['Tava bem'],
  sono: ['Dormiu mal', 'Nos dias de sono ruim, pedir menos e deixar o treino pra depois'],
  fome: ['Com fome', 'Oferecer um lanche antes da hora que costuma ser difícil'],
  dor: ['Com dor'],
  diferente: [
    'Dia diferente',
    'Nos dias diferentes, mostrar o dia com duas ou três figuras',
    'agora:dia',
  ],
  cansado: ['{Cansado/Cansada}', 'Dar um tempo quieto antes de pedir qualquer coisa'],
}
export const ANTES = {
  barulho: ['Barulho', 'Desligar a televisão antes de chamar pro jantar ou pro banho'],
  parar: ['Hora de parar', 'Mostrar quanto falta antes de parar', 'agora:parar'],
  mudou: ['Mudança de planos', 'Mostrar a mudança com figura, assim que você souber', 'agora:dia'],
  espera: ['Espera', 'Treinar uma espera pequena nos dias bons', 'agora:espera'],
  nao: ['Ouviu um não', 'Falar o não e mostrar quando vai ser a vez', 'agora:dia'],
  tarefa: ['Tarefa difícil', 'Diminuir a tarefa e ensinar a pedir ajuda'],
  errou: ['Errou ou perdeu', 'Ficar perto quando {ele/ela} erra e oferecer duas ajudas curtas'],
  dizer: ['Não conseguiu dizer', 'Treinar um pedido só, brincando, nos dias calmos'],
  gente: ['Muita gente', 'Ir num horário mais vazio e ficar menos tempo'],
  luz: ['Luz ou cheiro', 'Diminuir a luz ou o cheiro antes de {ele/ela} chegar'],
}
export const FEZ = {
  grito: 'Gritou ou chorou',
  chao: 'Foi pro chão',
  ouvido: 'Tapou os ouvidos',
  bateu: 'Bateu ou jogou',
  correu: 'Saiu correndo',
  travou: 'Travou e ficou {quieto/quieta}',
  machucou: 'Se machucou',
}
export const TEMPO = ['Até 5 min', '5 a 20 min', 'Mais de 20']
export const DEPOIS = {
  saiu: 'Saiu do lugar',
  acabou: 'A tarefa acabou',
  ganhou: 'Ganhou o que queria',
  perto: 'Alguém chegou perto',
  sozinho: 'Ficou {sozinho/sozinha}',
  nada: 'Nada mudou',
}
export const AJUDOU = {
  quieto: 'Lugar quieto',
  pouco: 'Falar pouco',
  som: 'Desligar o som',
  colo: 'Colo ou abraço',
  fone: 'Fone',
  tempo: 'Dar tempo',
}
/** O que deu certo: nome e frase. Em "pediu", a frase segue o jeito de pedir do combinado. */
export const PEDIU = {
  palavra: '“Você me falou, e eu entendi!”',
  figura: '“Você me deu a figura, e eu entendi!”',
  gesto: '“Você fez o sinal, e eu entendi!”',
  aparelho: '“Você usou o aparelho, e eu entendi!”',
  nao: '“Você me pediu, e eu entendi!”',
}
export const CERTO = {
  pediu: ['Pediu do jeito {dele/dela}', null],
  esperou: ['Esperou', '“Você esperou a sua vez!”'],
  parou: ['Parou na hora combinada', '“Você parou na hora que a gente combinou!”'],
  mudou: ['Aceitou a mudança', '“O plano mudou, e você conseguiu vir junto!”'],
  voltou: ['Errou e voltou', '“Você ficou {bravo/brava} e voltou!”'],
  outra: ['Outra coisa', 'Fale exatamente o que você viu, do seu jeito.'],
}
export const FIM_DO_TESTE = {
  menos: [
    '{pista} apareceu menos',
    'Pode ter sido o ajuste, e pode ter sido outra coisa também. Se tá ajudando, vale continuar.',
  ],
  igual: [
    'Ainda não mudou',
    'Então o caminho não era esse, e agora você já sabe. Vocês não fizeram nada de errado.',
  ],
  mais: [
    '{pista} apareceu mais vezes',
    'Pare esse ajuste por enquanto e converse com quem acompanha {o/a} {nome}. Leve o resumo, que ele ajuda.',
  ],
  poucos: [
    'Ainda é cedo pra saber',
    'Vocês fizeram em poucos dias, e tudo bem. Dá pra tentar por mais duas semanas ou escolher um ajuste mais fácil.',
  ],
}

/* ── Na hora da crise ── */
export const AJUDA = {
  quarto: 'ir pro quarto',
  fone: 'usar o fone',
  perto: 'ficar perto',
  apertar: 'apertar a almofada',
  agua: 'beber água',
}
/** Na rua não tem quarto nem almofada. */
export const SO_EM_CASA = ['quarto', 'apertar']
export const ajuda = (ids: string[], rua = false) => {
  const l = ids
    .filter((x) => !rua || !SO_EM_CASA.includes(x))
    .map((x) => AJUDA[x as keyof typeof AJUDA] ?? x)
  if (!l.length) return ''
  return `${maiuscula(l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : (l[0] ?? ''))}.`
}
export const ABRACO = {
  gosta: 'Ofereça um abraço. Se {ele/ela} quiser, dê.',
  vier: 'Abraço, só se {ele/ela} vier.',
  nao: 'Sem abraço. Ficar perto já ajuda.',
  vazio: 'Não abrace de surpresa. Espere {ele/ela} vir.',
}
/** x: o que a pessoa escreveu (a palavra, o que tem na figura ou o gesto). */
export const PEDIDO = {
  palavra: (x: string) => `{Ele/Ela} fala ${x ? `“${x}”` : 'uma palavra'}. Atenda na hora.`,
  figura: (x: string) => `{Ele/Ela} entrega a figura${x ? `: ${x}` : ''}. Atenda na hora.`,
  gesto: (x: string) => `{Ele/Ela} faz um gesto${x ? `: ${x}` : ''}. Atenda na hora.`,
  aparelho: () => `{Ele/Ela} pede pelo aparelho. Atenda na hora.`,
  nao: () => `{Ele/Ela} ainda não tem um pedido combinado. Dê uma pausa mesmo sem {ele/ela} pedir.`,
}
export const CAMPO_DO_PEDIDO = {
  palavra: 'Qual palavra?',
  figura: 'O que tem na figura?',
  gesto: 'Como é o gesto?',
}
/** Depois da crise: acolher, pela dificuldade. As chaves são as do Diário. */
export const ACOLHER = {
  barulho: '“Tava muito barulho, né? Foi difícil pra você.”',
  parar: '“Você queria continuar, e a gente teve que parar. Foi difícil, né?”',
  mudou: '“O plano mudou de repente. Foi difícil, né?”',
  espera: '“Demorou muito, né? Esperar foi difícil pra você.”',
  nao: '“Você queria muito, e eu falei que não. Foi difícil, né?”',
  tarefa: '“Aquilo tava difícil, né? Cansa mesmo.”',
  errou: '“Não saiu do jeito que você queria. Deu raiva, né?”',
  dizer: '“Você queria me mostrar uma coisa, e eu não entendi. Foi difícil, né?”',
  gente: '“Tinha muita gente, né? Foi difícil pra você.”',
  luz: '“Tinha uma coisa te incomodando lá, né? Foi difícil pra você.”',
  naosei: '“Foi difícil pra você, né? Eu tô aqui.”',
}
/** E mostrar outro jeito, pelo pedido que a família combinou. */
export const OUTRO_JEITO = {
  palavra: (x: string) =>
    `“Da próxima vez, me fala ${x ? `‘${x}’` : '‘pausa’'}.” E fale junto, uma vez.`,
  figura: () => '“Da próxima vez, me dá essa.” E mostre a figura.',
  gesto: () => '“Da próxima vez, faz assim.” E mostre o gesto.',
  aparelho: () => '“Da próxima vez, me mostra aqui.” E aponte no aparelho.',
  nao: () => '“Da próxima vez, me puxa pela mão.” E mostre como é.',
  naoTeen: () => '“Da próxima vez, o que te ajuda?” E espere a resposta, sem pressa.',
}
/** Os três lembretes usam o mesmo e-mail. O assunto não fala em crise: outra pessoa pode ver a tela do celular. */
export const EMAIL = {
  assunto: 'O lembrete que você pediu',
  texto: 'Oi! Você pediu pra gente te lembrar hoje. Quando der, é só tocar no botão.',
  botao: 'Abrir',
  sair: 'Não quero mais este lembrete',
}
