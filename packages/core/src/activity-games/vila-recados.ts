import type { VilaPlay, VilaTier } from './vila'

/**
 * O que a Vila diz em volta da pergunta (24/12/2026): o que ainda falta fazer, o segundo passo da
 * pista e a conta que aparece depois do acerto. Tudo sai dos números que já estão na mesa. O recado
 * de cada resposta errada mora em `vila-enganos.ts`, que só o servidor importa.
 */
export interface VilaCena {
  readonly mode: string
  readonly p: readonly number[]
  readonly ask: string
  readonly q: string
  readonly opts: readonly string[]
  readonly notes?: readonly (readonly number[])[]
}
export interface VilaLugar {
  readonly tier: VilaTier
  readonly game: number
  readonly round: number
  /** Títulos dos dois cartões, quando a rodada tem pistas. */
  readonly titulos?: readonly string[]
  /** Nomes das duas placas. */
  readonly placas?: readonly string[]
  /** As frases em que as placas se encaixam, na mesma ordem das placas. */
  readonly frases?: readonly string[]
  /** A frase inteira da Descoberta do jogo. */
  readonly descoberta?: string
}
export type VilaMesa = Pick<VilaPlay, 'a' | 'b' | 'c' | 'links' | 'answer'>

const LETRA = { basico: 'b', intermediario: 'i', avancado: 'a' } as const
const chave = ({ tier, game, round }: VilaLugar) => `${LETRA[tier]}${game}.${round}`
const moedas = (n: number) => `${n} ${n === 1 ? 'moeda' : 'moedas'}`
const COMIDA = ['maçã', 'suco', 'bolo'] as const
const ARTIGO = ['a', 'o', 'o'] as const
const lista = (itens: readonly string[]) =>
  itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
const naCesta = ({ a, b, c }: VilaMesa) => COMIDA.filter((_, i) => [a, b, c][i])
/** "Comece no 8. Tire 4. Depois junte 2." */
const emOrdem = ([inicio = 0, ...partes]: readonly number[]) =>
  [
    `Comece no ${inicio}.`,
    ...partes.map((n, i) => {
      const verbo = n < 0 ? 'tire' : 'junte'
      return i ? `Depois ${verbo} ${Math.abs(n)}.` : `${n < 0 ? 'Tire' : 'Junte'} ${Math.abs(n)}.`
    }),
  ].join(' ')
const vezes = (n: number, vez: number) => Array.from({ length: vez }, () => n).join(' mais ')
const AB = ['A', 'B'] as const

/** O primeiro passo com ✓: a frase da rodada ou, quando a escolha é livre, o que a criança escolheu. */
export function vilaFeito(cena: VilaCena, mesa: VilaMesa, lugar: VilaLugar): string {
  if (lugar.round === 3 && cena.mode === 'bag') return `Você escolheu ${lista(naCesta(mesa))}.`
  if (lugar.round === 3 && cena.mode === 'split')
    return `Você pôs ${mesa.a} no almoço e ${mesa.b} na meta.`
  return cena.ask
}

