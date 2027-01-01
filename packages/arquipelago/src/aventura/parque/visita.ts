import type {
  Botao,
  Corrida,
  Estado,
  Faixa,
  Jogador,
  Passeio,
  PasseioParque,
  Viagem,
} from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
import type { Avancar, Icone, Modal } from '../interface/tipos'
import type { PerfilAventura } from '../sessao'

interface Dependencias {
  mundo: {
    user: Jogador
    mov: ReturnType<typeof import('../fisica/locomocao').criarMovimento>
    entradas: { limpar(): void }
    parque: ReturnType<typeof import('../brinquedos').construirParque>
    world: MundoDasIlhas
    levar(x: number, z: number): void
    proximity(forcar: boolean): void
    visit(ilha: number, local: number): void
    remember(): void
  }
  tela: {
    renderHUD(): void
    modal: Modal
    dlg: HTMLDialogElement
    toast(t: string): void
    b: Botao
    band: number
    go: Avancar
    ico: Icone
    enquadrar(zoom: number, pitch: number): void
  }
  perfil: PerfilAventura
  g: Estado
  faixa: Faixa
  opts: { reduce: boolean }
  ler(): {
    cuidados: { energia: number }
    time: number
    ride: Viagem | null
    mission: boolean
    running: Corrida | null
    localAtual: string
    naTorre: boolean
    acaoParque: string
  }
  trocarPasseio(r: PasseioParque | null): void
  encerrarDesafio(): void
  save(): boolean
}

import { registrarPasseio } from '../interacoes'
import { atracoes, retomarEnigma, simbolos, testarSequencia, visitas } from '../passeios'
import { embarqueProximo } from './exploracao'
import { paineisDoParque, salas } from './paineis'

