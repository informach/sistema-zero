/**
 * Ganchos privados da variante Multiplayer de um motor 3D (Etapa 3): cada gancho entra no lugar do
 * seu marcador, uma linha inteira de comentário no texto do motor. Sem ganchos (o jogo
 * individual, a exportação, as cópias Pro), a LINHA inteira de cada marcador sai e o texto é
 * exatamente o de sempre. Quem passa os ganchos é a variante; o módulo do motor não os importa.
 */
export function withNativeHostHooks<K extends string>(
  source: string,
  markers: Readonly<Record<K, string>>,
  hooks: Readonly<Record<K, string>> | null,
  engineLabel: string,
): string {
  let result = source
  for (const key of Object.keys(markers) as K[]) {
    const marker = markers[key].replace(/[/*]/g, (char) => `\\${char}`)
    const line = new RegExp(`^[ \\t]*${marker}\\n`, 'gm')
    if ((result.match(line) ?? []).length !== 1)
      throw new Error(`o runtime do ${engineLabel} precisa de UM marcador do Multiplayer: ${key}`)
    result = result.replace(line, () => (hooks ? hooks[key] : ''))
  }
  return result
}
