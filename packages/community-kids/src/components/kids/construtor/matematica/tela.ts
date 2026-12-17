export const levelNames = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  inventor: 'Básico',
  'inventor-intermediario': 'Intermediário',
  'inventor-avancado': 'Avançado',
  avancado: 'Avançado',
} as const
export function isInventor(level: keyof typeof levelNames) {
  return level === 'inventor' || level === 'inventor-intermediario' || level === 'inventor-avancado'
}
// O sandbox tem origem opaca. O documento pai carrega os recursos locais para
// respeitar Cross-Origin-Resource-Policy: same-site sem liberar allow-same-origin.
export async function gameDocument(signal: AbortSignal, level: keyof typeof levelNames = 'basico') {
  async function get(path: string) {
    const response = await fetch(path, { signal })
    if (!response.ok || response.redirected) throw new Error('Recurso indisponível.')
    return response
  }
  async function asset(name: string) {
    return (await get('/mat-construtor/' + name)).text()
  }
  async function mascot(name: string) {
    const file = await (await get('/zappy/' + name + '.webp')).blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }
  const prefix = level === 'basico' ? '' : level + '/'
  const [html, css, inventorCss, extra, map, draw, play, images] = await Promise.all([
    asset('tela.html'),
    asset('tela.css'),
    isInventor(level) ? asset('inventor/tela.css') : '',
    prefix && level !== 'inventor' ? asset(prefix + 'tela.css') : '',
    asset(prefix + 'mapa.js'),
    asset(prefix + 'desenhos.js'),
    asset(prefix + 'jogos.js'),
    Promise.all(['thinking', 'speaking', 'celebrating'].map(mascot)),
  ])
  const code = [`const pics=${JSON.stringify(images)};`, map, draw, play].join('\n;\n')
  return html
    .replaceAll('Construtor', isInventor(level) ? 'Inventor' : 'Construtor')
    .replace(
      'data-band="construtor"',
      isInventor(level) ? 'data-band="inventor"' : 'data-band="construtor"',
    )
    .replaceAll('Básico', levelNames[level])
    .replace('<!-- ESTILOS -->', () => `<style>${css}${inventorCss}${extra}</style>`)
    .replace('<!-- JOGOS -->', () => `<script>${code}</script>`)
}
