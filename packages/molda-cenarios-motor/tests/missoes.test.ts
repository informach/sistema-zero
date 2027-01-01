import { expect, test } from 'bun:test'
import {
  type Atividade,
  criarMissoes,
  definirAtividade,
  definirMissao,
  padraoAtividade,
  pontoAtivo,
} from '@sistemazero/molda-cenarios-core/v2'
import { BoxGeometry, Matrix4, Vector3 } from 'three'
import { AtividadesDoTeste } from '../src/teste/atividades'
import { MundoDoTeste } from '../src/teste/colisoes'
import { MovimentoDoTeste } from '../src/teste/movimento'

function p(id: string, tipo: Atividade['tipo'], x: number, z: number, ordem = 1) {
  return definirAtividade(
    {
      id,
      nome: id,
      grupo: null,
      bloqueado: false,
      oculto: false,
      posicao: { x, y: 0, z },
      giro: 0,
      noChao: true,
      objeto: null,
    },
    { ...padraoAtividade, tipo, ordem },
  )
}
const marcos = [
  definirMissao(p('um', 'sequencia', 0, 0), {
    nome: 'Jardim',
    obrigatoria: false,
    premio: 'Sol',
    variantes: [],
    etapas: ['dois', 'placa', 'luz'].map((id) => ({ alvos: [id], texto: id, todos: false })),
  }),
  p('dois', 'sequencia', 4, 0, 2),
  p('bloco', 'bloco', 8, 0),
  p('placa', 'placa', 8, -1),
  p('porta', 'portao', 8, -3),
  p('luz', 'usar', 8, -5),
]
function abrir(progresso?: string) {
  const leitor = criarMissoes('praca', marcos, { progresso })
  const a = new AtividadesDoTeste(
    marcos.map((m) => pontoAtivo(m)!),
    0.289,
    leitor,
  )
  const mundo = new MundoDoTeste([
    { geometria: new BoxGeometry(40, 0.2, 40), matriz: new Matrix4().makeTranslation(0, -0.1, 0) },
    ...a.fontes,
  ])
  a.restaurar(mundo)
  const personagem = new MovimentoDoTeste(mundo, new Vector3(0, 0, 1), 1.7)
  return {
    estado: () => a.estado(),
    usar(x: number, z = 1) {
      personagem.transferir(new Vector3(x, 0, z))
      a.usar(personagem, mundo)
    },
    porta: () => mundo.rastrear(new Vector3(8, 1, -2), new Vector3(8, 1, -4)),
    sair() {
      mundo.descartar()
      a.descartar()
    },
  }
}
test('sequência, placa, restauração física do portão e final da missão', () => {
  const jogo = abrir()
  jogo.usar(8)
  jogo.usar(4)
  expect(jogo.estado().aviso).toContain('incorreta')
  jogo.usar(0)
  jogo.usar(4)
  expect(jogo.estado().missoes?.[0]?.passo).toBe(1)
  expect(jogo.porta()).toBeTruthy()
  jogo.usar(8)
  const salvo = jogo.estado().progresso
  jogo.sair()
  const volta = abrir(salvo)
  expect(volta.porta()).toBeNull()
  expect(volta.estado().missoes?.[0]?.texto).toBe('luz')
  volta.usar(8, -4)
  expect(volta.estado().missoes?.[0]?.conquistada).toBe(true)
  volta.sair()
})
