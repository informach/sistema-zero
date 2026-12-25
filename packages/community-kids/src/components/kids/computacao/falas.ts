/**
 * As frases escritas no código dos jogos (nomes de grupos, alternativas e avisos). Com as do roteiro,
 * são as únicas que a rota de voz aceita: o que a criança digita nunca está aqui.
 */
export function textosDoJogo(...fontes: string[]): string[] {
  const textos = new Set<string>()
  for (const fonte of fontes)
    for (const [, simples, duplas] of fonte.matchAll(
      /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g,
    )) {
      const texto = (simples ?? duplas ?? '').replace(/\\(['"])/g, '$1').trim()
      if (/[\p{L}\d]/u.test(texto) && !/<\/?[a-z]|[{}=\\]/i.test(texto)) textos.add(texto)
    }
  return [...textos]
}
