import * as T from 'three'
import { type Plano, percurso } from '../autoria'
import type { Terreno } from '../contratos'
import { locais } from '../expedicoes'
import type { Ativo } from './sessao'
export function tocarNoProjeto(
  ev: PointerEvent,
  view: HTMLElement,
  ativo: Ativo | null,
  cam: T.Camera,
  land: Terreno,
  acao: (id: string, v: string) => void,
  desenhar: () => void,
  invalidar: () => void,
) {
  const a = ativo
  if (!a || a.programa || a.sair || a.passo >= 0 || ev.button !== 0) return
  const r = view.getBoundingClientRect()
  const p = new T.Vector2(
    ((ev.clientX - r.left) / r.width) * 2 - 1,
    1 - ((ev.clientY - r.top) / r.height) * 2,
  )
  const raio = new T.Raycaster()
  raio.setFromCamera(p, cam)
  const l = locais[a.id]!
  if (a.id === 11 && !a.bandeira) {
    const ponto = raio.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 0, 1), -l.z - 0.31),
      new T.Vector3(),
    )
    if (!ponto) return
    const dx = ponto.x - l.x,
      i = Math.round(dx / 4) + 1
    if (
      i < 0 ||
      i > 2 ||
      Math.abs(dx - (i - 1) * 4) > 1.85 ||
      Math.abs(ponto.y - land(l.x, l.z) - 2) > 1.8
    )
      return
    acao('oficina', 'quadro' + i)
    if (!a.visitante && a.acoes.has('comparar')) acao('oficina', 'comparar')
    return
  }
  const q = raio.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), a.id === 0 || a.id === 2 ? 0 : -land(l.x, l.z)),
    new T.Vector3(),
  )
  if (!q) return
  const dx = q.x - l.x,
    dz = q.z - l.z,
    j = Math.max(0, Math.min(2, Math.round(dx / 3) + 1))
  if ((a.id === 4 || a.id === 21) && Math.abs(dz) < 19 && Math.abs(dx) < 6) {
    const pontos = percurso(a.id, a.d)
    const k = pontos.reduce(
      (melhor, p, j) => (Math.abs(q.z - p.z) < Math.abs(q.z - pontos[melhor]!.z) ? j : melhor),
      0,
    )
    a.selecionado = k
    const plano: Plano = a.d
    plano['p' + k] = Math.max(0, Math.min(4, Math.round(dx / 1.7) + 2))
    a.concluido = false
    a.d.ensaio = 0
    a.mudou = true
    a.recado = 'Peça reposicionada. Teste a distância.'
    desenhar()
  } else {
    const chaves: Partial<Record<number, string>> = {
      0: 'margem',
      1: 'folhas',
      2: a.id === 2 && a.d.ambiente ? 'alto' : 'baixo',
      5: 'tabuas',
      6: 'solo',
      13: 'tabuas',
      14: 'telhado',
      20: 'telhado',
    }
    const chave = chaves[a.id]
    if (chave && a.acoes.has(chave + j)) acao('oficina', chave + j)
  }
  invalidar()
}
