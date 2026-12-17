export const levelNames = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  inventor: 'Básico',
  'arquiteto-basico': 'Básico',
  'arquiteto-intermediario': 'Intermediário',
  'arquiteto-avancado': 'Avançado',
  'inventor-intermediario': 'Intermediário',
  'inventor-avancado': 'Avançado',
  avancado: 'Avançado',
} as const
export function mathBand(level: keyof typeof levelNames) {
  if (level.startsWith('arquiteto-')) return 'Arquiteto'
  return level.startsWith('inventor') ? 'Inventor' : 'Construtor'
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
  const band = mathBand(level)
  const prefix = level === 'basico' ? '' : level + '/'
  const [html, css, inventorCss, extra, map, draw, play, images] = await Promise.all([
    asset('tela.html'),
    asset('tela.css'),
    band !== 'Construtor' ? asset('inventor/tela.css') : '',
    prefix && level !== 'inventor' ? asset(prefix + 'tela.css') : '',
    asset(prefix + 'mapa.js'),
    asset(prefix + 'desenhos.js'),
    asset(prefix + 'jogos.js'),
    Promise.all(['thinking', 'speaking', 'celebrating'].map(mascot)),
  ])
  const code = [`const pics=${JSON.stringify(images)};`, map, draw, play].join('\n;\n')
  return html
    .replaceAll('Construtor', band)
    .replace('data-band="construtor"', `data-band="${band.toLowerCase()}"`)
    .replaceAll('Básico', levelNames[level])
    .replace('<!-- ESTILOS -->', () => `<style>${css}${inventorCss}${extra}</style>`)
    .replace('<!-- JOGOS -->', () => `<script>${code}</script>`)
}
