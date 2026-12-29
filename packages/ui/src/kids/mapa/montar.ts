import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde, medidaDaFaixa, passo } from '../regua'
import { marcoDoLugar } from './lugares'
import { MARCOS } from './marcos'
import { montarMapaDaFaisca } from './montar-da-faisca'
import { AREIA, caminho, ilha, pontilhado, quemPassa, terraDoLugar } from './terra'
import type {
  LugarDoMapa,
  MapaMontado,
  MedidasDoMapa,
  ParadaDoMapa,
  ParadaMontada,
  PedidoDoMapa,
  PlacaMontada,
} from './tipos'
import { elipse, flores, grupo, moita, nuvem, ondas, pinheiro, quadro } from './traco'

/** Abaixo disto o mapa é o do celular: uma ilha por linha e só a de agora aberta. */
export const MAPA_DE_CELULAR = 640
/** Abaixo disto as ilhas vêm duas a duas, ou uma a uma quando têm muitas paradas. */
const MAPA_DE_TABLET = 900
/** O Zappy do mapa não fica menor que isto. */
const MENOR_ZAPPY = 44
/** O número sai um pouco para fora da bola, à esquerda. */
const SOBRA_DO_NUMERO = 6
/** A folga em cima, dentro do desenho, para o lugar que passa da primeira ilha. */
const ACIMA = 130
/** Uma ilha com mais paradas que isto ocupa a fileira sozinha. */
const MUITAS_PARADAS = 8

