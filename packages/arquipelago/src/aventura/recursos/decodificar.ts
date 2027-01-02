// Sem WebGL ou DOM. O mesmo código roda em Worker e na página.
interface MalhaCompacta {
  d: number[]
  c: string
  i: string
  v: string[]
  n: string[]
}
export function bytes(texto: string) {
  // Um único vetor de destino, sem expandir a referência em um array de números.
  const s = atob(texto),
    b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b
}
const cores = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2)
export async function decodificar(id: string, dados: string) {
  const stream = new Blob([bytes(dados)]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bruto: MalhaCompacta = await new Response(stream).json()
  const { d, v, n } = bruto
  const invalidar = () => {
    throw new Error('Geometria incompatível • ' + id)
  }
  if (
    d.length !== 3 ||
    d.some((a) => !Number.isFinite(a) || a < 0) ||
    !(d[1]! > 0) ||
    !v.length ||
    v.length !== n.length
  )
    invalidar()
  const escala = Math.max(...d),
    altura = d[1]! / 2
  const c = bytes(bruto.c),
    rgb = new Float32Array(c.length)
  for (let i = 0; i < c.length; i++) rgb[i] = cores[c[i]!]!
  const ib = bytes(bruto.i).buffer
  const indices = c.length > 196605 ? new Uint32Array(ib) : new Uint16Array(ib)
  if (!indices.length || indices.length % 3 || indices.some((i) => i >= c.length / 3)) invalidar()
  const quadros = v.map((s, j) => {
    const origem = new Int16Array(bytes(s).buffer),
      direcoes = new Int8Array(bytes(n[j]!).buffer)
    if (origem.length !== c.length || direcoes.length !== c.length || c.length % 3) invalidar()
    const pos = new Float32Array(c.length),
      normal = new Float32Array(c.length)
    for (let k = 0; k < c.length; k++) {
      pos[k] = (origem[k]! * escala) / 39000 + (k % 3 === 1 ? altura : 0)
      normal[k] = direcoes[k]! / 127
    }
    return { pos, normal }
  })
  return { id, d, rgb, indices, quadros }
}
export type Malha = Awaited<ReturnType<typeof decodificar>>

export async function preparar(
  pacote: Record<string, string>,
  limite: number,
  receber: (m: Malha) => void,
  signal?: AbortSignal,
) {
  const fila = Object.entries(pacote)
  let i = 0,
    ultimo = performance.now()
  async function proximo() {
    while (i < fila.length) {
      signal?.throwIfAborted()
      const [id, dados] = fila[i++]!
      const m = await decodificar(id, dados)
      signal?.throwIfAborted()
      receber(m)
      if (signal && performance.now() - ultimo > 8) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
        ultimo = performance.now()
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(fila.length, limite) }, proximo))
}
