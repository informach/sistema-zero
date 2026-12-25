export const levelNames = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  inventor: 'Básico',
  'realizador-basico': 'Básico',
  'realizador-intermediario': 'Intermediário',
  'realizador-avancado': 'Avançado',
  'visionario-basico': 'Básico',
  'visionario-intermediario': 'Intermediário',
  'visionario-avancado': 'Avançado',
  'arquiteto-basico': 'Básico',
  'arquiteto-intermediario': 'Intermediário',
  'arquiteto-avancado': 'Avançado',
  'inventor-intermediario': 'Intermediário',
  'inventor-avancado': 'Avançado',
  avancado: 'Avançado',
} as const
/** O maior mapa: os 35 jogos do Intermediário do Visionário (os outros têm 25). */
const MAIOR_MAPA = 35
/**
 * O jogo pedido pelo endereço da biblioteca (`?jogo=NN`, o "Treinar: jogo NN" da correção do
 * simulado): de 1 a 35; qualquer outra coisa é nada, e o mapa abre como sempre. Número que o nível
 * não tem também não abre jogo nenhum (quem confere é o próprio mapa).
 */
export function jogoPedido(valor: string | string[] | null | undefined): number | null {
  const texto = Array.isArray(valor) ? valor[0] : valor
  if (!texto || !/^\d{1,2}$/.test(texto)) return null
  const jogo = Number(texto)
  return jogo >= 1 && jogo <= MAIOR_MAPA ? jogo : null
}
export function mathBand(level: keyof typeof levelNames) {
  if (level.startsWith('realizador-')) return 'Realizador'
  if (level.startsWith('visionario-')) return 'Visionário'
  if (level.startsWith('arquiteto-')) return 'Arquiteto'
  return level.startsWith('inventor') ? 'Inventor' : 'Construtor'
}
// Intermediário e Avançado do Visionário compartilham o desenho da oficina.
// Mantemos o endereço do Intermediário para os navegadores que já carregaram o mapa.
export function mathDrawingLevel(level: keyof typeof levelNames) {
  return level === 'visionario-avancado' ? 'visionario-intermediario' : level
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
  const theme = level.startsWith('visionario-') ? 'visionario' : band.toLowerCase()
  const prefix = level === 'basico' ? '' : level + '/'
  const drawingLevel = mathDrawingLevel(level)
  const common = drawingLevel === level ? prefix : drawingLevel + '/'
  // Os três mapas do Realizador compartilham a tela base. Cada oficina tem seu próprio desenho.
  const sharedStyle = band === 'Realizador' ? 'realizador-basico/' : common
  const [html, css, inventorCss, sharedCss, panelsCss, extra, map, draw, play, images] =
    await Promise.all([
      asset('tela.html'),
      asset('tela.css'),
      band !== 'Construtor' ? asset('inventor/tela.css') : '',
      sharedStyle !== prefix ? asset(sharedStyle + 'tela.css') : '',
      level === 'realizador-avancado' ? asset('realizador-intermediario/tela.css') : '',
      prefix && level !== 'inventor' ? asset(prefix + 'tela.css') : '',
      asset(prefix + 'mapa.js'),
      asset(common + 'desenhos.js'),
      asset(prefix + 'jogos.js'),
      band === 'Realizador' ? [] : Promise.all(['thinking', 'speaking', 'celebrating'].map(mascot)),
    ])
  // O jogo pedido no endereço, em todos os níveis. Os Básicos já abrem sozinhos no `jogos.js`; aqui
  // só entra quem ainda está no mapa depois da primeira mensagem.
  const pedido = `window.addEventListener('message', ({ source, data }) => {
  const n = data?.jogo
  if (source === parent && Number.isInteger(n) && n >= 1 && n <= games.length && !get('trail').hidden)
    resumeGame(n - 1)
})
// A página de fora só mostra a saída da trilha com o mapa na tela: no jogo, a seta volta ao mapa.
new MutationObserver(() => port?.postMessage({ type: 'tela', jogo: !get('play').hidden })).observe(get('play'), {
  attributes: true,
  attributeFilter: ['hidden'],
})`
  const code = [`const pics=${JSON.stringify(images)};`, map, draw, play, pedido].join('\n;\n')
  return html
    .replaceAll('Construtor', band)
    .replaceAll('Para o adulto', band === 'Visionário' ? 'Revisar o plano' : 'Para o adulto')
    .replace('data-band="construtor"', `data-band="${theme}"`)
    .replaceAll('Básico', levelNames[level])
    .replace(
      '<!-- ESTILOS -->',
      () => `<style>${css}${inventorCss}${sharedCss}${panelsCss}${extra}</style>`,
    )
    .replace('<!-- JOGOS -->', () => `<script>${code}</script>`)
}
