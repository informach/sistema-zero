import type { AgeBand } from '../../../../age-bands/vocabulary'
import type { RegraDaCompra } from './cenarios'
import {
  capitalInicial,
  cestaPedida,
  compraPedida,
  frutas,
  moedas,
  resolveuOficina,
  totalCesta,
  valido,
} from './index'
import { dinheiro, eventoDaVez, type Plano, pistaDoDia, simular } from './negocio'
import { praticaDaOficina, pronta } from './praticas'
import {
  contaDoLote,
  contaDoServico,
  equipes,
  loteDoDia,
  prototipo,
  servicoDoDia,
} from './projetos'
import { atende, instrucao, lerPosicoes, posicoesIniciais } from './tarefas'

/**
 * Uma rodada da Oficina de Ideias, do pedido à conferência: o que o Zappy diz e o que o combinado
 * exige, a partir só da faixa, do dia e das escolhas. A tela, a prova do servidor e os textos saem
 * daqui: quem decide se a rodada vale continua sendo `resolveuOficina`.
 */

/** A frase principal e a segunda, em letra menor. Na Faísca é uma só. */
export type FalaDaOficina = readonly [string, string?]
export type LinhaDoCombinado = Readonly<{ texto: string; certo: boolean }>
/** O controle que o Zappy manda rever: a fruta da cesta pelo lugar, ou o grupo de escolhas. */
export type RevisaoDaOficina = number | 'quantidade' | 'preco' | 'divulgar' | null

export type EscolhasDaOficina =
  | Readonly<{ tipo: 'pratica'; posicoes: number[] }>
  | Readonly<{ tipo: 'cesta'; cesta: string[] }>
  | Readonly<{ tipo: 'plano'; plano: Plano }>
  | Readonly<{ tipo: 'partes'; partes: [number, number] }>

const daFeira = (f: AgeBand) => f === 'faisca' || f === 'explorador'
const doNegocio = (f: AgeBand) => f === 'construtor' || f === 'visionario'

export const quantasFrutas = (f: AgeBand, dia: number) =>
  f === 'explorador' ? compraPedida(dia).quantidade : cestaPedida(dia).length

/** Lê as escolhas guardadas. `null`: o texto não é desta faixa. */
export function lerEscolhas(f: AgeBand, dia: number, valor: string): EscolhasDaOficina | null {
  const tarefa = praticaDaOficina(f, dia)
  if (tarefa) {
    const posicoes = lerPosicoes(tarefa, valor)
    return posicoes ? { tipo: 'pratica', posicoes } : null
  }
  if (daFeira(f)) {
    const cesta = valor === '' ? [] : valor.split(',')
    return cesta.every((t) => frutas.includes(t)) && cesta.length <= quantasFrutas(f, dia)
      ? { tipo: 'cesta', cesta }
      : null
  }
  if (doNegocio(f)) {
    if (!/^[1-9][0-9]{0,2},[1-8],[01]$/.test(valor)) return null
    const [quantidade, preco, divulgar] = valor.split(',').map(Number)
    const plano = { quantidade: quantidade!, preco: preco!, divulgar: divulgar === 1 }
    return valido(plano, f === 'visionario') && (f === 'visionario' || !plano.divulgar)
      ? { tipo: 'plano', plano }
      : null
  }
  if (!/^[0-2]?,[0-2]?$/.test(valor)) return null
  const [a, b] = valor.split(',').map((x) => (x === '' ? -1 : Number(x)))
  return { tipo: 'partes', partes: [a!, b!] }
}
export function escreverEscolhas(e: EscolhasDaOficina): string {
  if (e.tipo === 'pratica') return e.posicoes.join()
  if (e.tipo === 'cesta') return e.cesta.join(',')
  if (e.tipo === 'partes') return e.partes.map((x) => (x < 0 ? '' : x)).join(',')
  return [e.plano.quantidade, e.plano.preco, Number(e.plano.divulgar)].join(',')
}

