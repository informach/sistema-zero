import { expect, test } from 'bun:test'
import { type PontoAtivo, padraoAtividade } from '@sistemazero/molda-cenarios-core/v2'
import { BoxGeometry, Matrix4, Vector3 } from 'three'
import { AtividadesDoTeste } from '../src/teste/atividades'
import { MundoDoTeste } from '../src/teste/colisoes'
import { MovimentoDoTeste } from '../src/teste/movimento'

function ponto(tipo: PontoAtivo['tipo'], x = 0, z = 0, ordem = 1): PontoAtivo {
  const id = `${tipo + x},${z}`
  return { ...padraoAtividade, tipo, x, z, y: 0, id, nome: id, ordem }
}
const caixa = (x: number, y: number, z: number, w: number, h: number, d: number) => ({
  geometria: new BoxGeometry(w, h, d),
  matriz: new Matrix4().makeTranslation(x, y, z),
})
function preparar(pontos: PontoAtivo[], extras: ReturnType<typeof caixa>[] = []) {
  const a = new AtividadesDoTeste(pontos, 0.289)
  const mundo = new MundoDoTeste([caixa(0, -0.1, 0, 40, 0.2, 40), ...extras, ...a.fontes])
  const m = new MovimentoDoTeste(mundo, new Vector3(0, 0, 1), 1.7)
  const usar = () => a.usar(m, mundo)
  const ir = (x: number, z: number) => {
    m.transferir(new Vector3(x, 0, z))
    a.atualizar(m, mundo)
  }
  const reiniciar = () => {
    a.reiniciar(mundo)
    m.retomar()
    m.pausado = false
    m.avancar(1 / 30, { x: 0, z: 0, vertical: 0, saltar: false, correr: false })
  }
  return { a, mundo, m, usar, ir, reiniciar }
}
test('passagem de ida e volta atualiza área e encerra medição', () => {
  const { a, m, usar } = preparar([ponto('portal'), ponto('portal', 7), ponto('area', 7)])
  m.percurso.iniciar(m.posicao)
  usar()
  expect(m.posicao.x).toBe(7)
  expect(a.estado().area).toBe('area7,0')
  expect(m.percurso.ler().estado).toBe('concluido')
  usar()
  expect(m.posicao.x).toBe(0)
  expect(a.estado().area).toBe('')
})
test('saída sem piso ou com teto baixo não transporta', () => {
  for (const x of [7, 55]) {
    const { m, a, usar } = preparar(
      [ponto('portal'), ponto('portal', x)],
      [caixa(7, 1, 0, 2, 0.1, 2)],
    )
    usar()
    expect(m.posicao.x).toBe(0)
    expect(a.estado().aviso).toContain('bloqueada')
  }
})
test('corrigir raio da lanterna e testar alcance sem atravessar paredes', () => {
  const luz = { ...ponto('usar'), raio: 0.8, alcance: 1 }
  expect(() => preparar([luz])).toThrow('fora de alcance')
  luz.raio = 0.4
  const { a, usar, m } = preparar([luz])
  m.pausado = true
  usar()
  expect(a.estado().aviso).toBe('')
  m.pausado = false
  m.definirModo('voo')
  usar()
  expect(a.estado().aviso).toBe('')
  m.definirModo('terceira')
  usar()
  expect(a.estado().pontos[0]?.feito).toBe(true)
  const parede = preparar([luz], [caixa(0, 1, 0.55, 4, 2, 0.05)])
  parede.usar()
  expect(parede.a.estado().pontos[0]?.feito).toBe(false)
})
test('passo errado desfaz sequência e permite concluir e repetir', () => {
  const { a, ir, usar, reiniciar } = preparar([
    ponto('sequencia'),
    ponto('sequencia', 4, 0, 2),
    ponto('sequencia', 8, 0, 3),
  ])
  usar()
  ir(8, 1)
  usar()
  expect(a.estado().aviso).toContain('incorreta')
  expect(a.estado().pontos.every((p) => !p.feito)).toBe(true)
  for (const x of [0, 4, 8]) {
    ir(x, 1)
    usar()
  }
  expect(a.estado().aviso).toContain('concluída')
  reiniciar()
  expect(a.estado().pontos.every((p) => !p.feito)).toBe(true)
})
const puzzle = [ponto('bloco'), ponto('placa', 0, -1), ponto('portao', 0, -3)]
test('só o bloco abre a passagem e o reinício restaura os colisores', () => {
  const { a, ir, usar, mundo, reiniciar } = preparar(puzzle)
  const barreira = () => mundo.rastrear(new Vector3(0, 1, -2), new Vector3(0, 1, -4))
  ir(0, -1)
  expect(a.estado().pontos[1]?.feito).toBe(false)
  expect(barreira()).toBeTruthy()
  ir(0, 1)
  usar()
  expect(a.estado().aviso).toContain('concluído')
  expect(barreira()).toBeFalsy()
  expect(a.estado().pontos[0]?.z).toBe(-1)
  reiniciar()
  expect(barreira()).toBeTruthy()
  expect(a.estado().pontos[0]?.z).toBe(0)
  usar()
  expect(barreira()).toBeFalsy()
})
test('bloco não atravessa obstáculo estreito', () => {
  const { a, usar } = preparar(puzzle, [caixa(0, 0.25, -0.55, 0.2, 0.5, 0.03)])
  usar()
  expect(a.estado().aviso).toContain('ocupado')
})
test('percurso frontal com lanterna corrigida, distância e reinício', () => {
  const { a, m, mundo, usar, reiniciar } = preparar([
    { ...ponto('usar', 0, -3), raio: 0.7, alcance: 1.75 },
  ])
  for (let vez = 0; vez < 2; vez++) {
    m.percurso.iniciar(m.posicao)
    for (let i = 0; i < 180; i++)
      m.avancar(1 / 60, { x: 0, z: -1, vertical: 0, saltar: false, correr: false })
    m.percurso.finalizar(m.posicao)
    expect(m.posicao.z + 3).toBeCloseTo(0.99, 2)
    expect(m.percurso.ler().caminhada).toBeCloseTo(3.01, 1)
    a.atualizar(m, mundo)
    usar()
    expect(a.estado().pontos[0]?.feito).toBe(true)
    reiniciar()
  }
})
test('o próprio objeto associado não esconde o interativo', () => {
  const alvo = { ...caixa(0, 0.5, 0, 0.3, 1, 0.3), objeto: 'lampada' }
  const { usar, a } = preparar([{ ...ponto('usar'), objeto: 'lampada' }], [alvo])
  usar()
  expect(a.estado().pontos[0]?.feito).toBe(true)
})
test('passos fixos registram a chegada mesmo com quadros lentos', () => {
  const { m, a } = preparar([{ ...ponto('chegar', 0, 0.55), alcance: 0.25 }])
  m.velocidade.z = -3.4
  m.avancar(0.25, { x: 0, z: -1, correr: true, saltar: false, vertical: 0 }, a.aoPasso)
  expect(m.posicao.z).toBeLessThan(0.3)
  expect(a.estado().pontos[0]?.feito).toBe(true)
})
