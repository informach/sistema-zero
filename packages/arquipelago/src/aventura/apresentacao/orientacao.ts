import { type Camera, Vector3 } from 'three'
import type { Ponto, Terreno } from '../contratos'
import { intercepta } from '../fisica/fauna'
import type { navegacao } from '../fisica/navegacao'
import { estradas } from '../missoes/rota'

type Nav = ReturnType<typeof navegacao>
export function orientacao(
  no: HTMLElement,
  nav: Nav,
  land: Terreno,
  ramal?: readonly (readonly [number, number])[],
) {
  const projecao = new Vector3(),
    ultimo = { x: Infinity, z: Infinity }
  let mapa: ReturnType<typeof estradas> | undefined,
    trecho: ReturnType<ReturnType<typeof estradas>> | undefined
  let volumes: ReturnType<Nav['obstacles']> = []
  let destino: Ponto | undefined, meta: Ponto | undefined
  const seta = no.querySelector('b')!
  const metros = no.querySelector('small')!
  function definir(alvo?: Ponto) {
    if (destino?.x === alvo?.x && destino?.z === alvo?.z) return
    destino = alvo
    if (alvo) mapa ??= estradas(ramal)
    trecho = alvo ? mapa?.(alvo) : undefined
    ultimo.x = Infinity
    if (!alvo) no.hidden = true
  }
  function desenhar(cam: Camera, u: Ponto, yaw: number, ativo: boolean) {
    if (!ativo || !trecho || !destino) {
      if (!no.hidden) no.hidden = true
      return
    }
    if (Math.hypot(ultimo.x - u.x, ultimo.z - u.z) > 2.5) {
      ultimo.x = u.x
      ultimo.z = u.z
      const p = trecho(u),
        d = Math.hypot(p.x - u.x, p.z - u.z)
      // Só consulta o corredor local. Nunca entrega a rota ao controlador de movimento.
      const k = Math.min(1, 14 / Math.max(1, d))
      const caminho = nav.rota(u, u.x + (p.x - u.x) * k, u.z + (p.z - u.z) * k, () => {})
      meta = caminho?.path[0]
      volumes = nav.obstacles(u.x, u.z, 18)
    }
    const a = meta ?? trecho(u)
    const altura = land(a.x, a.z) + 2.5
    projecao.set(a.x, altura, a.z).project(cam)
    let visivel =
      !!meta &&
      projecao.z < 1 &&
      projecao.z >= -1 &&
      Math.abs(projecao.x) < 0.69 &&
      projecao.y < 0.12 &&
      projecao.y > -0.25
    if (visivel) {
      const c = cam.position
      for (let j = 1; j < 12; j++) {
        const t = j / 12,
          x = c.x + (a.x - c.x) * t,
          z = c.z + (a.z - c.z) * t
        const y = c.y + (altura - c.y) * t
        for (const v of volumes) {
          if (y >= v.base && y < v.base + v.height && intercepta(v, x, z, 0)) {
            visivel = false
            break
          }
        }
        if (!visivel || land(x, z) > y) {
          visivel = false
          break
        }
      }
    }
    if (no.hidden) no.hidden = false
    no.classList.toggle('naEstrada', visivel)
    no.style.left = visivel ? ((1 + projecao.x) * 50).toFixed(1) + '%' : ''
    no.style.top = visivel ? ((1 - projecao.y) * 50).toFixed(1) + '%' : ''
    seta.style.transform = 'rotate(' + (Math.atan2(a.x - u.x, u.z - a.z) + yaw).toFixed(2) + 'rad)'
    const s = Math.round(Math.hypot(destino.x - u.x, destino.z - u.z)) + ' m'
    if (metros.textContent !== s) metros.textContent = s
  }
  return { definir, desenhar }
}
