import { falhaPista, percurso } from '../autoria'
import type { Pagina, Posicao, Terreno } from '../contratos'
import { locais } from '../expedicoes'
import { pousou } from '../regras/atividades'
import { finalizarPista, ponto } from './pista'
import { type Ativo, emPista } from './sessao'

interface Dependencias {
  atual(): Ativo | null
  land: Terreno
  pagina(id: number): Pagina
  prepararPisos(): void
  place(x: number, z: number): void
  guiar(p: Posicao, modo: string, vento?: number): void
  exibirCircuito(ativo: boolean): void
  parar(): void
  desenhar(): void
}

// O cronômetro acompanha o relógio da oficina, inclusive depois de uma queda.
// Só o sexto pouso conclui a tentativa. Sair antes dele apenas encerra o modo.
export function corridaDaOficina({
  atual,
  land,
  pagina,
  prepararPisos,
  place,
  guiar,
  exibirCircuito,
  parar,
  desenhar,
}: Dependencias) {
  let tempo = 0,
    passoInicio = 0,
    contar = false
  function corrida(tipo: string) {
    const a = atual()
    if (!a || (a.id !== 4 && a.id !== 21)) return
    a.passo = 0
    a.chao = tipo === 'andar'
    contar = tipo === 'tempo'
    passoInicio = tempo
    if (a.id === 4 && a.inverterVento) {
      const novoVento = a.d.vento === 2 ? 0 : 2
      if (falhaPista(a.id, a.d, novoVento) < 0) a.d.vento = novoVento
      a.inverterVento = false
    }
    a.trajeto = percurso(a.id, a.d)
    const alto = a.trajeto.findIndex((p, i, lista) => {
      if (!i) return false
      const anterior = lista[i - 1]!
      return land(p.x, p.z) + p.h - land(anterior.x, anterior.z) - anterior.h > 1.22
    })
    if (alto > 0 && !a.chao) {
      a.passo = -1
      a.selecionado = alto
      a.recado = 'A peça ' + alto + ' ficou alta no terreno. Abaixe ou eleve a anterior.'
      desenhar()
      return
    }
    a.rastro = []
    exibirCircuito(true)
    reposicionar()
    desenhar()
  }
  function reposicionar() {
    const ativo = atual()
    if (!emPista(ativo)) return
    prepararPisos()
    const p = ponto(land, ativo, ativo.passo)
    place(p.x, p.z)
    guiar(p, 'inicio')
  }
  function voltarPista() {
    const ativo = atual()
    if (!ativo || ativo.programa) return
    exibirCircuito(false)
    parar()
    ativo.passo = -1
    desenhar()
  }

  function acao(id: string) {
    const a = atual()
    if (!a || a.programa) return false
    if (id === 'fimPista') {
      voltarPista()
      return true
    }
    if (id === 'reiniciarMapa') {
      reposicionar()
      return true
    }
    if (id === 'passoMapa') {
      if (emPista(a) && a.passo < 6)
        guiar(
          ponto(land, a, a.passo + 1),
          a.chao
            ? 'andar'
            : a.id === 21 && a.passo === 2
              ? 'cipo'
              : a.id === 4
                ? 'impulso'
                : 'saltar',
          a.d.vento - 1,
        )
      return true
    }
    return false
  }
  function simular(u: Posicao, dt: number, piso: boolean) {
    const ativo = atual()
    tempo += dt
    if (emPista(ativo)) {
      const a = ativo,
        alvo = ponto(land, a, a.passo + 1)
      if (pousou(u, alvo, piso)) {
        a.passo++
        a.tentativa = 0
        if (a.passo === 6) {
          finalizarPista(a, pagina(a.id), tempo - passoInicio, contar)
          voltarPista()
        } else desenhar()
      } else if (
        Math.hypot(u.x - locais[a.id]!.x, u.z - locais[a.id]!.z) > 20 ||
        (!a.chao &&
          piso &&
          u.y < land(u.x, u.z) + 0.065 &&
          Math.hypot(u.x - ponto(land, a, a.passo).x, u.z - ponto(land, a, a.passo).z) > 1.65)
      )
        reposicionar()
      if (
        !a.rastro.length ||
        Math.hypot(u.x - a.rastro.at(-1)!.x, u.z - a.rastro.at(-1)!.z) > 0.45
      ) {
        a.rastro.push({ x: u.x, z: u.z, y: u.y })
        if (a.rastro.length > 90) a.rastro.shift()
      }
    }
  }
  return {
    iniciar: corrida,
    voltar: voltarPista,
    acao,
    simular,
    reiniciarRelogio() {
      tempo = 0
    },
  }
}
