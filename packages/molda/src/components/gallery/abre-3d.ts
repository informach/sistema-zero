/** `true` só quando o navegador diz, de verdade, que não abre o 3D. */
export function naoAbre3D(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined') return false
  try {
    const contexto = document.createElement('canvas').getContext('webgl2')
    contexto?.getExtension('WEBGL_lose_context')?.loseContext()
    return contexto === null
  } catch {
    return true
  }
}
