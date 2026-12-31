import type { Animal, Oficina, Projeto } from './autoria'
import type { Objeto } from './contratos'
import type { Painel } from './oficinas/painel'
import type { Ferramentas } from './palcos/pecas'
export type Investigacao = Pick<Painel<Animal>, 'id' | 'e' | 'd' | 'n' | 'botao' | 'linha'>
export type Habitat = Projeto<Animal>['d']

import { LAGO, onda } from './aguas'

// O ensaio não apaga o último abrigo que funcionou. As três condições
// podem ser comparadas sem esperar a hora do dia mudar.
export const cuidadosDoBosque: [string, string[], string[], number, string][] = [
  [
    'Faça um berçário longe das ondas.',
    ['Juncos na curva', 'Ninho aberto', 'Juncos na enseada'],
    [
      'A curva é passagem de canoas. A família volta à margem.',
      'O vento espalhou as penas. Os pequenos ainda procuram cobertura.',
      'A enseada protegeu os dois patinhos. A canoa passa pelo lado de fora.',
    ],
    2,
    'Berçário entre os juncos',
  ],
  [
    'Guarde a noz sem bloquear a ponte.',
    ['Cesto no galho', 'Cesto na travessia', 'Cesto no chão'],
    [
      'O esquilo alcança o cesto no galho e volta com a ponte livre.',
      'O esquilo parou antes do cesto no meio da ponte.',
      'A noz caiu. O esquilo precisou descer do galho.',
    ],
    0,
    'Despensa no galho',
  ],
  [
    'Proteja o caminho entre as duas tocas.',
    ['Teto no início', 'Passagem coberta', 'Teto no fim'],
    [
      'A saída ainda está molhada. O coelho parou.',
      'Os dois coelhos atravessaram sem molhar as patas.',
      'A chuva alcançou a entrada. O segundo coelho espera na toca.',
    ],
    1,
    'Atalho seco entre as tocas',
  ],
  [
    'Abra um ponto de observação silencioso.',
    ['Folhas soltas', 'Moita distante', 'Banco na trilha'],
    [
      'As folhas secas estalaram e o cervo levantou a cabeça.',
      'A moita escondeu os passos. O cervo voltou a pastar.',
      'O banco está perto demais. O cervo recuou.',
    ],
    1,
    'Observatório da clareira',
  ],
  [
    'Onde as pétalas param ao meio-dia?',
    ['Sombra curta', 'Sombra no tronco', 'Sombra na trilha'],
    [
      'O sol avançou. O panda ainda procura sombra.',
      'A sombra cobriu a lua do tronco, mas não alcançou o panda.',
      'O panda achou um lugar fresco e a lua continua visível.',
    ],
    2,
    'Toldo das pétalas',
  ],
  [
    'Abra uma entrada sem atravessar a toalha.',
    ['Portão lateral', 'Portão do centro', 'Portão no fundo'],
    [
      'O rebanho se reuniu sem pisar na toalha.',
      'A entrada termina na toalha. A ovelha parou antes dos pratos.',
      'O portão ficou depois do cercado. A ovelha voltou.',
    ],
    0,
    'Passagem do rebanho',
  ],
]
const pistas = [
  'Toque em {alvo}. Depois toque em Testar.',
  'Procure {alvo} e observe o bicho.',
  'Compare dois lugares. Veja onde o bicho para.',
  'O que fez o bicho mudar de direção?',
  'Compare os três ensaios antes de escolher.',
  'Sem cores, qual movimento indica que deu certo?',
  'Compare as três soluções. Depois mude a posição do abrigo e reveja o percurso.',
]
export function investigar({ id, e, d, n, linha, botao }: Investigacao) {
  const [pergunta, opcoes, resultados, alvo] = cuidadosDoBosque[id - 12]!
  if (!e.campo) {
    linha(
      botao(
        'ambiente',
        d.protecao ? 'Rever habitat' : 'Melhorar habitat',
        () => {
          e.campo = true
          e.rodar = true
          if (d.protecao) d.manejo = alvo
          e.recado = pergunta + ' ' + pistas[n]!.replace('{alvo}', opcoes[alvo]!)
        },
        false,
        'leaf',
      ),
    )
    return
  }
  linha(
    opcoes.map((nome, i) =>
      botao(
        'manejo' + i,
        nome + (d.testesCampo & (1 << i) ? ' ✓' : ''),
        () => {
          d.manejo = i
          e.rodar = true
          e.ensaioCampo = false
          e.recado = pergunta + ' Toque em Testar.'
        },
        d.manejo === i,
      ),
    ),
  )
  linha(
    botao(
      'experimentar',
      'Testar',
      () => {
        e.ensaioCampo = true
        e.tempo = 0
        e.rodar = true
        e.concluido = true
        d.rotina = [0, 0, 0, 1, 1, 0][id - 12]!
        d.testesCampo |= 1 << d.manejo
        if (d.manejo === alvo) d.protecao = 1
        e.recado =
          resultados[d.manejo] +
          (alvo === d.manejo ? ' Registre para manter a mudança.' : ' Experimente outro lugar.')
      },
      false,
      'play',
      true,
    ),
    botao(
      'observar',
      'Voltar às observações',
      () => {
        if (d.protecao) d.manejo = alvo
        e.campo = false
        e.ensaioCampo = false
        e.recado = pergunta
      },
      false,
      'eye',
    ),
  )
}
export function flutuar(o: Objeto, x: number, z: number, t: number) {
  const v = z - 6.38
  o.position.set(x, LAGO - o.parent!.position.y - 0.08 + onda(x - 91, v - 737, t, true), v)
}
export function montarHabitat(id: number, obj: Ferramentas['obj']) {
  const j = id - 12,
    alvo = cuidadosDoBosque[j]![3]
  const modelos = ['grass', 'cesto', 'leaf', 'bush', 'parasol', 'fence']
  const partes = Array.from({ length: [7, 1, 3, 3, 1, 2][j]! }, () =>
    obj(modelos[j]!, 0, 0, 0, [1.17, 0.72, 1.62, 1.13, 2.86, 1][j]!),
  )
  const sinal = obj(['leaf', 'berry', 'grass', 'leaf', 'pink', 'leaf'][j]!, 0, 0, 0, 0.48)
  return (d: Habitat | null, a: Oficina | null, t: number, topo: number) => {
    const ensaio = !!a?.campo,
      ativo = ensaio || !!d?.protecao
    const v = ensaio && d ? d.manejo : alvo
    const falha = ensaio && a.ensaioCampo && v !== alvo
    sinal.visible = ativo
    const x = (v - 1) * 3.2
    partes.forEach((o, i) => {
      o.visible = ativo
      if (!ativo) return
      switch (id) {
        case 12:
          o.visible = v !== 1
          o.position.set(
            x + Math.sin(i) * 1.1,
            LAGO - o.parent!.position.y - 0.27,
            -5.65 + Math.cos(i) * 0.55,
          )
          break
        case 13:
          o.position.set([-3.7, 0, 4.7][v]!, v === 2 ? 0.08 : topo, v === 0 ? 0.76 : 0.15)
          break
        case 14:
          o.visible = v === 1 || i === v
          o.position.set((i - 1) * 2.42, 2.34, 0.28)
          o.rotation.x = 1.24
          break
        case 15:
          o.position.set(x + i * 0.74 - 1, 0.06, 2.17)
          o.scale.y = o.scale.x * (v === 0 ? 0.3 : 1)
          break
        case 16:
          o.position.set(x, 0, 0.59)
          break
        case 17:
          o.position.set((i ? 1 : -1) * 1.36 + x, 0.06, -3.08)
          break
      }
    })
    if (!ativo) return false
    sinal.position.copy(partes[v % partes.length]!.position)
    sinal.position.y += id === 13 ? 0.58 : 0.26
    if (id === 13 && v === 2) sinal.position.y = 0.2 + topo * (1 - (t % 2) * 0.5)
    if (id === 16) sinal.position.set(x + 0.93, 0.03, 0.65)
    if (id === 17) sinal.position.set(-3.6 + Math.min(t / 4, 1) * 7, 0.11, -2.16)
    return falha
  }
}