/** O que falta para conferir, com o nome da coisa. Vazio quando a rodada já pode ser conferida. */
export function vilaFalta(cena: VilaCena, mesa: VilaMesa, lugar: VilaLugar, pronta: boolean) {
  const { a, b, c, links, answer } = mesa
  const [x = 0, y = 0, z = 0] = cena.p
  const { tier, game, round } = lugar
  const guiado = tier !== 'basico'
  const lado = a ? 1 : 0
  if (cena.mode === 'match' || cena.mode === 'stamp') {
    const solta = [0, 1].filter((i) => !links.includes(i) && c !== i + 1)
    const nome = lugar.placas?.[solta[0] ?? 0]
    if (!solta.length) return ''
    return cena.mode === 'stamp'
      ? `Falta usar o carimbo ${nome}. Toque nele e depois no recado.`
      : `Falta colocar a placa ${nome}. Toque nela e depois na frase.`
  }
  if (pronta) return answer < 0 ? 'Falta escolher a resposta. Toque em uma delas.' : ''
  switch (cena.mode) {
    case 'bag': {
      const itens = [a, b, c]
      if (round === 3) {
        const levou = a + b + c
        return levou > 2
          ? 'A cesta tem três itens. Tire um deles.'
          : levou === 2
            ? 'Essa dupla deixa menos de 2 moedas para a volta. Troque um dos itens.'
            : levou
              ? 'Falta escolher mais um item para a cesta.'
              : 'Falta escolher dois itens. Toque em um deles.'
      }
      const sobrando = itens.findIndex((n, i) => n && !(y & (1 << i)))
      if (sobrando >= 0) return `Tire ${ARTIGO[sobrando]} ${COMIDA[sobrando]} da cesta.`
      const falta = itens.findIndex((n, i) => !n && y & (1 << i))
      return `Falta colocar ${ARTIGO[falta]} ${COMIDA[falta]} na cesta.`
    }
    case 'change':
      return a * z + b * (cena.p[3] ?? 0) > x - y
        ? 'O troco passou do valor. Tire uma nota.'
        : 'Falta completar o troco. Toque em mais uma nota.'
    case 'order':
      return a
        ? `Falta pôr ${x - a} na fila. Procure o que veio logo depois.`
        : 'Falta montar a fila. Toque no mais antigo.'
    case 'split': {
      if (round === 3) {
        const total = guiado ? 8 : 7
        if (a + b > total) return `Separe só ${total} moedas. Devolva uma à carteira.`
        if (a + b < total)
          return `Falta separar ${moedas(total - a - b)}. Toque na carteira e escolha o lugar.`
        return `${a < 3 ? 'O almoço' : 'A meta'} precisa de pelo menos 3 moedas.`
      }
      if (a > y) return `O almoço passou de ${y}. Tire uma moeda.`
      if (b > z) return `A meta passou de ${z}. Tire uma moeda.`
      return a < y
        ? `Falta separar ${moedas(y - a)} para o almoço.`
        : `Falta separar ${moedas(z - b)} para a meta.`
    }
    case 'pix':
      return `Falta enviar ${moedas(z - a)}. Toque no celular e depois na padaria.`
    case 'goal':
      return 'Falta completar a meta. Toque em Depósito e depois no cofre.'
    case 'half':
      return a > x / 2
        ? 'Os potes ainda não estão iguais. Devolva uma ficha.'
        : 'Os potes ainda não estão iguais. Passe mais uma ficha para Dedé.'
    case 'pack': {
      const i = a < Math.ceil(x / 2) ? 0 : 1
      return `Falta maçã no pedido da ${guiado ? 'banca' : 'loja'} ${AB[i]}. Toque em + Pacote.`
    }
    case 'parts':
      return 'Falta somar uma parcela. Toque em Somar parcela.'
    case 'discount':
      return 'Falta aplicar uma etiqueta. Toque em Aplicar etiqueta.'
    case 'grow':
      return `Falta avançar a rodada ${a + 1}. Toque em Avançar rodada.`
    case 'ledger': {
      if (tier === 'avancado') return a ? 'Falta ver o rendimento.' : 'Falta fazer o depósito.'
      if (game === 26) return 'Falta receber os juros. Toque em Receber juros.'
      return (cena.p[a + 1] ?? 0) < 0
        ? 'Falta registrar um gasto. Toque em Registrar saída.'
        : 'Falta registrar a venda. Toque em Registrar entrada.'
    }
    case 'cash':
      return a ? 'Falta pagar os copos.' : 'Primeiro receba a venda.'
    case 'income':
      return a ? 'Falta receber a distribuição.' : 'Falta receber a venda.'
    case 'unit':
      return `Falta repartir o preço de ${AB[lado]}. Toque em Repartir.`
    case 'freight':
      return `Falta somar a banca ${AB[lado]}. Toque em Somar.`
    case 'price':
      return `Falta somar a cesta de ${lado ? 'depois' : 'antes'}.`
    case 'power':
      return `Falta comprar os pães de ${lado ? 'depois' : 'antes'}. Toque em Comprar.`
    case 'factory':
      return `Falta descobrir o valor de ${lado ? 'depois' : 'antes'}.`
    case 'notes':
      return `Falta somar as notas de ${a < x ? 'antes' : 'depois'}.`
    case 'time':
      return `Falta testar a caixa ${AB[lado]}.`
    case 'path':
      return `Falta descobrir o caminho ${AB[lado]}.`
    case 'kit':
      return lado
        ? 'Falta ver o total do kit.'
        : y
          ? 'Falta ver o total dos dois separados.'
          : 'Falta ver o total do livro.'
    case 'halves':
      return `Falta dividir as fichas de ${lado ? 'Dedé' : 'Debinha'}.`
    case 'trade':
      return a ? 'Falta oferecer as moedas a Dedé.' : 'Primeiro ofereça o pão a Dedé.'
    case 'budget':
      return a
        ? `Falta testar ${game === 11 ? 'o pagamento à vista' : 'a compra'}.`
        : 'Primeiro separe a reserva.'
    default: {
      const titulo =
        lugar.titulos?.[lado] ??
        (cena.mode === 'read'
          ? ['Início', 'Gasto']
          : guiado
            ? ['Entrega', 'Assinatura']
            : ['Condições', 'Mensagem'])[lado]
      return `Falta abrir o cartão “${titulo}”.`
    }
  }
}

