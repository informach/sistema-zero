import { expect, test } from 'bun:test'
import { navegavel } from '../src/aventura/aguas'
import { locais } from '../src/aventura/expedicoes'
import { type Faixa, propostas } from '../src/aventura/faixas'
import { abrirLivro, convidar, convites, ponteAberta } from '../src/aventura/jornada'
import { catalogo, nomeLocal, selecionar } from '../src/aventura/missoes/catalogo'
import { piers, testeDeAtracacao } from '../src/aventura/missoes/correspondencia/locais'
import { atende, explicacao } from '../src/aventura/missoes/paineis'
import { estradas } from '../src/aventura/missoes/rota'
import { atlas } from '../src/aventura/patio/atlas'
import { trilha } from '../src/aventura/patio/terreno'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { abrirSinais, lugares } from '../src/aventura/sinais'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const lote = { ...LOTE_DA_CASA_GRANDE, ocupadas: [] }
function criar(faixa: Faixa = 'faisca') {
  const g = restaurarProgresso({ faixa }, lote)
  const livro = abrirLivro(g)
  g.livro = livro
  const sinais = abrirSinais(livro)
  const patio = { descoberto: false, concluidos: 0, insigniaRecolhida: false }
  const dados = { g, livro, sinais, patio, faixa, oficinas: locais }
  const buscar = (id: string) => catalogo(dados).find((x) => x.id === id)!
  const foco = (id?: string) => selecionar(catalogo(dados), id)
  return { g, livro, sinais, patio, dados, buscar, foco }
}
for (const faixa of Object.keys(propostas) as Faixa[]) {
  test(faixa + ' • os encontros da Capi exigem confirmação e a repetição mantém a ponte', () => {
    const { g, livro, foco, dados } = criar(faixa)
    for (const [fase, ponto] of [1, 1, 1, 1, 8, 10].entries()) {
      g.phase = fase
      g.pos = [10, -13, 0]
      g.found = [0, 1]
      const antes = structuredClone(g)
      expect(foco().ponto).toBe(ponto)
      expect(foco().id).toBe('capi')
      if (fase === 3) expect(explicacao(foco(), dados, 2)).toBe(propostas[faixa].objetivo)
      expect(ponteAberta(g)).toBe(fase === 5)
      expect(g).toEqual(antes)
    }
    g.phase = 6
    expect(foco('capi').id).toBe('festa')
    livro.ponte = true
    g.phase = 0
    expect(ponteAberta(g)).toBeTrue()
    expect(foco('festa').ponto).toBe(3)
    expect(foco().id).toBe('capi')
  })
  test(faixa + ' • o piquenique reconhece os créditos em qualquer ordem e exige a mesa', () => {
    const { g, livro, foco, dados } = criar(faixa)
    g.phase = 6
    expect(foco().ponto).toBe(3)
    livro.colheitas[0] = 1
    expect(foco().icone).toBe('camera')
    livro.colheitas[0] = 0
    g.pets = [2]
    expect(foco().ponto).toBe(3)
    livro.colheitas[2] = 1
    for (const animal of convites[faixa].ordem) {
      expect(foco().acao).toBe('convites')
      expect(explicacao(foco(), dados, 2)).toBe(convites[faixa].pista)
      expect(convidar(livro, faixa, animal)).toBeTrue()
    }
    expect(foco().ponto).toBe(10)
    expect(foco().estado).toBe(2)
    livro.piquenique = true
    expect(foco().id).toBe('sinal0')
  })
}
test('quatro sinais não dão as quatro lembranças, a bandeira nem a carta', () => {
  const { g, livro, buscar, sinais } = criar()
  for (const [i, l] of lugares.entries()) {
    const sinal = buscar('sinal' + i)
    expect(sinal.ponto).toBe(13 + (i % 2))
    expect(nomeLocal(sinal)).toBe(l.nome)
    expect(buscar('lembranca' + i).bloqueio).toBeTruthy()
    sinais.acesos.push(i)
    const lembranca = buscar('lembranca' + i)
    expect(lembranca.ponto).toBe(l.visita)
    expect(lembranca.estado).toBe(0)
    expect(!!lembranca.bloqueio).toBe(i >= 2)
  }
  expect(buscar('bandeira').bloqueio).toBeTruthy()
  g.phase = 6
  expect(buscar('bandeira').estado).toBe(2)
  sinais.lembrancas = [0, 1, 2, 3]
  sinais.bandeira = { simbolo: 0, cor: 0 }
  expect(buscar('carta').bloqueio).toBeTruthy()
  for (const [j, ponto] of [12, 6, 11, 12, 1, 3].entries()) {
    expect(buscar('pagina' + j).ponto).toBe(ponto)
    livro.paginas.push(j)
    expect(buscar('pagina' + j).estado).toBe(3)
  }
  expect(buscar('carta').estado).toBe(3)
})
test('Pátio distingue visita, salas, prêmio e guarda a ponte independente', () => {
  const { g, patio, foco, buscar } = criar()
  expect(buscar('patio').ponto).toBe(16)
  expect(buscar('patio').estado).toBe(0)
  patio.descoberto = true
  patio.concluidos = 3
  expect(foco('patio').titulo).toBe('Sala 4 de 9')
  patio.concluidos = 9
  expect(buscar('patio').estado).toBe(2)
  patio.insigniaRecolhida = true
  expect(buscar('patio').estado).toBe(3)
  expect(ponteAberta(g)).toBeFalse()
})
test('acervo deriva da estreia e um segundo rascunho conserva a conquista', () => {
  const { g, dados, buscar } = criar()
  const itens = catalogo(dados)
  expect(new Set(itens.map((x) => x.id)).size).toBe(itens.length)
  expect(itens.filter((x) => x.grupo === 'Expedições').length).toBe(12)
  expect(itens.filter((x) => x.grupo === 'Álbum de campo').length).toBe(6)
  expect(itens.filter((x) => x.grupo === 'Segredos').length).toBe(5)
  for (const [i, l] of locais.entries()) {
    const item = buscar('oficina' + i)
    expect(item.alvo).toEqual({ x: l.x, z: l.z })
    expect(item.acao).toBe('abrirProjeto:' + i)
    expect(atende(item, 1)).toBe(l.ilha === 0)
    expect(atende(item, 0)).toBeTrue()
  }
  g.mapa = { paginas: [{ id: 0, rascunho: { faixa: 'faisca', desvio: false, pecas: [1, 1, 1] } }] }
  expect(atende(buscar('oficina0'), 2)).toBeTrue()
  g.mapa.paginas[0]!.atual = [1, 1, 1]
  expect(atende(buscar('oficina0'), 3)).toBeTrue()
  expect(buscar('oficina0').texto).toContain('rascunho')
})
test('mudança de faixa preserva conquistas e troca só a parte incompatível da fila', () => {
  const { g, livro, dados } = criar()
  g.phase = 6
  livro.paginas = [2]
  livro.colheitas[0] = 1
  g.pets = [1]
  convidar(livro, 'faisca', 2)
  expect(selecionar(catalogo(dados)).estado).toBe(2)
  const novo = restaurarProgresso({ estado: g, faixa: 'inventor' }, lote)
  const novoLivro = novo.livro!
  const lista = catalogo({
    g: novo,
    livro: novoLivro,
    sinais: abrirSinais(novoLivro),
    faixa: 'inventor',
  })
  expect(selecionar(lista).texto).toBe('0 de 3 na fila.')
  expect(lista.find((x) => x.id === 'pagina2')?.estado).toBe(3)
  expect(livro.convidados?.ordem).toEqual([2])
})
test('estradas cruzam o mar pela ponte e chegam ao Pátio pelo ramal', () => {
  const mapa = estradas(trilha)
  const ir = mapa({ x: 72, z: -563 })
  expect(ir({ x: 0, z: -310 }).x).toBe(0)
  expect(ir({ x: 0, z: -310 }).z).toBeLessThan(-310)
  expect(mapa({ x: -87, z: -136 })({ x: -92, z: -76 }).z).toBeLessThan(-80)
})

