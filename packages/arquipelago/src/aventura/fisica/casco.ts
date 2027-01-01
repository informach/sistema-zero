import { alturaDaAgua, navegavel, perfilDaAgua } from '../aguas'
import type { Ponto, Terreno } from '../contratos'
export function trajetoLivre(u: Ponto, x: number, z: number, i: number, land: Terreno) {
  if (!Number.isFinite(x - u.x) || !Number.isFinite(z - u.z)) return false
  const n = Math.max(1, Math.ceil(Math.hypot(x - u.x, z - u.z) / 0.16))
  for (let j = 1; j <= n; j++)
    if (!navegavel(u.x + ((x - u.x) * j) / n, u.z + ((z - u.z) * j) / n, i, land)) return false
  return true
}

// O centro da canoa e as quatro pontas consultam a mesma bacia e o mesmo instante.
export function amostrarCasco(u: Ponto, rumo: number, t: number, reduzir: boolean, curva: number) {
  const tipo = perfilDaAgua(u.x, u.z)
  const tempo = reduzir ? 0 : t
  const dx = Math.sin(rumo),
    dz = Math.cos(rumo)
  const altura = (f: number, l: number) =>
    alturaDaAgua(tipo, u.x + dx * f + dz * l, u.z + dz * f - dx * l, tempo)
  const proa = altura(1.85, 0),
    popa = altura(-1.85, 0),
    direita = altura(0, 0.55),
    esquerda = altura(0, -0.55)

  return {
    altura: (proa + popa + direita + esquerda) / 4 - 0.07,
    arfagem: reduzir ? 0 : Math.atan2(proa - popa, 3.7),
    rolagem: reduzir ? 0 : Math.atan2(esquerda - direita, 1.1) - 0.11 * curva,
  }
}
