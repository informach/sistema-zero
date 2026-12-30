import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { desenho, emblemas, novaOficina } from '../src/aventura/autoria'
import { ato, posicao, prepararAtos, producao, trocarAto } from '../src/aventura/estreia'
import { locais, niveis } from '../src/aventura/expedicoes'
import { cuidadosDoBosque } from '../src/aventura/habitats'
import { oficina } from '../src/aventura/oficinas'

const mapa = AventuraDasIlhasSchema.shape.mapa

for (const faixa of Object.keys(niveis)) {
  test(
    faixa + ' • as três edições de cada criação podem ser encenadas sem alterar o original',
    () => {
      for (const id of locais.keys()) {
        const d = desenho(id, faixa)
        const pecas = emblemas(id, d)
        const pg = {
          id,
          primeira: pecas,
          anterior: pecas,
          atual: pecas,
          desenhos: { primeira: d, anterior: d, atual: d },
        }
        const praca = ['primeira', 'anterior', 'atual'].map((k) => ato(pg, k, faixa))
        expect(mapa.safeParse({ paginas: [pg], praca }).success).toBe(true)
        expect(mapa.safeParse({ paginas: [pg], praca: [...praca, praca[0]] }).success).toBe(false)
        const cena = prepararAtos(praca, faixa)[0]
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const { x, z } = posicao(cena, t)
          expect(Number.isFinite(x + z)).toBe(true)
        }
        expect(praca[2].plano).not.toBe(d)
        expect(praca[2].pecas).not.toBe(pecas)
      }
    },
  )
  test(
    faixa +
      ' • as três curvas da Faísca podem completar o caminho de sombra e sobreviver à reabertura',
    () => {
      for (let curva = 0; curva < 3; curva++) {
        const e = novaOficina(1, faixa)
        const agir = (k) => oficina(e, { rioGuardado: { curva } }).acoes.get(k)()
        expect(oficina(e, { rioGuardado: { curva } }).acoes.has('dobra0')).toBe(false)
        e.concluido = true
        agir('dobra' + ((curva + 1) % 3))
        expect(e.d.tracoIris).toBe(0)
        agir('dobra' + curva)
        expect(desenho(1, faixa, null, e.d).tracoIris).toBe(curva + 1)
      }
    },
  )
  test(
    faixa + ' • as três condições de cada habitat podem ser comparadas sem perder o abrigo',
    () => {
      for (const [j, [, , , alvo]] of cuidadosDoBosque.entries()) {
        const id = j + 12
        const e = novaOficina(id, faixa)
        e.concluido = true
        const agir = (k) => oficina(e, {}).acoes.get(k)()
        for (const h of [0, 1, 2]) agir('rotina' + h)
        agir('ambiente')
        for (const i of [(alvo + 1) % 3, alvo, (alvo + 2) % 3]) {
          agir('manejo' + i)
          agir('experimentar')
          if (i === (alvo + 1) % 3) expect(e.d.protecao).toBe(0)
        }
        agir('observar')
        const d = desenho(id, faixa, null, e.d)
        expect([d.visitasCampo, d.testesCampo, d.protecao, d.manejo]).toEqual([7, 7, 1, alvo])
        expect(
          mapa.safeParse({ paginas: [{ id, atual: emblemas(id, d), desenhos: { atual: d } }] })
            .success,
        ).toBe(true)
      }
    },
  )
}
test('Reordenar e rever a estreia. Uma falha ao guardar mantém o último cartaz', () => {
  const pagina = (id) => ({ id, atual: [0, 1, 2] })
  let sucesso = true
  const praca = producao({
    faixa: 'faisca',
    mapa: () => ({}),
    pagina,
    liberado: () => true,
    modal() {},
    guardar: () => sucesso,
  })
  praca.acao('inserirAto', 0)
  praca.acao('inserirAto', 42)
  praca.acao('subirAto', 1)
  praca.acao('fixarLumis')
  sucesso = false
  praca.acao('tirarAto', 0)
  praca.acao('fixarLumis')
  expect(praca.cartaz.map((c) => c.id)).toEqual([14, 0])
  const p = { indice: 0, lista: praca.cartaz, passo: 2, tempo: 3 }
  trocarAto(p, -1)
  expect([p.indice, p.passo, p.tempo]).toEqual([1, 0, 0])
  trocarAto(p, 1)
  expect(p.indice).toBe(0)
})
