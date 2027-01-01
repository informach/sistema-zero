import type R from '@dimforge/rapier3d-compat'
import { type Peca, patio, pecas, type Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import type { Estado } from '@sistemazero/arquipelago-contracts/patio/regras'
import { RECUO_OBSTACULO } from '../../src/aventura/fisica/corpo'
import { MundoDasIlhas } from '../../src/aventura/fisica/mundo'

export const unidade = patio.unidadeMetros,
  piso = 9.25,
  altura = patio.alturaUtilMinimaMurosM
export const largura = 1.204,
  fundo = 1.454,
  alto = 0.634
export const centro = (r: Sala, c: number) => ({
  x: (c % r.w) * unidade,
  z: Math.floor(c / r.w) * unidade,
})
export function recinto(r: Sala, e: Estado) {
  const mundo = new MundoDasIlhas()
  function fixo(x: number, z: number, w: number, d: number, h: number = altura, y = piso) {
    const col = mundo.criarObstaculo(x, z, w, d, 0, false, y + RECUO_OBSTACULO, h, false)
    return { x, z, w, d, h, y, col }
  }
  const chao = [],
    muros = []
  for (let i = 0; i < r.w * r.h; i++) {
    const { x, z } = centro(r, i)
    if (r.muros.has(i)) muros.push(fixo(x, z, unidade, unidade))
    chao.push({ x, z })
  }
  const u = unidade
  // Um piso contínuo evita prender a cápsula nas juntas dos ladrilhos.
  fixo(((r.w - 1) * u) / 2, ((r.h - 1) * u) / 2, r.w * u, r.h * u, 0.5, piso - 0.5)
  function limite(a: number, b: number, vertical: boolean) {
    const x = a * u,
      z = b * u,
      w = vertical ? 0.32 : u,
      d = vertical ? u : 0.32
    for (const porta of [r.portas.entrada, r.portas.saida]) {
      if (a + 0.5 + r.x !== porta[0] || b + 0.5 + r.y !== porta[1]) continue
      // Patamares externos: permitem cruzar e voltar sem trocar o controlador.
      const dx = vertical ? Math.sign(a) * u : 0,
        dz = vertical ? 0 : Math.sign(b) * u
      const cx = x + dx / 2,
        cz = z + dz / 2
      chao.push({ x: cx, z: cz })
      fixo(cx, cz, u, u, 0.5, piso - 0.5)
      muros.push(fixo(x + dx, z + dz, w, d))
      for (const s of [-0.5, 0.5]) muros.push(fixo(cx + s * dz, cz + s * dx, d, w))
      return
    }
    muros.push(fixo(x, z, w, d))
  }
  for (let i = 0; i < r.w; i++) for (const j of [-0.5, r.h - 0.5]) limite(i, j, false)
  for (let j = 0; j < r.h; j++) for (const i of [-0.5, r.w - 0.5]) limite(i, j, true)
  const grades = r.travas.map((t) => {
    const { x, z } = centro(r, t.grade)
    return fixo(x, z, t.vertical ? 0.32 : u, t.vertical ? u : 0.32)
  })
  const [a, b, v] = r.portas.saida
  const saida = fixo((a - r.x - 0.5) * u, (b - r.y - 0.5) * u, v ? 0.32 : u, v ? u : 0.32)
  const blocos = new Map<Peca, R.Collider>()
  for (const k of pecas)
    if (e[k] >= 0) {
      const { x, z } = centro(r, e[k])
      blocos.set(k, fixo(x, z, largura, fundo, alto).col)
    }
  const avatar = mundo.criarAvatar()
  return { mundo, avatar, grades, saida, chao, muros, blocos }
}
