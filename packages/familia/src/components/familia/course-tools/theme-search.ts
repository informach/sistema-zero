import rawLexicon from './lexicon.json'
import themes from './themes.json'

const lexicon: Record<string, { name: string }> = rawLexicon

/** O que a criança chama pelo nome e que mora dentro de um assunto do catálogo. */
const aliases: Record<string, string> = {
  gato: 'gato cachorro cão cadela pet bicho bichinho cavalo passarinho pássaro leão tigre onça elefante macaco urso coelho hamster vaca fazenda zoológico papagaio cobra jacaré girafa',
  dino: 'dino fóssil t-rex trex tiranossauro jurássico',
  oceano: 'peixe tubarão baleia golfinho polvo sereia aquário praia tartaruga submarino',
  planta: 'flor árvore horta floresta cacto girassol',
  inseto: 'borboleta formiga abelha joaninha besouro aranha minhoca grilo',
  clima: 'chuva tempestade raio trovão vento furacão tornado neve arco-íris',
  ambiente: 'reciclagem reciclar lixo natureza sustentabilidade',
  trofeu: 'tênis handebol ginástica atletismo olimpíada rúgbi golfe surfe campeonato',
  bola: 'bola gol futebol goleiro copa flamengo corinthians palmeiras neymar messi',
  futsal: 'quadra salão',
  quadra: 'nba cesta',
  luta: 'judô karatê caratê capoeira jiu-jítsu jiujitsu boxe ninja kung fu taekwondo',
  natacao: 'piscina nadar mergulho surfe',
  skate: 'patinete longboard',
  patins: 'patinação patinete',
  bicicleta: 'bike ciclismo bmx',
  trilha: 'acampamento acampar barraca floresta montanha explorador pescaria pesca',
  danca: 'balé ballet hip-hop kpop k-pop tiktok funk',
  escalada: 'montanha parkour',
  corrida: 'correr pega-pega atletismo maratona',
  musica: 'cantor cantora kpop k-pop rap funk rock show',
  instrumento: 'violão guitarra bateria piano teclado flauta tambor ukulele',
  canto: 'cantar cantor cantora karaokê coral',
  palco: 'circo palhaço peça ator atriz fantoche imitação',
  som: 'podcast rádio',
  audiolivro: 'ouvir',
  magica: 'mágico truque bruxo harry potter',
  arte: 'arte desenhar colorir kawaii rabisco',
  pintura: 'pintar tinta aquarela colorir',
  artesanato: 'pulseira miçanga crochê costura bijuteria',
  dobradura: 'origami papel avião',
  foto: 'câmera selfie',
  moda: 'roupa look vestido tênis estilista',
  modelar: '3d impressora',
  jogar:
    'jogo videogame game minecraft roblox fortnite free fire mario sonic pokémon playstation xbox nintendo celular tablet computador among us',
  blocos: 'minecraft roblox construir',
  robo: 'robótica transformers inteligência artificial',
  programar: 'programador código computador scratch hacker aplicativo inteligência artificial',
  cartas: 'uno baralho pokémon truco',
  tabuleiro: 'xadrez dama ludo dominó banco imobiliário',
  logica: 'charada adivinha matemática número sudoku detetive escape labirinto caça-palavras',
  quadrinhos: 'desenho bluey peppa patrulha canina bob esponja disney turma da mônica',
  filme: 'cinema disney pixar marvel',
  serie: 'novela netflix',
  anime: 'naruto dragon ball one piece pokémon',
  humor: 'piada meme engraçado palhaço',
  criador: 'youtube youtuber vídeo tiktok influenciador streamer',
  edicao: 'vídeo tiktok',
  conto: 'conto fada princesa príncipe castelo lenda folclore saci',
  livro: 'ler leitura harry potter',
  escrita: 'escrever diário poema poesia carta',
  manga: 'naruto dragon ball one piece',
  hq: 'gibi turma da mônica marvel batman homem-aranha',
  fantasia:
    'princesa príncipe unicórnio super-herói superherói herói heroína fada dragão sereia monstro zumbi fantasma vampiro bruxa vilão castelo marvel batman homem-aranha frozen elsa disney ninja terror',
  boneca: 'boneca casinha barbie bebê bebezinho urso pelúcia polly lol',
  janelas: 'aeroporto piloto helicóptero jato paraquedas balão',
  carro: 'corrida ferrari fórmula kart automóvel',
  moto: 'motocicleta motocross',
  caminhao: 'trator escavadeira guindaste bombeiro carreta betoneira',
  trem: 'locomotiva ferrovia maria-fumaça',
  espaco:
    'foguete astronauta planeta lua estrela galáxia alienígena et extraterrestre marte sistema solar universo',
  ciencia: 'cientista laboratório química experimento corpo humano vulcão',
  mapa: 'bússola',
  viagem: 'viajar praia hotel férias mala parque diversões montanha-russa',
  historia: 'egito pirâmide múmia castelo cavaleiro medieval guerra viking antigo',
  tecnica: 'motor engrenagem ferramenta inventor máquina eletrônica',
  geografia: 'país bandeira mundo cidade continente capital vulcão',
  cozinha: 'bolo comida cozinhar pizza sorvete chocolate doce brigadeiro hambúrguer fruta cupcake',
  lar: 'casa quarto decorar móvel',
  amizade: 'amigo amiga escola festa aniversário família',
  profissao:
    'médico médica veterinário bombeiro polícia policial professor professora astronauta ambulância trabalho loja mercado',
  idiomas: 'inglês espanhol língua libras japonês coreano',
  maquiagem: 'maquiagem unha cabelo batom skincare perfume penteado',
  colecao: 'álbum figurinha pokémon adesivo miniatura',
  pecas: 'lego montar encaixar encaixe',
  carrinho: 'carro hot wheels pista corrida autorama controle remoto',
  tesouro: 'pirata ilha baú detetive escape',
  puzzle: 'cubo mágico montar',
  argila: 'massinha slime geleca barro modelar',
  pipa: 'pipa papagaio cafifa',
}