/** Rodadas em que o segundo passo não é o do tipo da mesa. */
const PASSOS: Readonly<Record<string, string>> = {
  'b1.1': 'Aponte as moedas da carteira, uma por uma: 1, 2, 3…',
  'b2.1': 'Aponte as moedas da conta de Debinha, uma por uma.',
  'b2.2': 'Aponte as moedas da conta da padaria, uma por uma.',
  'b2.3': 'Conte as moedas de Debinha. Depois continue contando as da padaria.',
  'b6.1': 'Comece no 4 e conte até o 8. Cada número é uma moeda que falta.',
  'b25.1': 'Some o preço e a entrega: 5 mais 2.',
  'b25.2': 'Some um mês de cada vez: 3 mais 3 mais 3.',
  'b8.1': 'Faça quatro grupos iguais com as 8 moedas. Conte um grupo só.',
  'b8.2': 'Faça dez grupos iguais com as 10 moedas. Conte um grupo e junte ao 10.',
  'b8.3': 'Tire a metade de 8. Depois junte a metade do que ficou.',
  'b28.3': 'Dê uma moeda para cada lado, até acabar as 10. Quantas ficaram em um lado?',
  'b16.3': 'As duas abrem até o dia 5. Agora compare as fichas: 6 e 7.',
  'b25.3': 'Senha é segredo. Quem pode ajudar você nessa hora?',
  'b26.1': 'A carteira tinha 6 e saíram 2. Conte as que ficaram.',
  'b26.2': 'Toque na pista Gasto e conte as moedas.',
  'b26.3': 'Junte as duas partes: 5 que ficaram e 4 que saíram.',
  'b40.1': 'Olhe o verde na Vez 1. Esse tanto entrou de novo na Vez 2.',
  'b40.2': 'Olhe o verde na Vez 1. Esse tanto entrou de novo na Vez 2.',
  'i6.3': 'Comece no 4 e some 2 duas vezes. Depois conte até o 10.',
  'i7.3': 'Hoje cada pote tem metade de 10. Ontem tinha 4. Conte de um até o outro.',
  'i8.1': 'Olhe a primeira etiqueta: o preço foi de 10 para 8. Quanto mudou?',
  'i8.3': 'Comece no 8. Tire 4. Depois junte 2 ao que ficou.',
  'i9.1': 'Olhe quanto entrou na Vez 1. Agora olhe quanto entrou na Vez 2.',
  'i9.2': 'Some só os três ganhos: 2 mais 2 mais 2.',
  'i9.3': 'A trilha parou em 11. Some o ganho de mais uma rodada.',
  'i10.2': 'Na segunda vez o azul ganhou 2. Conte quantas o verde ganhou e compare.',
  'i10.3': 'Olhe o verde: 3, depois 6. O que ele fez com o 6?',
  'i25.1': 'Comece no 4. Conte mais 2. Depois conte mais 1.',
  'i25.2': 'Em A, some 4, mais 2, mais 1 em cada um dos 3 meses. Compare com 8.',
  'i25.3': 'Em A, some 3, mais 1, mais 2 em cada um dos 3 meses. Compare com 9.',
  'i26.1': 'Olhe só as duas entradas de juros: 1 mais 1.',
  'i26.2': 'Comece no 8 e junte os juros: 1 mais 1.',
  'i26.3': 'Olhe só as duas entradas de juros: 2 mais 1.',
  'i1.2': 'O primeiro da fila é a troca direta. Leia o que mais já serviu de dinheiro.',
  'i40.1': 'Na segunda vez o azul ganhou 4. Conte quantas fichas entraram no verde.',
  'a1.3': 'Conte de 5 em 5 até chegar a 20. Quantas notas você contou?',
  'a5.2': 'O pedido é de uma maçã só. Veja o preço de cada banca para esse pedido.',
  'a8.2': 'Comece no 10, tire 2 e junte 1. Depois conte até o 10.',
  'a8.3': 'Ache o preço do fim. Depois conte quanto ele passou de 10.',
  'a9.1': 'Olhe quanto entrou na Vez 1. Agora olhe quanto entrou na Vez 2.',
  'a9.3': 'Olhe quanto entrou na Vez 1. Agora olhe quanto entrou na Vez 2.',
  'a10.1': 'A verde foi de 3 para 6. No segundo salto, conte quantas entraram.',
  'a10.2': 'A azul soma 1. A verde dobra. Olhe onde cada uma está na Vez 2.',
  'a10.3': 'A azul soma 1. A verde dobra. Olhe onde cada uma está na Vez 2.',
  'a11.1': 'Some as duas parcelas: 4 mais 4. Compare com 7.',
  'a11.2': 'Se pagar 7, conte quantos reais ficam dos 10. Compare com os 4 de amanhã.',
  'a23.2': 'Olhe só a padaria: eram 6 moedas de Debinha e 2 de Dedé.',
  'a28.2': 'Dê uma moeda para cada lado, até acabar as 8. Quantas ficaram em um lado?',
  'a28.3': 'Comece no 6 e conte até o 12. Cada número é uma marca a menos.',
  'a40.2': 'Olhe só a azul: comece no 5 e some 4 duas vezes.',
  'a43.2': 'Comece no 14 e conte mais 8. Passou de 21 ou não chegou?',
  'a44.1': 'Debinha pagou 9 e vendeu por 6. Voltou mais ou menos do que ela pagou?',
  'a44.2': 'Debinha pagou 8 e vendeu por 12. Voltou mais ou menos do que ela pagou?',
}

