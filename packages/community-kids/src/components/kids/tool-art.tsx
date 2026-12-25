import type { CreativeToolId } from '@sistemazero/core/journey'
import { DesenhoDaFerramenta, FiguraDaFerramenta } from '@sistemazero/member-shell/components/kids'

const DA_FERRAMENTA = {
  'estudio-completo': 'estudio',
  pinta: 'pinta',
  molda: 'molda',
  pensa: 'pensa',
} as const satisfies Record<CreativeToolId, string>

/**
 * A imagem de cada ferramenta, pelo nome dela na plataforma. Vale nos cartões e blocos de ENTRAR
 * (Criar e Início de todas as faixas) e onde a ferramenta é figura num ladrilho claro; os ladrilhos
 * coloridos pequenos do menu e os selos de canto continuam com os ícones de linha.
 */
export const ToolArt = ({ tool, className }: { tool: CreativeToolId; className?: string }) => (
  <FiguraDaFerramenta ferramenta={DA_FERRAMENTA[tool]} data-tool-art={tool} className={className} />
)

/** Só o desenho (0 0 100 100), para entrar numa cena que já é um SVG. */
export const ToolArtDesenho = ({ tool }: { tool: CreativeToolId }) => (
  <DesenhoDaFerramenta ferramenta={DA_FERRAMENTA[tool]} />
)
