import type { PainelDaMissao, PainelDe, SimConfig, TipoDePainel } from './contrato'

/**
 * O laboratório da missão. As que nasceram antes de `panel` guardam o mesmo assunto em `model`,
 * `data` e `labels`: aqui elas viram o formato novo, e a tela só conhece este.
 */
export function painelDe(c: SimConfig): PainelDaMissao | null {
  if (c.panel) return c.panel
  const [a = 0, b = 0, e = 0, f = 0, g = 0] = c.data
  if (c.model === 'geometria') return { tipo: 'canteiro', modo: 'medir', colunas: 10, linhas: 10 }
  if (c.model === 'temperatura')
    return {
      tipo: 'clima',
      modo: 'faixas',
      dias: c.labels.map((nome, i) => ({
        nome,
        min: c.data[i * 2] ?? 0,
        max: c.data[i * 2 + 1] ?? 0,
      })),
    }
  if (c.model === 'votos')
    return {
      tipo: 'votos',
      modo: 'barras',
      opcoes: c.labels.map((nome) => ({ nome })),
      ja: [],
      fila: c.data.map((opcao) => ({ opcao })),
    }
  if (c.model === 'loja')
    return {
      tipo: 'carrinhos',
      nome: 'Carrinho',
      quantidade: { nome: 'Caixas', max: 5 },
      lojas: [
        {
          linhas: [
            { nome: 'Cada caixa', valor: a, vezes: true },
            { nome: 'Frete', valor: b },
            ...(g ? [{ nome: 'Cupom', valor: -g }] : []),
          ],
        },
        {
          linhas: [
            { nome: 'Cada caixa', valor: e, vezes: true },
            { nome: 'Frete', valor: f },
          ],
        },
      ],
    }
  if (c.model === 'orcamento')
    return {
      tipo: 'periodos',
      nome: 'Semanas',
      max: 8,
      inicio: a,
      conta: { tipo: 'soma', valor: b },
      rotulo: 'Saldo',
    }
  if (c.model === 'juros')
    return {
      tipo: 'periodos',
      nome: 'Períodos',
      max: 8,
      inicio: a,
      conta: { tipo: 'juro', porcento: b, composto: true, comparar: true },
      rotulo: 'Valor',
    }
  if (c.model === 'bolsa')
    return {
      tipo: 'momentos',
      itens: [
        { nome: 'Compra', valor: -a },
        { nome: 'Dividendo', valor: b },
        { nome: 'Venda', valor: e },
      ],
    }
  if (c.model === 'banco')
    return { tipo: 'pix', saldo: a, contatos: [{ nome: 'Feira da reserva' }] }
  if (c.model === 'jornal')
    return {
      tipo: 'jornal',
      edicoes: c.labels.slice(0, 3).map((manchete, i, todas) => ({
        nome: todas.length === 2 ? (i ? 'Hoje' : 'Ontem') : `Edição ${i + 1}`,
        manchete,
      })),
    }
  if (c.model === 'tabela')
    return {
      tipo: 'tabela',
      titulo: 'Dados',
      colunas: ['Ficha', 'Quantidade'],
      linhas: c.labels.map((nome, i) => ({ nome, valores: [c.data[i] ?? 0] })),
      preencher: 'escrever',
      coluna: 1,
      comandos: ['grafico', 'ordem', 'filtro', 'soma', 'media'],
    }
  return null
}

/** O painel, só quando é deste tipo. */
export function painelDoTipo<T extends TipoDePainel>(c: SimConfig, tipo: T): PainelDe<T> | null {
  const p = painelDe(c)
  return p?.tipo === tipo ? (p as PainelDe<T>) : null
}

const centavos = (n: number) => Math.round(n * 100) / 100

/** Quanto vale cada linha de um carrinho, já com a quantidade e a porcentagem. */
export function linhasDoCarrinho(p: PainelDe<'carrinhos'>, loja: number, quantidade: number) {
  const linhas = p.lojas[loja]?.linhas ?? []
  const primeira = (linhas[0]?.valor ?? 0) * (linhas[0]?.vezes ? quantidade : 1)
  return linhas.map((l) => ({
    ...l,
    dinheiro: centavos(
      l.porcento === undefined
        ? (l.valor ?? 0) * (l.vezes ? quantidade : 1)
        : (primeira * l.porcento) / 100,
    ),
  }))
}
export const totalDoCarrinho = (p: PainelDe<'carrinhos'>, loja: number, quantidade: number) =>
  centavos(
    linhasDoCarrinho(p, loja, quantidade).reduce((t, l) => t + (l.solta ? 0 : l.dinheiro), 0),
  )

/** O valor depois de `n` períodos. */
export function valorNoPeriodo(p: PainelDe<'periodos'>, n: number, composto?: boolean) {
  if (p.conta.tipo === 'soma') return centavos(p.inicio + p.conta.valor * n)
  const taxa = p.conta.porcento / 100
  return centavos(
    (composto ?? p.conta.composto) ? p.inicio * (1 + taxa) ** n : p.inicio * (1 + taxa * n),
  )
}

/** Quantos votos cada opção já tem: os que vieram prontos e os `registrados` da fila. */
export function contagemDosVotos(p: PainelDe<'votos'>, registrados: number) {
  return p.opcoes.map(
    (_, i) =>
      (p.ja[i] ?? 0) + p.fila.slice(0, registrados).filter((voto) => voto.opcao === i).length,
  )
}
