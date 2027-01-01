import { z } from 'zod'

const hash = z.string().regex(/^[a-f0-9]{64}$/)
const eixo = z.number().finite().min(-2).max(2).multipleOf(0.25)
const ajuste = z
  .object({ id: z.string().regex(/^[a-z][0-9]{2}\/\d{1,4}$/), x: eixo, z: eixo })
  .strict()
  .refine((p) => Math.hypot(p.x, p.z) <= 2)
export const Composicao = z
  .object({ versao: z.literal(1), base: hash, pecas: z.array(ajuste).max(128) })
  .strict()
  .refine((c) => c.pecas.every((p, i) => !i || p.id > c.pecas[i - 1]!.id))
export type Composicao = z.infer<typeof Composicao>
export const Ativa = z
  .object({ revisao: z.number().int().nonnegative(), digest: hash, conteudo: Composicao })
  .strict()
export type Ativa = z.infer<typeof Ativa>
export type Publicar = { esperada: number; operacao: string; digest: string } & (
  | { cenario: string; revisao: number }
  | { restaurar: number }
)
export type Painel = { ativa: Ativa; anteriores: Ativa[] }
export async function assinar(conteudo: Composicao) {
  const bytes = new TextEncoder().encode(JSON.stringify(Composicao.parse(conteudo)))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
export function composicao(base: string, mudancas: Record<string, { x: number; z: number }>) {
  return Composicao.parse({
    versao: 1,
    base,
    pecas: Object.keys(mudancas)
      .sort()
      .filter((id) => mudancas[id]!.x || mudancas[id]!.z)
      .map((id) => ({ id, ...mudancas[id] })),
  })
}
export function decorativa(p: { volume: boolean; area: string; modelo: string }) {
  return (
    !p.volume &&
    ['f03', 'f17', 'b10'].includes(p.area) &&
    [
      'cenario_cesta',
      'cenario_rega',
      'cenario_caixote',
      'cenario_colmeia',
      'cenario_carrinho',
      'cenario_flora',
      'cenario_arbusto',
      'recantoArbusto',
      'recantoFlores',
      'recantoRelva',
      'recantoSeixo',
    ].includes(p.modelo)
  )
}
