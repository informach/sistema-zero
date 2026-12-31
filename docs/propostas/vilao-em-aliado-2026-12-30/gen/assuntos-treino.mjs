/** Os 85 assuntos do "Criar um jogo" no visual novo: o cenário de cada um, o que fica no caminho e os desenhos que mudaram. Só entra aqui o que é diferente de themes.json. */
import { C, E, P, R } from './arte-treino.mjs'; import { LUGAR } from './cenarios-treino.mjs'; import './lugares-treino.mjs'
const T = '#142d53', L = (d, w = 3.4, c = T) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, SEM = 'stroke="none"'

/** Desenhos pequenos, na caixa de 108 × 88 dos outros. "tenis" substitui o que existe, que tinha um gato dentro. */
export const DESENHOS = {
  tenis: ['o tênis', `<g transform="translate(9 14) scale(1.16)">${P('M0 34V8Q0 0 9 0h13q6 0 8 6 6 12 26 14 16 3 16 14z', '#5E95FF')}${P('M-2 34h76v5q0 7-8 7H6q-8 0-8-7z', '#fff')}${L('M26 12l8-6M33 18l8-6', 2.8, '#fff')}${L('M4 14q8 2 16-2', 3.4, '#fff')}</g>`],
  aviaopapel: ['o avião de papel', `${P('M4 42 104 10 40 54z', '#fff')}${P('M104 10 54 60l26 16z', '#EAF3FF')}${P('M104 10 40 54v26l14-20z', '#A8C8FF')}`],
  cestinha: ['a cesta', `${L('M24 42Q26 8 54 8t30 34', 9)}${L('M24 42Q26 8 54 8t30 34', 3.4, '#E8B36A')}${P('M14 44h80l-9 32q-2 6-8 6H31q-6 0-8-6z', '#E8B36A')}${L('M20 58h68M24 70h60M38 46l3 34M54 46v35M70 46l-3 34', 2.6, '#A66C34')}${R(8, 38, 92, 12, 6, '#F6C98D')}`],
  correio: ['a caixa de correio', `${R(48, 52, 12, 32, 2, '#A9713F')}${P('M18 54V32q0-18 18-18h38q18 0 18 18v22z', '#F76B61')}${P('M18 54V32q0-18 18-18t18 18v22z', '#FF9A8B')}${L('M26 36h20', 5)}${L('M80 30V8', 4)}${P('M80 8h16v11H80z', '#FFCB45')}`],
  estante: ['a estante', `${R(16, 6, 76, 76, 6, '#C98A4B')}${R(23, 13, 62, 28, 2, '#7A4F33', 'stroke-width="2.6"')}${R(23, 48, 62, 27, 2, '#7A4F33', 'stroke-width="2.6"')}${[[27, 18, 9, 23, '#F76B61'], [36, 21, 8, 20, '#FFCB45'], [44, 17, 10, 24, '#63D6B8'], [57, 22, 8, 19, '#5E95FF'], [67, 18, 11, 23, '#B6A4F7'], [27, 54, 11, 21, '#5E95FF'], [38, 51, 8, 24, '#FF9150'], [50, 55, 9, 20, '#F76B61'], [59, 52, 9, 23, '#FFCB45'], [70, 55, 9, 20, '#63D6B8']].map(([x, y, w, h, c]) => R(x, y, w, h, 1.5, c, 'stroke-width="2.4"')).join('')}`],
  recicla: ['a lixeira de reciclar', `${P('M24 26h60l-6 52q-1 6-7 6H37q-6 0-7-6z', '#4DB36A')}${R(16, 14, 76, 13, 6, '#63CE8C')}${R(44, 5, 20, 10, 4, '#63CE8C')}${L('M45 48l9-13 9 13M67 53l4 13H58M50 66H37l5-13', 4.200, '#fff')}`],
  cartola: ['a cartola', `${P('M30 66 26 16q28-10 56 0l-4 50z', '#3B4C7E')}${P('M29 50h50l-1 14H30z', '#F76B61')}${E(54, 68, 48, 12, '#3B4C7E')}${P('M30 62q24 9 48 0', 'none')}${L('M36 22l2 20', 3.4, '#8FA0C2')}`],
  mesa: ['a mesa', `${L('M30 46 22 82M78 46l8 36M54 50v30', 9)}${L('M30 46 22 82M78 46l8 36M54 50v30', 3.4, '#C98A4B')}${E(54, 40, 49, 18, '#F6C98D')}${E(54, 37, 34, 10, '#5FBF7A')}`],
  tenda: ['a barraca de acampar', `${E(54, 79, 50, 6, '#8FD18C', SEM)}${P('M54 12 8 78h92z', '#FF9150')}${P('M54 12 36 78h38z', '#2A3C66')}${P('M54 12 36 78l-12-1zM54 12l20 66 12-1z', '#FFCB45')}${L('M54 12l-5-7M54 12l5-7M8 78l-5 5M100 78l5 5')}`],
}
/** O nome falado do que cada cenário põe no caminho. */
/** O que o jogo fala na batida: [“Ai! Aqui tem …”, “O robô …”]. Os 17 primeiros são os do cenário. Os sete últimos são desenhos do dicionário. */
export const NO_CAMINHO = {
  pedra: ['pedra', 'bateu na pedra'], feno: ['feno', 'bateu no feno'], arbusto: ['um arbusto', 'bateu no arbusto'], coral: ['coral', 'bateu no coral'], cone: ['um cone', 'bateu no cone'],
  livros: ['uma pilha de livros', 'bateu nos livros'], blocos: ['blocos', 'bateu nos blocos'], latas: ['latas de tinta', 'bateu nas latas'], pneus: ['pneus', 'bateu nos pneus'], poltrona: ['uma poltrona', 'bateu na poltrona'],
  panelas: ['panelas', 'bateu nas panelas'], boias: ['boias', 'bateu nas boias'], malas: ['malas', 'bateu nas malas'], areia: ['um castelo de areia', 'bateu no castelo'], barril: ['um barril', 'bateu no barril'],
  caixasom: ['uma caixa de som', 'bateu na caixa de som'], vaso: ['um vaso antigo', 'bateu no vaso'],
  agua: ['água no chão', 'parou na água'], chuva: ['chuva', 'parou na chuva'], tempestade: ['uma tempestade', 'parou na tempestade'], vento: ['muito vento', 'parou no vento'], nuvem: ['uma nuvem', 'parou na nuvem'],
  garrafa: ['uma garrafa', 'bateu na garrafa'], almofada: ['uma almofada', 'bateu na almofada'],
}
/** assunto: 'cenário [caminho=…] [heroi=…] [chegar=…] [troca=antigo>novo]'. Sem "caminho", vale o do cenário. "caminho=:x" é um desenho do dicionário, como a chuva. */
const TABELA = {
  gato: 'quintal caminho=:agua', dino: 'dinos', oceano: 'mar', planta: 'quintal caminho=pedra', inseto: 'floresta caminho=pedra', clima: 'colina caminho=:tempestade', ambiente: 'floresta caminho=:tempestade chegar=recicla',
  trofeu: 'pista', bola: 'campo caminho=:chuva', futsal: 'quadra caminho=:garrafa', quadra: 'quadra', volei: 'quadra', luta: 'quadra caminho=:garrafa', natacao: 'piscina caminho=cone',
  skate: 'praca caminho=pedra', patins: 'praca', bicicleta: 'praca caminho=pedra chegar=tenda', trilha: 'floresta caminho=pedra chegar=tenda troca=cabana>tenda', danca: 'teatro', escalada: 'montanha', corrida: 'pista',
  musica: 'teatro', instrumento: 'teatro chegar=palco', canto: 'teatro', palco: 'teatro', som: 'estudio', audiolivro: 'quarto', magica: 'teatro chegar=cartola',
  arte: 'atelier caminho=:agua', pintura: 'atelier caminho=:agua', artesanato: 'atelier chegar=cestinha', dobradura: 'quintal caminho=:vento heroi=aviaopapel chegar=casa troca=aviao>aviaopapel', foto: 'colina caminho=:chuva', moda: 'teatro', modelar: 'oficina',
  jogar: 'quarto', blocos: 'colina', robo: 'oficina', programar: 'oficina', cartas: 'quarto caminho=:agua chegar=mesa', tabuleiro: 'quarto', logica: 'castelo',
  quadrinhos: 'cinema', filme: 'cinema', serie: 'quarto', anime: 'cinema', humor: 'teatro', criador: 'estudio', edicao: 'estudio',
  conto: 'castelo caminho=:chuva', livro: 'biblioteca caminho=:agua', escrita: 'biblioteca caminho=:agua chegar=correio', manga: 'biblioteca caminho=:agua', hq: 'biblioteca caminho=:agua chegar=estante', fantasia: 'castelo caminho=:tempestade', boneca: 'quarto',
  janelas: 'aeroporto caminho=:tempestade', carro: 'cidade', moto: 'cidade', caminhao: 'cidade', trem: 'estacao caminho=pedra', metro: 'estacao caminho=cone', onibus: 'cidade caminho=:chuva',
  espaco: 'espaco', ciencia: 'laboratorio', mapa: 'montanha', viagem: 'praia', historia: 'museu', tecnica: 'oficina', geografia: 'sala',
  cozinha: 'cozinha caminho=:agua', lar: 'quarto', amizade: 'praca', profissao: 'cidade caminho=:chuva', idiomas: 'sala caminho=blocos', noticia: 'estudio', maquiagem: 'teatro', colecao: 'quarto caminho=:agua',
  pecas: 'quarto caminho=:almofada', carrinho: 'quarto', tesouro: 'praia', puzzle: 'quarto caminho=:almofada', argila: 'atelier', pipa: 'colina caminho=:nuvem', coracao: 'praia caminho=pedra',
}
export const ASSUNTOS = Object.fromEntries(Object.entries(TABELA).map(([k, s]) => { const [cena, ...r] = s.split(' '), o = Object.fromEntries(r.map((x) => x.split('='))); if (!LUGAR[cena]) throw Error('cenário ' + cena)
  const c = o.caminho ?? LUGAR[cena][2]; return [k, { cena, caminho: c.startsWith(':') ? { desenho: c.slice(1) } : { obstaculo: c }, ...(o.heroi && { heroi: o.heroi }), ...(o.chegar && { chegar: o.chegar }), ...(o.troca && { troca: o.troca.split('>') }) }] }))