test('a pista mostra apenas a próxima ação e acompanha o desvio e a revisão', () => {
  const { g, dados, foco } = criar('realizador')
  g.phase = 3
  const dica = () => explicacao(foco(), dados, 3)
  expect(dica()).toContain('Sem cor')
  g.mode = 'mute'
  g.dirs = [0, 0]
  expect(dica()).toContain('primeira placa para a esquerda')
  g.dirs = [-1, 0]
  expect(dica()).toContain('segunda placa para a direita')
  g.dirs = [-1, 1]
  expect(dica()).toContain('Teste')
  g.weather = true
  g.signal = false
  expect(dica()).toContain('um X')
  g.signal = true
  expect(dica()).toContain('primeira placa para a direita')
  g.dirs = [1, 1]
  expect(dica()).toContain('segunda placa para a esquerda')
  g.etapa = 1
  expect(dica()).toContain('Seta e texto')
  dados.faixa = 'explorador'
  g.dirs = [0, 0]
  expect(dica()).toContain('esquerda')
  g.dirs = [-1, 0]
  expect(dica()).toContain('direita')
})
test('álbum de fotos segue o animal fotografado e a travessia, sem crédito por visita', () => {
  const { g, buscar } = criar()
  for (const [i, ponto] of [4, 5, 3, 11, 2, 10].entries()) {
    const id = 'foto' + i
    g.phase = 0
    expect(buscar(id).bloqueio).toBeTruthy()
    g.phase = 6
    expect(buscar(id).bloqueio).toBeUndefined()
    expect(buscar(id).ponto).toBe(ponto)
    expect(buscar(id).estado).toBe(0)
    g.pets.push(i)
    expect(buscar(id).estado).toBe(3)
  }
})

