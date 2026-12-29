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

const PREVISAO =
  /^\/api\/lesson-visuals\/previsao-cena-viva-(?![a-z0-9-]*-(?:programa|roda)-v)[a-z0-9-]+-v\d+\.svg$/

/**
 * A mesma figura em movimento, para depois da resposta (Explorador, 23/12/2026). Só as nossas têm
 * esse par: `previsao-cena-viva-…-v1.svg` e `previsao-cena-viva-…-roda-v1.svg`
 * (`figuras-cena-viva.ts`), e só a resposta certa da própria pergunta: noutra pergunta o par pode
 * não existir, e a cena volta ao palco parado (`onSemFigura`, `quiz-cena-viva-scene.tsx`).
 * `null`: a alternativa não tem figura, ou é uma imagem do autor.
 */
export function resultadoEmMovimento(label: string): { src: string; alt: string } | null {
  const { figura, texto } = figuraDaAlternativa(label)
  if (!figura || !PREVISAO.test(figura.src)) return null
  return { src: figura.src.replace(/-v(\d+)\.svg$/, '-roda-v$1.svg'), alt: texto || figura.alt }
}
