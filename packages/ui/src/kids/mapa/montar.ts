import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde, medidaDaFaixa } from '../regua'
import { distribuir, MAPA_DE_CELULAR, vagasDaIlha } from './distribuir'
import { marcoDoLugar } from './lugares'
import { MARCOS } from './marcos'

export { MAPA_DE_CELULAR } from './distribuir'

import { AREIA, caminho, ilha, pontilhado, quemPassa, terraDaIlha, terraDoLugar } from './terra'
import type {
  LugarDoMapa,
  MapaMontado,
  MedidasDoMapa,
  ParadaDoMapa,
  ParadaMontada,
  PedidoDoMapa,
  PlacaMontada,
} from './tipos'
import { barco, elipse, grupo, moita, nuvem, ondas, pinheiro, quadro } from './traco'

export function medidasDoMapa(banda: AgeBand): MedidasDoMapa {
  return {
    parada: medidaDaFaixa('parada', banda),
    apoio: medidaDaFaixa('apoio', banda),
    cartao: medidaDaFaixa('cartao', banda),
    zappy: medidaDaFaixa('zappy', banda),
  }
}

/** O desenho do lugar, com o chão em (x, y). */
export function desenhoDoLugar(
  lugar: Omit<LugarDoMapa, 'paradas'>,
  x: number,
  y: number,
  s: number,
): string {
  if (!lugar.desenho) return grupo(x, y, s, MARCOS[marcoDoLugar(lugar.marco)])
  return (
    elipse(x, y, 56 * s, 9 * s, '#193e6930') +
    grupo(x - 55 * s, y - 108 * s, s * 1.08, lugar.desenho)
  )
}

/** Quanto um texto ocupa, contado em letras: o "m" e o "w" valem mais. */
const letras = (texto: string) => texto.length + 0.45 * (texto.match(/[mw]/gi)?.length ?? 0)

/** Quebra o nome em linhas parecidas: diz quantas são e a largura da pílula. */
export function quebraDoNome(texto: string, letra: number, maximo: number) {
  const palavras = texto.split(' ').map(letras)
  const cabe = (maximo - 27) / (letra * 0.56)
  const soma = palavras.reduce((total, p) => total + p + 1, -1)
  for (let linhas = 1; linhas <= 4; linhas++) {
    for (let teto = soma / linhas; teto <= cabe; teto += 0.5) {
      let usadas = 1
      let nesta = 0
      let maior = 0
      for (const p of palavras) {
        if (nesta && nesta + 1 + p > teto) {
          usadas++
          nesta = p
        } else nesta += (nesta ? 1 : 0) + p
        maior = Math.max(maior, nesta)
      }
      if (usadas <= linhas && maior <= teto) {
        return { linhas: usadas, largura: Math.ceil(maior * letra * 0.56 + 27) }
      }
    }
  }
  return { linhas: 4, largura: maximo }
}

interface Ponto {
  x: number
  y: number
  numero: number
  base?: number
  lugar: number
}

/** Deixa o número e o anel da parada à vista, inclusive nas colunas das bordas. */
function aoLado(ponto: Ponto, vizinhas: Ponto[], bola: number, tamanho: number, largura: number) {
  const { x, y } = ponto
  const linha = vizinhas.filter((p) => p !== ponto && Math.abs(y - p.y) < bola)
  const inicio = Math.max(4, ...linha.filter((p) => p.x < x).map((p) => p.x + bola / 2 + 14))
  const fim = Math.min(largura - 4, ...linha.filter((p) => p.x > x).map((p) => p.x - bola / 2 - 14))
  const esquerda = x - bola / 2 - 10
  const direita = x + bola / 2 + 10
  const antes = esquerda - inicio
  const depois = fim - direita
  const usarAntes = antes >= tamanho || antes >= depois
  const lado = Math.min(tamanho, Math.max(32, usarAntes ? antes : depois))
  return {
    x: Math.max(inicio, Math.min(fim - lado, usarAntes ? esquerda - lado : direita)),
    y: y + bola * 0.42 - lado,
    lado,
  }
}

