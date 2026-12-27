/**
 * MP-49: a sala do pacote local monta os MESMOS quadros que a sala online da plataforma.
 *
 * Um roteiro sorteado (com semente fixa) de entradas, saídas, quedas (a soltura do movimento),
 * controles, ações repetidas, pausa e recomeço roda na `RoomAuthority` do serviço de salas (com o
 * kernel no próprio processo) e, pelo `testes/paridade_sala.py`, na `Sala` do pacote local com o
 * kernel pelo wasmtime. Para cada passo
 * se comparam: o quadro que o kernel recebeu, o hash público do tick, o que cada vaga recebeu e o
 * que a vista do `sz` responde (navegador: `prepareConfirmedAuthoringView`; pacote: `Vista`).
 *
 * Uso: bun scripts/paridade.ts <python> <exportação> [ticks]
 */

import { deepStrictEqual } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { prepareConfirmedAuthoringView } from '@sistemazero/multiplayer-client/authoring'
import {
  AuthorityError,
  RoomAuthority,
  type TickReport,
} from '../../multiplayer/src/application/rooms/room-authority'
import { RoomKernelError } from '../../multiplayer/src/domain/ports/room-kernel.port'
import { inProcessKernels } from '../../multiplayer/tests/helpers/in-process-kernel'

type Passo = Record<string, unknown> & { op: string }

const [python, pasta, ticksArg] = process.argv.slice(2)
if (!python || !pasta) throw new Error('Uso: bun scripts/paridade.ts <python> <exportação> [ticks]')
const ticks = Number(ticksArg ?? 400)
const jogo = JSON.parse(
  readFileSync(join(resolve(pasta), 'sistemazero_multiplayer/partida.json'), 'utf8'),
) as { regras: { texto: string; sha256: string }; kernel: { sha256: string } }
const regras = JSON.parse(jogo.regras.texto) as {
  actions: { id: string; trigger: string; arguments: { valueType: { kind: string } }[] }[]
  globals: { id: string; scope: string }[]
  objectives: { id: string }[]
  teams: { id: string }[]
}
const simulacao = '7b0c8f8e-2f61-4a5e-9a51-0d1c6f2a9b31'
const semente = { private: [11, 22, 33, 44, 55, 66, 77, 88], public: [5, 6, 7, 8] }

// ------------------------------------------------------------------ roteiro sorteado
let estado = 0x5eed
function sorteio() {
  estado = (estado * 1103515245 + 12345) >>> 0
  return estado / 2 ** 32
}
const acoes = regras.actions.filter(
  (acao) =>
    acao.trigger === 'input' &&
    acao.arguments.every((a) => a.valueType.kind === 'number' || a.valueType.kind === 'boolean'),
)
const passos: Passo[] = []
const seqs = new Map<number, number>()
const operacoes: string[] = []
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(sorteio() * 16).toString(16),
  )
for (let vaga = 1; vaga <= 4; vaga++) passos.push({ op: 'ocupar', vaga, ocupante: `a${vaga}` })
passos.push({ op: 'comecar' })
for (let t = 1; t <= ticks; t++) {
  // A queda sem `mp.leave` (o lugar fica): soltar o movimento rodando, pausado e já solto.
  if (t === Math.floor(ticks * 0.2)) passos.push({ op: 'soltar', vaga: 2 })
  if (t === Math.floor(ticks * 0.3))
    passos.push({ op: 'soltar', vaga: 1 }, { op: 'soltar', vaga: 1 })
  if (t === Math.floor(ticks * 0.35)) passos.push({ op: 'sair', vaga: 3 })
  if (t === Math.floor(ticks * 0.52)) passos.push({ op: 'soltar', vaga: 4 })
  if (t === Math.floor(ticks * 0.4)) passos.push({ op: 'ocupar', vaga: 3, ocupante: 'b3' })
  if (t === Math.floor(ticks * 0.5)) passos.push({ op: 'pausar' })
  if (t === Math.floor(ticks * 0.55)) passos.push({ op: 'continuar' })
  if (t === Math.floor(ticks * 0.75)) passos.push({ op: 'recomecar' }, { op: 'comecar' })
  for (let vaga = 1; vaga <= 4; vaga++) {
    const acao = acoes[Math.floor(sorteio() * acoes.length)]
    if (!acao) continue
    const valores = acao.arguments.map((a) =>
      a.valueType.kind === 'boolean'
        ? sorteio() < 0.5
          ? 0
          : 1
        : Math.round((sorteio() * 2 - 1) * 100) / 100,
    )
    const r = sorteio()
    if (r < 0.25) {
      const seq = (seqs.get(vaga) ?? 0) + (sorteio() < 0.1 ? 0 : 1)
      seqs.set(vaga, seq)
      const tickRel = sorteio() < 0.05 ? -70 : sorteio() < 0.1 ? 1 : 0
      passos.push({ op: 'controle', vaga, seq, tickRel, action: acao.id, values: valores })
    } else if (r < 0.32) {
      const repetida = operacoes.length > 0 && sorteio() < 0.3
      const operationId = repetida ? operacoes[Math.floor(sorteio() * operacoes.length)]! : uuid()
      if (!repetida) operacoes.push(operationId)
      passos.push({ op: 'acao', vaga, operationId, action: acao.id, values: valores })
    }
  }
  passos.push({ op: 'passo' })
}

