/**
 * A figura de uma alternativa do quiz (a previsão no jeito do Explorador, 11/12/2026): a alternativa
 * é Markdown e pode trazer uma imagem `![alt](url)` do editor do admin. No cartão grande do
 * Explorador a primeira imagem vira a figura de cima, e o resto do texto fica embaixo.
 *
 * Aceita os mesmos endereços que o `renderInline` embute (http/https e as figuras da aula em
 * `/api/lesson-visuals/*.svg`): outro esquema continua texto e não vira figura.
 */
const IMAGEM =
  /!\[([^\]]*)\]\(((?:https?:\/\/[^\s)]+|\/api\/lesson-visuals\/[a-z0-9-]+\.svg))\)(?:\{[^}]*\})?/

export interface FiguraDaAlternativa {
  figura: { src: string; alt: string } | null
  /** O texto sem a imagem (Markdown). Vazio quando a alternativa é só a imagem. */
  texto: string
}

export function figuraDaAlternativa(label: string): FiguraDaAlternativa {
  const achada = label.match(IMAGEM)
  if (!achada?.[2]) return { figura: null, texto: label }
  const texto = label.replace(achada[0], '').replace(/\s+/g, ' ').trim()
  return { figura: { src: achada[2], alt: (achada[1] ?? '').trim() }, texto }
}
