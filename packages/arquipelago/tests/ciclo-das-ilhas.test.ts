import { expect, test } from 'bun:test'
import { noWorker } from '../src/aventura/recursos/acervo'
import { abrirEscopo } from '../src/aventura/recursos/escopo'
import { etapasDeMontagem } from '../src/aventura/recursos/etapas'
import {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
} from '../src/aventura/sessao/estado-do-jogador'
import { modeloDoPainel } from '../src/aventura/sessao/modelo-painel'
import { prepararMontagem } from '../src/aventura/sessao/montar'

const etapas = ['cena', 'faisca', 'bosque', 'parque', 'projetos', 'finalizacao']
function ensaio(interromper = -1) {
  const perfil = new AbortController()
  const { signal, registrar, encerrar } = abrirEscopo(perfil.signal)
  const ativos: string[] = [],
    liberados: string[] = []
  let tempo = 0,
    indice = 0,
    espera: Promise<void> | undefined
  function montar(nome: string) {
    ativos.push(nome)
    registrar(() => liberados.push(nome))
  }
  const { iniciar } = prepararMontagem(
    {
      signal,
      setup() {
        montar('cena')
        return () => espera
      },
      terreno: (i) => montar(i ? 'bosque' : 'faisca'),
      parque: () => montar('parque'),
      projetos: () => montar('projetos'),
      finalizar: () => montar('finalizacao'),
    },
    (s) =>
      etapasDeMontagem(
        s,
        () => (tempo += 9),
        async () => {
          if (indice++ === interromper) perfil.abort(new Error('perfil encerrado'))
        },
      ),
  )
  return {
    ativos,
    liberados,
    encerrar,
    registrar,
    bloquear(p?: Promise<void>) {
      espera = p
    },
    iniciar: () => iniciar({ tempos: [], total: 0 }, () => () => {}),
  }
}
for (const [i, nome] of etapas.slice(0, 5).entries())
  test(
    'interromper após ' + nome + ' libera uma vez, em ordem inversa, e permite reentrar',
    async () => {
      const anterior = ensaio(i)
      await expect(anterior.iniciar()).rejects.toThrow('perfil encerrado')
      anterior.encerrar()
      expect(anterior.ativos).toEqual(etapas.slice(0, i + 1))
      expect(anterior.liberados).toEqual([...anterior.ativos].reverse())
      anterior.registrar(() => anterior.liberados.push('tardio'))
      expect(anterior.liberados.at(-1)).toBe('tardio')
      const nova = ensaio()
      await nova.iniciar()
      expect(nova.ativos).toEqual(etapas)
      nova.encerrar()
      nova.encerrar()
      expect(nova.liberados).toEqual([...etapas].reverse())
    },
  )
test('contexto perdido antes da primeira ilha segura a montagem até a restauração', async () => {
  const s = ensaio()
  const bloqueio = Promise.withResolvers<void>()
  s.bloquear(bloqueio.promise)
  const fim = s.iniciar()
  await Bun.sleep(0)
  expect(s.ativos).toEqual(['cena'])
  s.bloquear()
  bloqueio.resolve()
  await fim
  expect(s.ativos).toEqual(etapas)
  s.encerrar()
})
test('uma resposta tardia do Worker cancelado não instala modelos na sessão seguinte', async () => {
  const c = new AbortController()
  let montados = 0
  const worker: Parameters<typeof noWorker>[0] = {
    onerror: null,
    onmessage: null,
    onmessageerror: null,
    postMessage() {},
  }
  const leitura = noWorker(worker, {}, c.signal, () => {
    montados++
  })
  const mensagem = worker.onmessage
  c.abort(new Error('sair'))
  await expect(leitura).rejects.toThrow('sair')
  expect([worker.onmessage, worker.onmessageerror, worker.onerror]).toEqual([null, null, null])
  if (mensagem) Reflect.apply(mensagem, worker, [{ data: {} }])
  expect(montados).toBe(0)
})
test('o painel lê a posição confirmada e a pista sem mundo ou canvas', () => {
  const indicadores = new IndicadoresLocais(),
    descobertas = new Descobertas()
  indicadores.nearLabel = 'Ponte do Bosque'
  descobertas.plataforma = 2
  const dados = modeloDoPainel({
    indicadores,
    descobertas,
    atividade: new AtividadeAtual(),
    mov: { molhado: false, nadando: false, salto: null },
    rotina: {
      cuidados: { fome: 40, energia: 60, diversao: 90 },
      ritmo: { esforco: 0, pausa: 0 },
      uso: null,
    },
  })
  descobertas.plataforma = 3
  expect([dados.nearLabel, dados.plataforma]).toEqual(['Ponte do Bosque', 2])
})

for (const parte of ['terreno', 'parque', 'lotes']) {
  test('cancelamento dentro da montagem fecha o iterador de ' + parte, async () => {
    const ac = new AbortController()
    let tempo = 0,
      fechou = false
    function* construir() {
      try {
        tempo += 12
        yield 'parcial'
        throw Error('usou recurso após cancelamento')
      } finally {
        fechou = true
      }
    }
    const { iniciar } = prepararMontagem(
      {
        signal: ac.signal,
        setup: () => () => undefined,
        terreno: () => (parte === 'terreno' ? construir() : undefined),
        parque: () => (parte === 'parque' ? construir() : undefined),
        lotes: () => (parte === 'lotes' ? construir() : undefined),
        projetos() {},
        finalizar() {
          throw Error('abriu a partida incompleta')
        },
      },
      (s) =>
        etapasDeMontagem(
          s,
          () => tempo,
          async () => ac.abort(new Error('troca de perfil')),
        ),
    )
    await expect(iniciar({ tempos: [], total: 0 }, () => () => {})).rejects.toThrow(
      'troca de perfil',
    )
    expect(fechou).toBeTrue()
  })
}