/** As três voltas de uma ilha com quatro paradas, para o caminho nunca cruzar por cima dela mesma. */
const VOLTAS = {
  subindo: [
    [0, 1],
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  descendo: [
    [1, 0],
    [1, 1],
    [0, 1],
    [0, 0],
  ],
  em_z: [
    [1, 0],
    [0, 0],
    [0, 1],
    [1, 1],
  ],
} as const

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

type Vaga = { x: number; y: number; largura: number }

/** Onde ficam as paradas dentro de uma ilha, a partir do meio e do alto dela. */
function vagasDaIlha(
  paradas: readonly ParadaDoMapa[],
  w: number,
  altura: (p: ParadaDoMapa, largura: number) => number,
  jeito: { duasColunas: boolean; volta: boolean; casas: (readonly [number, number])[] | null },
): { vagas: Vaga[]; altura: number } {
  const quantas = paradas.length
  if (jeito.duasColunas) {
    const largura = w / 2 - 12
    const meio = w / 4 - 2
    const casas =
      jeito.casas ??
      paradas.map((_, i): readonly [number, number] => {
        const linha = Math.floor(i / 2)
        const lado = i % 2
        if (quantas % 2 && i === quantas - 1) return [0.5, linha]
        return [(linha + (jeito.volta ? 1 : 0)) % 2 ? 1 - lado : lado, linha]
      })
    const linhas = Array.from(
      { length: Math.ceil(quantas / 2) },
      (_, linha) =>
        Math.max(...paradas.map((p, i) => (casas[i]?.[1] === linha ? altura(p, largura) : 0))) + 14,
    )
    const ate = (linha: number) => linhas.slice(0, linha).reduce((a, b) => a + b, 0)
    return {
      vagas: casas.map(([coluna, linha]) => ({
        x: (coluna * 2 - 1) * meio,
        y: ate(linha),
        largura,
      })),
      altura: ate(linhas.length) - 14,
    }
  }
  const beira = quantas === 3 ? Math.max(172, Math.min(186, w * 0.34)) : Math.min(186, w * 0.34)
  const vao = quantas === 2 ? w * 0.44 : (w - beira) / Math.max(1, quantas - 1)
  const maximo =
    quantas === 1 ? w - 40 : quantas === 2 ? Math.min(210, w / 2 + 16) : Math.min(214, vao * 2 - 10)
  const doMeio = (i: number) => i - (quantas - 1) / 2
  const larguras = paradas.map((_, i) => Math.min(maximo, w - Math.abs(doMeio(i)) * vao * 2 - 6))
  const alturas = paradas.map((p, i) => altura(p, larguras[i] ?? maximo))
  const deCima = Math.max(0, ...alturas.filter((_, i) => i % 2))
  const deBaixo = Math.max(...alturas.filter((_, i) => i % 2 === 0))
  const sobe = deCima * (quantas > 3 || (quantas === 3 && vao < 130) ? 1 : 0.62) + 6
  return {
    vagas: paradas.map((_, i) => ({
      x: (jeito.volta ? -1 : 1) * doMeio(i) * vao,
      y: i % 2 ? 0 : sobe,
      largura: larguras[i] ?? maximo,
    })),
    altura: sobe + deBaixo,
  }
}

type Item = LugarDoMapa | 'fim'

/** As fileiras do mapa. O caminho anda em ziguezague: a de baixo volta. */
function fileiras(itens: readonly Item[], colunas: number, solo: boolean): Item[][] {
  const linhas: Item[][] = []
  let atual: Item[] = []
  for (const item of itens) {
    const sozinho = colunas === 2 && !solo && item !== 'fim' && item.paradas.length > MUITAS_PARADAS
    if (sozinho && atual.length) {
      linhas.push(atual)
      atual = []
    }
    atual.push(item)
    if (sozinho || atual.length === colunas) {
      linhas.push(atual)
      atual = []
    }
  }
  if (atual.length) linhas.push(atual)
  return linhas
}

/** Na Faísca e no celular a parada mostra as estrelas, sem o nome das rodadas. */
const semRodadas = (lugares: PedidoDoMapa['lugares']) =>
  lugares.map((lugar) => ({
    ...lugar,
    paradas: lugar.paradas.map((parada) => ({ ...parada, rodadas: undefined })),
  }))

/**
 * O mapa das bibliotecas, um só para as três matérias e as sete faixas: mudam as paradas, o lugar
 * desenhado, a medida da faixa e a largura da tela. Nada aqui toca no DOM.
 */
export function montarMapa(pedido: PedidoDoMapa): MapaMontado {
  if (
    pedido.banda === 'faisca' &&
    pedido.materia !== 'digitacao' &&
    pedido.materia !== 'empreendedorismo'
  )
    return montarMapaDaFaisca({ ...pedido, lugares: semRodadas(pedido.lugares) })
  const { banda, materia, largura: W, fim = null, agora, abertos = [] } = pedido
  const { parada: P, apoio, cartao, zappy } = pedido.medidas ?? medidasDoMapa(banda)
  const celular = W < MAPA_DE_CELULAR
  const lugares = celular ? semRodadas(pedido.lugares) : pedido.lugares
  const solo = !lugares[0]?.nome
  const maiorIlha = Math.max(...lugares.map((l) => l.paradas.length))
  const ultima = lugares.at(-1)
  const escala = celular
    ? 0.78
    : (passo(banda, { faisca: 1, inventor: 0.94, visionario: 0.9 }) ?? 1)
  const alturaDaParada = (p: ParadaDoMapa, w: number) =>
    P +
    13 +
    quebraDoNome(p.nome, apoio, w).linhas * apoio * 1.25 +
    6 +
    (p.rodadas ? 3 * apoio * 1.25 + 22 : p.estrelas === null ? 0 : 26)
  const itens: Item[] = fim ? [...lugares, 'fim'] : [...lugares]
  const colunas = solo
    ? celular
      ? 2
      : W < MAPA_DE_TABLET || itens.length === 5
        ? 3
        : 4
    : celular
      ? 1
      : W < MAPA_DE_TABLET
        ? maiorIlha <= 4
          ? 2
          : 1
        : lugares.length === 8
          ? 3
          : 2
  const larguraDaPlaca = (l: LugarDoMapa) => (l.nome ?? '').length * cartao * 0.55
  const uma = celular && !solo
  const fechada = (l: LugarDoMapa) =>
    uma &&
    !abertos.includes(lugares.indexOf(l)) &&
    !l.paradas.some((p) => p.numero === agora) &&
    !(agora === 'fim' && l === ultima)
  /** A placa embaixo do desenho, quando os dois não cabem lado a lado. */
  const empilhada =
    !uma && !solo && lugares.some((l) => larguraDaPlaca(l) + 28 + 128 * escala > W / colunas - 74)

  let y = 26
  let terra = ''
  let arte = ''
  let enfeite = ''
  const pontos: { x: number; y: number; numero: number }[] = []
  const placas: PlacaMontada[] = []
  const paradas: ParadaMontada[] = []
  let ondeFim: MapaMontado['fim'] = null
  let ondeZappy: MapaMontado['zappy'] = null

  fileiras(itens, colunas, solo).forEach((linha, r) => {
    const volta = r % 2 === 1
    const casa =
      W /
      (linha.length < colunas && !solo
        ? linha[0] === 'fim' || linha.length === 1
          ? 1
          : linha.length
        : colunas)
    const sobra = (W - casa * linha.length) / 2
    let base = y
    linha.forEach((item, j) => {
      const cx = volta ? W - sobra - casa * (j + 0.5) : sobra + casa * (j + 0.5)
      const y0 = y + (!celular && linha.length > 1 && j % 2 ? 26 : 0)
      if (item === 'fim') {
        if (!fim) return
        const w = Math.min((linha.length === 1 ? W : casa) - 24, solo || colunas > 2 ? 300 : 330)
        const h = fim.tipo === 'parte' ? 170 : P + 104
        const alto = Math.max(y0 + 62, celular || !j ? 0 : y + (base - y - h) / 2)
        terra += ilha(cx, alto + h / 2, w, h, AREIA, 9)
        if (fim.tipo === 'parte') {
          arte += grupo(cx, alto + 66, 0.9, MARCOS.portal)
          pontos.push({ x: cx, y: alto + 40, numero: Number.POSITIVE_INFINITY })
          ondeFim = { x: cx, y: alto + 84, largura: w, agora: false }
        } else {
          const meio = cx + 14
          arte += grupo(cx - 72, alto + 70, 0.84, MARCOS.trofeu) + flores(cx + 92, alto + 46)
          pontos.push({ x: meio, y: alto + 26 + P / 2, numero: Number.POSITIVE_INFINITY })
          // Uma ilha por parada pode deixar a prova na coluna da borda.
          // O rótulo segue centrado na bandeira e guarda 4px para o foco.
          const raio = Math.max(0, Math.min(105, Math.floor(Math.min(meio, W - meio)) - 4))
          ondeFim = {
            x: meio,
            y: alto + 26,
            largura: 2 * raio,
            agora: agora === 'fim' && !fim.feito,
          }
          if (agora === 'fim') {
            const x = meio + P / 2 + 14
            const lado = Math.min(zappy * 1.05, Math.max(0, W - x - 8))
            ondeZappy = { x, y: alto + 26 + P - lado, lado }
          }
        }
        base = Math.max(base, alto + h + 40)
        return
      }
      const indice = lugares.indexOf(item)
      const cor = terraDoLugar(indice)
      if (fechada(item)) {
        const w = W - 34
        const alto = y0 + 24
        const xDoMarco = cx - w / 2 + 66
        terra += ilha(cx, alto + 43, w, 86, cor, indice)
        arte += desenhoDoLugar(item, xDoMarco, alto + 66, 0.66)
        const centroDaPlaca = cx + 46
        placas.push({
          lugar: indice,
          x: centroDaPlaca,
          y: alto + 41,
          noMeio: true,
          // A placa inclui a seta e fica centrada à direita do desenho.
          larguraMaxima: Math.min(236, 2 * (W - centroDaPlaca - 8)),
          pequena: true,
          abre: true,
        })
        pontos.push({ x: xDoMarco, y: alto + 50, numero: item.paradas.at(-1)?.numero ?? 0 })
        base = Math.max(base, alto + 110)
        return
      }
      /* a ilha aberta */
      const w = casa - (celular ? 14 : 24)
      const quantas = item.paradas.length
      const alto = y0 + (solo ? 52 : 44)
      const cabeca = solo ? 62 : empilhada ? 100 : celular ? 92 : 88
      const duasColunas = !solo && (celular || (empilhada && quantas === 4 && colunas > 1))
      const ultimaDaLinha = j === linha.length - 1
      const casas =
        celular || quantas !== 4
          ? null
          : volta
            ? [...(ultimaDaLinha ? VOLTAS.em_z : VOLTAS.descendo)]
            : [...(r && !j ? VOLTAS.em_z : VOLTAS.subindo)]
      const primeira = item.paradas[0]
      const dentro =
        solo && primeira
          ? {
              vagas: [{ x: 0, y: 0, largura: w - 34 }],
              altura: alturaDaParada(primeira, w - 34),
            }
          : vagasDaIlha(item.paradas, w, alturaDaParada, { duasColunas, volta, casas })
      const h = cabeca + dentro.altura + (solo ? 24 : 34)
      terra += ilha(cx, alto + h / 2, w, h, cor, indice + (volta ? 2 : 0))
      if (solo) arte += desenhoDoLugar(item, cx, alto + 44, 0.9 * escala)
      else if (empilhada) {
        arte += desenhoDoLugar(item, cx, alto + 44, 0.88 * escala)
        placas.push({
          lugar: indice,
          x: cx,
          y: alto + 62,
          noMeio: true,
          larguraMaxima: w - 16,
          pequena: false,
          abre: false,
        })
      } else {
        const wPlaca = larguraDaPlaca(item) * (celular ? 0.8 : 1) + 34
        const wMarco = 124 * escala * (celular ? 0.9 : 1)
        const comeco = cx - (wPlaca + wMarco + 6) / 2
        arte += desenhoDoLugar(
          item,
          Math.max(comeco + wMarco / 2, 56),
          alto + 58,
          escala * (celular ? 0.86 : 1),
        )
        placas.push({
          lugar: indice,
          x: comeco + wMarco + 6,
          y: alto + 30,
          noMeio: false,
          larguraMaxima: celular ? w - wMarco - 20 : undefined,
          pequena: celular,
          abre: false,
        })
      }
      /* o verde em volta */
      if (!celular) {
        const [a, b] = [cx - w / 2, cx + w / 2]
        const torre = desde(banda, 'inventor') && indice % 2 === 1
        enfeite +=
          solo || w < 420
            ? pinheiro(a + 22, alto + 48, 0.66, indice % 3) + moita(b - 26, alto + h * 0.52, 0.5)
            : pinheiro(a + 42, alto + 66, 0.82, indice % 3) +
              (torre
                ? grupo(
                    b - 48,
                    alto + 70,
                    0.62,
                    MARCOS[materia === 'computacao' ? 'antena' : 'turbina'],
                  )
                : pinheiro(b - 44, alto + 66, 0.74, (indice + 1) % 3)) +
              moita(a + 66, alto + 72, 0.5) +
              moita(cx + w * 0.2, alto + h - 14, 0.5)
        if (w > 420) enfeite += flores(cx - w * 0.2, alto + h - 48)
      }
      item.paradas.forEach((p, i) => {
        const vaga = dentro.vagas[i]
        if (!vaga) return
        const [x, topo] = [cx + vaga.x, alto + cabeca + vaga.y]
        const eAgora = p.numero === agora
        pontos.push({ x, y: topo + P / 2, numero: p.numero })
        paradas.push({
          lugar: indice,
          parada: p,
          cor: cor[2],
          x: x - vaga.largura / 2,
          y: topo,
          largura: vaga.largura,
          larguraDoNome: quebraDoNome(p.nome, apoio, vaga.largura).largura,
          agora: eAgora,
        })
        if (!eAgora) return
        const cheio = solo
          ? Math.max(54, Math.min(zappy * 1.02, w / 2 - P / 2 - 10))
          : !celular && quantas > 7 && W < MAPA_DE_TABLET
            ? 60
            : zappy * (celular ? 0.9 : 1.02)
        const aDireita =
          celular && solo ? x < W / 2 : x - P / 2 - cheio - 4 < cx - w / 2 + (celular ? 2 : -14)
        // Entre duas paradas ele encolhe e, se ainda não couber, encosta na bola da parada dele: a
        // bola e o número da vizinha ficam sempre à vista.
        const perto = dentro.vagas.filter((v) => Math.abs(v.y - vaga.y) < P).map((v) => cx + v.x)
        const comeco = aDireita ? x + P / 2 + 8 : x - P / 2 - 8
        const limite = aDireita
          ? Math.min(...perto.filter((v) => v > x)) - P / 2 - SOBRA_DO_NUMERO - 4
          : Math.max(...perto.filter((v) => v < x)) + P / 2 + 4
        const lado = Math.min(
          cheio,
          Math.max(MENOR_ZAPPY, aDireita ? limite - comeco : comeco - limite),
        )
        ondeZappy = {
          x: aDireita ? Math.min(comeco, limite - lado) : Math.max(comeco - lado, limite),
          y: topo + P - lado,
          lado,
        }
      })
      base = Math.max(base, alto + h + 30)
    })
    if (!celular) {
      const soFim = linha[0] === 'fim'
      const xs = soFim ? [W * 0.16, W * 0.82] : [volta ? W * 0.985 : W * 0.02]
      xs.forEach((x, i) => {
        enfeite += quemPassa(
          materia,
          Math.min(Math.max(x, 44), W - 44),
          base - (soFim ? 70 : 6),
          0.62 + (r % 2) * 0.1,
          r + i,
        )
      })
    }
    y = base
  })

  const altura = Math.round(y + 14)
  const pedacos = caminho(pontos)
  // Sem a parada de agora aqui (ela pode estar na outra parte), vale a primeira que ainda falta.
  const alvo = agora ?? lugares.flatMap((l) => l.paradas).find((p) => !p.estrelas)?.numero
  const ate = alvo === undefined ? -1 : pontos.findIndex((p) => chegou(p.numero, alvo))
  const andado = ate < 0 ? pedacos : pedacos.slice(0, ate)
  const grossura = celular ? 7 : 9
  let nuvens = nuvem(W * 0.44, 40, 0.55) + nuvem(W * 0.8, 74, 0.5)
  for (let i = 1; i * 760 < altura; i++) nuvens += nuvem(W * (i % 2 ? 0.5 : 0.1), i * 760 - 20, 0.5)
  const apagado = paradas.some((p) => p.parada.apagada)
  const trilho =
    pontilhado(pedacos.join(''), '#fff', grossura) +
    pontilhado(andado.join(''), '#ffc02e', grossura)
  return {
    largura: W,
    altura,
    arte: noAlto(
      quadro(
        `0 ${-ACIMA} ${W} ${altura + ACIMA}`,
        ondas(W, altura, Math.round((altura * W) / 26000)) +
          (celular ? '' : nuvens) +
          terra +
          (apagado ? `<g opacity=".38">${trilho}</g>` : trilho) +
          enfeite +
          arte,
      ),
      W,
      altura,
    ),
    placas,
    paradas,
    fim: ondeFim,
    zappy: ondeZappy,
  }
}

/** O caminho fica amarelo até a parada de agora. */
const chegou = (numero: number, agora: number | 'fim') =>
  agora === 'fim' ? numero === Number.POSITIVE_INFINITY : numero >= agora

const noAlto = (svg: string, w: number, h: number) =>
  svg.replace(
    '<svg ',
    `<svg style="position:absolute;left:0;top:${-ACIMA}px;width:${w}px;height:${h + ACIMA}px" `,
  )
