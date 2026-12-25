import { ZAPPY_SRC } from '../lesson-ui/mascot'

/**
 * O rosto oficial (flat 2D, o mesmo dos vídeos) de quem aparece pelo nome nos jogos e nas provas.
 * Quem gera os arquivos: `scripts/cursos/estudio/ilustra-das-atividades.ts`.
 */
export const ROSTO_DA_FAMILIA = {
  Debinha: '/ilustra/debinha-flat-rosto.webp',
  Dedé: '/ilustra/dede-flat-rosto.webp',
  Helena: '/ilustra/helena-flat-rosto.webp',
  Júlio: '/ilustra/julio-flat-rosto.webp',
  Zappy: ZAPPY_SRC.happy,
} as const

/** O desenho de quem tem esse nome; `null` para quem não é da família. */
export function rostoDaFamilia(nome: string): string | null {
  return Object.hasOwn(ROSTO_DA_FAMILIA, nome)
    ? ROSTO_DA_FAMILIA[nome as keyof typeof ROSTO_DA_FAMILIA]
    : null
}
