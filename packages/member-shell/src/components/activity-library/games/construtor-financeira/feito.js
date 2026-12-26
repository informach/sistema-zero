// A frase com ✓ que resume a primeira parte da rodada, com os números da mesa da criança. Ela fica no
// alto do balão enquanto a segunda pergunta está na tela (24/12/2026). Só descreve o que foi feito: quem
// diz se está certo é o servidor.
import { M, taxas } from './intermediario'

const conta = (n, um, varios) => n + ' ' + (n === 1 ? um : varios)
export const emLista = (itens) =>
  itens.length < 2 ? itens.join('') : itens.slice(0, -1).join(', ') + ' e ' + itens.at(-1)

function pecas([moedas, dois, cinco]) {
  return emLista(
    [
      moedas && conta(moedas, 'moeda', 'moedas'),
      dois + cinco && conta(dois + cinco, 'nota', 'notas'),
    ].filter(Boolean),
  )
}
const fecha = (frase) => (/[.!?]$/.test(frase) ? frase : frase + '.')
const compra = ([unidades, preco, entrega], pacotes) => pacotes * preco + (unidades ? entrega : 0)

export function feito({ m, n, S, first }) {
  if (m.evidence) return m.evidence
  const v = m.visual || {},
    [x, y] = S
  switch (m.kind) {
    case 'pay':
      if (v.note)
        return first
          ? 'Você montou o troco de ' +
              M(v.p) +
              ' de dois jeitos: com ' +
              pecas(first) +
              ', e com ' +
              pecas(S) +
              '.'
          : 'Você montou o troco de ' + M(v.p) + ' com ' + pecas(S) + '.'
      return first
        ? 'Você pagou ' +
            M(v.p) +
            ' de dois jeitos: com ' +
            pecas(first) +
            ', e com ' +
            pecas(S) +
            '.'
        : 'Você pagou ' + M(v.p) + ' com ' + pecas(S) + '.'
    case 'pix':
      return (
        'Debinha enviou ' +
        M(x) +
        '. Agora ela tem ' +
        M(v.a - x) +
        ' e Dedé tem ' +
        M(v.b + x) +
        '.'
      )
    case 'chart':
      return 'Você marcou o dia ' + (x + 1) + ': ' + M(v.prices[x]) + '.'
    case 'pack': {
      const itens = v.items.filter((_, i) => S[i]),
        total = M(itens.reduce((soma, item) => soma + item[2], 0)),
        nomes = emLista(itens.map((item) => item[1].toLowerCase()))
      return n === 3
        ? 'Você levou ' + nomes + ' por ' + total + '.'
        : 'Você marcou ' + nomes + '. Somam ' + total + '.'
    }
    case 'audit':
      return 'Você marcou: ' + emLista(v.facts.filter((_, i) => S[i]).map((t) => t[1])) + '.'
    case 'ledger': {
      const valores = v.arr.filter((_, i) => S[i]).map((t) => t[0]),
        total = valores.reduce((soma, t) => soma + t, 0)
      return (
        'Você marcou ' +
        (valores.some((t) => t % 1)
          ? conta(valores.length, 'moeda', 'moedas')
          : conta(valores.length, 'recibo', 'recibos')) +
        ': ' +
        valores
          .map((t, i) => (t < 0 ? '− ' : i ? '+ ' : '') + M(Math.abs(t)).replace('R$ ', ''))
          .join(' ') +
        ' = ' +
        (total < 0 ? '−' : '') +
        M(Math.abs(total)) +
        '.'
      )
    }
    case 'shop':
      return (
        'Na loja A dá ' +
        M(compra(v.offers[0], x)) +
        '. Na loja B dá ' +
        M(compra(v.offers[1], y)) +
        '. Você marcou a loja ' +
        (S[2] ? 'B' : 'A') +
        '.'
      )
    case 'weeks':
      return 'Na semana ' + x + ' há ' + M(v.b + x * v.d) + '. A meta é ' + M(v.a) + '.'
    case 'split':
      return (
        'Das ' +
        v.total +
        ' moedas, você usou ' +
        x +
        ', guardou ' +
        y +
        ' e deixou ' +
        conta(v.total - x - y, 'livre', 'livres') +
        '.'
      )
    case 'fraction': {
      const partes = S.filter(Boolean).length,
        valor = partes * v.t
      return n === 8 && v.up
        ? 'Você marcou ' +
            M(valor) +
            ' de aumento. O preço foi de ' +
            M(v.a) +
            ' para ' +
            M(v.a + valor) +
            '.'
        : 'Você marcou ' +
            partes +
            ' de ' +
            v.d +
            ' partes iguais: ' +
            M(valor) +
            ' de ' +
            M(v.a) +
            '.'
    }
    case 'growth': {
      const base = (v.opts || m.opts)[x]
      return (
        'Você usou a base de ' +
        M(base) +
        '. ' +
        v.tax +
        '% dela são ' +
        M((base * v.tax) / 100) +
        '.'
      )
    }
    case 'discount':
      return (
        (v.reverse ? 'O preço caiu de ' : 'O preço subiu de ') +
        M(v.a) +
        ' para ' +
        M(v.b) +
        (v.reverse ? '. O aumento somou ' : '. O desconto tirou ') +
        M(((y ? v.b : v.a) * taxas(v)[1]) / 100) +
        '.'
      )
    case 'bill':
      return (
        (v.c ? M(v.c) + ' de entrada mais ' : '') +
        conta(x, 'parcela', 'parcelas') +
        ' de ' +
        M(v.b) +
        ' dão ' +
        M(v.c + x * v.b) +
        '. À vista são ' +
        M(v.p) +
        '.'
      )
    case 'prices': {
      const soma = (coluna) => v.goods.reduce((total, item) => total + item[coluna], 0)
      return 'A cesta foi de ' + M(soma(2)) + ' para ' + M(soma(3)) + '.'
    }
    case 'plans': {
      const [nome, dia] = v.rows[y] || []
      return 'Você escolheu: ' + nome + '. O dinheiro sai no dia ' + dia + '.'
    }
    case 'rate':
      return 'Você montou ' + x * 10 + '% do CDI. Com o CDI em 10%, são cerca de ' + x + '%.'
    case 'result':
      return y === 0
        ? 'Você anotou um resultado de R$ 0.'
        : 'Você anotou ' + (y > 0 ? 'um ganho de ' : 'uma perda de ') + M(Math.abs(y)) + '.'
    case 'date':
      return v.age
        ? 'Depois de ' +
            conta(x, 'ano', 'anos') +
            (x < 20
              ? ', o Educa+ termina e o RendA+ ainda paga por ' + (20 - x) + ' anos.'
              : ', os dois pagamentos já terminaram.')
        : 'Você parou no dia ' + x + '.'
    case 'race':
      return (
        'Na rodada ' +
        x +
        ', os juros simples dão ' +
        M(100 + 10 * x) +
        ' e os compostos dão ' +
        M(Math.round(10000 * 1.1 ** x) / 100) +
        '.'
      )
    case 'power':
      return 'Cabem ' + conta(x, 'livro', 'livros') + ' de ' + M(v.b) + ' em ' + M(v.a) + '.'
    case 'time': {
      const marcados = S.length > 1 ? [0, 1].filter((i) => S[i]) : [x]
      return marcados
        .map((i) => 'O plano ' + 'AB'[i] + ' libera no dia ' + v.start[i] + '.')
        .join(' ')
    }
    case 'trade':
      return 'Você vendeu a pipa por ' + M(v.sale) + ' e comprou a bola por ' + M(v.p) + '.'
    case 'minimum':
      return 'O menor saldo foi ' + M(v.balances[x]) + '.'
    case 'link':
      return 'Você ligou os bilhetes às fichas ' + emLista(S.map((i) => m.rows[i][1])) + '.'
    case 'review': {
      // As próprias frases marcadas: a segunda pergunta usa o que elas dizem.
      const frases = v.items.filter((_, i) => S[i]).join(' ')
      return frases.length <= 100 ? frases : 'Você marcou as frases que o caso prova.'
    }
    case 'compare': {
      const valores = v.values(S)
      return v.rows
        .map(([nome], i) => {
          const texto = v.show(valores[i], i),
            quadro = nome.replace(/\.$/, '')
          return fecha(
            texto.endsWith(' ' + quadro.toLowerCase()) ? 'São ' + texto : quadro + ': ' + texto,
          )
        })
        .join(' ')
    }
    default:
      return m.calc ? m.calc(S) : ''
  }
}
