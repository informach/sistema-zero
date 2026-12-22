/** Expande uma operação em peças comuns da receita. Sem gravar o rascunho. */
import { z } from 'zod'
import { read } from './kit'
import { pathSVG, recipe } from './receita'
export const templates = [
  'Fila com lacunas',
  'Comparar',
  'Copiar em arco',
  'Agrupar',
  'Trocar estado',
  'Reação',
  'Destacar',
  'Saltar na reta',
  'Condição',
  'Orçamento',
] as const
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,75}$/)
const args = z.strictObject({
  tipo: z.enum(templates),
  a: id,
  b: id,
  ator: id,
  inicio: z.number().min(0.6),
  fim: z.number(),
  n: z.int().min(0).max(10),
  valor: z.int().min(0).max(10),
})
export function template(raw: unknown) {
  const { tipo, a, b, ator, inicio: t, fim, n, valor } = args.parse(raw)
  if (!n && tipo !== 'Saltar na reta' && tipo !== 'Condição') throw Error('Use um total de 1 a 10.')
  const prefix = 'bloco-' + crypto.randomUUID().slice(0, 7)
  const pecas: Record<string, unknown>[] = [],
    gestos = [],
    camera = []
  function part(arte: string, x: number, y: number, width: number, de = t) {
    const dimensions = read(pathSVG(arte)).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
    if (!dimensions) throw Error('Arte sem dimensões ' + arte)
    const escala = Math.min(width / Number(dimensions[1]), 490 / Number(dimensions[2]), 8)
    const p: Record<string, any> = {
      id: prefix + '-' + pecas.length,
      arte,
      x,
      y,
      escala,
      de,
      ate: fim,
    }
    pecas.push(p)
    return p
  }
  if (tipo === 'Fila com lacunas') {
    for (let i = 0; i < 6; i++)
      part(i >= 4 ? 'vazio' : i % 2 ? b : a, 470 + 168 * i, 325, 154, t + i * 0.36)
  } else if (tipo === 'Comparar') {
    part(a, 470, 265, 460)
    part(b, 995, 265, 460, t + 0.55)
  } else if (tipo === 'Copiar em arco') {
    part(a, 530, 424, 250)
    part(a, 530, 424, 250, t + 0.55).mover = [
      { em: t + 1, x: 1130, y: 424, arco: 210, duracao: 0.94 },
    ]
  } else if (tipo === 'Agrupar') {
    for (let i = 0; i < n; i++) {
      const x = 480 + i * 95
      part(a, x, 260, 88, t + i * 0.1).mover = [
        {
          em: t + 1.6 + i * 0.12,
          x: 582 + Math.floor(i / 5) * 436 + (i % 5) * 84,
          y: 570,
          arco: 110,
          duracao: 0.68,
        },
      ]
    }
  } else if (tipo === 'Trocar estado') {
    part(a, 650, 240, 600).ate = t + 1.75
    part(b, 650, 240, 600, t + 1.64)
  } else if (tipo === 'Reação' || tipo === 'Destacar') {
    const p = part(a, 665, 265, 590)
    if (tipo === 'Reação') {
      gestos.push(
        { ator, pose: 'olhar', alvo: p.id, em: t + 0.45, segundos: 1.2 },
        { ator, pose: 'surpresa', em: t + 0.7, segundos: 0.9 },
      )
    } else {
      p.pulsar = [t + 0.55]
      camera.push({ alvo: p.id, de: t + 1, ate: fim - 0.45, zoom: 1.38 })
    }
  } else if (tipo === 'Saltar na reta') {
    if (n === valor) throw Error('Escolha posições distintas para o salto.')
    part('reta-zero-dez', 430, 520, 1060)
    const step = Math.sign(valor - n)
    part(a, 445 + n * 96, 413, 70).mover = Array.from({ length: Math.abs(n - valor) }, (_, j) => ({
      x: 445 + (n + (j + 1) * step) * 96,
      y: 413,
      arco: 110,
      duracao: 0.58,
      em: t + 0.6 + j * 0.72,
    }))
  } else if (tipo === 'Condição') {
    part('teste-condicao', 454, 274, 1000)
    part(a, 540, 370, 163)
    part(b, 1160, valor >= n ? 274 : 567, 166, t + 1.1)
  } else {
    if (valor > n) throw Error('A parte reservada deve caber no total.')
    for (let i = 0; i < n; i++)
      part(i < valor ? 'bloco-reservado' : 'bloco-disponivel', 490 + i * 92, 391, 89, t + 0.075 * i)
    part('incognita', 490 + 46 * n - 64, 595, 128, t + 1.3)
  }
  if (
    fim - t < 2.35 ||
    pecas.some(
      (p) =>
        Number(p.ate) - Number(p.de) < 0.55 ||
        (p.mover as any[])?.some((m) => m.em + m.duracao > fim - 0.2),
    )
  )
    throw Error('Amplie o intervalo para concluir o movimento.')
  const parsed = recipe.parse({
    versao: 1,
    cenario: 'tapete',
    atores: [{ id: ator, x: 230, y: 160 }],
    pecas,
    gestos,
    camera,
  })
  return { pecas: parsed.pecas, gestos: parsed.gestos, camera: parsed.camera }
}