/** Um único tabuleiro. A faixa decide os tamanhos, as placas e o estado inicial. */
export function montarMapa(pedido: PedidoDoMapa): MapaMontado {
  const { banda, materia, largura: W, fim, agora, abertos = [] } = pedido
  const celular = W < MAPA_DE_CELULAR
  const faisca = banda === 'faisca'
  const { parada, apoio, cartao, zappy } = pedido.medidas ?? medidasDoMapa(banda)
  const P = faisca ? Math.round(Math.min(80, Math.max(64, W * 0.06), parada)) : parada
  const letra = faisca ? Math.max(16, Math.min(19, Math.round(W / 70))) : apoio
  const lugares = pedido.lugares
  const fileiras = distribuir(lugares, !!fim, W, P)
  const placas: PlacaMontada[] = []
  const paradas: ParadaMontada[] = []
  const pontos: Ponto[] = []
  let ondeFim: MapaMontado['fim'] = null
  let terra = ''
  let arte = ''
  let mar = ''
  let y = celular ? 72 : 88
  const alturaDaParada = (p: ParadaDoMapa, w: number) => {
    const nome = quebraDoNome(p.nome, letra, w + (faisca ? 24 : 0))
    const texto = nome.linhas * letra * (faisca ? 1.08 : 1.25)
    const rodadas = !celular && !faisca ? p.rodadas : undefined
    const nota = p.estrelas === null ? 0 : rodadas ? rodadas.length * (letra * 1.25 + 2) + 22 : 26
    return Math.ceil(P + texto + nota + (faisca ? 17 : 21))
  }
  fileiras.forEach((fila, r) => {
    let base = y
    for (const casa of fila) {
      const { indice, x, largura: w, descer } = casa
      const lugar = lugares[indice]
      const topo = y + descer
      if (!lugar) {
        if (!fim) continue
        const porta = fim.tipo === 'parte'
        const h = porta ? 180 : P + 158
        terra += ilha(x, topo + h / 2, w, h, AREIA, 9)
        arte += grupo(x, topo + 46, 0.74, porta ? MARCOS.portal : MARCOS.trofeu)
        const alto = topo + 72
        pontos.push({ x, y: alto + (porta ? 20 : P / 2), lugar: indice, numero: Infinity })
        ondeFim = { x, y: alto, largura: w - 20, agora: !porta && agora === 'fim' && !fim.feito }
        base = Math.max(base, topo + h)
        continue
      }
      const cor = faisca ? terraDaIlha(lugares, indice) : terraDoLugar(indice)
      const comPlaca = !!lugar.nome && !faisca
      const fechada =
        celular &&
        comPlaca &&
        !abertos.includes(indice) &&
        !lugar.paradas.some((p) => p.numero === agora) &&
        !(agora === 'fim' && indice === lugares.length - 1)
      if (fechada) {
        const max = w - 112
        const linhas = quebraDoNome(lugar.nome ?? '', Math.max(16, cartao * 0.8), max - 54).linhas
        const h = Math.max(116, 64 + linhas * 24)
        terra += ilha(x, topo + h / 2, w, h, cor, indice)
        const cx = x - w / 2 + 54
        arte += desenhoDoLugar(lugar, cx, topo + h / 2 + 25, 0.58)
        placas.push({
          lugar: indice,
          x: x + 40,
          y: topo + h / 2,
          noMeio: true,
          larguraMaxima: max,
          pequena: true,
          abre: true,
        })
        pontos.push({
          x: cx,
          y: topo + h / 2,
          lugar: indice,
          numero: lugar.paradas.at(-1)?.numero ?? 0,
        })
        base = Math.max(base, topo + h)
        continue
      }
      const escala = Math.min(w / 430, celular ? 0.65 : 0.84)
      const marco = marcoDoLugar(lugar.marco)
      const s = marco === 'farol' ? Math.min(0.68, escala) : escala
      const pe = comPlaca ? 44 : 54
      arte += desenhoDoLugar(lugar, x, topo + pe, s)
      let cabeca = pe + 26
      if (comPlaca) {
        const max = w - 48
        const linhas = quebraDoNome(lugar.nome ?? '', cartao, max - 24).linhas
        const h = linhas * cartao * 1.25 + apoio * 1.25 + (desde(banda, 'visionario') ? 30 : 16)
        placas.push({
          lugar: indice,
          x,
          y: topo + pe + 10 + h / 2,
          noMeio: true,
          larguraMaxima: max,
          pequena: false,
          abre: false,
        })
        cabeca = pe + 10 + h + 30
      }
      const dentro = vagasDaIlha(lugar, casa, P, (i, largura) => {
        const p = lugar.paradas[i]
        return p ? alturaDaParada(p, largura) : 0
      })
      const h = cabeca + dentro.altura + (dentro.altura > 240 ? 62 : 42)
      terra += ilha(x, topo + h / 2, w, h, cor, indice)
      if (w >= 266) {
        const margem = Math.min(w * 0.34, w / 2 - 42)
        const tam = w > 340 ? 0.66 : 0.52
        arte +=
          pinheiro(x - margem, topo + 56, tam, indice % 3) + moita(x - margem + 18, topo + 60, 0.43)
        arte += pinheiro(x + margem, topo + 50, tam * 0.86, (indice + 1) % 3)
        if (w > 350) arte += moita(x + w * 0.11, topo + h - 16, 0.42)
      }
      lugar.paradas.forEach((p, i) => {
        const vaga = dentro.vagas[i]
        if (!vaga) return
        const meio = x + vaga.x
        const alto = topo + cabeca + vaga.y
        const { largura } = vaga
        pontos.push({
          x: meio,
          y: alto + P / 2,
          base: alto + alturaDaParada(p, largura) + 6,
          numero: p.numero,
          lugar: indice,
        })
        paradas.push({
          lugar: indice,
          parada: celular || faisca ? { ...p, rodadas: undefined } : p,
          cor: p.desafio ? 'noite' : cor[2],
          x: meio - largura / 2,
          y: alto,
          largura,
          larguraDoNome: largura,
          agora: p.numero === agora,
        })
      })
      base = Math.max(base, topo + h)
    }
    // Os barcos ficam no mar livre, nunca entre uma parada e o seu título.
    const borda = Math.min(...fila.map((c) => c.x - c.largura / 2))
    const direita = W - Math.max(...fila.map((c) => c.x + c.largura / 2))
    if (borda > 108) mar += barco(borda / 2, (y + base) / 2, 0.64)
    if (direita > 108) mar += barco(W - direita / 2, (y + base) / 2 + 30, 0.58)
    if (fila.length === 3 && fila[0]?.descer) {
      mar += barco(W * 0.5, base - 26, 0.66) + barco(W * 0.87, y + 30, 0.52)
    } else if (r + 1 < fileiras.length) {
      mar += quemPassa(materia, r % 2 ? W - 54 : 54, base + 58, 0.43, r)
    }
    y = base + (celular ? 74 : 94)
    if (r === fileiras.length - 1) y = base + 34
  })

  const altura = Math.ceil(y)
  const atual = pontos.find((p) => p.numero === (agora === 'fim' ? Infinity : agora))
  const alvo = agora ?? lugares.flatMap((l) => l.paradas).find((p) => !p.estrelas)?.numero
  const ate =
    alvo === undefined
      ? -1
      : pontos.findIndex((p) => p.numero >= (alvo === 'fim' ? Infinity : alvo))
  const trechos = caminho(pontos)
  const trilho = (d: string[]) =>
    pontilhado(d.join(''), '#fff', celular ? 7 : 8) +
    pontilhado((ate < 0 ? d : d.slice(0, ate)).join(''), '#ffc02e', celular ? 7 : 8)
  // O caminho entre ilhas passa por baixo da terra para não riscar placas, nomes ou desenhos.
  const noChao = trechos.map((d, i) => {
    const de = pontos[i]
    const para = pontos[i + 1]
    if (!de || !para || de.lugar !== para.lugar) return ''
    if (para.y - de.y < P) return d
    // Retoma só abaixo das estrelas, sem desenhar sobre o nome ou as rodadas.
    return caminho([{ x: de.x, y: de.base ?? de.y }, para], 0.04)[0] ?? ''
  })
  const opacidade = paradas.some((p) => p.parada.apagada) ? 0.38 : 1
  const agua =
    ondas(W, altura, Math.round((altura * W) / 19500)) +
    (celular ? '' : nuvem(W * 0.2, 42, 0.54) + nuvem(W * 0.73, 56, 0.48)) +
    mar
  return {
    largura: W,
    altura,
    placas,
    paradas,
    fim: ondeFim,
    medida: faisca ? { parada: P, letra } : undefined,
    zappy: atual ? aoLado(atual, pontos, P, Math.min(zappy, P * 0.77), W) : null,
    arte: quadro(
      `0 0 ${W} ${altura}`,
      agua +
        `<g opacity="${opacidade}">${trilho(trechos)}</g>` +
        terra +
        `<g opacity="${opacidade}">${trilho(noChao)}</g>` +
        arte,
    ),
  }
}