/** O próximo passo da conta, com os números da mesa e sem o resultado. */
export function vilaPasso(cena: VilaCena, mesa: VilaMesa, lugar: VilaLugar): string {
  const certo = PASSOS[chave(lugar)]
  if (certo) return certo
  const { p, mode } = cena
  const [x = 0, y = 0, z = 0, l = 0] = p
  const guiado = lugar.tier !== 'basico'
  const loja = guiado ? 'banca' : 'loja'
  switch (mode) {
    case 'match':
    case 'stamp':
      return lugar.descoberta ?? ''
    case 'bag': {
      const precos = [z, l, p[4] ?? 0].filter((_, i) => [mesa.a, mesa.b, mesa.c][i])
      return `Some os dois preços que estão na cesta: ${precos.join(' mais ')}.`
    }
    case 'change':
      return `Comece no ${y}, que é o preço. Conte até ${x}.`
    case 'split':
      return lugar.round === 3
        ? `Tire das ${x} moedas as ${guiado ? 8 : 7} que você separou.`
        : `A carteira tinha ${x}. Tire ${y} e depois tire ${z}.`
    case 'order':
      return 'Leia a fila desde o começo, do mais antigo ao mais novo.'
    case 'cash':
      return `Comece no ${x}. Junte ${y}. Depois tire ${z}.`
    case 'ledger':
      return lugar.tier === 'avancado'
        ? 'Veja quem pôs cada moeda. O depósito foi Debinha. Olhe só a outra entrada.'
        : emOrdem(p)
    case 'discount':
      return emOrdem(p)
    case 'unit':
      return 'Escolha uma maçã de cada pacote. Conte as moedas embaixo dela.'
    case 'goal':
      return `Comece no ${x} e some ${z} até chegar a ${y}. Conte quantas vezes você somou.`
    case 'half':
      return 'Reparta de uma em uma: uma para Debinha, uma para Dedé, até acabar.'
    case 'grow': {
      const azul = `some ${guiado ? z : z || x}`
      const dobro = `Comece no ${x} e dobre: ${x} mais ${x}. Depois dobre o que deu${y > 2 ? ', até a última rodada' : ''}.`
      if (lugar.game === 9) return `Comece no ${x} e ${azul} em cada rodada. São ${y} rodadas.`
      if (lugar.game === 10) return dobro
      return 'Olhe onde cada trilha parou. Compare os dois números.'
    }
    case 'parts': {
      const soma = `Some as parcelas: ${vezes(z, y)}.`
      return cena.q.includes('mais') || cena.q.includes('diferença')
        ? `${soma} Depois compare com ${x}.`
        : soma
    }
    case 'price':
      return `Some a cesta de antes: ${x} mais ${y}. Some a de depois: ${z} mais ${l}.`
    case 'power':
      return 'Conte os pães de antes. Conte os pães de depois. Compare os dois números.'
    case 'factory':
      return `Compare os pães: ${x} e ${z}. Depois compare o preço de cada um: ${y} e ${l}.`
    case 'halves':
      return 'Conte as fichas de um grupo de Debinha. Conte as de um grupo de Dedé.'
    case 'notes':
      return 'Some as notas de 2 de duas em duas: 2, 4, 6… Compare com a outra nota.'
    case 'trade':
      return 'Olhe para Dedé. O que ficou na mão dele?'
    case 'freight':
      return `Some a banca A: ${x} mais ${y}. A banca B custa ${z + l}. Compare.`
    case 'kit':
      return y
        ? `Some o livro e o lápis: ${x} mais ${y}. Compare com o kit, que custa ${z}.`
        : `Debinha só precisa do livro. Ele custa ${x} e o kit custa ${z}.`
    case 'budget':
      return `Tire a reserva: ${x} menos ${y}. Compare o que sobra com ${z}.`
    case 'pack': {
      const [pacote, avulsa] = lugar.tier === 'avancado' ? [z, l] : [6, 4]
      const pacotes = Math.ceil(x / 2)
      const partes = [...Array.from({ length: pacotes }, () => pacote), ...(y ? [y] : [])]
      const pedido = (n: readonly number[]) =>
        n.length > 1 ? `some ${n.join(' mais ')}` : `o pedido custa ${n[0]}`
      const outro = Array.from({ length: x }, () => avulsa)
      return `Na ${loja} A, ${pedido(partes)}. Na ${loja} B, ${pedido(outro)}.`
    }
    case 'time': {
      const precisa = vilaPrecisa(cena, lugar)
      return `A caixa A abre no dia ${y} e a B no dia ${z}. O prazo é o dia ${x}.${
        precisa ? ` E é preciso ter ${precisa}.` : ''
      }`
    }
    case 'income':
      return guiado && cena.q.includes('ao todo')
        ? `Some a venda e a distribuição: ${y} mais ${z}.`
        : `Some ${y} mais ${z}. Compare com ${x}, o preço pago.`
    case 'path':
      return `O começo é ${x}. O caminho A termina em ${y} e o B em ${z}.`
    default:
      return lugar.titulos
        ? `Toque em “${lugar.titulos[0]}” e em “${lugar.titulos[1]}” para ouvir de novo.`
        : 'Toque nos dois cartões para ver de novo.'
  }
}

