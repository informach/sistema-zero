// Uma edição é o desenho que pode ser reproduzido. Estado transitório (tempo,
// foco, animação e fotografia) nunca atravessa a fronteira do salvamento.
import type { Faixa, Posicao } from './contratos'
import { locais, niveis, type Pecas } from './expedicoes'
import { atracoes } from './passeios'

export const pista = (id: number): id is 4 | 21 => id === 4 || id === 21
export const especies = ['Pato', 'Esquilo', 'Coelho', 'Cervo', 'Panda', 'Ovelha']
export const lugares = [
  'Lago da Lua',
  'Casa na árvore',
  'Vila Cogumelo',
  'Clareira',
  'Bosque Rosa',
  'Piquenique',
]
export const cultivos = ['cenoura', 'tomate', 'couve']
export const familias = [
  [0, 8, 2],
  [1, 4, 6],
  [3, 5, 7],
]
export const ordens = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]
export const passos = [
  'partida',
  'primeira curva',
  'aclive',
  'obstáculo',
  'segunda curva',
  'descida',
  'chegada',
]
export const cores = ['Azul', 'Dourada', 'Rosa']
export const nomes = ['Esquerda', 'Centro', 'Direita']
export const tem = (mascara: number, i: number) => !!(mascara & (1 << i))
export type Plano = Record<string, number>
export type Animal = 12 | 13 | 14 | 15 | 16 | 17
function dadosDeCampo() {
  return {
    rotina: 0,
    abrigo: 1,
    visitasCampo: 0,
    manejo: 0,
    testesCampo: 0,
    protecao: 0,
  }
}
function modelo<I extends number, D extends Plano>(
  id: I,
  d: D,
): I extends number
  ? { id: I; d: I extends Animal ? D & ReturnType<typeof dadosDeCampo> : D }
  : never