// ------------------------------------------------------------------ a sala online
const kernels = await inProcessKernels()
const autoridade = new RoomAuthority({
  rules: regras,
  rulesHash: jogo.regras.sha256,
  kernelHash: jogo.kernel.sha256,
  simulationId: simulacao,
  minimumPlayers: 2,
  processGeneration: 1,
  kernels,
  seed: () => structuredClone(semente) as never,
})
type Vista = ReturnType<typeof prepareConfirmedAuthoringView>
const vistas = new Map<number, Vista>()
const eventos = new Map<number, [string, string | null][]>([
  [1, []],
  [2, []],
])
function consultas(vista: Vista) {
  const api = vista.api
  return {
    my_player: api.myPlayer(),
    player_count: api.playerCount(),
    players: api.players(),
    current_player: api.currentPlayer(),
    is_my_turn: api.isMyTurn(),
    round_result: api.roundResult(),
    shared: Object.fromEntries(
      regras.globals.filter((c) => c.scope === 'public').map((c) => [c.id, api.sharedValue(c.id)]),
    ),
    teams: Object.fromEntries(regras.teams.map((e) => [e.id, api.teamScore(e.id)])),
  }
}
function registrar(relatorio: TickReport, quadro: unknown, publicHash: string) {
  const entregas = []
  for (const entrega of [...relatorio.deliveries].sort((a, b) => a.slot - b.slot)) {
    entregas.push({
      vaga: entrega.slot,
      epoca: entrega.seatEpoch,
      urgente: entrega.urgent,
      visao: entrega.snapshot,
    })
    if (entrega.slot !== 1 && entrega.slot !== 2) continue
    const atual = vistas.get(entrega.slot)
    if (!atual) {
      const vista = prepareConfirmedAuthoringView({
        rules: regras,
        context: {
          nonce: '0'.repeat(32),
          simulationId: simulacao,
          processGeneration: 1,
          playerSlot: entrega.slot,
          seatEpoch: entrega.seatEpoch,
          rulesHash: jogo.regras.sha256,
          kernelHash: jogo.kernel.sha256,
        },
        initial: entrega.snapshot,
        onError: (erro) => {
          throw erro
        },
      })
      const lista = eventos.get(entrega.slot)!
      for (const tipo of ['started', 'player-joined', 'player-left'] as const)
        vista.api.subscribe(tipo, (e) => lista.push([e.kind, null]))
      for (const campo of regras.globals.filter((c) => c.scope === 'public'))
        vista.api.subscribe(
          'shared-value',
          (e) => lista.push([e.kind, 'subjectId' in e ? e.subjectId : null]),
          campo.id,
        )
      for (const objetivo of regras.objectives)
        vista.api.subscribe(
          'objective',
          (e) => lista.push([e.kind, 'subjectId' in e ? e.subjectId : null]),
          objetivo.id,
        )
      vista.start()
      vistas.set(entrega.slot, vista)
    } else atual.accept(entrega.snapshot)
  }
  return {
    quadro,
    publicHash,
    entregas,
    vistas: Object.fromEntries(
      [...vistas].sort(([a], [b]) => a - b).map(([v, x]) => [String(v), consultas(x)]),
    ),
    eventos: { '1': [...eventos.get(1)!], '2': [...eventos.get(2)!] },
  }
}
const plataforma: unknown[] = []
for (const passo of passos) {
  try {
    switch (passo.op) {
      case 'ocupar':
        autoridade.occupy(passo.vaga as 1, passo.ocupante as string)
        plataforma.push({ op: passo.op })
        break
      case 'sair':
        autoridade.leave(passo.vaga as 1)
        plataforma.push({ op: passo.op })
        break
      case 'soltar':
        // A queda sem consentimento: a sala online solta o movimento no `onLeave`.
        autoridade.releaseMovement(passo.vaga as 1)
        plataforma.push({ op: passo.op })
        break
      case 'comecar': {
        const relatorio = await autoridade.start()
        // A abertura não tem quadro no relatório: o da sala local é o tick vazio de abertura.
        const aberto = autoridade.state!
        plataforma.push({
          op: passo.op,
          ...registrar(
            relatorio,
            {
              version: 1,
              tick: aberto.tick,
              hostSlot: autoridade.players[0],
              inputs: [],
              commands: [],
              events: [],
            },
            '',
          ),
        })
        break
      }
      case 'passo': {
        let quadro: unknown = null
        const relatorio = await autoridade.step((frame) => {
          quadro = frame
        })
        autoridade.markDurable(autoridade.seq)
        plataforma.push(
          relatorio
            ? { op: passo.op, ...registrar(relatorio, quadro, relatorio.journal!.publicHash) }
            : { op: passo.op, parado: true },
        )
        break
      }
      case 'controle': {
        const epoca = autoridade.seatEpoch(passo.vaga as 1)
        if (epoca === null) {
          plataforma.push({ op: passo.op, recusa: 'SEM_VAGA' })
          break
        }
        autoridade.receiveInput(passo.vaga as 1, epoca, {
          seq: passo.seq as number,
          tick: autoridade.tick + (passo.tickRel as number),
          action: passo.action as string,
          values: passo.values as number[],
        })
        plataforma.push({ op: passo.op })
        break
      }
      case 'acao': {
        const epoca = autoridade.seatEpoch(passo.vaga as 1)
        if (epoca === null) {
          plataforma.push({ op: passo.op, recusa: 'SEM_VAGA' })
          break
        }
        const atual = autoridade.state!
        const recibo = autoridade.receiveCommand(passo.vaga as 1, epoca, {
          operationId: passo.operationId as string,
          expectedRevision: atual.revision,
          action: passo.action as string,
          entityId: null,
          values: passo.values as number[],
          viewTick: atual.tick,
        })
        plataforma.push({ op: passo.op, recibo })
        break
      }
      case 'pausar':
        autoridade.pause()
        plataforma.push({ op: passo.op })
        break
      case 'continuar':
        autoridade.resume()
        plataforma.push({ op: passo.op })
        break
      case 'recomecar':
        await autoridade.restart()
        for (const vista of vistas.values()) vista.dispose()
        vistas.clear()
        eventos.set(1, [])
        eventos.set(2, [])
        plataforma.push({ op: passo.op })
        break
    }
  } catch (erro) {
    if (erro instanceof AuthorityError) plataforma.push({ op: passo.op, recusa: erro.code })
    else if (erro instanceof RoomKernelError) {
      plataforma.push({ op: passo.op, falha: erro.code })
      break
    } else throw erro
  }
}
await autoridade.dispose()

