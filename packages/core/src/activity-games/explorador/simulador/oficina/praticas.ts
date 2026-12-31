import type { AgeBand } from '../../../../age-bands/vocabulary'
import { aplicar } from './aplicacoes'
import { barraca } from './barraca'
import { etapaDaOficina, INICIO_PRATICAS, praticaGuiada } from './cenarios'
import { eventos } from './eventos'
import { feirinha } from './feirinha'
import { grafica } from './grafica'
import { prototipos } from './prototipos'
import { quitanda } from './quitanda'
import { servicos } from './servicos'
import { lerPosicoes, posicoesIniciais, type Tarefa } from './tarefas'

const criar = {
  faisca: feirinha,
  explorador: quitanda,
  construtor: barraca,
  inventor: prototipos,
  arquiteto: grafica,
  visionario: eventos,
  realizador: servicos,
}
/** Identifica o contexto da ilustração sem depender da redação do enunciado. */
export type PraticaGuiada = Tarefa & { etapa: number; biblioteca: boolean }
const cache = new Map<string, PraticaGuiada>()

/** As edições antigas e a partida livre conservam seu próprio formato de resposta.
 * A simulação completa só entra depois que os controles foram ensinados. */
export function praticaDaOficina(f: AgeBand, dia: number): PraticaGuiada | null {
  if (!Number.isInteger(dia) || dia < INICIO_PRATICAS || dia >= INICIO_PRATICAS + 57) return null
  const id = f + ':' + dia
  const salva = cache.get(id)
  if (salva) return salva
  const d = dia - INICIO_PRATICAS
  const serie = Math.floor(d / 3)
  const n = etapaDaOficina(serie)
  const r = d % 3
  if (!praticaGuiada(f, serie, r + 1)) return null
  const b = serie === 0 || serie >= 10
  const t = r === 2 && f !== 'faisca' ? aplicar(f, n, b) : criar[f](n, r, b)
  // A ordem é estável na retomada e varia entre aula e biblioteca.
  const giro = t.tipo === 'medir' || t.tipo === 'ordenar' ? 0 : (n + r + Number(b)) % t.pecas.length
  if (giro) {
    const mover = (x: number) => (x < 0 ? x : (x + t.pecas.length - giro) % t.pecas.length)
    t.pecas = t.pecas.slice(giro).concat(t.pecas.slice(0, giro))
    t.meta = t.meta.map(mover)
    if (t.antes) t.antes = t.antes.map(mover)
  }
  const pratica = { ...t, etapa: n, biblioteca: b }
  cache.set(id, pratica)
  return pratica
}
export function pronta(t: Tarefa, valor: string) {
  const posicoes = lerPosicoes(t, valor)
  return !!posicoes && !posicoes.includes(-1) && valor !== posicoesIniciais(t).join()
}
