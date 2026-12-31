// Uma edição é o desenho que pode ser reproduzido. Estado transitório (tempo,
// foco, animação e fotografia) nunca atravessa a fronteira do salvamento.
import { locais, niveis } from './expedicoes'
import { atracoes } from './passeios'

export const pista = (id) => id === 4 || id === 21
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
export const tem = (mascara, i) => !!(mascara & (1 << i))
export function desenho(id, faixa, p, salvo) {
  const n = niveis[faixa]
  const [a, b, c] = p || locais[id].desejo
  /** @type {Record<string,number>} */ let d
  switch (id) {
    case 0:
      d = {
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
      }
      break
    case 1:
      d = {
        tracoIris: 0,
        folhas: p ? 1 << b : 0,
        ordem: n === 3 ? 1 : 0,
        luas: p ? a : 2,
        pegadas: 0,
        chuva: 0,
        ensaio: 0,
      }
      break
    case 2:
      d = { baixo: p ? 1 : 0, alto: p ? 4 : 0, ambiente: 0, ensaio: 0 }
      break
    case 3:
      d = { cauda: a, vento: b, pano: c, linha: 1, altura: 1, ensaio: 0 }
      break
    case 4:
    case 21:
      d = {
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
      }
      break
    case 5:
    case 13:
      d = { altura: p ? a : 1, cipo: p ? b : 0, tabuas: p ? 7 : 0, ninho: 0, ensaio: 0 }
      break
    case 6:
      d = { semente: a, calha: 0, fluxo: 0, agua: 0, cesta: 0, destino: c }
      break
    case 8:
      d = {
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
      }
      break
    case 7:
      d = { cesta: b, entrada: 0, saida: 0, festa: 0, mesa: 1, tema: 0, ensaio: 0 }
      break
    case 9:
    case 22:
      d = {
        achados: 0,
        finale: 0,
        angulo: p ? 1 : 0,
        molde: p ? b : 0,
        torre: 0,
        janela: 0,
        etapa: 0,
      }
      break
    case 10:
      d = {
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
      }
      break
    case 11:
      d = { versoes: 0, quadro0: 0, quadro1: 1, quadro2: 2, parede: 0, ensaio: 0 }
      break
    case 12:
      d = { visor: a, juncos: 0, filhotes: 0 }
      break
    case 14:
    case 20:
      d = { telhado: 0, chuva: 0, seco: 0 }
      break
    case 15:
      d = { posto: 0, espera: 0, gesto: 0 }
      break
    case 16:
      d = { sombra: b, petalas: 0, tronco: 0 }
      break
    case 17:
      d = { entrada: 0, saida: 0, volta: 0 }
      break
    case 18:
      d = { molhado: 0, rastro: 0, pegada: 0 }
      break
    case 19:
      d = { banco: 0, angulo: 0, lua: 0 }
      break
    default:
      throw RangeError('Oficina desconhecida')
  }
  if (id >= 12 && id <= 17)
    Object.assign(d, {
      rotina: 0,
      abrigo: 1,
      visitasCampo: 0,
      manejo: 0,
      testesCampo: 0,
      protecao: 0,
    })
  // Dados de uma versão futura não controlam índices de cenas antigas.
  for (const k of Object.keys(d))
    if (Number.isInteger(salvo?.[k]) && salvo[k] >= 0 && salvo[k] <= limite(k)) d[k] = salvo[k]
  return d
}
function limite(k) {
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
export function emblemas(id, d) {
  const porId = [
    [d.cais, d.sinal, d.luz],
    [d.luas, primeiro(d.folhas), 2],
    [1, primeiro(d.alto), 2],
    [d.cauda, d.vento, d.pano],
    [d.p1, d.p4, d.vento],
    [d.altura, d.cipo, 2],
    [d.semente, primeiro(d.fluxo), d.destino],
    [d.entrada, d.cesta, d.mesa],
    [d.cesta, d.bancaA, d.bancaC],
    [d.angulo, d.molde, d.janela],
    [d.ceu, d.ritmo, d.fim],
    [d.quadro0, d.quadro1, d.quadro2],
    [d.visor, d.juncos, d.filhotes],
    [d.altura, d.cipo, 1],
    [primeiro(d.telhado), d.chuva, 1],
    [d.posto, d.gesto, 0],
    [d.sombra, d.tronco, 2],
    [d.entrada, d.saida, 1],
    [d.rastro, d.pegada, 0],
    [d.banco, d.angulo, 2],
    [primeiro(d.telhado), d.chuva, 2],
    [d.p1, d.p4, d.vento],
    [d.molde, d.angulo, 1],
  ]
  const [a, b, c] = porId[id]
  return /** @type {[number,number,number]} */ ([a % 3, b % 3, c % 3])
}
export const primeiro = (m) => (tem(m, 0) ? 0 : tem(m, 1) ? 1 : 2)
export const proxima = (d) => [d.ceu, d.ritmo, d.fim].map((v, i) => familias[i][v])

import { formaDaPeca } from './percursoLivre'
export function percurso(id, d, vento = d.vento) {
  const { x, z } = locais[id]
  let deslocamento = 12
  return passos.map((_, i) => {
    const lado = d['p' + i] - 2
    const { h, compr } = formaDaPeca(d, i)
    if (i) deslocamento -= compr
    return {
      x: x + lado * 1.7 + (id === 4 && i === 3 ? (vento - 1) * 0.62 : 0),
      z: z + deslocamento,
      h,
    }
  })
}
export function falhaPista(id, d, vento = d.vento) {
  const s = percurso(id, d, vento)
  return s.findIndex(
    (p, i) =>
      i &&
      (Math.abs(p.x - s[i - 1].x) > 3.6 ||
        Math.hypot(p.x - s[i - 1].x, p.z - s[i - 1].z) > 5.49 ||
        p.h - s[i - 1].h > 1.1),
  )
}
export function trecho(d, n) {
  if (!tem(d.marcas, 0) || d.sinal !== 0) return 0
  if (n === 0) return -1
  if (!tem(d.marcas, 1)) return 1
  if (!tem(d.marcas, 2) || d.ordem === 1) return 2
  if (n >= 4 && d.ensaio & 1 && d.curva === d.desvio) return 2
  if (n >= 5 && !d.contraste) return 3
  if (n === 6 && tem(d.ensaio, 0) && d.luz === 0) return 3
  return -1
}
export function rotaRio(d, t) {
  const rota = [d.cais, d.cais, d.curva, d.final, d.final]
  const k = Math.max(0, Math.min(3.999, t * 4)),
    i = Math.floor(k),
    f = k - i
  return (rota[i] + (rota[i + 1] - rota[i]) * f * f * (3 - 2 * f) - 1) * 3.2
}
export function concluiuPista(n, rotas) {
  return n < 4 ? (rotas & 3) !== 0 : (rotas & 3) === 3
}
export function novaOficina(id, faixa, p, salvo, rascunho = false) {
  const d = desenho(id, faixa, p, salvo)
  return {
    id,
    faixa,
    n: niveis[faixa],
    d,
    selecionado: 0,
    etapa: 0,
    tempo: 0,
    rodar: false,
    concluido: rascunho && pista(id) && concluiuPista(niveis[faixa], d.ensaio),
    recado: '',
    dica: niveis[faixa] < 2,
    visitante: false,
    visor: 0,
    travessia: null,
  }
}
export function revisar(e, mutacao) {
  mutacao(e.d)
  e.concluido = false
  e.recado = ''
  e.rodar = false
  e.tempo = 0
}
export function animar(e, msg, ok = false) {
  e.tempo = 0
  e.rodar = true
  e.recado = msg
  e.concluido = ok
}
export function testarRio(e) {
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
      ][j],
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
export function sequencia(d) {
  return ordens[d.ordem].map((j) => proxima(d)[j])
}
export function resumo(id, d) {
  switch (id) {
    case 0:
      return [nomes[d.cais], nomes[d.curva], ['Refúgio', 'Desfile', 'Dois caminhos'][d.luz]].join(
        ' → ',
      )
    case 4:
    case 21:
      return (
        passos.map((_, i) => '↙←•→↘'[d['p' + i]]).join(' ') +
        ' · ' +
        ['Rampa', 'Tronco', 'Degrau'][d.obstaculo]
      )
    case 8:
      return [d.bancaA, d.bancaB, d.bancaC].map((i) => ['Horta', 'Sucos', 'Flores'][i]).join(' → ')
    case 10:
      return sequencia(d)
        .map((i) => atracoes[i].nome)
        .join(' → ')
    case 11:
      return [0, 1, 2].map((i) => locais[d['quadro' + i]].nome).join(' · ')
    case 6:
      return cultivos.filter((_, i) => tem(d.agua, i)).join(' · ') || 'Estufa'
    default:
      return emblemas(id, d)
        .map((v, j) => locais[id].grupos[j].split('|')[v + 1])
        .join(' · ')
  }
}