/** Quanto a caixa precisa ter, nas rodadas que pedem data e valor. */
export function vilaPrecisa(cena: VilaCena, { tier, game, round }: VilaLugar): number {
  if (cena.mode !== 'time' || tier === 'basico' || round !== 3) return 0
  return game === 16 ? 6 : 8
}

/** A conta que aparece no lugar do "?" depois do acerto. */
export function vilaConta(cena: VilaCena, mesa: VilaMesa, lugar: VilaLugar): string {
  const [x = 0, y = 0, z = 0, l = 0, m = 0] = cena.p
  const onde = chave(lugar)
  const soma = (inicio: number, partes: readonly number[]) =>
    `${partes.reduce((texto, n) => `${texto} ${n < 0 ? '−' : '+'} ${Math.abs(n)}`, `${inicio}`)} = ${partes.reduce((t, n) => t + n, inicio)}`
  const junta = (partes: readonly number[]) => soma(partes[0] ?? 0, partes.slice(1))
  switch (onde) {
    case 'b1.1':
      return soma(x, [-z])
    case 'b1.2':
      return soma(x, [-y])
    case 'b8.1':
      return '8 ÷ 4 = 2'
    case 'b28.3':
      return '10 ÷ 2 = 5'
    case 'a28.2':
      return '8 ÷ 2 = 4'
    case 'a28.3':
      return '12 − 6 = 6'
    case 'a1.3':
      return '5 + 5 + 5 + 5 = 20'
    case 'b2.1':
      return soma(x, [-z])
    case 'b2.2':
      return soma(y, [z])
    case 'b2.3':
      return soma(x - z, [y + z])
    case 'b6.1':
      return soma(y, [-x])
    case 'b11.3':
    case 'i11.1':
    case 'i11.3':
      return soma(y * z, [-x])
    case 'i6.3':
      return '10 − 8 = 2'
    case 'i7.3':
      return '5 − 4 = 1'
    case 'b26.1':
      return soma(x, [-y])
    case 'b26.2':
      return soma(x, [-(x - y)])
    case 'b26.3':
      return soma(x - y, [y])
    case 'b40.3':
    case 'i40.2':
    case 'i40.3':
      return soma(x * 2 ** y, [-(x + (lugar.tier === 'basico' ? x : z) * y)])
    case 'b44.3':
      return soma(x, [-z])
    case 'b25.1':
      return soma(x, [y])
    case 'b25.2':
      return junta([x, x, x])
    case 'i9.2':
      return junta([z, z, z])
    case 'i9.3':
      return soma(x + z * y, [z])
    case 'i10.2':
      return '4 − 2 = 2'
    case 'i12.1':
      return '5 − 2 = 3'
    case 'a12.2':
      return '5 − 3 = 2'
    case 'i25.1':
      return soma(x, [y, z])
    case 'i26.1':
    case 'i26.3':
      return junta([y, z])
    case 'i41.2':
      return '7 − 5 = 2'
    case 'a41.2':
      return '8 − 6 = 2'
    case 'a4.1':
      return '6 − 5 = 1'
    case 'a4.2':
      return soma(x, [-y])
    case 'a8.2':
      return '10 − 9 = 1'
    case 'a8.3':
      return '12 − 10 = 2'
    case 'a10.1':
      return '12 − 6 = 6'
    case 'a11.2':
      return '4 − 3 = 1'
    case 'a43.2':
      return '14 + 8 = 22'
  }
  switch (cena.mode) {
    case 'bag':
      return junta([z, l, m].filter((_, i) => [mesa.a, mesa.b, mesa.c][i]))
    case 'cash':
      return soma(x, [y, -z])
    case 'half':
      return junta([x / 2, x / 2])
    case 'parts':
      return x === y * z ? `${x} − ${y * z} = 0` : junta(Array.from({ length: y }, () => z))
    case 'split':
      return soma(x, [-mesa.a, -mesa.b])
    case 'freight':
      return cena.opts.some((o) => /^\d+$/.test(o)) ? soma(z + l, [-(x + y)]) : ''
    case 'goal':
      return `${x}${` + ${z}`.repeat((y - x) / z)} = ${y}`
    case 'ledger':
      return lugar.tier === 'intermediario' ? soma(x, [y, z]) : ''
    case 'discount':
      return onde === 'i8.1' || onde === 'i8.3' ? '' : soma(x, cena.p.slice(1))
    case 'income':
      return cena.opts.some((o) => /^\d+$/.test(o)) ? soma(y, [z]) : ''
    case 'grow':
      if (!cena.opts.every((o) => /^\d+$/.test(o))) return ''
      if (lugar.game === 9 || onde === 'a40.2') {
        const entra = lugar.tier === 'basico' ? z || x : z
        return `${x}${` + ${entra}`.repeat(y)} = ${x + entra * y}`
      }
      if (lugar.game === 10) {
        const antes = x * 2 ** (y - 1)
        return soma(antes, [antes])
      }
      return ''
    default:
      return ''
  }
}