const PI = Math.PI
export function abrirVisita({
  mundo: { user, mov, entradas, parque, world, levar, proximity, visit, remember },
  tela: { renderHUD, modal, dlg, toast, b, band, go, ico, enquadrar },
  perfil,
  g,
  faixa,
  opts,
  ler,
  trocarPasseio,
  encerrarDesafio,
  save,
}: Dependencias) {
  let sequencia = retomarEnigma(faixa, g.enigma),
    aviso = ''
  const visita = visitas[faixa]
  const paineis = paineisDoParque({
    b,
    band,
    go,
    g,
    ico,
    visita,
    ler: () => ({ localAtual: ler().localAtual, acao: ler().acaoParque, sequencia, aviso }),
  })
  function iniciar(
    tipo: PasseioParque['type'],
    titulo: string,
    atracao?: Passeio['atracao'],
    indice = 0,
    fracao = 0,
  ) {
    remember()
    const { cuidados, time } = ler()
    const passeio: PasseioParque = {
      type: tipo,
      tipoParque: true,
      cansado: cuidados.energia <= 20,
      titulo,
      atracao,
      indice,
      fracao,
      lento: opts.reduce,
      t: time,
    }
    entradas.limpar()
    mov.velocity = { x: 0, z: 0 }
    mov.goal = null
    if (tipo === 'escada') passeio.inicioEscada = { x: user.x, z: user.z }
    trocarPasseio(passeio)
    if (atracao) {
      const novo = registrarPasseio(g, atracao.id)
      if (save()) {
        if (novo) void perfil.confirmar()
      } else if (!perfil.somenteLeitura) {
        toast('Você pode brincar. O selo ainda não foi sincronizado.')
      }
    }
    renderHUD()
  }
  function acaoLocal(id: string, v: string) {
    let { ride, mission, running, localAtual, naTorre } = ler()
    if (ride?.tipoParque && id === 'ritmo') {
      ride.lento = !ride.lento
      renderHUD()
      return true
    }
    if (ride?.tipoParque && id === 'parque') {
      modal('parque')
      return true
    }
    if (ride?.tipoParque && (id === 'estacao' || id === 'portao')) {
      desembarcar()
      ;({ ride, localAtual } = ler())
    }
    if (ride || mission || running) return false
    const a = atracoes.find((a) => a.id === localAtual)
    if (id === 'parque' || id === 'castelo' || id === 'enigma') {
      aviso = ''
      modal(id)
    } else if (id === 'portao') visit(0, 9)
    else if (id === 'estacao') {
      const destino = atracoes.find((item) => item.id === v)
      if (destino) {
        encerrarDesafio()
        levar(destino.x, destino.z)
        if (destino.id === 'trem') {
          mov.yaw = PI
          user.angle = PI
          remember()
        }
        enquadrar(destino.id === 'roda' ? 17 : 11, 0.26)
      }
    } else if (id === 'embarcar' && a) {
      const ponto = embarqueProximo(user.x, user.z, user.y)
      if (ponto?.id === a.id) {
        if (mov.molhado) levar(a.x, a.z)
        iniciar(a.id, a.nome, a, ponto.indice, ponto.fracao)
      } else if (Math.hypot(user.x - a.x, user.z - a.z) < 1.8) {
        if (a.id === 'carrossel') modal('cavalos')
        else iniciar(a.id, a.nome, a)
      } else proximity(true)
    } else if (id === 'cavalo' && a?.id === 'carrossel') iniciar(a.id, a.nome, a, +v)
    else if (id === 'sala' && salas[v]) {
      if (v === 'passagem' && !g.castelo) return true
      const [, x, z] = salas[v]
      levar(x, z)
    } else if (id === 'repetir' && g.castelo) {
      levar(102, -103)
      aviso = ''
      modal('enigma')
    } else if (id === 'olhar' && naTorre && localAtual === 'mirante')
      iniciar('mirante', 'Vista do parque')
    else if (id === 'sentar' && localAtual === 'trono') iniciar('trono', 'Trono real')
    else if (id === 'subir' && localAtual === 'torre') iniciar('escada', 'Subindo a torre')
    else if (id === 'descer' && naTorre) levar(122, -102)
    else if (id === 'pista') {
      aviso = visita.codigo
        .split('')
        .map((n) => simbolos[+n])
        .join(' → ')
      modal('enigma', 'pista')
    } else if (id === 'simbolo' && localAtual === 'livros') {
      const resposta = testarSequencia(faixa, sequencia, v)
      sequencia = resposta.atual
      aviso = resposta.erro ? 'Tente outro símbolo. Mantive os acertos.' : 'Muito bem! Continue.'
      if (resposta.abriu) {
        const repetiu = !!g.castelo
        sequencia = ''
        delete g.enigma
        if (!repetiu) {
          g.castelo = 1
          parque.abrir(true)
          world.sincronizar()
        }
        if (save()) void perfil.confirmar()
        dlg.close()
        renderHUD()
        toast(repetiu ? 'Você resolveu o enigma de novo!' : 'Você abriu a passagem secreta!')
      } else {
        if (!resposta.erro) {
          g.enigma = { faixa, acertos: sequencia.length }
          save()
        }
        modal('enigma', 'simbolo:' + v)
      }
    } else if (id === 'tesouro' && localAtual === 'tesouro' && g.castelo === 1) {
      g.castelo = 2
      parque.abrir(true, true)
      const gravou = save()
      if (gravou) void perfil.confirmar()
      renderHUD()
      toast(gravou ? 'Tesouro do Sol registrado no diário!' : 'Tesouro encontrado nesta sessão.')
    } else return false
    return true
  }
  function desembarcar() {
    const { ride, localAtual } = ler()
    if (!ride?.tipoParque) return
    const a = ride.atracao
    const mirante = ride.type === 'mirante'
    trocarPasseio(null)
    if (mirante) {
      proximity(true)
      return
    }
    parque.zerar()
    if (a) levar(a.x, a.z)
    else levar(localAtual === 'trono' ? 112 : 122, localAtual === 'trono' ? -106 : -102)
  }

  return { ...paineis, acaoLocal, desembarcar }
}