/** Como a rodada abre. Nenhuma abre já resolvida: daria para conferir sem mexer em nada. */
export function inicioDaOficina(f: AgeBand, dia: number): string {
  const t = praticaDaOficina(f, dia)
  if (t) return posicoesIniciais(t).join()
  if (daFeira(f)) return ''
  if (!doNegocio(f)) return ','
  const planos = f === 'visionario' ? ['100,5,0', '60,5,0'] : ['8,3,0', '4,3,0']
  return planos.find((p) => !resolveuNoDia(f, dia, p)) ?? planos[0]!
}
/** O dia volta a ser rodada e situação: a régua da resposta é uma só. */
export function resolveuNoDia(f: AgeBand, dia: number, valor: string) {
  const t = praticaDaOficina(f, dia)
  if (t) return atende(t, valor)
  return dia < 3
    ? resolveuOficina(f, dia < 0 ? 2 - dia : dia, valor)
    : resolveuOficina(f, dia % 3, valor, Math.floor(dia / 3))
}

/** Já há o que conferir: uma fruta na cesta, as duas partes escolhidas. No negócio, sempre. */
export function prontaParaConferir(f: AgeBand, dia: number, valor: string): boolean {
  const t = praticaDaOficina(f, dia)
  if (t) return pronta(t, valor)
  const e = lerEscolhas(f, dia, valor)
  if (!e || e.tipo === 'pratica') return false
  if (e.tipo === 'cesta') return e.cesta.length > 0
  return e.tipo === 'plano' || e.partes.every((x) => x >= 0)
}

/** O teto do botão de mais: no Construtor, o que o caixa paga. No Visionário o caixa é uma regra. */
export const maximoDeCopos = (f: AgeBand, dia: number) =>
  f === 'visionario' ? 180 : Math.min(20, Math.floor(capitalInicial(f, dia) / pistaDoDia(dia).taxa))