function searchWords(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => {
      if (word === 'caes') return 'cao'
      if (word === 'gols') return 'gol'
      return word
        .replace(/oes$/, 'ao')
        .replace(/ais$/, 'al')
        .replace(/zes$/, 'z')
        .replace(/res$/, 'r')
        .replace(/ns$/, 'm')
        .replace(/([^s])s$/, '$1')
    })
}
const names = (ids: string[]) => searchWords(ids.map((id) => lexicon[id]?.name ?? '').join(' '))
const index = themes.map((t) => ({
  name: searchWords(t.name),
  alias: searchWords(aliases[t.key] ?? ''),
  group: searchWords(t.group),
  // O que aparece no jogo inteiro. Os adereços só entram quando nada mais serve.
  items: names(t.items),
  props: names([t.hero, t.goal, t.wall, t.find, t.confuse, ...t.stepArt]),
}))
const PROPS = 8
const NONE = 9

/** Quanto menor, mais perto do que foi escrito: primeiro o nome do assunto, por último o adereço. */
function distance(word: string, t: (typeof index)[number]): number {
  const starts = (x: string) => x.startsWith(word)
  if (t.name[0] === word) return t.name.length === 1 ? 0 : 1
  if (t.alias.includes(word)) return 2
  if (t.name.some(starts)) return 3
  if (t.alias.some(starts)) return 4
  if (word.length > 2 && t.name.some((x) => x.includes(word))) return 5
  if (t.group.some(starts)) return 6
  if (t.items.some(starts)) return 7
  return t.props.some(starts) ? PROPS : NONE
}
const LINKING = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'com', 'no', 'na'])

export function matchingThemes(query: string) {
  const all = searchWords(query)
  const meaningful = all.filter((word) => !LINKING.has(word))
  const words = meaningful.length ? meaningful : all
  if (!words.length) return themes
  const ranked = themes.map((theme, i) => {
    const each = words.map((word) => distance(word, index[i]!))
    return {
      theme,
      far: Math.max(...each),
      near: Math.min(...each),
      sum: each.reduce((a, b) => a + b),
    }
  })
  let found = ranked.filter((x) => x.far < NONE)
  // Frase comprida: vale a palavra que o catálogo conhece ("boneca da Moana").
  if (!found.length) found = ranked.filter((x) => x.near < 5)
  if (found.some((x) => x.far < PROPS)) found = found.filter((x) => x.far !== PROPS)
  return found.sort((a, b) => a.far - b.far || a.sum - b.sum).map((x) => x.theme)
}