function modelo(id: number, d: Plano) {
  if (id >= 12 && id <= 17) Object.assign(d, dadosDeCampo())
  return { id, d }
}
function iniciar(id: number, faixa: Faixa, p?: Pecas | null) {
  const n = niveis[faixa]
  const local = locais[id]
  if (!local) throw RangeError('Oficina desconhecida')
  const [a, b, c] = p || local.desejo
  switch (id) {
    case 0:
      return modelo(id, {
        sinal: p ? b : 0,
        cais: p ? a : 1,
        curva: p ? a : 1,
        final: p ? a : 1,
        luz: p ? c : 0,
        ordem: n === 3 ? 1 : 0,
        contraste: 0,
        marcas: 0,
        desvio: 0,
        ensaio: 0,
      })
    case 1:
      return modelo(id, {
        tracoIris: 0,
        folhas: p ? 1 << b : 0,
        ordem: n === 3 ? 1 : 0,
        luas: p ? a : 2,
        pegadas: 0,
        chuva: 0,
        ensaio: 0,
      })
    case 2:
      return modelo(id, { baixo: p ? 1 : 0, alto: p ? 4 : 0, ambiente: 0, ensaio: 0 })
    case 3:
      return modelo(id, { cauda: a, vento: b, pano: c, linha: 1, altura: 1, ensaio: 0 })
    case 4:
    case 21:
      return modelo(id, {
        nivelA: 0,
        nivelB: 0,
        passoA: 0,
        passoB: 0,
        p0: 2,
        p1: a + 1,
        p2: a + 1,
        p3: 2,
        p4: b + 1,
        p5: b + 1,
        p6: 2,
        vento: c,
        obstaculo: 1,
        passarela: 1,
        ensaio: 0,
      })
    case 5:
    case 13:
      return modelo(id, {
        altura: p ? a : 1,
        cipo: p ? b : 0,
        tabuas: p ? 7 : 0,
        ninho: 0,
        ensaio: 0,
      })
    case 6:
      return modelo(id, { semente: a, calha: 0, fluxo: 0, agua: 0, cesta: 0, destino: c })
    case 8:
      return modelo(id, {
        cesta: b,
        bancaA: 1,
        bancaB: 0,
        bancaC: 2,
        turno: 0,
        fila: 0,
        pedidos: 0,
        guia: 0,
        festa: 0,
        ensaio: 0,
      })
    case 7:
      return modelo(id, { cesta: b, entrada: 0, saida: 0, festa: 0, mesa: 1, tema: 0, ensaio: 0 })
    case 9:
    case 22:
      return modelo(id, {
        achados: 0,
        finale: 0,
        angulo: p ? 1 : 0,
        molde: p ? b : 0,
        torre: 0,
        janela: 0,
        etapa: 0,
      })
    case 10:
      return modelo(id, {
        plateia: 2,
        intervalo: 1,
        finale: 0,
        efeito: 0,
        ceu: a,
        ritmo: b,
        fim: c,
        ordem: 0,
        dia: 0,
        pulso: 1,
        fontes: 7,
        ensaio: 0,
      })
    case 11:
      return modelo(id, { versoes: 0, quadro0: 0, quadro1: 1, quadro2: 2, parede: 0, ensaio: 0 })
    case 12:
      return modelo(id, { visor: a, juncos: 0, filhotes: 0 })
    case 14:
    case 20:
      return modelo(id, { telhado: 0, chuva: 0, seco: 0 })
    case 15:
      return modelo(id, { posto: 0, espera: 0, gesto: 0 })
    case 16:
      return modelo(id, { sombra: b, petalas: 0, tronco: 0 })
    case 17:
      return modelo(id, { entrada: 0, saida: 0, volta: 0 })
    case 18:
      return modelo(id, { molhado: 0, rastro: 0, pegada: 0 })
    case 19:
      return modelo(id, { banco: 0, angulo: 0, lua: 0 })
    default:
      throw RangeError('Oficina desconhecida')
  }
}
export type Modelo = ReturnType<typeof iniciar>
export type Projeto<I extends number> = Extract<Modelo, { id: I }>
export function desenho(id: number, faixa: Faixa, p?: Pecas | null, salvo?: Plano | null) {
  return restaurar(id, faixa, p, salvo).d
}
function restaurar(id: number, faixa: Faixa, p?: Pecas | null, salvo?: Plano | null) {
  const projeto = iniciar(id, faixa, p)
  const d: Plano = projeto.d
  // Dados de uma versão futura não controlam índices de cenas antigas.
  if (salvo)
    for (const k of Object.keys(d)) {
      const valor = salvo[k]
      if (valor !== undefined && Number.isInteger(valor) && valor >= 0 && valor <= limite(k))
        d[k] = valor
    }
  return projeto
}
function limite(k: string) {
  if (/^(nivel|passo)[AB]$/.test(k)) return k.endsWith('A') ? 80 : 26
  if (['achados', 'pedidos'].includes(k)) return 255
  if (/^p[0-6]$/.test(k)) return 4
  if (k.startsWith('quadro')) return 22
  if (k === 'ordem') return 5
  if (['ensaio', 'marcas'].includes(k)) return 255
  if (
    [
      'folhas',
      'baixo',
      'alto',
      'agua',
      'calha',
      'fluxo',
      'fontes',
      'telhado',
      'tabuas',
      'versoes',
      'visitasCampo',
      'testesCampo',
      'cesta',
    ].includes(k)
  )
    return 7
  if (k === 'etapa') return 4
  if (['tracoIris', 'espera', 'petalas', 'molhado'].includes(k)) return 3
  return 2
}
// Os marcadores de mundo e as versões legadas continuam usando a assinatura antiga.
export function valor(d: Plano, chave: string) {
  const v = d[chave]
  if (v === undefined) throw RangeError('Campo ausente no desenho: ' + chave)
  return v
}
// Calcular somente a assinatura da oficina ativa.
function assinatura(id: number, d: Plano): Pecas {
  switch (id) {
    case 0:
      return [valor(d, 'cais'), valor(d, 'sinal'), valor(d, 'luz')]
    case 1:
      return [valor(d, 'luas'), primeiro(valor(d, 'folhas')), 2]
    case 2:
      return [1, primeiro(valor(d, 'alto')), 2]
    case 3:
      return [valor(d, 'cauda'), valor(d, 'vento'), valor(d, 'pano')]
    case 4:
      return [valor(d, 'p1'), valor(d, 'p4'), valor(d, 'vento')]
    case 5:
      return [valor(d, 'altura'), valor(d, 'cipo'), 2]
    case 6:
      return [valor(d, 'semente'), primeiro(valor(d, 'fluxo')), valor(d, 'destino')]
    case 7:
      return [valor(d, 'entrada'), valor(d, 'cesta'), valor(d, 'mesa')]
    case 8:
      return [valor(d, 'cesta'), valor(d, 'bancaA'), valor(d, 'bancaC')]
    case 9:
      return [valor(d, 'angulo'), valor(d, 'molde'), valor(d, 'janela')]
    case 10:
      return [valor(d, 'ceu'), valor(d, 'ritmo'), valor(d, 'fim')]
    case 11:
      return [valor(d, 'quadro0'), valor(d, 'quadro1'), valor(d, 'quadro2')]
    case 12:
      return [valor(d, 'visor'), valor(d, 'juncos'), valor(d, 'filhotes')]
    case 13:
      return [valor(d, 'altura'), valor(d, 'cipo'), 1]
    case 14:
      return [primeiro(valor(d, 'telhado')), valor(d, 'chuva'), 1]
    case 15:
      return [valor(d, 'posto'), valor(d, 'gesto'), 0]
    case 16:
      return [valor(d, 'sombra'), valor(d, 'tronco'), 2]
    case 17:
      return [valor(d, 'entrada'), valor(d, 'saida'), 1]
    case 18:
      return [valor(d, 'rastro'), valor(d, 'pegada'), 0]
    case 19:
      return [valor(d, 'banco'), valor(d, 'angulo'), 2]
    case 20:
      return [primeiro(valor(d, 'telhado')), valor(d, 'chuva'), 2]
    case 21:
      return [valor(d, 'p1'), valor(d, 'p4'), valor(d, 'vento')]
    case 22:
      return [valor(d, 'molde'), valor(d, 'angulo'), 1]
    default:
      throw RangeError('Oficina desconhecida')
  }
}
export function emblemas(id: number, d: Plano): Pecas {
  const [a, b, c] = assinatura(id, d)
  return [a % 3, b % 3, c % 3]
}
export const primeiro = (m: number) => (tem(m, 0) ? 0 : tem(m, 1) ? 1 : 2)
export const proxima = (d: Plano) =>
  ['ceu', 'ritmo', 'fim'].map((k, i) => familias[i]![valor(d, k)]!)

