// Estado do gerador antes de montar cada região na referência 8b63300.
// Preserva as coordenadas publicadas inclusive se mudar a contagem de nuvens.
export const sementes = {
  ceu: 724298,
  faisca: 3641482476,
  bosque: 4288698357,
  luzes: 1547542215,
} as const
export function sorteio(setor: keyof typeof sementes) {
  let seed: number = sementes[setor]
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return {
    rnd,
    between: (a: number, b: number) => a + (b - a) * rnd(),
    pick: <T>(a: readonly T[]) => {
      if (!a.length) throw RangeError('Sorteio sem opções')
      return a[Math.floor(rnd() * a.length)]!
    },
  }
}
