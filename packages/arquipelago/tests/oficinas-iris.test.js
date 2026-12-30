import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { Scene } from 'three'
import {
  desenho,
  emblemas,
  falhaPista,
  novaOficina,
  percurso,
  sequencia,
} from '../src/aventura/autoria'
import { niveis } from '../src/aventura/expedicoes'
import { expositor } from '../src/aventura/expositor'
import { cultivar } from '../src/aventura/jornada'
import { oficina } from '../src/aventura/oficinas'

function criar(id, faixa, paginas = []) {
  const e = novaOficina(id, faixa)
  const livro = { canteiros: [null, null, null], colheitas: [0, 0, 0] }
  const ctx = {
    livro,
    paginas,
    cultivar: (passos) => passos.map(([j, nome]) => cultivar(livro, j, nome)).join(' '),
    correr: (modo) => {
      e.modo = modo
    },
  }
  function agir(s) {
    for (const k of s.split(' ').filter(Boolean)) {
      const tela = oficina(e, ctx)
      const acao = tela.acoes.get(k)
      if (!acao)
        throw Error([id, faixa, k, JSON.stringify(e.d), Array.from(tela.acoes.keys())].join(' '))
      acao()
    }
  }
  return { e, agir, livro }
}

for (const [faixa, n] of Object.entries(niveis)) {
  test('Criações com objetivos próprios, rascunhos e versões em ' + faixa, () => {
    const paginas = []
    for (const id of [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
    ]) {
      const { e, agir, livro } = criar(id, faixa, paginas)
      switch (id) {
        case 0:
          if (n === 3) agir('testar placas testar')
          else {
            agir('reflexo0')
            if (n > 0) agir('margem1 margem0')
            if (n >= 5) agir('contraste')
            agir('testar')
            if (n >= 4) {
              expect(e.concluido).toBe(false)
              agir('margem2 luz1 testar')
            }
          }
          break
        case 1:
          agir('folhas1')
          if (n >= 1) agir('folhas0 folhas2 pegadas pegadas luar')
          if (n >= 2) agir('ordem0')
          agir('testar')
          if (n >= 4) agir('folhas0 testar')
          break
        case 2:
          agir('altura alto0 alto2 testar testar')
          break
        case 3:
          agir('cauda2 testar')
          if (n >= 4) agir('soltar testar')
          break
        case 4:
        case 21:
          agir('pad2 dir nivel passo andar')
          expect(e.modo).toBe('andar')
          agir('tempo')
          expect(e.modo).toBe('tempo')
          break
        case 5:
        case 13:
          agir('cipo tabuas0 tabuas1 tabuas2 testar')
          e.chegou = true
          agir('ninho')
          break
        case 6:
          agir('plantar1 calha fluxo0 solo1 plantar0 calha fluxo1 testar colher')
          expect(livro.colheitas).toEqual([1, 0, 0])
          expect(livro.canteiros[0].etapa).toBe(2)
          break
        case 8:
          agir('amostra bancaA bancaA bancaB testar')
          if (n >= 4) agir('turno bancaA bancaB bancaC testar')
          break
        case 7:
          agir('amostra placaA placaA placaB testar')
          if (n >= 4) agir('placaA placaA placaB testar')
          break
        case 9:
        case 22:
          agir('angulo1 testar livro molde0 testar alinhar girar testar')
          break
        case 10:
          agir(
            'plateia1 intervalo2 finale2 ordem ato0 ceu1 ato1 ritmo2 ato2 fim1 luz testar ver1 testar ver2 testar',
          )
          expect(sequencia(e.d)).toEqual([8, 5, 6])
          break
        case 11:
          agir('pendurar0 pendurar1 pendurar2 testar')
          break
        case 12:
          agir('pena visor2 testar')
          break
        case 14:
          agir('telhado0 telhado1 chuva testar')
          break
        case 15:
          agir('posto2 esperar esperar esperar testar')
          break
        case 16:
          agir('petala petala petala testar')
          break
        case 17:
          agir('entrada1 saida2 testar')
          break
        case 18:
          agir('molhado0 molhado1 sapo testar')
          break
        case 19:
          agir('banco girar testar')
          break
        case 20:
          agir('telhado0 telhado2 chuva testar')
          break
      }
      if (id >= 12 && id <= 17) {
        agir('rotina0 rotina1 rotina2 abrigo2')
        expect(e.d.visitasCampo).toBe(7)
        expect(e.d.abrigo).toBe(2)
      }
      if (![4, 21].includes(id)) expect([id, e.concluido]).toEqual([id, true])
      const p = emblemas(id, e.d)
      expect(desenho(id, faixa, p, e.d)).toEqual(e.d)
      paginas.push({
        id,
        atual: p,
        desenhos: { atual: e.d, rascunho: e.d, anterior: e.d, primeira: e.d },
      })
    }
    expect(AventuraDasIlhasSchema.shape.mapa.parse({ paginas })).toEqual({ paginas })
  })
}
test('Sem colheita indevida, sem passagem por vão, sem abrir caminho por uma ação errada', () => {
  const { agir, livro, e } = criar(6, 'construtor')
  agir('plantar0 fluxo0 testar')
  expect(livro.canteiros[0].etapa).toBe(1)
  expect(e.concluido).toBe(false)
  const desafio = criar(0, 'inventor')
  desafio.agir('testar')
  expect(desafio.e.parada).toBe(2)
  for (const id of [4, 21]) {
    const a = criar(id, 'realizador')
    a.agir('pad1 esq esq esq esq pad2 dir dir dir dir pular')
    expect(a.e.modo).toBeUndefined()
    expect(falhaPista(id, a.e.d)).toBe(2)
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++)
        for (let v = 0; v < 3; v++) {
          const d = { ...desenho(id, 'inventor'), ['p' + j]: i, vento: v }
          if (falhaPista(id, d) >= 0) continue
          const s = percurso(id, d)
          for (let k = 1; k < 7; k++)
            expect(Math.hypot(s[k].x - s[k - 1].x, s[k].z - s[k - 1].z)).toBeLessThan(5.5)
        }
  }
})

