// O sandbox tem origem opaca. O documento pai carrega os recursos locais para
// respeitar Cross-Origin-Resource-Policy: same-site sem liberar allow-same-origin.
export async function gameDocument(signal: AbortSignal) {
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
  const [html, css, map, draw, play, images] = await Promise.all([
    asset('tela.html'),
    asset('tela.css'),
    asset('mapa.js'),
    asset('desenhos.js'),
    asset('jogos.js'),
    Promise.all(['thinking', 'speaking', 'celebrating'].map(mascot)),
  ])
  const code = [`const pics=${JSON.stringify(images)};`, map, draw, play].join('\n;\n')
  return html
    .replace('<!-- ESTILOS -->', () => `<style>${css}</style>`)
    .replace('<!-- JOGOS -->', () => `<script>${code}</script>`)
}
