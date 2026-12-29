import {
  compras,
  conferirPedido,
  frutas,
  type Plano,
  pedidos,
  resolveuOficina,
  simular,
  valido,
} from '@sistemazero/core/activity-games/oficina'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'

export const titulos: Record<AgeBand, string> = {
  faisca: 'A feirinha do Zappy',
  explorador: 'Minha quitanda',
  construtor: 'Barraca de limonada',
  inventor: 'Laboratório de ideias',
  arquiteto: 'Fábrica de cadernos',
  visionario: 'Copo Circular',
  realizador: 'Proposta de serviço',
}
export const ajudas: Record<AgeBand, string> = {
  faisca:
    'Observe as frutas que o Zappy pediu. Toque nas frutas para encher a cesta. Para tirar uma fruta, toque nela dentro da cesta. Depois escolha Entregar.',
  explorador:
    'Cada fruta tem um preço em moedas. Se o pedido diz “até”, podem sobrar moedas. Se pede o valor exato, use todas. Para tirar uma fruta, toque nela dentro da cesta.',
  construtor:
    'Escolha quantos copos preparar e o preço de cada um. Cada copo preparado tem um custo, mesmo quando sobra. O suco precisa ser fresco a cada dia. Consulte a dica do Zappy para estimar as vendas.',
  inventor:
    'Descubra o que as pessoas precisam. Escolha duas partes da solução e teste a combinação. Use a opinião de quem testou para melhorar seu protótipo.',
  arquiteto:
    'Planeje uma encomenda por vez. Confira o custo do material, a capacidade da equipe e o prazo. Para aceitar a encomenda, garanta a entrega de todo o pedido com lucro.',
  visionario:
    'Cada aluguel evita um descartável. O transporte custa R$ 40 por evento e a higienização vale para todo o lote. Compare a procura e os custos antes de investir em divulgação.',
  realizador:
    'Negocie três serviços. A entrada precisa cobrir os gastos iniciais que o caixa não cobre. Some todos os custos para definir uma proposta que respeite o orçamento do cliente e a sua meta de lucro.',
}
export interface Partida {
  dia: number
  etapa: 'plano' | 'resultado' | 'fim'
  cesta: string[]
  plano: Plano
  anteriores: Plano[]
  escolhas: [number, number]
  tentativas: number
}
export function inicial(faixa: AgeBand): Partida {
  return {
    dia: 0,
    etapa: 'plano',
    cesta: [],
    anteriores: [],
    escolhas: [-1, -1],
    tentativas: 0,
    plano:
      faixa === 'visionario'
        ? { quantidade: 60, preco: 5, divulgar: false }
        : { quantidade: 8, preco: 3, divulgar: false },
  }
}

export function historico(v: boolean, planos: Plano[]) {
  let caixa = v ? 400 : 20
  return planos.map(planoComDia)
  function planoComDia(plano: Plano, dia: number) {
    const r = simular(v, dia, plano, caixa)
    caixa = r.fim
    return r
  }
}

// Nunca ler saldos ou placares persistidos. Os custos são recalculados a partir das escolhas.
export function retomar(faixa: AgeBand, salvo: string | null): Partida {
  const nova = inicial(faixa)
  if (!salvo) return nova
  try {
    const p: Partida = JSON.parse(salvo)
    const v = faixa === 'visionario'
    if (
      !p ||
      ![0, 1, 2].includes(p.dia) ||
      !['plano', 'resultado', 'fim'].includes(p.etapa) ||
      (p.etapa === 'fim' && p.dia !== 2) ||
      !Array.isArray(p.cesta) ||
      p.cesta.length > 3 ||
      !p.cesta.every((t) => frutas.includes(t)) ||
      !Array.isArray(p.escolhas) ||
      p.escolhas.length !== 2 ||
      !p.escolhas.every((n) => [-1, 0, 1, 2].includes(n)) ||
      !Number.isSafeInteger(p.tentativas) ||
      p.tentativas < 0 ||
      !valido(p.plano, v) ||
      !Array.isArray(p.anteriores) ||
      p.anteriores.length > 2 ||
      !p.anteriores.every((x) => valido(x, v))
    )
      return nova
    if (faixa === 'construtor' || v) {
      if (p.anteriores.length !== p.dia) return nova
      const lista = historico(v, p.anteriores.concat(p.plano))
      if (
        lista.some(
          (r, i) =>
            r.custo > (lista[i - 1]?.fim ?? (v ? 400 : 20)) && (i < p.dia || p.etapa !== 'plano'),
        )
      )
        return nova
    }
    if (faixa === 'faisca' || faixa === 'explorador') {
      const n = faixa === 'faisca' ? pedidos[p.dia]!.length : compras[p.dia]!.quantidade
      if (
        p.cesta.length > n ||
        (p.etapa !== 'plano' &&
          (p.cesta.length !== n || conferirPedido(faixa === 'explorador', p.dia, p.cesta)))
      )
        return nova
    }
    if (!v && p.plano.divulgar) return nova
    if (faixa === 'inventor' || faixa === 'arquiteto' || faixa === 'realizador') {
      if (p.etapa !== 'plano' && !resolveuOficina(faixa, p.dia, p.escolhas.join(','))) return nova
    }
    return p
  } catch {
    return nova
  }
}