/**
 * Rodadas em que a mesa escreveria a resposta pronta. O número pedido vira "?" até a criança
 * responder; as moedas e as fichas continuam desenhadas para contar.
 */
const SEGREDOS: Readonly<Record<VilaTier, string>> = {
  basico:
    '1.1 1.2 1.3 2.1 2.2 4.1 4.2 4.3 6.2 6.3 7.1 7.2 8.1 8.2 8.3 9.1 9.2 9.3 10.1 10.2 10.3 11.1 11.2 16.1 16.2 26.2 39.1 39.2 39.3 40.1 40.2 42.1 42.2 42.3 44.2',
  intermediario:
    '1.1 1.3 4.1 4.2 4.3 6.1 6.2 7.1 8.1 8.2 8.3 10.1 16.1 16.2 16.3 23.1 25.1 26.2 38.1 39.1 39.2 39.3 42.1 42.2 42.3',
  avancado:
    '4.1 4.2 4.3 6.1 6.2 6.3 8.1 9.2 10.2 10.3 11.2 11.3 15.1 15.2 15.3 23.1 29.1 29.2 29.3 39.1 39.2 39.3 40.2 42.1 42.2 42.3',
}
const segredos = Object.fromEntries(
  Object.entries(SEGREDOS).map(([tier, rodadas]) => [tier, new Set(rodadas.split(' '))]),
) as Record<VilaTier, Set<string>>
export const vilaSegredo = ({ tier, game, round }: VilaLugar) =>
  segredos[tier].has(`${game}.${round}`)
