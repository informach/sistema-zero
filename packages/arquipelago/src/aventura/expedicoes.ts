import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import type { Faixa } from './faixas'

export type Mapa = NonNullable<AventuraDasIlhas['mapa']>
export type Pagina = Mapa['paginas'][number]
export type Pecas = NonNullable<Pagina['atual']>
type Local = {
  nome: string
  ilha: number
  x: number
  z: number
  icone: string
  convite: string
  resultado: string
  grupos: [string, string, string]
  desejo: Pecas
}
function local(
  nome: string,
  ilha: number,
  x: number,
  z: number,
  icone: string,
  convite: string,
  resultado: string,
  grupos: [string, string, string],
  desejo: Pecas,
): Local {
  return { nome, ilha, x, z: z - 700 * ilha, icone, convite, resultado, grupos, desejo }
}
// As primeiras doze páginas são o calendário permanente. Acrescentar ao fim, sem reordenar.
const luz = 'Luz|Baixa|No alto|Nas duas margens'
const sinal = 'Marca|Estrela|Seta|Lua'
const caminho = 'Trajeto|Esquerda|Centro|Direita'
const cores = 'Pano|Azul|Dourado|Rosa'
export const locais = [
  local(
    'Barquinho de Búzio',
    0,
    -53,
    181,
    'sailboat',
    'Búzio encontrou meia estrela. Guie o barquinho até a sombra da passarela.',
    'O reflexo completou a estrela. No verso do papel, há uma lua furada.',
    [caminho, sinal, luz],
    [0, 0, 0],
  ),
  local(
    'Lua quieta',
    1,
    -72,
    46,
    'moon',
    'Pitanga procura o sapo. Ipê viu uma pegada onde as lanternas não alcançam.',
    'O sapo escolheu a sombra. O outro desenho da Íris também estava certo.',
    [luz, 'Folha|À esquerda|No meio|À direita', sinal],
    [0, 2, 2],
  ),
  local(
    'Festa das margens',
    0,
    23,
    230,
    'sparkles',
    'Estrelinha quer uma festa. Búzio quer descansar. Separe os dois caminhos.',
    'As luzes altas deixam o caminho de baixo tranquilo para Búzio.',
    [luz, caminho, 'Cais|Refúgio|Desfile|Os dois'],
    [1, 2, 2],
  ),
  local(
    'Oficina de pipas',
    0,
    -178,
    -18,
    'wind',
    'Uma fita do Mirante ficou presa. Mude a cauda até a pipa passar pelas copas.',
    'A fita aponta um caminho de vento até o Moinho.',
    ['Cauda|Curta|Dupla|Longa', 'Vento|Oeste|Sul|Leste', cores],
    [2, 2, 0],
  ),
  local(
    'Saltos do Moinho',
    0,
    -111,
    148,
    'footprints',
    'Desenhe duas curvas e escolha o vento. Teste a pista a pé ou saltando.',
    'Cata-vento liberado em Jardim. Passe o controle para testar o atalho.',
    ['Saída|Esquerda|Reto|Direita', 'Volta|Esquerda|Reto|Direita', 'Vento|Oeste|Calmo|Leste'],
    [2, 0, 1],
  ),
  local(
    'Volta das copas',
    1,
    219,
    -8,
    'trees',
    'O esquilo quer cruzar por cima. Encaixe a ponte e experimente o elevador.',
    'Do alto aparece outra entrada. A trilha no chão leva ao mesmo ninho.',
    ['Ponte|Baixa|Média|Alta', 'Plataforma|Raiz|Galho|Copa', sinal],
    [2, 2, 1],
  ),
  local(
    'Estufa da Íris',
    0,
    -100,
    17,
    'sprout',
    'A água só chega a um canteiro de cada vez. Escolha o que levar ao café.',
    'A calha encheu o regador. A colheita já pode entrar na próxima cesta.',
    [
      'Cultivo|Cenoura|Tomate|Couve',
      'Comporta|Esquerda|Centro|Direita',
      'Destino|Café|Feira|Quintal',
    ],
    [1, 1, 0],
  ),
  local(
    'Café do Bosque',
    1,
    61,
    145,
    'apple',
    'A ovelha quer sossego. Organize as mesas sem fechar a entrada da festa.',
    'Uma mesa ficou perto da música e a outra ganhou sombra.',
    ['Entrada|Esquerda|Centro|Direita', 'Cesta|Cenoura|Tomate|Couve', 'Mesa|Calma|Festa|As duas'],
    [0, 1, 2],
  ),
  local(
    'Feira dos quintais',
    0,
    -31,
    61,
    'house',
    'Monte sua banca do lado de fora da Morada. Experimente outra combinação para a próxima feira.',
    'A banca ficou montada à vista de quem chega à Morada.',
    ['Expor|Cenouras|Tomates|Couves', cores, sinal],
    [2, 1, 0],
  ),
  local(
    'Teatro de sombras',
    0,
    194,
    22,
    'castle',
    'Na curva do castelo, alinhe o espelho à figura recortada que veio da biblioteca.',
    'A torre recebeu a figura. O pátio do castelo também virou palco.',
    ['Espelho|Oeste|Torre|Praia', 'Molde|Estrela|Seta|Lua', luz],
    [1, 0, 1],
  ),
  local(
    'Festa do parque',
    0,
    61,
    32,
    'ferris-wheel',
    'Escolha uma atração de cada grupo. Veja o ensaio da praça e depois do alto.',
    'As três atrações entraram em cena. A maquete da praça permite repetir a estreia.',
    [
      'Céu|Roda-gigante|Balões|Montanha-russa',
      'Ritmo|Carrossel|Balanço|Pula-pula',
      'Final|Trenzinho|Escorregador|Barquinho',
    ],
    [0, 0, 0],
  ),
  local(
    'Meu segundo mapa',
    0,
    20,
    -22,
    'flag',
    'Escolha três símbolos das duas ilhas para o Farol. Íris quer ver o mapa que você desenhou.',
    'As duas rotas aparecem juntas. Você guardou os rascunhos e inventou outra maneira de voltar.',
    ['Margem|Estrela|Seta|Lua', 'Bosque|Lua|Folha|Abrigo', 'Praça|Pipa|Festa|Jardim'],
    [0, 1, 2],
  ),
  local(
    'A pena do pato',
    1,
    -91,
    -37,
    'waves',
    'Uma pena gira perto dos juncos. Encontre o lugar mais tranquilo para observar.',
    'O pato trouxe os filhotes de volta à margem.',
    ['Visor|Banco|Pedra|Canoa', luz, 'Margem|Juncos|Pedras|Areia'],
    [0, 0, 0],
  ),
  local(
    'O salto do esquilo',
    1,
    146,
    84,
    'tree-pine',
    'Há cascas debaixo de um galho. Ligue as duas pontas para o esquilo passar.',
    'O esquilo atravessou a ponte e deixou uma noz no fim.',
    ['Galho|Baixo|Médio|Alto', 'Ponte|Baixa|Média|Alta', sinal],
    [1, 1, 1],
  ),
  local(
    'Um teto para o coelho',
    1,
    -2,
    -132,
    'umbrella',
    'As pegadas param na poça. Cubra a passagem para outro coelho chegar.',
    'Um segundo coelho descobriu a trilha seca.',
    ['Folhas|Uma|Duas|Três', caminho, cores],
    [2, 1, 0],
  ),
  local(
    'O cervo da Clareira',
    1,
    111,
    -45,
    'eye',
    'As orelhas do cervo se moveram. Encontre um ponto discreto e espere em silêncio.',
    'O cervo voltou a pastar. Guarde esse momento no álbum.',
    ['Posto|Em pé|Banco|Atrás da pedra', 'Distância|Perto|Média|Longe', luz],
    [2, 2, 0],
  ),
  local(
    'Pétalas do panda',
    1,
    98,
    -150,
    'flower-2',
    'Uma trilha de pétalas some na sombra. Gire o toldo para ver o desenho.',
    'O panda se mudou para a sombra. No tronco há uma lua.',
    ['Sombra|Esquerda|Centro|Direita', cores, sinal],
    [2, 2, 2],
  ),
  local(
    'A volta da ovelha',
    1,
    77,
    141,
    'route',
    'Duas placas ajudam a ovelha a contornar a toalha do piquenique.',
    'A ovelha chegou sem derrubar os pratos da Capi.',
    ['Primeira|Esquerda|Reto|Direita', 'Segunda|Esquerda|Reto|Direita', sinal],
    [0, 2, 1],
  ),
  local(
    'Arco das pegadas',
    1,
    -209,
    -30,
    'footprints',
    'A pedra parece seca. Molhe os dois lados e compare os rastros.',
    'A marca menor era do sapo. Ele também passou por aqui.',
    [
      'Água|Esquerda|Direita|Ambas',
      'Rastro maior|Pato|Coelho|Cervo',
      'Rastro menor|Esquilo|Sapo|Panda',
    ],
    [2, 0, 1],
  ),
  local(
    'Observatório da Lua',
    1,
    -127,
    -60,
    'moon',
    'Olhe entre os dois arcos. O reflexo completa a lua?',
    'Dois pedaços de pedra desenham uma lua cheia.',
    ['Visor|Baixo|Reto|Alto', 'Arco|Esquerda|Centro|Direita', luz],
    [1, 1, 0],
  ),
  local(
    'Jardim de chuva',
    1,
    39,
    -131,
    'umbrella',
    'Cubra os brotos na entrada da vila. A água deve chegar às raízes.',
    'Os dois brotos abriram uma passagem protegida até o jardim.',
    ['Folhas|Esquerda|Direita|Ambas', 'Água|Pouca|Média|Muita', cores],
    [2, 1, 1],
  ),
  local(
    'Saltos das raízes',
    1,
    -85,
    176,
    'footprints',
    'Desenhe uma trilha no chão e um atalho sobre os troncos. Teste as duas soluções.',
    'Os troncos e a trilha levam ao mesmo destino.',
    ['Saída|Esquerda|Reto|Direita', 'Volta|Esquerda|Reto|Direita', 'Troncos|Baixos|Médios|Altos'],
    [0, 2, 0],
  ),
  local(
    'O palco do Sol',
    0,
    112,
    -70,
    'sun',
    'Use o molde da torre para desenhar um personagem no pátio do castelo.',
    'A sombra virou parte do espetáculo do parque.',
    ['Molde|Estrela|Seta|Lua', 'Posição|Esquerda|Centro|Direita', luz],
    [0, 1, 1],
  ),
] as const

