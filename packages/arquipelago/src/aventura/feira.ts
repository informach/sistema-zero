import type { Painel } from './oficinas/painel'
import type { Animacao, Ferramentas } from './palcos/pecas'

type Feira = Painel<8>['d']

import { animar, cultivos, ordens } from './autoria'

const bancas = ['bancaA', 'bancaB', 'bancaC'] as const
const nomes = ['Horta', 'Sucos', 'Flores']
const itens = ['Cesta', 'Suco', 'Flores']
const fregueses = ['Coelho', 'Capi', 'Ovelha']
const cores = [0x36ba8a, 0xffab20, 0xff6994]
export const ordemFeira = (d: Feira) => ordens[(d.fila ? [5, 1, 2] : [0, 3, 4])[d.turno]!]!
export function pedido(d: Feira, n: number) {
  const ordem = ordemFeira(d)
  return ordem.slice(0, Math.min(3, n + 1))
}
export function feira({ e, d, n, linha, botao, testar, mudar, livro, projeto }: Painel<8>) {
  const rota = pedido(d, n)
  const nomesDaFila = rota.map((i) => fregueses[i] + ' · ' + itens[i]).join(' → ')
  const montar = (k: string, v: number) => {
    mudar(k, v)
    d.pedidos = 0
  }
  linha(
    ...cultivos.map(
      (v, i) =>
        livro.colheitas[i] &&
        botao(
          'cesta' + i,
          v,
          () => {
            montar('cesta', i)
            d.festa = 1
          },
          d.festa === 1 && d.cesta === i,
          'apple',
        ),
    ),
    botao('amostra', 'Cesta da Capi', () => montar('festa', 2), d.festa === 2, 'gift'),
    !e.visitante && botao('estufa', 'Estufa', () => projeto(6), false, 'sprout'),
  )
  linha(
    ...bancas.map((k, i) =>
      botao(
        k,
        i + 1 + ' · ' + nomes[d[k]],
        () => {
          montar(k, (d[k] + 1) % 3)
          e.selecionado = i
        },
        e.selecionado === i,
        'house',
      ),
    ),
  )
  linha(
    botao(
      'turno',
      ['Manhã', 'Tarde', 'Fim de tarde'][d.turno]!,
      () => montar('turno', (d.turno + 1) % 3),
      false,
      'sun',
    ),
    botao(
      'fila',
      d.fila ? 'Fila ←' : 'Fila →',
      () => montar('fila', 1 - d.fila),
      !!d.fila,
      'footprints',
    ),
    testar('Abrir a feira', () => {
      if (!d.festa || (d.festa === 1 && !livro.colheitas[d.cesta])) {
        e.recado = 'Traga uma cesta da estufa ou use a da Capi.'
        return
      }
      let ok = 0
      for (let j = 0; j < rota.length; j++) {
        const i = d.fila ? 2 - j : j
        if (d[bancas[i]!] !== rota[j]) {
          d.pedidos = ok
          animar(
            e,
            fregueses[rota[j]!] +
              ' procura ' +
              itens[rota[j]!]!.toLowerCase() +
              ' na banca ' +
              (i + 1) +
              '. Mude a banca ou o lado da fila.',
          )
          return
        }
        ok |= 1 << rota[j]!
      }
      d.pedidos = ok
      if (n >= 4 && !d.ensaio) {
        d.ensaio = 1
        animar(e, 'Primeiro turno pronto. Troque o turno e atenda a próxima fila.')
        d.guia = d.turno
        return
      }
      if (n >= 4 && d.turno === d.guia) {
        animar(e, 'Escolha outro horário para receber novos pedidos.')
        return
      }
      animar(
        e,
        'A feira abriu! Cada visitante encontrou seu pedido. Sua colheita continua no piquenique.',
        true,
      )
    }),
  )
  return ['Monte a feira do quintal.', nomesDaFila]
}

export function montarFeira({ obj, bloco }: Ferramentas) {
  const lojas = bancas.map((_, i) => {
    const x = (i - 1) * 5
    const teto = cores.map((c) => bloco(x, 2.7, 1, 4.35, 0.24, 2.4, c))
    for (const s of [-1, 1]) bloco(x + s * 1.95, 1.4, 0.12, 0.16, 2.8, 0.16, 0x834426)
    bloco(x, 0.5, 1, 4, 1, 1.34, 0x935d32)
    bloco(x, 1.04, 1, 4.23, 0.13, 1.57, 0xfde3b6)
    const artigos = ['cesto', 'suco', 'flowers'].map((k) => obj(k, x, 1.11, 1, 1.03))
    const colheita = ['carrots', 'tomato', 'couve'].map((k) => obj(k, x + 1.05, 1.13, 1, 0.73))
    return { teto, artigos, colheita }
  })
  const fila = ['bunny', 'capi', 'sheep'].map((k) => obj(k, 0, 0.02, 5, 1.48))
  return (d: Feira, t: number, a?: Animacao) => {
    const turno = ordemFeira(d)
    lojas.forEach(({ teto, artigos, colheita }, i) => {
      const tipo = d[bancas[i]!]
      for (let j = 0; j < 3; j++) {
        artigos[j]!.visible = teto[j]!.visible = tipo === j
        colheita[j]!.visible = tipo === 0 && d.cesta === j && !!d.festa
      }
    })
    fila.forEach((o, i) => {
      const j = turno.indexOf(i)
      const servido = !!(d.pedidos & (1 << i))
      const f = a && !a.rodar ? 0 : a?.reduzir ? 1 : Math.min(1, Math.max(0, (t - j * 0.62) / 2.6))
      o.position.x = (d.fila ? -1 : 1) * ((j - 1) * 5 * f + (1 - f) * (j - 3) * 2.3)
      o.position.z = 6.2 - (servido ? 3.68 : 1.6) * f
      o.position.y = servido && f === 1 ? 0.15 * Math.abs(Math.sin(t * 3 + i)) : 0
      o.rotation.y = Math.PI + (d.fila ? -1 : 1) * (1 - f) * 1.3
    })
  }
}
