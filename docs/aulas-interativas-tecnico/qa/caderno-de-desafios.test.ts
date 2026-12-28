import { describe, expect, test } from 'bun:test'
import { jogosDa, NIVEIS } from '../matematica-olimpica/producao/caderno-de-desafios/dados'
import { JOGOS_DO_ANO } from '../matematica-olimpica/producao/caderno-de-desafios/jogos-do-ano'

const NUMERO = String.raw`(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?`
const LADO = `${NUMERO}(?:\\s*[+−×÷/]\\s*${NUMERO})*`
const CONTA = new RegExp(`${LADO}(?:\\s*=\\s*${LADO})+`, 'g')
const valor = (lado: string) =>
  lado.split(/\s*([+−])\s*/).reduce<[number, string]>(
    ([soma, sinal], parte) => {
      if (parte === '+' || parte === '−') return [soma, parte]
      const pedacos = parte.split(/\s*([×÷/])\s*/)
      const numero = (s = '') => Number(s.replaceAll('.', '').replace(',', '.'))
      let v = numero(pedacos[0])
      for (let i = 1; i < pedacos.length; i += 2)
        v = pedacos[i] === '×' ? v * numero(pedacos[i + 1]) : v / numero(pedacos[i + 1])
      return [sinal === '−' ? soma - v : soma + v, '+']
    },
    [0, '+'],
  )[0]

const casos = NIVEIS.flatMap((nivel) =>
  Object.entries(JOGOS_DO_ANO[nivel]).flatMap(([n, rodadas]) =>
    rodadas.flatMap((r, i) => [
      { ref: `${nivel} ${n}.${i + 1}`, caso: r.caso },
      { ref: `${nivel} ${n}.${i + 1} (outro)`, caso: r.outro },
    ]),
  ),
)

describe('Caderno de desafios do Construtor: os jogos 26 a 39 no papel', () => {
  test('são 14 jogos por nível, com três rodadas e outro caso em cada uma', () => {
    expect(casos).toHaveLength(3 * 14 * 3 * 2)
    for (const nivel of NIVEIS)
      expect(jogosDa('construtor').filter((j) => j.nivel === nivel)).toHaveLength(39)
  })

  test('toda conta escrita está certa', () => {
    const contas = casos.flatMap(({ ref, caso }) =>
      caso
        .slice(1, 3)
        .flatMap((texto) => [...String(texto).matchAll(CONTA)].map(([c]) => ({ ref, c }))),
    )
    expect(contas.length).toBeGreaterThan(250)
    const erradas = contas.filter(({ c }) => {
      const lados = c.split(/\s*=\s*/).map(valor)
      return lados.some((v) => Math.abs(v - (lados[0] ?? 0)) > 1e-9)
    })
    expect(erradas).toEqual([])
  })

  test('a letra da resposta existe, e nada pede a tela', () => {
    for (const { ref, caso } of casos) {
      const [pergunta, resposta, , opcoes] = caso
      if (opcoes)
        expect({ ref, ok: 'ABCD'.slice(0, opcoes.length).includes(resposta) }).toEqual({
          ref,
          ok: true,
        })
      expect({ ref, tela: /arraste|toque|na tela|clique/i.test(pergunta) }).toEqual({
        ref,
        tela: false,
      })
    }
  })
})