/* ── palavras ── */
const FEM = ['nenhuma', 'uma', 'duas', 'três']
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
const conta = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const emMoedas = (n: number) => conta(n, 'moeda', 'moedas')
const juntas = (l: readonly string[]) =>
  l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`
const quantas = (t: string, n: number) =>
  t === 'uva'
    ? n === 1
      ? 'um cacho de uvas'
      : `${n === 2 ? 'dois' : 'três'} cachos de uvas`
    : `${FEM[n]} ${t}${n > 1 ? 's' : ''}`
const frutasPor = (n: number) => `${FEM[n]} ${n === 1 ? 'fruta' : 'frutas'}`
const deCadaTipo = (l: readonly string[]) =>
  frutas.map((t) => [t, l.filter((x) => x === t).length] as const).filter(([, n]) => n > 0)
/** "duas maçãs", "uma banana e um cacho de uvas". */
export const emPalavras = (l: readonly string[]) =>
  juntas(deCadaTipo(l).map(([t, n]) => quantas(t, n)))
/** "da Feira criativa", "do Cinema ao ar livre". */
const FEMININOS = /^(Papelaria|Feira|Mostra)/
const artigo = (nome: string) => `${FEMININOS.test(nome) ? 'a' : 'o'} ${nome}`

/* ── o combinado ── */
const REGRAS: Record<Exclude<RegraDaCompra, ''>, (n: number, item: string) => string> = {
  iguais: (n) => (n === 2 ? 'As duas iguais' : 'As três iguais'),
  variadas: (n) => (n === 2 ? 'Uma diferente da outra' : 'De pelo menos dois tipos'),
  com: (n, item) => (n === 1 ? `Tem que ser ${item}` : `Uma delas é ${item}`),
  sem: (_, item) => `Sem ${item}`,
  cada: () => 'Uma de cada tipo',
}
const cumpreRegra = (regra: RegraDaCompra, item: string | undefined, cesta: readonly string[]) => {
  const tipos = new Set(cesta).size
  if (regra === 'iguais') return tipos === 1
  if (regra === 'variadas') return tipos > 1
  if (regra === 'cada') return tipos === 3
  if (regra === 'com') return cesta.includes(item!)
  return regra !== 'sem' || (tipos > 0 && !cesta.includes(item!))
}

/** O que o pedido exige, linha por linha. Na Faísca o pedido é desenhado, e a lista vem vazia. */
export function combinadoDaOficina(f: AgeBand, dia: number, valor: string): LinhaDoCombinado[] {
  const e = lerEscolhas(f, dia, valor) ?? lerEscolhas(f, dia, inicioDaOficina(f, dia))!
  if (f === 'faisca' || e.tipo === 'pratica') return []
  if (e.tipo === 'cesta') {
    const { quantidade, limite, ate, regra, item } = compraPedida(dia)
    const total = totalCesta(e.cesta)
    return [
      { texto: maiuscula(frutasPor(quantidade)), certo: e.cesta.length === quantidade },
      ...(regra
        ? [
            {
              texto: REGRAS[regra](quantidade, item ?? ''),
              certo: cumpreRegra(regra, item, e.cesta),
            },
          ]
        : []),
      {
        texto: `${ate ? 'Até' : 'Dar'} ${emMoedas(limite)}`,
        certo: total > 0 && (ate ? total <= limite : total === limite),
      },
    ]
  }
  if (e.tipo === 'plano') {
    const v = f === 'visionario'
    const caixa = capitalInicial(f, dia)
    const r = simular(v, dia, e.plano, caixa)
    if (!v)
      return [
        {
          texto: `Vender ${pistaDoDia(dia).meta} copos ou mais`,
          certo: r.vendas >= pistaDoDia(dia).meta,
        },
        { texto: 'Não sobrar copo', certo: r.sobra === 0 },
        { texto: 'Ter lucro', certo: r.lucro > 0 },
      ]
    const { alvo } = eventoDaVez(dia)
    return [
      { texto: 'Alugar todos os copos preparados', certo: r.sobra === 0 },
      { texto: `Evitar ${alvo} copos descartáveis`, certo: r.vendas >= alvo },
      { texto: `Gastar até ${dinheiro(caixa)}`, certo: r.custo <= caixa },
      { texto: 'Fechar com lucro', certo: r.lucro > 0 },
    ]
  }
  const [a, b] = e.partes
  if (f === 'inventor') {
    const { certa, precisa } = prototipo(dia)
    return [
      { texto: precisa[0], certo: a === certa[0] },
      { texto: precisa[1], certo: b === certa[1] },
    ]
  }
  const pronto = a >= 0 && b >= 0
  if (f === 'arquiteto') {
    const lote = loteDoDia(dia)
    const c = pronto ? contaDoLote(lote, a, b) : null
    return [
      {
        texto: `Entregar ${lote.n} cadernos em até ${conta(lote.prazo, 'dia', 'dias')}`,
        certo: !!c && c.tempo <= lote.prazo,
      },
      ...(lote.caixa
        ? [{ texto: `Gastar até ${dinheiro(lote.caixa)}`, certo: !!c && c.custo <= lote.caixa }]
        : []),
      {
        texto: `Lucro de ${dinheiro(lote.minimo)} ou mais`,
        certo: !!c && c.lucro >= lote.minimo,
      },
    ]
  }
  const servico = servicoDoDia(dia)
  const c = pronto ? contaDoServico(servico, a, b) : null
  return [
    {
      texto: `O cliente paga até ${dinheiro(servico.teto)}`,
      certo: !!c && c.preco <= servico.teto,
    },
    {
      texto: servico.maxEntrada ? `Entrada de até ${servico.maxEntrada}%` : 'Só pagar na entrega',
      certo: !!c && b * 25 <= servico.maxEntrada,
    },
    { texto: 'Dinheiro para começar', certo: !!c && c.saldo >= 0 },
    {
      texto: `Lucro de ${dinheiro(servico.lucro)} ou mais`,
      certo: !!c && c.resultado >= servico.lucro,
    },
  ]
}

/* ── o que o Zappy diz ── */
const DETALHE: Record<RegraDaCompra, (n: number, item: string) => string> = {
  '': () => '',
  iguais: () => ' iguais',
  variadas: (n) => (n === 2 ? ' diferentes' : ', de pelo menos dois tipos'),
  com: (n, item) => (n === 1 ? `: ${item}` : `, e uma delas é ${item}`),
  sem: (_, item) => `, sem ${item}`,
  cada: () => ', uma de cada tipo',
}

/** O pedido, enquanto a pessoa ainda não mexeu. */
function pedidoDoDia(f: AgeBand, dia: number): FalaDaOficina {
  switch (f) {
    case 'faisca': {
      const pedido = cestaPedida(dia)
      const tipos = deCadaTipo(pedido)
      if (tipos.length === 3) return ['Quero uma fruta de cada tipo! Toque nelas.']
      const nelas = tipos.every(([t]) => t !== 'uva')
      return [`Quero ${emPalavras(pedido)}! Toque ${nelas ? 'nelas' : 'nas frutas'}.`]
    }
    case 'explorador': {
      const { quantidade: n, limite, ate, regra, item } = compraPedida(dia)
      return [
        `Quero ${frutasPor(n)}${DETALHE[regra](n, item ?? '')}.`,
        ate
          ? `Posso gastar até ${emMoedas(limite)}.`
          : n === 1
            ? `Ela tem que custar ${emMoedas(limite)}.`
            : `As ${n === 2 ? 'duas' : 'três'} juntas têm que dar ${emMoedas(limite)}.`,
      ]
    }
    case 'construtor': {
      const { clima, base, taxa } = pistaDoDia(dia)
      const escolha = 'Escolha quantos copos preparar e o preço.'
      if (dia === 0) return [`Hoje faz sol: ${base} pessoas querem limonada a R$ 3.`, escolha]
      if (dia === 1)
        return ['Choveu, e menos gente veio à praça.', `A R$ 3, a previsão é de ${base} pessoas.`]
      if (dia === 2)
        return [
          'Tem festa no parque!',
          `A R$ 3, são ${base} pessoas. Cada copo custa ${dinheiro(taxa)}.`,
        ]
      return [
        `${clima}: ${base} pessoas querem limonada a R$ 3.`,
        taxa > 1 ? `Preparar cada copo custa ${dinheiro(taxa)}.` : escolha,
      ]
    }
    case 'visionario': {
      const { nome, base, taxa, alvo } = eventoDaVez(dia)
      const { quantidade } = (lerEscolhas(f, dia, inicioDaOficina(f, dia)) as { plano: Plano })
        .plano
      if (dia % 3 === 0)
        return [
          `Você preparou ${quantidade} copos para ${artigo(nome)}.`,
          'Ajuste copos e preço para alugar todos, com lucro.',
        ]
      return [
        taxa > 2
          ? `N${artigo(nome)}, cada copo custa ${dinheiro(taxa)}.`
          : `N${artigo(nome)}, ${base} pessoas alugam a R$ 5.`,
        `Evite pelo menos ${alvo} copos descartáveis.`,
      ]
    }
    case 'inventor':
      return prototipo(dia).falas
    case 'arquiteto': {
      const { nome, n, prazo, receita, minimo, caixa } = loteDoDia(dia)
      const cliente = dia >= 3 ? 'O cliente' : maiuscula(artigo(nome))
      return [
        `${cliente} quer ${n} cadernos em até ${conta(prazo, 'dia', 'dias')}, por ${dinheiro(receita)}.`,
        caixa
          ? `Você tem ${dinheiro(caixa)} para gastar na produção.`
          : dia % 3 === 0
            ? 'Escolha o material e a equipe.'
            : `O lucro precisa chegar a ${dinheiro(minimo)}.`,
      ]
    }
    default: {
      const { teto, maxEntrada, caixa, antes } = servicoDoDia(dia)
      return [
        `O cliente paga até ${dinheiro(teto)} ${maxEntrada ? `e aceita adiantar até ${maxEntrada}%` : 'e só paga na entrega'}.`,
        `Você tem ${dinheiro(caixa)} e precisa de ${dinheiro(antes)} para começar.`,
      ]
    }
  }
}

/** O que o balão diz agora: o pedido, ou o que mudou com a última escolha. Não conta se deu certo. */
export function falaDaOficina(f: AgeBand, dia: number, valor: string): FalaDaOficina {
  const t = praticaDaOficina(f, dia)
  if (t) {
    if (f === 'faisca') return [pronta(t, valor) ? 'Tudo pronto? Toque em Conferir!' : t.pedido]
    const apoio = pronta(t, valor)
      ? 'Confira sua escolha ou ajuste antes de enviar.'
      : instrucao(t, valor)
    return [t.pedido, apoio]
  }
  const e = lerEscolhas(f, dia, valor)
  if (!e || e.tipo === 'pratica' || valor === inicioDaOficina(f, dia)) return pedidoDoDia(f, dia)
  if (e.tipo === 'cesta') {
    const n = e.cesta.length
    const faltam = quantasFrutas(f, dia) - n
    if (f === 'faisca') {
      if (!faltam) return ['A cesta está cheia. Toque em Conferir!']
      const ja = n === 1 ? 'Uma já está na cesta.' : `${maiuscula(FEM[n]!)} já estão na cesta.`
      return [`${ja} ${faltam === 1 ? 'Falta outra!' : `Faltam ${FEM[faltam]}!`}`]
    }
    const gastou = `Você já gastou ${emMoedas(totalCesta(e.cesta))}.`
    if (!faltam) return [gastou, 'Compare a cesta com o pedido.']
    return [
      gastou,
      faltam === 1 ? 'Que outra fruta ainda dá para levar?' : `Faltam ${FEM[faltam]} frutas.`,
    ]
  }
  if (e.tipo === 'plano') {
    const { quantidade, preco } = e.plano
    const v = f === 'visionario'
    const r = simular(v, dia, e.plano, capitalInicial(f, dia))
    if (!v)
      return [
        preco === 3
          ? `A R$ 3, a previsão é de ${conta(r.procura, 'pessoa', 'pessoas')}.`
          : `Com o preço a R$ ${preco}, a previsão ${preco > 3 ? 'cai' : 'sobe'} para ${conta(r.procura, 'pessoa', 'pessoas')}.`,
        'Compare a previsão com os copos.',
      ]
    const falta = r.procura - quantidade
    return [
      `A R$ ${preco}, ${r.procura} pessoas alugam.`,
      falta < 0
        ? `Ainda há ${-falta} copos a mais do que a procura.`
        : falta > 0
          ? `Há ${falta} pessoas a mais do que os copos.`
          : 'Compare o resultado com o combinado.',
    ]
  }
  const [a, b] = e.partes
  if (f === 'inventor') {
    const { grupos, opcoes } = prototipo(dia)
    if (a >= 0 && b >= 0)
      return ['As duas partes estão escolhidas.', 'Veja se elas resolvem o que a pessoa precisa.']
    const feito = a >= 0 ? 0 : 1
    return [
      `${grupos[feito]}: ${minuscula(opcoes[feito][e.partes[feito]]!)}.`,
      `Agora escolha uma opção em ${grupos[1 - feito]}.`,
    ]
  }
  if (f === 'arquiteto') {
    const { prazo, ...lote } = loteDoDia(dia)
    if (a < 0)
      return [`A equipe faz ${equipes[b]!.faz} cadernos por dia.`, 'Agora escolha o material.']
    if (b < 0)
      return a === 0
        ? ['O material regional gasta um dia só para chegar.', 'Agora escolha a equipe.']
        : [`O material ${a === 1 ? 'local' : 'expresso'} chega na hora.`, 'Agora escolha a equipe.']
    const { tempo } = contaDoLote({ prazo, ...lote }, a, b)
    return a === 0
      ? [
          'O material regional gasta um dia só para chegar.',
          'Veja se a entrega ainda cabe no prazo.',
        ]
      : [`A entrega fica para o dia ${tempo}.`, 'Compare o prazo e o lucro com o combinado.']
  }
  const servico = servicoDoDia(dia)
  const { preco, entrada, resultado } = contaDoServico(servico, Math.max(a, 0), Math.max(b, 0))
  if (a < 0)
    return [
      b ? `O cliente adianta ${b * 25}% na assinatura.` : 'O cliente paga tudo na entrega.',
      'Agora escolha o valor do serviço.',
    ]
  if (b < 0)
    return [
      resultado < 0
        ? `Com ${dinheiro(preco)}, faltam ${dinheiro(-resultado)} para pagar os gastos.`
        : `Com ${dinheiro(preco)}, o lucro fica em ${dinheiro(resultado)}.`,
      'Compare com o lucro combinado antes de escolher a entrada.',
    ]
  return [
    entrada ? `Entram ${dinheiro(entrada)} na assinatura.` : 'Nada entra na assinatura.',
    'Veja se dá para começar o serviço.',
  ]
}

/** Uma dica por faixa, a mesma na aula, na biblioteca e no Meu Computador. */
export const dicaDaOficina: Record<AgeBand, FalaDaOficina> = {
  faisca: ['Olhe o pedido. Toque na fruta igual.'],
  explorador: ['Conte as moedinhas em cima das frutas.', 'Some as frutas antes de Conferir.'],
  construtor: ['Olhe a previsão embaixo da barraca.', 'Ela muda quando o preço muda.'],
  inventor: ['Pense em cada pedido separado.', 'Que opção resolve só o primeiro?'],
  arquiteto: [
    'Divida os cadernos pela produção de um dia.',
    'Some o dia de espera do material, se houver.',
  ],
  visionario: [
    'Cada R$ 1 a mais no preço tira 10 pessoas.',
    'A linha tracejada mostra quantos copos você preparou.',
  ],
  realizador: [
    'Some o que está no caixa com a entrada.',
    'O total precisa cobrir os gastos do início.',
  ],
}
/** Na Dica da Faísca, a fruta que ainda falta acende. */
export function frutaDaDica(f: AgeBand, dia: number, valor: string): string | null {
  const e = lerEscolhas(f, dia, valor)
  if (f !== 'faisca' || e?.tipo !== 'cesta') return null
  const pedido = cestaPedida(dia)
  return (
    pedido.find(
      (t, i) =>
        pedido.slice(0, i + 1).filter((x) => x === t).length >
        e.cesta.filter((x) => x === t).length,
    ) ?? null
  )
}

export type ConferenciaDaOficina = Readonly<{
  certo: boolean
  fala: FalaDaOficina
  rever: RevisaoDaOficina
}>
const quase = (fala: FalaDaOficina, rever: RevisaoDaOficina = null) => ({
  certo: false,
  fala,
  rever,
})
const certa = (...fala: [string, string?]) => ({ certo: true, fala, rever: null })
const maisCara = (cesta: readonly string[]) =>
  cesta.reduce((m, t, i) => (moedas(t) > moedas(cesta[m]!) ? i : m), 0)
const maisBarata = (cesta: readonly string[]) =>
  cesta.reduce((m, t, i) => (moedas(t) < moedas(cesta[m]!) ? i : m), 0)

function conferirFeirinha(dia: number, cesta: string[]): ConferenciaDaOficina {
  const pedido = cestaPedida(dia)
  const pediu = `Eu pedi ${emPalavras(pedido)}.`
  const n = (l: readonly string[], t: string) => l.filter((x) => x === t).length
  const demais = frutas.find((t) => n(cesta, t) > n(pedido, t))
  if (demais) {
    const tem = n(cesta, demais)
    return quase([`Tem ${quantas(demais, tem)} aqui. ${pediu}`], cesta.lastIndexOf(demais))
  }
  const falta = frutas.find((t) => n(cesta, t) < n(pedido, t))
  if (falta) {
    const f = n(pedido, falta) - n(cesta, falta)
    return quase([`Falta${f > 1 ? 'm' : ''} ${quantas(falta, f)}. ${pediu}`])
  }
  return certa('Isso! Você escolheu as frutas certas!')
}

function conferirQuitanda(dia: number, cesta: string[]): ConferenciaDaOficina {
  const { quantidade, limite, ate, regra, item } = compraPedida(dia)
  const total = totalCesta(cesta)
  const falta = quantidade - cesta.length
  if (falta > 0)
    return quase([
      `Falta${falta > 1 ? 'm' : ''} ${frutasPor(falta)} na cesta.`,
      `O pedido é de ${frutasPor(quantidade)}.`,
    ])
  if (total > limite) {
    const i = maisCara(cesta)
    return quase(
      [
        `Deu ${emMoedas(total)}, e o pedido é ${ate ? 'até ' : ''}${limite}.`,
        `Troque a ${cesta[i]} por uma fruta mais barata.`,
      ],
      i,
    )
  }
  if (!ate && total < limite) {
    const i = maisBarata(cesta)
    return quase(
      [
        `Deu ${emMoedas(total)}, e o pedido é ${limite}.`,
        `Troque a ${cesta[i]} por uma fruta mais cara.`,
      ],
      i,
    )
  }
  if (!cumpreRegra(regra, item, cesta)) {
    const repetida = cesta.findIndex((t, i) => cesta.indexOf(t) !== i)
    if (regra === 'iguais')
      return quase(
        ['Tem frutas diferentes na cesta.', `O pedido é de ${frutasPor(quantidade)} iguais.`],
        cesta.findIndex((t) => t !== cesta[0]),
      )
    if (regra === 'com') return quase([`Faltou ${item} na cesta.`, `Troque uma fruta por ${item}.`])
    if (regra === 'sem')
      return quase(
        [`Tem ${item} na cesta.`, `O pedido é sem ${item}. Troque essa fruta.`],
        cesta.indexOf(item!),
      )
    return quase(
      [
        regra === 'cada' ? 'Tem fruta repetida na cesta.' : 'As frutas da cesta são todas iguais.',
        regra === 'cada'
          ? 'O pedido é uma de cada tipo.'
          : quantidade === 2
            ? 'O pedido é de duas frutas diferentes.'
            : 'O pedido é de pelo menos dois tipos.',
      ],
      repetida,
    )
  }
  const parcelas = cesta.map((t) => moedas(t))
  return certa(
    cesta.length === 1
      ? `Isso! A ${cesta[0]} custa ${emMoedas(total)}.`
      : `Isso! ${parcelas.join(' mais ')} dá ${emMoedas(total)}.`,
    regra === 'variadas' && quantidade === 2
      ? 'São duas frutas diferentes, como no pedido.'
      : regra === 'iguais'
        ? `São ${frutasPor(quantidade)} iguais, como no pedido.`
        : regra === 'com'
          ? `Tem ${item} na cesta, como no pedido.`
          : regra === 'sem'
            ? `A cesta ficou sem ${item}, como no pedido.`
            : regra === 'cada'
              ? 'Tem uma fruta de cada tipo, como no pedido.'
              : 'A cesta ficou como no pedido.',
  )
}

function conferirNegocio(v: boolean, dia: number, plano: Plano): ConferenciaDaOficina {
  const caixa = capitalInicial(v ? 'visionario' : 'construtor', dia)
  const r = simular(v, dia, plano, caixa)
  const meta = v ? eventoDaVez(dia).alvo : pistaDoDia(dia).meta
  if (r.custo > caixa)
    return quase(
      [
        `Faltam ${dinheiro(r.custo - caixa)} no caixa.`,
        plano.divulgar ? 'Prepare menos copos ou desligue a divulgação.' : 'Prepare menos copos.',
      ],
      'quantidade',
    )
  if (r.sobra)
    return quase(
      [
        r.sobra === 1 ? 'Sobrou 1 copo.' : `Sobraram ${r.sobra} copos.`,
        v
          ? 'Prepare menos ou aumente a procura com preço ou divulgação.'
          : 'Prepare menos ou baixe o preço para atrair mais gente.',
      ],
      'quantidade',
    )
  if (r.vendas < meta) {
    const naFila = r.vendas < r.procura
    return quase(
      [
        v
          ? `Foram ${r.vendas} copos, e o combinado é evitar ${meta}.`
          : `Você vendeu ${conta(r.vendas, 'copo', 'copos')}, e a meta é ${meta}.`,
        naFila
          ? 'Ainda havia gente na fila. Prepare mais copos.'
          : v
            ? 'Baixe o preço ou divulgue para atrair mais gente.'
            : 'Baixe o preço para atrair mais gente.',
      ],
      naFila ? 'quantidade' : 'preco',
    )
  }
  if (r.lucro <= 0)
    return quase(
      [
        r.lucro
          ? `Saíram ${dinheiro(-r.lucro)} a mais do que entraram.`
          : 'Entrou o mesmo que saiu: não sobrou lucro.',
        `Preparar cada copo custa ${dinheiro(v ? eventoDaVez(dia).taxa : pistaDoDia(dia).taxa)}. Reveja o preço.`,
      ],
      'preco',
    )
  return v
    ? certa(
        `Os ${r.vendas} copos foram alugados, com ${dinheiro(r.lucro)} de resultado.`,
        'A quantidade acompanhou a procura.',
      )
    : certa(
        `Isso! Os ${r.vendas} copos foram vendidos, sem sobra.`,
        `Entraram ${dinheiro(r.receita)}, saíram ${dinheiro(r.custo)}: lucro de ${dinheiro(r.lucro)}.`,
      )
}

function conferirPartes(
  f: AgeBand,
  dia: number,
  [a, b]: readonly [number, number],
): ConferenciaDaOficina {
  if (a < 0 || b < 0)
    return quase(['Falta uma escolha.', 'Escolha uma opção de cada grupo.'], a < 0 ? 0 : 1)
  if (f === 'inventor') {
    const { certa: pedida, precisa, grupos, ok } = prototipo(dia)
    const x = a === pedida[0]
    const y = b === pedida[1]
    if (x && y) return certa(ok.replace(/[“”]/g, ''), 'As duas necessidades foram resolvidas.')
    if (!x && !y)
      return quase(
        ['As duas escolhas ainda não resolvem o pedido.', 'Pense em uma necessidade de cada vez.'],
        0,
      )
    const i = x ? 1 : 0
    return quase(
      [`Ainda não dá para ${minuscula(precisa[i]!)}.`, `Troque a escolha em ${grupos[i]}.`],
      i,
    )
  }
  if (f === 'arquiteto') {
    const lote = loteDoDia(dia)
    const { dias, tempo, custo, lucro } = contaDoLote(lote, a, b)
    if (tempo > lote.prazo)
      return quase(
        [
          `A entrega ficou para o dia ${tempo}, e o prazo é o dia ${lote.prazo}.`,
          a === 0
            ? 'Use material que chega na hora ou uma equipe maior.'
            : 'Escolha uma equipe que faça mais por dia.',
        ],
        a === 0 ? 0 : 1,
      )
    if (lote.caixa && custo > lote.caixa)
      return quase([
        `A produção custa ${dinheiro(custo)}, e o caixa tem ${dinheiro(lote.caixa)}.`,
        'Teste outro material ou outra equipe.',
      ])
    if (lucro < lote.minimo)
      return quase([
        lucro < 0
          ? `Faltaram ${dinheiro(-lucro)} para pagar os gastos.`
          : `O lucro ficou em ${dinheiro(lucro)}, e o combinado é ${dinheiro(lote.minimo)}.`,
        'Compare o custo do material com o da equipe.',
      ])
    return certa(
      `Entrega no dia ${tempo}, com lucro de ${dinheiro(lucro)}.`,
      `${lote.n} cadernos a ${equipes[b]!.faz} por dia ${dias === 1 ? 'é 1 dia' : `são ${dias} dias`} de equipe.`,
    )
  }
  const servico = servicoDoDia(dia)
  const { preco, entrada, saldo, resultado } = contaDoServico(servico, a, b)
  if (preco > servico.teto)
    return quase(
      [
        `O valor passou do que o cliente paga.`,
        `Ele aceita até ${dinheiro(servico.teto)}. Escolha um valor menor.`,
      ],
      0,
    )
  if (b * 25 > servico.maxEntrada)
    return quase(
      [
        servico.maxEntrada
          ? `O cliente não consegue adiantar ${b * 25}%.`
          : 'O cliente só paga na entrega.',
        servico.maxEntrada
          ? `Ele aceita até ${servico.maxEntrada}% na assinatura.`
          : 'Escolha a proposta sem entrada.',
      ],
      1,
    )
  if (saldo < 0)
    return quase(
      [
        `Faltam ${dinheiro(-saldo)} para começar o serviço.`,
        'Combine uma entrada dentro do limite do cliente.',
      ],
      1,
    )
  if (resultado < servico.lucro)
    return quase(
      [
        resultado < 0
          ? `Faltaram ${dinheiro(-resultado)} para pagar os gastos.`
          : `O lucro ficou em ${dinheiro(resultado)}, e o combinado é ${dinheiro(servico.lucro)}.`,
        'Escolha um valor maior, dentro do que o cliente paga.',
      ],
      0,
    )
  return certa(
    `Proposta aceita, com lucro de ${dinheiro(resultado)}.`,
    entrada && servico.caixa < servico.antes
      ? `A entrada de ${dinheiro(entrada)} cobre o que faltava para começar.`
      : 'O caixa cobre os gastos do início.',
  )
}

/** O que o Zappy responde ao Conferir, com o que rever. */
export function conferirOficina(f: AgeBand, dia: number, valor: string): ConferenciaDaOficina {
  const t = praticaDaOficina(f, dia)
  if (t) return atende(t, valor) ? certa(t.efeito) : quase([t.dica])
  const e = lerEscolhas(f, dia, valor)
  if (!e || e.tipo === 'pratica') return quase(['Escolha de novo e confira.'])
  if (e.tipo === 'cesta')
    return f === 'faisca' ? conferirFeirinha(dia, e.cesta) : conferirQuitanda(dia, e.cesta)
  if (e.tipo === 'plano') return conferirNegocio(f === 'visionario', dia, e.plano)
  return conferirPartes(f, dia, e.partes)
}