test('o rascunho da pista mantém as rotas válidas e uma edição exige novo teste', () => {
  for (const [faixa, nivel] of Object.entries(niveis)) {
    for (const id of [4, 21]) {
      for (const ensaio of [0, 1, 2, 3]) {
        const salvo = { ...desenho(id, faixa), ensaio }
        const pecas = emblemas(id, salvo)
        const e = novaOficina(id, faixa, pecas, salvo, true)
        expect(e.concluido).toBe(nivel < 4 ? ensaio !== 0 : ensaio === 3)
        expect(novaOficina(id, faixa, pecas, salvo).concluido).toBe(false)
        oficina(e, {}).acoes.get('dir')()
        expect(e.concluido).toBe(false)
        expect(e.d.ensaio).toBe(0)
      }
    }
  }
})

test('a dupla não abre a estufa nem troca de projeto pela exposição', () => {
  for (const id of [7, 8, 11]) {
    const { e, livro } = criar(id, 'faisca')
    e.visitante = true
    const { acoes } = oficina(e, { livro, paginas: [] })
    for (const botao of ['estufa', 'criar', 'comparar']) expect(acoes.has(botao)).toBe(false)
  }
})

test('uma resposta atrasada do Pinta não reaparece em outra festa nem no turno da dupla', async () => {
  const vida = new AbortController()
  const pendentes = []
  let atualizacoes = 0
  const vitrine = expositor(
    new Scene(),
    () => 0,
    {
      signal: vida.signal,
      listarCriacoesQueCabem: () => new Promise((resolve) => pendentes.push(resolve)),
    },
    () => atualizacoes++,
  )
  function menu(visitante = false) {
    const botoes = new Map()
    vitrine.botoes(
      { mais: true, visitante, d: {} },
      () => {},
      (id, texto, executar) => {
        botoes.set(id, { texto, executar })
      },
    )
    return botoes
  }
  const obra = (nome) => ({ ferramenta: 'pinta', nome, id: nome, miniatura: null })
  try {
    menu().get('galeria').executar()
    vitrine.retirar()
    expect(menu(true).size).toBe(0)
    menu().get('galeria').executar()
    pendentes[1]([obra('Atual')])
    await Promise.resolve()
    pendentes[0]([obra('Antiga')])
    await Promise.resolve()
    expect(atualizacoes).toBe(1)
    expect(menu().get('obra0').texto).toContain('Atual')
    vitrine.retirar()
    expect(menu().has('obra0')).toBe(false)
  } finally {
    vida.abort()
  }
})
