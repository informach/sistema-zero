import type { Objeto, Ponto, Terreno } from '../contratos'
import { trocarAto } from '../estreia'
import { locais } from '../expedicoes'
import type { Ativo } from './sessao'
export function posicionarPassageiro(
  avatar: Objeto,
  ativo: Ativo | null,
  land: Terreno,
  reduzir: boolean,
) {
  const a = ativo
  if (a?.id !== 5 || !a.travessia) return
  const l = locais[5]!,
    f = reduzir ? 1 : Math.min(1, a.tempo / 7)
  const h = 1.3 + a.d.altura * 1.82
  avatar.visible = true
  if (a.travessia === 'trilha') {
    const x = l.x - 5 + 10 * f,
      z = l.z + 3 + 1.6 * Math.sin(f * Math.PI)
    avatar.position.set(x, land(x, z), z)
  } else
    avatar.position.set(
      l.x - 4 + 8 * Math.max(0, Math.min(1, (f - 0.28) / 0.48)),
      land(l.x, l.z) + Math.min(h, 0.4 + (h * f) / 0.28, 0.4 + (h * (1 - f)) / 0.24),
      l.z + 0.7,
    )
  avatar.rotation.y = 1.57
}

export function simularOficina(
  ativo: Ativo | null,
  dt: number,
  reduzir: boolean,
  desenhar: () => void,
) {
  if (ativo) {
    const a = ativo
    if (!a.pausa) a.tempo += dt
    if (!a.programa) {
      if (a.travessia && (reduzir || a.tempo >= 7)) a.chegou = true
      a.elevador = a.travessia === 'copa' ? Math.min(1, reduzir ? 1 : a.tempo / 7) : null
    }
  }
  if (ativo?.programa && !reduzir && !ativo.pausa) {
    const p = ativo.programa
    p.tempo += dt
    if (p.tempo >= 12) {
      trocarAto(p, 1)
      desenhar()
    } else if (Math.floor(p.tempo / 3) !== p.fala) desenhar()
  }
}

export function pertoDaCena(u: Ponto) {
  return (
    Math.hypot(u.x - 13, u.z - 32.8) < 28 ||
    locais.some((l, i) => i >= 12 && i <= 17 && Math.hypot(u.x - l.x, u.z - l.z) < 21)
  )
}