export const niveis: Record<Faixa, number> = {
  faisca: 0,
  explorador: 1,
  construtor: 2,
  inventor: 3,
  arquiteto: 4,
  visionario: 5,
  realizador: 6,
}
export function orientacao(f: Faixa) {
  return [
    'Escolha a figura indicada. A Capi cuida do resto.',
    'Siga as duas pistas, uma por vez.',
    'Combine as três peças e teste a ordem.',
    'Uma peça ficou fora do lugar. Descubra qual.',
    'Planeje uma segunda solução para o desvio.',
    'Use as figuras e os nomes. Confira a rota sem cores.',
    'Teste para os dois visitantes e confira sem som e sem cores.',
  ][niveis[f]]
}
export function alvo(id: number, f: Faixa, segunda = false): Pecas {
  const t: Pecas = [...(locais[id]?.desejo ?? [0, 0, 0])]
  if (segunda && niveis[f] >= 4) {
    if ([5, 6, 13].includes(id)) {
      t[0] = t[1] = (t[1] + 1) % 3
    } else if (id === 0) {
      t[0] = 2
      t[1] = 1
    } else {
      t[2] = (t[2] + 1) % 3
    }
  }
  return t
}
export function inicio(id: number, f: Faixa, segunda = false): Pecas {
  const t = alvo(id, f, segunda)
  const n = niveis[f]
  for (const j of n === 3 ? [id % 3] : Array.from({ length: Math.min(3, n + 1) }, (_, i) => i)) {
    if (j === 0 || j === 1 || j === 2) t[j] = (t[j] + 1) % 3
  }
  return t
}
export const indicePista = (p: Pecas, t: Pecas) => p.findIndex((v, j) => v !== t[j])
export function valido(id: number, p: Pecas) {
  if ((id === 6 || id === 13) && p[0] !== p[1]) return false
  if (id === 5 && p[0] !== p[1]) return false
  return true
}
export function gravarPagina(m: Mapa, p: Pagina): Mapa {
  return { ...m, ultima: p.id, paginas: [p, ...m.paginas.filter((a) => a.id !== p.id)] }
}
export function estrear(p: Pagina, v: Pecas): Pagina {
  const igual = p.atual?.every((n, j) => n === v[j])
  return {
    ...p,
    rascunho: undefined,
    primeira: p.primeira ?? v,
    anterior: igual ? p.anterior : p.atual,
    atual: v,
  }
}