import { formaDaPeca } from './percursoLivre'
export function percurso(id: number, d: Plano, vento = valor(d, 'vento')) {
  const { x, z } = locais[id]!
  let deslocamento = 12
  return passos.map((_, i) => {
    const lado = valor(d, 'p' + i) - 2
    const { h, compr } = formaDaPeca(d, i)
    if (i) deslocamento -= compr
    return {
      x: x + lado * 1.7 + (id === 4 && i === 3 ? (vento - 1) * 0.62 : 0),
      z: z + deslocamento,
      h,
    }
  })
}
export function falhaPista(id: number, d: Plano, vento = valor(d, 'vento')) {
  const s = percurso(id, d, vento)
  return s.findIndex(
    (p, i) =>
      i &&
      (Math.abs(p.x - s[i - 1]!.x) > 3.6 ||
        Math.hypot(p.x - s[i - 1]!.x, p.z - s[i - 1]!.z) > 5.49 ||
        p.h - s[i - 1]!.h > 1.1),
  )
}
export function trecho(d: Plano, n: number) {
  if (!tem(valor(d, 'marcas'), 0) || valor(d, 'sinal') !== 0) return 0
  if (n === 0) return -1
  if (!tem(valor(d, 'marcas'), 1)) return 1
  if (!tem(valor(d, 'marcas'), 2) || valor(d, 'ordem') === 1) return 2
  if (n >= 4 && valor(d, 'ensaio') & 1 && valor(d, 'curva') === valor(d, 'desvio')) return 2
  if (n >= 5 && !valor(d, 'contraste')) return 3
  if (n === 6 && tem(valor(d, 'ensaio'), 0) && valor(d, 'luz') === 0) return 3
  return -1
}
export function rotaRio(d: Plano, t: number) {
  const rota = [
    valor(d, 'cais'),
    valor(d, 'cais'),
    valor(d, 'curva'),
    valor(d, 'final'),
    valor(d, 'final'),
  ]
  const k = Math.max(0, Math.min(3.999, t * 4)),
    i = Math.floor(k),
    f = k - i
  return (rota[i]! + (rota[i + 1]! - rota[i]!) * f * f * (3 - 2 * f) - 1) * 3.2
}
export function concluiuPista(n: number, rotas: number) {
  return n < 4 ? (rotas & 3) !== 0 : (rotas & 3) === 3
}
interface Edicao {
  faixa: Faixa
  n: number
  selecionado: number
  etapa: number
  tempo: number
  rodar: boolean
  concluido: boolean
  recado: string
  dica: boolean
  visitante: boolean
  visor: number
  travessia: 'copa' | 'esquilo' | 'trilha' | null
  visorFixo?: boolean
  parada?: number
  chegou?: boolean
  fotoPendente?: number
  pausa?: boolean
  solo?: number
  exposicao?: number | null
  bandeira?: number
  mono?: boolean
  avancada?: boolean
  comparar?: boolean
  revendo?: boolean
  ensaioCampo?: boolean
  campo?: boolean
  rastro?: Posicao[]
  inverterVento?: boolean
}
export type Oficina = Modelo & Edicao
export function novaOficina(
  id: number,
  faixa: Faixa,
  p?: Pecas | null,
  salvo?: Plano | null,
  rascunho = false,
): Oficina {
  const projeto = restaurar(id, faixa, p, salvo)
  return {
    ...projeto,
    faixa,
    n: niveis[faixa],
    selecionado: 0,
    etapa: 0,
    tempo: 0,
    rodar: false,
    concluido:
      rascunho &&
      (projeto.id === 4 || projeto.id === 21) &&
      concluiuPista(niveis[faixa], projeto.d.ensaio),
    recado: '',
    dica: niveis[faixa] < 2,
    visitante: false,
    visor: 0,
    travessia: null,
  }
}
export function revisar(e: Oficina, mutacao: (p: Plano) => void) {
  mutacao(e.d)
  e.concluido = false
  e.recado = ''
  e.rodar = false
  e.tempo = 0
}
export function animar(e: Edicao, msg: string, ok = false) {
  e.tempo = 0
  e.rodar = true
  e.recado = msg
  e.concluido = ok
}
export function testarRio(e: Oficina) {
  if (e.id !== 0) throw RangeError('O rio pertence à oficina do cais')
  const { d, n } = e
  const j = trecho(d, n)
  e.parada = j
  if (j >= 0) {
    animar(
      e,
      [
        'A estrela ainda está pela metade. Encaixe a outra ponta.',
        'Falta marcar a saída no cais.',
        d.ordem === 1
          ? 'O barco voltou na curva. Vire a seta.'
          : n >= 4 && tem(d.ensaio, 0)
            ? 'A boia fechou o caminho. Desvie pela outra margem.'
            : 'Marque onde o barco deve fazer a curva.',
        !d.contraste
          ? 'As placas sumiram no cinza. Acrescente um contorno.'
          : 'Estrelinha parou no escuro. Experimente o desfile alto.',
      ][j]!,
    )
    return
  }
  if (n === 6 && !d.ensaio && d.luz !== 0) {
    animar(e, 'Búzio parou no clarão. Baixe a luz no abrigo.')
    return
  }
  if (n >= 4 && !d.ensaio) {
    d.desvio = d.curva
    d.ensaio = 1
    animar(
      e,
      n === 6
        ? 'Búzio chegou ao refúgio. Estrelinha precisa de luz alta e de outra curva.'
        : 'Primeiro trajeto salvo. Uma boia fechou a curva. Desenhe o desvio.',
    )
    return
  }
  d.ensaio |= 2
  animar(
    e,
    n === 6
      ? 'Búzio chegou ao abrigo e Estrelinha ao desfile. Compare os dois caminhos.'
      : 'A estrela se completou na sombra. A dobra aponta para o Bosque.',
    true,
  )
}
export function sequencia(d: Plano) {
  const escolha = proxima(d)
  return ordens[valor(d, 'ordem')]!.map((j) => escolha[j]!)
}
export function resumo(id: number, d: Plano) {
  switch (id) {
    case 0:
      return [
        nomes[valor(d, 'cais')],
        nomes[valor(d, 'curva')],
        ['Refúgio', 'Desfile', 'Dois caminhos'][valor(d, 'luz')],
      ].join(' → ')
    case 4:
    case 21:
      return (
        passos.map((_, i) => '↙←•→↘'[valor(d, 'p' + i)]).join(' ') +
        ' · ' +
        ['Rampa', 'Tronco', 'Degrau'][valor(d, 'obstaculo')]
      )
    case 8:
      return [valor(d, 'bancaA'), valor(d, 'bancaB'), valor(d, 'bancaC')]
        .map((i) => ['Horta', 'Sucos', 'Flores'][i])
        .join(' → ')
    case 10:
      return sequencia(d)
        .map((i) => atracoes[i]!.nome)
        .join(' → ')
    case 11:
      return [0, 1, 2].map((i) => locais[valor(d, 'quadro' + i)]!.nome).join(' · ')
    case 6:
      return cultivos.filter((_, i) => tem(valor(d, 'agua'), i)).join(' · ') || 'Estufa'
    default:
      return emblemas(id, d)
        .map((v, j) => locais[id]!.grupos[j]!.split('|')[v + 1])
        .join(' · ')
  }
}