test('Pátio oferece ajuda conforme a faixa e mantém as placas nas salas 4 e 8', () => {
  const { buscar, dados, patio } = criar()
  const curta = buscar('patio').dica
  dados.faixa = 'realizador'
  expect(buscar('patio').dica).not.toBe(curta)
  patio.concluidos = 3
  expect(buscar('patio').dica).toContain('atrás do sol')
  patio.concluidos = 7
  expect(buscar('patio').dica).toMatch(/azul.*losango.*roxo.*triângulo.*sol/)
})

test('a aproximação do barco demonstrativo fica fora da área pilotável e da saída da canoa', () => {
  // Fundo arbitrariamente profundo. Verificar o limite da navegação, sem
  // depender de uma onda ou de um banco de areia para separar as rotas.
  for (const [j, p] of testeDeAtracacao.entries()) {
    const q = testeDeAtracacao[j + 1] ?? p
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      expect(navegavel(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, 0, () => -3)).toBeFalse()
    }
  }
  for (const p of piers) expect(navegavel(p.x, p.z - 4.1, 0, () => -3)).toBeFalse()
})

test('referência do Molda • áreas e destinos dos objetivos nas sete faixas', () => {
  const faixas = Object.keys(propostas) as Faixa[]
  expect(faixas).toHaveLength(7)
  expect(atlas.locais.flat()).toHaveLength(33)
  const mapa = Object.fromEntries(
    faixas.map((faixa) => {
      const { dados } = criar(faixa)
      const lista = catalogo(dados)
      expect(new Set(lista.map((o) => o.id)).size).toBe(53)
      return [faixa, lista.map((o) => [o.id, o.ilha, o.ponto, o.acao ?? null])]
    }),
  )
  expect({ areas: atlas.locais, mapa }).toMatchSnapshot()
})