// ------------------------------------------------------------------ o pacote local
const temporario = mkdtempSync(join(tmpdir(), 'sz-mp49-paridade-'))
try {
  const roteiro = join(temporario, 'roteiro.json')
  const saida = join(temporario, 'saida.json')
  writeFileSync(
    roteiro,
    JSON.stringify({
      regrasTexto: jogo.regras.texto,
      regrasHash: jogo.regras.sha256,
      kernelHash: jogo.kernel.sha256,
      simulacao,
      semente,
      passos,
    }),
  )
  const rodada = spawnSync(
    python,
    [
      '-I',
      '-B',
      '-X',
      'utf8',
      resolve(import.meta.dir, '../testes/paridade_sala.py'),
      roteiro,
      saida,
    ],
    { env: { ...process.env, SZ_MP_ENSAIO: resolve(pasta) }, stdio: 'inherit', timeout: 600_000 },
  )
  if (rodada.status !== 0) throw new Error('O lado Python da paridade falhou.')
  const local = JSON.parse(readFileSync(saida, 'utf8')) as Record<string, unknown>[]
  const online = JSON.parse(JSON.stringify(plataforma)) as Record<string, unknown>[]
  if (local.length !== online.length)
    throw new Error(`Tamanhos diferentes: pacote ${local.length}, plataforma ${online.length}.`)
  let quadros = 0
  for (let i = 0; i < online.length; i++) {
    const a = online[i]!
    const b = local[i]!
    // A abertura da rodada: a plataforma não expõe o hash do tick de abertura no relatório.
    if (a.op === 'comecar') b.publicHash = ''
    try {
      deepStrictEqual(b, a)
    } catch (erro) {
      console.error(`Divergência no passo ${i} (${String(a.op)}).`)
      throw erro
    }
    if (a.quadro) quadros++
  }
  const acoesRepetidas = passos.filter((p) => p.op === 'acao').length - operacoes.length
  console.log(
    JSON.stringify({
      paridade: 'ok',
      passos: online.length,
      quadros,
      acoesRepetidas,
      recusas: online.filter((p) => 'recusa' in p).length,
    }),
  )
} finally {
  rmSync(temporario, { recursive: true, force: true })
}
