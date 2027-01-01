import type { Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import { grafo, partida } from '@sistemazero/arquipelago-contracts/patio/progresso'
import { ativa, inicio, venceu } from '@sistemazero/arquipelago-contracts/patio/regras'
import { apoioMovel } from '../../src/aventura/fisica/apoio'
import { CORPO } from '../../src/aventura/fisica/corpo'
import type { Ambiente } from '../../src/aventura/fisica/estado'
import { criarMovimento, locomover } from '../../src/aventura/fisica/locomocao'
import { manobra } from '../../src/aventura/patio/manobra'
import { passo } from '../../src/aventura/simulacao'
import { alto, centro, fundo, largura, piso, recinto, unidade } from './recinto'

export function controlador(r: Sala, avisar: (t: string) => void, estado = inicio(r)) {
  const jogo = partida(r, estado)
  const sala = recinto(r, estado),
    { mundo, avatar, blocos } = sala
  const mov = criarMovimento()
  const user = { ...centro(r, estado.p), y: piso, vy: 0, angle: Math.PI }
  mov.yaw = 0
  const ambiente: Ambiente = {
    ...avatar,
    user,
    io: {},
    joy: [0, 0],
    controle: { x: 0, z: 0, giro: 0 },
    toast: avisar,
    correr: () => false,
    naTorre: false,
    parque: { piso },
    apoio: apoioMovel(),
    aberta: false,
    bz: 0,
    ez: 0,
    permitido: () => true,
    time: 0,
    visitandoObra: false,
    lotX: 0,
    lotZ: () => 0,
    editI: 0,
    terrain: () => piso,
    opts: { reduce: false },
    onDeck: () => false,
  }
  function sincronizar() {
    for (const [k, col] of blocos)
      col.setTranslation({ ...centro(r, jogo.estado[k]), y: piso + alto / 2 })
    sala.grades.forEach((g, i) => {
      g.col.setEnabled(!ativa(r.travas[i]!, jogo.estado))
    })
    sala.saida.col.setEnabled(!venceu(r, jogo.estado))
    avatar.body.setTranslation({ ...user, y: user.y + CORPO.doCentroAoPe })
    mundo.sincronizar()
  }
  sincronizar()
  const acao = manobra(r, jogo, mundo, avatar, mov, user, blocos, centro, avisar, sincronizar)
  function simular(empurrar = false) {
    ambiente.time += passo
    locomover(mov, passo, ambiente)
    if (empurrar) acao.iniciar()
    acao.mover()
  }
  function projetar() {
    const x = Math.round(user.x / unidade),
      z = Math.round(user.z / unidade)
    return x >= 0 && x < r.w && z >= 0 && z < r.h ? z * r.w + x : -1
  }
  function desfazer() {
    if (!acao.movendo && !jogo.desfazer()) return false
    acao.cancelar()
    // Manter a pose física, exceto se uma peça ocupar os pés ou o setor for fechado.
    const apoio = projetar()
    const seguro =
      grafo(r).custo({ ...jogo.estado, p: apoio }) &&
      [...blocos.keys()].every((k) => {
        const { x, z } = centro(r, jogo.estado[k])
        return (
          Math.abs(x - user.x) > largura / 2 + CORPO.raio ||
          Math.abs(z - user.z) > fundo / 2 + CORPO.raio
        )
      })
    if (!seguro) {
      Object.assign(user, centro(r, jogo.estado.p), { y: piso, vy: 0 })
      Object.assign(mov, criarMovimento(), { yaw: mov.yaw })
      ambiente.apoio.reset()
      avisar('Voltamos ao último apoio livre.')
    }
    sincronizar()
    return true
  }
  return {
    r,
    sala,
    mov,
    user,
    ambiente,
    simular,
    desfazer,
    face: acao.face,
    projetar,
    get movendo() {
      return acao.movendo
    },
    get estado() {
      return jogo.estado
    },
    get ocupado() {
      return !!acao.movendo
    },
  }
}
export type Controlador = ReturnType<typeof controlador>
